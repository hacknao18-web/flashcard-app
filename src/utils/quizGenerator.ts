import { VOCAB_CARDS, type VocabCard } from '../data/vocabDn3';

export type QuizDirection = 'zh-to-vi' | 'vi-to-zh' | 'mixed';

export interface QuizOption {
  card: VocabCard;
  isCorrect: boolean;
  distractorReason?: string;
}

export interface QuizQuestion {
  id: string;
  target: VocabCard;
  direction: 'zh-to-vi' | 'vi-to-zh';
  options: QuizOption[];
}

// Semantic theme groups across all 109 DN3 terms so distractors feel very close in meaning!
const SEMANTIC_CLUSTERS: string[][] = [
  // Cảnh sắc núi non, sông nước, thiên nhiên tươi đẹp / hùng vĩ
  [
    'dn3-b1-01', // 明山秀水 - Núi non tươi đẹp, sông nước hữu tình
    'dn3-b1-09', // 青山绿水 - Núi xanh nước biếc, phong cảnh đẹp
    'dn3-b1-08', // 穷山恶水 - Núi nghèo nước xấu, điều kiện khắc nghiệt (bẫy trái nghĩa cực mạnh!)
    'dn3-b1-06', // 烟波浩淼 - Mặt nước mênh mông mờ ảo trong sương khói
    'dn3-b1-07', // 碧涛万顷 - Sóng nước xanh biếc trải rộng muôn trùng
    'dn3-b3-28', // 潺潺流水 - Dòng nước chảy róc rách
    'dn3-b1-27', // 风光 - Phong cảnh
    'dn3-b2-02', // 十分壮观 - Rất hùng vĩ, tráng lệ
    'dn3-b2-26', // 壮美 - Hùng tráng, tráng lệ
    'dn3-b2-36', // 绝妙去处 - Địa điểm tuyệt vời
  ],
  // Mật độ dày đặc / san sát / tràn ngập
  [
    'dn3-b1-02', // 鳞次栉比 - San sát, dày đặc như vảy cá, răng lược
    'dn3-b3-02', // 群星密布 - Sao mọc dày đặc; ví cảnh đèn sáng như sao trời
    'dn3-b1-11', // 密集 - Dày đặc
    'dn3-b2-35', // 资源繁多 - Tài nguyên phong phú
    'dn3-b3-37', // 洋溢 - Tràn đầy, lan tỏa
    'dn3-b2-33', // 覆盖率 - Tỷ lệ che phủ
  ],
  // Nhịp sống lao động / chăm chỉ / sinh hoạt
  [
    'dn3-b1-03', // 日出而作 - Mặt trời mọc thì làm việc
    'dn3-b1-04', // 日落而息 - Mặt trời lặn thì nghỉ ngơi
    'dn3-b3-06', // 挑灯夜战 - Thức đêm làm việc, làm việc thâu đêm
    'dn3-b3-31', // 埋头 - Cúi đầu chăm chú làm việc
    'dn3-b3-24', // 拜师学艺 - Bái sư học nghề
  ],
  // Độc đáo, riêng biệt, duy nhất, đứng đầu, nổi tiếng
  [
    'dn3-b2-01', // 别具一格 - Độc đáo, có phong cách riêng
    'dn3-b3-03', // 别有风味 - Có hương vị, nét thú vị riêng
    'dn3-b2-03', // 位居之首 - Đứng đầu, xếp hạng nhất
    'dn3-b2-04', // 惟一 - Duy nhất
    'dn3-b2-23', // 惟一一处 - Nơi duy nhất
    'dn3-b3-11', // 享誉天下 - Nổi tiếng khắp thiên hạ
    'dn3-b1-16', // 典型 - Tiêu biểu, điển hình
    'dn3-b2-22', // 高峰 - Đỉnh cao
  ],
  // Yêu thích, say mê, cảm xúc mãnh liệt, hấp dẫn
  [
    'dn3-b3-01', // 情有独钟 - Đặc biệt yêu thích, thiên vị một cách sâu sắc
    'dn3-b3-04', // 爱不释手 - Yêu thích đến mức không nỡ rời tay
    'dn3-b3-07', // 情不自禁 - Không kìm được cảm xúc
    'dn3-b3-10', // 津津有味 - Thưởng thức một cách say mê, đầy hứng thú
    'dn3-b2-05', // 令人叹为观止 - Khiến người ta kinh ngạc, thán phục...
    'dn3-b3-09', // 乐趣无穷 - Niềm vui vô tận
    'dn3-b1-13', // 吸引 - Thu hút
    'dn3-b3-14', // 吸引 - Thu hút
    'dn3-b3-18', // 诱人 - Hấp dẫn, lôi cuốn
    'dn3-b3-15', // 欣赏 - Thưởng thức, ngắm nhìn
  ],
  // Yên tĩnh, thư thái, ấm áp, dễ chịu, mộc mạc
  [
    'dn3-b1-25', // 静谧 - Yên tĩnh, tĩnh lặng
    'dn3-b1-26', // 安详 - Yên ổn, thư thái
    'dn3-b3-08', // 悠闲自在 - Ung dung, nhàn nhã, tự tại
    'dn3-b3-16', // 舒适 - Thoải mái, dễ chịu
    'dn3-b3-21', // 温馨 - Ấm áp, thân mật
    'dn3-b3-38', // 淳朴 - Mộc mạc, chất phác
    'dn3-b3-39', // 亲切 - Thân thiện, gần gũi
    'dn3-b3-17', // 热闹 - Nhộn nhịp, đông vui (bẫy đối lập!)
  ],
  // Tinh tế, kiểu dáng, nghệ thuật, thần thái
  [
    'dn3-b3-25', // 细腻 - Tinh tế, tỉ mỉ
    'dn3-b3-26', // 精致 - Tinh xảo
    'dn3-b2-16', // 造型 - Kiểu dáng, hình thức
    'dn3-b3-29', // 韵味 - Vẻ đẹp, phong vị hàm súc
    'dn3-b3-35', // 神韵 - Thần thái, cái hồn nghệ thuật
    'dn3-b3-32', // 雕刻 - Chạm khắc
    'dn3-b1-18', // 镶嵌 - Khảm, lồng ghép vào
  ],
  // Công trình, kiến trúc, xây dựng, cải tạo, quy mô
  [
    'dn3-b2-08', // 修建 - Xây dựng (công trình)
    'dn3-b1-21', // 改造 - Cải tạo
    'dn3-b1-20', // 改观 - Thay đổi diện mạo, chuyển biến rõ rệt
    'dn3-b1-14', // 铺成 - Lát thành, trải thành
    'dn3-b1-22', // 围堤 - Đê bao
    'dn3-b2-27', // 坍塌 - Sụp đổ (bẫy đối lập với xây dựng)
    'dn3-b2-28', // 用料 - Vật liệu sử dụng
    'dn3-b1-24', // 规模 - Quy mô
    'dn3-b2-09', // 规模 - Quy mô
    'dn3-b2-17', // 规则 - Quy tắc (rất dễ nhầm với 规模 guī mó / guī zé!)
    'dn3-b3-19', // 底楼 - Tầng trệt
    'dn3-b2-18', // 瞭望孔 - Lỗ quan sát
    'dn3-b2-20', // 连接点 - Điểm nối, điểm liên kết
  ],
  // Khảo sát, quan sát, di tích, lịch sử, truyền thuyết
  [
    'dn3-b1-33', // 考证 - Khảo chứng
    'dn3-b2-19', // 考察 - Khảo sát, điều tra thực địa (Cực dễ nhầm 考证 vs 考察!)
    'dn3-b2-25', // 巡视 - Đi tuần tra, thị sát
    'dn3-b1-12', // 俯视 - Nhìn từ trên cao xuống (俯视 vs 巡视!)
    'dn3-b2-06', // 寻幽访古 - Tìm nơi u tĩnh, thăm thú di tích cổ
    'dn3-b1-32', // 流传 - Lưu truyền
    'dn3-b2-29', // 民间传说 - Truyền thuyết dân gian
    'dn3-b1-10', // 大禹治水 - Đại Vũ trị thủy
    'dn3-b2-13', // 登基 - Lên ngôi (hoàng đế)
    'dn3-b2-14', // 迁都 - Dời đô
    'dn3-b2-15', // 防务 - Phòng thủ, quốc phòng
    'dn3-b2-24', // 题诗碑 - Bia khắc thơ
  ],
  // Thời gian, niên đại, giai đoạn, địa chất, sinh thái
  [
    'dn3-b1-19', // 陈年 - Lâu năm, xưa cũ
    'dn3-b1-28', // 地质年代 - Niên đại địa chất
    'dn3-b1-31', // 全盛时期 - Thời kỳ hưng thịnh nhất
    'dn3-b2-21', // 中后期 - Giai đoạn trung – hậu kỳ
    'dn3-b3-27', // 旺季 - Mùa cao điểm
    'dn3-b1-29', // 海进海退 - Hiện tượng biển tiến – biển thoái
    'dn3-b1-30', // 沼泽地 - Đầm lầy
    'dn3-b2-12', // 环境 - Môi trường
    'dn3-b2-32', // 生态环境 - Môi trường sinh thái
    'dn3-b1-17', // 临水 - Kề nước, sát nước
    'dn3-b2-30', // 矿物质 - Khoáng chất
    'dn3-b2-31', // 余渣 - Cặn dư, tàn dư
  ],
  // Kinh doanh, tích trữ, cung cầu, duy trì
  [
    'dn3-b3-05', // 供不应求 - Cung không đủ cầu
    'dn3-b3-22', // 经营 - Kinh doanh, quản lý cửa hàng
    'dn3-b1-23', // 积蓄 - Tích trữ, gom góp
    'dn3-b1-15', // 保持 - Giữ gìn, duy trì
    'dn3-b1-34', // 激励 - Khích lệ, cổ vũ
    'dn3-b2-07', // 位于 - Nằm ở, tọa lạc tại
    'dn3-b3-23', // 驻足 - Dừng chân
    'dn3-b2-10', // 达到 - Đạt tới
    'dn3-b2-11', // 独立 - Đứng riêng, độc lập
    'dn3-b3-33', // 土生土长 - Sinh ra và lớn lên tại địa phương
    'dn3-b3-34', // 习俗 - Phong tục tập quán
  ],
];

