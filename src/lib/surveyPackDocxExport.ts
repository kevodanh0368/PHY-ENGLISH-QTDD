import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  PageBreak,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';

const FONT = 'Times New Roman';
const PRIMARY_HEX = '164E78';
const ACCENT_HEX = '047857';
const AMBER_HEX = 'B45309';
const DARK_HEX = '111827';
const MUTED_HEX = '475569';
const BORDER_HEX = 'CBD5E1';
const LIGHT_SHADE = 'F1F5F9';
const SKY_SHADE = 'EFF6FF';
const EMERALD_SHADE = 'ECFDF5';
const AMBER_SHADE = 'FFFBEB';

const CELL_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
  left: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
  right: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
};

function run(
  text: string,
  opts?: { bold?: boolean; italics?: boolean; size?: number; color?: string }
): TextRun {
  return new TextRun({
    text,
    font: FONT,
    size: opts?.size ?? 24,
    bold: opts?.bold,
    italics: opts?.italics,
    color: opts?.color ?? DARK_HEX,
  });
}

function p(
  text: string,
  opts?: {
    bold?: boolean;
    italics?: boolean;
    size?: number;
    color?: string;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceBefore?: number;
    spaceAfter?: number;
    line?: number;
  }
): Paragraph {
  return new Paragraph({
    alignment: opts?.align ?? AlignmentType.LEFT,
    spacing: {
      before: opts?.spaceBefore ?? 30,
      after: opts?.spaceAfter ?? 55,
      line: opts?.line ?? 276,
    },
    children: [run(text, opts)],
  });
}

function richP(
  runs: TextRun[],
  opts?: {
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceBefore?: number;
    spaceAfter?: number;
    line?: number;
  }
): Paragraph {
  return new Paragraph({
    alignment: opts?.align ?? AlignmentType.LEFT,
    spacing: {
      before: opts?.spaceBefore ?? 30,
      after: opts?.spaceAfter ?? 55,
      line: opts?.line ?? 276,
    },
    children: runs,
  });
}

function sectionBanner(title: string, subtitle: string, fillHex = PRIMARY_HEX): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: fillHex },
            margins: { top: 120, bottom: 120, left: 180, right: 180 },
            borders: {
              top: { style: BorderStyle.NONE, size: 0, color: fillHex },
              bottom: { style: BorderStyle.NONE, size: 0, color: fillHex },
              left: { style: BorderStyle.NONE, size: 0, color: fillHex },
              right: { style: BorderStyle.NONE, size: 0, color: fillHex },
            },
            children: [
              p(title, {
                bold: true,
                size: 26,
                color: 'FFFFFF',
                spaceBefore: 0,
                spaceAfter: 30,
                line: 240,
              }),
              p(subtitle, {
                italics: true,
                size: 21,
                color: 'E2E8F0',
                spaceBefore: 0,
                spaceAfter: 0,
                line: 230,
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function calloutBox(
  title: string,
  lines: string[],
  fillHex = SKY_SHADE,
  borderHex = PRIMARY_HEX
): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: fillHex },
            margins: { top: 100, bottom: 100, left: 160, right: 140 },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 6, color: borderHex },
              bottom: { style: BorderStyle.SINGLE, size: 6, color: borderHex },
              left: { style: BorderStyle.SINGLE, size: 22, color: borderHex },
              right: { style: BorderStyle.SINGLE, size: 6, color: borderHex },
            },
            children: [
              p(title, {
                bold: true,
                size: 23,
                color: borderHex,
                spaceBefore: 0,
                spaceAfter: 40,
                line: 250,
              }),
              ...lines.map((line) =>
                p(line, { size: 22, spaceBefore: 15, spaceAfter: 25, line: 250 })
              ),
            ],
          }),
        ],
      }),
    ],
  });
}

function headerCell(text: string, widthPct: number, fillHex = PRIMARY_HEX): TableCell {
  return new TableCell({
    width: { size: widthPct, type: WidthType.PERCENTAGE },
    shading: { type: ShadingType.CLEAR, color: 'auto', fill: fillHex },
    margins: { top: 80, bottom: 80, left: 95, right: 95 },
    borders: CELL_BORDERS,
    children: [
      p(text, {
        bold: true,
        size: 21,
        color: 'FFFFFF',
        align: AlignmentType.CENTER,
        spaceBefore: 0,
        spaceAfter: 0,
        line: 230,
      }),
    ],
  });
}

function bodyCell(
  lines: string[],
  opts?: {
    widthPct?: number;
    bold?: boolean;
    fill?: string;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    size?: number;
  }
): TableCell {
  return new TableCell({
    width: opts?.widthPct ? { size: opts.widthPct, type: WidthType.PERCENTAGE } : undefined,
    shading: opts?.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: opts.fill } : undefined,
    margins: { top: 75, bottom: 75, left: 95, right: 95 },
    borders: CELL_BORDERS,
    children: lines.map((line) =>
      p(line, {
        bold: opts?.bold,
        size: opts?.size ?? 22,
        align: opts?.align ?? AlignmentType.LEFT,
        spaceBefore: 10,
        spaceAfter: 20,
        line: 245,
      })
    ),
  });
}

interface FormQuestion {
  num: string;
  question: string;
  googleFormType: string;
  required?: boolean;
  options?: string[];
  mappingNote: string;
}

