// Audio Engine 2.0: Bilingual Mandarin Chinese & Vietnamese Pronunciation
// Features:
// - Preloads browser speechSynthesis voices reliably (handles async onvoiceschanged)
// - Normal (0.9x) and Slow/Clear (0.6x) Mandarin tone playback
// - CORS/ORB-clean Youdao Dict Audio fallback for Mandarin when device lacks local voice pack
// - Global speaking state listener so Flashcards & Modes can show live sound-wave animations

type SpeechLang = 'zh-CN' | 'vi-VN';
type SpeechListener = (speaking: boolean, activeTag?: string) => void;

let currentAudio: HTMLAudioElement | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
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

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  loadVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    loadVoices();
  };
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

function playChineseCloudFallback(text: string, rate: number, activeTag?: string) {
  try {
    const encoded = encodeURIComponent(text);
    const url = `https://dict.youdao.com/dictvoice?audio=${encoded}&le=zh`;

    const audio = new Audio(url);
    audio.playbackRate = Math.max(0.55, Math.min(1.25, rate));
    currentAudio = audio;

    notifyListeners(true, activeTag);
    audio.onended = () => {
      if (currentAudio === audio) currentAudio = null;
      notifyListeners(false);
    };
    audio.onerror = () => {
      if (currentAudio === audio) currentAudio = null;
      notifyListeners(false);
    };
    audio.play().catch(() => {
      notifyListeners(false);
    });
  } catch {
    notifyListeners(false);
  }
}

export interface SpeakOptions {
  rate?: number;
  tag?: string;
}

export function speakText(
  text: string,
  lang: SpeechLang = 'zh-CN',
  options?: SpeakOptions
) {
  if (typeof window === 'undefined' || !text.trim()) return;

  stopSpeaking();

  const defaultRate = lang === 'zh-CN' ? 0.88 : 1.02;
  const rate = options?.rate ?? defaultRate;
  const activeTag = options?.tag ?? 'normal';

  if ('speechSynthesis' in window) {
    const bestVoice = pickBestVoice(lang);

    // Always try Web Speech API if matching voice exists OR if lang is vi-VN (letting OS handle Vietnamese TTS cleanly without ORB errors)
    if (bestVoice || cachedVoices.length === 0 || lang === 'vi-VN') {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = lang;
      utterance.rate = rate;
      if (bestVoice) {
        utterance.voice = bestVoice;
      }

      utterance.onstart = () => notifyListeners(true, activeTag);
      utterance.onend = () => notifyListeners(false);
      utterance.onerror = () => {
        if (lang === 'zh-CN') {
          playChineseCloudFallback(text, rate, activeTag);
        } else {
          notifyListeners(false);
        }
      };

      window.speechSynthesis.speak(utterance);
      return;
    }
  }

  if (lang === 'zh-CN') {
    playChineseCloudFallback(text, rate, activeTag);
  }
}
