import { useEffect, useRef, useState } from 'react';
import { EXIDX, gifSrc, imgSrc } from '../../lib/exercises.ts';
import { resolveCachedMediaUrl } from './offlineMediaCache.ts';
import Icon from '../../components/Icon.jsx';

const MUSCLE_ES = {
  quads: 'Cuádriceps',
  glutes: 'Glúteos',
  hamstrings: 'Isquiotibiales',
  pectorals: 'Pecho',
  lats: 'Dorsales',
  'upper back': 'Espalda alta',
  delts: 'Hombros',
  triceps: 'Tríceps',
  biceps: 'Bíceps',
  abs: 'Core / Abdomen',
  cardiovascular: 'Cardio',
  'cardiovascular system': 'Cardio',
  calves: 'Pantorrillas',
  adductors: 'Aductores',
};

function labelMuscle(m) {
  if (!m) return '';
  const k = String(m).toLowerCase();
  return MUSCLE_ES[k] ?? m;
}

/**
 * Crisp studio exercise animation player:
 * - Serves offline-cached Blob URL instantaneously when downloaded to the phone
 * - Frames the 180px openGym MP4 at optimal sharpness (no blurry 2x stretch)
 * - Shows targeted muscles + tap-to-pause + optional HD YouTube technique link
 */
export default function CristianExerciseMedia({ exerciseId, exerciseName }) {
  const ex = EXIDX[exerciseId];
  const [src, setSrc] = useState(() => (ex ? gifSrc(ex, 'male') : ''));
  const [playing, setPlaying] = useState(true);
  const [cached, setCached] = useState(false);
  const [failed, setFailed] = useState(false);
  const videoRef = useRef(null);
  const blobUrlRef = useRef(null);

  const poster = ex ? imgSrc(ex, 'male') : '';

  useEffect(() => {
    if (!ex) return;
    let alive = true;
    const rawUrl = gifSrc(ex, 'male');
    setFailed(false);
    setPlaying(true);
    setSrc(rawUrl);
    setCached(false);

    resolveCachedMediaUrl(rawUrl).then((resolved) => {
      if (!alive) {
        if (resolved.startsWith('blob:')) URL.revokeObjectURL(resolved);
        return;
      }
      if (blobUrlRef.current && blobUrlRef.current !== resolved) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
      if (resolved.startsWith('blob:')) {
        blobUrlRef.current = resolved;
        setCached(true);
      }
      setSrc(resolved);
    });

    return () => {
      alive = false;
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
        blobUrlRef.current = null;
      }
    };
  }, [exerciseId]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el || failed) return;
    el.muted = true;
    el.defaultMuted = true;
    el.setAttribute('muted', '');
    if (playing) {
      const p = el.play?.();
      if (p && typeof p.catch === 'function') p.catch(() => {});
    } else {
      el.pause?.();
    }
  }, [src, playing, failed]);

  if (!ex) return null;

  const targetLabel = labelMuscle(ex.tg);
  const ytQuery = encodeURIComponent(`como hacer ${exerciseName || ex.n} maquina smartfit tecnica correcta`);
  const ytUrl = `https://www.youtube.com/results?search_query=${ytQuery}`;

  return (
    <div className="fj-studio-card">
      <div className="fj-studio-stage" onClick={() => setPlaying((p) => !p)}>
        <div className="fj-studio-frame">
          {!failed && src ? (
            <video
              ref={videoRef}
              key={src}
              src={src}
              poster={poster}
              autoPlay
              loop
              muted
              playsInline
              onError={() => setFailed(true)}
              className="fj-studio-video"
            />
          ) : (
            <img src={poster} alt={exerciseName || ex.n} className="fj-studio-video" />
          )}
        </div>
        <button
          type="button"
          className="fj-studio-pause"
          onClick={(e) => {
            e.stopPropagation();
            setPlaying((p) => !p);
          }}
        >
          {playing ? '⏸ Pausar' : '▶ Reproducir'}
        </button>
        {cached && <span className="fj-studio-offline">✓ Offline</span>}
      </div>

      <div className="fj-studio-meta">
        <div className="row" style={{ gap: 6, flexWrap: 'wrap', minWidth: 0 }}>
          {targetLabel && (
            <span className="tag acc" style={{ fontSize: 11 }}>
              {targetLabel}
            </span>
          )}
          <span className="tag" style={{ fontSize: 11 }}>
            Animación real
          </span>
        </div>
        <a
          href={ytUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="fj-pill"
          style={{ fontSize: 11, padding: '4px 9px', textDecoration: 'none', flexShrink: 0 }}
        >
          <Icon name="play" style={{ fontSize: 11 }} />
          <span>Video HD</span>
        </a>
      </div>
    </div>
  );
}
