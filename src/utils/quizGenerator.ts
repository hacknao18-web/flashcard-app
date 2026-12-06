import { ALL_VOCAB_CARDS, type VocabCard } from '../data/vocabStore';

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

export interface TrueFalseQuestion {
  id: string;
  type: 'true-false';
  target: VocabCard;
  shownMeaningCard: VocabCard; // Either target itself (true) or top distractor (false)!
  isTruePair: boolean;
}

export interface MultipleChoiceTestQuestion {
  id: string;
  type: 'multiple-choice';
  quiz: QuizQuestion;
}

export interface WrittenTestQuestion {
  id: string;
  type: 'written';
  target: VocabCard;
}

export type MixedTestQuestion =
  | TrueFalseQuestion
  | MultipleChoiceTestQuestion
  | WrittenTestQuestion;

// Hand-crafted high-confusion semantic & orthographic clusters across DN3 + HSK6 Unit 1
const SEMANTIC_CLUSTERS: string[][] = [
  // ================= DN3 CLUSTERS =================
  [
    'dn3-b1-01', // 明山秀水
    'dn3-b1-09', // 青山绿水
    'dn3-b1-08', // 穷山恶水
    'dn3-b1-06', // 烟波浩淼
    'dn3-b1-07', // 碧涛万顷
    'dn3-b3-28', // 潺潺流水
    'dn3-b1-27', // 风光
    'dn3-b2-02', // 十分壮观
    'dn3-b2-26', // 壮美
    'dn3-b2-36', // 绝妙去处
  ],
  [
    'dn3-b1-02', // 鳞次栉比
    'dn3-b3-02', // 群星密布
    'dn3-b1-11', // 密集
    'dn3-b2-35', // 资源繁多
    'dn3-b3-37', // 洋溢
    'dn3-b2-33', // 覆盖率
  ],
  [
    'dn3-b1-03', // 日出而作
    'dn3-b1-04', // 日落而息
    'dn3-b3-06', // 挑灯夜战
    'dn3-b3-31', // 埋头
    'dn3-b3-24', // 拜师学艺
  ],
  [
    'dn3-b2-01', // 别具一格
    'dn3-b3-03', // 别有风味
    'dn3-b2-03', // 位居之首
    'dn3-b2-04', // 惟一
    'dn3-b2-23', // 惟一一处
    'dn3-b3-11', // 享誉天下
    'dn3-b1-16', // 典型
    'dn3-b2-22', // 高峰
  ],
  [
    'dn3-b3-01', // 情有独钟
    'dn3-b3-04', // 爱不释手
    'dn3-b3-07', // 情不自禁
    'dn3-b3-10', // 津津有味
    'dn3-b2-05', // 令人叹为观止
    'dn3-b3-09', // 乐趣无穷
    'dn3-b1-13', // 吸引
    'dn3-b3-18', // 诱人
    'dn3-b3-15', // 欣赏
  ],
  [
    'dn3-b1-25', // 静谧
    'dn3-b1-26', // 安详
    'dn3-b3-08', // 悠闲自在
    'dn3-b3-16', // 舒适
    'dn3-b3-21', // 温馨
    'dn3-b3-38', // 淳朴
    'dn3-b3-39', // 亲切
    'dn3-b3-17', // 热闹
  ],
  [
    'dn3-b3-25', // 细腻
    'dn3-b3-26', // 精致
    'dn3-b2-16', // 造型
    'dn3-b3-29', // 韵味
    'dn3-b3-35', // 神韵
    'dn3-b3-32', // 雕刻
    'dn3-b1-18', // 镶嵌
  ],
  [
    'dn3-b2-08', // 修建
    'dn3-b1-21', // 改造
    'dn3-b1-20', // 改观
    'dn3-b1-14', // 铺成
    'dn3-b1-22', // 围堤
    'dn3-b2-27', // 坍塌
    'dn3-b2-28', // 用料
    'dn3-b1-24', // 规模
    'dn3-b2-17', // 规则
    'dn3-b3-19', // 底楼
    'dn3-b2-18', // 瞭望孔
    'dn3-b2-20', // 连接点
  ],
  [
    'dn3-b1-33', // 考证
    'dn3-b2-19', // 考察
    'dn3-b2-25', // 巡视
    'dn3-b1-12', // 俯视
    'dn3-b2-06', // 寻幽访古
    'dn3-b1-32', // 流传
    'dn3-b2-29', // 民间传说
    'dn3-b1-10', // 大禹治水
    'dn3-b2-13', // 登基
    'dn3-b2-14', // 迁都
    'dn3-b2-15', // 防务
    'dn3-b2-24', // 题诗碑
  ],
  [
    'dn3-b1-19', // 陈年
    'dn3-b1-28', // 地质年代
    'dn3-b1-31', // 全盛时期
    'dn3-b2-21', // 中后期
    'dn3-b3-27', // 旺季
    'dn3-b1-29', // 海进海退
    'dn3-b1-30', // 沼泽地
    'dn3-b2-12', // 环境
    'dn3-b2-32', // 生态环境
    'dn3-b1-17', // 临水
    'dn3-b2-30', // 矿物质
    'dn3-b2-31', // 余渣
  ],

  // ================= HSK 6 UNIT 1 HIGH-CONFUSION CLUSTERS =================
  // Mong ước / Không kìm được / Khát khao (Cực kỳ dễ nhầm trong HSK 6!)
  [
    'hsk6-l01-04', // 巴不得 - chỉ mong sao, ước ao
    'hsk6-l02-18', // 恨不得 - nóng lòng muốn, rất mong muốn
    'hsk6-l02-43', // 不由得 - không kìm được, không nhịn được
    'hsk6-l02-11', // 向往 - mong mỏi, khao khát
    'hsk6-l03-44', // 期望 - kỳ vọng, mong đợi
    'hsk6-l03-39', // 惦记 - nhớ đến, lo lắng
  ],
  // Hòa thuận, hòa nhã, hiền từ, thân mật, lịch sự, xích mích
  [
    'hsk6-l01-16', // 融洽 - hòa hợp, hòa thuận
    'hsk6-l01-28', // 和睦 - hòa thuận, hòa hợp
    'hsk6-l02-01', // 和蔼 - hòa nhã, ôn hòa
    'hsk6-l02-02', // 和气 - điềm đạm, nhã nhặn, hòa thuận
    'hsk6-l02-04', // 慈祥 - hiền từ, hiền hậu
    'hsk6-l01-17', // 亲密 - thân thiết, thân mật
    'hsk6-l03-22', // 斯文 - lịch sự, nhã nhặn
    'hsk6-l03-12', // 朴实 - thật thà, chất phác
    'hsk6-l01-15', // 别扭 - có xích mích, không hợp (bẫy đối lập!)
    'hsk6-l01-29', // 宽容 - khoan dung
  ],
  // Khoảnh khắc ngắn ngủi vs dài đằng đẵng (Bẫy kinh điển HSK 6: 瞬间 / 片刻 / 刹那 / 顿时)
  [
    'hsk6-l01-32', // 瞬间 - phút chốc, chốc lát
    'hsk6-l02-14', // 片刻 - phút chốc, giây phút
    'hsk6-l02-23', // 刹那 - giây lát, chốc lát
    'hsk6-l02-42', // 顿时 - ngay tức khắc
    'hsk6-l02-21', // 近来 - dạo này, gần đây
    'hsk6-l03-19', // 原先 - ban đầu, trước kia
    'hsk6-l02-30', // 漫长 - dài đằng đẵng (bẫy trái nghĩa!)
    'hsk6-l03-02', // 清晨 - sáng sớm
    'hsk6-l04-28', // 夕阳 - mặt trời chiều
  ],
  // Ánh mắt, quan sát, nhìn chằm chằm, khinh thường, phớt lờ
  [
    'hsk6-l02-03', // 目光 - ánh mắt
    'hsk6-l04-19', // 眼光 - ánh mắt
    'hsk6-l03-05', // 打量 - quan sát (quần áo, diện mạo)
    'hsk6-l04-20', // 盯 - nhìn chằm chằm, nhìn chòng chọc
    'hsk6-l04-18', // 蔑视 - miệt thị, coi thường
    'hsk6-l01-18', // 忽略 - phớt lờ, không để ý đến
    'hsk6-l04-31', // 不顾 - bất chấp, không đếm xỉa tới
    'hsk6-l04-29', // 留神 - chú ý, coi chừng
  ],
  // Che giấu, lừa gạt, khoe khoang, mất mặt, thể diện
  [
    'hsk6-l02-35', // 掩饰 - che đậy, che giấu (khuyết điểm...)
    'hsk6-l02-36', // 隐瞒 - giấu giếm, giấu kín
    'hsk6-l03-11', // 流露 - bộc lộ, để lộ ra (bẫy ngược nghĩa!)
    'hsk6-l03-25', // 欺骗 - lừa gạt
    'hsk6-l03-41', // 炫耀 - khoe khoang
    'hsk6-l03-40', // 丢人 - mất mặt, mất thể diện
    'hsk6-l03-42', // 面子 - thể diện, sĩ diện
    'hsk6-l03-24', // 信誉 - uy tín, danh dự
    'hsk6-l01-22', // 讨好 - lấy lòng, nịnh hót
    'hsk6-l01-21', // 嘲笑 - chê cười, chế nhạo
  ],
  // Thực hiện, lập kế hoạch, hối thúc, kiềm chế, ép buộc
  [
    'hsk6-l01-38', // 实行 - thực hiện, thi hành
    'hsk6-l04-14', // 实施 - thực hiện, thực thi
    'hsk6-l02-28', // 规划 - lập kế hoạch
    'hsk6-l02-22', // 酝酿 - ấp ủ, chuẩn bị
    'hsk6-l01-13', // 督促 - hối thúc, thúc giục
    'hsk6-l01-40', // 约束 - ràng buộc, kiềm chế, tự chủ
    'hsk6-l04-13', // 强迫 - bắt buộc, ép buộc
    'hsk6-l04-08', // 尝试 - thử
  ],
  // Phản bác, hỏi ngược, phụ họa, la hét, lải nhải
  [
    'hsk6-l01-31', // 反问 - hỏi ngược lại
    'hsk6-l01-36', // 反驳 - phản bác, bắt bẻ
    'hsk6-l02-24', // 反常 - khác thường, lạ (cùng chữ 反!)
    'hsk6-l01-26', // 附和 - phụ họa, hùa theo
    'hsk6-l02-37', // 唠叨 - lải nhải, nói huyên thuyên
    'hsk6-l01-05', // 嚷 - la hét, kêu gào
    'hsk6-l02-25', // 埋怨 - oán trách
    'hsk6-l04-05', // 承诺 - hứa, đồng ý
  ],
  // Khai sáng, vỡ lòng, nhận thức, phát hiện, nghi ngờ
  [
    'hsk6-l01-01', // 启示 - sự khai sáng, sự gợi ý
    'hsk6-l01-34', // 启蒙 - vỡ lòng, nhập môn (cùng chữ 启!)
    'hsk6-l01-37', // 意识 - ý thức được, nhận thức rõ
    'hsk6-l04-04', // 发觉 - phát hiện
    'hsk6-l01-30', // 疑惑 - sự nghi ngờ, sự nghi hoặc
    'hsk6-l02-09', // 诱惑 - mê hoặc, cám dỗ, hấp dẫn (cùng chữ 惑!)
    'hsk6-l03-08', // 迟疑 - chần chừ, ngập ngừng
  ],
  // Chán ghét, phẫn nộ, bi thảm, tàn nhẫn, ngu xuẩn, cẩu thả
  [
    'hsk6-l04-01', // 厌倦 - chán ngán
    'hsk6-l04-02', // 厌恶 - chán ghét
    'hsk6-l01-19', // 嫉妒 - ghen tỵ, đố kỵ
    'hsk6-l04-21', // 愤怒 - phẫn nộ, tức giận
    'hsk6-l04-24', // 可恶 - đáng ghét
    'hsk6-l04-22', // 愚蠢 - ngu đần, ngu xuẩn
    'hsk6-l04-42', // 残忍 - tàn nhẫn
    'hsk6-l04-40', // 悲惨 - bi thảm, thảm thương
    'hsk6-l04-06', // 草率 - qua loa, cẩu thả
    'hsk6-l04-09', // 盲目 - mù quáng
  ],
  // Đối kháng, chống cự, vùng vẫy, thoát khỏi, vây quanh
  [
    'hsk6-l04-07', // 对抗 - đối chọi, chống lại
    'hsk6-l04-38', // 抵抗 - chống cự
    'hsk6-l04-32', // 挣扎 - vùng vẫy
    'hsk6-l02-08', // 脱离 - thoát khỏi, rời khỏi
    'hsk6-l04-34', // 摆脱 - thoát khỏi
    'hsk6-l04-33', // 窜 - tháo chạy
    'hsk6-l02-16', // 包围 - bao quanh, vây quanh
    'hsk6-l04-45', // 缠绕 - quấn quanh
  ],
  // Thành ngữ 4 chữ HSK 6 Chủ đề 1
  [
    'hsk6-l01-20', // 滔滔不绝
    'hsk6-l01-33', // 鸦雀无声
    'hsk6-l02-27', // 无精打采
    'hsk6-l02-44', // 热泪盈眶
    'hsk6-l03-10', // 饱经沧桑
    'hsk6-l03-31', // 小心翼翼
    'hsk6-l04-48', // 举世瞩目
  ],
  // Phó từ / Liên từ HSK 6 dễ nhầm
  [
    'hsk6-l01-08', // 异常 - đặc biệt, cực kỳ
    'hsk6-l02-10', // 无比 - không thể sánh được, vô cùng
    'hsk6-l03-13', // 过于 - quá
    'hsk6-l03-16', // 起码 - ít nhất, tối thiểu
    'hsk6-l04-41', // 未免 - có hơi, có phần
    'hsk6-l04-36', // 恰巧 - đúng lúc
    'hsk6-l04-15', // 不料 - không ngờ, chẳng dè
    'hsk6-l04-03', // 倘若 - nếu như
    'hsk6-l03-34', // 仍旧 - vẫn
    'hsk6-l04-37', // 毫无 - không một chút
  ],

  // ================= DN4 & DN5 HIGH-CONFUSION CLUSTERS =================
  // Gia đình sum họp, ấm áp vs trống trải, cô đơn (ĐN4)
  [
    'dn4-b1-01', // 天伦之乐 - Niềm vui sum họp gia đình
    'dn4-b2-01', // 其乐融融 - Vui vẻ hòa thuận, không khí gia đình ấm áp
    'dn4-b2-02', // 难得一聚 - Hiếm hoi mới có dịp sum họp
    'dn4-b2-21', // 团聚 - Đoàn tụ
    'dn4-b3-25', // 空无一人 - Không một bóng người (bẫy trái nghĩa!)
    'dn4-b2-19', // 空落落 - Trống trải, hụt hẫng
    'dn4-b2-23', // 单独 - Đơn lẻ, một mình
  ],
  // Sững sờ, kinh ngạc, xấu hổ, phấn chấn, căng thẳng (ĐN4)
  [
    'dn4-b1-02', // 目瞪口呆 - Sững sờ đến trợn mắt há miệng
    'dn4-b3-02', // 大吃一惊 - Giật nảy mình, vô cùng kinh ngạc
    'dn4-b1-03', // 无地自容 - Xấu hổ đến mức không còn chỗ dung thân
    'dn4-b3-04', // 精神振奋 - Tinh thần phấn chấn
    'dn4-b3-29', // 异常紧张 - Căng thẳng bất thường
    'dn4-b1-19', // 惊觉 - Chợt nhận ra, bừng tỉnh
    'dn4-b2-13', // 怯怯地 - Rụt rè, dè dặt
  ],
  // Làm ẩu, hời hợt, bất cẩn vs tỉ mỉ hoàn thiện, làm thật (ĐN4)
  [
    'dn4-b1-04', // 粗制滥造 - Làm ẩu, làm cẩu thả, chất lượng kém
    'dn4-b1-05', // 漫不经心 - Hời hợt, không để tâm
    'dn4-b1-06', // 精益求精 - Không ngừng hoàn thiện, làm tốt rồi vẫn muốn tốt hơn (bẫy trái nghĩa!)
    'dn4-b1-17', // 消极应付 - Đối phó thụ động
    'dn4-b1-16', // 粗活 - Việc làm thô, làm ẩu
    'dn4-b1-15', // 软料 - Vật liệu kém, vật liệu mềm
    'dn4-b3-21', // 粗心 - Bất cẩn, cẩu thả
    'dn4-b3-22', // 贪心 - Tham lam (cùng chữ 心!)
    'dn4-b3-23', // 动真格 - Làm thật, ra tay nghiêm túc
  ],
  // Nhóm từ có chữ 手 cực dễ nhầm trong ĐN4 Bài 3!
  [
    'dn4-b3-12', // 老手 - Tay lão luyện, người có kinh nghiệm
    'dn4-b3-16', // 转手 - Sang tay, chuyển cho người khác
    'dn4-b3-18', // 得手 - Ra tay thành công (việc xấu)
    'dn4-b3-19', // 下手 - Ra tay (làm việc xấu)
    'dn4-b3-01', // 信手可得 - Dễ dàng có được, dễ ra tay đạt được
  ],
  // Xu thế kinh tế, phát triển, thụt lùi, thị phần, đầu tư (ĐN5)
  [
    'dn5-b1-01', // 人均收入 - Thu nhập bình quân đầu người
    'dn5-b1-02', // 总的趋势 - Xu thế chung, xu hướng tổng thể
    'dn5-b1-03', // 取得进步 - Đạt được tiến bộ
    'dn5-b1-04', // 普遍现象 - Hiện tượng phổ biến
    'dn5-b1-05', // 倒退现象 / 出现倒退 - Hiện tượng thụt lùi
    'dn5-b1-06', // 市场份额 - Thị phần
    'dn5-b1-07', // 经济实力 - Thực lực kinh tế
    'dn5-b1-08', // 主要途径 - Con đường / phương thức chủ yếu
    'dn5-b1-09', // 快速发展 - Phát triển nhanh
    'dn5-b1-34', // 经济转轨 - Chuyển đổi cơ cấu kinh tế
    'dn5-b1-30', // 不景气 - Suy thoái, ảm đạm (kinh tế)
    'dn5-b1-42', // 相对富裕 - Tương đối giàu có
  ],
  // Các chỉ số thống kê xã hội ĐN5 (tỷ lệ, tuổi thọ, HDI, FDI, chuẩn nghèo)
  [
    'dn5-b1-18', // 预期寿命 - Tuổi thọ dự kiến / tuổi thọ trung bình
    'dn5-b1-19', // 识字率 - Tỷ lệ biết chữ
    'dn5-b1-20', // 死亡率 - Tỷ lệ tử vong
    'dn5-b1-25', // 功能性文盲 - Mù chữ chức năng
    'dn5-b1-26', // 贫困线 - Chuẩn nghèo
    'dn5-b1-27', // 人类发展指数 - Chỉ số phát triển con người (HDI)
    'dn5-b1-32', // 扩大全球市场 - Mở rộng thị trường toàn cầu
    'dn5-b1-33', // 外商直接投资 - Đầu tư trực tiếp nước ngoài (FDI)
    'dn5-b1-43', // 受教育程度 - Trình độ giáo dục
    'dn5-b1-38', // 发言权 - Quyền lên tiếng, quyền quyết định
    'dn5-b1-10', // 受益者 - Người / nhóm được hưởng lợi
  ],
  // Động từ học thuật – báo chí ĐN5 (nâng cao, giảm xuống, cải thiện, thay thế, vạch rõ, đột phá, mở ra)
  [
    'dn5-b1-11', // 发布 - Công bố
    'dn5-b1-12', // 描述 - Mô tả
    'dn5-b1-13', // 提高 - Nâng cao, tăng lên
    'dn5-b1-14', // 下降 - Giảm xuống
    'dn5-b1-21', // 衡量 - Đánh giá, đo lường
    'dn5-b1-22', // 改善 - Cải thiện
    'dn5-b1-28', // 倒退 - Thụt lùi
    'dn5-b1-31', // 控制 - Kiểm soát
    'dn5-b1-35', // 差距 - Khoảng cách, chênh lệch
    'dn5-b1-36', // 取代 - Thay thế
    'dn5-b1-37', // 揭示 - Vạch rõ, làm lộ ra
    'dn5-b1-39', // 青睐 - Được ưu ái, được coi trọng
    'dn5-b1-40', // 突破 - Đột phá
    'dn5-b1-41', // 开辟 - Mở ra (con đường, lĩnh vực mới)
  ],
];

