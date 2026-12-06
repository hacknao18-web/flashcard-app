import {
  STUDY_DECKS as DN3_DECKS,
  VOCAB_CARDS as DN3_CARDS,
  type StudyDeck,
  type VocabCard,
} from './vocabDn3';
import { DN4_CARDS, DN4_DECKS, DN5_CARDS, DN5_DECKS } from './vocabDn4Dn5';
import { HSK6_U1_CARDS } from './vocabHsk6U1';

export type { VocabCard, StudyDeck };

export type CourseId = 'dn3' | 'dn4' | 'dn5' | 'hsk6-u1';

export interface CourseInfo {
  id: CourseId;
  title: string;
  shortTitle: string;
  description: string;
  totalCards: number;
}

export const HSK6_U1_DECKS: StudyDeck[] = [
  {
    id: 'hsk6-l01',
    courseId: 'hsk6-u1',
    title: 'Bài 1: 孩子给我们的启示',
    subtitle: 'Điều con trẻ dạy chúng ta (Chủ đề 1 • HSK 6 Tập 1)',
    unit: 'HSK 6 • Chủ đề 1',
    badge: 'Bài 1',
  },
  {
    id: 'hsk6-l02',
    courseId: 'hsk6-u1',
    title: 'Bài 2: 父母之爱',
    subtitle: 'Tình yêu của ba mẹ (Chủ đề 1 • HSK 6 Tập 1)',
    unit: 'HSK 6 • Chủ đề 1',
    badge: 'Bài 2',
  },
  {
    id: 'hsk6-l03',
    courseId: 'hsk6-u1',
    title: 'Bài 3: 一盒月饼',
    subtitle: 'Một hộp bánh Trung thu (Chủ đề 1 • HSK 6 Tập 1)',
    unit: 'HSK 6 • Chủ đề 1',
    badge: 'Bài 3',
  },
  {
    id: 'hsk6-l04',
    courseId: 'hsk6-u1',
    title: 'Bài 4: 完美的胜利',
    subtitle: 'Chiến thắng hoàn hảo (Chủ đề 1 • HSK 6 Tập 1)',
    unit: 'HSK 6 • Chủ đề 1',
    badge: 'Bài 4',
  },
  {
    id: 'hsk6-u1-all',
    courseId: 'hsk6-u1',
    title: 'Tổng hợp Chủ đề 1 (Bài 1 → Bài 4)',
    subtitle: 'Trọn bộ 176 từ mới Chủ đề 1: Những việc nhỏ nhặt trong cuộc sống',
    unit: 'HSK 6 • Chủ đề 1',
    badge: 'Trọn bộ CĐ1',
  },
];

export const COURSES: CourseInfo[] = [
  {
    id: 'dn3',
    title: 'Từ vựng Đơn nguyên 3 (Trung cấp)',
    shortTitle: 'Đơn nguyên 3',
    description: '3 bài đọc trung cấp Đơn nguyên 3 (Thành ngữ & HSK 4–6)',
    totalCards: DN3_CARDS.length,
  },
  {
    id: 'dn4',
    title: 'Từ vựng Đơn nguyên 4 (Trung cấp)',
    shortTitle: 'Đơn nguyên 4',
    description: '3 bài đọc trung cấp Đơn nguyên 4 (Thành ngữ & HSK 4–6)',
    totalCards: DN4_CARDS.length,
  },
  {
    id: 'dn5',
    title: 'Từ vựng Đơn nguyên 5 (Trung cấp)',
    shortTitle: 'Đơn nguyên 5',
    description: 'Bài đọc trung cấp Đơn nguyên 5 (Kinh tế – xã hội & HSK 4–6)',
    totalCards: DN5_CARDS.length,
  },
  {
    id: 'hsk6-u1',
    title: 'Giáo trình Chuẩn HSK 6 Tập 1 (Chủ đề 1)',
    shortTitle: 'HSK 6 • CĐ1',
    description: 'Bài 1 → Bài 4: Những việc nhỏ nhặt trong cuộc sống (生词)',
    totalCards: HSK6_U1_CARDS.length,
  },
];

export const ALL_STUDY_DECKS: StudyDeck[] = [
  ...DN3_DECKS,
  ...DN4_DECKS,
  ...DN5_DECKS,
  ...HSK6_U1_DECKS,
];

export const ALL_VOCAB_CARDS: VocabCard[] = [
  ...DN3_CARDS,
  ...DN4_CARDS,
  ...DN5_CARDS,
  ...HSK6_U1_CARDS,
];

export function getCardsForDeck(deckId: string): VocabCard[] {
  if (deckId === 'dn3-all') return DN3_CARDS;
  if (deckId === 'dn4-all') return DN4_CARDS;
  if (deckId === 'dn5-all') return DN5_CARDS;
  if (deckId === 'hsk6-u1-all') return HSK6_U1_CARDS;
  return ALL_VOCAB_CARDS.filter((c) => c.deckId === deckId);
}

export function getAllCardsForCourse(courseId: CourseId): VocabCard[] {
  if (courseId === 'dn3') return DN3_CARDS;
  if (courseId === 'dn4') return DN4_CARDS;
  if (courseId === 'dn5') return DN5_CARDS;
  return HSK6_U1_CARDS;
}
