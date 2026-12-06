import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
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
  ChevronDown,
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
  Brush,
  Flame,
  Headphones,
  RefreshCw,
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
import {
  speakText,
  speakTextAsync,
  subscribeSpeechState,
  stopSpeaking,
} from './utils/speech';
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
import SyncBackupModal from './components/SyncBackupModal';

type CardStatus = 'learning' | 'known';
type StudyMode = 'flashcards' | 'quiz' | 'match' | 'write' | 'test' | 'smart-review';
type FlipAudioMode = 'front-only' | 'both-zh-vi' | 'both-zh-repeat' | 'off';

function triggerHaptic(ms = 14) {
  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(ms);
    }
  } catch {
    // ignore on unsupported devices
  }
}

export default function App() {
  // Theme state
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = localStorage.getItem('vocaflip_theme');
    return saved ? saved === 'dark' : true;
  });

  // Active Course & Active Study Deck
  const [activeCourseId, setActiveCourseId] = useState<CourseInfo['id']>('dn3');
  const [activeDeckId, setActiveDeckId] = useState<StudyDeck['id']>('dn3-b1');

  // 6 Study Modes
  const [studyMode, setStudyMode] = useState<StudyMode>('flashcards');

  // Mobile Bottom Sheet for compact Course & Deck switching (keeps Flashcard above the fold!)
  const [mobileDeckSheetOpen, setMobileDeckSheetOpen] = useState<boolean>(false);

  // Sync / Backup Modal
  const [syncModalOpen, setSyncModalOpen] = useState<boolean>(false);

  // Targeted practice subset
  const [targetedCards, setTargetedCards] = useState<VocabCard[] | null>(null);
  const [targetedLabel, setTargetedLabel] = useState<string>('');

  // Stroke Order Modal target card
  const [strokeModalCard, setStrokeModalCard] = useState<VocabCard | null>(null);

  // Spaced Repetition & Mistake Bank Store
  const [srsStore, setSrsStore] = useState<SrsStoreMap>(() => loadSrsStore());

  useEffect(() => {
    saveSrsStore(srsStore);
  }, [srsStore]);

  // Toggle between 2-button Quizlet vs 4-button Anki SRS
  const [useFourGradeSrs, setUseFourGradeSrs] = useState<boolean>(() => {
    return localStorage.getItem('vocaflip_srs_4btn') === 'true';
  });

  useEffect(() => {
    localStorage.setItem('vocaflip_srs_4btn', String(useFourGradeSrs));
  }, [useFourGradeSrs]);

  // Live speaking animation state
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

  // Flashcard controls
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

  // Hands-Free Podcast Audio Mode (Chinese -> Think Pause -> Vietnamese -> Chinese -> Next Card!)
  const [podcastMode, setPodcastMode] = useState<boolean>(false);
  const [podcastStepLabel, setPodcastStepLabel] = useState<string>('');

  const [flipAudioMode, setFlipAudioMode] = useState<FlipAudioMode>(() => {
    const saved = localStorage.getItem('vocaflip_flip_audio') as FlipAudioMode | null;
    return saved || 'both-zh-vi';
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [isCompletedView, setIsCompletedView] = useState(false);

  // Touch Swipe Gesture Physics state (for Tinder / Quizlet Mobile swipe left/right!)
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [swipeOffsetX, setSwipeOffsetX] = useState<number>(0);
  const [isSwipingCard, setIsSwipingCard] = useState<boolean>(false);
  const didSwipeRef = useRef<boolean>(false);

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

  // Screen Wake Lock API: keep phone screen awake during AutoPlay or Hands-Free Podcast Mode!
  useEffect(() => {
    let wakeLock: WakeLockSentinel | null = null;
    const shouldKeepAwake = (isAutoPlaying || podcastMode) && studyMode === 'flashcards';

    if (shouldKeepAwake && typeof navigator !== 'undefined' && 'wakeLock' in navigator) {
      navigator.wakeLock
        .request('screen')
        .then((sentinel) => {
          wakeLock = sentinel;
        })
        .catch(() => {
          // Ignore if battery saver blocks wakeLock
        });
    }

    return () => {
      if (wakeLock) {
        wakeLock.release().catch(() => {});
      }
    };
  }, [isAutoPlaying, podcastMode, studyMode]);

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

  const reloadAllFromStorage = () => {
    try {
      setStarredIds(JSON.parse(localStorage.getItem('vocaflip_starred') || '{}'));
      setProgressMap(JSON.parse(localStorage.getItem('vocaflip_progress') || '{}'));
      setSrsStore(loadSrsStore());
    } catch {
      // ignore
    }
    setSyncModalOpen(false);
  };

  // All cards of active course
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

  const courseDecks = useMemo(
    () => ALL_STUDY_DECKS.filter((d) => d.courseId === activeCourseId),
    [activeCourseId]
  );

  const deckBaseCards = useMemo(() => getCardsForDeck(activeDeckId), [activeDeckId]);

  const availableCategories = useMemo(() => {
    const set = new Set<string>();
    deckBaseCards.forEach((c) => set.add(c.category));
    return Array.from(set);
  }, [deckBaseCards]);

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
    setPodcastMode(false);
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
    setPodcastMode(false);
    setTargetedCards(null);
    setTargetedLabel('');
    setActiveDeckId(deckId);
    setCategoryFilter('ALL');
    setOnlyStillLearning(false);
    setCurrentIndex(0);
    setIsFlipped(false);
    setIsCompletedView(false);
    setIsAutoPlaying(false);
    setMobileDeckSheetOpen(false);
  };

  const safeIndex = studyCards.length > 0 ? Math.min(currentIndex, studyCards.length - 1) : 0;
  const currentCard = studyCards[safeIndex] || null;

  // Normal Flip Card Auto-Pronunciation (disabled while Podcast Mode is running its own sequence)
  useEffect(() => {
    if (
      studyMode !== 'flashcards' ||
      podcastMode ||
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
    podcastMode,
    flipAudioMode,
    safeIndex,
    isFlipped,
    swapSides,
    currentCard,
    isCompletedView,
    strokeModalCard,
  ]);

  // HANDS-FREE PODCAST MODE LOOP (Chinese -> 1.3s Think -> Flip & Vietnamese -> Chinese -> Next!)
  useEffect(() => {
    if (!podcastMode || !currentCard || isCompletedView || studyMode !== 'flashcards') {
      setPodcastStepLabel('');
      return;
    }

    let cancelled = false;
    const wait = (ms: number) =>
      new Promise<void>((res) => {
        setTimeout(res, ms);
      });

    const runPodcastCard = async () => {
      setIsFlipped(false);
      setPodcastStepLabel('🔊 Đọc từ tiếng Trung (Lần 1)...');
      await wait(250);
      if (cancelled) return;
      await speakTextAsync(currentCard.hanzi, 'zh-CN', { rate: 0.86, tag: 'normal' });

      if (cancelled) return;
      setPodcastStepLabel('💭 Tự nhẩm nghĩa (1.3s)...');
      await wait(1300);

      if (cancelled) return;
      setIsFlipped(true);
      setPodcastStepLabel('🇻🇳 Đọc nghĩa tiếng Việt...');
      await wait(300);
      if (cancelled) return;
      await speakTextAsync(currentCard.meaning, 'vi-VN', { rate: 1.05, tag: 'meaning' });

      if (cancelled) return;
      await wait(500);
      if (cancelled) return;
      setPodcastStepLabel('🔁 Nghe chốt lại tiếng Trung...');
      await speakTextAsync(currentCard.hanzi, 'zh-CN', { rate: 0.88, tag: 'normal' });

      if (cancelled) return;
      await wait(900);
      if (cancelled) return;

      if (safeIndex < studyCards.length - 1) {
        setIsFlipped(false);
        setCurrentIndex((prev) => prev + 1);
      } else {
        setPodcastMode(false);
        setIsCompletedView(true);
      }
    };

    void runPodcastCard();

    return () => {
      cancelled = true;
      stopSpeaking();
    };
  }, [podcastMode, safeIndex, currentCard, isCompletedView, studyMode, studyCards.length]);

  // Simple Auto-play slideshow timer
  useEffect(() => {
    if (
      !isAutoPlaying ||
      podcastMode ||
      !currentCard ||
      isCompletedView ||
      studyMode !== 'flashcards'
    )
      return;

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
    podcastMode,
    isFlipped,
    safeIndex,
    studyCards.length,
    currentCard,
    isCompletedView,
    studyMode,
  ]);

  const toggleStar = useCallback((id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    triggerHaptic(10);
    setStarredIds((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }, []);

  const handleFlip = useCallback(() => {
    if (!currentCard || isCompletedView) return;
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    triggerHaptic(8);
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
      triggerHaptic(status === 'known' ? 15 : 25);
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
      triggerHaptic(15);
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

  // Touch Swipe Handlers for Flashcard Stage (Swipe Right = Đã thuộc, Swipe Left = Đang học)
  const onCardTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
    didSwipeRef.current = false;
  };

  const onCardTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - touchStartRef.current.x;
    const dy = e.touches[0].clientY - touchStartRef.current.y;

    // Only engage horizontal card drag if horizontal movement clearly dominates vertical scrolling
    if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      setIsSwipingCard(true);
      setSwipeOffsetX(Math.max(-150, Math.min(150, dx)));
    }
  };

  const onCardTouchEnd = () => {
    if (isSwipingCard) {
      didSwipeRef.current = true;
      if (swipeOffsetX >= 72) {
        markCard('known');
      } else if (swipeOffsetX <= -72) {
        markCard('learning');
      }
    }
    touchStartRef.current = null;
    setIsSwipingCard(false);
    setSwipeOffsetX(0);
  };

  // Keyboard shortcuts
  useEffect(() => {
    if (studyMode !== 'flashcards' || strokeModalCard !== null || syncModalOpen) return;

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
    syncModalOpen,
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
      <div className="flex flex-col items-center justify-center text-center px-4 sm:px-12 select-none">
        <div className="font-hanzi text-4xl sm:text-6xl font-bold tracking-wide leading-tight mb-2.5 sm:mb-4">
          {card.hanzi}
        </div>
        {showPinyin ? (
          <div
            className={`text-lg sm:text-2xl font-medium tracking-normal ${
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
            Đã ẩn Pinyin • Chạm để hiện
          </button>
        )}
      </div>
    );
  };

  const renderMeaningSide = (card: typeof currentCard) => {
    if (!card) return null;
    return (
      <div className="flex flex-col items-center justify-center text-center px-5 sm:px-14 select-none">
        <div className="text-xl sm:text-3xl font-semibold leading-relaxed max-w-2xl">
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

  const modeList = [
    {
      id: 'flashcards' as const,
      label: 'Thẻ ghi nhớ',
      mobileLabel: 'Thẻ lật',
      sub: 'Lật & Nét viết',
      icon: CreditCard,
      badge: 0,
    },
    {
      id: 'quiz' as const,
      label: 'Trắc nghiệm',
      mobileLabel: 'Trắc nghiệm',
      sub: 'Bẫy nhiễu cao',
      icon: BrainCircuit,
      badge: 0,
    },
    {
      id: 'match' as const,
      label: 'Ghép thẻ',
      mobileLabel: 'Ghép thẻ',
      sub: 'Đua tốc độ',
      icon: Zap,
      badge: 0,
    },
    {
      id: 'write' as const,
      label: 'Gõ & Nghe viết',
      mobileLabel: 'Nghe viết',
      sub: 'Chữ Hán / Pinyin',
      icon: PenLine,
      badge: 0,
    },
    {
      id: 'test' as const,
      label: 'Kiểm tra',
      mobileLabel: 'Kiểm tra',
      sub: 'Đề tổng hợp',
      icon: ClipboardCheck,
      badge: 0,
    },
    {
      id: 'smart-review' as const,
      label: 'Sổ tay & SRS',
      mobileLabel: 'SRS',
      sub: 'Từ hay sai & Ôn',
      icon: Flame,
      badge: smartBadgeCount,
    },
  ];

  return (
    <div
      className={`min-h-screen pb-24 md:pb-8 transition-colors duration-200 ${
        darkMode ? 'bg-[#0a092d] text-slate-100' : 'bg-[#f6f7fb] text-slate-800'
      }`}
    >
      {/* ================= TOP NAVBAR (Compact on Mobile, Full on Desktop) ================= */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-md pt-safe-top ${
          darkMode
            ? 'bg-[#0a092d]/92 border-[#2e3856]'
            : 'bg-white/92 border-slate-200 shadow-xs'
        }`}
      >
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#4255ff] flex items-center justify-center text-white font-extrabold text-lg sm:text-xl shadow-md shadow-indigo-500/30 shrink-0">
              文
            </div>

            {/* On Mobile: Tapping the header title opens the Course & Deck Bottom Sheet immediately! */}
            <button
              onClick={() => setMobileDeckSheetOpen(true)}
              className="md:hidden text-left min-w-0 flex items-center gap-1.5 py-1 px-2.5 rounded-xl border border-[#4255ff]/40 bg-[#4255ff]/15 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[#8f9bff] leading-none mb-0.5">
                  {COURSES.find((c) => c.id === activeCourseId)?.shortTitle}
                </div>
                <div className="text-xs font-extrabold truncate max-w-[155px]">
                  {activeDeckInfo.badge} ({deckBaseCards.length} từ)
                </div>
              </div>
              <ChevronDown className="w-4 h-4 text-[#8f9bff] shrink-0" />
            </button>

            {/* Desktop Brand Title */}
            <div className="hidden md:block">
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-lg tracking-tight">VocaFlip</span>
                <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#4255ff]/20 text-[#7b89ff]">
                  Mobile PWA
                </span>
              </div>
              <p className={`text-xs ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Học từ vựng Tiếng Trung & HSK 6 thông minh
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Desktop Course Switcher Pills */}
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

            {/* Sync PC <-> Mobile Button */}
            <button
              onClick={() => setSyncModalOpen(true)}
              className={`flex items-center gap-1.5 text-xs font-bold px-2.5 sm:px-3 py-2 rounded-xl border transition cursor-pointer ${
                darkMode
                  ? 'border-[#2e3856] bg-[#1a1d3f] hover:bg-[#252954] text-emerald-300'
                  : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-emerald-700'
              }`}
              title="Đồng bộ tiến độ Máy tính ↔ Điện thoại"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Đồng bộ</span>
            </button>

            <button
              onClick={() => setShowShortcuts((prev) => !prev)}
              className={`hidden lg:flex items-center gap-1.5 text-xs font-semibold px-3 py-2 rounded-xl border transition cursor-pointer ${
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
              className={`p-2 sm:p-2.5 rounded-xl border transition cursor-pointer ${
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

      {/* ================= MOBILE COURSE & DECK BOTTOM SHEET DRAWER ================= */}
      {mobileDeckSheetOpen && (
        <div
          onClick={() => setMobileDeckSheetOpen(false)}
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end md:hidden"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-h-[82vh] overflow-y-auto rounded-t-3xl border-t p-5 pb-8 shadow-2xl ${
              darkMode
                ? 'bg-[#141736] border-[#323d66] text-slate-100'
                : 'bg-white border-slate-200 text-slate-800'
            }`}
          >
            <div className="w-12 h-1.5 rounded-full bg-slate-500/40 mx-auto mb-4" />
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-extrabold text-base">Chọn Khóa học & Học phần</h3>
              <button
                onClick={() => setMobileDeckSheetOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 4 Courses Grid */}
            <div className="grid grid-cols-2 gap-2 mb-4">
              {COURSES.map((course) => {
                const active = activeCourseId === course.id;
                return (
                  <button
                    key={course.id}
                    onClick={() => selectCourse(course.id)}
                    className={`p-2.5 rounded-xl border text-left transition cursor-pointer ${
                      active
                        ? 'border-[#4255ff] bg-[#4255ff] text-white'
                        : darkMode
                        ? 'border-[#2e3856] bg-[#1c2147] text-slate-200'
                        : 'border-slate-200 bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="text-xs font-extrabold">{course.shortTitle}</div>
                    <div className="text-[10px] opacity-80">{course.totalCards} từ vựng</div>
                  </button>
                );
              })}
            </div>

            {/* Decks in selected course */}
            <div className="text-[11px] font-bold uppercase tracking-wider opacity-65 mb-2">
              Danh sách bài học:
            </div>
            <div className="space-y-2">
              {courseDecks.map((deck) => {
                const cards = getCardsForDeck(deck.id);
                const known = cards.filter((c) => progressMap[c.id] === 'known').length;
                const isActive = activeDeckId === deck.id;
                return (
                  <button
                    key={deck.id}
                    onClick={() => selectDeck(deck.id)}
                    className={`w-full p-3.5 rounded-2xl border-2 text-left flex items-center justify-between gap-3 cursor-pointer ${
                      isActive
                        ? darkMode
                          ? 'border-[#4255ff] bg-[#1e2456]'
                          : 'border-[#4255ff] bg-indigo-50'
                        : darkMode
                        ? 'border-[#2a3354] bg-[#191d3d]'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-sm truncate">{deck.title}</div>
                      <div className="text-xs opacity-70 truncate">{deck.subtitle}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-xs font-extrabold text-emerald-400">
                        {known}/{cards.length}
                      </div>
                      <div className="text-[10px] opacity-65">Đã thuộc</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ================= MAIN CONTAINER ================= */}
      <main className="max-w-5xl mx-auto px-3.5 sm:px-6 py-3 sm:py-7">
        {/* 1. DESKTOP DECK SELECTOR (Hidden on Mobile so Flashcard sits immediately in view!) */}
        <section className="hidden md:block mb-6">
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
            className={`grid grid-cols-2 ${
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

        {/* Active Targeted Practice Banner */}
        {targetedCards && (
          <div
            className={`mb-4 px-3.5 py-2.5 rounded-2xl border-2 flex flex-wrap items-center justify-between gap-2 ${
              darkMode
                ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                : 'bg-rose-50 border-rose-300 text-rose-900'
            }`}
          >
            <div className="text-xs font-bold flex items-center gap-2">
              <Flame className="w-4 h-4 text-rose-400 shrink-0" />
              <span>
                Đang luyện riêng: <strong>{targetedLabel}</strong> ({targetedCards.length} từ)
              </span>
            </div>
            <button
              onClick={() => {
                setTargetedCards(null);
                setTargetedLabel('');
                setCurrentIndex(0);
              }}
              className="px-2.5 py-1 rounded-lg bg-rose-500 text-white text-xs font-bold hover:bg-rose-600 transition cursor-pointer"
            >
              Thoát lọc
            </button>
          </div>
        )}

        {/* 2. DECK HEADER & COMPACT HORIZONTAL FILTER CHIPS */}
        <section className="mb-3 sm:mb-4 flex flex-col md:flex-row md:items-end justify-between gap-2.5">
          <div className="hidden md:block">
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

          {/* Horizontal scrollable quick chips on mobile so they take only 1 slim row! */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            <div className="relative flex items-center shrink-0">
              <Filter className="w-3 h-3 absolute left-2.5 pointer-events-none text-slate-400" />
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setTargetedCards(null);
                  setCategoryFilter(e.target.value);
                  setCurrentIndex(0);
                  setIsFlipped(false);
                  setIsCompletedView(false);
                }}
                className={`pl-7 pr-2.5 py-1.5 text-xs font-semibold rounded-xl border outline-none cursor-pointer max-w-[150px] sm:max-w-none ${
                  darkMode
                    ? 'bg-[#161838] border-[#2e3856] text-slate-200'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <option value="ALL">Tất cả ({deckBaseCards.length})</option>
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
              className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                onlyStarred
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                  : darkMode
                  ? 'bg-[#161838] border-[#2e3856] text-slate-300'
                  : 'bg-white border-slate-200 text-slate-700'
              }`}
            >
              <Star
                className={`w-3.5 h-3.5 ${
                  onlyStarred ? 'fill-amber-400 text-amber-400' : ''
                }`}
              />
              <span>Sao ({starredCountInDeck})</span>
            </button>

            {studyMode === 'flashcards' && (
              <>
                {/* Hands-Free Podcast Button right on top bar for 1-tap commute learning! */}
                <button
                  onClick={() => {
                    stopSpeaking();
                    setIsAutoPlaying(false);
                    setPodcastMode((prev) => !prev);
                  }}
                  className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    podcastMode
                      ? 'bg-emerald-500 border-emerald-400 text-white shadow-md shadow-emerald-500/25'
                      : darkMode
                      ? 'bg-[#161838] border-[#2e3856] text-emerald-300'
                      : 'bg-white border-slate-200 text-emerald-700'
                  }`}
                  title="Cắm tai nghe học thụ động rảnh tay (Trung → Nghỉ nhẩm → Việt → Trung)"
                >
                  <Headphones className="w-3.5 h-3.5" />
                  <span>{podcastMode ? 'Đang phát Podcast' : 'Nghe rảnh tay'}</span>
                </button>

                <button
                  onClick={() => setShowPinyin((prev) => !prev)}
                  className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    !showPinyin
                      ? 'bg-purple-500/20 border-purple-400 text-purple-300'
                      : darkMode
                      ? 'bg-[#161838] border-[#2e3856] text-slate-300'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  {showPinyin ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{showPinyin ? 'Pinyin' : 'Ẩn Pinyin'}</span>
                </button>

                <button
                  onClick={() => {
                    setSwapSides((prev) => !prev);
                    setIsFlipped(false);
                  }}
                  className={`shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                    swapSides
                      ? 'bg-[#4255ff]/20 border-[#4255ff] text-[#8f9bff]'
                      : darkMode
                      ? 'bg-[#161838] border-[#2e3856] text-slate-300'
                      : 'bg-white border-slate-200 text-slate-700'
                  }`}
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>{swapSides ? 'Việt→Trung' : 'Trung→Việt'}</span>
                </button>
              </>
            )}
          </div>
        </section>

        {/* 3. DESKTOP 6-MODE BAR (Hidden on Mobile because Mobile uses Sticky Bottom Tab Bar!) */}
        <section className="hidden md:grid mb-6 grid-cols-3 lg:grid-cols-6 gap-2.5">
          {modeList.map((mode) => {
            const Icon = mode.icon;
            const active = studyMode === mode.id;
            return (
              <button
                key={mode.id}
                onClick={() => {
                  stopSpeaking();
                  setPodcastMode(false);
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

        {/* Keyboard shortcuts banner (Desktop) */}
        {showShortcuts && (
          <div
            className={`hidden md:grid mb-5 p-4 rounded-2xl border text-xs grid-cols-6 gap-3 ${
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
              <kbd className="px-2 py-0.5 rounded bg-slate-500/20 font-mono font-bold">W</kbd> Nét
              viết chữ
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
              setTargetedLabel('Danh sách Ôn tập Mục tiêu');
              setCurrentIndex(0);
              setIsFlipped(false);
              setIsCompletedView(false);
              setStudyMode(targetMode);
              window.scrollTo({ top: 0, behavior: 'smooth' });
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
          /* ================= FLASHCARDS MODE (MOBILE SWIPE + PODCAST + STROKE ORDER) ================= */
          <>
            {/* Podcast Live Status Bar */}
            {podcastMode && podcastStepLabel && (
              <div className="mb-3 px-4 py-2.5 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold flex items-center justify-between gap-2">
                <span className="flex items-center gap-2">
                  <Headphones className="w-4 h-4 animate-bounce shrink-0" />
                  <span>{podcastStepLabel}</span>
                </span>
                <button
                  onClick={() => {
                    stopSpeaking();
                    setPodcastMode(false);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-emerald-500 text-white text-[11px] font-extrabold cursor-pointer"
                >
                  Dừng
                </button>
              </div>
            )}

            {trackProgress && studyCards.length > 0 && !isCompletedView && (
              <div className="flex items-center justify-between mb-2 px-1">
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center justify-center min-w-6 h-6 px-2 rounded-full text-xs font-bold bg-orange-500/20 text-orange-400 border border-orange-500/30">
                    {learningCountInDeck}
                  </span>
                  <span className="text-xs font-semibold text-orange-400">Đang học</span>
                </div>

                <div className={`text-xs sm:text-sm font-bold ${darkMode ? 'text-slate-300' : 'text-slate-600'}`}>
                  {safeIndex + 1} / {studyCards.length}
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-emerald-400">Đã thuộc</span>
                  <span className="inline-flex items-center justify-center min-w-6 h-6 px-2 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    {knownCountInDeck}
                  </span>
                </div>
              </div>
            )}

            <div className="w-full h-1.5 rounded-full bg-slate-500/20 overflow-hidden mb-3.5 sm:mb-5">
              <div
                className="h-full bg-[#4255ff] transition-all duration-300"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>

            {studyCards.length === 0 ? (
              <div
                className={`h-80 sm:h-96 rounded-3xl border flex flex-col items-center justify-center p-8 text-center ${
                  darkMode ? 'bg-[#2e3856]/40 border-[#2e3856]' : 'bg-white border-slate-200'
                }`}
              >
                <Sparkles className="w-12 h-12 text-indigo-400 mb-3" />
                <h3 className="text-lg font-bold mb-1">Không có thẻ nào khớp với bộ lọc</h3>
                <button
                  onClick={() => {
                    setTargetedCards(null);
                    setOnlyStarred(false);
                    setOnlyStillLearning(false);
                    setCategoryFilter('ALL');
                  }}
                  className="mt-3 px-4 py-2 rounded-xl bg-[#4255ff] text-white text-sm font-bold cursor-pointer"
                >
                  Xem toàn bộ học phần
                </button>
              </div>
            ) : isCompletedView ? (
              <div
                className={`min-h-[380px] rounded-3xl border p-6 sm:p-10 flex flex-col items-center justify-center text-center shadow-xl ${
                  darkMode ? 'bg-[#2e3856] border-[#3d4a70]' : 'bg-white border-slate-200'
                }`}
              >
                <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-4">
                  <Trophy className="w-8 h-8 sm:w-9 sm:h-9" />
                </div>
                <h2 className="text-xl sm:text-3xl font-extrabold mb-2">
                  Tuyệt vời! Bạn đã hoàn thành lượt thẻ này!
                </h2>
                <p
                  className={`text-xs sm:text-base max-w-md mb-6 ${
                    darkMode ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  Học phần: <strong>{targetedCards ? targetedLabel : activeDeckInfo.title}</strong>
                </p>

                <div className="grid grid-cols-2 gap-3 w-full max-w-md mb-6">
                  <div
                    className={`p-3.5 rounded-2xl border ${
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
                    className={`p-3.5 rounded-2xl border ${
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

                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {deckBaseCards.length - knownCountInDeck > 0 && (
                    <button
                      onClick={() => {
                        setTargetedCards(null);
                        setOnlyStillLearning(true);
                        setCurrentIndex(0);
                        setIsFlipped(false);
                        setIsCompletedView(false);
                      }}
                      className="px-5 py-3 rounded-xl bg-[#4255ff] text-white font-bold text-sm cursor-pointer"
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
                    className={`px-5 py-3 rounded-xl font-bold text-sm border cursor-pointer ${
                      darkMode
                        ? 'border-slate-500 text-slate-100'
                        : 'border-slate-300 text-slate-700'
                    }`}
                  >
                    Học lại từ đầu
                  </button>

                  <button
                    onClick={resetDeckProgress}
                    className="px-4 py-3 rounded-xl font-semibold text-xs text-rose-400 cursor-pointer"
                  >
                    Đặt lại tiến độ
                  </button>
                </div>
              </div>
            ) : (
              <div>
                {/* SWIPEABLE + FLIPPABLE 3D CARD STAGE */}
                <div
                  onTouchStart={onCardTouchStart}
                  onTouchMove={onCardTouchMove}
                  onTouchEnd={onCardTouchEnd}
                  onClick={handleFlip}
                  style={{
                    transform: isSwipingCard
                      ? `translateX(${swipeOffsetX}px) rotate(${swipeOffsetX * 0.04}deg)`
                      : undefined,
                    transition: isSwipingCard ? 'none' : 'transform 0.28s ease-out',
                  }}
                  className="relative perspective-1200 w-full h-[320px] sm:h-[430px] cursor-pointer group select-none"
                >
                  {/* Floating Swipe Decision Badges (Tinder / Quizlet iOS style) */}
                  {isSwipingCard && swipeOffsetX > 28 && (
                    <div className="absolute top-5 left-5 z-20 px-3.5 py-1.5 rounded-xl bg-emerald-500 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg pointer-events-none">
                      ✓ Đã thuộc
                    </div>
                  )}
                  {isSwipingCard && swipeOffsetX < -28 && (
                    <div className="absolute top-5 right-5 z-20 px-3.5 py-1.5 rounded-xl bg-orange-500 text-white font-extrabold text-xs uppercase tracking-wider shadow-lg pointer-events-none">
                      ✗ Đang học
                    </div>
                  )}

                  <div
                    className={`relative w-full h-full transform-style-3d ${
                      isFlipped ? 'rotate-x-180' : ''
                    }`}
                  >
                    {/* ================= FRONT FACE ================= */}
                    <div
                      className={`absolute inset-0 backface-hidden rounded-3xl border-2 flex flex-col justify-between p-4 sm:p-7 shadow-xl transition-colors ${
                        isSwipingCard && swipeOffsetX > 45
                          ? 'border-emerald-400 bg-[#233b3e]'
                          : isSwipingCard && swipeOffsetX < -45
                          ? 'border-orange-400 bg-[#3d2d35]'
                          : darkMode
                          ? 'bg-[#2e3856] border-[#3d4a70] group-hover:border-[#58699c] shadow-black/30'
                          : 'bg-white border-slate-200 group-hover:border-indigo-300 shadow-slate-200/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`text-[11px] font-bold px-2 py-1 rounded-lg truncate ${
                              darkMode
                                ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-400/20'
                                : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                            }`}
                          >
                            {currentCard?.tag}
                          </span>
                        </div>

                        {currentCard && (
                          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setStrokeModalCard(currentCard);
                              }}
                              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                darkMode
                                  ? 'border-indigo-400/40 bg-indigo-500/15 text-indigo-200'
                                  : 'border-indigo-200 bg-indigo-50 text-indigo-700'
                              }`}
                              title="Xem nét viết & Tập tô chữ Hán"
                            >
                              <Brush className="w-3.5 h-3.5" />
                              <span className="hidden xs:inline sm:inline">Nét</span>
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
                              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                isSpeaking && speakingTag === 'normal'
                                  ? 'border-[#4255ff] bg-[#4255ff] text-white animate-pulse'
                                  : darkMode
                                  ? 'border-[#41507b] bg-[#1d2442] text-slate-100'
                                  : 'border-slate-200 bg-slate-50 text-indigo-700'
                              }`}
                              title="Đọc chuẩn"
                            >
                              <Volume2 className="w-4 h-4" />
                              <span className="hidden md:inline">Chuẩn</span>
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
                                className={`flex items-center gap-1 px-2 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                                  isSpeaking && speakingTag === 'slow'
                                    ? 'border-amber-400 bg-amber-500/30 text-amber-200 animate-pulse'
                                    : darkMode
                                    ? 'border-[#41507b] bg-[#1d2442] text-amber-300'
                                    : 'border-slate-200 bg-slate-50 text-amber-700'
                                }`}
                                title="Đọc chậm 0.6x"
                              >
                                <Turtle className="w-4 h-4" />
                              </button>
                            )}

                            <button
                              onClick={(e) => toggleStar(currentCard.id, e)}
                              className={`p-1.5 sm:p-2 rounded-full transition cursor-pointer ${
                                starredIds[currentCard.id]
                                  ? 'text-amber-400'
                                  : 'text-slate-400'
                              }`}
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

                      <div className="my-auto py-2">
                        {swapSides ? renderMeaningSide(currentCard) : renderTermSide(currentCard)}
                      </div>

                      <div className="flex items-center justify-between text-[11px] opacity-60">
                        <span>#{currentCard?.order}</span>
                        <span className="md:hidden">Chạm để lật • Vuốt trái/phải</span>
                        <span className="hidden md:inline">
                          Nhấp vào thẻ hoặc nhấn Space để lật
                        </span>
                        <span>
                          SRS {currentCard ? srsStore[currentCard.id]?.box ?? 0 : 0}/5
                        </span>
                      </div>
                    </div>

                    {/* ================= BACK FACE ================= */}
                    <div
                      className={`absolute inset-0 backface-hidden rotate-x-180 rounded-3xl border-2 flex flex-col justify-between p-4 sm:p-7 shadow-xl ${
                        darkMode
                          ? 'bg-[#262f4a] border-[#4f6091] shadow-black/30'
                          : 'bg-white border-indigo-200 shadow-slate-200/80'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`text-[11px] font-bold px-2.5 py-1 rounded-lg shrink-0 ${
                              darkMode
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            Nghĩa Việt
                          </span>
                          {currentCard && !swapSides && (
                            <span className="text-xs opacity-80 truncate font-hanzi">
                              {currentCard.hanzi}
                            </span>
                          )}
                        </div>

                        {currentCard && (
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setStrokeModalCard(currentCard);
                              }}
                              className={`p-2 rounded-xl border text-xs font-bold cursor-pointer ${
                                darkMode
                                  ? 'border-indigo-400/40 bg-indigo-500/15 text-indigo-200'
                                  : 'border-indigo-200 bg-indigo-50 text-indigo-700'
                              }`}
                            >
                              <Brush className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                speakText(currentCard.hanzi, 'zh-CN', {
                                  rate: 0.88,
                                  tag: 'normal',
                                });
                              }}
                              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                                darkMode
                                  ? 'border-[#41507b] bg-[#1b223d] text-indigo-200'
                                  : 'border-slate-200 bg-slate-50 text-indigo-700'
                              }`}
                            >
                              <Volume2 className="w-4 h-4" />
                              <span>Trung</span>
                            </button>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                speakText(currentCard.meaning, 'vi-VN', {
                                  rate: 1.05,
                                  tag: 'meaning',
                                });
                              }}
                              className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                                darkMode
                                  ? 'border-[#41507b] bg-[#1b223d] text-emerald-300'
                                  : 'border-slate-200 bg-slate-50 text-emerald-700'
                              }`}
                            >
                              <Volume2 className="w-4 h-4" />
                              <span>Việt</span>
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="my-auto py-2">
                        {swapSides ? renderTermSide(currentCard) : renderMeaningSide(currentCard)}
                      </div>

                      <div className="flex items-center justify-between text-[11px] opacity-60">
                        <span>#{currentCard?.order}</span>
                        <span>Chạm lật lại • Vuốt phải = Đã thuộc</span>
                        <span>{currentCard?.tag}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 5. THUMB-FRIENDLY GRADING & AUDIO CONTROLS */}
                <div className="mt-4 sm:mt-5 flex flex-col lg:flex-row items-center justify-between gap-3.5">
                  {/* Primary Thumb Action Buttons */}
                  <div className="w-full lg:w-auto flex items-center justify-center gap-2 sm:gap-2.5 order-1 lg:order-2">
                    <button
                      onClick={handlePrev}
                      disabled={safeIndex === 0}
                      className={`p-3 rounded-2xl border transition cursor-pointer disabled:opacity-30 shrink-0 ${
                        darkMode
                          ? 'border-[#2e3856] bg-[#161838] hover:bg-[#222654]'
                          : 'border-slate-200 bg-white hover:bg-slate-100'
                      }`}
                      title="Quay lại thẻ trước"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>

                    {useFourGradeSrs ? (
                      <div className="flex-1 grid grid-cols-4 gap-1.5 sm:gap-2 max-w-md">
                        <button
                          onClick={() => gradeCardSrs('again')}
                          className="py-2.5 px-2 rounded-2xl border-2 border-rose-500/50 bg-rose-500/10 text-rose-400 font-bold text-xs cursor-pointer text-center active:scale-95 transition"
                        >
                          <div>Quên</div>
                          <div className="text-[10px] opacity-75">{nextIntervals.again}</div>
                        </button>
                        <button
                          onClick={() => gradeCardSrs('hard')}
                          className="py-2.5 px-2 rounded-2xl border-2 border-orange-500/50 bg-orange-500/10 text-orange-400 font-bold text-xs cursor-pointer text-center active:scale-95 transition"
                        >
                          <div>Khó</div>
                          <div className="text-[10px] opacity-75">{nextIntervals.hard}</div>
                        </button>
                        <button
                          onClick={() => gradeCardSrs('good')}
                          className="py-2.5 px-2 rounded-2xl border-2 border-indigo-400/50 bg-indigo-500/15 text-indigo-300 font-bold text-xs cursor-pointer text-center active:scale-95 transition"
                        >
                          <div>Nhớ</div>
                          <div className="text-[10px] opacity-75">{nextIntervals.good}</div>
                        </button>
                        <button
                          onClick={() => gradeCardSrs('easy')}
                          className="py-2.5 px-2 rounded-2xl border-2 border-emerald-500/50 bg-emerald-500/10 text-emerald-400 font-bold text-xs cursor-pointer text-center active:scale-95 transition"
                        >
                          <div>Dễ</div>
                          <div className="text-[10px] opacity-75">{nextIntervals.easy}</div>
                        </button>
                      </div>
                    ) : (
                      <div className="flex-1 grid grid-cols-2 gap-2.5 max-w-sm">
                        <button
                          onClick={() => markCard('learning')}
                          className="flex items-center justify-center gap-1.5 py-3.5 px-4 rounded-2xl border-2 border-orange-500/50 bg-orange-500/10 hover:bg-orange-500/20 text-orange-400 font-extrabold text-sm cursor-pointer active:scale-95 transition"
                        >
                          <X className="w-5 h-5" />
                          <span>Đang học</span>
                        </button>

                        <button
                          onClick={() => markCard('known')}
                          className="flex items-center justify-center gap-1.5 py-3.5 px-4 rounded-2xl border-2 border-emerald-500/50 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-extrabold text-sm cursor-pointer active:scale-95 transition"
                        >
                          <Check className="w-5 h-5" />
                          <span>Đã thuộc</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Secondary Audio & SRS Toggle Controls */}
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
                    >
                      {useFourGradeSrs ? '4 nút SRS' : '2 nút chuẩn'}
                    </button>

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
                      <option value="both-zh-vi">Lật thẻ: Đọc Trung + Việt</option>
                      <option value="both-zh-repeat">Lật thẻ: Đọc Trung 2 mặt</option>
                      <option value="front-only">Chỉ đọc mặt Tiếng Trung</option>
                      <option value="off">Tự phát âm: Tắt</option>
                    </select>

                    <button
                      onClick={() => {
                        setPodcastMode(false);
                        setIsAutoPlaying((prev) => !prev);
                      }}
                      className={`p-2 rounded-xl border transition cursor-pointer ${
                        isAutoPlaying
                          ? 'border-[#4255ff] bg-[#4255ff] text-white'
                          : darkMode
                          ? 'border-[#2e3856] bg-[#161838] text-slate-300'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                      title="Tự động chạy thẻ"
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
                      className={`p-2 rounded-xl border transition cursor-pointer ${
                        isShuffled
                          ? 'border-[#4255ff] bg-[#4255ff] text-white'
                          : darkMode
                          ? 'border-[#2e3856] bg-[#161838] text-slate-300'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                      title="Trộn thẻ"
                    >
                      <Shuffle className="w-4 h-4" />
                    </button>

                    <button
                      onClick={() => {
                        setCurrentIndex(0);
                        setIsFlipped(false);
                        setIsAutoPlaying(false);
                        setPodcastMode(false);
                      }}
                      className={`p-2 rounded-xl border transition cursor-pointer ${
                        darkMode
                          ? 'border-[#2e3856] bg-[#161838] text-slate-300'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                      title="Quay về đầu bài"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* ================= 6. TERMS LIST ================= */}
        <section className="mt-12 pt-7 border-t border-slate-500/20">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base sm:text-xl font-extrabold">
                Danh sách từ trong bài ({deckBaseCards.length})
              </h2>
              <p className={`text-xs mt-0.5 ${darkMode ? 'text-slate-400' : 'text-slate-500'}`}>
                Chạm vào từ để học ngay hoặc bấm cọ vẽ ✍️ để tập viết chữ Hán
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

          <div className="space-y-2.5">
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
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }
                  }}
                  className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition cursor-pointer ${
                    darkMode
                      ? 'bg-[#2e3856]/65 hover:bg-[#2e3856] border-[#3a466b]'
                      : 'bg-white hover:border-indigo-300 border-slate-200 shadow-2xs'
                  }`}
                >
                  <div className="sm:w-5/12 sm:border-r border-slate-500/20 sm:pr-4">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1">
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
                          SRS {srsRec?.box ?? 1}
                        </span>
                      )}
                      {(srsRec?.wrongCount || 0) > 0 && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-500/15 text-rose-400">
                          Sai {srsRec.wrongCount}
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
                      className="p-2 rounded-lg hover:bg-white/10 text-indigo-300 cursor-pointer"
                      title="Nét viết"
                    >
                      <Brush className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        speakText(item.hanzi, 'zh-CN', { rate: 0.88, tag: 'normal' });
                      }}
                      className="p-2 rounded-lg hover:bg-white/10 cursor-pointer"
                      title="Nghe chuẩn"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        speakText(item.hanzi, 'zh-CN', { rate: 0.56, tag: 'slow' });
                      }}
                      className="p-2 rounded-lg hover:bg-white/10 text-amber-300 cursor-pointer"
                      title="Nghe chậm 0.6x"
                    >
                      <Turtle className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => toggleStar(item.id, e)}
                      className={`p-2 rounded-lg cursor-pointer ${
                        starredIds[item.id] ? 'text-amber-400' : 'text-slate-400'
                      }`}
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

      {/* ================= MOBILE STICKY BOTTOM NAVIGATION BAR (iOS/Android Native Feel) ================= */}
      <nav
        className={`md:hidden fixed bottom-0 inset-x-0 z-40 border-t backdrop-blur-xl pb-safe-bottom ${
          darkMode
            ? 'bg-[#0d1033]/95 border-[#293356]'
            : 'bg-white/95 border-slate-200 shadow-lg'
        }`}
      >
        <div className="grid grid-cols-6 px-1 pt-1.5">
          {modeList.map((mode) => {
            const Icon = mode.icon;
            const active = studyMode === mode.id;
            return (
              <button
                key={mode.id}
                onClick={() => {
                  triggerHaptic(8);
                  stopSpeaking();
                  setPodcastMode(false);
                  setIsAutoPlaying(false);
                  setStudyMode(mode.id);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`relative py-1.5 flex flex-col items-center justify-center gap-0.5 rounded-xl transition cursor-pointer ${
                  active
                    ? 'text-[#6a7aff]'
                    : darkMode
                    ? 'text-slate-400'
                    : 'text-slate-500'
                }`}
              >
                <div
                  className={`px-2.5 py-1 rounded-full transition ${
                    active ? 'bg-[#4255ff]/20' : ''
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-bold tracking-tight truncate max-w-[54px]">
                  {mode.mobileLabel}
                </span>

                {mode.badge > 0 && (
                  <span className="absolute top-0.5 right-2 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[9px] font-extrabold flex items-center justify-center">
                    {mode.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Stroke Order & Practice Modal */}
      <StrokeOrderModal
        card={strokeModalCard}
        darkMode={darkMode}
        onClose={() => setStrokeModalCard(null)}
      />

      {/* Cross-Device Quick Sync Modal */}
      <SyncBackupModal
        isOpen={syncModalOpen}
        darkMode={darkMode}
        onClose={() => setSyncModalOpen(false)}
        onRestoreSuccess={reloadAllFromStorage}
      />
    </div>
  );
}
