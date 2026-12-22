export interface CapturedImage {
  base64: string;
  mimeType: string;
  dataUrl: string;
}

export interface RecordedAudio {
  base64: string;
  mimeType: string;
  durationSec: number;
}

/**
 * Picks or captures a meal photo using standard HTML file input (works in Capacitor Android WebView
 * because AndroidManifest already declares CAMERA and IMAGE_CAPTURE!).
 * Automatically downscales to max 1024px JPEG for fast Gemini Vision calls.
 */
export function pickMealPhoto(useCamera: boolean): Promise<CapturedImage | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    if (useCamera) input.setAttribute('capture', 'environment');

    let settled = false;
    const finish = (val: CapturedImage | null) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };

    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        finish(null);
        return;
      }
      try {
        const compressed = await compressImageFile(file, 1024, 0.82);
        finish(compressed);
      } catch {
        finish(null);
      }
    };

    // Handle user cancel cleanly
    window.addEventListener(
      'focus',
      () => {
        setTimeout(() => {
          if (!input.files?.length) finish(null);
        }, 450);
      },
      { once: true }
    );

    input.click();
  });
}

function compressImageFile(file: File, maxDim: number, quality: number): Promise<CapturedImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('No se pudo leer la imagen'));
    reader.onload = () => {
      const dataUrl = String(reader.result ?? '');
      const img = new Image();
      img.onerror = () => reject(new Error('Imagen inválida'));
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas no disponible'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const outUrl = canvas.toDataURL('image/jpeg', quality);
        const base64 = outUrl.split(',')[1] ?? '';
        resolve({ base64, mimeType: 'image/jpeg', dataUrl: outUrl });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

/** Records a short voice note via MediaRecorder (uses Android RECORD_AUDIO permission). */
export class VoiceNoteRecorder {
  private recorder: MediaRecorder | null = null;
  private chunks: Blob[] = [];
  private stream: MediaStream | null = null;
  private startedAt = 0;

  async start(): Promise<boolean> {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      return false;
    }
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
        ? 'audio/webm;codecs=opus'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : '';
      this.chunks = [];
      this.recorder = mimeType
        ? new MediaRecorder(this.stream, { mimeType })
        : new MediaRecorder(this.stream);
      this.recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) this.chunks.push(ev.data);
      };
      this.startedAt = Date.now();
      this.recorder.start();
      return true;
    } catch {
      this.cleanup();
      return false;
    }
  }

  stop(): Promise<RecordedAudio | null> {
    return new Promise((resolve) => {
      if (!this.recorder || this.recorder.state === 'inactive') {
        this.cleanup();
        resolve(null);
        return;
      }
      const mime = this.recorder.mimeType || 'audio/webm';
      const durationSec = Math.max(1, Math.round((Date.now() - this.startedAt) / 1000));
      this.recorder.onstop = () => {
        const blob = new Blob(this.chunks, { type: mime });
        this.cleanup();
        const reader = new FileReader();
        reader.onerror = () => resolve(null);
        reader.onloadend = () => {
          const dataUrl = String(reader.result ?? '');
          const base64 = dataUrl.split(',')[1] ?? '';
          resolve(base64 ? { base64, mimeType: mime.split(';')[0] ?? 'audio/webm', durationSec } : null);
        };
        reader.readAsDataURL(blob);
      };
      this.recorder.stop();
    });
  }

  private cleanup() {
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.recorder = null;
    this.chunks = [];
  }
}

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
}

let activeRecognition: SpeechRecognitionLike | null = null;

export function dictateSpanishColombia(
  onPartial?: (text: string) => void
): Promise<string | null> {
  const win = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  const Ctor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
  if (!Ctor) return Promise.resolve(null);

  return new Promise((resolve) => {
    try {
      const rec = new Ctor();
      activeRecognition = rec;
      rec.lang = 'es-CO';
      rec.interimResults = true;
      rec.continuous = false;
      let latest = '';

      rec.onresult = (event) => {
        const parts: string[] = [];
        for (let i = 0; i < event.results.length; i++) {
          const r = event.results[i];
          if (r && r[0]) parts.push(r[0].transcript);
        }
        latest = parts.join(' ').trim();
        if (latest) onPartial?.(latest);
      };
      rec.onerror = () => {
        activeRecognition = null;
        resolve(latest || null);
      };
      rec.onend = () => {
        activeRecognition = null;
        resolve(latest || null);
      };
      rec.start();
    } catch {
      activeRecognition = null;
      resolve(null);
    }
  });
}

export function stopDictation() {
  try {
    activeRecognition?.stop();
  } catch {
    // ignore
  }
  activeRecognition = null;
}
