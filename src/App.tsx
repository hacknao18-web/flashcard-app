import React, { useState, useEffect, useMemo, useCallback } from 'react';
import confetti from 'canvas-confetti';
import {
  Volume2,
  Turtle,
  Star,
  Shuffle,
  Play,
  Pause,
  RotateCcw,
  ChevronLeft,
  Check,
  X,
  Moon,
  Sun,
  Layers,
  BookOpen,
  ArrowLeftRight,
  Sparkles,
  Keyboard,
  Search,
  Eye,
  EyeOff,
  Trophy,
  Filter,
  BrainCircuit,
  CreditCard,
  Zap,
  PenLine,
  ClipboardCheck,
  GraduationCap,
  Brush,
  Flame,
} from 'lucide-react';
import {
  COURSES,
  ALL_STUDY_DECKS,
  getCardsForDeck,
  getAllCardsForCourse,
  type CourseInfo,
  type StudyDeck,
  type VocabCard,
} from './data/vocabStore';
import { speakText, subscribeSpeechState, stopSpeaking } from './utils/speech';
import {
  loadSrsStore,
  saveSrsStore,
  reviewCardInSrs,
  clearMistakeRecord,
  isCardDueNow,
  formatNextIntervalLabel,
  type SrsRating,
  type SrsStoreMap,
} from './utils/srsEngine';
import QuizMode from './components/QuizMode';
import MatchMode from './components/MatchMode';
import WriteMode from './components/WriteMode';
import TestMode from './components/TestMode';
import SmartReviewMode from './components/SmartReviewMode';
import StrokeOrderModal from './components/StrokeOrderModal';

type CardStatus = 'learning' | 'known';
type StudyMode = 'flashcards' | 'quiz' | 'match' | 'write' | 'test' | 'smart-review';
type FlipAudioMode = 'front-only' | 'both-zh-vi' | 'both-zh-repeat' | 'off';

