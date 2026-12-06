import { useEffect, useRef, useState, useMemo } from 'react';
import HanziWriter from 'hanzi-writer';
import {
  X,
  Play,
  RotateCcw,
  Brush,
  Eye,
  Volume2,
  Turtle,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import type { VocabCard } from '../data/vocabStore';
import { speakText } from '../utils/speech';

interface StrokeOrderModalProps {
  card: VocabCard | null;
  darkMode: boolean;
  onClose: () => void;
}

// Extract only Chinese CJK characters from a word (ignores spaces/punctuation)
function extractChineseChars(text: string): string[] {
  return Array.from(text).filter((ch) => /[\u4e00-\u9fff]/.test(ch));
}

export default function StrokeOrderModal({
  card,
  darkMode,
  onClose,
}: StrokeOrderModalProps) {
  const chars = useMemo(() => (card ? extractChineseChars(card.hanzi) : []), [card]);
  const [selectedCharIdx, setSelectedCharIdx] = useState<number>(0);
  const [mode, setMode] = useState<'animate' | 'practice'>('animate');
  const [speed, setSpeed] = useState<number>(1); // 1 = Normal, 0.45 = Slow
  const [showOutline, setShowOutline] = useState<boolean>(true);
  const [strokeCount, setStrokeCount] = useState<number | null>(null);
  const [practiceStatus, setPracticeStatus] = useState<string>('');
  const [practiceMistakes, setPracticeMistakes] = useState<number>(0);
  const [practiceDone, setPracticeDone] = useState<boolean>(false);

  const writerContainerRef = useRef<HTMLDivElement | null>(null);
  const writerInstanceRef = useRef<HanziWriter | null>(null);

  // Reset character index when card changes
  useEffect(() => {
    setSelectedCharIdx(0);
    setMode('animate');
    setPracticeDone(false);
    setPracticeMistakes(0);
  }, [card]);

  const activeChar = chars[selectedCharIdx] || chars[0] || '';

  // Close on Escape
  useEffect(() => {
    if (!card) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [card, onClose]);

  // Mount & update HanziWriter instance on activeChar / mode / speed / theme changes
  useEffect(() => {
    if (!card || !activeChar || !writerContainerRef.current) return;

    const container = writerContainerRef.current;
    container.innerHTML = '';
    setStrokeCount(null);
    setPracticeDone(false);
    setPracticeMistakes(0);
    setPracticeStatus(
      mode === 'practice'
        ? 'Dùng chuột hoặc ngón tay viết trực tiếp từng nét vào ô Mễ tự cách!'
        : ''
    );

    const writer = HanziWriter.create(container, activeChar, {
      width: 240,
      height: 240,
      padding: 16,
      showOutline,
      showCharacter: mode === 'animate',
      strokeAnimationSpeed: speed,
      delayBetweenStrokes: speed < 1 ? 380 : 180,
      strokeColor: darkMode ? '#f8fafc' : '#1e293b',
      radicalColor: '#4255ff', // Highlight radical (Bộ thủ) in Quizlet signature indigo!
      outlineColor: darkMode ? '#334155' : '#cbd5e1',
      drawingColor: '#10b981',
      drawingWidth: 22,
      highlightColor: '#f59e0b',
      showHintAfterMisses: 2,
      onLoadCharDataSuccess: (data) => {
        if (data && Array.isArray(data.strokes)) {
          setStrokeCount(data.strokes.length);
        }
        if (mode === 'animate') {
          writer.animateCharacter();
        } else {
          writer.quiz({
            onMistake: () => {
              setPracticeMistakes((m) => m + 1);
              setPracticeStatus('Chưa đúng thứ tự hoặc hướng nét — nhìn nét gợi ý màu vàng nhé!');
            },
            onCorrectStroke: (strokeData) => {
              setPracticeStatus(
                `Đúng nét ${strokeData.strokeNum + 1}! Còn ${strokeData.strokesRemaining} nét nữa.`
              );
            },
            onComplete: (summaryData) => {
              setPracticeDone(true);
              setPracticeStatus(
                `Hoàn thành xuất sắc chữ "${activeChar}" (${summaryData.totalMistakes} lỗi)!`
              );
              speakText(activeChar, 'zh-CN');
            },
          });
        }
      },
    });

    writerInstanceRef.current = writer;

    return () => {
      container.innerHTML = '';
      writerInstanceRef.current = null;
    };
  }, [card, activeChar, mode, speed, showOutline, darkMode]);

  if (!card) return null;

  const replayAnimation = () => {
    if (!writerInstanceRef.current) return;
    if (mode === 'practice') {
      setMode('animate');
    } else {
      writerInstanceRef.current.animateCharacter();
    }
  };

  const restartPractice = () => {
    if (mode !== 'practice') {
      setMode('practice');
      return;
    }
    if (!writerInstanceRef.current) return;
    setPracticeDone(false);
    setPracticeMistakes(0);
    setPracticeStatus('Dùng chuột hoặc ngón tay viết lại từ nét đầu tiên!');
    writerInstanceRef.current.quiz({
      onMistake: () => {
        setPracticeMistakes((m) => m + 1);
        setPracticeStatus('Chưa đúng nét — chú ý hướng nét gợi ý nhé!');
      },
      onCorrectStroke: (strokeData) => {
        setPracticeStatus(
          `Đúng nét ${strokeData.strokeNum + 1}! Còn ${strokeData.strokesRemaining} nét.`
        );
      },
      onComplete: (summaryData) => {
        setPracticeDone(true);
        setPracticeStatus(
          `Hoàn thành xuất sắc chữ "${activeChar}" (${summaryData.totalMistakes} lỗi)!`
        );
        speakText(activeChar, 'zh-CN');
      },
    });
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full max-w-xl rounded-3xl border p-6 sm:p-7 shadow-2xl transition ${
          darkMode
            ? 'bg-[#181c3a] border-[#36426b] text-slate-100'
            : 'bg-white border-slate-200 text-slate-800'
        }`}
      >
        {/* Top Modal Header */}
        <div className="flex items-start justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#4255ff]/20 text-[#8f9bff]">
                Thứ tự nét viết & Bộ thủ
              </span>
              <span className="text-xs opacity-65">{card.tag}</span>
            </div>
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h3 className="font-hanzi text-2xl sm:text-3xl font-bold">{card.hanzi}</h3>
              <span className={`text-base font-medium ${darkMode ? 'text-indigo-300' : 'text-indigo-600'}`}>
                {card.pinyin}
              </span>
            </div>
            <p className={`text-xs sm:text-sm mt-0.5 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
              {card.meaning}
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              onClick={() => speakText(card.hanzi, 'zh-CN', { rate: 0.88, tag: 'normal' })}
              className={`p-2 rounded-xl border transition cursor-pointer ${
                darkMode
                  ? 'border-[#2e3856] bg-[#232952] hover:bg-[#2c3466] text-slate-200'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
              }`}
              title="Đọc chuẩn cả từ"
            >
              <Volume2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => speakText(card.hanzi, 'zh-CN', { rate: 0.56, tag: 'slow' })}
              className={`p-2 rounded-xl border transition cursor-pointer ${
                darkMode
                  ? 'border-[#2e3856] bg-[#232952] hover:bg-[#2c3466] text-amber-300'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-amber-700'
              }`}
              title="Đọc chậm 0.6x"
            >
              <Turtle className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className={`p-2 rounded-xl transition cursor-pointer ${
                darkMode ? 'hover:bg-white/10 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
              }`}
              title="Đóng (Esc)"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Character Selector Tabs (for multi-character words / 4-char idioms) */}
        {chars.length > 1 && (
          <div className="mb-5">
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-60 mb-2">
              Chọn từng chữ Hán để xem nét ({selectedCharIdx + 1}/{chars.length}):
            </div>
            <div className="flex flex-wrap gap-2">
              {chars.map((ch, idx) => {
                const active = idx === selectedCharIdx;
                return (
                  <button
                    key={`${ch}-${idx}`}
                    onClick={() => setSelectedCharIdx(idx)}
                    className={`w-12 h-12 rounded-2xl font-hanzi text-2xl font-bold border-2 transition cursor-pointer flex items-center justify-center ${
                      active
                        ? 'border-[#4255ff] bg-[#4255ff] text-white shadow-md shadow-indigo-500/30 scale-105'
                        : darkMode
                        ? 'border-[#2e3856] bg-[#22284e] hover:border-indigo-400 text-slate-200'
                        : 'border-slate-200 bg-slate-50 hover:border-indigo-400 text-slate-800'
                    }`}
                  >
                    {ch}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Mode Switcher: Xem mẫu vs Tập tô nét */}
        <div className="grid grid-cols-2 gap-2.5 mb-5">
          <button
            onClick={() => setMode('animate')}
            className={`py-2.5 px-4 rounded-xl border-2 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
              mode === 'animate'
                ? 'border-[#4255ff] bg-[#4255ff]/20 text-[#8f9bff]'
                : darkMode
                ? 'border-[#2e3856] bg-[#12152e] text-slate-400 hover:text-slate-200'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
            }`}
          >
            <Eye className="w-4 h-4" />
            <span>Xem thứ tự nét & Bộ thủ</span>
          </button>

          <button
            onClick={() => setMode('practice')}
            className={`py-2.5 px-4 rounded-xl border-2 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
              mode === 'practice'
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-300'
                : darkMode
                ? 'border-[#2e3856] bg-[#12152e] text-slate-400 hover:text-slate-200'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900'
            }`}
          >
            <Brush className="w-4 h-4" />
            <span>Tập viết tay trực tiếp ✍️</span>
          </button>
        </div>

        {/* Mi Zi Ge (米字格) Rice Grid Canvas */}
        <div className="flex flex-col items-center">
          <div
            className={`relative w-[244px] h-[244px] rounded-2xl border-2 overflow-hidden flex items-center justify-center shadow-inner touch-none select-none ${
              darkMode
                ? 'bg-[#10132b] border-[#3d4a75]'
                : 'bg-[#fcfdff] border-indigo-200'
            }`}
          >
            {/* Traditional Mi Zi Ge (米字格) guide lines SVG */}
            <svg
              viewBox="0 0 240 240"
              className="absolute inset-0 w-full h-full pointer-events-none opacity-30"
            >
              <line
                x1="120"
                y1="0"
                x2="120"
                y2="240"
                stroke={darkMode ? '#64748b' : '#94a3b8'}
                strokeWidth="1"
                strokeDasharray="5,5"
              />
              <line
                x1="0"
                y1="120"
                x2="240"
                y2="120"
                stroke={darkMode ? '#64748b' : '#94a3b8'}
                strokeWidth="1"
                strokeDasharray="5,5"
              />
              <line
                x1="0"
                y1="0"
                x2="240"
                y2="240"
                stroke={darkMode ? '#475569' : '#cbd5e1'}
                strokeWidth="1"
                strokeDasharray="4,6"
              />
              <line
                x1="240"
                y1="0"
                x2="0"
                y2="240"
                stroke={darkMode ? '#475569' : '#cbd5e1'}
                strokeWidth="1"
                strokeDasharray="4,6"
              />
            </svg>

            {/* HanziWriter SVG Target */}
            <div ref={writerContainerRef} className="relative z-10 cursor-crosshair touch-none" />
          </div>

          {/* Stroke Count & Radical Legend */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-4 text-xs">
            {strokeCount !== null && (
              <span className="font-bold">
                Chữ <strong className="font-hanzi text-base">{activeChar}</strong> gồm{' '}
                <strong className="text-[#8f9bff]">{strokeCount} nét</strong>
              </span>
            )}
            <span className="flex items-center gap-1.5 opacity-80">
              <span className="w-3 h-3 rounded-full bg-[#4255ff] inline-block" />
              Màu xanh tím = Bộ thủ chính
            </span>
          </div>

          {/* Live Practice Feedback */}
          {mode === 'practice' && practiceStatus && (
            <div
              className={`mt-3 px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 ${
                practiceDone
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                  : practiceMistakes > 0
                  ? 'bg-amber-500/15 text-amber-300'
                  : darkMode
                  ? 'bg-[#232952] text-slate-300'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {practiceDone ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              )}
              <span>{practiceStatus}</span>
            </div>
          )}

          {/* Bottom Controls */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5 w-full pt-4 border-t border-slate-500/20">
            {mode === 'animate' ? (
              <>
                <button
                  onClick={replayAnimation}
                  className="px-4 py-2.5 rounded-xl bg-[#4255ff] hover:bg-[#3244e8] text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Viết lại nét</span>
                </button>

                <button
                  onClick={() => setSpeed((s) => (s === 1 ? 0.45 : 1))}
                  className={`px-3.5 py-2.5 rounded-xl border font-bold text-xs transition cursor-pointer ${
                    speed < 1
                      ? 'border-amber-400 bg-amber-500/20 text-amber-300'
                      : darkMode
                      ? 'border-[#2e3856] bg-[#232952] text-slate-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  Tốc độ: {speed < 1 ? 'Chậm 0.5x 🐢' : 'Chuẩn 1x'}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={restartPractice}
                  className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Xóa viết lại</span>
                </button>

                <button
                  onClick={() => setShowOutline((o) => !o)}
                  className={`px-3.5 py-2.5 rounded-xl border font-bold text-xs transition cursor-pointer ${
                    !showOutline
                      ? 'border-rose-400 bg-rose-500/20 text-rose-300'
                      : darkMode
                      ? 'border-[#2e3856] bg-[#232952] text-slate-300'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  {showOutline ? 'Khung mờ: Bật' : 'Khung mờ: Ẩn (Nhớ nét 100%)'}
                </button>

                {practiceDone && selectedCharIdx < chars.length - 1 && (
                  <button
                    onClick={() => setSelectedCharIdx((i) => i + 1)}
                    className="px-4 py-2.5 rounded-xl bg-[#4255ff] hover:bg-[#3244e8] text-white font-bold text-xs transition cursor-pointer"
                  >
                    Tập chữ kế tiếp ({chars[selectedCharIdx + 1]}) →
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
