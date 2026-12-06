// Audio Engine 2.5 (Mobile-Ready):
// - Automatic iOS Safari / Android Chrome first-touch audio unlocker
// - Normal (0.88x) and Slow (0.56x) Mandarin tone playback + Vietnamese TTS
// - Promise-based `speakTextAsync` for Hands-Free Podcast Study Mode!

type SpeechLang = 'zh-CN' | 'vi-VN';
type SpeechListener = (speaking: boolean, activeTag?: string) => void;

let currentAudio: HTMLAudioElement | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let mobileAudioUnlocked = false;
const listeners = new Set<SpeechListener>();

function notifyListeners(speaking: boolean, activeTag?: string) {
  listeners.forEach((fn) => fn(speaking, activeTag));
}

export function subscribeSpeechState(listener: SpeechListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function loadVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const list = window.speechSynthesis.getVoices();
  if (list.length > 0) {
    cachedVoices = list;
  }
  return cachedVoices;
}

if (typeof window !== 'undefined') {
  if ('speechSynthesis' in window) {
    loadVoices();
    window.speechSynthesis.onvoiceschanged = () => {
      loadVoices();
    };
  }

  // Unlock iOS Safari / Mobile Chrome speechSynthesis & HTMLAudio on very first user touch
  const unlockOnFirstTouch = () => {
    if (mobileAudioUnlocked) return;
    mobileAudioUnlocked = true;
    try {
      if ('speechSynthesis' in window) {
        const silent = new SpeechSynthesisUtterance('');
        silent.volume = 0;
        window.speechSynthesis.speak(silent);
      }
    } catch {
      // ignore
    }
    window.removeEventListener('touchstart', unlockOnFirstTouch);
    window.removeEventListener('click', unlockOnFirstTouch);
  };

  window.addEventListener('touchstart', unlockOnFirstTouch, { passive: true });
  window.addEventListener('click', unlockOnFirstTouch, { passive: true });
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = '';
    currentAudio = null;
  }
  notifyListeners(false);
}

function pickBestVoice(lang: SpeechLang): SpeechSynthesisVoice | undefined {
  const voices = loadVoices();
  if (!voices.length) return undefined;

  const langPrefix = lang.split('-')[0].toLowerCase();

  return (
    voices.find(
      (v) =>
        v.lang.toLowerCase() === lang.toLowerCase() &&
        (v.name.includes('Xiaoxiao') ||
          v.name.includes('Yunxi') ||
          v.name.includes('HoaiMy') ||
          v.name.includes('An') ||
          v.name.includes('Natural') ||
          v.name.includes('Ting-Ting') ||
          v.name.includes('Google'))
    ) ||
    voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix))
  );
}

export interface SpeakOptions {
  rate?: number;
  tag?: string;
}

/**
 * Speaks `text` and resolves when speech finishes (or after a safety timeout so Podcast loops never hang on mobile!).
 */
export function speakTextAsync(
  text: string,
  lang: SpeechLang = 'zh-CN',
  options?: SpeakOptions
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !text.trim()) {
      resolve();
      return;
    }

    stopSpeaking();

    const defaultRate = lang === 'zh-CN' ? 0.88 : 1.04;
    const rate = options?.rate ?? defaultRate;
    const activeTag = options?.tag ?? 'normal';

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      notifyListeners(false);
      resolve();
    };

    // Safety cap in case mobile OS speechSynthesis swallows `onend`
    const safetyMs = Math.max(2500, text.length * 420);
    const safetyTimer = window.setTimeout(finish, safetyMs);

    const tryCloudChinese = () => {
      try {
        const encoded = encodeURIComponent(text);
        const url = `https://dict.youdao.com/dictvoice?audio=${encoded}&le=zh`;
        const audio = new Audio(url);
        audio.playbackRate = Math.max(0.55, Math.min(1.25, rate));
        currentAudio = audio;
        notifyListeners(true, activeTag);

        audio.onended = () => {
          window.clearTimeout(safetyTimer);
          if (currentAudio === audio) currentAudio = null;
          finish();
        };
        audio.onerror = () => {
          window.clearTimeout(safetyTimer);
          if (currentAudio === audio) currentAudio = null;
          finish();
        };
        audio.play().catch(() => {
          window.clearTimeout(safetyTimer);
          finish();
        });
      } catch {
        window.clearTimeout(safetyTimer);
        finish();
      }
    };

    if ('speechSynthesis' in window) {
      const bestVoice = pickBestVoice(lang);
      if (bestVoice || cachedVoices.length === 0 || lang === 'vi-VN') {
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = lang;
        utterance.rate = rate;
        if (bestVoice) utterance.voice = bestVoice;

        utterance.onstart = () => notifyListeners(true, activeTag);
        utterance.onend = () => {
          window.clearTimeout(safetyTimer);
          finish();
        };
        utterance.onerror = () => {
          window.clearTimeout(safetyTimer);
          if (lang === 'zh-CN') {
            tryCloudChinese();
          } else {
            finish();
          }
        };

        window.speechSynthesis.speak(utterance);
        return;
      }
    }

    if (lang === 'zh-CN') {
      tryCloudChinese();
    } else {
      window.clearTimeout(safetyTimer);
      finish();
    }
  });
}

export function speakText(
  text: string,
  lang: SpeechLang = 'zh-CN',
  options?: SpeakOptions
) {
  void speakTextAsync(text, lang, options);
}
