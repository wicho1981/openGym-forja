import type { DetectedPattern, MemoryCategory, MemoryItem, MemoryLayer } from './types.ts';

export interface MemoryReconcileResult {
  updated: MemoryItem[];
  newlyExpired: MemoryItem[];
  injuryFollowUps: MemoryItem[];
}

export function reconcileMemories(
  memories: MemoryItem[],
  todayIso = new Date().toISOString().slice(0, 10)
): MemoryReconcileResult {
  const updated: MemoryItem[] = [];
  const newlyExpired: MemoryItem[] = [];
  const injuryFollowUps: MemoryItem[] = [];

  for (const m of memories) {
    let next = m;
    if (m.layer === 'episodic_temp' && m.active && m.expiresAt && m.expiresAt < todayIso) {
      next = { ...m, active: false, updatedAt: new Date().toISOString() };
      newlyExpired.push(next);
      if (m.category === 'lesion_molestia' && !m.followedUp) {
        injuryFollowUps.push(next);
      }
    } else if (m.active && m.category === 'lesion_molestia' && m.needsFollowUp && !m.followedUp) {
      const ageDays = Math.floor(
        (new Date(`${todayIso}T12:00:00Z`).getTime() - new Date(m.updatedAt).getTime()) / 86_400_000
      );
      if (ageDays >= 3) {
        injuryFollowUps.push(next);
      }
    }
    updated.push(next);
  }

  return { updated, newlyExpired, injuryFollowUps };
}

export function createMemoryItem(params: {
  layer: MemoryLayer;
  category: MemoryCategory;
  content: string;
  expiresInDays?: number | null;
}): MemoryItem {
  const now = new Date();
  let expiresAt: string | null = null;
  if (params.layer === 'episodic_temp') {
    const days = params.expiresInDays && params.expiresInDays > 0 ? params.expiresInDays : 7;
    expiresAt = new Date(now.getTime() + days * 86_400_000).toISOString().slice(0, 10);
  }

  return {
    id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    layer: params.layer,
    category: params.category,
    content: params.content.trim(),
    expiresAt,
    needsFollowUp: params.category === 'lesion_molestia',
    followedUp: false,
    active: true,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  };
}

export function formatMemoryContextForPrompt(
  memories: MemoryItem[],
  patterns: DetectedPattern[]
): string {
  const semantic = memories.filter((m) => m.active && m.layer === 'semantic');
  const temp = memories.filter((m) => m.active && m.layer === 'episodic_temp');
  const lines: string[] = [];

  lines.push('### Capa 1 — Memoria Semántica (Largo Plazo):');
  if (semantic.length === 0) lines.push('- (Sin recuerdos permanentes registrados)');
  else semantic.forEach((m) => lines.push(`- [${m.category}] ${m.content}`));

  lines.push('\n### Capa 2 — Memoria Episódica Temporal (Con caducidad automática):');
  if (temp.length === 0) lines.push('- (Sin cambios temporales activos)');
  else
    temp.forEach((m) =>
      lines.push(`- [${m.category}] ${m.content} (hasta ${m.expiresAt ?? 'pronto'})`)
    );

  lines.push('\n### Capa 3 — Patrones Matemáticos Detectados:');
  if (patterns.length === 0) lines.push('- (Recolectando días de datos para detectar patrones)');
  else patterns.forEach((p) => lines.push(`- [${p.severity}] ${p.title}: ${p.description}`));

  return lines.join('\n');
}
