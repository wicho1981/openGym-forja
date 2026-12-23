import { EXIDX, gifSrc, imgSrc } from '../../lib/exercises.ts';
import { getAllCristianExerciseIds } from './cristianPlan.ts';

const CACHE_NAME = 'forja-cristian-media-v1';

export interface OfflineMediaStatus {
  cachedCount: number;
  totalCount: number;
  ready: boolean;
}

export async function getOfflineMediaStatus(): Promise<OfflineMediaStatus> {
  const ids = getAllCristianExerciseIds().filter((id) => Boolean(EXIDX[id]));
  if (typeof caches === 'undefined') {
    return { cachedCount: 0, totalCount: ids.length, ready: false };
  }
  try {
    const cache = await caches.open(CACHE_NAME);
    let cachedCount = 0;
    for (const id of ids) {
      const ex = EXIDX[id]!;
      const clipUrl = gifSrc(ex, 'male');
      const hit = await cache.match(clipUrl);
      if (hit) cachedCount++;
    }
    return {
      cachedCount,
      totalCount: ids.length,
      ready: ids.length > 0 && cachedCount >= ids.length,
    };
  } catch {
    return { cachedCount: 0, totalCount: ids.length, ready: false };
  }
}

/**
 * Downloads and persists all of Cristian's exercise MP4 animations & WebP stills
 * directly on his phone's persistent Cache Storage so they play instantaneously offline.
 */
export async function downloadCristianAnimationsOffline(
  onProgress?: (done: number, total: number) => void
): Promise<OfflineMediaStatus> {
  const ids = getAllCristianExerciseIds().filter((id) => Boolean(EXIDX[id]));
  if (typeof caches === 'undefined') {
    return { cachedCount: 0, totalCount: ids.length, ready: false };
  }

  const cache = await caches.open(CACHE_NAME);
  let done = 0;

  for (const id of ids) {
    const ex = EXIDX[id]!;
    const urls = [gifSrc(ex, 'male'), imgSrc(ex, 'male')].filter(Boolean);
    for (const url of urls) {
      try {
        const existing = await cache.match(url);
        if (!existing) {
          const res = await fetch(url);
          if (res.ok) await cache.put(url, res.clone());
        }
      } catch {
        // continue with remaining exercises
      }
    }
    done++;
    onProgress?.(done, ids.length);
  }

  return getOfflineMediaStatus();
}

/** Resolves a cached Blob URL when downloaded offline, or returns the original URL cleanly. */
export async function resolveCachedMediaUrl(url: string): Promise<string> {
  if (!url || typeof caches === 'undefined') return url;
  try {
    const cache = await caches.open(CACHE_NAME);
    const hit = await cache.match(url);
    if (hit) {
      const blob = await hit.blob();
      return URL.createObjectURL(blob);
    }
  } catch {
    // ignore cache errors
  }
  return url;
}