function renderQuestionBlock(q: FormQuestion): Paragraph[] {
  const blocks: Paragraph[] = [];
  blocks.push(
    richP(
      [
        run(`${q.num}. `, { bold: true, color: PRIMARY_HEX, size: 24 }),
        run(q.question, { bold: true, size: 24 }),
        run(q.required === false ? '  (Không bắt buộc)' : '  (*Bắt buộc)', {
          italics: true,
          size: 20,
          color: q.required === false ? MUTED_HEX : 'B91C1C',
        }),
      ],
      { spaceBefore: 90, spaceAfter: 20 }
    )
  );
  blocks.push(
    richP(
      [
        run('Loại câu trên Google Forms: ', { bold: true, size: 20, color: ACCENT_HEX }),
        run(q.googleFormType, { italics: true, size: 20, color: ACCENT_HEX }),
        run('   |   Khớp hồ sơ: ', { bold: true, size: 20, color: MUTED_HEX }),
        run(q.mappingNote, { italics: true, size: 20, color: MUTED_HEX }),
      ],
      { spaceBefore: 0, spaceAfter: 25, line: 235 }
    )
  );
  if (q.options && q.options.length > 0) {
    for (const opt of q.options) {
      blocks.push(
        new Paragraph({
          indent: { left: 320 },
          spacing: { before: 10, after: 18, line: 245 },
          children: [run(opt, { size: 23 })],
        })
      );
    }
  }
  return blocks;
}

