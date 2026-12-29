import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  SectionType,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';

const FONT = 'Times New Roman';
const PRIMARY_HEX = '164E78';
const DARK_HEX = '111827';
const MUTED_HEX = '475569';
const BORDER_HEX = 'CBD5E1';
const LIGHT_SHADE = 'F1F5F9';
const WARN_BG = 'FFFBEB';
const WARN_BORDER = 'D97706';
const RED_HEX = 'B91C1C';

const A4_PAGE_SIZE = { width: 11906, height: 16838 };
const PAGE_MARGINS = { top: 850, bottom: 850, left: 1180, right: 850 };

const THIN_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
  left: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
  right: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
};

const NONE_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

function run(
  text: string,
  opts?: { bold?: boolean; italics?: boolean; size?: number; color?: string }
): TextRun {
  return new TextRun({
    text,
    font: FONT,
    size: opts?.size ?? 26, // 13pt readable & clean for appendix tables/forms
    bold: opts?.bold,
    italics: opts?.italics,
    color: opts?.color ?? DARK_HEX,
  });
}

function redRun(text: string, opts?: { bold?: boolean; italics?: boolean; size?: number }): TextRun {
  return run(text, {
    bold: opts?.bold ?? true,
    italics: opts?.italics,
    size: opts?.size ?? 24,
    color: RED_HEX,
  });
}

function p(
  content: string | TextRun[],
  opts?: {
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceBefore?: number;
    spaceAfter?: number;
    bold?: boolean;
    italics?: boolean;
    size?: number;
    color?: string;
    line?: number;
    keepNext?: boolean;
  }
): Paragraph {
  const children =
    typeof content === 'string'
      ? [
          run(content, {
            bold: opts?.bold,
            italics: opts?.italics,
            size: opts?.size ?? 26,
            color: opts?.color,
          }),
        ]
      : content;

  return new Paragraph({
    alignment: opts?.align ?? AlignmentType.JUSTIFIED,
    spacing: {
      before: opts?.spaceBefore ?? 24,
      after: opts?.spaceAfter ?? 50,
      line: opts?.line ?? 260,
    },
    keepNext: opts?.keepNext,
    children,
  });
}

function bullet(leadBold: string, body: string | TextRun[], size = 25): Paragraph {
  const tail = typeof body === 'string' ? [run(body, { size })] : body;
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { before: 16, after: 36, line: 255 },
    indent: { left: 260, hanging: 170 },
    children: [run('– ', { bold: true, size }), run(leadBold, { bold: true, size }), ...tail],
  });
}

function appendixTitle(text: string, pageBreakBefore = false): Paragraph {
  return new Paragraph({
    pageBreakBefore,
    spacing: { before: pageBreakBefore ? 0 : 120, after: 55 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 10, color: PRIMARY_HEX } },
    keepNext: true,
    children: [run(text, { bold: true, size: 28, color: PRIMARY_HEX })],
  });
}

function mcHeading(code: string, title: string, owner: string): Paragraph {
  return new Paragraph({
    spacing: { before: 90, after: 40 },
    keepNext: true,
    children: [
      run(`[${code}] `, { bold: true, size: 26, color: PRIMARY_HEX }),
      run(title, { bold: true, size: 26, color: DARK_HEX }),
      run(` (${owner})`, { italics: true, size: 23, color: MUTED_HEX }),
    ],
  });
}

function headerCell(text: string, widthPct: number, size = 22): TableCell {
  return new TableCell({
    width: { size: widthPct, type: WidthType.PERCENTAGE },
    shading: { type: ShadingType.CLEAR, fill: PRIMARY_HEX, color: 'auto' },
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 45, bottom: 45, left: 65, right: 65 },
    borders: THIN_BORDERS,
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 10, after: 10, line: 220 },
        children: [run(text, { bold: true, size, color: 'FFFFFF' })],
      }),
    ],
  });
}

function bodyCell(
  lines: Array<string | TextRun[]>,
  opts?: {
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    bold?: boolean;
    size?: number;
    shadeFill?: string;
    color?: string;
    widthPct?: number;
  }
): TableCell {
  const fontSize = opts?.size ?? 22;
  return new TableCell({
    width: opts?.widthPct ? { size: opts.widthPct, type: WidthType.PERCENTAGE } : undefined,
    shading: opts?.shadeFill
      ? { type: ShadingType.CLEAR, fill: opts.shadeFill, color: 'auto' }
      : undefined,
    verticalAlign: VerticalAlign.TOP,
    margins: { top: 40, bottom: 40, left: 65, right: 65 },
    borders: THIN_BORDERS,
    children: lines.map((line) => {
      const children =
        typeof line === 'string'
          ? [run(line, { bold: opts?.bold, size: fontSize, color: opts?.color })]
          : line;
      return new Paragraph({
        alignment: opts?.align ?? AlignmentType.LEFT,
        spacing: { before: 8, after: 14, line: 225 },
        children,
      });
    }),
  });
}

function photoFrame(code: string, title: string, guidance: string): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, fill: 'F8FAFC', color: 'auto' },
            margins: { top: 140, bottom: 140, left: 140, right: 140 },
            borders: {
              top: { style: BorderStyle.DASHED, size: 6, color: PRIMARY_HEX },
              bottom: { style: BorderStyle.DASHED, size: 6, color: PRIMARY_HEX },
              left: { style: BorderStyle.DASHED, size: 6, color: PRIMARY_HEX },
              right: { style: BorderStyle.DASHED, size: 6, color: PRIMARY_HEX },
            },
            children: [
              p(
                [
                  run(`${code} – `, { bold: true, size: 23, color: PRIMARY_HEX }),
                  redRun(title, { bold: true, size: 23 }),
                ],
                { align: AlignmentType.CENTER, spaceBefore: 10, spaceAfter: 30 }
              ),
              p(guidance, {
                align: AlignmentType.CENTER,
                italics: true,
                size: 21,
                color: MUTED_HEX,
                spaceBefore: 0,
                spaceAfter: 10,
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

function calloutNote(title: string, bodyParagraphs: Paragraph[]): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, fill: WARN_BG, color: 'auto' },
            margins: { top: 65, bottom: 65, left: 110, right: 100 },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 4, color: WARN_BORDER },
              bottom: { style: BorderStyle.SINGLE, size: 4, color: WARN_BORDER },
              left: { style: BorderStyle.SINGLE, size: 18, color: WARN_BORDER },
              right: { style: BorderStyle.SINGLE, size: 4, color: WARN_BORDER },
            },
            children: [
              p(title, {
                bold: true,
                size: 23,
                color: WARN_BORDER,
                spaceBefore: 0,
                spaceAfter: 24,
              }),
              ...bodyParagraphs,
            ],
          }),
        ],
      }),
    ],
  });
}

