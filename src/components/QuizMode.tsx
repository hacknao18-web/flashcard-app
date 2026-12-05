import { useState, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  Volume2,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Trophy,
  Flame,
  SlidersHorizontal,
  ArrowRight,
  Eye,
  EyeOff,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import type { VocabCard } from '../data/vocabStore';
import {
  generateQuizQuestions,
  type QuizDirection,
  type QuizQuestion,
} from '../utils/quizGenerator';
import { speakText } from '../utils/speech';

interface QuizModeProps {
  deckTitle: string;
  deckCards: VocabCard[];
  darkMode: boolean;
  onMarkCardStatus: (
    cardId: string,
    status: 'learning' | 'known',
    confusedWithCardId?: string
  ) => void;
}

interface AnswerRecord {
  question: QuizQuestion;
  selectedCard: VocabCard;
  isCorrect: boolean;
}

export default function QuizMode({
  deckTitle,
  deckCards,
  darkMode,
  onMarkCardStatus,
}: QuizModeProps) {
  // Quiz configuration
  const [direction, setDirection] = useState<QuizDirection>('zh-to-vi');
  const [questionCount, setQuestionCount] = useState<number>(0); // 0 = All cards in deck
  const [showPinyinHint, setShowPinyinHint] = useState<boolean>(true);
  const [autoAdvance, setAutoAdvance] = useState<boolean>(false);
  const [showSettings, setShowSettings] = useState<boolean>(false);

  // Quiz session state
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState<number>(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [streak, setStreak] = useState<number>(0);
  const [bestStreak, setBestStreak] = useState<number>(0);
  const [isFinished, setIsFinished] = useState<boolean>(false);

  const startNewQuiz = useCallback(
    (customCards?: VocabCard[], customDir?: QuizDirection, customLimit?: number) => {
      const source = customCards ?? deckCards;
      const dir = customDir ?? direction;
      const limit = customLimit !== undefined ? customLimit : questionCount;
      const generated = generateQuizQuestions(
        source,
        dir,
        limit > 0 ? Math.min(limit, source.length) : undefined,
        true
      );
      setQuestions(generated);
      setCurrentIdx(0);
      setSelectedOptionId(null);
      setRecords([]);
      setStreak(0);
      setBestStreak(0);
      setIsFinished(false);
    },
    [deckCards, direction, questionCount]
  );

  // Initialize / re-generate when deck changes
  useEffect(() => {
    startNewQuiz(deckCards, direction, questionCount);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckCards]);

  const currentQuestion = questions[currentIdx] || null;
  const isAnswered = selectedOptionId !== null;

  const goNextQuestion = useCallback(() => {
    if (currentIdx < questions.length - 1) {
      setCurrentIdx((prev) => prev + 1);
      setSelectedOptionId(null);
    } else {
      setIsFinished(true);
      confetti({
        particleCount: 90,
        spread: 70,
        origin: { y: 0.6 },
      });
    }
  }, [currentIdx, questions.length]);

  const handleSelectOption = useCallback(
    (chosenCard: VocabCard) => {
      if (!currentQuestion || isAnswered) return;

      setSelectedOptionId(chosenCard.id);
      const correct = chosenCard.id === currentQuestion.target.id;

      // Sync learning status + exact confused rival card back to SRS & Mistake Bank!
      onMarkCardStatus(
        currentQuestion.target.id,
        correct ? 'known' : 'learning',
        correct ? undefined : chosenCard.id
      );

      // Pronounce Chinese word upon answering so learner reinforces audio memory
      speakText(currentQuestion.target.hanzi, 'zh-CN');

      setRecords((prev) => [
        ...prev,
        {
          question: currentQuestion,
          selectedCard: chosenCard,
          isCorrect: correct,
        },
      ]);

      if (correct) {
        setStreak((prev) => {
          const next = prev + 1;
          setBestStreak((b) => Math.max(b, next));
          return next;
        });
        if (autoAdvance) {
          setTimeout(() => {
            goNextQuestion();
          }, 950);
        }
      } else {
        setStreak(0);
      }
    },
    [currentQuestion, isAnswered, onMarkCardStatus, autoAdvance, goNextQuestion]
  );

  // Keyboard shortcuts: 1, 2, 3, 4 to pick option; Enter / Space to continue after answering
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT')) return;
      if (isFinished || !currentQuestion) return;

      if (!isAnswered) {
        if (['1', '2', '3', '4'].includes(e.key)) {
          e.preventDefault();
          const idx = parseInt(e.key, 10) - 1;
          const opt = currentQuestion.options[idx];
          if (opt) handleSelectOption(opt.card);
        }
      } else {
        if (e.key === 'Enter' || e.code === 'Space' || e.code === 'ArrowRight') {
          e.preventDefault();
          goNextQuestion();
        }
      }

      if (e.key.toLowerCase() === 'a' && currentQuestion) {
        e.preventDefault();
        speakText(currentQuestion.target.hanzi, 'zh-CN');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentQuestion, isAnswered, isFinished, handleSelectOption, goNextQuestion]);

  if (deckCards.length < 4) {
    return (
      <div
        className={`p-8 rounded-3xl border text-center ${
          darkMode ? 'bg-[#2e3856]/50 border-[#3d4a70]' : 'bg-white border-slate-200'
        }`}
      >
        <p className="font-semibold">Cần ít nhất 4 từ vựng trong bộ lọc để tạo câu hỏi trắc nghiệm.</p>
      </div>
    );
  }

  const correctCount = records.filter((r) => r.isCorrect).length;
  const wrongRecords = records.filter((r) => !r.isCorrect);
  const scorePercent =
    questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

  // ================= QUIZ RESULTS SCREEN =================
  if (isFinished) {
    return (
      <div className="space-y-6">
        <div
          className={`rounded-3xl border p-7 sm:p-10 text-center shadow-xl ${
            darkMode ? 'bg-[#2e3856] border-[#3d4a70]' : 'bg-white border-slate-200'
          }`}
        >
          <div className="w-16 h-16 mx-auto rounded-2xl bg-[#4255ff]/20 text-[#7b89ff] flex items-center justify-center mb-4">
            <Trophy className="w-9 h-9" />
          </div>

          <h2 className="text-2xl sm:text-3xl font-extrabold mb-1">
            Kết quả bài Trắc nghiệm: {scorePercent}%
          </h2>
          <p className={`text-sm mb-6 ${darkMode ? 'text-slate-300' : 'text-slate-500'}`}>
            {deckTitle} • Đúng {correctCount}/{questions.length} câu • Chuỗi đúng cao nhất:{' '}
            <strong className="text-amber-400">{bestStreak} 🔥</strong>
          </p>

          <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto mb-7">
            <div
              className={`p-4 rounded-2xl border ${
                darkMode ? 'bg-[#1a1d3f] border-emerald-500/30' : 'bg-emerald-50 border-emerald-200'
              }`}
            >
              <div className="text-2xl font-extrabold text-emerald-400">{correctCount}</div>
              <div className="text-xs font-semibold opacity-80">Câu đúng</div>
            </div>
            <div
              className={`p-4 rounded-2xl border ${
                darkMode ? 'bg-[#1a1d3f] border-rose-500/30' : 'bg-rose-50 border-rose-200'
              }`}
            >
              <div className="text-2xl font-extrabold text-rose-400">{wrongRecords.length}</div>
              <div className="text-xs font-semibold opacity-80">Câu nhầm bẫy</div>
            </div>
            <div
              className={`p-4 rounded-2xl border ${
                darkMode ? 'bg-[#1a1d3f] border-amber-500/30' : 'bg-amber-50 border-amber-200'
              }`}
            >
              <div className="text-2xl font-extrabold text-amber-400">{bestStreak}</div>
              <div className="text-xs font-semibold opacity-80">Chuỗi liên tiếp</div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            {wrongRecords.length > 0 && (
              <button
                onClick={() => {
                  const missedCards = wrongRecords.map((r) => r.question.target);
                  startNewQuiz(missedCards, direction, 0);
                }}
                className="px-5 py-3 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-sm transition shadow-lg shadow-rose-500/25 cursor-pointer"
              >
                Làm lại {wrongRecords.length} câu vừa sai
              </button>
            )}

            <button
              onClick={() => startNewQuiz(deckCards, direction, questionCount)}
              className="px-5 py-3 rounded-xl bg-[#4255ff] hover:bg-[#3244e8] text-white font-bold text-sm transition shadow-lg shadow-indigo-500/25 cursor-pointer flex items-center gap-2"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Đề trắc nghiệm mới (Trộn lại bẫy)</span>
            </button>
          </div>
        </div>

        {/* Detailed Review of Wrong Answers (Crucial when distractors are confusing!) */}
        {wrongRecords.length > 0 && (
          <div
            className={`rounded-3xl border p-6 sm:p-8 ${
              darkMode ? 'bg-[#161838] border-[#2e3856]' : 'bg-white border-slate-200'
            }`}
          >
            <h3 className="text-lg font-extrabold flex items-center gap-2 mb-4 text-rose-400">
              <AlertTriangle className="w-5 h-5" />
              Phân tích các câu bị đánh lừa ({wrongRecords.length})
            </h3>
            <div className="space-y-3">
              {wrongRecords.map((rec, idx) => (
                <div
                  key={idx}
                  className={`p-4 rounded-2xl border grid grid-cols-1 md:grid-cols-2 gap-4 ${
                    darkMode ? 'bg-[#2e3856]/55 border-[#3d4a70]' : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <div>
                    <div className="text-xs font-bold uppercase text-emerald-400 mb-1">
                      ✓ Đáp án đúng
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-hanzi text-xl font-bold">{rec.question.target.hanzi}</span>
                      <span className="text-sm text-indigo-300">({rec.question.target.pinyin})</span>
                      <button
                        onClick={() => speakText(rec.question.target.hanzi, 'zh-CN')}
                        className="p-1 rounded hover:bg-white/10 cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-sm mt-1 font-medium">{rec.question.target.meaning}</p>
                  </div>

                  <div className="border-t md:border-t-0 md:border-l border-slate-500/20 pt-3 md:pt-0 md:pl-4">
                    <div className="text-xs font-bold uppercase text-rose-400 mb-1">
                      ✗ Bạn đã chọn nhầm sang
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-hanzi text-lg font-bold opacity-90">
                        {rec.selectedCard.hanzi}
                      </span>
                      <span className="text-xs opacity-75">({rec.selectedCard.pinyin})</span>
                    </div>
                    <p className="text-sm mt-1 opacity-85">{rec.selectedCard.meaning}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  if (!currentQuestion) return null;

  const progressPct = Math.round(
    ((currentIdx + (isAnswered ? 1 : 0)) / questions.length) * 100
  );

  return (
    <div>
      {/* Top Quiz Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <span
            className={`text-xs font-bold px-3 py-1.5 rounded-xl border ${
              darkMode
                ? 'bg-[#161838] border-[#2e3856] text-slate-200'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            Câu {currentIdx + 1} / {questions.length}
          </span>

          <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
            Đúng: {correctCount}
          </span>

          {streak >= 2 && (
            <span className="inline-flex items-center gap-1 text-xs font-extrabold px-3 py-1.5 rounded-xl bg-amber-500/20 text-amber-300 border border-amber-400/30 animate-pulse">
              <Flame className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              Streak {streak}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Hide/Show Pinyin for EXTRA HARD Trap Mode! */}
          <button
            onClick={() => setShowPinyinHint((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              !showPinyinHint
                ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                : darkMode
                ? 'bg-[#161838] border-[#2e3856] text-slate-300 hover:border-slate-500'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
            title="Ẩn Pinyin sẽ tăng độ khó gấp đôi với các cặp chữ Hán giống nhau (như 考证/考察, 规模/规则)"
          >
            {showPinyinHint ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{showPinyinHint ? 'Hiện Pinyin' : 'Ẩn Pinyin (Siêu khó)'}</span>
          </button>

          <button
            onClick={() => setShowSettings((prev) => !prev)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              showSettings
                ? 'border-[#4255ff] bg-[#4255ff]/20 text-[#8f9bff]'
                : darkMode
                ? 'bg-[#161838] border-[#2e3856] text-slate-300 hover:border-slate-500'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Tuỳ chỉnh đề</span>
          </button>
        </div>
      </div>

      {/* Collapsible Quiz Settings Panel */}
      {showSettings && (
        <div
          className={`mb-5 p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-4 text-xs ${
            darkMode ? 'bg-[#161838] border-[#2e3856]' : 'bg-white border-slate-200 shadow-xs'
          }`}
        >
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="font-bold opacity-75">Chiều hỏi:</span>
              {(
                [
                  { id: 'zh-to-vi', label: 'Trung → Việt' },
                  { id: 'vi-to-zh', label: 'Việt → Trung' },
                  { id: 'mixed', label: 'Trộn cả 2 chiều' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  onClick={() => {
                    setDirection(item.id);
                    startNewQuiz(deckCards, item.id, questionCount);
                  }}
                  className={`px-3 py-1.5 rounded-lg font-bold border transition cursor-pointer ${
                    direction === item.id
                      ? 'bg-[#4255ff] border-[#4255ff] text-white'
                      : darkMode
                      ? 'border-[#2e3856] text-slate-300 hover:bg-white/5'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <span className="font-bold opacity-75">Số câu:</span>
              {[
                { val: 10, label: '10 câu' },
                { val: 20, label: '20 câu' },
                { val: 0, label: `Tất cả (${deckCards.length})` },
              ].map((opt) => (
                <button
                  key={opt.val}
                  onClick={() => {
                    setQuestionCount(opt.val);
                    startNewQuiz(deckCards, direction, opt.val);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg font-bold border transition cursor-pointer ${
                    questionCount === opt.val
                      ? 'bg-[#4255ff] border-[#4255ff] text-white'
                      : darkMode
                      ? 'border-[#2e3856] text-slate-300 hover:bg-white/5'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer select-none font-semibold">
            <input
              type="checkbox"
              checked={autoAdvance}
              onChange={(e) => setAutoAdvance(e.target.checked)}
              className="rounded accent-[#4255ff]"
            />
            <span>Tự chuyển câu khi trả lời đúng</span>
          </label>
        </div>
      )}

      {/* Progress Bar */}
      <div className="w-full h-1.5 rounded-full bg-slate-500/20 overflow-hidden mb-5">
        <div
          className="h-full bg-[#4255ff] transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* ================= QUIZLET LEARN QUESTION CARD ================= */}
      <div
        className={`rounded-3xl border p-6 sm:p-9 shadow-xl transition-colors ${
          darkMode
            ? 'bg-[#2e3856] border-[#3d4a70] shadow-black/30'
            : 'bg-white border-slate-200 shadow-slate-200/70'
        }`}
      >
        {/* Question Header */}
        <div className="flex items-center justify-between gap-2 mb-6">
          <div className="flex items-center gap-2">
            <span
              className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg ${
                darkMode ? 'bg-[#1a1d3f] text-indigo-300' : 'bg-indigo-50 text-indigo-700'
              }`}
            >
              {currentQuestion.direction === 'zh-to-vi'
                ? 'Thuật ngữ tiếng Trung'
                : 'Nghĩa tiếng Việt'}
            </span>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-400/20">
              <Sparkles className="w-3 h-3" />
              Đáp án gây nhiễu cao
            </span>
          </div>

          {currentQuestion.direction === 'zh-to-vi' && (
            <button
              onClick={() => speakText(currentQuestion.target.hanzi, 'zh-CN')}
              className={`p-2.5 rounded-full transition cursor-pointer ${
                darkMode ? 'hover:bg-white/10 text-slate-200' : 'hover:bg-slate-100 text-slate-600'
              }`}
              title="Nghe phát âm (Phím A)"
            >
              <Volume2 className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Question Prompt Body */}
        <div className="min-h-[120px] flex flex-col items-center justify-center text-center mb-8 px-2">
          {currentQuestion.direction === 'zh-to-vi' ? (
            <>
              <div className="font-hanzi text-4xl sm:text-5xl font-bold tracking-wide mb-2.5">
                {currentQuestion.target.hanzi}
              </div>
              {(showPinyinHint || isAnswered) && (
                <div
                  className={`text-lg sm:text-xl font-medium ${
                    darkMode ? 'text-indigo-300' : 'text-indigo-600'
                  }`}
                >
                  {currentQuestion.target.pinyin}
                </div>
              )}
            </>
          ) : (
            <div className="text-2xl sm:text-3xl font-bold leading-relaxed max-w-2xl">
              {currentQuestion.target.meaning}
            </div>
          )}
        </div>

        {/* Subtitle instruction */}
        <div className="flex items-center justify-between mb-3">
          <span
            className={`text-xs font-bold uppercase tracking-wider ${
              darkMode ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            Chọn đáp án đúng (Phím 1 – 4)
          </span>
          <span className="text-xs opacity-60">{currentQuestion.target.tag}</span>
        </div>

        {/* 4 High-Distractor Options Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {currentQuestion.options.map((opt, idx) => {
            const isSelected = selectedOptionId === opt.card.id;
            const isRightOption = opt.isCorrect;

            let cardStyle = darkMode
              ? 'border-[#46537d] bg-[#232b45] hover:border-[#7b89ff] hover:bg-[#283252]'
              : 'border-slate-200 bg-slate-50/70 hover:border-indigo-400 hover:bg-indigo-50/40';

            if (isAnswered) {
              if (isRightOption) {
                cardStyle = darkMode
                  ? 'border-emerald-400 bg-emerald-500/20 text-emerald-100 ring-2 ring-emerald-400/30'
                  : 'border-emerald-500 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/20';
              } else if (isSelected && !isRightOption) {
                cardStyle = darkMode
                  ? 'border-rose-400 bg-rose-500/20 text-rose-100'
                  : 'border-rose-500 bg-rose-50 text-rose-950';
              } else {
                cardStyle = darkMode
                  ? 'border-[#364163] bg-[#1e253d] opacity-55'
                  : 'border-slate-200 bg-slate-50 opacity-55';
              }
            }

            return (
              <button
                key={opt.card.id}
                onClick={() => handleSelectOption(opt.card)}
                disabled={isAnswered}
                className={`text-left p-4 sm:p-5 rounded-2xl border-2 transition-all flex items-start gap-3.5 ${cardStyle} ${
                  isAnswered ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
                }`}
              >
                {/* Number badge or Check/Cross icon */}
                <div className="mt-0.5 shrink-0">
                  {isAnswered && isRightOption ? (
                    <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                  ) : isAnswered && isSelected && !isRightOption ? (
                    <XCircle className="w-6 h-6 text-rose-400" />
                  ) : (
                    <span
                      className={`w-6 h-6 rounded-lg text-xs font-extrabold flex items-center justify-center border ${
                        darkMode
                          ? 'border-[#4f5f8f] bg-[#1a1d3f] text-slate-300'
                          : 'border-slate-300 bg-white text-slate-600'
                      }`}
                    >
                      {idx + 1}
                    </span>
                  )}
                </div>

                {/* Option Text + Post-Answer Trap Breakdown */}
                <div className="flex-1 min-w-0">
                  {currentQuestion.direction === 'zh-to-vi' ? (
                    <>
                      <div className="text-sm sm:text-base font-semibold leading-snug">
                        {opt.card.meaning}
                      </div>
                      {/* After answering, reveal which Chinese word this distractor actually belongs to! */}
                      {isAnswered && (
                        <div className="mt-2 pt-2 border-t border-current/15 text-xs flex items-center gap-2 opacity-90">
                          <span className="font-hanzi font-bold text-sm">{opt.card.hanzi}</span>
                          <span>({opt.card.pinyin})</span>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <div className="font-hanzi text-xl sm:text-2xl font-bold leading-tight">
                        {opt.card.hanzi}
                      </div>
                      {(showPinyinHint || isAnswered) && (
                        <div
                          className={`text-xs sm:text-sm font-medium mt-1 ${
                            darkMode ? 'text-indigo-300' : 'text-indigo-600'
                          }`}
                        >
                          {opt.card.pinyin}
                        </div>
                      )}
                      {/* After answering, reveal the true Vietnamese meaning of each distractor! */}
                      {isAnswered && (
                        <div className="mt-2 pt-2 border-t border-current/15 text-xs opacity-90">
                          Nghĩa: {opt.card.meaning}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* Feedback Banner & Continue Button */}
        {isAnswered && (
          <div
            className={`mt-6 pt-5 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              darkMode ? 'border-[#3d4a70]' : 'border-slate-200'
            }`}
          >
            <div>
              {selectedOptionId === currentQuestion.target.id ? (
                <div className="text-emerald-400 font-extrabold text-sm sm:text-base flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  <span>Chính xác! Bạn không bị đánh lừa bởi các phương án nhiễu!</span>
                </div>
              ) : (
                <div className="text-rose-400 font-bold text-sm sm:text-base">
                  <span>Chưa đúng! Hãy xem kỹ đối chiếu chữ Hán & nghĩa của từng đáp án ở trên nhé.</span>
                </div>
              )}
            </div>

            <button
              onClick={goNextQuestion}
              className="px-6 py-3 rounded-xl bg-[#4255ff] hover:bg-[#3244e8] text-white font-bold text-sm transition flex items-center justify-center gap-2 cursor-pointer shrink-0 shadow-lg shadow-indigo-500/25"
            >
              <span>{currentIdx < questions.length - 1 ? 'Câu tiếp theo' : 'Xem kết quả'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