export function buildSurveyPackDocument(): Document {
  const teacherQuestions: FormQuestion[] = [
    {
      num: 'Câu 1',
      question: 'Thầy/Cô hiện đang giảng dạy môn Vật lí ở khối lớp nào và số năm công tác?',
      googleFormType: 'Hộp kiểm (Checkboxes) + Đoạn văn ngắn (Short answer)',
      options: [
        '☐ Khối 10    ☐ Khối 11    ☐ Khối 12',
        'Thâm niên giảng dạy: ○ Dưới 5 năm   ○ 5–10 năm   ○ 11–20 năm   ○ Trên 20 năm',
      ],
      mappingNote: 'Phân loại nhóm GV theo khối lớp & kinh nghiệm',
    },
    {
      num: 'Câu 2',
      question: 'Đơn vị công tác của Thầy/Cô (Tên trường THPT / Quận, Huyện / Tỉnh, TP)?',
      googleFormType: 'Đoạn văn ngắn (Short answer)',
      required: false,
      options: ['[Ô trả lời ngắn — Ví dụ: THPT Quang Trung – Đống Đa, Hà Nội]'],
      mappingNote: 'Minh chứng phạm vi khảo sát trường & cụm trường',
    },
    {
      num: 'Câu 3',
      question:
        'Khi chuẩn bị giảng dạy Vật lí bằng tiếng Anh/song ngữ, Thầy/Cô gặp khó khăn ở mức nào với việc đọc thuật ngữ đa âm tiết (acceleration, equilibrium, electromagnetic...), công thức và kí hiệu Hy Lạp (α, ω, Φ, đơn vị SI)?',
      googleFormType: 'Trắc nghiệm chọn 1 (Multiple choice)',
      options: [
        '○ Rất khó khăn (thường xuyên phải tra lại cách đọc từng từ/công thức)',
        '○ Khá khó khăn (hay vướng ở công thức dài, đơn vị SI và trọng âm)',
        '○ Bình thường (cần tra cứu thêm một số thuật ngữ mới)',
        '○ Không gặp khó khăn',
      ],
      mappingNote: 'Điền dòng 1 Bảng Phụ lục 1 (Cộng tỷ lệ 2 mức đầu = % gặp khó khăn)',
    },
    {
      num: 'Câu 4',
      question:
        'Trung bình Thầy/Cô cần bao nhiêu thời gian để tự chuyển đổi và chuẩn bị hoàn chỉnh 01 tiết giáo án Vật lí song ngữ (trước khi có công cụ chuyên biệt)?',
      googleFormType: 'Trắc nghiệm chọn 1 (Multiple choice)',
      options: [
        '○ Dưới 60 phút / tiết',
        '○ Từ 60 – 120 phút / tiết (1 – 2 giờ)',
        '○ Từ 120 – 180 phút / tiết (2 – 3 giờ)',
        '○ Trên 180 phút / tiết (hơn 3 giờ)',
        '○ Chưa từng tự soạn giáo án song ngữ hoàn chỉnh',
      ],
      mappingNote: 'Điền dòng 2 Bảng Phụ lục 1 (Tính trung bình phút/bài trước khi dùng app)',
    },
    {
      num: 'Câu 5',
      question: 'Những rào cản lớn nhất khiến Thầy/Cô còn e ngại khi đứng lớp Vật lí song ngữ? (Chọn nhiều đáp án)',
      googleFormType: 'Hộp kiểm chọn nhiều (Checkboxes)',
      options: [
        '☐ Tốn nhiều giờ tự dịch giáo án và sợ dịch lệch bản chất kiến thức/thuật ngữ Vật lí',
        '☐ Ngại phát âm sai thuật ngữ, công thức hoặc đơn vị SI trước học sinh giỏi tiếng Anh',
        '☐ Lúng túng khi học sinh bất ngờ đặt câu hỏi bằng tiếng Anh ngoài giáo án đã soạn',
        '☐ Thiếu môi trường tập giảng thử an toàn, khép kín trước khi lên lớp thật',
        '☐ Thuê gia sư tiếng Anh học thuật 1-1 bên ngoài quá tốn kém và ít người am hiểu Vật lí THPT',
        '☐ Khác (ghi rõ): ....................................................',
      ],
      mappingNote: 'Khớp 04 rào cản cốt lõi tại Mục II.1 Bản thuyết minh',
    },
    {
      num: 'Câu 6',
      question:
        'Nếu Thầy/Cô từng dùng ChatGPT, Google Dịch hoặc app học tiếng Anh phổ thông (như ELSA, Duolingo) để chuẩn bị bài dạy Vật lí song ngữ, Thầy/Cô thấy hạn chế lớn nhất là gì?',
      googleFormType: 'Hộp kiểm chọn nhiều (Checkboxes)',
      options: [
        '☐ Phải tự viết câu lệnh (prompt) thủ công, mất thời gian chỉnh lại định dạng bảng 2 cột Công văn 5512',
        '☐ Hay dịch nhầm các cặp từ Vật lí dễ lẫn (distance/displacement, speed/velocity, mass/weight...)',
        '☐ Không có sẵn cách đọc công thức 2 lớp (đọc toán học & diễn giải ý nghĩa Vật lí) và đồ thị mô phỏng',
        '☐ App học tiếng Anh chỉ dạy giao tiếp đời thường và chấm khắt khe kiểu giọng bản xứ',
        '☐ Chưa từng dùng các công cụ trên để soạn bài song ngữ',
      ],
      mappingNote: 'Củng cố Bảng so sánh đối thủ cạnh tranh (Mục II.3 & Hỏi–đáp BGK)',
    },
    {
      num: 'Câu 7',
      question:
        'Nếu có một nền tảng web chuyên biệt cho Vật lí THPT (chuyển giáo án sang 2 cột Việt–Anh chuẩn 5512, luyện phản xạ 5 khu khép kín kèm mô phỏng tự sinh theo bài, chế độ ôn 3–10 phút giờ ra chơi) kết hợp học sinh THPT IELTS 7.0–8.0 đồng hành tập giảng Zoom 1-1 (giáo viên giữ toàn quyền chuyên môn Vật lí), Thầy/Cô có sẵn sàng trải nghiệm không?',
      googleFormType: 'Trắc nghiệm chọn 1 (Multiple choice)',
      options: [
        '○ Rất sẵn sàng sử dụng ngay cho các tiết dạy song ngữ / STEM sắp tới',
        '○ Sẵn sàng dùng thử trải nghiệm trước rồi cân nhắc dùng lâu dài',
        '○ Còn phân vân (cần xem thử độ chính xác thực tế của sản phẩm)',
        '○ Không có nhu cầu',
      ],
      mappingNote: 'Điền dòng 3 Bảng Phụ lục 1 (Cộng 2 mức đầu = % GV sẵn sàng sử dụng)',
    },
    {
      num: 'Câu 8',
      question:
        'Nếu nền tảng giúp rút ngắn hơn một nửa thời gian soạn bài song ngữ và hỗ trợ luyện nói không giới hạn, mức chi phí nào Thầy/Cô thấy phù hợp để sử dụng lâu dài?',
      googleFormType: 'Trắc nghiệm chọn 1 (Multiple choice)',
      options: [
        '○ Sẵn sàng mua gói cá nhân khoảng 200.000đ – 250.000đ / năm (~21.000đ/tháng)',
        '○ Đề xuất Tổ bộ môn / Nhà trường mua gói B2B khoảng 50.000đ / tài khoản / tháng',
        '○ Sẵn sàng trả thêm 70.000đ – 90.000đ / buổi 30 phút tập giảng Zoom 1-1 khi có tiết thao giảng/chuyên đề',
        '○ Chỉ sử dụng phiên bản Miễn phí (FREE)',
      ],
      mappingNote: 'Điền dòng 4 Bảng Phụ lục 1 (Mức sẵn sàng chi trả & kiểm chứng giá PRO/B2B)',
    },
    {
      num: 'Câu 9',
      question:
        'Thầy/Cô có góp ý thêm tính năng nào cần thiết nhất cho giáo viên Vật lí? (Nếu muốn nhận link dùng thử miễn phí PHY-ENGLISH, Thầy/Cô vui lòng để lại Email hoặc Zalo)',
      googleFormType: 'Đoạn văn dài (Paragraph)',
      required: false,
      options: ['[Ô trả lời dài — Không bắt buộc]'],
      mappingNote: 'Thu nhận góp ý thật & danh sách GV mời tham gia Pilot Test',
    },
  ];

  const studentQuestions: FormQuestion[] = [
    {
      num: 'Câu 1',
      question: 'Bạn hiện đang học khối lớp nào và tại trường THPT nào?',
      googleFormType: 'Trắc nghiệm chọn 1 + Đoạn văn ngắn',
      options: [
        '○ Lớp 10    ○ Lớp 11    ○ Lớp 12',
        'Tên trường THPT: [Ô trả lời ngắn]',
      ],
      mappingNote: 'Thống kê cơ cấu mẫu học sinh khảo sát (Mục tiêu N = 100–150 HS)',
    },
    {
      num: 'Câu 2',
      question: 'Trình độ / chứng chỉ tiếng Anh hiện tại của bạn?',
      googleFormType: 'Trắc nghiệm chọn 1 (Multiple choice)',
      options: [
        '○ Chưa có chứng chỉ quốc tế / đang học tiếng Anh phổ thông',
        '○ IELTS 6.0 – 6.5 (hoặc tương đương B2)',
        '○ IELTS 7.0 – 8.5 (hoặc SAT ≥ 1400 / HSG Tiếng Anh cấp Quận–Thành phố)',
      ],
      mappingNote: 'Lọc riêng nhóm HS IELTS ≥ 7.0 để đo nguồn cung Trợ giảng ngược',
    },
    {
      num: 'Câu 3',
      question:
        'Bạn có mong muốn được học các tiết học hoặc chuyên đề Vật lí song ngữ (Anh – Việt) ngay tại trường THPT công lập để dễ tiếp cận tài liệu khoa học và du học/đại học quốc tế không?',
      googleFormType: 'Trắc nghiệm chọn 1 (Multiple choice)',
      options: [
        '○ Rất mong muốn',
        '○ Có mong muốn, miễn là thầy cô giảng chậm rãi, giải thích song ngữ dễ hiểu',
        '○ Bình thường',
        '○ Không mong muốn',
      ],
      mappingNote: 'Điền dòng 1 cột HS Bảng Phụ lục 1 (% HS muốn học Vật lí song ngữ)',
    },
    {
      num: 'Câu 4',
      question: 'Khi đọc tài liệu hoặc nghe giảng Vật lí bằng tiếng Anh, bạn gặp khó khăn nhất ở điểm nào?',
      googleFormType: 'Hộp kiểm chọn nhiều (Checkboxes)',
      options: [
        '☐ Thuật ngữ chuyên ngành Vật lí khó nhớ, dễ nhầm nghĩa với tiếng Anh thông thường',
        '☐ Chưa quen nghe đọc công thức, kí hiệu toán – lí và đơn vị SI bằng tiếng Anh',
        '☐ Ngại hỏi lại bằng tiếng Anh khi chưa hiểu bài',
        '☐ Thiếu mô phỏng trực quan gắn liền với lời giảng tiếng Anh',
      ],
      mappingNote: 'Bổ sung bối cảnh người thụ hưởng cuối (học sinh phổ thông đại trà)',
    },
    {
      num: 'Câu 5',
      question:
        '[Dành cho bạn có IELTS ≥ 7.0 hoặc năng lực tiếng Anh tốt] Bạn có sẵn sàng tham gia CLB Học sinh trợ giảng của dự án PHY-ENGLISH (hỗ trợ thầy cô Vật lí luyện phát âm và phản xạ qua Zoom tối đa 1–2 buổi/tuần, mỗi buổi 30 phút vào cuối tuần; nhận học bổng khuyến học 50.000đ/buổi + giấy chứng nhận hoạt động cộng đồng) không?',
      googleFormType: 'Trắc nghiệm chọn 1 (Multiple choice)',
      options: [
        '○ Rất sẵn sàng tham gia ngay khi CLB tuyển thành viên',
        '○ Sẵn sàng tham gia nếu lịch linh hoạt vào cuối tuần và không ảnh hưởng học chính khóa',
        '○ Cần tìm hiểu thêm / Hiện chưa thu xếp được thời gian',
        '○ Không thuộc nhóm IELTS ≥ 7.0 (bỏ qua câu này)',
      ],
      mappingNote: 'Điền dòng 3 cột HS Bảng Phụ lục 1 (% HS IELTS ≥ 7.0 sẵn sàng làm trợ giảng)',
    },
    {
      num: 'Câu 6',
      question:
        'Nếu sẵn sàng tham gia CLB Học sinh trợ giảng kế cận, bạn vui lòng để lại Họ tên, Lớp và SĐT/Email liên hệ (không bắt buộc):',
      googleFormType: 'Đoạn văn ngắn (Short answer)',
      required: false,
      options: ['[Ô trả lời ngắn — Bảo mật nội bộ CLB nhà trường]'],
      mappingNote: 'Tạo danh sách nguồn lực kế cận cho vòng thi & năm học tiếp theo',
    },
  ];

  const planTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Đợt khảo sát', 20),
          headerCell('Đối tượng & Cỡ mẫu mục tiêu', 26),
          headerCell('Kênh triển khai nhanh (5–7 ngày)', 30),
          headerCell('Phụ trách chính', 24),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Phiếu 01 (Form A)', 'Nhu cầu Giáo viên'], { bold: true, fill: LIGHT_SHADE }),
          bodyCell(['GV Vật lí THPT', 'Mục tiêu: N = 25 – 40 GV']),
          bodyCell([
            'Tổ Vật lí THPT Quang Trung – Đống Đa (8–12 GV) + nhờ cô Nguyễn Thị Huệ gửi link vào nhóm Zalo Tổ Vật lí cụm Đống Đa & cộng đồng GV Vật lí Hà Nội.',
          ]),
          bodyCell(['Lê Huy Phong &', 'Phạm Nam Khánh', '(Cô Huệ hỗ trợ kết nối)']),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Phiếu 02 (Form B)', 'Nhu cầu Học sinh & Nguồn trợ giảng'], {
            bold: true,
            fill: LIGHT_SHADE,
          }),
          bodyCell(['HS THPT khối 10–12', 'Mục tiêu: N = 100 – 150 HS', '(gồm 20–30 HS IELTS ≥ 7.0)']),
          bodyCell([
            'Gửi link Google Form vào nhóm lớp khối 10–11–12 và CLB Tiếng Anh trường/cụm Đống Đa (hoàn thành trong 1–2 ngày).',
          ]),
          bodyCell(['Nguyễn Nhã Thái An &', 'Lê Minh Anh']),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Phiếu 03 (Pilot)', 'Đo Trước–Sau dùng app thật'], {
            bold: true,
            fill: EMERALD_SHADE,
          }),
          bodyCell(['GV Vật lí dùng app thật', 'Mục tiêu: N = 5 – 8 GV', '(kèm 1–2 buổi Zoom 30p)']),
          bodyCell([
            'Mời GV nạp 01 giáo án thật vào PHY-ENGLISH, trải nghiệm Phòng luyện 5 khu, tự sinh mô phỏng theo bài và tập giảng Zoom 30p; ghi nhận giờ soạn & điểm tự tin trước–sau.',
          ]),
          bodyCell(['Cả 5 thành viên', '(Quang Minh & Minh Anh điều phối Zoom/ghi âm)']),
        ],
      }),
    ],
  });

  const pilotMetricsTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('STT', 7),
          headerCell('Giáo viên / Trường\n(hoặc Mã hóa GV01...)', 22),
          headerCell('Bài dạy thử nghiệm\n(Khối 10 / 11 / 12)', 21),
          headerCell('Thời gian soạn bài\nTrước → Sau (phút)', 16),
          headerCell('Độ tự tin đứng lớp\nTrước → Sau (1–10)', 16),
          headerCell('Đánh giá & Ghi chú\n(Zoom / App)', 18),
        ],
      }),
      ...[1, 2, 3, 4, 5, 6].map(
        (idx) =>
          new TableRow({
            children: [
              bodyCell([String(idx)], { align: AlignmentType.CENTER }),
              bodyCell(['............................']),
              bodyCell(['............................']),
              bodyCell(['...... → ...... phút'], { align: AlignmentType.CENTER }),
              bodyCell(['...... → ...... / 10'], { align: AlignmentType.CENTER }),
              bodyCell(['............................']),
            ],
          })
      ),
      new TableRow({
        children: [
          bodyCell(['TB'], { bold: true, align: AlignmentType.CENTER, fill: EMERALD_SHADE }),
          bodyCell(['TRUNG BÌNH CHUNG (N = ..... GV)'], { bold: true, fill: EMERALD_SHADE }),
          bodyCell(['Đủ 3 khối 10–11–12'], { fill: EMERALD_SHADE }),
          bodyCell(['...... → ...... phút\n(Giảm .....%)'], {
            bold: true,
            align: AlignmentType.CENTER,
            fill: EMERALD_SHADE,
          }),
          bodyCell(['...... → ...... / 10\n(Tăng +..... điểm)'], {
            bold: true,
            align: AlignmentType.CENTER,
            fill: EMERALD_SHADE,
          }),
          bodyCell(['Dán số liệu vào Mục II.2 & Video Cảnh 6'], { fill: EMERALD_SHADE }),
        ],
      }),
    ],
  });

  const marketPriceTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Dịch vụ / Công cụ đối chứng trên thị trường', 32),
          headerCell('Mức giá công khai tham khảo', 24),
          headerCell('Nguồn kiểm chứng (chụp ảnh web dán Phụ lục 5)', 24),
          headerCell('So sánh với PHY-ENGLISH', 20),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Gia sư tiếng Anh học thuật / giao tiếp 1-1 tại Hà Nội']),
          bodyCell(['250.000đ – 500.000đ / buổi (60p)']),
          bodyCell(['[Ghi tên trung tâm / nền tảng gia sư + ngày chụp ảnh]']),
          bodyCell(['Zoom 1-1 PHY-ENGLISH: 80.000đ/buổi 30p (rẻ hơn ~70%)'], { bold: true }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['ELSA Pro / ELSA Premium (luyện phát âm AI)']),
          bodyCell(['~1.200.000đ – 2.500.000đ / năm']),
          bodyCell(['elsaspeak.com (chụp bảng giá công khai + ngày chụp)']),
          bodyCell(['Gói PRO PHY-ENGLISH: 249.000đ/năm (rẻ hơn ~80%)'], { bold: true }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['ChatGPT Plus (AI đa năng)']),
          bodyCell(['20 USD / tháng (~500.000đ/tháng ≈ 6.000.000đ/năm)']),
          bodyCell(['openai.com/chatgpt/pricing (chụp ảnh + ngày chụp)']),
          bodyCell(['Gói PRO PHY-ENGLISH: ~20.750đ/tháng, chuyên biệt Vật lí'], { bold: true }),
        ],
      }),
    ],
  });

  return new Document({
    creator: 'PHY-ENGLISH Team – THPT Quang Trung – Đống Đa',
    title: 'Bộ 03 Phiếu Khảo Sát Thực Tế & Pilot Test – Dự án PHY-ENGLISH (SV_STARTUP IX)',
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 }, // A4
            margin: { top: 950, bottom: 950, left: 1150, right: 1000 },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  run('PHY-ENGLISH · Bộ 03 Phiếu Khảo Sát Thực Tế & Đo Thực Nghiệm Trước–Sau (SV_STARTUP IX)', {
                    italics: true,
                    size: 18,
                    color: MUTED_HEX,
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  run('Trường THPT Quang Trung – Đống Đa, Hà Nội  |  GVHD: ThS. Nguyễn Thị Huệ  |  Trang ', {
                    size: 18,
                    color: MUTED_HEX,
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: FONT,
                    size: 18,
                    color: MUTED_HEX,
                  }),
                ],
              }),
            ],
          }),
        },
        children: [
          // ==================================================================
          // TRANG 1: HƯỚNG DẪN TRIỂN KHAI & KẾ HOẠCH 5–7 NGÀY
          // ==================================================================
          sectionBanner(
            'BỘ 03 PHIẾU KHẢO SÁT THỰC TẾ & ĐO THỰC NGHIỆM (PILOT TEST)',
            'Chuẩn copy dán trực tiếp lên Google Forms & in giấy nộp minh chứng SV_STARTUP lần thứ IX'
          ),
          p('', { spaceAfter: 35 }),
          calloutBox(
            'HƯỚNG DẪN NHANH CHO NHÓM ĐỂ TẠO 3 GOOGLE FORMS TRONG 5 PHÚT & LƯU MINH CHỨNG CHUẨN BGK',
            [
              '1. Tạo đúng 03 biểu mẫu Google Forms riêng biệt theo nội dung ở các trang sau: Form A (Giáo viên Vật lí), Form B (Học sinh THPT) và Form C (Phiếu đo Trước–Sau cho GV dùng thử app PHY-ENGLISH).',
              '2. Bật chế độ thu thập dấu thời gian (Timestamp) tự động sang Google Sheets; KHÔNG cần bắt buộc nhập SĐT/email để thầy cô và học sinh thoải mái điền nhanh trong 1–2 phút.',
              '3. Chụp màn hình trực tiếp phần Biểu đồ tự động (Responses) của Google Forms có hiển thị rõ tổng số phản hồi (N) và mốc thời gian để dán vào Phụ lục 5 của Bản thuyết minh (tránh tự vẽ lại biểu đồ thiếu ảnh gốc).',
              '4. Nguyên tắc trung thực tuyệt đối: Giữ nguyên số liệu thật (ví dụ N = 31 GV, 80,6% gặp khó khăn) — Ban Giám khảo đánh giá rất cao số liệu thật có căn cứ kiểm chứng hơn số liệu ước lượng tròn trĩnh.',
            ],
            EMERALD_SHADE,
            ACCENT_HEX
          ),
          p('KẾ HOẠCH TRIỂN KHAI KHẢO SÁT GỌN TRONG 5–7 NGÀY (KHỚP 100% PHỤ LỤC 1 & PHỤ LỤC 5)', {
            bold: true,
            size: 24,
            color: PRIMARY_HEX,
            spaceBefore: 110,
            spaceAfter: 50,
          }),
          planTable,

          p('', { spaceBefore: 60, spaceAfter: 20 }),
          calloutBox(
            'MẪU TIN NHẮN ZALO MỜI THẦY/CÔ THỬ NGHIỆM (COPY DÁN GỬI TRỰC TIẾP)',
            [
              '“Kính chào thầy/cô! Nhóm học sinh Trường THPT Quang Trung – Đống Đa dưới sự hướng dẫn của cô Nguyễn Thị Huệ đang hoàn thiện ứng dụng web PHY-ENGLISH hỗ trợ giáo viên Vật lí soạn giáo án song ngữ và luyện nói đứng lớp cho cuộc thi SV_STARTUP. Rất mong thầy/cô dành 2 phút điền phiếu khảo sát và 15 phút dùng thử 1 bài trên link trải nghiệm nội bộ dưới đây để góp ý thực tế cho nhóm ạ:',
              '• Link khảo sát (2 phút): [Dán link Google Form A]',
              '• Link dùng thử ứng dụng: [Dán link Shared App URL PHY-ENGLISH]',
              '• Link nhận xét sau khi dùng thử: [Dán link Google Form C]',
              '(Lưu ý nhỏ: Đây là bản thử nghiệm nội bộ phục vụ cuộc thi SV_STARTUP của nhóm học sinh Trường THPT Quang Trung – Đống Đa, mong thầy/cô trải nghiệm, góp ý và chưa chuyển tiếp link rộng rãi ra ngoài. Nhóm xin trân trọng cảm ơn thầy/cô ạ!)”',
            ],
            SKY_SHADE,
            PRIMARY_HEX
          ),

          p('', { spaceBefore: 60, spaceAfter: 20 }),
          calloutBox(
            'LƯU Ý BẢO MẬT & ĐỒNG Ý SỬ DỤNG THÔNG TIN',
            [
              '• Mọi thông tin cá nhân (họ tên, email, SĐT nếu thầy cô/học sinh tự nguyện điền) chỉ phục vụ mục đích nghiên cứu, cải tiến ứng dụng PHY-ENGLISH và gửi tài khoản dùng thử.',
              '• Khi in phụ lục hồ sơ dự thi hoặc đưa nhận xét giáo viên lên video 3 phút, chỉ trích dẫn họ tên/hình ảnh của những thầy cô đã tích chọn "Đồng ý trích dẫn" trên Phiếu 03.',
            ],
            AMBER_SHADE,
            AMBER_HEX
          ),

          // ==================================================================
          // PHIẾU 01: GIÁO VIÊN VẬT LÍ THPT (GOOGLE FORM A)
          // ==================================================================
          new Paragraph({ children: [new PageBreak()] }),
          sectionBanner(
            'PHIẾU 01 (GOOGLE FORM A) — KHẢO SÁT NHU CẦU GIÁO VIÊN VẬT LÍ THPT',
            'Thời gian điền: ~2 phút  |  Mục tiêu: N = 25 – 40 GV  |  Copy trực tiếp từng câu lên Google Forms',
            PRIMARY_HEX
          ),
          p('', { spaceAfter: 20 }),
          calloutBox(
            'TIÊU ĐỀ & LỜI NGỎ (COPY DÁN VÀO PHẦN MÔ TẢ GOOGLE FORM A)',
            [
              'Tiêu đề Form: [PHY-ENGLISH] Khảo sát nhu cầu hỗ trợ giảng dạy Vật lí song ngữ cho Giáo viên THPT',
              'Lời ngỏ: Kính chào Quý Thầy/Cô! Nhóm học sinh Trường THPT Quang Trung – Đống Đa (Hà Nội) dưới sự hướng dẫn chuyên môn của ThS. Nguyễn Thị Huệ đang thực hiện dự án khởi nghiệp giáo dục PHY-ENGLISH (SV_STARTUP lần thứ IX) nhằm xây dựng công cụ hỗ trợ giáo viên Vật lí chuyển đổi giáo án song ngữ nhanh hơn và luyện phản xạ đứng lớp khép kín, tiện lợi. Rất mong Quý Thầy/Cô dành 2 phút chia sẻ ý kiến thực tế để nhóm hoàn thiện sản phẩm sát nhất với nhu cầu đứng lớp của thầy cô. Mọi thông tin đều được bảo mật và chỉ phục vụ nghiên cứu khoa học – giáo dục. Xin trân trọng cảm ơn Quý Thầy/Cô!',
            ],
            SKY_SHADE,
            PRIMARY_HEX
          ),
          ...teacherQuestions.flatMap((q) => renderQuestionBlock(q)),

          // ==================================================================
          // PHIẾU 02: HỌC SINH THPT & NGUỒN HỌC SINH TRỢ GIẢNG (GOOGLE FORM B)
          // ==================================================================
          new Paragraph({ children: [new PageBreak()] }),
          sectionBanner(
            'PHIẾU 02 (GOOGLE FORM B) — KHẢO SÁT HỌC SINH THPT & NGUỒN TRỢ GIẢNG NGƯỢC',
            'Thời gian điền: ~1 phút  |  Mục tiêu: N = 100 – 150 HS (gồm 20–30 HS IELTS ≥ 7.0)  |  Copy lên Google Forms',
            ACCENT_HEX
          ),
          p('', { spaceAfter: 20 }),
          calloutBox(
            'TIÊU ĐỀ & LỜI NGỎ (COPY DÁN VÀO PHẦN MÔ TẢ GOOGLE FORM B)',
            [
              'Tiêu đề Form: [PHY-ENGLISH] Khảo sát nhu cầu học Vật lí song ngữ & CLB Học sinh Trợ giảng THPT',
              'Lời ngỏ: Chào các bạn học sinh THPT! Dự án PHY-ENGLISH (Trường THPT Quang Trung – Đống Đa) đang khảo sát mong muốn tiếp cận các tiết học/chuyên đề Vật lí song ngữ của học sinh phổ thông, đồng thời tìm hiểu sự sẵn sàng của các bạn có nền tảng tiếng Anh tốt (IELTS ≥ 7.0 hoặc tương đương) tham gia CLB Học sinh Trợ giảng đồng hành cùng thầy cô. Phiếu chỉ mất khoảng 1 phút để hoàn thành. Cảm ơn các bạn rất nhiều!',
            ],
            EMERALD_SHADE,
            ACCENT_HEX
          ),
          ...studentQuestions.flatMap((q) => renderQuestionBlock(q)),

          // ==================================================================
          // PHIẾU 03: PHIẾU ĐO THỰC NGHIỆM TRƯỚC – SAU (PILOT TEST · N = 5–8 GV)
          // ==================================================================
          new Paragraph({ children: [new PageBreak()] }),
          sectionBanner(
            'PHIẾU 03 (PILOT TEST) — PHIẾU ĐÁNH GIÁ TRƯỚC & SAU KHI TRẢI NGHIỆM PHY-ENGLISH',
            'Dùng cho N = 5 – 8 giáo viên dùng app thật & tập giảng Zoom 30p (Có thể tạo Google Form C hoặc in giấy ký tay)',
            AMBER_HEX
          ),
          p('', { spaceAfter: 20 }),
          richP([
            run('Họ và tên Giáo viên (hoặc viết tắt/mã hóa): ', { bold: true }),
            run('.........................................................   ', { color: MUTED_HEX }),
            run('Đơn vị: ', { bold: true }),
            run('...............................................', { color: MUTED_HEX }),
          ]),
          richP([
            run('Bài dạy Vật lí chọn thử nghiệm trên app: ', { bold: true }),
            run('.........................................................   ', { color: MUTED_HEX }),
            run('Khối: ', { bold: true }),
            run('☐ 10   ☐ 11   ☐ 12'),
          ]),
          richP([
            run('Ngày trải nghiệm: ', { bold: true }),
            run('.... / .... / 202....   '),
            run('Hình thức: ', { bold: true }),
            run('☐ Tự dùng web PHY-ENGLISH    ☐ Có tham gia tập giảng Zoom 30p cùng HS trợ giảng'),
          ]),

          p('PHẦN A — ĐÁNH GIÁ TRƯỚC KHI DÙNG ỨNG DỤNG PHY-ENGLISH', {
            bold: true,
            size: 24,
            color: PRIMARY_HEX,
            spaceBefore: 90,
            spaceAfter: 30,
          }),
          p('1. Trước đây, để chuyển đổi và tự chuẩn bị 01 tiết giáo án Vật lí song ngữ tương đương, Thầy/Cô mất khoảng bao nhiêu phút?  ............... phút / tiết.'),
          p('2. Trước khi luyện trên PHY-ENGLISH, mức độ tự tin đứng lớp giảng tiết học này bằng tiếng Anh của Thầy/Cô là bao nhiêu điểm (khoanh tròn 1 số từ 1 – Rất ngại đến 10 – Rất tự tin)?'),
          p('      1      2      3      4      5      6      7      8      9      10', {
            bold: true,
            align: AlignmentType.CENTER,
            color: PRIMARY_HEX,
          }),
          p('3. Ghi lại 2–3 thuật ngữ, công thức hoặc câu chuyển ý Thầy/Cô thấy ngại phát âm nhất trước khi luyện:'),
          p('      ........................................................................................................................................................................'),

          p('PHẦN B — ĐÁNH GIÁ SAU KHI DÙNG PHY-ENGLISH (VÀ TẬP GIẢNG ZOOM 30 PHÚT NẾU CÓ)', {
            bold: true,
            size: 24,
            color: ACCENT_HEX,
            spaceBefore: 90,
            spaceAfter: 30,
          }),
          p('4. Sau khi dùng PHY-ENGLISH (chuyển giáo án 2 cột, luyện 5 khu khép kín & tự sinh mô phỏng theo bài), tổng thời gian chuẩn bị hoàn chỉnh tiết dạy còn bao nhiêu phút?  ............... phút / tiết.'),
          p('5. Sau khi trải nghiệm, mức độ tự tin đứng lớp giảng tiết học này bằng tiếng Anh của Thầy/Cô tăng lên mức nào (khoanh tròn từ 1 đến 10)?'),
          p('      1      2      3      4      5      6      7      8      9      10', {
            bold: true,
            align: AlignmentType.CENTER,
            color: ACCENT_HEX,
          }),
          p('6. Đánh giá chi tiết từng tính năng cốt lõi (tích chọn mức 1: Chưa tốt → 5: Rất hữu ích):'),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            rows: [
              new TableRow({
                tableHeader: true,
                children: [
                  headerCell('Tính năng trải nghiệm trên PHY-ENGLISH', 55),
                  headerCell('1', 9),
                  headerCell('2', 9),
                  headerCell('3', 9),
                  headerCell('4', 9),
                  headerCell('5', 9),
                ],
              }),
              ...[
                'Xưởng giáo án song ngữ 3 phần gọn (Giáo án 2 cột 5512, Phụ lục tra cứu, Kịch bản lời dẫn) & khóa đối chiếu thuật ngữ',
                'Phòng luyện phản xạ 5 khu khép kín & thu âm 1 chạm chấm điểm phát âm AI',
                'Mô phỏng đồ thị Vật lí tương tác tự sinh theo giáo án & giọng đọc mẫu AI chuẩn đơn vị SI',
                'Dịch nhanh 1 câu chuẩn đứng lớp, Sổ tay lỗi sai & Chế độ "Tôi sắp lên lớp" (3 · 5 · 10 phút)',
                'Buổi tập giảng Zoom 30p cùng Học sinh trợ giảng (thái độ lễ phép, góp ý sát thực tế)',
              ].map(
                (label) =>
                  new TableRow({
                    children: [
                      bodyCell([label], { size: 21 }),
                      bodyCell(['☐'], { align: AlignmentType.CENTER }),
                      bodyCell(['☐'], { align: AlignmentType.CENTER }),
                      bodyCell(['☐'], { align: AlignmentType.CENTER }),
                      bodyCell(['☐'], { align: AlignmentType.CENTER }),
                      bodyCell(['☐'], { align: AlignmentType.CENTER }),
                    ],
                  })
              ),
            ],
          }),
          p('7. Nhận xét thực tế ngắn gọn của Thầy/Cô (~15–25 từ — cảm nhận thật sau khi trải nghiệm):', {
            spaceBefore: 80,
          }),
          p('      “.......................................................................................................................................................................'),
          p('      ......................................................................................................................................................................”'),
          p('8. Xác nhận quyền trích dẫn minh chứng dự thi SV_STARTUP lần thứ IX:', { bold: true }),
          p('      ☐ Đồng ý cho nhóm trích dẫn nhận xét kèm họ tên & đơn vị công tác trong hồ sơ / video dự thi.'),
          p('      ☐ Đồng ý trích dẫn nhận xét dưới dạng ẩn danh (Ví dụ: “Cô N.T.H – GV Vật lí THPT tại Hà Nội”).'),
          p('      Hà Nội, ngày ..... tháng ..... năm 202....       Người trải nghiệm (Ký, ghi rõ họ tên): ............................................', {
            italics: true,
            size: 21,
            spaceBefore: 70,
          }),

          // ==================================================================
          // TRANG CUỐI: BẢNG TỔNG HỢP SỐ LIỆU PILOT & BẢNG ĐỐI CHỨNG GIÁ THỊ TRƯỜNG
          // ==================================================================
          new Paragraph({ children: [new PageBreak()] }),
          sectionBanner(
            'PHỤ LỤC TỔNG HỢP — BẢNG GHI KẾT QUẢ PILOT & ĐỐI CHỨNG GIÁ THỊ TRƯỜNG',
            'Dành cho Lê Huy Phong tổng hợp sau 5–7 ngày khảo sát để điền thẳng vào Phụ lục 1 & Phụ lục 5 Bản thuyết minh',
            PRIMARY_HEX
          ),
          p('1. BẢNG TỔNG HỢP KẾT QUẢ THỬ NGHIỆM TRƯỚC – SAU (PILOT TEST)', {
            bold: true,
            size: 24,
            color: PRIMARY_HEX,
            spaceBefore: 90,
            spaceAfter: 45,
          }),
          pilotMetricsTable,

          p('2. BẢNG KHẢO SÁT GIÁ THỊ TRƯỜNG ĐỐI CHỨNG (DÁN KÈM ẢNH CHỤP WEB VÀO PHỤ LỤC 5)', {
            bold: true,
            size: 24,
            color: PRIMARY_HEX,
            spaceBefore: 130,
            spaceAfter: 45,
          }),
          marketPriceTable,

          p('', { spaceBefore: 80 }),
          calloutBox(
            'CHECKLIST 4 BƯỚC CHỐT HỒ SƠ KHẢO SÁT TRƯỚC KHI NỘP',
            [
              '☐ Đã xuất đủ biểu đồ tự động từ Google Forms A (GV Vật lí, N ≥ 25) & Form B (HS THPT, N ≥ 100) kèm ảnh chụp màn hình rõ số N.',
              '☐ Đã điền đủ 4 dòng số liệu thật vào Bảng Phụ lục 1 trong Bản thuyết minh và đổi toàn bộ chữ màu đỏ sang màu đen.',
              '☐ Đã có ít nhất 05 Phiếu Pilot Test Trước–Sau có số phút soạn bài, điểm tự tin và 02–03 câu nhận xét thật kèm sự đồng ý trích dẫn.',
              '☐ Đã chụp đủ 03 ảnh bảng giá công khai thị trường (Gia sư 1-1, ELSA, ChatGPT Plus) để chứng minh nhận định tiết kiệm 70–80% chi phí.',
            ],
            EMERALD_SHADE,
            ACCENT_HEX
          ),
        ],
      },
    ],
  });
}
