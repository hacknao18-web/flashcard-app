import React, { useState, useEffect, useCallback, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  Volume2,
  Turtle,
  Lightbulb,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Trophy,
  Headphones,
  PenLine,
  Keyboard,
} from 'lucide-react';
import type { VocabCard } from '../data/vocabStore';
import { shuffleArray } from '../utils/quizGenerator';
import { speakText } from '../utils/speech';

interface WriteModeProps {
  deckTitle: string;
  deckCards: VocabCard[];
  darkMode: boolean;
  onMarkCardStatus: (cardId: string, status: 'learning' | 'known') => void;
}

type WriteSubMode = 'vi-to-hanzi' | 'vi-to-pinyin' | 'dictation';

function normalizePinyinForCheck(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[0-9\-'\s’]/g, '')
    .trim();
}

function normalizeHanziForCheck(raw: string): string {
  return raw.replace(/\s+/g, '').trim();
}

export default function WriteMode({
  deckTitle,
  deckCards,
  darkMode,
  onMarkCardStatus,
}: WriteModeProps) {
  const [subMode, setSubMode] = useState<WriteSubMode>('vi-to-hanzi');
  const [queue, setQueue] = useState<VocabCard[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [userInput, setUserInput] = useState<string>('');
  const [hintLevel, setHintLevel] = useState<number>(0);
  const [resultState, setResultState] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [wrongCards, setWrongCards] = useState<VocabCard[]>([]);
  const [isFinished, setIsFinished] = useState<boolean>(false);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const initSession = useCallback(
    (cardsToUse?: VocabCard[]) => {
      const source = shuffleArray(cardsToUse ?? deckCards);
      setQueue(source);
      setCurrentIdx(0);
      setUserInput('');
      setHintLevel(0);
      setResultState('idle');
      setCorrectCount(0);
      setWrongCards([]);
      setIsFinished(false);
    },
    [deckCards]
  );

  useEffect(() => {
    initSession(deckCards);
  }, [deckCards, initSession]);

  const currentCard = queue[currentIdx] || null;

  // Auto-focus input & auto-play audio in Dictation mode
  useEffect(() => {
    if (isFinished || !currentCard) return;
    setTimeout(() => {
      inputRef.current?.focus();
    }, 80);

    if (subMode === 'dictation' && resultState === 'idle') {
      const t = setTimeout(() => {
        speakText(currentCard.hanzi, 'zh-CN', { rate: 0.85, tag: 'normal' });
      }, 220);
      return () => clearTimeout(t);
    }
  }, [currentIdx, subMode, currentCard, isFinished, resultState]);

  const checkAnswer = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!currentCard) return;

    if (resultState !== 'idle') {
      handleNext();
      return;
    }

    const trimmed = userInput.trim();
    if (!trimmed) return;

    let isCorrect = false;
    if (subMode === 'vi-to-hanzi') {
      isCorrect =
        normalizeHanziForCheck(trimmed) === normalizeHanziForCheck(currentCard.hanzi);
    } else if (subMode === 'vi-to-pinyin') {
      // Accept exact toned pinyin OR toneless syllable match OR Chinese characters!
      isCorrect =
        normalizePinyinForCheck(trimmed) === normalizePinyinForCheck(currentCard.pinyin) ||
        normalizeHanziForCheck(trimmed) === normalizeHanziForCheck(currentCard.hanzi);
    } else {
      // Dictation: accept Chinese characters OR clean pinyin!
      isCorrect =
        normalizeHanziForCheck(trimmed) === normalizeHanziForCheck(currentCard.hanzi) ||
        normalizePinyinForCheck(trimmed) === normalizePinyinForCheck(currentCard.pinyin);
    }

    speakText(currentCard.hanzi, 'zh-CN');

    if (isCorrect) {
      setResultState('correct');
      setCorrectCount((c) => c + 1);
      onMarkCardStatus(currentCard.id, 'known');
    } else {
      setResultState('wrong');
      setWrongCards((prev) =>
        prev.some((w) => w.id === currentCard.id) ? prev : [...prev, currentCard]
      );
      onMarkCardStatus(currentCard.id, 'learning');
    }
  };

  const handleGiveUp = () => {
    if (!currentCard || resultState !== 'idle') return;
    speakText(currentCard.hanzi, 'zh-CN');
    setResultState('wrong');
    setWrongCards((prev) =>
      prev.some((w) => w.id === currentCard.id) ? prev : [...prev, currentCard]
    );
    onMarkCardStatus(currentCard.id, 'learning');
  };

  const handleHint = () => {
    if (!currentCard || resultState !== 'idle') return;
    const targetText =
      subMode === 'vi-to-pinyin' ? currentCard.pinyin : currentCard.hanzi;
    const nextLevel = Math.min(hintLevel + 1, targetText.length);
    setHintLevel(nextLevel);
    setUserInput(targetText.slice(0, nextLevel));
    inputRef.current?.focus();
  };

  const handleNext = () => {
    if (currentIdx < queue.length - 1) {
      setCurrentIdx((i) => i + 1);
      setUserInput('');
      setHintLevel(0);
      setResultState('idle');
    } else {
      setIsFinished(true);
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.6 },
      });
    }
  };

  if (queue.length === 0) return null;

  if (isFinished) {
    const pct = Math.round((correctCount / queue.length) * 100);
    return (
      <div
        className={`rounded-3xl border p-8 sm:p-10 text-center shadow-xl ${
          darkMode ? 'bg-[#2e3856] border-[#3d4a70]' : 'bg-white border-slate-200'
        }`}
      >
        <div className="w-16 h-16 mx-auto rounded-2xl bg-[#4255ff]/20 text-[#7b89ff] flex items-center justify-center mb-4">
          <Trophy className="w-9 h-9" />
        </div>
        <h2 className="text-2xl sm:text-3xl font-extrabold mb-2">
          Hoàn thành Luyện viết: {pct}%
        </h2>
        <p className={`text-sm mb-6 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
          {deckTitle} • Gõ đúng <strong>{correctCount}</strong>/{queue.length} từ
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {wrongCards.length > 0 && (
            <button
              onClick={() => initSession(wrongCards)}
              className="px-5 py-3 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-sm transition cursor-pointer"
            >
              Luyện gõ lại {wrongCards.length} từ vừa sai
            </button>
          )}
          <button
            onClick={() => initSession(deckCards)}
            className="px-5 py-3 rounded-xl bg-[#4255ff] hover:bg-[#3244e8] text-white font-bold text-sm transition cursor-pointer inline-flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Làm lượt mới</span>
          </button>
        </div>
      </div>
    );
  }

  const progressPct = Math.round(
    ((currentIdx + (resultState !== 'idle' ? 1 : 0)) / queue.length) * 100
  );

  return (
    <div>
      {/* Sub-mode Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              {
                id: 'vi-to-hanzi',
                label: 'Gõ Chữ Hán',
                icon: PenLine,
              },
              {
                id: 'vi-to-pinyin',
                label: 'Gõ Pinyin',
                icon: Keyboard,
              },
              {
                id: 'dictation',
                label: 'Nghe chép chính tả 🎧',
                icon: Headphones,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subMode === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setSubMode(tab.id);
                  setUserInput('');
                  setHintLevel(0);
                  setResultState('idle');
                }}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  active
                    ? 'bg-[#4255ff] border-[#4255ff] text-white shadow-sm'
                    : darkMode
                    ? 'bg-[#161838] border-[#2e3856] text-slate-300 hover:border-slate-500'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="text-xs font-bold opacity-80">
          Từ {currentIdx + 1} / {queue.length} • Đúng: <span className="text-emerald-400">{correctCount}</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-1.5 rounded-full bg-slate-500/20 overflow-hidden mb-5">
        <div
          className="h-full bg-[#4255ff] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Main Write Card */}
      <div
        className={`rounded-3xl border p-6 sm:p-9 shadow-xl ${
          darkMode ? 'bg-[#2e3856] border-[#3d4a70]' : 'bg-white border-slate-200'
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-6">
          <span
            className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg ${
              darkMode ? 'bg-[#1a1d3f] text-indigo-300' : 'bg-indigo-50 text-indigo-700'
            }`}
          >
            {subMode === 'dictation'
              ? 'Nghe âm thanh & Gõ lại từ'
              : 'Nghĩa tiếng Việt'}
          </span>

          <span className="text-xs opacity-65">{currentCard.tag}</span>
        </div>

        {/* Prompt Display */}
        <div className="min-h-[120px] flex flex-col items-center justify-center text-center mb-7">
          {subMode === 'dictation' ? (
            <div className="flex flex-col items-center gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    speakText(currentCard.hanzi, 'zh-CN', { rate: 0.88, tag: 'normal' })
                  }
                  className="px-5 py-3.5 rounded-2xl bg-[#4255ff] hover:bg-[#3244e8] text-white font-bold text-sm flex items-center gap-2 shadow-lg shadow-indigo-500/30 cursor-pointer transition"
                >
                  <Volume2 className="w-5 h-5" />
                  <span>Nghe chuẩn</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    speakText(currentCard.hanzi, 'zh-CN', { rate: 0.56, tag: 'slow' })
                  }
                  className={`px-4 py-3.5 rounded-2xl border font-bold text-sm flex items-center gap-2 cursor-pointer transition ${
                    darkMode
                      ? 'border-[#49588a] bg-[#1a1d3f] hover:bg-[#242958] text-amber-300'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-amber-700'
                  }`}
                >
                  <Turtle className="w-5 h-5" />
                  <span>Nghe chậm 0.6x</span>
                </button>
              </div>
              <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Gợi ý từ loại: {currentCard.tag} (Chấp nhận gõ Chữ Hán hoặc Pinyin)
              </p>
            </div>
          ) : (
            <>
              <div className="text-2xl sm:text-3xl font-bold leading-relaxed max-w-2xl mb-2">
                {currentCard.meaning}
              </div>
              <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Độ dài: {currentCard.hanzi.length} chữ Hán
              </p>
            </>
          )}
        </div>

        {/* Input Form */}
        <form onSubmit={checkAnswer} className="space-y-4">
          <div className="relative">
            <input
              ref={inputRef}
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              readOnly={resultState !== 'idle'}
              placeholder={
                subMode === 'vi-to-hanzi'
                  ? 'Nhập chữ Hán (ví dụ: 明山秀水)...'
                  : subMode === 'vi-to-pinyin'
                  ? 'Nhập Pinyin không dấu hoặc có dấu (ví dụ: ming shan xiu shui)...'
                  : 'Nhập chữ Hán hoặc Pinyin bạn vừa nghe được...'
              }
              className={`w-full px-5 py-4 rounded-2xl text-lg sm:text-xl font-hanzi font-semibold border-2 outline-none transition ${
                resultState === 'correct'
                  ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                  : resultState === 'wrong'
                  ? 'border-rose-400 bg-rose-500/15 text-rose-200'
                  : darkMode
                  ? 'bg-[#1a1d3f] border-[#43517c] focus:border-[#4255ff] text-white placeholder:text-slate-500'
                  : 'bg-slate-50 border-slate-300 focus:border-[#4255ff] text-slate-900 placeholder:text-slate-400'
              }`}
            />
          </div>

          {resultState === 'idle' ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleHint}
                  className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    darkMode
                      ? 'border-amber-400/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300'
                      : 'border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800'
                  }`}
                >
                  <Lightbulb className="w-4 h-4" />
                  <span>Gợi ý 1 chữ</span>
                </button>

                <button
                  type="button"
                  onClick={handleGiveUp}
                  className={`px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    darkMode
                      ? 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                      : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  Không nhớ (Xem đáp án)
                </button>
              </div>

              <button
                type="submit"
                className="px-6 py-3 rounded-xl bg-[#4255ff] hover:bg-[#3244e8] text-white font-bold text-sm transition shadow-lg shadow-indigo-500/25 cursor-pointer"
              >
                Kiểm tra (Enter)
              </button>
            </div>
          ) : (
            /* Post-Answer Feedback Box */
            <div
              className={`p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                resultState === 'correct'
                  ? darkMode
                    ? 'bg-emerald-500/15 border-emerald-500/40'
                    : 'bg-emerald-50 border-emerald-200'
                  : darkMode
                  ? 'bg-rose-500/15 border-rose-500/40'
                  : 'bg-rose-50 border-rose-200'
              }`}
            >
              <div>
                <div className="flex items-center gap-2 mb-1">
                  {resultState === 'correct' ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                  ) : (
                    <XCircle className="w-5 h-5 text-rose-400" />
                  )}
                  <span
                    className={`font-extrabold text-sm ${
                      resultState === 'correct' ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {resultState === 'correct'
                      ? 'Tuyệt vời! Bạn viết hoàn toàn chính xác!'
                      : 'Đáp án chuẩn là:'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 mt-1">
                  <span className="font-hanzi text-2xl font-bold">{currentCard.hanzi}</span>
                  <span className="text-base font-medium text-indigo-300">
                    {currentCard.pinyin}
                  </span>
                  <button
                    type="button"
                    onClick={() => speakText(currentCard.hanzi, 'zh-CN')}
                    className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 cursor-pointer"
                    title="Nghe lại"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="text-sm opacity-90 mt-1">Nghĩa: {currentCard.meaning}</div>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-3 rounded-xl bg-[#4255ff] hover:bg-[#3244e8] text-white font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer shrink-0"
              >
                <span>Tiếp tục (Enter)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
