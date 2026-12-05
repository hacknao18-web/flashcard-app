import { STUDY_DECKS as DN3_DECKS, VOCAB_CARDS as DN3_CARDS, type StudyDeck, type VocabCard } from './vocabDn3';
import { HSK6_U1_CARDS } from './vocabHsk6U1';

export type { VocabCard, StudyDeck };

export interface CourseInfo {
  id: 'dn3' | 'hsk6-u1';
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
    title: 'Từ vựng ĐN3 (Trung cấp)',
    shortTitle: 'Từ vựng ĐN3',
    description: '3 bài đọc trung cấp Đơn nguyên 3 (Thành ngữ & HSK 4–6)',
    totalCards: DN3_CARDS.length,
  },
  {
    id: 'hsk6-u1',
    title: 'Giáo trình Chuẩn HSK 6 Tập 1 (Chủ đề 1)',
    shortTitle: 'HSK 6 • Chủ đề 1',
    description: 'Bài 1 → Bài 4: Những việc nhỏ nhặt trong cuộc sống (生词)',
    totalCards: HSK6_U1_CARDS.length,
  },
];

export const ALL_STUDY_DECKS: StudyDeck[] = [...DN3_DECKS, ...HSK6_U1_DECKS];
export const ALL_VOCAB_CARDS: VocabCard[] = [...DN3_CARDS, ...HSK6_U1_CARDS];

export function getCardsForDeck(deckId: string): VocabCard[] {
  if (deckId === 'dn3-all') return DN3_CARDS;
  if (deckId === 'hsk6-u1-all') return HSK6_U1_CARDS;
  return ALL_VOCAB_CARDS.filter((c) => c.deckId === deckId);
}
