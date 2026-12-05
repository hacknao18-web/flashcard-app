import { useState, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  Volume2,
  RotateCcw,
  SlidersHorizontal,
  Send,
} from 'lucide-react';
import type { VocabCard } from '../data/vocabStore';
import { generateMixedTest, type MixedTestQuestion } from '../utils/quizGenerator';
import { speakText } from '../utils/speech';

interface TestModeProps {
  deckTitle: string;
  deckCards: VocabCard[];
  darkMode: boolean;
  onMarkCardStatus: (cardId: string, status: 'learning' | 'known') => void;
}

function normalizeAnswer(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[0-9\-'\s’]/g, '')
    .trim();
}

export default function TestMode({
  deckTitle,
  deckCards,
  darkMode,
  onMarkCardStatus,
}: TestModeProps) {
  const [questionLimit, setQuestionLimit] = useState<number>(20);
  const [enableTF, setEnableTF] = useState<boolean>(true);
  const [enableMC, setEnableMC] = useState<boolean>(true);
  const [enableWritten, setEnableWritten] = useState<boolean>(true);
  const [showConfig, setShowConfig] = useState<boolean>(false);

  const [questions, setQuestions] = useState<MixedTestQuestion[]>([]);
  // Store user answers by question.id:
  // - true-false: 'true' | 'false'
  // - multiple-choice: selected cardId
  // - written: typed text
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState<boolean>(false);

  const createNewTest = useCallback(
    (
      limit = questionLimit,
      types = {
        trueFalse: enableTF,
        multipleChoice: enableMC,
        written: enableWritten,
      }
    ) => {
      const count = limit === 0 ? deckCards.length : Math.min(limit, deckCards.length);
      const generated = generateMixedTest(deckCards, count, types);
      setQuestions(generated);
      setAnswers({});
      setSubmitted(false);
      window.scrollTo({ top: 140, behavior: 'smooth' });
    },
    [deckCards, questionLimit, enableTF, enableMC, enableWritten]
  );

  useEffect(() => {
    createNewTest();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deckCards]);

  const isQuestionCorrect = (q: MixedTestQuestion): boolean => {
    const ans = answers[q.id];
    if (!ans) return false;

    if (q.type === 'true-false') {
      return (ans === 'true') === q.isTruePair;
    }
    if (q.type === 'multiple-choice') {
      return ans === q.quiz.target.id;
    }
    // written: accept Chinese characters OR Pinyin
    const cleanInput = ans.replace(/\s+/g, '').trim();
    const matchHanzi = cleanInput === q.target.hanzi.replace(/\s+/g, '').trim();
    const matchPinyin = normalizeAnswer(ans) === normalizeAnswer(q.target.pinyin);
    return matchHanzi || matchPinyin;
  };

  const handleSubmitTest = () => {
    setSubmitted(true);
    let correct = 0;

    questions.forEach((q) => {
      const ok = isQuestionCorrect(q);
      if (ok) correct++;
      const targetId = q.type === 'multiple-choice' ? q.quiz.target.id : q.target.id;
      onMarkCardStatus(targetId, ok ? 'known' : 'learning');
    });

    if (questions.length > 0 && correct / questions.length >= 0.7) {
      confetti({
        particleCount: 95,
        spread: 75,
        origin: { y: 0.6 },
      });
    }
    window.scrollTo({ top: 140, behavior: 'smooth' });
  };

  const answeredCount = questions.filter((q) => (answers[q.id] || '').trim().length > 0).length;
  const correctTotal = submitted ? questions.filter((q) => isQuestionCorrect(q)).length : 0;
  const score100 =
    submitted && questions.length > 0
      ? Math.round((correctTotal / questions.length) * 100)
      : 0;

  if (deckCards.length < 4) {
    return (
      <div
        className={`p-8 rounded-3xl border text-center ${
          darkMode ? 'bg-[#2e3856]/50 border-[#3d4a70]' : 'bg-white border-slate-200'
        }`}
      >
        <p className="font-semibold">Cần ít nhất 4 thuật ngữ trong học phần để tạo đề Kiểm tra.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Test Header & Configuration Bar */}
      <div
        className={`p-5 rounded-3xl border flex flex-wrap items-center justify-between gap-4 ${
          darkMode ? 'bg-[#161838] border-[#2e3856]' : 'bg-white border-slate-200 shadow-xs'
        }`}
      >
        <div>
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-5 h-5 text-[#4255ff]" />
            <h2 className="font-extrabold text-base sm:text-lg">
              Đề Kiểm Tra Tổng Hợp ({questions.length} câu)
            </h2>
          </div>
          <p className={`text-xs mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
            {deckTitle} • Đã trả lời: <strong>{answeredCount}</strong>/{questions.length} câu
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowConfig((s) => !s)}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
              showConfig
                ? 'border-[#4255ff] bg-[#4255ff]/20 text-[#8f9bff]'
                : darkMode
                ? 'border-[#2e3856] bg-[#1e224d] text-slate-200 hover:border-slate-500'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Cấu hình đề thi</span>
          </button>

          <button
            onClick={() => createNewTest()}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
              darkMode
                ? 'border-[#2e3856] bg-[#1e224d] text-slate-200 hover:border-slate-500'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Tạo đề mới</span>
          </button>
        </div>
      </div>

      {/* Collapsible Test Setup */}
      {showConfig && (
        <div
          className={`p-5 rounded-3xl border space-y-4 text-xs ${
            darkMode ? 'bg-[#1a1d3f] border-[#2e3856]' : 'bg-white border-slate-200 shadow-xs'
          }`}
        >
          <div className="flex flex-wrap items-center gap-4">
            <span className="font-bold opacity-80">Số lượng câu hỏi:</span>
            {[
              { v: 12, label: '12 câu (Nhanh)' },
              { v: 20, label: '20 câu (Chuẩn)' },
              { v: 0, label: `Tất cả (${deckCards.length} câu)` },
            ].map((item) => (
              <button
                key={item.v}
                onClick={() => {
                  setQuestionLimit(item.v);
                  createNewTest(item.v, {
                    trueFalse: enableTF,
                    multipleChoice: enableMC,
                    written: enableWritten,
                  });
                }}
                className={`px-3 py-1.5 rounded-lg font-bold border transition cursor-pointer ${
                  questionLimit === item.v
                    ? 'bg-[#4255ff] border-[#4255ff] text-white'
                    : darkMode
                    ? 'border-[#2e3856] text-slate-300'
                    : 'border-slate-200 text-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-2 border-t border-slate-500/15">
            <span className="font-bold opacity-80">Dạng câu hỏi kết hợp:</span>
            <label className="flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={enableTF}
                onChange={(e) => {
                  const next = e.target.checked;
                  setEnableTF(next);
                  createNewTest(questionLimit, {
                    trueFalse: next,
                    multipleChoice: enableMC,
                    written: enableWritten,
                  });
                }}
                className="accent-[#4255ff]"
              />
              <span>Đúng / Sai (Bẫy nhiễu)</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={enableMC}
                onChange={(e) => {
                  const next = e.target.checked;
                  setEnableMC(next);
                  createNewTest(questionLimit, {
                    trueFalse: enableTF,
                    multipleChoice: next,
                    written: enableWritten,
                  });
                }}
                className="accent-[#4255ff]"
              />
              <span>Trắc nghiệm 4 đáp án</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer font-semibold">
              <input
                type="checkbox"
                checked={enableWritten}
                onChange={(e) => {
                  const next = e.target.checked;
                  setEnableWritten(next);
                  createNewTest(questionLimit, {
                    trueFalse: enableTF,
                    multipleChoice: enableMC,
                    written: next,
                  });
                }}
                className="accent-[#4255ff]"
              />
              <span>Tự luận gõ từ</span>
            </label>
          </div>
        </div>
      )}

      {/* Score Summary Banner if Submitted */}
      {submitted && (
        <div
          className={`p-6 sm:p-8 rounded-3xl border-2 text-center shadow-xl ${
            darkMode
              ? 'bg-[#252d4d] border-[#4255ff]'
              : 'bg-indigo-50/70 border-[#4255ff]'
          }`}
        >
          <div className="text-4xl sm:text-5xl font-extrabold text-[#6877ff] mb-2">
            {score100} / 100 điểm
          </div>
          <p className="text-sm font-semibold mb-4">
            Bạn làm đúng <strong className="text-emerald-400">{correctTotal}</strong> trên tổng số{' '}
            <strong>{questions.length}</strong> câu hỏi!
          </p>
          <button
            onClick={() => createNewTest()}
            className="px-5 py-2.5 rounded-xl bg-[#4255ff] hover:bg-[#3244e8] text-white font-bold text-xs transition cursor-pointer inline-flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Làm đề thi mới</span>
          </button>
        </div>
      )}

      {/* Questions List */}
      <div className="space-y-5">
        {questions.map((q, index) => {
          const correct = submitted ? isQuestionCorrect(q) : false;
          const userAns = answers[q.id] || '';
          const baseCard = q.type === 'multiple-choice' ? q.quiz.target : q.target;

          return (
            <div
              key={q.id}
              className={`p-6 sm:p-7 rounded-3xl border-2 transition ${
                submitted
                  ? correct
                    ? darkMode
                      ? 'bg-[#24343c] border-emerald-500/60'
                      : 'bg-emerald-50/50 border-emerald-400'
                    : darkMode
                    ? 'bg-[#362438] border-rose-500/60'
                    : 'bg-rose-50/50 border-rose-400'
                  : darkMode
                  ? 'bg-[#2e3856] border-[#3d4a70]'
                  : 'bg-white border-slate-200 shadow-xs'
              }`}
            >
              {/* Question Top Metadata */}
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#4255ff]/20 text-[#8f9bff]">
                    Câu {index + 1}
                  </span>
                  <span className="text-xs font-semibold opacity-70">
                    {q.type === 'true-false'
                      ? 'Đúng / Sai'
                      : q.type === 'multiple-choice'
                      ? 'Trắc nghiệm'
                      : 'Tự luận'}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => speakText(baseCard.hanzi, 'zh-CN')}
                  className="p-2 rounded-full hover:bg-white/10 transition cursor-pointer"
                  title="Nghe phát âm tiếng Trung"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>

              {/* 1. TRUE / FALSE RENDER */}
              {q.type === 'true-false' && (
                <div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-black/10 mb-4">
                    <div className="sm:border-r border-slate-500/25 sm:pr-4">
                      <div className="text-[11px] uppercase font-bold opacity-60 mb-1">
                        Thuật ngữ
                      </div>
                      <div className="font-hanzi text-2xl font-bold">{q.target.hanzi}</div>
                      <div className="text-sm text-indigo-300 mt-0.5">{q.target.pinyin}</div>
                    </div>
                    <div>
                      <div className="text-[11px] uppercase font-bold opacity-60 mb-1">
                        Nghĩa được ghép
                      </div>
                      <div className="text-base sm:text-lg font-semibold">
                        {q.shownMeaningCard.meaning}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { val: 'true', label: 'Đúng' },
                      { val: 'false', label: 'Sai' },
                    ].map((btn) => {
                      const picked = userAns === btn.val;
                      return (
                        <button
                          key={btn.val}
                          type="button"
                          disabled={submitted}
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: btn.val }))
                          }
                          className={`py-3 px-4 rounded-xl border-2 font-bold text-sm transition cursor-pointer disabled:cursor-default ${
                            picked
                              ? 'border-[#4255ff] bg-[#4255ff] text-white'
                              : darkMode
                              ? 'border-[#46537d] bg-[#202742] hover:border-indigo-400'
                              : 'border-slate-200 bg-slate-50 hover:border-indigo-400'
                          }`}
                        >
                          {btn.label}
                        </button>
                      );
                    })}
                  </div>

                  {submitted && (
                    <div className="mt-4 pt-3 border-t border-current/15 text-xs sm:text-sm">
                      {correct ? (
                        <span className="text-emerald-400 font-bold flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4" /> Chính xác!{' '}
                          {!q.isTruePair &&
                            `(${q.target.hanzi} thực chất có nghĩa là: "${q.target.meaning}")`}
                        </span>
                      ) : (
                        <span className="text-rose-400 font-bold flex items-center gap-1.5">
                          <XCircle className="w-4 h-4" /> Đáp án đúng là{' '}
                          <u>{q.isTruePair ? 'ĐÚNG' : 'SAI'}</u> — Nghĩa chuẩn của{' '}
                          <strong>{q.target.hanzi}</strong> là: "{q.target.meaning}".
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* 2. MULTIPLE CHOICE RENDER */}
              {q.type === 'multiple-choice' && (
                <div>
                  <div className="mb-5">
                    {q.quiz.direction === 'zh-to-vi' ? (
                      <>
                        <div className="font-hanzi text-2xl sm:text-3xl font-bold">
                          {q.quiz.target.hanzi}
                        </div>
                        <div className="text-sm text-indigo-300 mt-1">
                          {q.quiz.target.pinyin}
                        </div>
                      </>
                    ) : (
                      <div className="text-lg sm:text-xl font-bold">
                        {q.quiz.target.meaning}
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {q.quiz.options.map((opt) => {
                      const picked = userAns === opt.card.id;
                      return (
                        <button
                          key={opt.card.id}
                          type="button"
                          disabled={submitted}
                          onClick={() =>
                            setAnswers((prev) => ({ ...prev, [q.id]: opt.card.id }))
                          }
                          className={`text-left p-3.5 rounded-xl border-2 transition cursor-pointer disabled:cursor-default ${
                            submitted && opt.isCorrect
                              ? 'border-emerald-400 bg-emerald-500/20'
                              : submitted && picked && !opt.isCorrect
                              ? 'border-rose-400 bg-rose-500/20'
                              : picked
                              ? 'border-[#4255ff] bg-[#4255ff]/25'
                              : darkMode
                              ? 'border-[#46537d] bg-[#202742] hover:border-indigo-400'
                              : 'border-slate-200 bg-slate-50 hover:border-indigo-400'
                          }`}
                        >
                          {q.quiz.direction === 'zh-to-vi' ? (
                            <div className="text-sm font-semibold">{opt.card.meaning}</div>
                          ) : (
                            <div>
                              <div className="font-hanzi text-lg font-bold">
                                {opt.card.hanzi}
                              </div>
                              <div className="text-xs text-indigo-300">{opt.card.pinyin}</div>
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 3. WRITTEN RENDER */}
              {q.type === 'written' && (
                <div>
                  <div className="text-lg sm:text-xl font-bold mb-3">
                    {q.target.meaning}
                  </div>
                  <input
                    type="text"
                    disabled={submitted}
                    value={userAns}
                    onChange={(e) =>
                      setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                    }
                    placeholder="Gõ chữ Hán hoặc Pinyin tương ứng..."
                    className={`w-full px-4 py-3 rounded-xl border-2 font-hanzi text-base font-semibold outline-none ${
                      darkMode
                        ? 'bg-[#1a1d3f] border-[#46537d] focus:border-[#4255ff] text-white'
                        : 'bg-slate-50 border-slate-200 focus:border-[#4255ff] text-slate-900'
                    }`}
                  />

                  {submitted && (
                    <div className="mt-3 text-xs sm:text-sm font-bold">
                      {correct ? (
                        <span className="text-emerald-400">
                          ✓ Chính xác: {q.target.hanzi} ({q.target.pinyin})
                        </span>
                      ) : (
                        <span className="text-rose-400">
                          ✗ Đáp án chuẩn: <strong className="font-hanzi text-base">{q.target.hanzi}</strong> ({q.target.pinyin})
                        </span>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Submit Test Button */}
      {!submitted && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={handleSubmitTest}
            className="px-8 py-4 rounded-2xl bg-[#4255ff] hover:bg-[#3244e8] text-white font-extrabold text-base shadow-xl shadow-indigo-500/30 transition cursor-pointer flex items-center gap-2.5"
          >
            <Send className="w-5 h-5" />
            <span>Nộp bài & Chấm điểm ({answeredCount}/{questions.length} câu)</span>
          </button>
        </div>
      )}
    </div>
  );
}