export default function App() {
  // Theme state
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('vocaflip_theme');
    return saved ? saved === 'dark' : true;
  });

  // Active Course ('dn3' | 'hsk6-u1') & Active Study Deck
  const [activeCourseId, setActiveCourseId] = useState<CourseInfo['id']>('dn3');
  const [activeDeckId, setActiveDeckId] = useState<StudyDeck['id']>('dn3-b1');

  // 6 Study Modes (including Group 2 Smart Review & Mistake Bank)
  const [studyMode, setStudyMode] = useState<StudyMode>('flashcards');

  // Optional custom targeted card subset (e.g., launched from Mistake Bank or Due SRS Queue!)
  const [targetedCards, setTargetedCards] = useState<VocabCard[] | null>(null);
  const [targetedLabel, setTargetedLabel] = useState<string>('');

  // Stroke Order Modal target card
  const [strokeModalCard, setStrokeModalCard] = useState<VocabCard | null>(null);

  // Spaced Repetition & Mistake Bank Store
  const [srsStore, setSrsStore] = useState<SrsStoreMap>(() => loadSrsStore());

  useEffect(() => {
    saveSrsStore(srsStore);
  }, [srsStore]);

  // Toggle between 2-button Quizlet ("Đang học / Đã thuộc") vs 4-button Anki/SRS ("Quên / Khó / Nhớ / Dễ")
  const [useFourGradeSrs, setUseFourGradeSrs] = useState<boolean>(() => {
    return localStorage.getItem('vocaflip_srs_4btn') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('vocaflip_srs_4btn', String(useFourGradeSrs));
  }, [useFourGradeSrs]);

  // Live speaking animation state from Audio Engine 2.0
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const [speakingTag, setSpeakingTag] = useState<string | undefined>(undefined);

  useEffect(() => {
    return subscribeSpeechState((speaking, tag) => {
      setIsSpeaking(speaking);
      setSpeakingTag(tag);
    });
  }, []);

  // Persisted starred & progress maps
  const [starredIds, setStarredIds] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('vocaflip_starred') || '{}');
    } catch {
      return {};
    }
  });

  const [progressMap, setProgressMap] = useState<Record<string, CardStatus>>(() => {
    try {
      return JSON.parse(localStorage.getItem('vocaflip_progress') || '{}');
    } catch {
      return {};
    }
  });

  // Flashcard controls & upgraded Flip Pronunciation settings
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [isShuffled, setIsShuffled] = useState(false);
  const [trackProgress] = useState(true);
  const [swapSides, setSwapSides] = useState(false);
  const [showPinyin, setShowPinyin] = useState(true);
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [onlyStillLearning, setOnlyStillLearning] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  const [flipAudioMode, setFlipAudioMode] = useState<FlipAudioMode>(() => {
    const saved = localStorage.getItem('vocaflip_flip_audio') as FlipAudioMode | null;
    return saved || 'both-zh-vi';
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [isCompletedView, setIsCompletedView] = useState(false);

  useEffect(() => {
    localStorage.setItem('vocaflip_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('vocaflip_starred', JSON.stringify(starredIds));
  }, [starredIds]);

  useEffect(() => {
    localStorage.setItem('vocaflip_progress', JSON.stringify(progressMap));
  }, [progressMap]);

  useEffect(() => {
    localStorage.setItem('vocaflip_flip_audio', flipAudioMode);
  }, [flipAudioMode]);

  // Unified handler to record both Quizlet status AND SRS + Mistake Bank!
  const recordCardOutcome = useCallback(
    (cardId: string, status: CardStatus, confusedWithCardId?: string) => {
      setProgressMap((prev) => ({ ...prev, [cardId]: status }));
      setSrsStore((prev) =>
        reviewCardInSrs(
          prev,
          cardId,
          status === 'known' ? 'good' : 'again',
          confusedWithCardId
        )
      );
    },
    []
  );

  // All cards of active course (for course-wide SRS & Mistake Bank stats)
  const activeCourseAllCards = useMemo(() => {
    return getAllCardsForCourse(activeCourseId);
  }, [activeCourseId]);

  const courseMistakeCount = useMemo(
    () =>
      activeCourseAllCards.filter((c) => (srsStore[c.id]?.wrongCount || 0) > 0).length,
    [activeCourseAllCards, srsStore]
  );

  const courseDueCount = useMemo(() => {
    const now = Date.now();
    return activeCourseAllCards.filter((c) => isCardDueNow(srsStore[c.id], now)).length;
  }, [activeCourseAllCards, srsStore]);

  // Decks belonging to active course
  const courseDecks = useMemo(
    () => ALL_STUDY_DECKS.filter((d) => d.courseId === activeCourseId),
    [activeCourseId]
  );

  // Base cards for selected deck
  const deckBaseCards = useMemo(() => getCardsForDeck(activeDeckId), [activeDeckId]);

  // Distinct categories inside current deck
  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    deckBaseCards.forEach((c) => set.add(c.category));
    return Array.from(set);
  }, [deckBaseCards]);

  // Filtered & optionally shuffled deck for Flashcards
  const studyCards = useMemo(() => {
    if (targetedCards && targetedCards.length > 0) {
      return targetedCards;
    }

    let list = [...deckBaseCards];

    if (categoryFilter !== 'ALL') {
      list = list.filter((c) => c.category === categoryFilter);
    }
    if (onlyStarred) {
      list = list.filter((c) => starredIds[c.id]);
    }
    if (onlyStillLearning) {
      list = list.filter((c) => progressMap[c.id] !== 'known');
    }

    if (isShuffled) {
      const copy = [...list];
      let seed = shuffleSeed + 1;
      for (let i = copy.length - 1; i > 0; i--) {
        seed = (seed * 9301 + 49297) % 233280;
        const j = Math.floor((seed / 233280) * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    }

    return list;
  }, [
    targetedCards,
    deckBaseCards,
    categoryFilter,
    onlyStarred,
    onlyStillLearning,
    isShuffled,
    shuffleSeed,
    starredIds,
    progressMap,
  ]);

  // Stable card pool for Quiz / Match / Write / Test
  const activeModeCards = useMemo(() => {
    if (targetedCards && targetedCards.length > 0) {
      return targetedCards;
    }
    let list = [...deckBaseCards];
    if (categoryFilter !== 'ALL') {
      list = list.filter((c) => c.category === categoryFilter);
    }
    if (onlyStarred) {
      list = list.filter((c) => starredIds[c.id]);
    }
    return list.length >= 4 ? list : deckBaseCards;
  }, [targetedCards, deckBaseCards, categoryFilter, onlyStarred, starredIds]);

  const selectCourse = (courseId: CourseInfo['id']) => {
    stopSpeaking();
    setTargetedCards(null);
    setTargetedLabel('');
    setActiveCourseId(courseId);
    const firstDeck = ALL_STUDY_DECKS.find((d) => d.courseId === courseId);
    if (firstDeck) {
      setActiveDeckId(firstDeck.id);
    }
    setCategoryFilter('ALL');
    setOnlyStillLearning(false);
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsCompletedView(false);
    setIsAutoPlaying(false);
  };

  const selectDeck = (deckId: StudyDeck['id']) => {
    stopSpeaking();
    setTargetedCards(null);
    setTargetedLabel('');
    setActiveDeckId(deckId);
    setCategoryFilter('ALL');
    setOnlyStillLearning(false);
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsCompletedView(false);
    setIsAutoPlaying(false);
  };

  const safeIndex = studyCards.length > 0 ? Math.min(currentIndex, studyCards.length - 1) : 0;
  const currentCard = studyCards[safeIndex] || null;

  // Upgraded Auto-Pronunciation on New Card & Card Flip!
  useEffect(() => {
    if (
      studyMode !== 'flashcards' ||
      flipAudioMode === 'off' ||
      !currentCard ||
      isCompletedView ||
      strokeModalCard !== null
    ) {
      return;
    }

    const showingMeaningSide = (!swapSides && isFlipped) || (swapSides && !isFlipped);

    if (!showingMeaningSide) {
      const timer = setTimeout(() => {
        speakText(currentCard.hanzi, 'zh-CN', { rate: 0.88, tag: 'normal' });
      }, 180);
      return () => clearTimeout(timer);
    } else {
      if (flipAudioMode === 'both-zh-vi') {
        const timer = setTimeout(() => {
          speakText(currentCard.meaning, 'vi-VN', { rate: 1.05, tag: 'meaning' });
        }, 220);
        return () => clearTimeout(timer);
      } else if (flipAudioMode === 'both-zh-repeat') {
        const timer = setTimeout(() => {
          speakText(currentCard.hanzi, 'zh-CN', { rate: 0.88, tag: 'normal' });
        }, 200);
        return () => clearTimeout(timer);
      }
    }
  }, [
    studyMode,
    flipAudioMode,
    safeIndex,
    isFlipped,
    swapSides,
    currentCard,
    isCompletedView,
    strokeModalCard,
  ]);

  // Auto-play slideshow timer
  useEffect(() => {
    if (!isAutoPlaying || !currentCard || isCompletedView || studyMode !== 'flashcards') return;

    const delay = isFlipped ? 2800 : 2500;
    const timer = setTimeout(() => {
      if (!isFlipped) {
        setIsFlipped(true);
      } else {
        if (safeIndex < studyCards.length - 1) {
          setIsFlipped(false);
          setCurrentIndex((prev) => prev + 1);
        } else {
          setIsAutoPlaying(false);
          setIsCompletedView(true);
        }
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [
    isAutoPlaying,
    isFlipped,
    safeIndex,
    studyCards.length,
    currentCard,
    isCompletedView,
    studyMode,
  ]);

  const toggleStar = useCallback((id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setStarredIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }, []);

  const handleFlip = useCallback(() => {
    if (!currentCard || isCompletedView) return;
    setIsFlipped((prev) => !prev);
  }, [currentCard, isCompletedView]);

  const handlePrev = useCallback(() => {
    if (isCompletedView) {
      setIsCompletedView(false);
      setCurrentIndex(Math.max(0, studyCards.length - 1));
      setIsFlipped(false);
      return;
    }
    if (safeIndex > 0) {
      setIsFlipped(false);
      setCurrentIndex(safeIndex - 1);
    }
  }, [safeIndex, isCompletedView, studyCards.length]);

  const handleNext = useCallback(() => {
    if (!currentCard) return;
    if (safeIndex < studyCards.length - 1) {
      setIsFlipped(false);
      setCurrentIndex(safeIndex + 1);
    } else {
      setIsCompletedView(true);
      confetti({
        particleCount: 70,
        spread: 65,
        origin: { y: 0.65 },
      });
    }
  }, [currentCard, safeIndex, studyCards.length]);

  const markCard = useCallback(
    (status: CardStatus) => {
      if (!currentCard) return;
      recordCardOutcome(currentCard.id, status);
      if (safeIndex < studyCards.length - 1) {
        setIsFlipped(false);
        setCurrentIndex(safeIndex + 1);
      } else {
        setIsCompletedView(true);
        confetti({
          particleCount: 85,
          spread: 70,
          origin: { y: 0.6 },
        });
      }
    },
    [currentCard, safeIndex, studyCards.length, recordCardOutcome]
  );

  const gradeCardSrs = useCallback(
    (rating: SrsRating) => {
      if (!currentCard) return;
      const mappedStatus: CardStatus = rating === 'again' ? 'learning' : 'known';
      setProgressMap((prev) => ({ ...prev, [currentCard.id]: mappedStatus }));
      setSrsStore((prev) => reviewCardInSrs(prev, currentCard.id, rating));

      if (safeIndex < studyCards.length - 1) {
        setIsFlipped(false);
        setCurrentIndex(safeIndex + 1);
      } else {
        setIsCompletedView(true);
        confetti({
          particleCount: 85,
          spread: 70,
          origin: { y: 0.6 },
        });
      }
    },
    [currentCard, safeIndex, studyCards.length]
  );

  // Flashcards keyboard shortcuts (including 'W' to open Stroke Order Modal!)
  useEffect(() => {
    if (studyMode !== 'flashcards' || strokeModalCard !== null) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }

      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'ArrowDown') {
        e.preventDefault();
        handleFlip();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        if (trackProgress && !isCompletedView) {
          markCard('known');
        } else {
          handleNext();
        }
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        if (trackProgress && !isCompletedView) {
          markCard('learning');
        } else {
          handlePrev();
        }
      } else if (e.key.toLowerCase() === 'a' && currentCard) {
        e.preventDefault();
        speakText(currentCard.hanzi, 'zh-CN', { rate: 0.88, tag: 'normal' });
      } else if (e.key.toLowerCase() === 'd' && currentCard) {
        e.preventDefault();
        speakText(currentCard.hanzi, 'zh-CN', { rate: 0.56, tag: 'slow' });
      } else if (e.key.toLowerCase() === 'v' && currentCard) {
        e.preventDefault();
        speakText(currentCard.meaning, 'vi-VN', { rate: 1.05, tag: 'meaning' });
      } else if (e.key.toLowerCase() === 'w' && currentCard) {
        e.preventDefault();
        setStrokeModalCard(currentCard);
      } else if (e.key.toLowerCase() === 's' && currentCard) {
        e.preventDefault();
        toggleStar(currentCard.id);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    studyMode,
    strokeModalCard,
    handleFlip,
    handleNext,
    handlePrev,
    markCard,
    trackProgress,
    isCompletedView,
    currentCard,
    toggleStar,
  ]);

  const activeDeckInfo =
    ALL_STUDY_DECKS.find((d) => d.id === activeDeckId) || ALL_STUDY_DECKS[0];
  const knownCountInDeck = deckBaseCards.filter((c) => progressMap[c.id] === 'known').length;
  const learningCountInDeck = deckBaseCards.filter((c) => progressMap[c.id] === 'learning').length;
  const starredCountInDeck = deckBaseCards.filter((c) => starredIds[c.id]).length;

  const resetDeckProgress = () => {
    setProgressMap((prev) => {
      const next = { ...prev };
      deckBaseCards.forEach((c) => {
        delete next[c.id];
      });
      return next;
    });
    setOnlyStillLearning(false);
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsCompletedView(false);
  };

  const filteredTermList = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return deckBaseCards;
    return deckBaseCards.filter(
      (c) =>
        c.hanzi.toLowerCase().includes(q) ||
        c.pinyin.toLowerCase().includes(q) ||
        c.meaning.toLowerCase().includes(q) ||
        c.tag.toLowerCase().includes(q)
    );
  }, [deckBaseCards, searchTerm]);

  const renderTermSide = (card: typeof currentCard) => {
    if (!card) return null;
    return (
      <div className="flex flex-col items-center justify-center text-center px-6 sm:px-12 select-none">
        <div className="font-hanzi text-4xl sm:text-6xl font-bold tracking-wide leading-tight mb-3 sm:mb-4">
          {card.hanzi}
        </div>
        {showPinyin ? (
          <div
            className={`text-xl sm:text-2xl font-medium tracking-normal ${
              darkMode ? 'text-indigo-300' : 'text-indigo-600'
            }`}
          >
            {card.pinyin}
          </div>
        ) : (
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowPinyin(true);
            }}
            className={`text-xs px-3 py-1 rounded-full border transition ${
              darkMode
                ? 'border-slate-700 text-slate-400 hover:text-slate-200'
                : 'border-slate-200 text-slate-500 hover:text-slate-700'
            }`}
          >
            Đã ẩn Pinyin • Nhấn để hiện
          </button>
        )}
      </div>
    );
  };

  const renderMeaningSide = (card: typeof currentCard) => {
    if (!card) return null;
    return (
      <div className="flex flex-col items-center justify-center text-center px-6 sm:px-14 select-none">
        <div className="text-2xl sm:text-3xl font-semibold leading-relaxed max-w-2xl">
          {card.meaning}
        </div>
      </div>
    );
  };

  const progressPercentage =
    studyCards.length > 0
      ? Math.round(((safeIndex + (isCompletedView ? 1 : 0)) / studyCards.length) * 100)
      : 0;

  const nextIntervals = formatNextIntervalLabel(
    currentCard ? srsStore[currentCard.id] : undefined
  );

  const smartBadgeCount = courseMistakeCount + courseDueCount;

  return (
    <div
      className={`min-h-screen transition-colors duration-200 ${
        darkMode ? 'bg-[#0a092d] text-slate-100' : 'bg-[#f6f7fb] text-slate-800'
      }`}
    >
      {/* ================= TOP NAVBAR ================= */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md ${
          darkMode
            ? 'bg-[#0a092d]/90 border-[#2e3856]'
            : 'bg-white/90 border-slate-200 shadow-xs'
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#4255ff] flex items-center justify-center text-white font-extrabold text-xl shadow-md shadow-indigo-500/30">
              Q
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight">VocaFlip</span>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#4255ff]/20 text-[#7b89ff]">
                  SRS + Hanzi
                </span>
              </div>
              <p
                className={`text-xs hidden sm:block ${
                  darkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Học từ vựng Tiếng Trung & HSK 6 thông minh
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div
              className={`hidden md:flex items-center p-1 rounded-xl border ${
                darkMode ? 'bg-[#161838] border-[#2e3856]' : 'bg-slate-100 border-slate-200'
              }`}
            >
              {COURSES.map((course) => {
                const active = activeCourseId === course.id;
                return (
                  <button
                    key={course.id}
                    onClick={() => selectCourse(course.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#4255ff] text-white shadow-sm'
                        : darkMode
                        ? 'text-slate-300 hover:text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {course.shortTitle} ({course.totalCards})
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setShowShortcuts((prev) => !prev)}
              className={`hidden lg:flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-lg border transition cursor-pointer ${
                darkMode
                  ? 'border-[#2e3856] bg-[#1a1d3f] hover:bg-[#252954] text-slate-300'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600'
              }`}
              title="Phím tắt bàn phím"
            >
              <Keyboard className="w-4 h-4" />
              <span>Phím tắt</span>
            </button>

            <button
              onClick={() => setDarkMode((prev) => !prev)}
              className={`p-2.5 rounded-xl border transition cursor-pointer ${
                darkMode
                  ? 'border-[#2e3856] bg-[#1a1d3f] hover:bg-[#252954] text-amber-300'
                  : 'border-slate-200 bg-slate-100 hover:bg-slate-200 text-slate-700'
              }`}
              title={darkMode ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* ================= MAIN CONTAINER ================= */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Mobile / Tablet Course Switcher */}
        <div className="md:hidden grid grid-cols-2 gap-2 mb-5">
          {COURSES.map((course) => {
            const active = activeCourseId === course.id;
            return (
              <button
                key={course.id}
                onClick={() => selectCourse(course.id)}
                className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                  active
                    ? 'bg-[#4255ff] border-[#4255ff] text-white'
                    : darkMode
                    ? 'bg-[#161838] border-[#2e3856] text-slate-300'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <GraduationCap className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {course.shortTitle} ({course.totalCards})
                </span>
              </button>
            );
          })}
        </div>

        {/* 1. CHỌN HỌC PHẦN TRONG KHÓA HỌC */}
        <section className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h2
              className={`text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${
                darkMode ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              <Layers className="w-4 h-4 text-[#4255ff]" />
              {COURSES.find((c) => c.id === activeCourseId)?.title}
            </h2>
            <span className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              {COURSES.find((c) => c.id === activeCourseId)?.totalCards} từ vựng
            </span>
          </div>

          <div
            className={`grid grid-cols-1 sm:grid-cols-2 ${
              courseDecks.length >= 5 ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
            } gap-3`}
          >
            {courseDecks.map((deck) => {
              const cardsOfDeck = getCardsForDeck(deck.id);
              const known = cardsOfDeck.filter((c) => progressMap[c.id] === 'known').length;
              const isActive = activeDeckId === deck.id && !targetedCards;

              return (
                <button
                  key={deck.id}
                  onClick={() => selectDeck(deck.id)}
                  className={`text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                    isActive
                      ? darkMode
                        ? 'border-[#4255ff] bg-[#1e2252] shadow-lg shadow-indigo-950/50'
                        : 'border-[#4255ff] bg-indigo-50/70 shadow-md shadow-indigo-100'
                      : darkMode
                      ? 'border-[#2e3856] bg-[#161838] hover:border-[#495685]'
                      : 'border-slate-200 bg-white hover:border-indigo-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-1.5 mb-1.5">
                      <span
                        className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                          isActive
                            ? 'bg-[#4255ff] text-white'
                            : darkMode
                            ? 'bg-[#2e3856] text-slate-300'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {deck.badge}
                      </span>
                      <span
                        className={`text-[11px] font-semibold ${
                          darkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {cardsOfDeck.length} từ
                      </span>
                    </div>
                    <h3 className="font-bold text-sm line-clamp-1">{deck.title}</h3>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-slate-500/15 flex items-center justify-between text-[11px]">
                    <span className={darkMode ? 'text-slate-400' : 'text-slate-500'}>
                      Thuộc: <strong className="text-emerald-400">{known}</strong>/
                      {cardsOfDeck.length}
                    </span>
                    <div className="w-12 h-1.5 rounded-full bg-slate-500/20 overflow-hidden">
                      <div
                        className="h-full bg-emerald-400 transition-all duration-300"
                        style={{
                          width: `${Math.round((known / Math.max(1, cardsOfDeck.length)) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Active Targeted Practice Banner (when launched from Mistake Bank / SRS Due) */}
        {targetedCards && (
          <div
            className={`mb-5 px-4 py-3 rounded-2xl border-2 flex flex-wrap items-center justify-between gap-3 ${
              darkMode
                ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                : 'bg-rose-50 border-rose-300 text-rose-900'
            }`}
          >
            <div className="text-xs sm:text-sm font-bold flex items-center gap-2">
              <Flame className="w-4 h-4 text-rose-400" />
              <span>
                Đang luyện tập chuyên sâu: <strong>{targetedLabel}</strong> ({targetedCards.length}{' '}
                từ)
              </span>
            </div>
            <button
              onClick={() => {
                setTargetedCards(null);
                setTargetedLabel('');
                setCurrentIndex(0);
              }}
              className="px-3 py-1 rounded-lg bg-rose-500 text-white text-xs font-bold hover:bg-rose-600 transition cursor-pointer"
            >
              Thoát chế độ lọc riêng
            </button>
          </div>
        )}

        {/* 2. DECK HEADER & GLOBAL FILTERS */}
        <section className="mb-4 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <BookOpen className="w-5 h-5 text-[#4255ff]" />
              <h1 className="text-xl sm:text-2xl font-extrabold">
                {targetedCards ? targetedLabel : activeDeckInfo.title}
              </h1>
            </div>
            <p className={`text-sm ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
              {activeDeckInfo.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex items-center">
              <Filter className="w-3.5 h-3.5 absolute left-3 pointer-events-none text-slate-400" />
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setTargetedCards(null);
                  setCategoryFilter(e.target.value);
                  setCurrentIndex(0);
                  setIsFlipped(false);
                  setIsCompletedView(false);
                }}
                className={`pl-8 pr-3 py-1.5 text-xs font-semibold rounded-xl border outline-none cursor-pointer ${
                  darkMode
                    ? 'bg-[#161838] border-[#2e3856] text-slate-200'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <option value="ALL">Tất cả mục ({deckBaseCards.length})</option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <button
              onClick={() => {
                setTargetedCards(null);
                setOnlyStarred((prev) => !prev);
                setCurrentIndex(0);
                setIsFlipped(false);
                setIsCompletedView(false);
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                onlyStarred
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : darkMode
                  ? 'bg-[#161838] border-[#2e3856] text-slate-300 hover:border-slate-500'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  onlyStarred ? 'fill-amber-400 text-amber-400' : ''
                }`}
              />
              <span>Có gắn sao ({starredCountInDeck})</span>
            </button>

            {studyMode === 'flashcards' && (
              <>
                <button
                  onClick={() => setShowPinyin((prev) => !prev)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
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
                  onClick={() => {
                    setSwapSides((prev) => !prev);
                    setIsFlipped(false);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    swapSides
                      ? 'bg-[#4255ff]/20 border-[#4255ff] text-[#8f9bff]'
                      : darkMode
                      ? 'bg-[#161838] border-[#2e3856] text-slate-300 hover:border-slate-500'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>{swapSides ? 'Việt → Trung' : 'Trung → Việt'}</span>
                </button>
              </>
            )}
          </div>
        </section>

        {/* 3. 6-MODE ECOSYSTEM NAVIGATION BAR (Group 1 + Group 2 SRS/Mistake Bank) */}
        <section className="mb-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {(
            [
              {
                id: 'flashcards',
                label: 'Thẻ ghi nhớ',
                sub: 'Lật & Nét viết',
                icon: CreditCard,
                badge: 0,
              },
              {
                id: 'quiz',
                label: 'Trắc nghiệm',
                sub: 'Bẫy nhiễu cao',
                icon: BrainCircuit,
                badge: 0,
              },
              {
                id: 'match',
                label: 'Ghép thẻ',
                sub: 'Đua tốc độ',
                icon: Zap,
                badge: 0,
              },
              {
                id: 'write',
                label: 'Gõ & Nghe viết',
                sub: 'Chữ Hán / Pinyin',
                icon: PenLine,
                badge: 0,
              },
              {
                id: 'test',
                label: 'Kiểm tra',
                sub: 'Đề tổng hợp',
                icon: ClipboardCheck,
                badge: 0,
              },
              {
                id: 'smart-review',
                label: 'Sổ tay & SRS',
                sub: 'Từ hay sai & Ôn',
                icon: Flame,
                badge: smartBadgeCount,
              },
            ] as const
          ).map((mode) => {
            const Icon = mode.icon;
            const active = studyMode === mode.id;
            return (
              <button
                key={mode.id}
                onClick={() => {
                  stopSpeaking();
                  setStudyMode(mode.id);
                  setIsAutoPlaying(false);
                }}
                className={`relative p-3 rounded-2xl border-2 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                  active
                    ? 'border-[#4255ff] bg-[#4255ff] text-white shadow-lg shadow-indigo-500/25'
                    : darkMode
                    ? 'border-[#2e3856] bg-[#161838] hover:border-[#4c5b8a] text-slate-200'
                    : 'border-slate-200 bg-white hover:border-indigo-300 text-slate-700 shadow-2xs'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                    active
                      ? 'bg-white/20 text-white'
                      : mode.id === 'smart-review'
                      ? 'bg-rose-500/15 text-rose-400'
                      : darkMode
                      ? 'bg-[#252a59] text-[#8f9bff]'
                      : 'bg-indigo-50 text-[#4255ff]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-extrabold text-xs truncate">{mode.label}</div>
                  <div
                    className={`text-[10px] truncate ${
                      active ? 'text-indigo-100' : darkMode ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {mode.sub}
                  </div>
                </div>

                {mode.badge > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow-md">
                    {mode.badge}
                  </span>
                )}
              </button>
            );
          })}
        </section>

        {/* Keyboard shortcuts collapsible banner */}
        {showShortcuts && (
          <div
            className={`mb-5 p-4 rounded-2xl border text-xs grid grid-cols-2 sm:grid-cols-6 gap-3 ${
              darkMode
                ? 'bg-[#161838] border-[#2e3856] text-slate-300'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <div>
              <kbd className="px-2 py-0.5 rounded bg-slate-500/20 font-mono font-bold">Space</kbd>{' '}
              Lật thẻ
            </div>
            <div>
              <kbd className="px-2 py-0.5 rounded bg-slate-500/20 font-mono font-bold">W</kbd> Xem &
              Tập nét viết
            </div>
            <div>
              <kbd className="px-2 py-0.5 rounded bg-slate-500/20 font-mono font-bold">A / D</kbd>{' '}
              Đọc chuẩn / Chậm
            </div>
            <div>
              <kbd className="px-2 py-0.5 rounded bg-slate-500/20 font-mono font-bold">V</kbd> Đọc
              nghĩa Việt
            </div>
            <div>
              <kbd className="px-2 py-0.5 rounded bg-slate-500/20 font-mono font-bold">→ / ←</kbd>{' '}
              Thuộc / Học lại
            </div>
            <div>
              <kbd className="px-2 py-0.5 rounded bg-slate-500/20 font-mono font-bold">S</kbd> Gắn
              sao
            </div>
          </div>
        )}

        {/* ================= 4. RENDER ACTIVE STUDY MODE ================= */}
        {studyMode === 'smart-review' ? (
          <SmartReviewMode
            courseCards={activeCourseAllCards}
            srsStore={srsStore}
            darkMode={darkMode}
            onStartTargetedPractice={(cards, targetMode) => {
              setTargetedCards(cards);
              setTargetedLabel('Danh sách Ôn tập Mục tiêu (SRS / Từ hay nhầm)');
              setCurrentIndex(0);
              setIsFlipped(false);
              setIsCompletedView(false);
              setStudyMode(targetMode);
              window.scrollTo({ top: 140, behavior: 'smooth' });
            }}
            onOpenStrokeModal={(card) => setStrokeModalCard(card)}
            onClearMistake={(cardId) =>
              setSrsStore((prev) => clearMistakeRecord(prev, cardId))
            }
          />
        ) : studyMode === 'quiz' ? (
          <QuizMode
            deckTitle={targetedCards ? targetedLabel : activeDeckInfo.title}
            deckCards={activeModeCards}
            darkMode={darkMode}
            onMarkCardStatus={recordCardOutcome}
          />
        ) : studyMode === 'match' ? (
          <MatchMode
            deckId={activeDeckId}
            deckTitle={targetedCards ? targetedLabel : activeDeckInfo.title}
            deckCards={activeModeCards}
            darkMode={darkMode}
            onMarkCardStatus={(id, st) => recordCardOutcome(id, st)}
          />
        ) : studyMode === 'write' ? (
          <WriteMode
            deckTitle={targetedCards ? targetedLabel : activeDeckInfo.title}
            deckCards={activeModeCards}
            darkMode={darkMode}
            onMarkCardStatus={(id, st) => recordCardOutcome(id, st)}
          />
        ) : studyMode === 'test' ? (
          <TestMode
            deckTitle={targetedCards ? targetedLabel : activeDeckInfo.title}
            deckCards={activeModeCards}
            darkMode={darkMode}
            onMarkCardStatus={(id, st) => recordCardOutcome(id, st)}
          />
        ) : (
          /* ================= FLASHCARDS MODE (WITH STROKE ORDER & SRS) ================= */
          <>
            {trackProgress && studyCards.length > 0 && !isCompletedView && (
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center min-w-7 h-7 px-2 rounded-full text-xs font-bold bg-orange-500/20 text-orange-400 border border-orange-500/30">
                    {learningCountInDeck}
                  </span>
                  <span className="text-xs font-semibold text-orange-400">Đang học</span>
                </div>

                <div className={`text-sm font-bold ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                  {safeIndex + 1} / {studyCards.length}
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-emerald-400">Đã thuộc</span>
                  <span className="inline-flex items-center justify-center min-w-7 h-7 px-2 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    {knownCountInDeck}
                  </span>
                </div>
              </div>
            )}

            <div className="w-full h-1.5 rounded-full bg-slate-500/20 overflow-hidden mb-5">
              <div
                className="h-full bg-[#4255ff] transition-all duration-300"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>

            {studyCards.length === 0 ? (
              <div
                className={`h-96 rounded-3xl border flex flex-col items-center justify-center p-8 text-center ${
                  darkMode ? 'bg-[#2e3856]/40 border-[#2e3856]' : 'bg-white border-slate-200'
                }`}
              >
                <Sparkles className="w-12 h-12 text-indigo-400 mb-3" />
                <h3 className="text-lg font-bold mb-1">Không có thẻ nào khớp với bộ lọc hiện tại</h3>
                <p className={`text-sm mb-4 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                  Hãy thử tắt lọc gắn sao hoặc chọn lại danh mục tất cả từ vựng.
                </p>
                <button
                  onClick={() => {
                    setTargetedCards(null);
                    setOnlyStarred(false);
                    setOnlyStillLearning(false);
                    setCategoryFilter('ALL');
                  }}
                  className="px-4 py-2 rounded-xl bg-[#4255ff] text-white text-sm font-bold hover:bg-[#3444d9] transition cursor-pointer"
                >
                  Xem toàn bộ học phần
                </button>
              </div>
            ) : isCompletedView ? (
              <div
                className={`min-h-[420px] rounded-3xl border p-8 sm:p-10 flex flex-col items-center justify-center text-center shadow-xl ${
                  darkMode ? 'bg-[#2e3856] border-[#3d4a70]' : 'bg-white border-slate-200'
                }`}
              >
                <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4">
                  <Trophy className="w-9 h-9" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-extrabold mb-2">
                  Tuyệt vời! Bạn đã hoàn thành lượt thẻ này!
                </h2>
                <p
                  className={`text-sm sm:text-base max-w-md mb-6 ${
                    darkMode ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  Học phần: <strong>{targetedCards ? targetedLabel : activeDeckInfo.title}</strong>
                </p>

                <div className="grid grid-cols-2 gap-4 w-full max-w-md mb-7">
                  <div
                    className={`p-4 rounded-2xl border ${
                      darkMode
                        ? 'bg-[#1a1d3f] border-emerald-500/30'
                        : 'bg-emerald-50 border-emerald-200'
                    }`}
                  >
                    <div className="text-2xl font-extrabold text-emerald-400">
                      {knownCountInDeck}
                    </div>
                    <div className="text-xs font-semibold opacity-80">Từ đã thuộc</div>
                  </div>
                  <div
                    className={`p-4 rounded-2xl border ${
                      darkMode
                        ? 'bg-[#1a1d3f] border-orange-500/30'
                        : 'bg-orange-50 border-orange-200'
                    }`}
                  >
                    <div className="text-2xl font-extrabold text-orange-400">
                      {deckBaseCards.length - knownCountInDeck}
                    </div>
                    <div className="text-xs font-semibold opacity-80">Cần ôn lại</div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3">
                  {deckBaseCards.length - knownCountInDeck > 0 && (
                    <button
                      onClick={() => {
                        setTargetedCards(null);
                        setOnlyStillLearning(true);
                        setCurrentIndex(0);
                        setIsFlipped(false);
                        setIsCompletedView(false);
                      }}
                      className="px-5 py-3 rounded-xl bg-[#4255ff] hover:bg-[#3244e8] text-white font-bold text-sm transition shadow-lg shadow-indigo-500/25 cursor-pointer"
                    >
                      Ôn tập {deckBaseCards.length - knownCountInDeck} từ chưa thuộc
                    </button>
                  )}

                  <button
                    onClick={() => {
                      setOnlyStillLearning(false);
                      setCurrentIndex(0);
                      setIsFlipped(false);
                      setIsCompletedView(false);
                    }}
                    className={`px-5 py-3 rounded-xl font-bold text-sm border transition cursor-pointer ${
                      darkMode
                        ? 'border-slate-500 hover:bg-slate-700/50 text-slate-100'
                        : 'border-slate-300 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    Học lại từ đầu
                  </button>

                  <button
                    onClick={resetDeckProgress}
                    className="px-4 py-3 rounded-xl font-semibold text-xs text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                  >
                    Đặt lại tiến độ
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div
                  onClick={handleFlip}
                  className="perspective-1200 w-full h-[370px] sm:h-[435px] cursor-pointer group"
                >
                  <div
                    className={`relative w-full h-full transform-style-3d ${
                      isFlipped ? 'rotate-x-180' : ''
                    }`}
                  >
                    {/* ================= FRONT FACE ================= */}
                    <div
                      className={`absolute inset-0 backface-hidden rounded-3xl border flex flex-col justify-between p-5 sm:p-7 shadow-xl transition-shadow ${
                        darkMode
                          ? 'bg-[#2e3856] border-[#3d4a70] group-hover:border-[#58699c] shadow-black/30'
                          : 'bg-white border-slate-200 group-hover:border-indigo-300 shadow-slate-200/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg ${
                              darkMode
                                ? 'bg-[#1a1d3f] text-slate-300'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {swapSides ? 'Nghĩa tiếng Việt' : 'Mặt trước • Từ vựng'}
                          </span>
                          {currentCard && (
                            <span
                              className={`text-xs font-medium px-2.5 py-1 rounded-lg ${
                                darkMode
                                  ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-400/20'
                                  : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                              }`}
                            >
                              {currentCard.tag}
                            </span>
                          )}
                        </div>

                        {/* Audio + Stroke Order ("Nét viết") + Star Controls */}
                        {currentCard && (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setStrokeModalCard(currentCard);
                              }}
                              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                darkMode
                                  ? 'border-indigo-400/40 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-200'
                                  : 'border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700'
                              }`}
                              title="Xem thứ tự nét viết & Tập tô chữ Hán (Phím W)"
                            >
                              <Brush className="w-3.5 h-3.5" />
                              <span>Nét viết</span>
                            </button>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (swapSides) {
                                  speakText(currentCard.meaning, 'vi-VN', {
                                    rate: 1.05,
                                    tag: 'meaning',
                                  });
                                } else {
                                  speakText(currentCard.hanzi, 'zh-CN', {
                                    rate: 0.88,
                                    tag: 'normal',
                                  });
                                }
                              }}
                              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                isSpeaking && speakingTag === 'normal'
                                  ? 'border-[#4255ff] bg-[#4255ff] text-white animate-pulse'
                                  : darkMode
                                  ? 'border-[#41507b] bg-[#1d2442] hover:bg-[#273159] text-slate-100'
                                  : 'border-slate-200 bg-slate-50 hover:bg-indigo-50 text-indigo-700'
                              }`}
                              title="Phát âm chuẩn (Phím A)"
                            >
                              <Volume2 className="w-4 h-4" />
                              <span className="hidden md:inline">Đọc chuẩn</span>
                            </button>

                            {!swapSides && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  speakText(currentCard.hanzi, 'zh-CN', {
                                    rate: 0.56,
                                    tag: 'slow',
                                  });
                                }}
                                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                  isSpeaking && speakingTag === 'slow'
                                    ? 'border-amber-400 bg-amber-500/30 text-amber-200 animate-pulse'
                                    : darkMode
                                    ? 'border-[#41507b] bg-[#1d2442] hover:bg-[#273159] text-amber-300'
                                    : 'border-slate-200 bg-slate-50 hover:bg-amber-50 text-amber-700'
                                }`}
                                title="Đọc chậm 0.6x (Phím D)"
                              >
                                <Turtle className="w-4 h-4" />
                                <span className="hidden lg:inline">Chậm</span>
                              </button>
                            )}

                            <button
                              onClick={(e) => toggleStar(currentCard.id, e)}
                              className={`p-2 rounded-full transition cursor-pointer ${
                                starredIds[currentCard.id]
                                  ? 'text-amber-400 hover:bg-amber-400/10'
                                  : darkMode
                                  ? 'text-slate-400 hover:bg-white/10'
                                  : 'text-slate-400 hover:bg-slate-100'
                              }`}
                              title="Đánh dấu sao (Phím S)"
                            >
                              <Star
                                className={`w-5 h-5 ${
                                  starredIds[currentCard.id] ? 'fill-amber-400' : ''
                                }`}
                              />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="my-auto py-4">
                        {swapSides ? renderMeaningSide(currentCard) : renderTermSide(currentCard)}
                      </div>

                      <div className="flex items-center justify-between text-xs opacity-60">
                        <span>#{currentCard?.order}</span>
                        <span>Nhấp vào thẻ hoặc nhấn Space để lật</span>
                        <span>
                          Hộp SRS: {currentCard ? srsStore[currentCard.id]?.box ?? 0 : 0}/5
                        </span>
                      </div>
                    </div>

                    {/* ================= BACK FACE ================= */}
                    <div
                      className={`absolute inset-0 backface-hidden rotate-x-180 rounded-3xl border flex flex-col justify-between p-5 sm:p-7 shadow-xl ${
                        darkMode
                          ? 'bg-[#262f4a] border-[#4f6091] shadow-black/30'
                          : 'bg-white border-indigo-200 shadow-slate-200/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className={`text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg ${
                              darkMode
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {swapSides ? 'Đáp án • Từ vựng' : 'Mặt sau • Nghĩa tiếng Việt'}
                          </span>
                          {currentCard && !swapSides && (
                            <span className="text-xs opacity-75 hidden sm:inline font-hanzi">
                              {currentCard.hanzi} ({currentCard.pinyin})
                            </span>
                          )}
                        </div>

                        {currentCard && (
                          <div className="flex items-center gap-1.5">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setStrokeModalCard(currentCard);
                              }}
                              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                darkMode
                                  ? 'border-indigo-400/40 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-200'
                                  : 'border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700'
                              }`}
                              title="Xem nét viết & Tập tô chữ Hán"
                            >
                              <Brush className="w-3.5 h-3.5" />
                              <span className="hidden sm:inline">Nét viết</span>
                            </button>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                speakText(currentCard.hanzi, 'zh-CN', {
                                  rate: 0.88,
                                  tag: 'normal',
                                });
                              }}
                              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                isSpeaking && speakingTag === 'normal'
                                  ? 'border-[#4255ff] bg-[#4255ff] text-white animate-pulse'
                                  : darkMode
                                  ? 'border-[#41507b] bg-[#1b223d] hover:bg-[#273159] text-indigo-200'
                                  : 'border-slate-200 bg-slate-50 hover:bg-indigo-50 text-indigo-700'
                              }`}
                            >
                              <Volume2 className="w-4 h-4" />
                              <span>Tiếng Trung</span>
                            </button>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                speakText(currentCard.meaning, 'vi-VN', {
                                  rate: 1.05,
                                  tag: 'meaning',
                                });
                              }}
                              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                isSpeaking && speakingTag === 'meaning'
                                  ? 'border-emerald-400 bg-emerald-500/30 text-emerald-200 animate-pulse'
                                  : darkMode
                                  ? 'border-[#41507b] bg-[#1b223d] hover:bg-[#273159] text-emerald-300'
                                  : 'border-slate-200 bg-slate-50 hover:bg-emerald-50 text-emerald-700'
                              }`}
                            >
                              <Volume2 className="w-4 h-4" />
                              <span className="hidden sm:inline">Nghĩa Việt</span>
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="my-auto py-4">
                        {swapSides ? renderTermSide(currentCard) : renderMeaningSide(currentCard)}
                      </div>

                      <div className="flex items-center justify-between text-xs opacity-60">
                        <span>#{currentCard?.order}</span>
                        <span>Nhấp để lật lại mặt trước</span>
                        <span>{currentCard?.tag}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 5. BOTTOM ACTION CONTROLS (2-Button Quizlet OR 4-Button Anki SRS!) */}
                <div className="mt-5 flex flex-col lg:flex-row items-center justify-between gap-4">
                  <div className="flex flex-wrap items-center justify-center gap-2 order-2 lg:order-1">
                    <button
                      onClick={() => setUseFourGradeSrs((prev) => !prev)}
                      className={`px-3 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        useFourGradeSrs
                          ? 'border-amber-400 bg-amber-500/15 text-amber-300'
                          : darkMode
                          ? 'border-[#2e3856] bg-[#161838] text-slate-300'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                      title="Chuyển giữa 2 nút chuẩn Quizlet và 4 nút chia chu kỳ nhớ Anki SRS"
                    >
                      Chế độ nút: {useFourGradeSrs ? '4 mức SRS (Anki)' : '2 nút (Quizlet)'}
                    </button>

                    <div className="flex items-center gap-1.5">
                      <Volume2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <select
                        value={flipAudioMode}
                        onChange={(e) => setFlipAudioMode(e.target.value as FlipAudioMode)}
                        className={`px-2.5 py-2 rounded-xl text-xs font-bold border outline-none cursor-pointer ${
                          flipAudioMode !== 'off'
                            ? darkMode
                              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                              : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : darkMode
                            ? 'bg-[#161838] border-[#2e3856] text-slate-400'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        <option value="both-zh-vi">
                          Phát âm khi lật: Đọc cả Trung & Việt
                        </option>
                        <option value="both-zh-repeat">
                          Phát âm khi lật: Đọc lại tiếng Trung 2 mặt
                        </option>
                        <option value="front-only">
                          Phát âm: Chỉ đọc mặt tiếng Trung
                        </option>
                        <option value="off">Tự động phát âm: Tắt</option>
                      </select>
                    </div>
                  </div>

                  {/* Center Grading / Navigation Buttons */}
                  <div className="flex flex-wrap items-center justify-center gap-2.5 order-1 lg:order-2">
                    <button
                      onClick={handlePrev}
                      disabled={safeIndex === 0}
                      className={`p-3 rounded-full border transition cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed ${
                        darkMode
                          ? 'border-[#2e3856] bg-[#161838] hover:bg-[#222654]'
                          : 'border-slate-200 bg-white hover:bg-slate-100'
                      }`}
                      title="Quay lại thẻ trước"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>

                    {useFourGradeSrs ? (
                      <>
                        <button
                          onClick={() => gradeCardSrs('again')}
                          className="px-3.5 py-2.5 rounded-2xl border-2 border-rose-500/50 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-bold text-xs transition cursor-pointer text-center"
                        >
                          <div>Quên</div>
                          <div className="text-[10px] opacity-75">{nextIntervals.again}</div>
                        </button>
                        <button
                          onClick={() => gradeCardSrs('hard')}
                          className="px-3.5 py-2.5 rounded-2xl border-2 border-orange-500/50 bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 font-bold text-xs transition cursor-pointer text-center"
                        >
                          <div>Khó</div>
                          <div className="text-[10px] opacity-75">{nextIntervals.hard}</div>
                        </button>
                        <button
                          onClick={() => gradeCardSrs('good')}
                          className="px-3.5 py-2.5 rounded-2xl border-2 border-indigo-400/50 bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 font-bold text-xs transition cursor-pointer text-center"
                        >
                          <div>Nhớ</div>
                          <div className="text-[10px] opacity-75">{nextIntervals.good}</div>
                        </button>
                        <button
                          onClick={() => gradeCardSrs('easy')}
                          className="px-3.5 py-2.5 rounded-2xl border-2 border-emerald-500/50 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-bold text-xs transition cursor-pointer text-center"
                        >
                          <div>Rất thuộc</div>
                          <div className="text-[10px] opacity-75">{nextIntervals.easy}</div>
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          onClick={() => markCard('learning')}
                          className="flex items-center gap-2 px-5 py-3 rounded-2xl border-2 border-orange-500/50 bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 font-bold text-sm transition cursor-pointer"
                          title="Đánh dấu Đang học (Phím ←)"
                        >
                          <X className="w-5 h-5" />
                          <span>Đang học</span>
                        </button>

                        <button
                          onClick={() => markCard('known')}
                          className="flex items-center gap-2 px-5 py-3 rounded-2xl border-2 border-emerald-500/50 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-bold text-sm transition cursor-pointer"
                          title="Đánh dấu Đã thuộc (Phím →)"
                        >
                          <Check className="w-5 h-5" />
                          <span>Đã thuộc</span>
                        </button>
                      </>
                    )}
                  </div>

                  {/* Right Tools: AutoPlay, Shuffle, Reset */}
                  <div className="flex items-center gap-2 order-3">
                    <button
                      onClick={() => setIsAutoPlaying((prev) => !prev)}
                      className={`p-2.5 rounded-xl border transition cursor-pointer ${
                        isAutoPlaying
                          ? 'border-[#4255ff] bg-[#4255ff] text-white'
                          : darkMode
                          ? 'border-[#2e3856] bg-[#161838] hover:bg-[#232756] text-slate-300'
                          : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-600'
                      }`}
                      title={
                        isAutoPlaying ? 'Tạm dừng tự động chạy' : 'Tự động lật & chuyển thẻ'
                      }
                    >
                      {isAutoPlaying ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      onClick={() => {
                        setIsShuffled((prev) => {
                          const next = !prev;
                          if (next) setShuffleSeed((s) => s + 1);
                          return next;
                        });
                        setCurrentIndex(0);
                        setIsFlipped(false);
                      }}
                      className={`p-2.5 rounded-xl border transition cursor-pointer ${
                        isShuffled
                          ? 'border-[#4255ff] bg-[#4255ff] text-white'
                          : darkMode
                          ? 'border-[#2e3856] bg-[#161838] hover:bg-[#232756] text-slate-300'
                          : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-600'
                      }`}
                      title="Trộn ngẫu nhiên thứ tự thẻ"
                    >
                      <Shuffle className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => {
                        setCurrentIndex(0);
                        setIsFlipped(false);
                        setIsAutoPlaying(false);
                      }}
                      className={`p-2.5 rounded-xl border transition cursor-pointer ${
                        darkMode
                          ? 'border-[#2e3856] bg-[#161838] hover:bg-[#232756] text-slate-300'
                          : 'border-slate-200 bg-white hover:bg-slate-100 text-slate-600'
                      }`}
                      title="Quay về thẻ đầu tiên"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* ================= 6. TERMS IN THIS SET LIST (WITH STROKE ORDER BUTTON) ================= */}
        <section className="mt-14 pt-8 border-t border-slate-500/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold">
                Thuật ngữ trong học phần này ({deckBaseCards.length})
              </h2>
              <p className={`text-xs mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Bấm biểu tượng cọ vẽ ✍️ để xem nét viết & bộ thủ từng chữ Hán, hoặc bấm loa để nghe chuẩn / chậm
              </p>
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm chữ Hán, pinyin, nghĩa..."
                className={`w-full pl-10 pr-4 py-2.5 rounded-xl text-sm border outline-none transition ${
                  darkMode
                    ? 'bg-[#161838] border-[#2e3856] focus:border-[#4255ff] text-slate-100 placeholder:text-slate-500'
                    : 'bg-white border-slate-200 focus:border-[#4255ff] text-slate-800 placeholder:text-slate-400'
                }`}
              />
            </div>
          </div>

          <div className="space-y-3">
            {filteredTermList.map((item) => {
              const status = progressMap[item.id];
              const srsRec = srsStore[item.id];
              return (
                <div
                  key={item.id}
                  onClick={() => {
                    setTargetedCards(null);
                    const idx = deckBaseCards.findIndex((c) => c.id === item.id);
                    if (idx !== -1) {
                      setStudyMode('flashcards');
                      setIsCompletedView(false);
                      setCurrentIndex(idx);
                      setIsFlipped(false);
                      window.scrollTo({ top: 140, behavior: 'smooth' });
                    }
                  }}
                  className={`p-4 sm:p-5 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition cursor-pointer ${
                    darkMode
                      ? 'bg-[#2e3856]/65 hover:bg-[#2e3856] border-[#3a466b]'
                      : 'bg-white hover:border-indigo-300 border-slate-200 shadow-2xs'
                  }`}
                >
                  <div className="sm:w-5/12 sm:border-r border-slate-500/20 sm:pr-4">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-xs opacity-50 font-mono">#{item.order}</span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                          darkMode ? 'bg-[#1a1d3f] text-indigo-300' : 'bg-indigo-50 text-indigo-700'
                        }`}
                      >
                        {item.tag}
                      </span>
                      {status === 'known' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/15 text-emerald-400">
                          Hộp SRS {srsRec?.box ?? 1}
                        </span>
                      )}
                      {(srsRec?.wrongCount || 0) > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-400">
                          Hay nhầm ({srsRec.wrongCount})
                        </span>
                      )}
                    </div>
                    <div className="font-hanzi text-xl font-bold">{item.hanzi}</div>
                    <div
                      className={`text-sm font-medium ${
                        darkMode ? 'text-indigo-300' : 'text-indigo-600'
                      }`}
                    >
                      {item.pinyin}
                    </div>
                  </div>

                  <div className="sm:w-5/12 text-sm sm:text-base font-medium leading-relaxed">
                    {item.meaning}
                  </div>

                  <div className="flex items-center gap-1 self-end sm:self-center">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setStrokeModalCard(item);
                      }}
                      className={`p-2 rounded-lg transition cursor-pointer ${
                        darkMode
                          ? 'hover:bg-white/10 text-indigo-300'
                          : 'hover:bg-indigo-50 text-indigo-600'
                      }`}
                      title="Xem thứ tự nét viết & Tập tô chữ"
                    >
                      <Brush className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        speakText(item.hanzi, 'zh-CN', { rate: 0.88, tag: 'normal' });
                      }}
                      className={`p-2 rounded-lg transition cursor-pointer ${
                        darkMode
                          ? 'hover:bg-white/10 text-slate-300'
                          : 'hover:bg-slate-100 text-slate-600'
                      }`}
                      title="Nghe chuẩn"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        speakText(item.hanzi, 'zh-CN', { rate: 0.56, tag: 'slow' });
                      }}
                      className={`p-2 rounded-lg transition cursor-pointer ${
                        darkMode
                          ? 'hover:bg-white/10 text-amber-300'
                          : 'hover:bg-slate-100 text-amber-600'
                      }`}
                      title="Nghe chậm 0.6x"
                    >
                      <Turtle className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => toggleStar(item.id, e)}
                      className={`p-2 rounded-lg transition cursor-pointer ${
                        starredIds[item.id]
                          ? 'text-amber-400'
                          : darkMode
                          ? 'text-slate-400 hover:bg-white/10'
                          : 'text-slate-400 hover:bg-slate-100'
                      }`}
                      title="Gắn sao"
                    >
                      <Star
                        className={`w-4 h-4 ${starredIds[item.id] ? 'fill-amber-400' : ''}`}
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* Interactive Hanzi Stroke Order & Practice Modal */}
      <StrokeOrderModal
        card={strokeModalCard}
        darkMode={darkMode}
        onClose={() => setStrokeModalCard(null)}
      />
    </div>
  );
}