export function buildEvidencePackDocument(): Document {
  // BẢNG MỤC LỤC & BẢN ĐỒ VỊ TRÍ 12 MINH CHỨNG (MC-01 -> MC-12)
  const indexMapTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Mã & Phụ lục', 14, 21),
          headerCell('Tên minh chứng & Nội dung chính', 40, 21),
          headerCell('Đối chiếu trong Bản thuyết minh', 26, 21),
          headerCell('Người phụ trách (12A1)', 20, 21),
        ],
      }),
      ...[
        [
          'MC-01\n(PL1)',
          'Mẫu phiếu khảo sát & Bảng tổng hợp kết quả khảo sát GV Vật lí và học sinh THPT',
          'Trang 1 (bảng thành viên); Mục II.1 (Tính cần thiết)',
          'Lê Huy Phong',
        ],
        [
          'MC-02\n(PL2)',
          'Bảng chi phí duy trì web hàng tháng (2,4tr) & Lịch trực tối đa 40 buổi Zoom/tháng',
          'Trang 1; Mục I (BMC); Mục II.4 & II.5',
          'Lê Huy Phong',
        ],
        [
          'MC-03\n(PL3)',
          'Bảng dự tính Thu – Chi – Tiền dư 12 tháng đầu & Quỹ 10 suất Pro vùng khó khăn',
          'Trang 1; Mục II.5 (Mô hình kinh doanh) & II.6',
          'Lê Huy Phong',
        ],
        [
          'MC-04\n(PL4)',
          'Bảng bấm giờ & So sánh thực tế Trước – Sau trên 03 bài lớp 10–11–12',
          'Trang 1; Mục II.2 & II.3 (Điểm mới)',
          'Trần Hà Quang Minh',
        ],
        [
          'MC-05\n(PL4)',
          'Bảng kiểm 12 đầu việc tự kiểm tra sản phẩm trước vòng Quốc gia',
          'Mục II.3 (4 điểm mới) & II.7 (Tháng 1–3)',
          'Trần Hà Quang Minh & cả nhóm',
        ],
        [
          'MC-06\n(PL5)',
          'Ảnh chụp màn hình web chạy thật (phy-english-1.ai.studio) & Mã QR đã quét 4G',
          'Trang 2 (Mức độ hoàn thiện); Mục II.2',
          'Phạm Nam Khánh & cả nhóm',
        ],
        [
          'MC-07\n(PL5)',
          'Nhật ký họp nhóm, Sơ đồ 5 khu luyện nói & Phiếu rà đúng kiến thức Vật lí (Bước 1)',
          'Trang 1 (Thành viên 1 – Trưởng nhóm)',
          'Phạm Nam Khánh',
        ],
        [
          'MC-08\n(PL5)',
          'Bảng theo dõi Bộ bài mẫu 10–12, Bảng rà ngữ cảnh 2 cột & Mẫu câu chữa cháy (Bước 2)',
          'Trang 1 (Thành viên 2 – Soạn tiếng Anh)',
          'Nguyễn Nhã Thái An',
        ],
        [
          'MC-09\n(PL5)',
          'Danh sách từ Vật lí dễ đọc nhầm, Bảng 5 tiêu chí Sổ lỗi sai & Phiếu góp ý phát âm (Bước 3)',
          'Trang 1 (Thành viên 3 – Phát âm)',
          'Lê Minh Anh',
        ],
        [
          'MC-10\n(PL5)',
          'Bộ câu hỏi bất ngờ của học sinh trên lớp & Biên bản + Ảnh buổi tập giảng Zoom 1-1 (Bước 4)',
          'Trang 1 (Thành viên 4 – Phản xạ & Zoom)',
          'Trần Hà Quang Minh',
        ],
        [
          'MC-11\n(PL5)',
          'Bảng quy ước đọc công thức, chữ cái Hy Lạp & đơn vị đo SI (Bước 5)',
          'Trang 1 (Thành viên 5 – Công thức SI); Mục II.2.b',
          'Lê Huy Phong',
        ],
        [
          'MC-12\n(PL5)',
          'Phiếu nhận xét thầy cô dùng thử, Xác nhận Tổ Vật lí/BGH, Giấy đồng ý phụ huynh & Link Drive',
          'Trang 1; Mục II.2, II.4 & Thể lệ (Phụ lục 04)',
          'Cô ThS. Nguyễn Thị Huệ & cả nhóm',
        ],
      ].map(
        ([code, name, ref, owner]) =>
          new TableRow({
            children: [
              bodyCell(code.split('\n'), {
                align: AlignmentType.CENTER,
                bold: true,
                size: 21,
                color: PRIMARY_HEX,
                shadeFill: LIGHT_SHADE,
              }),
              bodyCell([name], { size: 21 }),
              bodyCell([ref], { size: 21 }),
              bodyCell([owner], { size: 21, bold: true }),
            ],
          })
      ),
    ],
  });

  // MC-01: KHẢO SÁT NHU CẦU
  const surveyTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Nội dung khảo sát tại Trường THPT Quang Trung – Đống Đa & trường lân cận', 50, 22),
          headerCell('Giáo viên Vật lí (N = [điền N])', 25, 22),
          headerCell('Học sinh THPT (N = [điền N])', 25, 22),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['1. Tỷ lệ thấy khó khi đọc từ Vật lí dài, công thức & chữ cái Hy Lạp'], { size: 22 }),
          bodyCell([[redRun('[Điền %]%', { size: 22 })]], { align: AlignmentType.CENTER }),
          bodyCell([[redRun('[Điền %]%', { size: 22 }), run(' muốn học Vật lí song ngữ', { size: 22 })]], {
            align: AlignmentType.CENTER,
          }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['2. Thời gian trung bình tự soạn 01 bài giáo án song ngữ khi chưa có web'], { size: 22 }),
          bodyCell([[redRun('[Điền số] phút/bài', { size: 22 })]], { align: AlignmentType.CENTER }),
          bodyCell(['—'], { align: AlignmentType.CENTER, size: 22 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['3. Tỷ lệ sẵn sàng dùng thử web có AI đọc mẫu & học sinh trợ giảng Zoom'], { size: 22 }),
          bodyCell([[redRun('[Điền %]%', { size: 22 })]], { align: AlignmentType.CENTER }),
          bodyCell([[redRun('[Điền %]%', { size: 22 }), run(' HS IELTS ≥7.0 muốn tham gia', { size: 22 })]], {
            align: AlignmentType.CENTER,
          }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['4. Mức phí thấy hợp lí cho gói cá nhân / gói Tổ Vật lí dùng chung'], { size: 22 }),
          bodyCell([[redRun('[Điền mức phí & % đồng ý]', { size: 22 })]], { align: AlignmentType.CENTER }),
          bodyCell(['—'], { align: AlignmentType.CENTER, size: 22 }),
        ],
      }),
    ],
  });

  // MC-02A: CHI PHÍ DUY TRÌ HÀNG THÁNG
  const fixedCostTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Khoản tiền duy trì hàng tháng (khi mở rộng)', 48, 22),
          headerCell('Dự tính / tháng', 20, 22),
          headerCell('Mục đích sử dụng', 32, 22),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tên miền, chứng chỉ bảo mật SSL & email thông báo'], { size: 22 }),
          bodyCell(['150.000đ'], { align: AlignmentType.RIGHT, size: 22 }),
          bodyCell(['Giữ địa chỉ web ổn định, an toàn'], { size: 22 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Máy chủ web, cơ sở dữ liệu đám mây & sao lưu tự động'], { size: 22 }),
          bodyCell(['850.000đ'], { align: AlignmentType.RIGHT, size: 22 }),
          bodyCell(['Lưu giáo án riêng tư & Kho dùng chung'], { size: 22 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tài khoản Zoom Pro & công cụ xếp lịch tập giảng'], { size: 22 }),
          bodyCell(['450.000đ'], { align: AlignmentType.RIGHT, size: 22 }),
          bodyCell(['Tập giảng 30–45p không bị ngắt giờ'], { size: 22 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Giới thiệu cụm trường, hướng dẫn cộng tác viên & sửa lỗi web'], { size: 22 }),
          bodyCell(['950.000đ'], { align: AlignmentType.RIGHT, size: 22 }),
          bodyCell(['Buổi chia sẻ mẫu & giấy chứng nhận'], { size: 22 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['TỔNG TIỀN DUY TRÌ HÀNG THÁNG'], {
            bold: true,
            size: 22,
            shadeFill: LIGHT_SHADE,
            color: PRIMARY_HEX,
          }),
          bodyCell(['2.400.000đ'], {
            align: AlignmentType.RIGHT,
            bold: true,
            size: 22,
            shadeFill: LIGHT_SHADE,
            color: PRIMARY_HEX,
          }),
          bodyCell(['Cả năm là 28.800.000đ'], { bold: true, size: 22, shadeFill: LIGHT_SHADE }),
        ],
      }),
    ],
  });

  // MC-02B: LỊCH TRỰC 5 HỌC SINH
  const mentorScheduleTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Thành viên (Lớp 12A1)', 24, 22),
          headerCell('Khung giờ trực Zoom dự kiến', 30, 22),
          headerCell('Giới hạn buổi/tuần', 18, 22),
          headerCell('Thế mạnh đồng hành cùng thầy cô', 28, 22),
        ],
      }),
      ...[
        ['Phạm Nam Khánh (IELTS 7.0 · HSG Lí)', 'Tối Thứ 6 & Sáng Chủ nhật', 'Tối đa 2 buổi (8b/th)', 'Chuyên môn Vật lí & mô phỏng đồ thị'],
        ['Nguyễn Nhã Thái An (IELTS 8.0)', 'Tối Thứ 7 & Chiều Chủ nhật', 'Tối đa 2 buổi (8b/th)', 'Diễn đạt tự nhiên & sửa giáo án 2 cột'],
        ['Lê Minh Anh (IELTS 7.5)', 'Tối Thứ 5 & Sáng Thứ 7', 'Tối đa 2 buổi (8b/th)', 'Sửa phát âm, trọng âm & ngữ điệu'],
        ['Trần Hà Quang Minh (IELTS 7.5)', 'Tối Thứ 6 & Tối Chủ nhật', 'Tối đa 2 buổi (8b/th)', 'Đóng vai học sinh hỏi bất ngờ trên lớp'],
        ['Lê Huy Phong (IELTS 7.0 · SAT 1510)', 'Chiều Thứ 7 & Tối Chủ nhật', 'Tối đa 2 buổi (8b/th)', 'Đọc công thức, chữ Hy Lạp & đơn vị SI'],
      ].map(
        ([name, slot, cap, strength]) =>
          new TableRow({
            children: [
              bodyCell([name], { bold: true, size: 21 }),
              bodyCell([slot], { size: 21 }),
              bodyCell([cap], { align: AlignmentType.CENTER, size: 21 }),
              bodyCell([strength], { size: 21 }),
            ],
          })
      ),
      new TableRow({
        children: [
          bodyCell(['TỔNG CÔNG SUẤT 05 BẠN'], {
            bold: true,
            size: 21,
            shadeFill: LIGHT_SHADE,
            color: PRIMARY_HEX,
          }),
          bodyCell(['Thù lao 50.000đ/buổi 30p (đổi ca khi ôn thi)'], {
            bold: true,
            size: 21,
            shadeFill: LIGHT_SHADE,
          }),
          bodyCell(['40 buổi/tháng'], {
            align: AlignmentType.CENTER,
            bold: true,
            size: 21,
            shadeFill: LIGHT_SHADE,
            color: PRIMARY_HEX,
          }),
          bodyCell(['27 buổi có phí + 10 buổi vùng khó + 3 buổi dự phòng'], {
            bold: true,
            size: 21,
            shadeFill: LIGHT_SHADE,
          }),
        ],
      }),
    ],
  });

  // MC-03: DÒNG TIỀN 12 THÁNG ĐẦU
  const cashflowTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Giai đoạn', 18, 21),
          headerCell('Quy mô dự kiến / tháng', 25, 21),
          headerCell('Tiền thu', 14, 21),
          headerCell('Tổng chi', 14, 21),
          headerCell('Dư / (Bù lỗ)', 14, 21),
          headerCell('Đóng góp cộng đồng', 15, 21),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tháng 1–3\n(Dùng thử)'], { bold: true, size: 21 }),
          bodyCell(['01 trường dùng thử miễn phí'], { size: 21 }),
          bodyCell(['0đ'], { align: AlignmentType.RIGHT, size: 21 }),
          bodyCell(['2.700.000đ'], { align: AlignmentType.RIGHT, size: 21 }),
          bodyCell(['(2.700.000đ)'], { align: AlignmentType.RIGHT, size: 21 }),
          bodyCell(['~10 GV dùng thử; ~1.200 HS'], { size: 21 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tháng 4–6\n(Cụm Đống Đa)'], { bold: true, size: 21 }),
          bodyCell(['TB 4 trường + 20 PRO + 4 PRO+ (Tháng 6 hòa vốn)'], { size: 21 }),
          bodyCell(['9.393.000đ'], { align: AlignmentType.RIGHT, size: 21 }),
          bodyCell(['10.878.000đ'], { align: AlignmentType.RIGHT, size: 21 }),
          bodyCell(['(1.485.000đ)'], { align: AlignmentType.RIGHT, size: 21 }),
          bodyCell(['Trao 10 suất Pro vùng khó khăn'], { size: 21 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tháng 7–12\n(Hà Nội & tỉnh)'], { bold: true, size: 21 }),
          bodyCell(['15 trường + 60 PRO + 6 PRO+'], { size: 21 }),
          bodyCell(['58.914.000đ'], { align: AlignmentType.RIGHT, size: 21 }),
          bodyCell(['34.884.000đ'], { align: AlignmentType.RIGHT, size: 21 }),
          bodyCell(['+24.030.000đ'], { align: AlignmentType.RIGHT, bold: true, size: 21, color: PRIMARY_HEX }),
          bodyCell(['Giữ đều 10 suất Pro (~1.200 HS)'], { size: 21 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['CẢ NĂM 1'], { bold: true, size: 21, shadeFill: LIGHT_SHADE, color: PRIMARY_HEX }),
          bodyCell(['Vốn góp 5tr đủ bù 6 tháng đầu (4,185tr)'], { bold: true, size: 21, shadeFill: LIGHT_SHADE }),
          bodyCell(['68.307.000đ'], { align: AlignmentType.RIGHT, bold: true, size: 21, shadeFill: LIGHT_SHADE, color: PRIMARY_HEX }),
          bodyCell(['48.462.000đ'], { align: AlignmentType.RIGHT, bold: true, size: 21, shadeFill: LIGHT_SHADE }),
          bodyCell(['+19.845.000đ'], { align: AlignmentType.RIGHT, bold: true, size: 21, shadeFill: LIGHT_SHADE, color: PRIMARY_HEX }),
          bodyCell(['Hoàn vốn 5tr & mở rộng Hóa, Sinh'], { bold: true, size: 21, shadeFill: LIGHT_SHADE }),
        ],
      }),
    ],
  });

  // MC-04: BẢNG BẤM GIỜ & SO SÁNH 03 BÀI LỚP 10–11–12
  const benchmarkLessonsTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Khối lớp', 10, 21),
          headerCell('Bài học chạy thử', 22, 21),
          headerCell('Thời gian soạn (Trước → Sau)', 20, 21),
          headerCell('Tốc độ tải web (4G / Wi-Fi)', 18, 21),
          headerCell('Nhận xét của GV Vật lí & GV Tiếng Anh', 30, 21),
        ],
      }),
      ...[
        ['Lớp 10', 'Định luật II Newton / Sự rơi tự do\n(F = m·a, đồ thị v–t/s–t)'],
        ['Lớp 11', 'Dao động điều hòa\n(x = A·cos(ωt + φ), chữ ω, φ)'],
        ['Lớp 12', 'Cảm ứng điện từ\n(Định luật Faraday–Lenz, từ thông Φ)'],
      ].map(
        ([grade, lesson]) =>
          new TableRow({
            children: [
              bodyCell([grade], { align: AlignmentType.CENTER, bold: true, size: 21 }),
              bodyCell(lesson.split('\n'), { size: 21 }),
              bodyCell([[redRun('[...] phút → [...] phút', { size: 21 })]], { align: AlignmentType.CENTER }),
              bodyCell([[redRun('[...] giây / [...] giây', { size: 21 })]], { align: AlignmentType.CENTER }),
              bodyCell([[redRun('[Ghi 1–2 câu góp ý thật của thầy cô]', { size: 21 })]]),
            ],
          })
      ),
    ],
  });

  // MC-05: 12 ĐẦU VIỆC TỰ KIỂM TRA
  const checklist12Table = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('STT', 7, 21),
          headerCell('12 đầu việc nhóm tự kiểm tra thực tế', 58, 21),
          headerCell('Trạng thái & Ghi chú minh chứng', 35, 21),
        ],
      }),
      ...[
        'Chụp ảnh màn hình thật của các công cụ so sánh (STEM English, AI-PhysicsBook, ELSA, ChatGPT)',
        'Ghi lại bảng giá và giới hạn bản miễn phí của từng công cụ để đối chiếu',
        'Đưa cùng 01 giáo án Vật lí tiếng Việt vào các công cụ để so sánh chất lượng 2 cột',
        'Kiểm tra độ chính xác của 30 thuật ngữ Vật lí trọng tâm lớp 10–11–12',
        'Kiểm tra cách hiển thị và đọc mẫu 20 công thức, chữ Hy Lạp & đơn vị đo SI',
        'Thử 10 tình huống học sinh đặt câu hỏi bất ngờ / hiểu nhầm kiến thức trên lớp',
        'Bấm giờ tốc độ web trên 4G/Wi-Fi và thời gian chuẩn bị bài trước–sau của thầy cô',
        'Nhờ giáo viên Vật lí kiểm tra độc lập để bảo đảm không sai bản chất khoa học',
        'Nhờ giáo viên Tiếng Anh nghe góp ý về phát âm, trọng âm và độ tự nhiên lời giảng',
        'So sánh thầy cô chỉ tự luyện với AI và thầy cô có thêm buổi tập giảng Zoom cùng HS',
        'Thu thập phiếu hài lòng và mức phí thầy cô / tổ bộ môn thấy hợp lí',
        'Tổng hợp ảnh chụp, bảng số liệu thật và hoàn thiện hồ sơ nộp thi',
      ].map(
        (task, i) =>
          new TableRow({
            children: [
              bodyCell([String(i + 1)], { align: AlignmentType.CENTER, size: 21 }),
              bodyCell([task], { size: 21 }),
              bodyCell([[redRun('☐ Đã xong / [Ngày & tệp lưu]', { size: 21 })]]),
            ],
          })
      ),
    ],
  });

  // MC-07: PHẠM NAM KHÁNH – NHẬT KÝ HỌP & PHIẾU RÀ VẬT LÍ (BƯỚC 1)
  const mc07Table = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Buổi / Ngày', 16, 21),
          headerCell('Bài mẫu / Tính năng đã rà soát', 28, 21),
          headerCell('Lỗi kiến thức Vật lí / logic phát hiện', 28, 21),
          headerCell('Cách chỉnh sửa & Xác nhận', 28, 21),
        ],
      }),
      new TableRow({
        children: [
          bodyCell([[run('Buổi 1\n', { bold: true, size: 21 }), redRun('[ngày/tháng]', { size: 21 })]]),
          bodyCell(['Thiết kế luồng 5 khu luyện nói & yêu cầu tự tạo đồ thị theo bài (v–t, s–t, x–t)'], { size: 21 }),
          bodyCell(['Ban đầu đồ thị chưa gắn với dữ kiện từng bài thầy cô tải lên'], { size: 21 }),
          bodyCell(['Viết câu lệnh yêu cầu AI sinh mô phỏng theo đúng bài học; đã kiểm thử lại'], { size: 21 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell([[run('Buổi 2\n', { bold: true, size: 21 }), redRun('[ngày/tháng]', { size: 21 })]]),
          bodyCell(['Bài mẫu Lớp 10: Định luật II Newton / Sự rơi tự do'], { size: 21 }),
          bodyCell([[redRun('[Ghi 1–2 lỗi kiến thức / kí hiệu đã phát hiện]', { size: 21 })]]),
          bodyCell([[redRun('[Đã sửa & cô Huệ xác nhận]', { size: 21 })]]),
        ],
      }),
      new TableRow({
        children: [
          bodyCell([[run('Buổi 3\n', { bold: true, size: 21 }), redRun('[ngày/tháng]', { size: 21 })]]),
          bodyCell(['Bài mẫu Lớp 11 & 12: Dao động điều hòa; Cảm ứng điện từ'], { size: 21 }),
          bodyCell([[redRun('[Ghi tổng số lỗi đã rà & sửa trên X bài]', { size: 21 })]]),
          bodyCell([[redRun('[Đã cập nhật lên web]', { size: 21 })]]),
        ],
      }),
    ],
  });

  // MC-08: NGUYỄN NHÃ THÁI AN – RÀ 2 CỘT & CÂU CHỮA CHÁY (BƯỚC 2)
  const mc08Table = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Tình huống / Câu gốc dịch thô', 32, 21),
          headerCell('Câu giảng tiếng Anh tự nhiên đã chỉnh sửa (Bước 2)', 44, 21),
          headerCell('Ứng dụng trong bài / Câu chữa cháy', 24, 21),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['“Weight và mass đều là khối lượng nặng của vật.” (Dễ gây nhầm bản chất)'], { size: 21 }),
          bodyCell(['“Remember: mass is the amount of matter in kilograms, while weight is the gravitational force in newtons.”'], { size: 21 }),
          bodyCell(['Sửa 2 cột – Lớp 10 (Định luật II Newton)'], { size: 21 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['“Look at the line going up on the picture.” (Chưa đúng ngôn ngữ đồ thị)'], { size: 21 }),
          bodyCell(['“Notice the upward slope of the velocity–time graph: it tells us the acceleration is positive and constant.”'], { size: 21 }),
          bodyCell(['Sửa lời giảng đồ thị v–t (Lớp 10)'], { size: 21 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Khi thầy cô bất chợt quên một từ tiếng Anh trên bục giảng'], { size: 21 }),
          bodyCell(['“Let me put that in simpler words—look at the equation on the board first, and tell me what happens when we double the mass.”'], { size: 21 }),
          bodyCell(['Bộ câu chữa cháy khi bí từ (SOS)'], { size: 21 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell([[redRun('[Bổ sung thêm số bài mẫu đã rà: X bài / sửa X câu]', { size: 21 })]]),
          bodyCell([[redRun('[Dẫn link thư mục 03 bộ bài mẫu lớp 10–12 trên Drive]', { size: 21 })]]),
          bodyCell(['Hoàn thiện bộ mẫu lớp 10–12'], { size: 21 }),
        ],
      }),
    ],
  });

  // MC-09: LÊ MINH ANH – TỪ VỰNG DỄ ĐỌC NHẦM & PHIẾU GÓP Ý PHÁT ÂM (BƯỚC 3)
  const mc09Table = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Thuật ngữ Vật lí', 22, 21),
          headerCell('Phiên âm chuẩn', 22, 21),
          headerCell('Lỗi hay gặp khi đứng lớp', 26, 21),
          headerCell('Mẹo sửa ngắn dễ nhớ (Bước 3)', 30, 21),
        ],
      }),
      ...[
        ['Acceleration', '/əkˌsel.əˈreɪ.ʃən/', 'Hay nhấn nhầm âm đầu hoặc nuốt âm “reɪ”', 'Chia nhịp: ơk-se-lơ-RÂY-shần (nhấn rõ RÂY)'],
        ['Equilibrium', '/ˌiː.kwɪˈlɪb.ri.əm/', 'Hay đọc dính âm “lib” và “ri”', 'Nhấn mạnh âm LÍP: i-kwi-LÍP-ri-ầm'],
        ['Velocity', '/vəˈlɒs.ə.ti/', 'Dễ nhầm trọng âm với “speed” hoặc đọc “ve-lô”', 'Đọc nhẹ “vơ”, bật rõ LÓT: vơ-LÓT-sơ-ti'],
        ['Electromagnetic', '/ɪˌlek.trəʊ.mæɡˈnet.ɪk/', 'Từ dài dễ hụt hơi ở nửa sau', 'Tách 2 cụm: i-lek-trâu + mác-NÉ-tịch'],
        ['Pendulum', '/ˈpen.dʒə.ləm/', 'Hay đọc thành “pen-đu-lum”', 'Âm giữa là “chơ/jơ”: PEN-jơ-lầm'],
        ['Resonance', '/ˈrez.ən.əns/', 'Hay đọc “ri-sô-nan”', 'Nhấn âm đầu REZ: REZ-ơ-nần-x'],
      ].map(
        ([term, ipa, err, tip]) =>
          new TableRow({
            children: [
              bodyCell([term], { bold: true, size: 21 }),
              bodyCell([ipa], { size: 21 }),
              bodyCell([err], { size: 21 }),
              bodyCell([tip], { size: 21 }),
            ],
          })
      ),
      new TableRow({
        children: [
          bodyCell(['Thang 5 tiêu chí tự theo dõi (100đ)'], { bold: true, size: 21, shadeFill: LIGHT_SHADE }),
          bodyCell(['Phát âm 30 · Trọng âm 20 · Độ rõ 20'], { size: 21, shadeFill: LIGHT_SHADE }),
          bodyCell(['Trôi chảy 15 · Ngữ điệu 15'], { size: 21, shadeFill: LIGHT_SHADE }),
          bodyCell([[run('Đã lập ', { size: 21 }), redRun('[X]', { size: 21 }), run(' phiếu góp ý phát âm cho thầy cô dùng thử.', { size: 21 })]], {
            shadeFill: LIGHT_SHADE,
          }),
        ],
      }),
    ],
  });

  // MC-10: TRẦN HÀ QUANG MINH – CÂU HỎI BẤT NGỜ & BIÊN BẢN ZOOM 1-1 (BƯỚC 4)
  const mc10QaTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('STT', 7, 21),
          headerCell('Câu hỏi bất ngờ học sinh hay hỏi (Tiếng Anh)', 43, 21),
          headerCell('Gợi ý phản xạ ngắn gọn cho thầy cô trên lớp', 50, 21),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['1'], { align: AlignmentType.CENTER, size: 21 }),
          bodyCell(['“Teacher, if a heavy ball and a light ball fall together, why don’t we see them land at the same time in air?”'], { size: 21 }),
          bodyCell(['“Great question! In a vacuum they land together, because gravity gives the same acceleration g. In air, air resistance slows the lighter or wider object down.”'], { size: 21 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['2'], { align: AlignmentType.CENTER, size: 21 }),
          bodyCell(['“Why is the minus sign in Lenz’s law so important?”'], { size: 21 }),
          bodyCell(['“The minus sign shows opposition: the induced current always creates a magnetic field that opposes the change in magnetic flux—that keeps energy conserved.”'], { size: 21 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['3'], { align: AlignmentType.CENTER, size: 21 }),
          bodyCell(['“Can velocity be zero while acceleration is not zero?”'], { size: 21 }),
          bodyCell(['“Yes! Think of tossing a ball straight up: at the highest point its velocity is zero for an instant, yet gravity still pulls it down with acceleration g.”'], { size: 21 }),
        ],
      }),
    ],
  });

  const mc10ZoomLogTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Buổi Zoom', 13, 21),
          headerCell('Ngày & Thời lượng', 18, 21),
          headerCell('Thầy/Cô tham gia & Bài tập giảng', 28, 21),
          headerCell('Điểm nổi bật & Lỗi đã cùng nhau sửa', 41, 21),
        ],
      }),
      ...[1, 2, 3].map(
        (idx) =>
          new TableRow({
            children: [
              bodyCell([`Buổi ${idx}`], { align: AlignmentType.CENTER, bold: true, size: 21 }),
              bodyCell([[redRun('[dd/mm/2027]\n30 phút', { size: 21 })]], { align: AlignmentType.CENTER }),
              bodyCell([[redRun('[Thầy/Cô ...] – [Tên bài Vật lí]', { size: 21 })]]),
              bodyCell([[redRun('[Ghi 2–3 từ/công thức đã sửa & cảm nhận của thầy/cô sau buổi tập giảng]', { size: 21 })]]),
            ],
          })
      ),
    ],
  });

  // MC-11: LÊ HUY PHONG – BẢNG QUY ƯỚC ĐỌC CÔNG THỨC, CHỮ HY LẠP & ĐƠN VỊ SI (BƯỚC 5)
  const mc11Table = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Kí hiệu / Công thức', 24, 21),
          headerCell('Cách đọc chuẩn tiếng Anh (Lớp 1: Đọc kí hiệu)', 38, 21),
          headerCell('Cách diễn giải ý nghĩa Vật lí (Lớp 2: Đứng lớp)', 38, 21),
        ],
      }),
      ...[
        ['F = m · a', '“F equals m times a”', '“Net force equals mass multiplied by acceleration.”'],
        ['x = A·cos(ωt + φ)', '“x equals A cosine of omega t plus phi”', '“Displacement equals amplitude times cosine of phase.”'],
        ['e = −ΔΦ / Δt', '“e equals minus delta big phi over delta t”', '“Induced EMF equals the negative rate of change of magnetic flux.”'],
        ['m/s² ; kg·m/s ; Ω ; °C', '“meters per second squared; kilogram meters per second; ohm; degrees Celsius”', 'Làm chuẩn để viết câu lệnh nhờ AI làm sạch kí hiệu trước khi phát giọng đọc mẫu.'],
        ['α, λ, μ, ρ, Φ, ω, Ω', 'alpha, lambda, mu, rho, capital phi, omega, ohm', 'Thống nhất trên toàn bộ bài mẫu lớp 10–12 để không bị đọc nhầm kí hiệu.'],
      ].map(
        ([sym, l1, l2]) =>
          new TableRow({
            children: [
              bodyCell([sym], { bold: true, size: 21, align: AlignmentType.CENTER }),
              bodyCell([l1], { size: 21 }),
              bodyCell([l2], { size: 21 }),
            ],
          })
      ),
    ],
  });

  // MC-12: PHIẾU NHẬN XÉT GV + MẪU XÁC NHẬN + MẪU ĐỒNG Ý PHỤ HUYNH
  const teacherFeedbackTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Họ tên Thầy/Cô & Bộ môn', 24, 21),
          headerCell('Thời gian soạn bài (Trước → Sau)', 20, 21),
          headerCell('Điểm tự tin đứng lớp (1–10)', 16, 21),
          headerCell('Nhận xét ngắn & Chữ ký xác nhận', 40, 21),
        ],
      }),
      ...[1, 2, 3].map(
        (idx) =>
          new TableRow({
            children: [
              bodyCell([[run(`${idx}. `, { bold: true, size: 21 }), redRun('[Họ tên GV – Vật lí/Tiếng Anh]', { size: 21 })]]),
              bodyCell([[redRun('[...]p → [...]p', { size: 21 })]], { align: AlignmentType.CENTER }),
              bodyCell([[redRun('[...]/10 → [...]/10', { size: 21 })]], { align: AlignmentType.CENTER }),
              bodyCell([[redRun('[Ý kiến góp ý thực tế của thầy/cô]   (Ký tên)', { size: 21 })]]),
            ],
          })
      ),
    ],
  });

  const parentConsentBox = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            borders: THIN_BORDERS,
            margins: { top: 90, bottom: 90, left: 130, right: 130 },
            children: [
              p('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 22,
                spaceBefore: 0,
                spaceAfter: 10,
              }),
              p('Độc lập - Tự do - Hạnh phúc', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 22,
                spaceBefore: 0,
                spaceAfter: 50,
              }),
              p('VĂN BẢN ĐỒNG Ý CỦA CHA, MẸ HOẶC NGƯỜI GIÁM HỘ', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 24,
                color: PRIMARY_HEX,
                spaceBefore: 10,
                spaceAfter: 15,
              }),
              p('(Thực hiện theo khoản 1 Mục VI Thể lệ Cuộc thi SV_STARTUP lần thứ IX – Phụ lục 04)', {
                align: AlignmentType.CENTER,
                italics: true,
                size: 20,
                color: MUTED_HEX,
                spaceBefore: 0,
                spaceAfter: 45,
              }),
              p(
                [
                  run('Tôi tên là: ', { size: 22 }),
                  redRun('.................................................................', { size: 22 }),
                  run('  Số CCCD: ', { size: 22 }),
                  redRun('.....................................', { size: 22 }),
                ],
                { spaceAfter: 24 }
              ),
              p(
                [
                  run('Là cha/mẹ/người giám hộ hợp pháp của học sinh: ', { size: 22 }),
                  redRun('[Điền tên 1 trong 5 bạn lớp 12A1]', { size: 22 }),
                  run(', học sinh lớp 12A1, Trường THPT Quang Trung – Đống Đa, Hà Nội.', { size: 22 }),
                ],
                { spaceAfter: 24 }
              ),
              p(
                'Tôi đồng ý cho con/em tôi tham gia Cuộc thi “Học sinh, sinh viên với ý tưởng khởi nghiệp” lần thứ IX với dự án PHY-ENGLISH; đồng ý việc sử dụng hình ảnh, video thuyết trình của học sinh phục vụ truyền thông, triển lãm của Ban Tổ chức theo đúng quy định của Thể lệ Cuộc thi.',
                { size: 22, spaceAfter: 45 }
              ),
              new Table({
                width: { size: 100, type: WidthType.PERCENTAGE },
                rows: [
                  new TableRow({
                    children: [
                      new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        borders: NONE_BORDERS,
                        children: [p('', { spaceAfter: 0 })],
                      }),
                      new TableCell({
                        width: { size: 50, type: WidthType.PERCENTAGE },
                        borders: NONE_BORDERS,
                        children: [
                          p('Hà Nội, ngày ..... tháng ..... năm 2027', {
                            align: AlignmentType.CENTER,
                            italics: true,
                            size: 21,
                            spaceAfter: 10,
                          }),
                          p('CHA, MẸ HOẶC NGƯỜI GIÁM HỘ', {
                            align: AlignmentType.CENTER,
                            bold: true,
                            size: 21,
                            spaceAfter: 4,
                          }),
                          p('(Ký và ghi rõ họ tên)', {
                            align: AlignmentType.CENTER,
                            italics: true,
                            size: 20,
                            spaceAfter: 140,
                          }),
                        ],
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  return new Document({
    creator: 'PHY-ENGLISH Student Team - Lop 12A1 THPT Quang Trung Dong Da',
    title: 'Bộ Phụ lục & 12 Minh chứng Dự án PHY-ENGLISH (SV_STARTUP lần thứ IX)',
    description:
      'Danh mục và biểu mẫu 12 minh chứng đánh số MC-01 đến MC-12 sắp xếp theo Phụ lục 1–5 kèm theo Bản thuyết minh dự án PHY-ENGLISH',
    sections: [
      {
        properties: {
          type: SectionType.NEXT_PAGE,
          page: {
            size: A4_PAGE_SIZE,
            margin: PAGE_MARGINS,
            pageNumbers: { start: 1 },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  run('PHY-ENGLISH · Bộ Phụ lục & Minh chứng (MC-01 → MC-12 · Không tính vào 10 trang chính)', {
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
                  run('Trường THPT Quang Trung – Đống Đa (Lớp 12A1)   |   Phụ lục & Minh chứng – Trang ', {
                    size: 18,
                    color: MUTED_HEX,
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: FONT,
                    size: 18,
                    color: MUTED_HEX,
                  }),
                  run(' / ', { size: 18, color: MUTED_HEX }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES_IN_SECTION],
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
          p('TÀI LIỆU MINH CHỨNG & PHỤ LỤC KÈM THEO', {
            align: AlignmentType.CENTER,
            bold: true,
            size: 32,
            color: PRIMARY_HEX,
            spaceBefore: 0,
            spaceAfter: 20,
          }),
          p('DỰ ÁN: PHY-ENGLISH – HỆ THỐNG HỖ TRỢ GIÁO VIÊN GIẢNG DẠY VẬT LÍ SONG NGỮ', {
            align: AlignmentType.CENTER,
            bold: true,
            size: 24,
            spaceBefore: 0,
            spaceAfter: 15,
          }),
          p(
            'Nhóm 05 học sinh Lớp 12A1 – Trường THPT Quang Trung – Đống Đa, Hà Nội · GVHD: ThS. Nguyễn Thị Huệ',
            { align: AlignmentType.CENTER, italics: true, size: 22, color: MUTED_HEX, spaceAfter: 60 }
          ),

          calloutNote(
            'HƯỚNG DẪN ĐẶT VỊ TRÍ PHỤ LỤC & CÁCH ĐIỀN NHANH (XÓA KHUNG NÀY TRƯỚC KHI NỘP)',
            [
              p(
                [
                  run('1) Vị trí đặt: ', { bold: true, size: 21 }),
                  run('Đặt toàn bộ tập Phụ lục này ở ', { size: 21 }),
                  run('CUỐI CÙNG (sau hết Trang 10)', { bold: true, size: 21 }),
                  run(' hoặc nộp vào mục riêng “Tài liệu minh chứng” trên cổng http://dean1665.vn để bảo đảm phần chính gọn đúng ≤ 10 trang. ', { size: 21 }),
                  run('2) Cách điền: ', { bold: true, size: 21 }),
                  redRun('Điền số liệu thật vào các chỗ CHỮ MÀU ĐỎ, dán ảnh chụp thật vào các khung nét đứt và đổi hết sang chữ màu đen trước khi xuất PDF.', { size: 21 }),
                ],
                { spaceBefore: 10, spaceAfter: 10, line: 230 }
              ),
            ]
          ),

          appendixTitle('BẢN ĐỒ SẮP XẾP & ĐÁNH SỐ VỊ TRÍ 12 MINH CHỨNG (MC-01 → MC-12)'),
          indexMapTable,

          // ==================================================================
          // PHỤ LỤC 1 (PL1): KHẢO SÁT NHU CẦU
          // ==================================================================
          appendixTitle('PHỤ LỤC 1 (PL1). KHẢO SÁT NHU CẦU THỰC TẾ CỦA GIÁO VIÊN & HỌC SINH', true),
          mcHeading('MC-01', 'Bảng tổng hợp kết quả khảo sát thực tế', 'Phụ trách: Lê Huy Phong – 12A1'),
          p(
            'Nhóm gửi phiếu khảo sát nhanh (Google Form / phiếu giấy) tới các thầy cô dạy Vật lí và học sinh tại Trường THPT Quang Trung – Đống Đa cùng một số trường THPT lân cận để ghi nhận khó khăn thật trước khi thiết kế ứng dụng:',
            { size: 23, spaceAfter: 35 }
          ),
          surveyTable,
          p('', { spaceBefore: 25, spaceAfter: 10 }),
          photoFrame(
            'MC-01b',
            '[DÁN ẢNH CHỤP BIỂU ĐỒ KẾT QUẢ GOOGLE FORM KHẢO SÁT TẠI ĐÂY]',
            'Chụp 1–2 biểu đồ tròn/cột thật từ Google Form thể hiện tỷ lệ thầy cô thấy khó khi tự soạn bài song ngữ và nhu cầu dùng thử web.'
          ),

          // ==================================================================
          // PHỤ LỤC 2 (PL2): CHI PHÍ DUY TRÌ & LỊCH TRỰC 5 BẠN
          // ==================================================================
          appendixTitle('PHỤ LỤC 2 (PL2). CHI PHÍ DUY TRÌ HÀNG THÁNG & LỊCH TRỰC ZOOM 05 HỌC SINH', true),
          mcHeading('MC-02', 'Bảng dự tính tiền duy trì web & Phân công lịch trực không ảnh hưởng bài học', 'Phụ trách: Lê Huy Phong – 12A1'),
          p('a) Chi tiết tiền duy trì web và hoạt động hàng tháng khi mở rộng (2.400.000đ/tháng):', {
            bold: true,
            size: 23,
            spaceAfter: 30,
          }),
          fixedCostTable,
          p('b) Lịch trực Zoom 1-1 dự kiến của 05 bạn Lớp 12A1 (mỗi bạn tối đa 02 buổi/tuần):', {
            bold: true,
            size: 23,
            spaceBefore: 70,
            spaceAfter: 30,
          }),
          mentorScheduleTable,

          // ==================================================================
          // PHỤ LỤC 3 (PL3): DỰ TÍNH DÒNG TIỀN 12 THÁNG
          // ==================================================================
          appendixTitle('PHỤ LỤC 3 (PL3). DỰ TÍNH THU – CHI 12 THÁNG ĐẦU & QUỸ VÙNG KHÓ KHĂN'),
          mcHeading('MC-03', 'Bảng cân đối Thu – Chi – Tiền dư Năm 1 (vốn góp 5 triệu, không vay mượn)', 'Phụ trách: Lê Huy Phong – 12A1'),
          cashflowTable,

          // ==================================================================
          // PHỤ LỤC 4 (PL4): CHẠY THỬ SO SÁNH 03 BÀI & 12 ĐẦU VIỆC
          // ==================================================================
          appendixTitle('PHỤ LỤC 4 (PL4). KẾT QUẢ CHẠY THỬ SO SÁNH 03 BÀI & 12 ĐẦU VIỆC KIỂM TRA', true),
          mcHeading('MC-04', 'Bảng bấm giờ & So sánh thực tế Trước – Sau trên 03 bài lớp 10–11–12', 'Phụ trách: Trần Hà Quang Minh – 12A1'),
          benchmarkLessonsTable,
          mcHeading('MC-05', 'Bảng kiểm 12 đầu việc tự kiểm tra sản phẩm trước vòng Quốc gia', 'Phụ trách: Trần Hà Quang Minh & cả nhóm'),
          checklist12Table,

          // ==================================================================
          // PHỤ LỤC 5 (PL5): SẢN PHẨM THẬT & MINH CHỨNG 05 THÀNH VIÊN + PHÁP LÍ
          // ==================================================================
          appendixTitle('PHỤ LỤC 5 (PL5). SẢN PHẨM THẬT, ĐÓNG GÓP 05 THÀNH VIÊN & XÁC NHẬN PHÁP LÍ', true),

          // MC-06
          mcHeading('MC-06', 'Ảnh chụp màn hình trang web chạy thật & Mã QR công khai', 'Link: https://phy-english-1.ai.studio'),
          p(
            [
              run('Đường dẫn công khai kiểm thử trực tiếp trên máy tính và điện thoại: ', { size: 23 }),
              run('https://phy-english-1.ai.studio', { bold: true, size: 23, color: PRIMARY_HEX }),
              run(' (đã bật đầy đủ bộ bài mẫu lớp 10–12, Xưởng giáo án 2 cột, Kho 3 lớp, Phòng luyện nói 5 khu, Tự tạo đồ thị theo bài và Góc Trợ giảng).', { size: 23 }),
            ],
            { spaceAfter: 35 }
          ),
          photoFrame(
            'MC-06a',
            '[DÁN MÃ QR CÔNG KHAI (ĐÃ QUÉT THỬ 4G) & ẢNH XƯỞNG GIÁO ÁN 2 CỘT + KHO 3 LỚP]',
            'Tạo Mã QR từ đúng link https://phy-english-1.ai.studio, quét thử bằng điện thoại dùng 4G rồi dán kèm ảnh chụp Xưởng giáo án 2 cột.'
          ),
          p('', { spaceBefore: 25, spaceAfter: 10 }),
          photoFrame(
            'MC-06b',
            '[DÁN ẢNH PHÒNG LUYỆN NÓI 5 KHU VỰC & ĐỒ THỊ MÔ PHỎNG TỰ TẠO THEO BÀI]',
            'Chụp màn hình Phòng luyện nói (kèm chấm 5 tiêu chí) và màn hình đồ thị tương tác tự tạo từ bài thầy cô tải lên (ví dụ bài Sự rơi tự do v–t/s–t).'
          ),

          // MC-07
          new Paragraph({ children: [new PageBreak()] }),
          mcHeading('MC-07', 'Nhật ký họp nhóm, Sơ đồ 5 khu luyện nói & Phiếu rà kiến thức Vật lí (Bước 1)', 'Thành viên 1: Phạm Nam Khánh – Trưởng nhóm'),
          p(
            'Tóm tắt luồng 5 khu luyện nói do nhóm thiết kế: (1) Từ khóa & Công thức 2 lớp → (2) Điều hành lớp học & 7 bước thí nghiệm → (3) Hỏi đáp bất ngờ trên lớp → (4) Luyện đọc giáo án & diễn giải đồ thị theo bài → (5) Tập giảng giả lập với AI & Chế độ ôn nhanh 3–5–10 phút.',
            { size: 23, spaceAfter: 35 }
          ),
          mc07Table,

          // MC-08
          mcHeading('MC-08', 'Bảng rà ngữ cảnh 2 cột bài mẫu lớp 10–12 & Mẫu câu chữa cháy khi bí từ (Bước 2)', 'Thành viên 2: Nguyễn Nhã Thái An'),
          mc08Table,

          // MC-09
          mcHeading('MC-09', 'Danh sách thuật ngữ Vật lí dễ đọc nhầm kèm mẹo sửa & 5 tiêu chí Sổ lỗi sai (Bước 3)', 'Thành viên 3: Lê Minh Anh'),
          mc09Table,

          // MC-10
          new Paragraph({ children: [new PageBreak()] }),
          mcHeading('MC-10', 'Bộ câu hỏi bất ngờ của học sinh & Biên bản buổi tập giảng Zoom 1-1 (Bước 4)', 'Thành viên 4: Trần Hà Quang Minh'),
          p('a) Trích mẫu tình huống học sinh hỏi bất ngờ trên lớp Vật lí song ngữ:', {
            bold: true,
            size: 23,
            spaceAfter: 25,
          }),
          mc10QaTable,
          p('b) Nhật ký / Biên bản các buổi tập giảng Zoom 1-1 cùng thầy cô dùng thử:', {
            bold: true,
            size: 23,
            spaceBefore: 55,
            spaceAfter: 25,
          }),
          mc10ZoomLogTable,
          p('', { spaceBefore: 25, spaceAfter: 10 }),
          photoFrame(
            'MC-10c',
            '[DÁN ẢNH CHỤP MÀN HÌNH BUỔI TẬP GIẢNG ZOOM 1-1 THẬT CÙNG THẦY CÔ TẠI ĐÂY]',
            'Chụp 1–2 ảnh buổi tập giảng trực tuyến giữa thành viên nhóm với thầy cô Tổ Vật lí (có hiển thị giao diện PHY-ENGLISH đang chia sẻ màn hình).'
          ),

          // MC-11
          new Paragraph({ children: [new PageBreak()] }),
          mcHeading('MC-11', 'Bảng quy ước đọc công thức, chữ cái Hy Lạp & đơn vị SI làm chuẩn sửa lỗi AI (Bước 5)', 'Thành viên 5: Lê Huy Phong'),
          mc11Table,

          // MC-12
          mcHeading('MC-12', 'Phiếu nhận xét thầy cô, Xác nhận nhà trường, Giấy đồng ý phụ huynh & Thư mục Drive', 'GVHD ThS. Nguyễn Thị Huệ & cả nhóm'),
          p('a) Bảng tổng hợp nhận xét thực tế của giáo viên Vật lí & giáo viên Tiếng Anh trải nghiệm thử:', {
            bold: true,
            size: 23,
            spaceAfter: 25,
          }),
          teacherFeedbackTable,
          p('b) Đường dẫn thư mục Google Drive lưu bản gốc minh chứng từng thành viên (chia 05 thư mục con):', {
            bold: true,
            size: 23,
            spaceBefore: 55,
            spaceAfter: 20,
          }),
          bullet('Thư mục Google Drive chung: ', [
            redRun('[Dán link thư mục Minh_Chung_PHY_ENGLISH ở chế độ Ai có đường liên kết đều có thể xem]', {
              size: 23,
            }),
            run(' (gồm 5 thư mục con: 01_PhamNamKhanh, 02_NguyenNhaThaiAn, 03_LeMinhAnh, 04_TranHaQuangMinh, 05_LeHuyPhong và ảnh chụp Giấy xác nhận cho dùng thử của Tổ Vật lí / BGH Trường THPT Quang Trung – Đống Đa).', {
              size: 23,
            }),
          ]),
          p('c) Mẫu Văn bản đồng ý của cha, mẹ hoặc người giám hộ (nhân bản đủ 05 bản ký tay cho 05 học sinh):', {
            bold: true,
            size: 23,
            spaceBefore: 45,
            spaceAfter: 25,
          }),
          parentConsentBox,
        ],
      },
    ],
  });
}
