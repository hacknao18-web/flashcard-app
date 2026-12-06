import { useState, useEffect, useCallback, useRef } from 'react';
import confetti from 'canvas-confetti';
import {
  Timer,
  Trophy,
  RotateCcw,
  Sparkles,
  Zap,
  Eye,
  EyeOff,
  Volume2,
} from 'lucide-react';
import type { VocabCard } from '../data/vocabStore';
import { shuffleArray, pickTopDistractors } from '../utils/quizGenerator';
import { speakText } from '../utils/speech';

interface MatchModeProps {
  deckId: string;
  deckTitle: string;
  deckCards: VocabCard[];
  darkMode: boolean;
  onMarkCardStatus: (cardId: string, status: 'learning' | 'known') => void;
}

interface MatchTile {
  tileId: string;
  cardId: string;
  side: 'term' | 'meaning';
  card: VocabCard;
}

export default function MatchMode({
  deckId,
  deckTitle,
  deckCards,
  darkMode,
  onMarkCardStatus,
}: MatchModeProps) {
  const [tiles, setTiles] = useState<MatchTile[]>([]);
  const [matchedCardIds, setMatchedCardIds] = useState<Set<string>>(new Set());
  const [selectedTile, setSelectedTile] = useState<MatchTile | null>(null);
  const [wrongPairIds, setWrongPairIds] = useState<[string, string] | null>(null);
  const [showPinyin, setShowPinyin] = useState<boolean>(true);
  const [speakOnMatch, setSpeakOnMatch] = useState<boolean>(true);

  // Stopwatch state (in tenths of a second -> 100ms precision)
  const [elapsedMs, setElapsedMs] = useState<number>(0);
  const [penaltyFlash, setPenaltyFlash] = useState<boolean>(false);
  const [mistakes, setMistakes] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isFinished, setIsFinished] = useState<boolean>(false);
  const [isNewRecord, setIsNewRecord] = useState<boolean>(false);

  const [bestRecords, setBestRecords] = useState<Record<string, number>>(() => {
    try {
      return JSON.parse(localStorage.getItem('vocaflip_match_best') || '{}');
    } catch {
      return {};
    }
  });

  const timerRef = useRef<number | null>(null);

  const buildBoard = useCallback(() => {
    if (deckCards.length === 0) return;

    // Pick a seed card and pull some of its confusing neighbors from the same deck so the board is exciting!
    const shuffledDeck = shuffleArray(deckCards);
    const chosen: VocabCard[] = [];
    const usedIds = new Set<string>();
    const usedHanzi = new Set<string>();

    const seed = shuffledDeck[0];
    chosen.push(seed);
    usedIds.add(seed.id);
    usedHanzi.add(seed.hanzi);

    const deckTrapCandidates = pickTopDistractors(seed, 8).filter((c) =>
      deckCards.some((dc) => dc.id === c.id)
    );

    for (const c of [...deckTrapCandidates, ...shuffledDeck]) {
      if (chosen.length >= 6) break;
      if (!usedIds.has(c.id) && !usedHanzi.has(c.hanzi)) {
        chosen.push(c);
        usedIds.add(c.id);
        usedHanzi.add(c.hanzi);
      }
    }

    const rawTiles: MatchTile[] = [];
    chosen.forEach((card) => {
      rawTiles.push({
        tileId: `${card.id}-term`,
        cardId: card.id,
        side: 'term',
        card,
      });
      rawTiles.push({
        tileId: `${card.id}-meaning`,
        cardId: card.id,
        side: 'meaning',
        card,
      });
    });

    setTiles(shuffleArray(rawTiles));
    setMatchedCardIds(new Set());
    setSelectedTile(null);
    setWrongPairIds(null);
    setElapsedMs(0);
    setMistakes(0);
    setIsNewRecord(false);
    setIsFinished(false);
    setIsPlaying(true);
  }, [deckCards]);

  // Reset board when deck changes
  useEffect(() => {
    buildBoard();
  }, [buildBoard]);

  // High-precision 100ms timer
  useEffect(() => {
    if (!isPlaying || isFinished) {
      if (timerRef.current) window.clearInterval(timerRef.current);
      return;
    }

    timerRef.current = window.setInterval(() => {
      setElapsedMs((prev) => prev + 100);
    }, 100);

    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [isPlaying, isFinished]);

  const handleTileClick = (tile: MatchTile) => {
    if (isFinished || matchedCardIds.has(tile.cardId) || wrongPairIds) return;

    // Clicking the already selected tile deselects it
    if (selectedTile?.tileId === tile.tileId) {
      setSelectedTile(null);
      return;
    }

    // First selection
    if (!selectedTile) {
      setSelectedTile(tile);
      if (tile.side === 'term' && speakOnMatch) {
        speakText(tile.card.hanzi, 'zh-CN');
      }
      return;
    }

    // Second selection: check match!
    if (selectedTile.cardId === tile.cardId && selectedTile.side !== tile.side) {
      // MATCH!
      const nextMatched = new Set(matchedCardIds);
      nextMatched.add(tile.cardId);
      setMatchedCardIds(nextMatched);
      setSelectedTile(null);
      onMarkCardStatus(tile.cardId, 'known');

      if (speakOnMatch) {
        speakText(tile.card.hanzi, 'zh-CN');
      }

      const totalPairs = tiles.length / 2;
      if (nextMatched.size >= totalPairs) {
        setIsFinished(true);
        setIsPlaying(false);

        const finalSeconds = Number((elapsedMs / 1000).toFixed(1));
        const currentBest = bestRecords[deckId];
        if (!currentBest || finalSeconds < currentBest) {
          const updated = { ...bestRecords, [deckId]: finalSeconds };
          setBestRecords(updated);
          localStorage.setItem('vocaflip_match_best', JSON.stringify(updated));
          setIsNewRecord(true);
        }

        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
        });
      }
    } else {
      // MISMATCH -> +1.0s penalty!
      setWrongPairIds([selectedTile.tileId, tile.tileId]);
      setSelectedTile(null);
      setMistakes((m) => m + 1);
      setElapsedMs((prev) => prev + 1000);
      setPenaltyFlash(true);
      onMarkCardStatus(tile.cardId, 'learning');

      setTimeout(() => {
        setWrongPairIds(null);
        setPenaltyFlash(false);
      }, 520);
    }
  };

  const formattedTime = (elapsedMs / 1000).toFixed(1);
  const currentBest = bestRecords[deckId];

  if (deckCards.length < 2) {
    return (
      <div
        className={`p-8 rounded-3xl border text-center ${
          darkMode ? 'bg-[#2e3856]/50 border-[#3d4a70]' : 'bg-white border-slate-200'
        }`}
      >
        <p className="font-semibold">Cần ít nhất 2 thuật ngữ để chơi Ghép thẻ.</p>
      </div>
    );
  }

  return (
    <div>
      {/* Top Match Stats & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Live Stopwatch */}
          <div
            className={`flex items-center gap-2 px-4 py-2 rounded-2xl border-2 font-mono text-base font-extrabold transition ${
              penaltyFlash
                ? 'border-rose-500 bg-rose-500/25 text-rose-300 scale-105'
                : darkMode
                ? 'border-[#4255ff] bg-[#1a1d3f] text-white'
                : 'border-[#4255ff] bg-indigo-50 text-indigo-900'
            }`}
          >
            <Timer className="w-4 h-4 text-[#7b89ff]" />
            <span>{formattedTime}s</span>
            {penaltyFlash && <span className="text-xs text-rose-400 font-sans">+1.0s!</span>}
          </div>

          {currentBest !== undefined && (
            <div
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl border text-xs font-bold ${
                darkMode
                  ? 'border-amber-400/30 bg-amber-500/15 text-amber-300'
                  : 'border-amber-300 bg-amber-50 text-amber-800'
              }`}
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>Kỷ lục: {currentBest.toFixed(1)}s</span>
            </div>
          )}

          <span
            className={`text-xs font-semibold px-3 py-2 rounded-xl ${
              darkMode ? 'bg-[#161838] text-slate-300' : 'bg-white text-slate-600'
            }`}
          >
            Đã ghép: <strong>{matchedCardIds.size}</strong> / {tiles.length / 2} cặp
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setShowPinyin((p) => !p)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              !showPinyin
                ? 'bg-purple-500/20 border-purple-400 text-purple-300'
                : darkMode
                ? 'bg-[#161838] border-[#2e3856] text-slate-300 hover:border-slate-500'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {showPinyin ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{showPinyin ? 'Hiện Pinyin' : 'Ẩn Pinyin'}</span>
          </button>

          <button
            onClick={() => setSpeakOnMatch((s) => !s)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition cursor-pointer ${
              speakOnMatch
                ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                : darkMode
                ? 'bg-[#161838] border-[#2e3856] text-slate-400'
                : 'bg-white border-slate-200 text-slate-500'
            }`}
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Âm thanh: {speakOnMatch ? 'Bật' : 'Tắt'}</span>
          </button>

          <button
            onClick={buildBoard}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
              darkMode
                ? 'border-[#2e3856] bg-[#161838] hover:bg-[#232756] text-slate-200'
                : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-700'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Ván mới</span>
          </button>
        </div>
      </div>

      {/* Finished Screen or Active 12-Tile Grid */}
      {isFinished ? (
        <div
          className={`rounded-3xl border p-8 sm:p-10 text-center shadow-xl ${
            darkMode ? 'bg-[#2e3856] border-[#3d4a70]' : 'bg-white border-slate-200'
          }`}
        >
          <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4">
            {isNewRecord ? <Trophy className="w-9 h-9 text-amber-400" /> : <Zap className="w-9 h-9" />}
          </div>

          {isNewRecord && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-extrabold bg-amber-500/20 text-amber-300 border border-amber-400/30 mb-3">
              <Sparkles className="w-3.5 h-3.5" /> KỶ LỤC MỚI CỦA BẠN!
            </span>
          )}

          <h2 className="text-3xl font-extrabold mb-2">{formattedTime} giây!</h2>
          <p className={`text-sm mb-6 ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
            {deckTitle} • Ghép sai: <strong>{mistakes} lần</strong>
            {currentBest !== undefined && ` • Kỷ lục tốt nhất: ${currentBest.toFixed(1)}s`}
          </p>

          <button
            onClick={buildBoard}
            className="px-6 py-3.5 rounded-2xl bg-[#4255ff] hover:bg-[#3244e8] text-white font-bold text-sm transition shadow-lg shadow-indigo-500/30 cursor-pointer inline-flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Chơi tiếp 6 cặp khác (Phá kỷ lục!)</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-3 sm:grid-cols-3 md:grid-cols-4 gap-2 sm:gap-3.5">
          {tiles.map((tile) => {
            const isMatched = matchedCardIds.has(tile.cardId);
            const isSelected = selectedTile?.tileId === tile.tileId;
            const isWrong =
              wrongPairIds?.[0] === tile.tileId || wrongPairIds?.[1] === tile.tileId;

            if (isMatched) {
              return (
                <div
                  key={tile.tileId}
                  className="min-h-[96px] sm:min-h-[132px] rounded-2xl border border-dashed border-emerald-500/20 bg-emerald-500/5 flex items-center justify-center opacity-25 scale-95 transition-all duration-300 pointer-events-none"
                >
                  <span className="text-[11px] font-bold text-emerald-400">✓</span>
                </div>
              );
            }

            let tileClasses = darkMode
              ? 'bg-[#2e3856] border-[#3d4a70] hover:border-[#6e7fb8] text-slate-100'
              : 'bg-white border-slate-200 hover:border-indigo-400 text-slate-800 shadow-xs';

            if (isWrong) {
              tileClasses =
                'bg-rose-500/25 border-rose-400 text-rose-200 scale-[0.97] ring-2 ring-rose-400/40';
            } else if (isSelected) {
              tileClasses = darkMode
                ? 'bg-[#4255ff]/25 border-[#4255ff] text-white ring-2 ring-[#4255ff]/40 scale-[1.02]'
                : 'bg-indigo-50 border-[#4255ff] text-indigo-950 ring-2 ring-[#4255ff]/30 scale-[1.02]';
            }

            return (
              <button
                key={tile.tileId}
                onClick={() => handleTileClick(tile)}
                className={`min-h-[96px] sm:min-h-[132px] p-2 sm:p-4 rounded-2xl border-2 flex flex-col items-center justify-center text-center transition-all duration-150 cursor-pointer select-none active:scale-95 ${tileClasses}`}
              >
                {tile.side === 'term' ? (
                  <>
                    <div className="font-hanzi text-base sm:text-2xl font-bold leading-snug mb-0.5 sm:mb-1">
                      {tile.card.hanzi}
                    </div>
                    {showPinyin && (
                      <div
                        className={`text-[10px] sm:text-xs font-medium leading-tight ${
                          darkMode ? 'text-indigo-300' : 'text-indigo-600'
                        }`}
                      >
                        {tile.card.pinyin}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-[11px] sm:text-sm font-semibold leading-snug line-clamp-4">
                    {tile.card.meaning}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
