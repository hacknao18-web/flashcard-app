// Spaced Repetition System (SRS) + Mistake Bank ("Sổ tay Từ hay nhầm") Engine
// Tracks memory strength (Box 0 -> 5), next due review timestamp, mistake count,
// and exact confused rival card IDs when the learner falls for a quiz distractor!

export type SrsRating = 'again' | 'hard' | 'good' | 'easy';

export interface CardSrsRecord {
  cardId: string;
  box: number; // 0 = New/Forgotten, 1 = 1d, 2 = 3d, 3 = 7d, 4 = 14d, 5 = 30d
  intervalDays: number;
  dueAt: number; // epoch ms
  lastReviewedAt: number;
  correctCount: number;
  wrongCount: number;
  streak: number;
  // Map of rival cardId -> count of times the user confused this card with that rival
  confusedWith: Record<string, number>;
}

export type SrsStoreMap = Record<string, CardSrsRecord>;

const STORAGE_KEY = 'vocaflip_srs_v1';

// Box intervals in days (Box 0 = review within 10 minutes / today)
const BOX_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];

export function loadSrsStore(): SrsStoreMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveSrsStore(store: SrsStoreMap): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

export function createEmptyRecord(cardId: string): CardSrsRecord {
  return {
    cardId,
    box: 0,
    intervalDays: 0,
    dueAt: 0,
    lastReviewedAt: 0,
    correctCount: 0,
    wrongCount: 0,
    streak: 0,
    confusedWith: {},
  };
}

/**
 * Updates a card's SRS record based on a 4-grade rating ('again' | 'hard' | 'good' | 'easy')
 * or binary outcome ('known' -> 'good', 'learning' -> 'again'), plus optional rival trap ID.
 */
export function reviewCardInSrs(
  store: SrsStoreMap,
  cardId: string,
  rating: SrsRating,
  confusedWithCardId?: string
): SrsStoreMap {
  const now = Date.now();
  const prev = store[cardId] ?? createEmptyRecord(cardId);
  let nextBox = prev.box;
  let nextStreak = prev.streak;
  let nextCorrect = prev.correctCount;
  let nextWrong = prev.wrongCount;
  const nextConfused = { ...prev.confusedWith };

  if (rating === 'again') {
    nextBox = 0;
    nextStreak = 0;
    nextWrong += 1;
    if (confusedWithCardId && confusedWithCardId !== cardId) {
      nextConfused[confusedWithCardId] = (nextConfused[confusedWithCardId] || 0) + 1;
    }
  } else if (rating === 'hard') {
    nextBox = Math.max(1, prev.box);
    nextStreak += 1;
    nextCorrect += 1;
  } else if (rating === 'good') {
    nextBox = Math.min(5, prev.box + 1);
    nextStreak += 1;
    nextCorrect += 1;
  } else if (rating === 'easy') {
    nextBox = Math.min(5, prev.box + 2);
    nextStreak += 1;
    nextCorrect += 1;
  }

  const intervalDays = BOX_INTERVAL_DAYS[nextBox] ?? 1;
  // If 'again', due in 10 minutes (effectively due today/now in review queue); otherwise N days
  const dueOffsetMs =
    rating === 'again'
      ? 10 * 60 * 1000
      : rating === 'hard'
      ? 12 * 60 * 60 * 1000
      : intervalDays * 24 * 60 * 60 * 1000;

  const updated: CardSrsRecord = {
    cardId,
    box: nextBox,
    intervalDays,
    dueAt: now + dueOffsetMs,
    lastReviewedAt: now,
    correctCount: nextCorrect,
    wrongCount: nextWrong,
    streak: nextStreak,
    confusedWith: nextConfused,
  };

  return {
    ...store,
    [cardId]: updated,
  };
}

export function clearMistakeRecord(store: SrsStoreMap, cardId: string): SrsStoreMap {
  const prev = store[cardId];
  if (!prev) return store;
  return {
    ...store,
    [cardId]: {
      ...prev,
      wrongCount: 0,
      confusedWith: {},
    },
  };
}

/**
 * Checks if a reviewed card is currently due for Spaced Repetition review
 * (includes forgotten cards in Box 0 that have been seen at least once, or any card past dueAt).
 */
export function isCardDueNow(record: CardSrsRecord | undefined, now = Date.now()): boolean {
  if (!record || record.lastReviewedAt === 0) return false;
  if (record.box === 0) return true;
  return record.dueAt <= now;
}

export function formatNextIntervalLabel(record: CardSrsRecord | undefined): {
  again: string;
  hard: string;
  good: string;
  easy: string;
} {
  const curBox = record?.box ?? 0;
  const goodBox = Math.min(5, curBox + 1);
  const easyBox = Math.min(5, curBox + 2);

  return {
    again: '10 phút',
    hard: '12 giờ',
    good: `${BOX_INTERVAL_DAYS[goodBox]} ngày`,
    easy: `${BOX_INTERVAL_DAYS[easyBox]} ngày`,
  };
}

export function formatDueStatus(record: CardSrsRecord | undefined): string {
  if (!record || record.lastReviewedAt === 0) return 'Chưa học';
  if (record.box === 0) return 'Cần ôn ngay';
  const diffMs = record.dueAt - Date.now();
  if (diffMs <= 0) return 'Đến hạn hôm nay';
  const hours = Math.ceil(diffMs / (1000 * 60 * 60));
  if (hours < 24) return `Ôn sau ${hours} giờ`;
  const days = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  return `Ôn sau ${days} ngày`;
}
