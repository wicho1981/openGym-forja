import type { FoodItem, MealEntry, MealSlot } from './types.ts';

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface FoodMatchResult {
  food: FoodItem;
  score: number;
}

export function searchFoods(query: string, catalog: FoodItem[], limit = 16): FoodMatchResult[] {
  const q = normalizeText(query);
  if (!q) {
    return catalog
      .slice()
      .sort((a, b) => Number(Boolean(b.isFavorite)) - Number(Boolean(a.isFavorite)))
      .slice(0, limit)
      .map((food) => ({ food, score: food.isFavorite ? 10 : 1 }));
  }

  const qTokens = q.split(' ').filter((t) => t.length >= 2);
  const scored: FoodMatchResult[] = [];

  for (const food of catalog) {
    const nameNorm = normalizeText(food.name);
    const aliasesNorm = food.aliases.map(normalizeText);
    let score = 0;

    if (nameNorm === q || aliasesNorm.includes(q)) score += 100;
    else if (nameNorm.startsWith(q) || aliasesNorm.some((a) => a.startsWith(q))) score += 70;
    else if (nameNorm.includes(q) || aliasesNorm.some((a) => a.includes(q))) score += 45;

    if (qTokens.length > 0) {
      const targetText = `${nameNorm} ${aliasesNorm.join(' ')}`;
      let matchedTokens = 0;
      for (const tok of qTokens) {
        if (targetText.includes(tok)) matchedTokens++;
      }
      score += (matchedTokens / qTokens.length) * 40;
    }

    if (score > 0) {
      if (food.isFavorite) score += 8;
      if (food.isCooked) score += 3;
      scored.push({ food, score });
    }
  }

  return scored.sort((a, b) => b.score - a.score).slice(0, limit);
}

export function computeMacrosForGrams(food: FoodItem, grams: number) {
  const factor = Math.max(0, grams) / 100;
  return {
    kcal: Math.round(food.kcalPer100g * factor),
    proteinG: Number((food.proteinPer100g * factor).toFixed(1)),
    carbsG: Number((food.carbsPer100g * factor).toFixed(1)),
    fatG: Number((food.fatPer100g * factor).toFixed(1)),
    fiberG: Number((food.fiberPer100g * factor).toFixed(1)),
  };
}

export interface ParsedFoodIngredient {
  name: string;
  grams: number;
  portionLabel?: string;
  fallbackKcal?: number;
  fallbackProteinG?: number;
  fallbackCarbsG?: number;
  fallbackFatG?: number;
}

export function groundParsedIngredients(params: {
  ingredients: ParsedFoodIngredient[];
  catalog: FoodItem[];
  slot: MealSlot;
  date: string;
  time: string;
  source: MealEntry['source'];
}): Omit<MealEntry, 'id' | 'createdAt'>[] {
  const { ingredients, catalog, slot, date, time, source } = params;

  return ingredients.map((ing) => {
    const matches = searchFoods(ing.name, catalog, 1);
    const best = matches[0];
    const grams = Math.max(1, Math.round(ing.grams));

    if (best && best.score >= 42) {
      const macros = computeMacrosForGrams(best.food, grams);
      return {
        date,
        time,
        slot,
        foodId: best.food.id,
        name: best.food.name,
        grams,
        portionLabel: ing.portionLabel ?? `${grams} g`,
        kcal: macros.kcal,
        proteinG: macros.proteinG,
        carbsG: macros.carbsG,
        fatG: macros.fatG,
        fiberG: macros.fiberG,
        source,
        isEstimated: source === 'ai_photo' || source === 'ai_voice' || source === 'ai_text',
      };
    }

    const proteinG = Number((ing.fallbackProteinG ?? 0).toFixed(1));
    const carbsG = Number((ing.fallbackCarbsG ?? 0).toFixed(1));
    const fatG = Number((ing.fallbackFatG ?? 0).toFixed(1));
    const computedFromMacros = Math.round(proteinG * 4 + carbsG * 4 + fatG * 9);
    const kcal =
      ing.fallbackKcal && ing.fallbackKcal > 0 ? Math.round(ing.fallbackKcal) : computedFromMacros;

    return {
      date,
      time,
      slot,
      name: ing.name,
      grams,
      portionLabel: ing.portionLabel ?? `${grams} g`,
      kcal,
      proteinG,
      carbsG,
      fatG,
      fiberG: 1.5,
      source,
      isEstimated: true,
    };
  });
}

export function parseMealTextOffline(
  text: string,
  catalog: FoodItem[],
  slot: MealSlot,
  date: string,
  time: string
): Omit<MealEntry, 'id' | 'createdAt'>[] {
  const rawParts = text
    .split(/,|\by\b|\bcon\b|\bmas\b|\bmás\b|\+/gi)
    .map((p) => p.trim())
    .filter((p) => p.length >= 2);

  const parsed: ParsedFoodIngredient[] = [];

  for (const part of rawParts) {
    const gramMatch = part.match(/(\d+(?:\.\d+)?)\s*(?:g|gr|gramos|ml)\b/i);
    const countMatch = part.match(/^(\d+(?:\.\d+)?|un|una|uno|medio|media)\s+(.+)/i);

    let queryText = part;
    let explicitGrams: number | null = null;
    let multiplier = 1;

    if (gramMatch && gramMatch[1]) {
      explicitGrams = parseFloat(gramMatch[1]);
      queryText = part.replace(gramMatch[0], '').trim();
    } else if (countMatch && countMatch[1] && countMatch[2]) {
      const qtyToken = countMatch[1].toLowerCase();
      if (qtyToken === 'medio' || qtyToken === 'media') multiplier = 0.5;
      else if (qtyToken === 'un' || qtyToken === 'una' || qtyToken === 'uno') multiplier = 1;
      else multiplier = parseFloat(qtyToken);
      queryText = countMatch[2]
        .replace(/^(?:de|porcion de|porción de|plato de|taza de|vaso de)\s+/i, '')
        .trim();
    }

    queryText = queryText
      .replace(
        /(?:^|\s)(?:almorc[eé]|desayun[eé]|cen[eé]|com[ií]|me com[ií]|tom[eé]|un poco de|sin sopa)(?=\s|$)/gi,
        ' '
      )
      .replace(/\s+/g, ' ')
      .trim();

    if (queryText.length < 2) continue;

    const match = searchFoods(queryText, catalog, 1)[0];
    if (match && match.score >= 30) {
      const defPortion = match.food.portions[match.food.defaultPortionIndex] ?? {
        label: '100 g',
        grams: 100,
      };
      const grams = explicitGrams ?? Math.round(defPortion.grams * multiplier);
      const portionLabel = explicitGrams
        ? `${explicitGrams} g`
        : multiplier === 1
          ? defPortion.label
          : `${multiplier} × ${defPortion.label}`;
      parsed.push({ name: match.food.name, grams, portionLabel });
    }
  }

  return groundParsedIngredients({
    ingredients: parsed,
    catalog,
    slot,
    date,
    time,
    source: 'ai_text',
  });
}