// Strip tone marks from pinyin to detect near-homophones (e.g., guī mó vs guī zé, wéi yī vs wèi yú)
function stripPinyinTones(pinyin: string): string {
  return pinyin
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

// Extract Vietnamese keywords (> 2 chars) to check meaning overlap
function getViKeywords(meaning: string): string[] {
  return meaning
    .toLowerCase()
    .replace(/[.,;()–\-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

/**
 * Scores how strong/confusing `candidate` is as a distractor for `target`.
 * Higher score = much harder to eliminate by superficial guessing!
 */
export function scoreDistractor(target: VocabCard, candidate: VocabCard): number {
  // Never pick an identical word or duplicate meaning/hanzi!
  if (
    target.id === candidate.id ||
    target.hanzi === candidate.hanzi ||
    target.meaning.trim().toLowerCase() === candidate.meaning.trim().toLowerCase()
  ) {
    return -9999;
  }

  let score = 0;

  // 1. Exact same character length (CRITICAL in Chinese: 4-char chengyu must compete with 4-char chengyu, 2-char with 2-char!)
  const lenDiff = Math.abs(target.hanzi.length - candidate.hanzi.length);
  if (lenDiff === 0) {
    score += 45;
  } else if (lenDiff === 1) {
    score += 12;
  } else {
    score -= lenDiff * 12;
  }

  // 2. Shared Chinese character(s)! (e.g. 明山秀水 vs 青山绿水 vs 穷山恶水, 规模 vs 规则, 俯视 vs 巡视, 考证 vs 考察, 别具一格 vs 别有风味)
  const targetChars = new Set(Array.from(target.hanzi));
  let sharedHanzi = 0;
  for (const ch of Array.from(candidate.hanzi)) {
    if (targetChars.has(ch)) sharedHanzi++;
  }
  if (sharedHanzi > 0) {
    score += sharedHanzi * 38;
  }

  // 3. Same semantic cluster (hand-crafted thematic traps & antonyms)
  const inSameCluster = SEMANTIC_CLUSTERS.some(
    (cluster) => cluster.includes(target.id) && cluster.includes(candidate.id)
  );
  if (inSameCluster) {
    score += 42;
  }

  // 4. Pinyin phonetic similarity (same initial syllable or similar stripped syllables)
  const tSyl = stripPinyinTones(target.pinyin).split(/\s+/);
  const cSyl = stripPinyinTones(candidate.pinyin).split(/\s+/);
  if (tSyl[0] && cSyl[0] && tSyl[0] === cSyl[0]) {
    score += 24;
  } else if (tSyl[0] && cSyl[0] && tSyl[0][0] === cSyl[0][0]) {
    score += 8;
  }
  const sharedSyllables = cSyl.filter((s) => tSyl.includes(s)).length;
  if (sharedSyllables > 0) {
    score += sharedSyllables * 15;
  }

  // 5. Same grammar / category type (成语 with 成语, HSK6 with HSK6)
  const targetIsIdiom = target.tag.includes('成') || target.tag.includes('固定');
  const candIsIdiom = candidate.tag.includes('成') || candidate.tag.includes('固定');
  if (targetIsIdiom === candIsIdiom) {
    score += 22;
  }
  if (target.tag === candidate.tag) {
    score += 10;
  }

  // 6. Same study lesson bonus (keeps context relevant to what the student is studying)
  if (target.deckId === candidate.deckId) {
    score += 10;
  }

  // 7. Vietnamese meaning structural similarity (similar length & shared Vietnamese words like "nước", "núi", "đẹp", "yêu thích")
  const viLenRatio =
    Math.min(target.meaning.length, candidate.meaning.length) /
    Math.max(target.meaning.length, candidate.meaning.length);
  score += Math.round(viLenRatio * 16);

  const tWords = getViKeywords(target.meaning);
  const cWords = getViKeywords(candidate.meaning);
  const sharedVi = cWords.filter((w) => tWords.includes(w)).length;
  if (sharedVi > 0) {
    score += Math.min(sharedVi * 12, 24);
  }

  return score;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates a high-confusion multiple-choice quiz set from `deckCards`,
 * drawing distractors primarily from high-similarity candidates across all DN3 cards
 * (prioritizing same deck + orthographic/phonetic/semantic traps).
 */
export function generateQuizQuestions(
  deckCards: VocabCard[],
  directionMode: QuizDirection = 'zh-to-vi',
  questionLimit?: number,
  shuffleOrder = true
): QuizQuestion[] {
  const sourceCards = shuffleOrder ? shuffleArray(deckCards) : [...deckCards];
  const selectedTargets =
    questionLimit && questionLimit > 0 ? sourceCards.slice(0, questionLimit) : sourceCards;

  // Use entire 109-card DN3 bank as distractor pool so traps like 考证/考察, 规模/规则, 明山秀水/穷山恶水/青山绿水 always find their sharpest rivals!
  const fullPool = VOCAB_CARDS;

  return selectedTargets.map((target, index) => {
    const scoredCandidates = fullPool
      .map((candidate) => ({
        candidate,
        score: scoreDistractor(target, candidate),
      }))
      .filter((item) => item.score > -1000)
      .sort((a, b) => b.score - a.score);

    // Take top-tier high-confusion pool (top 7 sharpest distractors) and pick 3 distinct ones
    // so re-taking the quiz stays fresh while EVERY option remains a strong trap!
    const topTrapPool = scoredCandidates.slice(0, 7);
    const chosenDistractors: VocabCard[] = [];
    const usedHanzi = new Set<string>([target.hanzi]);
    const usedMeaning = new Set<string>([target.meaning.trim().toLowerCase()]);

    const shuffledTopPool = shuffleArray(topTrapPool);
    for (const item of shuffledTopPool) {
      if (chosenDistractors.length >= 3) break;
      const mKey = item.candidate.meaning.trim().toLowerCase();
      if (!usedHanzi.has(item.candidate.hanzi) && !usedMeaning.has(mKey)) {
        chosenDistractors.push(item.candidate);
        usedHanzi.add(item.candidate.hanzi);
        usedMeaning.add(mKey);
      }
    }

    // Fallback if needed
    for (const item of scoredCandidates) {
      if (chosenDistractors.length >= 3) break;
      const mKey = item.candidate.meaning.trim().toLowerCase();
      if (!usedHanzi.has(item.candidate.hanzi) && !usedMeaning.has(mKey)) {
        chosenDistractors.push(item.candidate);
        usedHanzi.add(item.candidate.hanzi);
        usedMeaning.add(mKey);
      }
    }

    const dir: 'zh-to-vi' | 'vi-to-zh' =
      directionMode === 'mixed'
        ? index % 2 === 0
          ? 'zh-to-vi'
          : 'vi-to-zh'
        : directionMode;

    const options: QuizOption[] = shuffleArray([
      { card: target, isCorrect: true },
      ...chosenDistractors.map((d) => ({ card: d, isCorrect: false })),
    ]);

    return {
      id: `quiz-${target.id}-${index}`,
      target,
      direction: dir,
      options,
    };
  });
}