function stripPinyinTones(pinyin: string): string {
  return pinyin
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .trim();
}

function getViKeywords(meaning: string): string[] {
  return meaning
    .toLowerCase()
    .replace(/[.,;()–\-/]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);
}

export function scoreDistractor(target: VocabCard, candidate: VocabCard): number {
  if (
    target.id === candidate.id ||
    target.hanzi === candidate.hanzi ||
    target.meaning.trim().toLowerCase() === candidate.meaning.trim().toLowerCase()
  ) {
    return -9999;
  }

  let score = 0;

  // Prefer distractors from the same course (e.g. dn3, dn4, dn5, or hsk6) and same textbook series!
  const targetPrefix = target.deckId.split('-')[0]; // 'dn3' | 'dn4' | 'dn5' | 'hsk6'
  const candPrefix = candidate.deckId.split('-')[0];
  if (targetPrefix === candPrefix) {
    score += 28;
  } else if (targetPrefix.startsWith('dn') && candPrefix.startsWith('dn')) {
    score += 16;
  }

  // 1. Exact same character length
  const lenDiff = Math.abs(target.hanzi.length - candidate.hanzi.length);
  if (lenDiff === 0) {
    score += 45;
  } else if (lenDiff === 1) {
    score += 10;
  } else {
    score -= lenDiff * 14;
  }

  // 2. Shared Chinese character(s)
  const targetChars = new Set(Array.from(target.hanzi));
  let sharedHanzi = 0;
  for (const ch of Array.from(candidate.hanzi)) {
    if (targetChars.has(ch)) sharedHanzi++;
  }
  if (sharedHanzi > 0) {
    score += sharedHanzi * 38;
  }

  // 3. Hand-crafted semantic trap cluster
  const inSameCluster = SEMANTIC_CLUSTERS.some(
    (cluster) => cluster.includes(target.id) && cluster.includes(candidate.id)
  );
  if (inSameCluster) {
    score += 46;
  }

  // 4. Pinyin phonetic similarity
  const tSyl = stripPinyinTones(target.pinyin).split(/\s+/);
  const cSyl = stripPinyinTones(candidate.pinyin).split(/\s+/);
  if (tSyl[0] && cSyl[0] && tSyl[0] === cSyl[0]) {
    score += 24;
  } else if (tSyl[0] && cSyl[0] && tSyl[0][0] === cSyl[0][0]) {
    score += 8;
  }
  const sharedSyllables = cSyl.filter((s) => s && tSyl.includes(s)).length;
  if (sharedSyllables > 0) {
    score += sharedSyllables * 15;
  }

  // 5. Same grammatical category (Danh từ with Danh từ, Động từ with Động từ, Thành ngữ with Thành ngữ!)
  if (target.category === candidate.category) {
    score += 24;
  }

  // 6. Same study lesson bonus
  if (target.deckId === candidate.deckId) {
    score += 14;
  }

  // 7. Vietnamese meaning length & keyword overlap
  const viLenRatio =
    Math.min(target.meaning.length, candidate.meaning.length) /
    Math.max(1, Math.max(target.meaning.length, candidate.meaning.length));
  score += Math.round(viLenRatio * 15);

  const tWords = getViKeywords(target.meaning);
  const cWords = getViKeywords(candidate.meaning);
  const sharedVi = cWords.filter((w) => tWords.includes(w)).length;
  if (sharedVi > 0) {
    score += Math.min(sharedVi * 12, 24);
  }

  return score;
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function pickTopDistractors(target: VocabCard, count = 3): VocabCard[] {
  const scoredCandidates = ALL_VOCAB_CARDS.map((candidate) => ({
    candidate,
    score: scoreDistractor(target, candidate),
  }))
    .filter((item) => item.score > -1000)
    .sort((a, b) => b.score - a.score);

  const topTrapPool = scoredCandidates.slice(0, Math.max(7, count + 4));
  const chosen: VocabCard[] = [];
  const usedHanzi = new Set<string>([target.hanzi]);
  const usedMeaning = new Set<string>([target.meaning.trim().toLowerCase()]);

  for (const item of shuffleArray(topTrapPool)) {
    if (chosen.length >= count) break;
    const mKey = item.candidate.meaning.trim().toLowerCase();
    if (!usedHanzi.has(item.candidate.hanzi) && !usedMeaning.has(mKey)) {
      chosen.push(item.candidate);
      usedHanzi.add(item.candidate.hanzi);
      usedMeaning.add(mKey);
    }
  }

  for (const item of scoredCandidates) {
    if (chosen.length >= count) break;
    const mKey = item.candidate.meaning.trim().toLowerCase();
    if (!usedHanzi.has(item.candidate.hanzi) && !usedMeaning.has(mKey)) {
      chosen.push(item.candidate);
      usedHanzi.add(item.candidate.hanzi);
      usedMeaning.add(mKey);
    }
  }

  return chosen;
}

export function generateQuizQuestions(
  deckCards: VocabCard[],
  directionMode: QuizDirection = 'zh-to-vi',
  questionLimit?: number,
  shuffleOrder = true
): QuizQuestion[] {
  const sourceCards = shuffleOrder ? shuffleArray(deckCards) : [...deckCards];
  const selectedTargets =
    questionLimit && questionLimit > 0 ? sourceCards.slice(0, questionLimit) : sourceCards;

  return selectedTargets.map((target, index) => {
    const chosenDistractors = pickTopDistractors(target, 3);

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

/**
 * Generates a comprehensive Quizlet-style Mixed Test combining:
 * 1. True / False (with high-confusion distractor pairings when False!)
 * 2. Multiple Choice (4 high-confusion options)
 * 3. Written (Type Chinese Hanzi or Pinyin from Vietnamese prompt)
 */
export function generateMixedTest(
  deckCards: VocabCard[],
  totalCount: number,
  enabledTypes: {
    trueFalse: boolean;
    multipleChoice: boolean;
    written: boolean;
  }
): MixedTestQuestion[] {
  const activeTypes: ('true-false' | 'multiple-choice' | 'written')[] = [];
  if (enabledTypes.trueFalse) activeTypes.push('true-false');
  if (enabledTypes.multipleChoice) activeTypes.push('multiple-choice');
  if (enabledTypes.written) activeTypes.push('written');

  if (activeTypes.length === 0) {
    activeTypes.push('multiple-choice');
  }

  const shuffled = shuffleArray(deckCards);
  const selected = shuffled.slice(0, Math.min(totalCount, shuffled.length));

  // Group nicely in Quizlet Test order: True/False -> Multiple Choice -> Written
  const bucketSize = Math.ceil(selected.length / activeTypes.length);
  const questions: MixedTestQuestion[] = [];

  selected.forEach((target, idx) => {
    const typeIdx = Math.min(Math.floor(idx / bucketSize), activeTypes.length - 1);
    const qType = activeTypes[typeIdx];

    if (qType === 'true-false') {
      const isTruePair = Math.random() < 0.5;
      const topTrap = pickTopDistractors(target, 2)[0] || target;
      const shownCard = isTruePair ? target : topTrap;
      questions.push({
        id: `test-tf-${target.id}-${idx}`,
        type: 'true-false',
        target,
        shownMeaningCard: shownCard,
        isTruePair: shownCard.id === target.id,
      });
    } else if (qType === 'multiple-choice') {
      const distractors = pickTopDistractors(target, 3);
      const options: QuizOption[] = shuffleArray([
        { card: target, isCorrect: true },
        ...distractors.map((d) => ({ card: d, isCorrect: false })),
      ]);
      questions.push({
        id: `test-mc-${target.id}-${idx}`,
        type: 'multiple-choice',
        quiz: {
          id: `mc-${target.id}-${idx}`,
          target,
          direction: idx % 3 === 0 ? 'vi-to-zh' : 'zh-to-vi',
          options,
        },
      });
    } else {
      questions.push({
        id: `test-wr-${target.id}-${idx}`,
        type: 'written',
        target,
      });
    }
  });

  return questions;
}
