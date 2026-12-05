import { useState, useMemo } from 'react';
import {
  Clock,
  AlertTriangle,
  Flame,
  Volume2,
  Brush,
  Trash2,
  BrainCircuit,
  PenLine,
  CheckCircle2,
  Sparkles,
  ArrowLeftRight,
} from 'lucide-react';
import { ALL_VOCAB_CARDS, type VocabCard } from '../data/vocabStore';
import {
  isCardDueNow,
  formatDueStatus,
  type SrsStoreMap,
} from '../utils/srsEngine';
import { speakText } from '../utils/speech';

interface SmartReviewModeProps {
  courseCards: VocabCard[];
  srsStore: SrsStoreMap;
  darkMode: boolean;
  onStartTargetedPractice: (cards: VocabCard[], targetMode: 'quiz' | 'write' | 'flashcards') => void;
  onOpenStrokeModal: (card: VocabCard) => void;
  onClearMistake: (cardId: string) => void;
}

export default function SmartReviewMode({
  courseCards,
  srsStore,
  darkMode,
  onStartTargetedPractice,
  onOpenStrokeModal,
  onClearMistake,
}: SmartReviewModeProps) {
  const [activeTab, setActiveTab] = useState<'mistakes' | 'srs-due' | 'srs-boxes'>('mistakes');

  // Map all cards by id for quick rival lookup
  const cardById = useMemo(() => {
    const map: Record<string, VocabCard> = {};
    ALL_VOCAB_CARDS.forEach((c) => {
      map[c.id] = c;
    });
    return map;
  }, []);

  // 1. Mistake Bank: cards with wrongCount > 0 sorted by most mistakes first
  const mistakeCards = useMemo(() => {
    return courseCards
      .filter((c) => (srsStore[c.id]?.wrongCount || 0) > 0)
      .sort((a, b) => (srsStore[b.id]?.wrongCount || 0) - (srsStore[a.id]?.wrongCount || 0));
  }, [courseCards, srsStore]);

  // 2. Due Now Queue: reviewed cards whose interval has arrived (or Box 0 forgotten)
  const dueCards = useMemo(() => {
    const now = Date.now();
    return courseCards.filter((c) => isCardDueNow(srsStore[c.id], now));
  }, [courseCards, srsStore]);

  // 3. Memory Box Distribution (0 -> 5)
  const boxCounts = useMemo(() => {
    const counts = {
      unseen: 0,
      box0: 0,
      box1: 0,
      box2: 0,
      box3: 0,
      box4_5: 0,
    };
    courseCards.forEach((c) => {
      const rec = srsStore[c.id];
      if (!rec || rec.lastReviewedAt === 0) {
        counts.unseen++;
      } else if (rec.box === 0) {
        counts.box0++;
      } else if (rec.box === 1) {
        counts.box1++;
      } else if (rec.box === 2) {
        counts.box2++;
      } else if (rec.box === 3) {
        counts.box3++;
      } else {
        counts.box4_5++;
      }
    });
    return counts;
  }, [courseCards, srsStore]);

  return (
    <div className="space-y-6">
      {/* Top Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <button
          onClick={() => setActiveTab('mistakes')}
          className={`text-left p-5 rounded-3xl border-2 transition cursor-pointer ${
            activeTab === 'mistakes'
              ? darkMode
                ? 'border-rose-400 bg-rose-500/15'
                : 'border-rose-500 bg-rose-50/70'
              : darkMode
              ? 'border-[#2e3856] bg-[#161838] hover:border-rose-400/50'
              : 'border-slate-200 bg-white hover:border-rose-300'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-rose-400 flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4" />
              Sổ tay Từ hay nhầm
            </span>
            <span className="text-2xl font-extrabold text-rose-400">{mistakeCards.length}</span>
          </div>
          <p className={`text-xs ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
            Tự động lưu các từ bạn từng chọn nhầm bẫy hoặc viết sai kèm cặp từ đối thủ
          </p>
        </button>

        <button
          onClick={() => setActiveTab('srs-due')}
          className={`text-left p-5 rounded-3xl border-2 transition cursor-pointer ${
            activeTab === 'srs-due'
              ? darkMode
                ? 'border-amber-400 bg-amber-500/15'
                : 'border-amber-500 bg-amber-50/70'
              : darkMode
              ? 'border-[#2e3856] bg-[#161838] hover:border-amber-400/50'
              : 'border-slate-200 bg-white hover:border-amber-300'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
              <Clock className="w-4 h-4" />
              Đến hạn ôn hôm nay (SRS)
            </span>
            <span className="text-2xl font-extrabold text-amber-400">{dueCards.length}</span>
          </div>
          <p className={`text-xs ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
            Nhắc ôn đúng điểm rơi trí nhớ (10p • 1 ngày • 3 ngày • 7 ngày • 14 ngày)
          </p>
        </button>

        <button
          onClick={() => setActiveTab('srs-boxes')}
          className={`text-left p-5 rounded-3xl border-2 transition cursor-pointer ${
            activeTab === 'srs-boxes'
              ? darkMode
                ? 'border-[#4255ff] bg-[#4255ff]/20'
                : 'border-[#4255ff] bg-indigo-50/70'
              : darkMode
              ? 'border-[#2e3856] bg-[#161838] hover:border-indigo-400/50'
              : 'border-slate-200 bg-white hover:border-indigo-300'
          }`}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-extrabold uppercase tracking-wider text-[#8f9bff] flex items-center gap-1.5">
              <Flame className="w-4 h-4" />
              Biểu đồ Trí nhớ Dài hạn
            </span>
            <span className="text-2xl font-extrabold text-emerald-400">
              {courseCards.length - boxCounts.unseen}/{courseCards.length}
            </span>
          </div>
          <p className={`text-xs ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
            Phân bổ từ vựng theo 5 hộp trí nhớ Leitner / SM-2 của khóa học đang chọn
          </p>
        </button>
      </div>

      {/* ================= TAB 1: MISTAKE BANK ("SỔ TAY TỪ HAY NHẦM") ================= */}
      {activeTab === 'mistakes' && (
        <div
          className={`rounded-3xl border p-6 sm:p-8 ${
            darkMode ? 'bg-[#1e2444] border-[#344069]' : 'bg-white border-slate-200 shadow-xs'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-lg sm:text-xl font-extrabold flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
                <span>Danh sách Từ hay sập bẫy ({mistakeCards.length})</span>
              </h3>
              <p className={`text-xs mt-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Đối chiếu trực tiếp từ mục tiêu và từ gây nhiễu bạn đã chọn nhầm để không bao giờ sai lặp lại
              </p>
            </div>

            {mistakeCards.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() =>
                    onStartTargetedPractice(
                      mistakeCards,
                      mistakeCards.length >= 4 ? 'quiz' : 'flashcards'
                    )
                  }
                  className="px-4 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-rose-500/25 transition cursor-pointer"
                >
                  <BrainCircuit className="w-4 h-4" />
                  <span>Diệt gọn bằng Trắc nghiệm ({mistakeCards.length})</span>
                </button>

                <button
                  onClick={() => onStartTargetedPractice(mistakeCards, 'write')}
                  className={`px-4 py-2.5 rounded-xl border font-bold text-xs flex items-center gap-1.5 transition cursor-pointer ${
                    darkMode
                      ? 'border-[#41507b] bg-[#161a36] hover:bg-[#232952] text-slate-200'
                      : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <PenLine className="w-4 h-4" />
                  <span>Luyện gõ tay các từ này</span>
                </button>
              </div>
            )}
          </div>

          {mistakeCards.length === 0 ? (
            <div className="py-12 text-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
              <h4 className="font-bold text-base mb-1">
                Sổ tay đang trống — Bạn chưa có từ nào bị sai!
              </h4>
              <p className={`text-xs max-w-md mx-auto ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Khi bạn làm Trắc nghiệm, Ghép thẻ, Gõ từ hoặc Kiểm tra mà trả lời nhầm, hệ thống sẽ tự động ghi lại từ đó và đối thủ gây nhiễu vào đây.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {mistakeCards.map((card) => {
                const rec = srsStore[card.id];
                const rivalEntries = Object.entries(rec?.confusedWith || {}).sort(
                  (a, b) => b[1] - a[1]
                );
                const topRivalId = rivalEntries[0]?.[0];
                const topRival = topRivalId ? cardById[topRivalId] : undefined;

                return (
                  <div
                    key={card.id}
                    className={`p-4 sm:p-5 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                      darkMode
                        ? 'bg-[#293254] border-[#3d4a75]'
                        : 'bg-slate-50/80 border-slate-200'
                    }`}
                  >
                    {/* Target Card Info */}
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-400/30">
                          Sai {rec?.wrongCount} lần
                        </span>
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-indigo-500/15 text-indigo-300">
                          {card.tag}
                        </span>
                        <span className="text-[11px] opacity-65">
                          {formatDueStatus(rec)}
                        </span>
                      </div>

                      <div className="flex items-baseline gap-2.5">
                        <span className="font-hanzi text-2xl font-bold">{card.hanzi}</span>
                        <span
                          className={`text-sm font-medium ${
                            darkMode ? 'text-indigo-300' : 'text-indigo-600'
                          }`}
                        >
                          {card.pinyin}
                        </span>
                      </div>
                      <p className="text-sm font-semibold mt-1">{card.meaning}</p>
                    </div>

                    {/* Confused Rival Trap Card Comparison! */}
                    {topRival && (
                      <div
                        className={`lg:w-5/12 p-3.5 rounded-xl border text-xs ${
                          darkMode
                            ? 'bg-[#1a1f3c] border-amber-400/30'
                            : 'bg-amber-50/70 border-amber-200'
                        }`}
                      >
                        <div className="font-bold text-amber-400 flex items-center gap-1.5 mb-1">
                          <ArrowLeftRight className="w-3.5 h-3.5" />
                          <span>Hay nhầm lẫn sang:</span>
                        </div>
                        <div className="flex items-baseline gap-2">
                          <span className="font-hanzi text-lg font-bold">{topRival.hanzi}</span>
                          <span className="opacity-80">({topRival.pinyin})</span>
                        </div>
                        <div className="mt-0.5 opacity-90">{topRival.meaning}</div>
                      </div>
                    )}

                    {/* Quick Actions */}
                    <div className="flex items-center gap-1.5 self-end lg:self-center shrink-0">
                      <button
                        onClick={() => speakText(card.hanzi, 'zh-CN')}
                        className={`p-2 rounded-xl border transition cursor-pointer ${
                          darkMode
                            ? 'border-[#3d4a75] bg-[#1e2444] hover:bg-[#252d54]'
                            : 'border-slate-200 bg-white hover:bg-slate-100'
                        }`}
                        title="Nghe phát âm"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>

                      <button
                        onClick={() => onOpenStrokeModal(card)}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-1 transition cursor-pointer ${
                          darkMode
                            ? 'border-[#3d4a75] bg-[#1e2444] hover:bg-[#252d54] text-indigo-300'
                            : 'border-slate-200 bg-white hover:bg-indigo-50 text-indigo-700'
                        }`}
                        title="Xem nét viết để nhớ kỹ mặt chữ"
                      >
                        <Brush className="w-3.5 h-3.5" />
                        <span>Nét viết</span>
                      </button>

                      <button
                        onClick={() => onClearMistake(card.id)}
                        className="p-2 rounded-xl text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 transition cursor-pointer"
                        title="Đã thuộc kỹ — Xóa khỏi Sổ tay hay nhầm"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 2: DUE FOR REVIEW TODAY (SRS) ================= */}
      {activeTab === 'srs-due' && (
        <div
          className={`rounded-3xl border p-6 sm:p-8 ${
            darkMode ? 'bg-[#1e2444] border-[#344069]' : 'bg-white border-slate-200 shadow-xs'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h3 className="text-lg sm:text-xl font-extrabold flex items-center gap-2">
                <Clock className="w-5 h-5 text-amber-400" />
                <span>Hàng đợi Cần ôn hôm nay ({dueCards.length} từ)</span>
              </h3>
              <p className={`text-xs mt-1 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Ôn đúng lúc não sắp quên giúp chuyển từ vựng vào trí nhớ vĩnh viễn với ít thời gian nhất
              </p>
            </div>

            {dueCards.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => onStartTargetedPractice(dueCards, 'flashcards')}
                  className="px-4 py-2.5 rounded-xl bg-[#4255ff] hover:bg-[#3244e8] text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-indigo-500/25 transition cursor-pointer"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Lật thẻ ôn SRS ngay ({dueCards.length})</span>
                </button>

                {dueCards.length >= 4 && (
                  <button
                    onClick={() => onStartTargetedPractice(dueCards, 'quiz')}
                    className={`px-4 py-2.5 rounded-xl border font-bold text-xs flex items-center gap-1.5 transition cursor-pointer ${
                      darkMode
                        ? 'border-[#41507b] bg-[#161a36] hover:bg-[#232952] text-slate-200'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <BrainCircuit className="w-4 h-4" />
                    <span>Kiểm tra Trắc nghiệm SRS</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {dueCards.length === 0 ? (
            <div className="py-12 text-center">
              <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-3" />
              <h4 className="font-bold text-base mb-1">
                Tuyệt vời! Bạn đã hoàn thành hết các từ đến hạn ôn hôm nay!
              </h4>
              <p className={`text-xs max-w-md mx-auto ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Hãy học thêm các bài mới ở chế độ Thẻ ghi nhớ hoặc Trắc nghiệm, hệ thống SRS sẽ tự động lên lịch nhắc ôn cho các ngày tiếp theo.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {dueCards.map((card) => {
                const rec = srsStore[card.id];
                return (
                  <div
                    key={card.id}
                    className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                      darkMode
                        ? 'bg-[#293254] border-[#3d4a75]'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-hanzi text-xl font-bold">{card.hanzi}</span>
                        <span className="text-xs text-indigo-300">{card.pinyin}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300">
                          Hộp {rec?.box ?? 0}
                        </span>
                      </div>
                      <div className="text-xs opacity-90">{card.meaning}</div>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => speakText(card.hanzi, 'zh-CN')}
                        className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onOpenStrokeModal(card)}
                        className="p-2 rounded-lg hover:bg-white/10 text-indigo-300 cursor-pointer"
                        title="Xem nét viết"
                      >
                        <Brush className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 3: LEITNER / SM-2 MEMORY BOXES ================= */}
      {activeTab === 'srs-boxes' && (
        <div
          className={`rounded-3xl border p-6 sm:p-8 ${
            darkMode ? 'bg-[#1e2444] border-[#344069]' : 'bg-white border-slate-200 shadow-xs'
          }`}
        >
          <h3 className="text-lg font-extrabold mb-1">
            Tháp Trí Nhớ Ngắt Quãng (5 Cấp độ SRS)
          </h3>
          <p className={`text-xs mb-6 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
            Mỗi lần trả lời đúng hoặc đánh giá "Nhớ", từ vựng sẽ tiến lên hộp cao hơn với chu kỳ nhắc lại giãn xa dần.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              {
                title: 'Chưa chạm',
                sub: 'Từ mới tinh',
                count: boxCounts.unseen,
                color: 'text-slate-400 border-slate-500/30',
              },
              {
                title: 'Hộp 0 (Quên)',
                sub: 'Ôn lại sau 10p',
                count: boxCounts.box0,
                color: 'text-rose-400 border-rose-500/40',
              },
              {
                title: 'Hộp 1',
                sub: 'Chu kỳ 1 ngày',
                count: boxCounts.box1,
                color: 'text-orange-400 border-orange-500/40',
              },
              {
                title: 'Hộp 2',
                sub: 'Chu kỳ 3 ngày',
                count: boxCounts.box2,
                color: 'text-amber-300 border-amber-400/40',
              },
              {
                title: 'Hộp 3',
                sub: 'Chu kỳ 7 ngày',
                count: boxCounts.box3,
                color: 'text-indigo-300 border-indigo-400/40',
              },
              {
                title: 'Hộp 4–5 (Thuộc sâu)',
                sub: '14 – 30 ngày',
                count: boxCounts.box4_5,
                color: 'text-emerald-400 border-emerald-400/40',
              },
            ].map((b) => (
              <div
                key={b.title}
                className={`p-4 rounded-2xl border-2 flex flex-col justify-between ${
                  darkMode ? 'bg-[#151936]' : 'bg-slate-50'
                } ${b.color}`}
              >
                <div>
                  <div className="text-xs font-extrabold">{b.title}</div>
                  <div className="text-[11px] opacity-70 mt-0.5">{b.sub}</div>
                </div>
                <div className="text-3xl font-extrabold mt-4">{b.count}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
