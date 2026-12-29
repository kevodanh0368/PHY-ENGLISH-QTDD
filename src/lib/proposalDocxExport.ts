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
const BODY_SIZE = 28; // 14pt chuẩn Thể lệ SV_STARTUP lần IX (QĐ 3342/QĐ-BGDĐT)
const TEXT_COLOR = '111827';
const PRIMARY_HEX = '164E78';
const LIGHT_SHADE = 'EEF4F8';
const SOFT_BOX_SHADE = 'F8FAFC';
const WARN_BOX_SHADE = 'FEF2F2';
const MUTED_HEX = '475569';
const BORDER_COLOR = '64748B';
const RED_HEX = 'B91C1C';

const THIN_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 6, color: BORDER_COLOR },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: BORDER_COLOR },
  left: { style: BorderStyle.SINGLE, size: 6, color: BORDER_COLOR },
  right: { style: BorderStyle.SINGLE, size: 6, color: BORDER_COLOR },
};

const DASHED_BOX_BORDERS = {
  top: { style: BorderStyle.DASHED, size: 6, color: RED_HEX },
  bottom: { style: BorderStyle.DASHED, size: 6, color: RED_HEX },
  left: { style: BorderStyle.DASHED, size: 6, color: RED_HEX },
  right: { style: BorderStyle.DASHED, size: 6, color: RED_HEX },
};

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

function run(
  text: string,
  opts?: { bold?: boolean; italics?: boolean; size?: number; color?: string }
) {
  return new TextRun({
    text,
    font: FONT,
    size: opts?.size ?? BODY_SIZE,
    bold: opts?.bold ?? false,
    italics: opts?.italics ?? false,
    color: opts?.color ?? TEXT_COLOR,
  });
}

function redRun(text: string, opts?: { bold?: boolean; italics?: boolean; size?: number }) {
  return run(text, {
    bold: opts?.bold ?? true,
    italics: opts?.italics ?? false,
    size: opts?.size ?? BODY_SIZE,
    color: RED_HEX,
  });
}

function p(
  text: string | TextRun[],
  opts?: {
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceBefore?: number;
    spaceAfter?: number;
    indentLeft?: number;
    bold?: boolean;
    italics?: boolean;
    size?: number;
    color?: string;
    line?: number;
    keepNext?: boolean;
  }
) {
  const children =
    typeof text === 'string'
      ? [
          run(text, {
            bold: opts?.bold,
            italics: opts?.italics,
            size: opts?.size,
            color: opts?.color,
          }),
        ]
      : text;

  return new Paragraph({
    children,
    alignment: opts?.align ?? AlignmentType.JUSTIFIED,
    keepNext: opts?.keepNext,
    spacing: {
      before: opts?.spaceBefore ?? 24,
      after: opts?.spaceAfter ?? 52,
      line: opts?.line ?? 258,
    },
    indent: opts?.indentLeft ? { left: opts.indentLeft } : undefined,
  });
}

function bullet(
  lead: string,
  body: string | TextRun[],
  opts?: { size?: number; spaceAfter?: number; color?: string; line?: number }
) {
  const sz = opts?.size ?? BODY_SIZE;
  const col = opts?.color;
  const bodyRuns = typeof body === 'string' ? [run(body, { size: sz, color: col })] : body;
  return p(
    [run('– ', { bold: true, size: sz, color: col }), run(lead, { bold: true, size: sz, color: col }), ...bodyRuns],
    {
      indentLeft: 240,
      spaceBefore: 14,
      spaceAfter: opts?.spaceAfter ?? 38,
      line: opts?.line ?? 252,
    }
  );
}

function sectionHeading(text: string, opts?: { spaceBefore?: number; color?: string }) {
  const col = opts?.color ?? PRIMARY_HEX;
  return new Paragraph({
    children: [run(text, { bold: true, size: 28, color: col })],
    keepNext: true,
    spacing: { before: opts?.spaceBefore ?? 110, after: 55 },
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 8, color: col, space: 3 },
    },
  });
}

function subHeading(text: string, opts?: { color?: string }) {
  return new Paragraph({
    children: [run(text, { bold: true, size: 28, color: opts?.color ?? PRIMARY_HEX })],
    keepNext: true,
    spacing: { before: 95, after: 40 },
  });
}

function headerCell(text: string, widthPct?: number, size = 24) {
  return new TableCell({
    width: widthPct ? { size: widthPct, type: WidthType.PERCENTAGE } : undefined,
    shading: { type: ShadingType.CLEAR, color: 'auto', fill: PRIMARY_HEX },
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 55, bottom: 55, left: 70, right: 70 },
    borders: THIN_BORDERS,
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 10, after: 10, line: 230 },
        children: [run(text, { bold: true, size, color: 'FFFFFF' })],
      }),
    ],
  });
}

function bodyCell(
  lines: Array<string | TextRun[]>,
  opts?: {
    widthPct?: number;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    bold?: boolean;
    shadeFill?: string;
    rowSpan?: number;
    columnSpan?: number;
    title?: string;
    size?: number;
    color?: string;
  }
) {
  const fontSize = opts?.size ?? 24;
  const paragraphs: Paragraph[] = [];

  if (opts?.title) {
    paragraphs.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 15, after: 35, line: 220 },
        children: [run(opts.title, { bold: true, size: fontSize, color: PRIMARY_HEX })],
      })
    );
  }

  for (const line of lines) {
    const runs =
      typeof line === 'string'
        ? [run(line, { bold: opts?.bold, size: fontSize, color: opts?.color })]
        : line;
    paragraphs.push(
      new Paragraph({
        alignment: opts?.align ?? AlignmentType.LEFT,
        spacing: { before: 12, after: 22, line: 225 },
        children: runs,
      })
    );
  }

  return new TableCell({
    width: opts?.widthPct ? { size: opts.widthPct, type: WidthType.PERCENTAGE } : undefined,
    rowSpan: opts?.rowSpan,
    columnSpan: opts?.columnSpan,
    shading: opts?.shadeFill
      ? { type: ShadingType.CLEAR, color: 'auto', fill: opts.shadeFill }
      : undefined,
    verticalAlign: VerticalAlign.TOP,
    margins: { top: 45, bottom: 45, left: 70, right: 70 },
    borders: THIN_BORDERS,
    children: paragraphs,
  });
}

function calloutBox(
  title: string,
  paragraphs: Paragraph[],
  opts?: { variant?: 'info' | 'warn' }
) {
  const isWarn = opts?.variant === 'warn';
  const accent = isWarn ? RED_HEX : PRIMARY_HEX;
  const fill = isWarn ? WARN_BOX_SHADE : SOFT_BOX_SHADE;

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 6, color: accent },
              bottom: { style: BorderStyle.SINGLE, size: 6, color: accent },
              left: { style: BorderStyle.SINGLE, size: 22, color: accent },
              right: { style: BorderStyle.SINGLE, size: 6, color: accent },
            },
            margins: { top: 70, bottom: 70, left: 130, right: 110 },
            children: [
              new Paragraph({
                spacing: { before: 10, after: 35 },
                children: [run(title, { bold: true, size: 23, color: accent })],
              }),
              ...paragraphs,
            ],
          }),
        ],
      }),
    ],
  });
}

function imagePlaceholderBox(title: string, note: string) {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'FFFBEB' },
            borders: DASHED_BOX_BORDERS,
            margins: { top: 140, bottom: 140, left: 160, right: 160 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 20, after: 50 },
                children: [redRun(title, { bold: true, size: 23 })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 10, after: 20 },
                children: [run(note, { italics: true, size: 21, color: MUTED_HEX })],
              }),
            ],
          }),
        ],
      }),
    ],
  });
}

export function buildSVStartupProposalDocument(): Document {
  const A4_PAGE_SIZE = { width: 11906, height: 16838 };
  const MAIN_MARGINS = {
    top: 960, // ~1.7 cm
    bottom: 920, // ~1.6 cm
    left: 1360, // ~2.4 cm (đủ đóng gáy đẹp, chuẩn A4)
    right: 980, // ~1.7 cm
  };

  // ============================================================================
  // SECTION 1: TRANG BÌA (KHÔNG TÍNH VÀO GIỚI HẠN 10 TRANG)
  // ============================================================================
  const coverBox = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            borders: {
              top: { style: BorderStyle.DOUBLE, size: 18, color: PRIMARY_HEX },
              bottom: { style: BorderStyle.DOUBLE, size: 18, color: PRIMARY_HEX },
              left: { style: BorderStyle.DOUBLE, size: 18, color: PRIMARY_HEX },
              right: { style: BorderStyle.DOUBLE, size: 18, color: PRIMARY_HEX },
            },
            margins: { top: 420, bottom: 420, left: 340, right: 340 },
            children: [
              p('BỘ GIÁO DỤC VÀ ĐÀO TẠO', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 28,
                spaceBefore: 0,
                spaceAfter: 20,
              }),
              p('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM — Độc lập - Tự do - Hạnh phúc', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 21,
                color: MUTED_HEX,
                spaceBefore: 0,
                spaceAfter: 35,
              }),
              p('PHỤ LỤC 01', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 24,
                spaceBefore: 0,
                spaceAfter: 10,
              }),
              p('(Kèm theo Quyết định số 3342/QĐ-BGDĐT ngày 16 tháng 11 năm 2026 của Bộ trưởng Bộ Giáo dục và Đào tạo)', {
                align: AlignmentType.CENTER,
                italics: true,
                size: 20,
                color: MUTED_HEX,
                spaceBefore: 0,
                spaceAfter: 200,
              }),
              p('CUỘC THI “HỌC SINH, SINH VIÊN VỚI Ý TƯỞNG KHỞI NGHIỆP”', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 30,
                color: PRIMARY_HEX,
                spaceBefore: 60,
                spaceAfter: 40,
              }),
              p('LẦN THỨ IX (SV_STARTUP - LẦN THỨ IX)', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 30,
                color: PRIMARY_HEX,
                spaceBefore: 10,
                spaceAfter: 220,
              }),
              p('BẢN THUYẾT MINH DỰ ÁN', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 28,
                spaceBefore: 40,
                spaceAfter: 180,
              }),
              p(
                [
                  run('(Tên dự án): ', { bold: true, size: 28 }),
                  run(
                    'PHY-ENGLISH – HỆ THỐNG HỖ TRỢ GIÁO VIÊN GIẢNG DẠY VẬT LÍ SONG NGỮ BẰNG ỨNG DỤNG AI KẾT HỢP HỌC SINH TRỢ GIẢNG',
                    { bold: true, size: 27, color: PRIMARY_HEX }
                  ),
                ],
                { align: AlignmentType.CENTER, spaceBefore: 50, spaceAfter: 60, line: 280 }
              ),
              p('“Luyện trước khi dạy – Tự tin khi đứng lớp”', {
                align: AlignmentType.CENTER,
                italics: true,
                bold: true,
                size: 26,
                color: MUTED_HEX,
                spaceBefore: 20,
                spaceAfter: 200,
              }),
              p(
                [
                  run('Khối dự thi:   ', { bold: true, size: 28 }),
                  run('☐ THCS     ', { size: 28 }),
                  run('☑ THPT     ', { bold: true, size: 28, color: PRIMARY_HEX }),
                  run('☐ GDNN     ☐ GDĐH', { size: 28 }),
                ],
                { align: AlignmentType.CENTER, spaceBefore: 60, spaceAfter: 90 }
              ),
              p(
                [
                  run('Lĩnh vực dự thi: ', { bold: true, size: 28 }),
                  run('Kinh doanh tạo tác động xã hội', { size: 28 }),
                ],
                { align: AlignmentType.CENTER, spaceBefore: 30, spaceAfter: 200 }
              ),
              p('NHÓM/CÁ NHÂN THỰC HIỆN (không quá 05 thành viên):', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 27,
                spaceBefore: 80,
                spaceAfter: 65,
              }),
              p('1. Phạm Nam Khánh (Trưởng nhóm)     2. Nguyễn Nhã Thái An', {
                align: AlignmentType.CENTER,
                size: 28,
                spaceBefore: 20,
                spaceAfter: 35,
              }),
              p('3. Lê Minh Anh     4. Trần Hà Quang Minh     5. Lê Huy Phong', {
                align: AlignmentType.CENTER,
                size: 28,
                spaceBefore: 20,
                spaceAfter: 140,
              }),
              p(
                [
                  run('Người hướng dẫn: ', { bold: true, size: 28 }),
                  run('ThS. Nguyễn Thị Huệ', { size: 28 }),
                ],
                { align: AlignmentType.CENTER, spaceBefore: 20, spaceAfter: 90 }
              ),
              p(
                [
                  run('CƠ SỞ GIÁO DỤC ĐĂNG KÝ ĐỘI THI: ', { bold: true, size: 28 }),
                  run('Trường THPT Quang Trung – Đống Đa, Hà Nội', { bold: true, size: 28 }),
                ],
                { align: AlignmentType.CENTER, spaceBefore: 50, spaceAfter: 190 }
              ),
              p('Phường Đống Đa, TP. Hà Nội, tháng 12 năm 2026', {
                align: AlignmentType.CENTER,
                italics: true,
                size: 28,
                spaceBefore: 180,
                spaceAfter: 30,
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // ============================================================================
  // TRANG 1: BẢNG 05 THÀNH VIÊN (ĐÚNG TÊN CỘT PHỤ LỤC 01) + ĐỦ 06 Ô KÝ XÁC NHẬN
  // ============================================================================
  const compactCell = (
    lines: Array<string | TextRun[]>,
    opts?: { align?: (typeof AlignmentType)[keyof typeof AlignmentType]; bold?: boolean; widthPct?: number }
  ) =>
    new TableCell({
      width: opts?.widthPct ? { size: opts.widthPct, type: WidthType.PERCENTAGE } : undefined,
      verticalAlign: VerticalAlign.TOP,
      margins: { top: 24, bottom: 24, left: 46, right: 46 },
      borders: THIN_BORDERS,
      children: lines.map((line) => {
        const runs = typeof line === 'string' ? [run(line, { bold: opts?.bold, size: 20 })] : line;
        return new Paragraph({
          alignment: opts?.align ?? AlignmentType.LEFT,
          spacing: { before: 4, after: 6, line: 195 },
          children: runs,
        });
      }),
    });

  const membersTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('STT', 4, 20),
          headerCell('Họ và tên', 14, 20),
          headerCell('Trường/lớp/chuyên ngành', 15, 20),
          headerCell('Vai trò', 14, 20),
          headerCell('Phần việc/sản phẩm trực tiếp thực hiện', 30, 20),
          headerCell('Minh chứng', 23, 20),
        ],
      }),
      new TableRow({
        children: [
          compactCell(['1'], { align: AlignmentType.CENTER }),
          compactCell(['Phạm Nam Khánh'], { bold: true }),
          compactCell(['THPT Quang Trung – Đống Đa · Lớp 12A1', 'IELTS 7.0; HSG Vật lí']),
          compactCell(['Trưởng nhóm · Rà Vật lí (Bước 1)']),
          compactCell(['Lên ý tưởng từ giờ Vật lí trên lớp, phân công việc cho cả nhóm, thiết kế 5 bước luyện nói & ý tưởng đồ thị theo bài, kiểm tra độ đúng của kiến thức Vật lí.']),
          compactCell([
            [
              run('Nhật ký họp nhóm (', { size: 20 }),
              redRun('[X]', { size: 20 }),
              run(' buổi); Sơ đồ 5 khu luyện nói & đồ thị theo bài; Phiếu rà Vật lí ', { size: 20 }),
              redRun('[X]', { size: 20 }),
              run(' bài mẫu (sửa ', { size: 20 }),
              redRun('[X]', { size: 20 }),
              run(' lỗi); Ảnh demo web (MC-06, MC-07 · PL5).', { size: 20 }),
            ],
          ]),
        ],
      }),
      new TableRow({
        children: [
          compactCell(['2'], { align: AlignmentType.CENTER }),
          compactCell(['Nguyễn Nhã Thái An'], { bold: true }),
          compactCell(['THPT Quang Trung – Đống Đa · Lớp 12A1', 'IELTS 8.0']),
          compactCell(['Soạn tiếng Anh · Rà 2 cột (Bước 2)']),
          compactCell(['Soạn bộ bài mẫu lớp 10–12, sửa câu tiếng Anh tự nhiên như lúc đứng lớp, viết các mẫu câu giải thích định luật và câu chữa cháy khi bí từ.']),
          compactCell([
            [
              run('Bộ bài mẫu song ngữ lớp 10–12 (', { size: 20 }),
              redRun('[X]', { size: 20 }),
              run(' bài); Bảng rà 2 cột (sửa ', { size: 20 }),
              redRun('[X]', { size: 20 }),
              run(' câu giảng tự nhiên); Bộ mẫu câu chữa cháy khi bí từ (MC-08 · PL5).', { size: 20 }),
            ],
          ]),
        ],
      }),
      new TableRow({
        children: [
          compactCell(['3'], { align: AlignmentType.CENTER }),
          compactCell(['Lê Minh Anh'], { bold: true }),
          compactCell(['THPT Quang Trung – Đống Đa · Lớp 12A1', 'IELTS 7.5']),
          compactCell(['Phát âm · Sổ lỗi sai (Bước 3)']),
          compactCell(['Lắng nghe và ghi lại các từ Vật lí thầy cô hay đọc vấp, gợi ý mẹo sửa phát âm dễ nhớ và thiết kế 5 tiêu chí giúp thầy cô tự thấy mình tiến bộ.']),
          compactCell([
            [
              run('Danh sách ', { size: 20 }),
              redRun('[X]', { size: 20 }),
              run(' thuật ngữ dễ đọc nhầm kèm mẹo sửa; Bảng 5 tiêu chí Sổ tay lỗi sai; ', { size: 20 }),
              redRun('[X]', { size: 20 }),
              run(' phiếu góp ý phát âm cho thầy cô dùng thử (MC-09 · PL5).', { size: 20 }),
            ],
          ]),
        ],
      }),
      new TableRow({
        children: [
          compactCell(['4'], { align: AlignmentType.CENTER }),
          compactCell(['Trần Hà Quang Minh'], { bold: true }),
          compactCell(['THPT Quang Trung – Đống Đa · Lớp 12A1', 'IELTS 7.5']),
          compactCell(['Phản xạ lớp học · Zoom (Bước 4)']),
          compactCell(['Viết bộ câu hỏi bất ngờ học sinh hay hỏi trên lớp, trực tiếp đóng vai học sinh tập giảng qua Zoom cùng thầy cô và bấm giờ thử độ mượt của web.']),
          compactCell([
            [
              run('Bộ ', { size: 20 }),
              redRun('[X]', { size: 20 }),
              run(' câu hỏi bất ngờ trên lớp; Ảnh & ', { size: 20 }),
              redRun('[X]', { size: 20 }),
              run(' biên bản buổi tập giảng Zoom 1-1; Bảng bấm giờ dùng thử trước–sau (MC-04, MC-05, MC-10 · PL4, PL5).', { size: 20 }),
            ],
          ]),
        ],
      }),
      new TableRow({
        children: [
          compactCell(['5'], { align: AlignmentType.CENTER }),
          compactCell(['Lê Huy Phong'], { bold: true }),
          compactCell(['THPT Quang Trung – Đống Đa · Lớp 12A1', 'IELTS 7.0; SAT 1510']),
          compactCell(['Điều phối · Công thức SI (Bước 5)']),
          compactCell(['Kiểm tra cách đọc công thức, chữ Hy Lạp và đơn vị đo (SI); tổng hợp phiếu khảo sát thầy cô – học sinh, xếp lịch Zoom và tính bảng chi phí vừa sức.']),
          compactCell([
            [
              run('Bảng quy ước đọc ', { size: 20 }),
              redRun('[X]', { size: 20 }),
              run(' công thức/chữ Hy Lạp & đơn vị SI (MC-11); Tổng hợp ', { size: 20 }),
              redRun('[N]', { size: 20 }),
              run(' phiếu khảo sát (MC-01); Bảng chi phí & lịch trực (MC-02, MC-03 · PL1–PL3).', { size: 20 }),
            ],
          ]),
        ],
      }),
    ],
  });

  const sigCell = (roleLabel: string, nameLabel: string) =>
    new TableCell({
      width: { size: 33, type: WidthType.PERCENTAGE },
      borders: NO_BORDERS,
      children: [
        p(roleLabel, {
          align: AlignmentType.CENTER,
          bold: true,
          size: 22,
          spaceBefore: 15,
          spaceAfter: 4,
          line: 205,
        }),
        p('(Ký, ghi rõ họ tên)', {
          align: AlignmentType.CENTER,
          italics: true,
          size: 20,
          spaceBefore: 0,
          spaceAfter: 160,
          line: 200,
        }),
        p(nameLabel, {
          align: AlignmentType.CENTER,
          bold: true,
          size: 22,
          spaceBefore: 8,
          spaceAfter: 8,
          line: 205,
        }),
      ],
    });

  const signatureTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          sigCell('NGƯỜI HƯỚNG DẪN', 'ThS. Nguyễn Thị Huệ'),
          sigCell('THÀNH VIÊN 1 (TRƯỞNG NHÓM)', 'Phạm Nam Khánh'),
          sigCell('THÀNH VIÊN 2', 'Nguyễn Nhã Thái An'),
        ],
      }),
      new TableRow({
        children: [
          sigCell('THÀNH VIÊN 3', 'Lê Minh Anh'),
          sigCell('THÀNH VIÊN 4', 'Trần Hà Quang Minh'),
          sigCell('THÀNH VIÊN 5', 'Lê Huy Phong'),
        ],
      }),
    ],
  });

  // ============================================================================
  // TRANG 3: MỤC I – TỔNG QUAN MÔ HÌNH (BUSINESS MODEL CANVAS ĐÚNG PHỤ LỤC 01)
  // ============================================================================
  const bmcTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          bodyCell(
            [
              '• Ban Giám hiệu, Tổ Vật lí và Tổ Tiếng Anh Trường THPT Quang Trung – Đống Đa (cô hướng dẫn ThS. Nguyễn Thị Huệ).',
              '• Các CLB Tiếng Anh, Vật lí ở trường THPT và anh chị sinh viên ĐH Sư phạm, KHTN, Bách khoa, Ngoại ngữ cùng tham gia làm trợ giảng.',
              '• Các dịch vụ giúp web chạy ổn định (máy chủ, công cụ đọc mẫu AI, phòng họp Zoom).',
              '• Các trường THPT và các thầy cô ở khu vực còn nhiều khó khăn của thành phố (nhận 10 suất Pro miễn phí).',
            ],
            { title: 'ĐỐI TÁC CHÍNH', widthPct: 20, rowSpan: 2, size: 22 }
          ),
          bodyCell(
            [
              '• Giữ cho web PHY-ENGLISH chạy mượt và cập nhật thêm tính năng theo góp ý thật của thầy cô (giáo án 2 cột, Kho 3 lớp, 5 khu luyện nói, đồ thị theo bài).',
              '• Duy trì nhóm Trợ giảng trẻ: 5 bạn cùng rà lỗi bài mẫu, hướng dẫn cộng tác viên mới và xếp lịch tập giảng Zoom 1-1.',
              '• Tổ chức các buổi chia sẻ mẫu trực tuyến (45–60 phút) để thầy cô các trường dùng thử trực tiếp.',
            ],
            { title: 'HOẠT ĐỘNG CHÍNH', widthPct: 20, size: 22 }
          ),
          bodyCell(
            [
              '• Làm riêng cho môn Vật lí THPT theo chương trình mới: hướng dẫn đọc công thức 2 lớp, chữ Hy Lạp, đơn vị đo và tự tạo đồ thị minh họa ngay từ bài thầy cô sắp dạy.',
              '• 5 bước tự luyện gọn trong 25–30 phút/bài, có giọng đọc mẫu nghe rõ và AI góp ý phát âm.',
              '• Học sinh, sinh viên giỏi tiếng Anh (IELTS từ 7.0) tập giảng 1-1 qua Zoom với thái độ lễ phép, luôn để thầy cô làm chủ chuyên môn.',
            ],
            { title: 'GIẢI PHÁP GIÁ TRỊ', widthPct: 20, rowSpan: 2, size: 22 }
          ),
          bodyCell(
            [
              '• Thầy cô tự luyện lúc nào rảnh cũng được (có dịch câu ngắn, câu chữa cháy khi bí từ và ôn vội 3–10 phút giờ ra chơi).',
              '• Tập giảng Zoom 1-1 dựa đúng vào những chỗ thầy cô tự chọn gửi trước.',
              '• Kho bài giảng chia sẻ hoàn toàn tự nguyện, ghi rõ tên thầy cô soạn và gỡ xuống lúc nào cũng được.',
            ],
            { title: 'QUAN HỆ KHÁCH HÀNG', widthPct: 20, size: 22 }
          ),
          bodyCell(
            [
              '• Nhóm trường học: Ban Giám hiệu và Tổ Vật lí các trường THPT đang dần đưa tiếng Anh vào giờ dạy.',
              '• Nhóm thầy cô cá nhân: Giáo viên Vật lí THPT muốn tự tin đứng lớp song ngữ nhưng ít thời gian.',
              '• Cộng đồng: Học sinh công lập được học Vật lí bằng tiếng Anh miễn phí thêm; học sinh giỏi có việc làm thêm tri thức; 10 thầy cô vùng khó khăn nhận suất Pro miễn phí.',
            ],
            { title: 'PHÂN KHÚC KHÁCH HÀNG', widthPct: 20, rowSpan: 2, size: 22 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(
            [
              '• 05 học sinh trong nhóm (IELTS 7.0–8.0, HSG Vật lí, SAT 1510) và cô giáo hướng dẫn.',
              '• Quy trình 5 bước rà lỗi bài mẫu, tài liệu hướng dẫn cách đồng hành cùng thầy cô và mức học bổng rõ ràng theo từng buổi.',
              '• Trang web chạy thật tại phy-english-1.ai.studio, bộ giáo án mẫu lớp 10–12 và Góc Trợ giảng.',
            ],
            { title: 'TÀI NGUYÊN CHÍNH', widthPct: 20, size: 22 }
          ),
          bodyCell(
            [
              '• Mời thầy cô mở web dùng thử miễn phí ngay trên điện thoại hoặc máy tính để thấy hữu ích rồi truyền tai nhau.',
              '• Tặng 01 buổi chia sẻ mẫu trực tuyến (45–60 phút) cho Tổ Vật lí các trường THPT.',
              '• Chia sẻ qua các nhóm Zalo, Facebook của giáo viên Vật lí và các buổi sinh hoạt cụm trường.',
            ],
            { title: 'CÁC KÊNH THÔNG TIN VÀ KÊNH PHÂN PHỐI', widthPct: 20, size: 22 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(
            [
              '• Vốn góp ban đầu: 5 triệu đồng (nhóm tự tiết kiệm và xin gia đình ủng hộ, không vay mượn).',
              '• Tiền duy trì hàng tháng khi mở rộng: khoảng 2,4 triệu đồng/tháng (tên miền, máy chủ, tài khoản Zoom và chi phí hướng dẫn cộng tác viên).',
              '• Tiền chi theo từng lượt dùng: chi phí AI khoảng 5.000đ/thầy cô/tháng; học bổng trợ giảng 50.000đ/buổi 30 phút; trích quỹ giữ 10 suất Pro miễn phí cho thầy cô vùng khó khăn.',
            ],
            { title: 'CẤU TRÚC CHI PHÍ', widthPct: 40, columnSpan: 2, size: 22 }
          ),
          bodyCell(
            [
              '• Gói Miễn phí (0đ): Mở trải nghiệm đủ bài mẫu lớp 10–12, thử chuyển giáo án của mình và xem Kho dùng chung.',
              '• Gói Cá nhân PRO (249.000đ/năm, khoảng 20.750đ/tháng): tự luyện với AI không giới hạn.',
              '• Gói Cá nhân PRO+ (179.000đ/tháng: thêm 2 buổi Zoom 1-1) và Gói Trường học (50.000đ/tài khoản/tháng; 10 thầy cô là 6 triệu/năm kèm 1 buổi Zoom mỗi tháng). Dự kiến tự cân đối thu – chi từ Tháng 6; trong thời gian dự thi, web mở miễn phí hoàn toàn.',
            ],
            { title: 'DÒNG DOANH THU', widthPct: 60, columnSpan: 3, size: 22 }
          ),
        ],
      }),
    ],
  });

  // ============================================================================
  // CÁC BẢNG CÔ ĐỌNG TRONG PHẦN NỘI DUNG CHÍNH (TRANG 4 – TRANG 10)
  // ============================================================================
  const productFlowTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Bước', 10, 24),
          headerCell('Khu vực trên web', 26, 24),
          headerCell('Cách hoạt động để giúp thầy cô chuẩn bị tiết dạy (Phần lắp bổ sung)', 64, 24),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Bước 1'], { align: AlignmentType.CENTER, bold: true, size: 24, color: RED_HEX }),
          bodyCell(['Xưởng giáo án song ngữ & Kho 3 lớp'], { bold: true, size: 24, color: RED_HEX }),
          bodyCell(
            [
              'Thầy cô tải file Word hoặc PDF giáo án tiếng Việt lên, web chuyển thành bảng song ngữ 2 cột thẳng hàng từng đoạn, bấm câu hay bôi đen cụm từ nào là nghe mẫu ngay, hiện hộp “Nhắc kiểm tra lại thuật ngữ” và cho tải file Word về in. Bài được tách rõ 3 lớp kho: Bài riêng của thầy cô, Bộ bài mẫu lớp 10–12 để xem thử, và Kho chia sẻ tự nguyện (ghi tên tác giả, muốn gỡ lúc nào cũng được).',
            ],
            { size: 24, color: RED_HEX }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Bước 2'], { align: AlignmentType.CENTER, bold: true, size: 24, color: RED_HEX }),
          bodyCell(['Phòng luyện nói 5 khu & Đồ thị mô phỏng theo bài'], { bold: true, size: 24, color: RED_HEX }),
          bodyCell(
            [
              'Tập trọn 01 bài chỉ khoảng 25–30 phút, có giọng đọc mẫu rõ ràng và AI góp ý phát âm: (1) Từ khóa & Cách đọc công thức 2 lớp; (2) Câu điều hành lớp học; (3) Giải thích kiến thức (Định luật 3 mức độ, đồ thị tương tác tự tạo đúng theo bài vừa tải lên, 7 bước nói khi làm thí nghiệm); (4) Tập trả lời câu hỏi bất ngờ của học sinh; (5) Tổng duyệt đứng lớp (đọc từng câu, nói đuổi theo mẫu và tập giảng thử với AI).',
            ],
            { size: 24, color: RED_HEX }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Bước 3'], { align: AlignmentType.CENTER, bold: true, size: 24, color: RED_HEX }),
          bodyCell(['Ôn vội giờ ra chơi, Dịch nhanh – Câu SOS & Sổ lỗi sai'], { bold: true, size: 24, color: RED_HEX }),
          bodyCell(
            [
              'Mục “Tôi sắp lên lớp (3 · 5 · 10 phút)” chỉ lọc đúng 3–5 từ hoặc câu thầy cô hay vấp nhất để nhẩm lại ngay trước giờ vào lớp; kèm Dịch nhanh chuẩn cách nói trên bục giảng (có phiên âm IPA), kho câu SOS xử lí tình huống bất ngờ, Sổ tay lỗi sai tự lưu và Phiếu tiến bộ PDF.',
            ],
            { size: 24, color: RED_HEX }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Bước 4'], { align: AlignmentType.CENTER, bold: true, size: 24, color: RED_HEX }),
          bodyCell(['Góc Trợ giảng & Tập giảng Zoom 1-1'], { bold: true, size: 24, color: RED_HEX }),
          bodyCell(
            [
              'Thầy cô chọn giờ rảnh để tập giảng thử 30 phút qua Zoom cùng 05 bạn trong nhóm (IELTS 7.0–8.0) và tự quyết định có gửi trước Sổ tay lỗi sai hay không. Nhóm em giữ nguyên tắc rất rõ: học sinh chỉ góp ý phát âm và đóng vai học sinh hỏi bài; thầy cô luôn là người làm chủ kiến thức Vật lí và cách dạy.',
            ],
            { size: 24, color: RED_HEX }
          ),
        ],
      }),
    ],
  });

  const comparisonTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Điều thầy cô cần', 19, 23),
          headerCell('PHY-ENGLISH (Nhóm em)', 24, 23),
          headerCell('STEM English & AI-PhysicsBook', 19, 23),
          headerCell('ELSA Speak / Schools', 19, 23),
          headerCell('ChatGPT (Voice)', 19, 23),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Chuyển giáo án 2 cột & giữ riêng tư'], { bold: true, size: 23 }),
          bodyCell(['Tải giáo án sắp dạy lên thành 2 cột thẳng hàng + hộp nhắc rà từ + Kho 3 lớp giữ riêng tư.'], {
            bold: true,
            size: 23,
          }),
          bodyCell(['Mạnh về kho bài giảng và học liệu Vật lí song ngữ có sẵn.'], { size: 23 }),
          bodyCell(['Nhập chữ rời để luyện đọc nhưng không có mục chuyển giáo án 2 cột.'], { size: 23 }),
          bodyCell(['Làm được nhiều việc nhưng thầy cô phải tự viết câu lệnh và tự sửa bố cục, rà lỗi từ.'], { size: 23 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Luyện giảng Vật lí & đồ thị theo bài'], { bold: true, size: 23 }),
          bodyCell(['Đi liền 5 khu: đọc công thức 2 lớp, giải thích 3 mức độ, tự tạo đồ thị theo bài, câu SOS.'], {
            bold: true,
            size: 23,
          }),
          bodyCell(['Có hình ảnh mô phỏng đẹp; cần kiểm tra thêm ở phần giúp thầy cô tự tập nói.'], { size: 23 }),
          bodyCell(['Chấm phát âm rất kỹ nhưng không có công thức hay đồ thị Vật lí.'], { size: 23 }),
          bodyCell(['Nói chuyện tự nhiên nhưng không có mô phỏng động và lộ trình ôn 3–10 phút trước lớp.'], { size: 23 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Người thật đồng hành & sẻ chia cộng đồng'], { bold: true, size: 23 }),
          bodyCell(['Tự luyện AI 24/7 + học sinh THPT tập giảng Zoom 1-1 + tặng 10 suất Pro vùng khó khăn.'], {
            bold: true,
            size: 23,
          }),
          bodyCell(['Chủ yếu hoạt động trên web và các nhóm trao đổi trực tuyến.'], { size: 23 }),
          bodyCell(['Tự luyện 100% với máy, không có người đồng hành môn Vật lí.'], { size: 23 }),
          bodyCell(['Không có học sinh trợ giảng hay cách dùng chung cho cả tổ Vật lí.'], { size: 23 }),
        ],
      }),
    ],
  });

  const riskTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Điều nhóm em lo lắng / Khó khăn dễ gặp', 33, 24),
          headerCell('Cách nhóm em phòng tránh và xử lí', 67, 24),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['1. AI dịch sai nghĩa hoặc lệch kiến thức Vật lí'], { bold: true, size: 24 }),
          bodyCell(
            [
              'Hiện hộp “Nhắc kiểm tra lại thuật ngữ” ngay trên giáo án, 5 bạn chia nhau rà bài mẫu qua 5 bước (Vật lí, tiếng Anh, phát âm, câu hỏi lớp học, đơn vị SI) và để thầy cô luôn là người sửa, chốt nội dung cuối cùng.',
            ],
            { size: 24 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['2. Thầy cô ngại lộ giáo án riêng hoặc vướng bản quyền'], { bold: true, size: 24 }),
          bodyCell(
            [
              'Giáo án thầy cô tải lên mặc định chỉ mình thầy cô xem được; chỉ khi thầy cô tự tay bấm chia sẻ mới đưa vào Kho dùng chung (ghi rõ tên thầy cô, phi thương mại và gỡ xuống ngay khi muốn).',
            ],
            { size: 24 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['3. Học sinh trợ giảng bận ôn thi, không kịp trực Zoom'], { bold: true, size: 24 }),
          bodyCell(
            [
              'Cả nhóm thống nhất mỗi bạn chỉ nhận tối đa 2 buổi/tuần (tổng 5 bạn là 40 buổi/tháng) để không ảnh hưởng bài vở ở trường. Khi lịch vượt 30 buổi/tháng, nhóm sẽ mời thêm các bạn trong CLB Tiếng Anh và anh chị sinh viên phụ tiếp.',
            ],
            { size: 24 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['4. Thầy cô lớn tuổi ngại cài đặt hoặc mạng trường yếu'], { bold: true, size: 24 }),
          bodyCell(
            [
              'Chỉ cần bấm link hoặc quét Mã QR là dùng ngay trên trình duyệt, không cần cài ứng dụng; chữ to dễ đọc; web lưu tạm âm thanh đã phát để bấm lại là nghe ngay và tự chuyển giọng dự phòng trên máy khi mạng chập chờn.',
            ],
            { size: 24 }
          ),
        ],
      }),
    ],
  });

  // Bảng tóm gọn các gói sử dụng cho Mục II.5 (viết nhẹ nhàng, dễ hiểu theo tinh thần Khối THPT)
  const financeSummaryTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Gói sử dụng & Quyền lợi', 35, 23),
          headerCell('Mức phí (tính/tháng)', 16, 23),
          headerCell('Khoản chi trực tiếp (AI + HS + Quỹ vùng khó)', 27, 23),
          headerCell('Phần còn lại duy trì web', 22, 23),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Miễn phí (Dùng thử bài mẫu 10–12 + Kho dùng chung)'], { bold: true, size: 23 }),
          bodyCell(['0đ'], { align: AlignmentType.RIGHT, size: 23 }),
          bodyCell(['~2.000đ (tiết kiệm nhờ lưu tạm âm thanh)'], { align: AlignmentType.RIGHT, size: 23 }),
          bodyCell(['Giúp thầy cô trải nghiệm trước'], { align: AlignmentType.CENTER, size: 23 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Cá nhân PRO (Tự luyện AI cả năm; 249.000đ/năm)'], { bold: true, size: 23 }),
          bodyCell(['20.750đ'], { align: AlignmentType.RIGHT, bold: true, size: 23 }),
          bodyCell(['7.500đ (AI 5k + Quỹ 2,5k)'], { align: AlignmentType.RIGHT, size: 23 }),
          bodyCell(['13.250đ (~64%)'], { align: AlignmentType.RIGHT, bold: true, size: 23, color: PRIMARY_HEX }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Cá nhân PRO+ (AI + 02 buổi Zoom 1-1; 80k/buổi)'], { bold: true, size: 23 }),
          bodyCell(['179.000đ'], { align: AlignmentType.RIGHT, bold: true, size: 23 }),
          bodyCell(['119.000đ (AI 5k + HS 100k + Quỹ 14k)'], { align: AlignmentType.RIGHT, size: 23 }),
          bodyCell(['60.000đ (~34%)'], { align: AlignmentType.RIGHT, bold: true, size: 23, color: PRIMARY_HEX }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Gói Trường học (50k/tài khoản/th; 10 GV + 1b Zoom/th)'], { bold: true, size: 23 }),
          bodyCell(['500.000đ'], { align: AlignmentType.RIGHT, bold: true, size: 23 }),
          bodyCell(['150.000đ (AI 50k + HS 50k + Quỹ 50k)'], { align: AlignmentType.RIGHT, size: 23 }),
          bodyCell(['350.000đ (70%)'], { align: AlignmentType.RIGHT, bold: true, size: 23, color: PRIMARY_HEX }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(
            [
              'TÓM TẮT DỰ TÍNH NĂM ĐẦU: Vốn nhóm tự góp 5 triệu (không vay mượn) · Tiền duy trì web khoảng 2,4 triệu/tháng · Cả 5 bạn trực tối đa 40 buổi Zoom/tháng (27 buổi có phí + 10 buổi vùng khó + 3 buổi dự phòng mùa thi) · Dự kiến đủ tự nuôi web từ Tháng 6 · Cả năm thu khoảng 68,3 triệu, dư khoảng 19,8 triệu để hoàn vốn và làm thêm môn Hóa, Sinh.',
            ],
            { columnSpan: 4, bold: true, size: 23, shadeFill: LIGHT_SHADE, color: PRIMARY_HEX }
          ),
        ],
      }),
    ],
  });

  const roadmapKpiTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Thời gian', 18, 23),
          headerCell('Việc chính nhóm em dự kiến làm', 42, 23),
          headerCell('Kết quả mong đợi & Người phụ trách', 40, 23),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tháng 1–3', '(Dùng thử & Sửa lỗi)'], { bold: true, size: 23 }),
          bodyCell(
            [
              'Chạy thử và so sánh thật 03 bài lớp 10–11–12 với các công cụ khác; mời thầy cô Tổ Vật lí Trường THPT Quang Trung – Đống Đa dùng thử và góp ý để chỉnh lại web cho thật dễ dùng.',
            ],
            { size: 23 }
          ),
          bodyCell(
            [
              'Xong đủ 12 đầu việc tự kiểm tra; mời được 8–10 thầy cô trải nghiệm; thực hiện ≥ 10 buổi Zoom và có ≥ 10 giáo án chia sẻ. (Nam Khánh, Thái An, Minh Anh & cô Huệ).',
            ],
            { size: 23 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tháng 4–6', '(Thêm trợ giảng & Tự đứng vững)'], { bold: true, size: 23 }),
          bodyCell(
            [
              'Mời và hướng dẫn thêm các bạn trong CLB Tiếng Anh ở trường THPT cùng anh chị sinh viên ĐH Sư phạm, KHTN, Bách khoa, Ngoại ngữ (IELTS từ 7.0); tổ chức các buổi chia sẻ trực tuyến tới các trường ở Hà Nội.',
            ],
            { size: 23 }
          ),
          bodyCell(
            [
              'Có thêm 15–20 bạn trợ giảng; kết nối được 5 trường cùng 30 thầy cô cá nhân để tự cân đối chi phí từ Tháng 6; trao tận tay 10 suất Pro cho thầy cô vùng khó khăn của thành phố.',
            ],
            { size: 23 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tháng 7–12', '(Duy trì đều & Mở rộng)'], { bold: true, size: 23 }),
          bodyCell(
            [
              'Duy trì mô hình Nhóm Trợ giảng trẻ kết hợp web PHY-ENGLISH; tặng buổi chia sẻ mẫu 45–60 phút để giới thiệu tới các trường THPT tỉnh khác; thử mở rộng cách làm sang môn Hóa học và Sinh học.',
            ],
            { size: 23 }
          ),
          bodyCell(
            [
              '15 trường và 66 thầy cô cá nhân đồng hành (dự kiến thu 68,3 triệu, dư ~19,8 triệu để tái đầu tư); tạo việc làm thêm tri thức cho ≥ 30 bạn trẻ; giữ đều 10 suất Pro vùng khó khăn.',
            ],
            { size: 23 }
          ),
        ],
      }),
    ],
  });

  // ============================================================================
  // SECTION 3: TÀI LIỆU MINH CHỨNG & PHỤ LỤC (KHÔNG TÍNH VÀO GIỚI HẠN 10 TRANG)
  // ============================================================================
  const surveyTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Nội dung nhóm em khảo sát tại Trường THPT Quang Trung & các trường gần đây', 52, 24),
          headerCell('Thầy cô dạy Vật lí (N = [điền N])', 24, 24),
          headerCell('Các bạn học sinh THPT (N = [điền N])', 24, 24),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tỷ lệ thấy khó khi đọc từ Vật lí nhiều âm tiết, công thức & chữ cái Hy Lạp'], { size: 24 }),
          bodyCell([[redRun('[Điền %]%', { size: 24 })]], { align: AlignmentType.CENTER }),
          bodyCell([[redRun('[Điền %]%', { size: 24 }), run(' muốn được học Vật lí song ngữ', { size: 24 })]], {
            align: AlignmentType.CENTER,
          }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Thời gian trung bình tự soạn 01 bài giáo án Vật lí song ngữ (khi chưa dùng web)'], { size: 24 }),
          bodyCell([[redRun('[Điền số] phút / bài', { size: 24 })]], { align: AlignmentType.CENTER }),
          bodyCell(['—'], { align: AlignmentType.CENTER, size: 24 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tỷ lệ muốn dùng thử web luyện nói có AI và học sinh trợ giảng cùng hỗ trợ'], { size: 24 }),
          bodyCell([[redRun('[Điền %]%', { size: 24 })]], { align: AlignmentType.CENTER }),
          bodyCell(
            [[redRun('[Điền %]%', { size: 24 }), run(' bạn IELTS ≥7.0 sẵn sàng làm trợ giảng', { size: 24 })]],
            { align: AlignmentType.CENTER }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Mức phí thấy hợp lí (cá nhân hoặc tổ bộ môn) cho trang web làm riêng môn Vật lí'], { size: 24 }),
          bodyCell([[redRun('[Điền % & mức giá kỳ vọng]', { size: 24 })]], { align: AlignmentType.CENTER }),
          bodyCell(['—'], { align: AlignmentType.CENTER, size: 24 }),
        ],
      }),
    ],
  });

  const fixedCostTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Khoản chi cố định hàng tháng (khi mở rộng)', 48, 24),
          headerCell('Dự tính / tháng', 20, 24),
          headerCell('Dùng vào việc gì', 32, 24),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tên miền, chứng chỉ bảo mật SSL & email gửi thông báo (chia theo tháng)'], { size: 24 }),
          bodyCell(['150.000đ'], { align: AlignmentType.RIGHT, size: 24 }),
          bodyCell(['Giữ đường link web chạy ổn định và an toàn'], { size: 24 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Máy chủ web, cơ sở dữ liệu đám mây & sao lưu tự động'], { size: 24 }),
          bodyCell(['850.000đ'], { align: AlignmentType.RIGHT, size: 24 }),
          bodyCell(['Lưu giáo án riêng tư của thầy cô và Kho dùng chung'], { size: 24 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tài khoản Zoom Pro & công cụ xếp lịch tập giảng'], { size: 24 }),
          bodyCell(['450.000đ'], { align: AlignmentType.RIGHT, size: 24 }),
          bodyCell(['Tập giảng 30–45 phút không bị ngắt giữa chừng'], { size: 24 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Giới thiệu tới cụm trường, tập huấn các bạn trợ giảng & dự phòng kỹ thuật'], { size: 24 }),
          bodyCell(['950.000đ'], { align: AlignmentType.RIGHT, size: 24 }),
          bodyCell(['Buổi chia sẻ chuyên môn, giấy chứng nhận & sửa lỗi web'], { size: 24 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['TỔNG TIỀN DUY TRÌ HÀNG THÁNG'], {
            bold: true,
            size: 24,
            shadeFill: LIGHT_SHADE,
            color: PRIMARY_HEX,
          }),
          bodyCell(['2.400.000đ'], {
            align: AlignmentType.RIGHT,
            bold: true,
            size: 24,
            shadeFill: LIGHT_SHADE,
            color: PRIMARY_HEX,
          }),
          bodyCell(['Tính cả năm là 28.800.000đ'], {
            bold: true,
            size: 24,
            shadeFill: LIGHT_SHADE,
          }),
        ],
      }),
    ],
  });

  const mentorCapacityTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Khả năng trực Zoom của nhóm (tính 1 tháng = 4 tuần)', 52, 24),
          headerCell('Số buổi', 18, 24),
          headerCell('Cách tính & Nguyên tắc giữ lịch học của nhóm', 30, 24),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Số buổi tối đa của 05 bạn trong nhóm (5 bạn × tối đa 2 buổi/tuần × 4 tuần)'], {
            bold: true,
            size: 24,
          }),
          bodyCell(['40,0 buổi/tháng'], {
            align: AlignmentType.RIGHT,
            bold: true,
            size: 24,
            color: PRIMARY_HEX,
          }),
          bodyCell(['Thù lao 50.000đ/buổi 30p (~100k/giờ làm online ở nhà, tối đa 400k/bạn/tháng + giấy chứng nhận)'], {
            size: 24,
          }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Lịch tập giảng cho gói PRO+ (Tháng 7–12: 6 thầy cô × 2 buổi/tháng)'], { size: 24 }),
          bodyCell(['12,0 buổi/tháng'], { align: AlignmentType.RIGHT, size: 24 }),
          bodyCell(['Chi thù lao trợ giảng 100.000đ/gói/tháng (tổng 600k/tháng)'], { size: 24 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Lịch tập giảng cho gói Trường học (15 trường × 01 buổi/tháng = 12 buổi/năm)'], { size: 24 }),
          bodyCell(['15,0 buổi/tháng'], { align: AlignmentType.RIGHT, size: 24 }),
          bodyCell(['Khớp mức chi 50.000đ/trường/tháng (tổng 750k/tháng), thống nhất rõ ngay từ đầu'], {
            size: 24,
          }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tổng buổi có thu phí (Tháng 7–12) / Số buổi còn dư để hỗ trợ'], {
            bold: true,
            size: 24,
            shadeFill: LIGHT_SHADE,
          }),
          bodyCell(['27,0 / dư 13,0 buổi'], {
            align: AlignmentType.RIGHT,
            bold: true,
            size: 24,
            shadeFill: LIGHT_SHADE,
            color: PRIMARY_HEX,
          }),
          bodyCell(['Dành hỗ trợ 10 suất Pro tài trợ GV vùng khó khăn của thành phố và dự phòng mùa thi'], {
            bold: true,
            size: 24,
            shadeFill: LIGHT_SHADE,
          }),
        ],
      }),
    ],
  });

  const cashflow12mTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Giai đoạn', 18, 23),
          headerCell('Số lượng dự kiến / tháng', 24, 23),
          headerCell('Tiền thu dự kiến', 14, 23),
          headerCell('Tổng chi (Cố định + Trực tiếp)', 15, 23),
          headerCell('Tiền dư / (Bù lỗ)', 14, 23),
          headerCell('Đóng góp cho cộng đồng', 15, 23),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tháng 1–3', '(Dùng thử tại trường)'], { bold: true, size: 23 }),
          bodyCell(['01 trường dùng thử miễn phí (chưa thu phí)'], { size: 23 }),
          bodyCell(['0đ'], { align: AlignmentType.RIGHT, size: 23 }),
          bodyCell(['2.700.000đ', '(900k/tháng)'], { align: AlignmentType.RIGHT, size: 23 }),
          bodyCell(['(2.700.000đ)'], { align: AlignmentType.RIGHT, size: 23 }),
          bodyCell(['~10 thầy cô dùng thử; ~1.200 HS hưởng lợi'], { size: 23 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tháng 4–6', '(Mở rộng cụm Đống Đa)'], { bold: true, size: 23 }),
          bodyCell(['TB 4 trường + 20 PRO + 4 PRO+ (Tháng 6 đạt 5 trường + 24 PRO + 6 PRO+ → hòa vốn)'], { size: 23 }),
          bodyCell(['9.393.000đ', '(3,13tr/tháng)'], { align: AlignmentType.RIGHT, size: 23 }),
          bodyCell(['10.878.000đ', '(3,63tr/tháng)'], { align: AlignmentType.RIGHT, size: 23 }),
          bodyCell(['(1.485.000đ)'], { align: AlignmentType.RIGHT, size: 23 }),
          bodyCell(['Trao 10 suất Pro cho GV vùng khó khăn của thành phố'], { size: 23 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tháng 7–12', '(Hà Nội & các tỉnh)'], { bold: true, size: 23 }),
          bodyCell(['15 trường + 60 PRO + 6 PRO+'], { size: 23 }),
          bodyCell(['58.914.000đ', '(9,82tr/tháng)'], { align: AlignmentType.RIGHT, size: 23 }),
          bodyCell(['34.884.000đ', '(5,81tr/tháng)'], { align: AlignmentType.RIGHT, size: 23 }),
          bodyCell(['+24.030.000đ', '(+4,01tr/tháng)'], {
            align: AlignmentType.RIGHT,
            bold: true,
            size: 23,
            color: PRIMARY_HEX,
          }),
          bodyCell(['Duy trì 10 suất Pro tài trợ GV vùng khó khăn của thành phố (~1.200 HS)'], { size: 23 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['CẢ NĂM 1 (12 THÁNG)'], {
            bold: true,
            size: 23,
            shadeFill: LIGHT_SHADE,
            color: PRIMARY_HEX,
          }),
          bodyCell(['Tự cân đối thu – chi từ Tháng 6'], {
            bold: true,
            size: 23,
            shadeFill: LIGHT_SHADE,
          }),
          bodyCell(['68.307.000đ'], {
            align: AlignmentType.RIGHT,
            bold: true,
            size: 23,
            shadeFill: LIGHT_SHADE,
            color: PRIMARY_HEX,
          }),
          bodyCell(['48.462.000đ'], {
            align: AlignmentType.RIGHT,
            bold: true,
            size: 23,
            shadeFill: LIGHT_SHADE,
          }),
          bodyCell(['+19.845.000đ'], {
            align: AlignmentType.RIGHT,
            bold: true,
            size: 23,
            shadeFill: LIGHT_SHADE,
            color: PRIMARY_HEX,
          }),
          bodyCell(['Hoàn lại vốn 5tr & còn ~14,8tr nâng cấp web'], {
            bold: true,
            size: 23,
            shadeFill: LIGHT_SHADE,
          }),
        ],
      }),
    ],
  });

  const benchmarkLessonsTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Khối lớp', 12, 24),
          headerCell('Bài học chọn để chạy thử', 26, 24),
          headerCell('Nội dung trọng tâm đem so sánh', 34, 24),
          headerCell('Kết quả ghi nhận (Trước / Sau / Công cụ khác)', 28, 24),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Lớp 10'], { align: AlignmentType.CENTER, bold: true, size: 24 }),
          bodyCell(['Định luật II Newton / Sự rơi tự do'], { bold: true, size: 24 }),
          bodyCell(['Lực, gia tốc g, đồ thị v–t/s–t, cách đọc F = m·a và phân biệt mass/weight.'], { size: 24 }),
          bodyCell([[redRun('[Điền thời gian soạn, nhận xét của GV Vật lí & GV Tiếng Anh]', { size: 24 })]]),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Lớp 11'], { align: AlignmentType.CENTER, bold: true, size: 24 }),
          bodyCell(['Dao động điều hòa'], { bold: true, size: 24 }),
          bodyCell(['Đồ thị li độ – thời gian, phương trình x = A·cos(ωt + φ), pha dao động & chữ cái ω, φ.'], {
            size: 24,
          }),
          bodyCell([[redRun('[Điền thời gian soạn, nhận xét của GV Vật lí & GV Tiếng Anh]', { size: 24 })]]),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Lớp 12'], { align: AlignmentType.CENTER, bold: true, size: 24 }),
          bodyCell(['Cảm ứng điện từ'], { bold: true, size: 24 }),
          bodyCell(['Định luật Faraday, định luật Lenz, kí hiệu từ thông Φ và cách giải thích chiều dòng điện cảm ứng.'], {
            size: 24,
          }),
          bodyCell([[redRun('[Điền thời gian soạn, nhận xét của GV Vật lí & GV Tiếng Anh]', { size: 24 })]]),
        ],
      }),
    ],
  });

  const benchmarkChecklistTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('STT', 8, 23),
          headerCell('12 đầu việc nhóm em cần tự kiểm tra thật trước vòng Quốc gia', 56, 23),
          headerCell('Tiến độ / Kết quả ghi nhận', 36, 23),
        ],
      }),
      ...[
        'Chụp ảnh màn hình thật của từng công cụ so sánh (STEM English, AI-PhysicsBook, ELSA, ChatGPT Voice)',
        'Ghi lại bảng giá và giới hạn bản miễn phí của từng nền tảng',
        'Thử đưa cùng 01 giáo án Vật lí tiếng Việt vào các nền tảng để so sánh kết quả chuyển song ngữ',
        'Kiểm tra độ chính xác của 30 từ vựng Vật lí hay gặp ở lớp 10–11–12',
        'Kiểm tra cách hiển thị và cách đọc 20 công thức, đơn vị đo và chữ cái Hy Lạp',
        'Thử 10 tình huống học sinh đặt câu hỏi khó hoặc hiểu nhầm kiến thức trên lớp',
        'Bấm giờ thử tốc độ web trên 4G/Wi-Fi và đo thời gian thầy cô chuẩn bị bài trước–sau khi dùng app',
        'Nhờ giáo viên Vật lí xem lại độc lập để chắc chắn không sai bản chất kiến thức',
        'Nhờ giáo viên Tiếng Anh nghe và góp ý về phát âm, ngữ điệu và độ tự nhiên của lời giảng',
        'Thử nghiệm so sánh giữa thầy cô chỉ tự luyện với AI và thầy cô có thêm buổi Zoom cùng học sinh trợ giảng',
        'Gửi phiếu hỏi mức độ hài lòng và mức phí mà thầy cô/nhà trường thấy phù hợp',
        'Tập hợp ảnh chụp, bảng số liệu thật và cập nhật lại bảng so sánh chính thức',
      ].map(
        (item, idx) =>
          new TableRow({
            children: [
              bodyCell([String(idx + 1)], { align: AlignmentType.CENTER, size: 23 }),
              bodyCell([item], { size: 23 }),
              bodyCell([[redRun('☐ Chưa xong / [Điền kết quả & link minh chứng]', { size: 23 })]]),
            ],
          })
      ),
    ],
  });

  return new Document({
    creator: 'PHY-ENGLISH Student Team - THPT Quang Trung Dong Da',
    title:
      'PHY-ENGLISH – Hệ thống huấn luyện và hỗ trợ giáo viên giảng dạy Vật lí song ngữ bằng AI kết hợp học sinh trợ giảng',
    description:
      'Bản thuyết minh dự án tham dự Cuộc thi SV_STARTUP lần thứ IX – Khối THPT (Chuẩn Phụ lục 01 – QĐ 3342/QĐ-BGDĐT – ≤ 10 trang, cỡ chữ 14)',
    sections: [
      // ======================================================================
      // SECTION 1: TRANG BÌA (KHÔNG ĐÁNH SỐ TRANG, KHÔNG TÍNH VÀO 10 TRANG)
      // ======================================================================
      {
        properties: {
          page: {
            size: A4_PAGE_SIZE,
            margin: { top: 1000, bottom: 1000, left: 1360, right: 1000 },
          },
        },
        children: [coverBox],
      },

      // ======================================================================
      // SECTION 2: NỘI DUNG CHÍNH (TRANG 1 – TRANG 10, TIMES NEW ROMAN 14PT)
      // ======================================================================
      {
        properties: {
          type: SectionType.NEXT_PAGE,
          page: {
            size: A4_PAGE_SIZE,
            margin: MAIN_MARGINS,
            pageNumbers: { start: 1 },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  run('PHY-ENGLISH · Bản thuyết minh dự án SV_STARTUP lần thứ IX (Phụ lục 01 – QĐ 3342/QĐ-BGDĐT)', {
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
                  run('Trường THPT Quang Trung – Đống Đa, Hà Nội   |   Trang ', {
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
          // ------------------------------------------------------------------
          // TRANG 1: THÔNG TIN THÀNH VIÊN VÀ NGƯỜI HƯỚNG DẪN (GỌN ĐÚNG 1 TRANG)
          // ------------------------------------------------------------------
          sectionHeading('Trang 1. Thông tin thành viên và người hướng dẫn', { spaceBefore: 0 }),
          p('1. Danh sách 05 học sinh thực hiện dự án:', { bold: true, spaceBefore: 6, spaceAfter: 25 }),
          membersTable,
          p('2. Người hướng dẫn:', { bold: true, spaceBefore: 55, spaceAfter: 18 }),
          bullet(
            'Họ tên, đơn vị công tác & vai trò: ',
            'ThS. Nguyễn Thị Huệ – Trường THPT Quang Trung – Đống Đa, Hà Nội (Giáo viên hướng dẫn, cố vấn chuyên môn môn Vật lí THPT).',
            { spaceAfter: 16 }
          ),
          bullet(
            'Phạm vi hướng dẫn: ',
            'Cô Huệ giúp nhóm kiểm tra độ chính xác kiến thức Vật lí theo chương trình phổ thông mới, góp ý để ứng dụng gần gũi với thói quen soạn bài của thầy cô không chuyên tiếng Anh, theo dõi các buổi tập giảng Zoom và hỗ trợ kết nối thầy cô dùng thử tại tổ bộ môn (cô không làm thay phần việc của học sinh).',
            { spaceAfter: 20 }
          ),
          p(
            'Các thành viên và người hướng dẫn cùng ký xác nhận những nội dung kê khai ở trang này là đúng sự thật:',
            { italics: true, size: 22, spaceBefore: 15, spaceAfter: 10 }
          ),
          signatureTable,
          new Paragraph({ children: [new PageBreak()] }),

          // ------------------------------------------------------------------
          // TRANG 2: TÓM TẮT DỰ ÁN (ĐỦ 06 GẠCH ĐẦU DÒNG CHUẨN PHỤ LỤC 01 – ĐÚNG 1 TRANG)
          // ------------------------------------------------------------------
          sectionHeading('Trang 2. Tóm tắt dự án', { spaceBefore: 0 }),
          bullet(
            'Lĩnh vực dự thi và lý do chọn lĩnh vực: ',
            [
              run('Kinh doanh tạo tác động xã hội', { bold: true }),
              run(' (công nghệ phục vụ giáo dục). Khi ngành giáo dục đang từng bước đưa tiếng Anh thành ngôn ngữ thứ hai trong trường học (theo '),
              run('Kết luận 91-KL/TW, Quyết định 2371/QĐ-TTg và Công văn 8151/BGDĐT-ĐANN', { bold: true }),
              run('), chúng em muốn làm một sản phẩm vừa đỡ vất vả cho thầy cô dạy Vật lí, vừa trích nguồn lực tặng miễn phí cho thầy cô ở vùng khó khăn của thành phố.'),
            ],
            { spaceAfter: 26, line: 248 }
          ),
          bullet(
            'Vấn đề cần giải quyết và nhóm khách hàng/thụ hưởng chính: ',
            [
              run(
                'Khi học Vật lí mỗi ngày ở trường, chúng em thấy thầy cô rất giỏi chuyên môn nhưng khi dạy song ngữ lại lúng túng, tốn nhiều thời gian tự dịch giáo án, hay e ngại lúc đọc công thức hay từ dài, và thiếu một nơi thuận tiện để tập nói trước giờ lên lớp. Nhóm em hướng tới '
              ),
              run('Tổ Vật lí các trường THPT', { bold: true }),
              run(' và '),
              run('từng thầy cô dạy Vật lí', { bold: true }),
              run('; người được hưởng lợi lâu dài là các thầy cô dạy Vật lí, học sinh trường công lập và một số thầy cô vùng khó khăn của thành phố (nhận 10 suất Pro miễn phí trong mỗi đợt 3 tháng).'),
            ],
            { spaceAfter: 26, line: 248 }
          ),
          bullet(
            'Giải pháp/sản phẩm/dịch vụ và giá trị khác biệt: ',
            [
              run('PHY-ENGLISH (“Luyện trước khi dạy – Tự tin khi đứng lớp”)', { bold: true }),
              run(' nối liền 3 chặng: (1) Xưởng giáo án song ngữ 2 cột (có hộp nhắc rà từ, Kho 3 lớp giữ riêng tư và '),
              run('tự tạo đồ thị tương tác đúng theo bài thầy cô tải lên', { bold: true }),
              run('); (2) Phòng luyện nói 5 khu (đọc công thức 2 lớp, nghe giọng mẫu, AI góp ý phát âm và chế độ ôn nhanh 3–10 phút giờ ra chơi); và (3) '),
              run('Trợ giảng ngược', { bold: true }),
              run(' – 05 học sinh IELTS 7.0–8.0 cùng thầy cô tập giảng 1-1 qua Zoom.'),
            ],
            { spaceAfter: 26, line: 248 }
          ),
          bullet(
            'Mức độ hoàn thiện hiện tại: ',
            [
              run('Sản phẩm thử nghiệm đã chạy trực tuyến và có thầy cô dùng thử ', { bold: true }),
              run('tại địa chỉ '),
              run('https://phy-english-1.ai.studio', { bold: true, color: PRIMARY_HEX }),
              run(', có sẵn bộ giáo án trải nghiệm lớp 10–12, phần tự tạo đồ thị theo bài, Sổ tay lỗi sai và Góc Trợ giảng. '),
              redRun('[Điền thêm số thầy cô đã dùng thử & số phút soạn bài rút ngắn được].'),
            ],
            { spaceAfter: 26, line: 248 }
          ),
          bullet(
            'Công nghệ, dữ liệu, phương pháp hoặc yếu tố đổi mới sáng tạo cốt lõi: ',
            [
              run('Thay vì tập trung nghiên cứu công nghệ lõi mới, nhóm chú trọng thiết kế một '),
              run('quy trình khép kín', { bold: true }),
              run(
                ' (từ chuyển giáo án song ngữ, tự luyện đọc công thức – phản xạ với AI đến tập giảng 1-1 cùng học sinh trợ giảng) giúp giáo viên đưa công nghệ vào việc dạy học Vật lí một cách thuận lợi, tự nhiên và tiết kiệm nhất. Nhóm tự rà soát bài mẫu qua 5 bước để bảo đảm đúng chuyên môn và kê khai trung thực phần có hỗ trợ từ AI theo Thể lệ (QĐ 3342/QĐ-BGDĐT).'
              ),
            ],
            { spaceAfter: 26, line: 248 }
          ),
          bullet(
            'Tác động dự kiến về kinh tế, xã hội, môi trường và khả năng nhân rộng: ',
            [
              run('Kinh tế: ', { bold: true }),
              run('Giúp thầy cô tiết kiệm 70–80% chi phí so với học gia sư 1-1; tạo việc làm thêm tri thức 50.000đ/buổi 30 phút cho học sinh, sinh viên giỏi; vốn góp 5 triệu, dự kiến tự nuôi web từ Tháng 6. '),
              run('Xã hội: ', { bold: true }),
              run('Giúp thầy cô tự tin đứng lớp, mang đến những giờ học song ngữ chất lượng cho học sinh và tặng 10 suất Pro vùng khó khăn. '),
              run('Môi trường: ', { bold: true }),
              run('Lưu giáo án trên web và tập giảng qua Zoom giúp đỡ tốn giấy in nháp và giảm đi lại. '),
              run('Nhân rộng: ', { bold: true }),
              run('Kết nối thêm các CLB Tiếng Anh, sinh viên đại học và mở rộng sang môn Hóa, Sinh.'),
            ],
            { spaceAfter: 20, line: 248 }
          ),
          new Paragraph({ children: [new PageBreak()] }),

          // ------------------------------------------------------------------
          // TRANG 3: I. TỔNG QUAN MÔ HÌNH (BUSINESS MODEL CANVAS – ĐÚNG 1 TRANG)
          // ------------------------------------------------------------------
          sectionHeading('I. TỔNG QUAN MÔ HÌNH', { spaceBefore: 0 }),
          p(
            'Để Ban Giám khảo dễ hình dung cách dự án vận hành ngoài đời thực, chúng em tóm gọn toàn bộ mô hình PHY-ENGLISH trong bảng 09 ô Business Model Canvas dưới đây, bám sát sức học và thời gian thật của 05 học sinh THPT (tối đa 40 buổi Zoom mỗi tháng) cùng cam kết sẻ chia với cộng đồng:',
            { spaceAfter: 55 }
          ),
          bmcTable,
          new Paragraph({ children: [new PageBreak()] }),

          // ------------------------------------------------------------------
          // TRANG 4 – TRANG 10: II. MÔ TẢ DỰ ÁN (PHẦN BỊ THIẾU TRONG PDF ĐÃ LẮP LẠI & BÔI ĐỎ)
          // ------------------------------------------------------------------
          p(
            '[PHẦN BỊ THIẾU TRONG FILE THUYET_MINH_.HUE.PDF (TỪ MỤC II ĐẾN HẾT MỤC II.2.a) – ĐÃ LẮP LẠI ĐÚNG VỊ TRÍ & BÔI ĐỎ ĐỂ BẠN RÀ SOÁT; KHI ƯNG Ý NHỚ XÓA DÒNG NÀY VÀ ĐỔI SANG CHỮ MÀU ĐEN TRƯỚC KHI NỘP]',
            { bold: true, italics: true, size: 21, color: RED_HEX, spaceBefore: 0, spaceAfter: 45 }
          ),
          sectionHeading('II. MÔ TẢ DỰ ÁN', { spaceBefore: 10, color: RED_HEX }),

          // II.1 (BÔI ĐỎ – PHẦN BỊ THIẾU)
          subHeading('1. Tính cần thiết và khách hàng/thụ hưởng', { color: RED_HEX }),
          p(
            'Ý tưởng PHY-ENGLISH bắt nguồn từ chính những tiết học Vật lí hằng ngày của 5 đứa chúng em tại Trường THPT Quang Trung – Đống Đa. Khi chủ trương từng bước đưa tiếng Anh trở thành ngôn ngữ thứ hai trong trường học được triển khai (theo Kết luận 91-KL/TW, Quyết định 2371/QĐ-TTg và Công văn 8151/BGDĐT-ĐANN), chúng em thấy thầy cô rất nhiệt tình thử đưa tiếng Anh vào bài giảng, nhưng đằng sau một tiết dạy tưởng chừng nhẹ nhàng lại là rất nhiều vất vả. Trò chuyện và gửi phiếu hỏi tới thầy cô trong tổ bộ môn (chi tiết ở MC-01 · Phụ lục 1), chúng em nhận ra 04 nỗi lo rất thật:',
            { color: RED_HEX }
          ),
          bullet(
            'Soạn một bài song ngữ tốn quá nhiều thời gian: ',
            'Ngoài giờ dạy chính khóa, chấm bài và công tác chủ nhiệm, thầy cô phải tự tra từng từ chuyên ngành Vật lí, chỉnh công thức rồi ghép thành câu giảng tiếng Anh nên rất dễ mệt mỏi.',
            { color: RED_HEX }
          ),
          bullet(
            'Từ ngữ và công thức Vật lí rất dễ đọc sai nghĩa: ',
            'Nhiều thuật ngữ dài và khó nhớ (acceleration, equilibrium, electromagnetic), đi kèm chữ cái Hy Lạp (α, ω, φ, Φ), đơn vị đo SI và những cặp từ dễ nhầm như mass/weight hay speed/velocity.',
            { color: RED_HEX }
          ),
          bullet(
            'Thiếu một chỗ để tập đứng lớp trọn tiết: ',
            'Các ứng dụng có sẵn thường chỉ dịch từng đoạn rời hoặc luyện nói câu giao tiếp đời thường, chưa nối liền từ giáo án thầy cô sắp dạy sang đọc công thức, nhìn đồ thị minh họa rồi tập giảng thành mạch.',
            { color: RED_HEX }
          ),
          bullet(
            'Tâm lí ngại nói trước lớp và chi phí học kèm cao: ',
            'Nhiều thầy cô thật lòng chia sẻ rằng mình hơi ngại nói vấp trước lớp có nhiều học sinh giỏi tiếng Anh; trong khi thuê gia sư tiếng Anh chuyên ngành 1-1 lại khá đắt [bảng so sánh mức giá tham khảo xem MC-05 · Phụ lục 4].',
            { color: RED_HEX }
          ),
          p(
            [
              run('Hình ảnh người dùng luôn ở trong đầu nhóm khi làm web: ', { bold: true, color: RED_HEX }),
              run(
                'Đó là một cô giáo dạy Vật lí khoảng 38 tuổi, đã có 15 năm đứng lớp: cô nắm chắc kiến thức nhưng buổi tối chỉ tranh thủ được 25–30 phút để soạn bài. Cô cần một trang web thật dễ dùng để tải giáo án ngày mai lên thành bảng song ngữ 2 cột, bấm nghe giọng đọc chuẩn từng câu và đơn vị đo, nhìn đồ thị minh họa tự tạo ra đúng theo bài đó để tập diễn giải, rồi cuối tuần có thể mở Zoom 30 phút tập giảng thử cùng học sinh trong không khí nhẹ nhàng, tôn trọng. Từ đây, nhóm hướng tới khách hàng chính là Tổ Vật lí các trường THPT và từng thầy cô cá nhân; còn người hưởng lợi lớn nhất chính là học sinh phổ thông đại trà và 10 thầy cô vùng khó khăn của thành phố.',
                { color: RED_HEX }
              ),
            ]
          ),

          // II.2 (TIÊU ĐỀ & PHẦN a BÔI ĐỎ – PHẦN BỊ THIẾU)
          subHeading('2. Sản phẩm/giải pháp và mức độ hoàn thiện', { color: RED_HEX }),
          p('a) Cách hoạt động của ứng dụng theo đúng 4 bước quen thuộc khi thầy cô chuẩn bị bài:', {
            bold: true,
            color: RED_HEX,
            spaceAfter: 35,
            keepNext: true,
          }),
          productFlowTable,
          p('b) Phần công nghệ nhóm học sinh tự hiểu, tự làm chủ & Kê khai trung thực việc dùng AI:', {
            bold: true,
            spaceBefore: 65,
            spaceAfter: 25,
          }),
          bullet(
            'Phát hiện lỗi đọc công thức Vật lí, viết câu lệnh nhờ AI sửa & bảng tự theo dõi 5 tiêu chí: ',
            'Khi chạy thử những phiên bản đầu tiên, chúng em nhận ra giọng AI hay đọc nhầm kí hiệu phiên âm IPA (/.../) và các đơn vị đo (như m/s², Ω, °C). Cả nhóm đã cùng nhau ghi lại từng lỗi cụ thể, viết câu lệnh mô tả rõ yêu cầu để nhờ AI sửa lỗi làm sạch chữ trước khi phát giọng, lưu tạm âm thanh để bấm nghe chậm hay nghe lại là chạy ngay và tự chuyển sang giọng dự phòng khi mạng ở trường yếu, sau đó trực tiếp kiểm thử lại cho đến khi giọng đọc mượt. Phần luyện nói chấm theo 5 tiêu chí trên thang 100 điểm nội bộ (Phát âm 30 điểm; Trọng âm 20 điểm; Độ rõ 20 điểm; Trôi chảy 15 điểm; Ngữ điệu 15 điểm) để thầy cô tự theo dõi sự tiến bộ của chính mình.'
          ),
          bullet(
            'Kê khai trung thực phần có dùng AI (theo điểm e khoản 2 Mục II Thể lệ – QĐ 3342/QĐ-BGDĐT ngày 16/11/2026): ',
            'Là học sinh THPT, chúng em sử dụng công cụ hỗ trợ lập trình có AI để dựng giao diện web, sửa lỗi theo câu lệnh mô tả của nhóm và kết nối dịch vụ AI cho việc gợi ý chuyển giáo án song ngữ, đọc mẫu và góp ý phát âm. Toàn bộ câu chuyện xuất phát từ lớp học, cách sắp xếp 5 khu luyện nói, quá trình phát hiện lỗi – đặt câu lệnh nhờ AI sửa và trực tiếp kiểm thử, quy trình 5 bạn tự rà lỗi bài mẫu, các buổi mời thầy cô trải nghiệm và bản thuyết minh này đều do 05 thành viên trực tiếp thực hiện dưới sự đồng hành của cô ThS. Nguyễn Thị Huệ.'
          ),
          bullet('Mức độ hoàn thiện và kết quả chạy thử hiện tại: ', [
            run('Trang web thử nghiệm đã mở công khai trên cả máy tính và điện thoại (kèm Mã QR) tại '),
            run('https://phy-english-1.ai.studio', { bold: true, color: PRIMARY_HEX }),
            run('. Khi mời thầy cô tại Trường THPT Quang Trung – Đống Đa trải nghiệm thử: '),
            redRun('[Điền số thầy cô tham gia, thời gian soạn bài đo trước–sau, tốc độ web trên 4G/Wi-Fi & 02 nhận xét thật của thầy cô; xem MC-04, MC-06, MC-12].'),
          ]),

          // II.3
          subHeading('3. Tính mới, sáng tạo và lợi thế khác biệt'),
          p(
            'Trước khi bắt tay làm, chúng em đã thử tìm hiểu nhiều công cụ rất tốt đang có như STEM English & AI-PhysicsBook (VatLi365), ELSA Speak/Schools, ChatGPT Voice hay sách CLIL Oxford. Nhóm không nhận mình phát minh ra công nghệ AI mới, mà chọn cách kết hợp những gì công nghệ làm tốt với chính sức trẻ của học sinh THPT để giải quyết trọn vẹn nỗi vất vả khi đứng lớp Vật lí tại Việt Nam:'
          ),
          comparisonTable,
          p(
            [
              run('Bốn điểm mới do chính 5 học sinh nhóm em nghĩ ra và trực tiếp thiết kế: ', { bold: true }),
              run(
                '(1) Bám sát đặc thù môn Vật lí phổ thông (đọc công thức 2 lớp, chữ cái Hy Lạp, đơn vị đo SI, tự tạo đồ thị minh họa ngay theo bài thầy cô tải lên và 7 bước nói khi làm thí nghiệm); (2) Nối liền cả buổi chuẩn bị bài từ giáo án 2 cột riêng tư đến chế độ “Tôi sắp lên lớp 3–5–10 phút” chỉ ôn đúng 3–5 lỗi hay vấp giờ ra chơi và xuất Phiếu tiến bộ PDF; (3) Mô hình '
              ),
              run('Trợ giảng ngược (Reverse Mentoring)', { bold: true }),
              run(
                ' với ranh giới lễ phép, rõ ràng: học sinh giỏi tiếng Anh đồng hành sửa phát âm và đóng vai học sinh hỏi bài bất ngờ qua Zoom, còn thầy cô luôn làm chủ 100% kiến thức Vật lí; (4) Gắn sẵn chương trình tặng 10 suất Pro miễn phí cho thầy cô vùng khó khăn của thành phố. Nhóm đang chạy thử so sánh thật trên 03 bài lớp 10–11–12 theo 12 đầu việc ở Phụ lục 4.'
              ),
            ],
            { spaceBefore: 50 }
          ),

          // II.4
          subHeading('4. Tính khả thi và rủi ro'),
          p(
            'Để một dự án của học sinh THPT không nằm trên giấy mà chạy thật, an toàn và lâu dài, chúng em giữ 04 nguyên tắc: (1) Web mở ngay trên trình duyệt điện thoại hoặc máy tính, trường không phải mua thêm bất kỳ thiết bị nào; (2) Lưu tạm âm thanh đã đọc để bấm lại không tốn thêm chi phí AI hàng tháng; (3) Giữ trọn quyền riêng tư và bản quyền giáo án của thầy cô (bài tải lên mặc định chỉ mình thầy cô xem; Kho dùng chung hoàn toàn tự nguyện, ghi rõ tên thầy cô và cho gỡ bất cứ lúc nào); (4) An toàn và đúng quy định cho học sinh chưa thành niên: web không tự động lưu giọng nói lên máy chủ, thầy cô tự bật micro và chỉ chia sẻ lỗi khó với trợ giảng khi tự tay bấm nút; cả 05 bạn đều có giấy đồng ý của cha, mẹ hoặc người giám hộ theo đúng Thể lệ (Phụ lục 04) và sinh hoạt dưới sự theo dõi của nhà trường.'
          ),
          riskTable,

          // II.5
          subHeading('5. Thị trường, mô hình kinh doanh và khả năng mở rộng'),
          p(
            [
              run('Nhìn từ nhu cầu thực tế xung quanh mình: ', { bold: true }),
              run('Mỗi trường THPT trên cả nước thường có khoảng 4–6 thầy cô dạy Vật lí '),
              redRun('[ghi thêm nguồn thống kê Bộ GD&ĐT / Sở GD&ĐT Hà Nội]'),
              run(
                '. Là học sinh cấp 3, chúng em không đặt những con số quá xa vời mà chọn mục tiêu vừa sức trong năm đầu tiên (bắt đầu từ cụm trường Đống Đa và các trường lân cận tại Hà Nội): kết nối 15 trường đăng ký gói dùng chung cho Tổ Vật lí (~120–150 thầy cô), 66 thầy cô dùng gói cá nhân (60 PRO và 6 PRO+) và trao tận tay 10 suất Pro miễn phí cho giáo viên vùng khó khăn của thành phố.'
              ),
            ]
          ),
          p(
            'Khi bàn nhau về mức phí, cả nhóm thống nhất phải đủ nhẹ để thầy cô dễ tiếp cận (tiết kiệm 70–80% so với thuê gia sư 1-1), đồng thời có một khoản học bổng xứng đáng cho các bạn học sinh – sinh viên giỏi tiếng Anh (50.000đ cho mỗi buổi Zoom 30 phút ≈ 100.000đ/giờ làm online tại nhà kèm giấy chứng nhận cộng đồng) và trích được quỹ giữ đều 10 suất Pro miễn phí cho vùng khó khăn. Trong suốt thời gian dự thi, web mở hoàn toàn miễn phí và chưa bật thu tiền (bảng tính chi tiết tiền duy trì web và lịch trực 12 tháng xem thêm ở Phụ lục 2 & 3):',
            { spaceAfter: 40 }
          ),
          financeSummaryTable,
          p(
            'Về khả năng tự nuôi web: Với chi phí duy trì khi mở rộng khoảng 2,4 triệu đồng/tháng, chỉ cần có 5 trường cùng 30 thầy cô cá nhân (24 PRO + 6 PRO+) là dự án đủ tự cân đối thu – chi từ Tháng 6. Để việc làm dự án không ảnh hưởng chuyện học ở trường, cả 5 bạn giữ nguyên tắc mỗi người chỉ nhận tối đa 2 buổi Zoom/tuần (tổng 40 buổi/tháng); cuối năm đầu phần có phí mới dùng khoảng 27 buổi/tháng, vẫn còn dư 13 buổi để hỗ trợ thầy cô vùng khó và đổi ca cho nhau lúc vào mùa thi. Phần tiền dư dự kiến cuối năm (~19,8 triệu) sẽ dùng hoàn lại 5 triệu vốn góp ban đầu và mở rộng thêm cho môn Hóa học, Sinh học.',
            { spaceBefore: 45 }
          ),

          // II.6
          subHeading('6. Tác động và phát triển bền vững'),
          bullet(
            'Về mặt xã hội và tình cảm thầy – trò: ',
            'Khi một thầy cô tự tin đứng lớp Vật lí song ngữ, trung bình mỗi năm sẽ có khoảng 120 học sinh (3 lớp × 40 bạn) được tiếp cận khoa học bằng tiếng Anh ngay tại trường công lập mà gia đình không phải đóng thêm tiền học thêm. Riêng 10 suất Pro miễn phí tặng thầy cô vùng khó khăn của thành phố sẽ mở thêm cơ hội cho khoảng 1.200 học sinh, còn thầy và trò thì thêm gần gũi, hiểu nhau hơn sau những buổi tập giảng.'
          ),
          bullet(
            'Về mặt kinh tế và cơ hội rèn luyện cho học sinh, sinh viên: ',
            'Giúp thầy cô giảm 70–80% chi phí học tiếng Anh chuyên ngành; dự án tự đứng vững từ Tháng 6 và mang lại công việc làm thêm tri thức, trong sạch (50.000đ/buổi 30 phút + thưởng rà bài mẫu) cho các bạn học sinh giỏi và anh chị sinh viên.'
          ),
          bullet(
            'Về mặt môi trường (giảm giấy in và khí thải): ',
            'Giáo án song ngữ 2 cột, Kho bài giảng, Sổ tay lỗi sai và Phiếu tiến bộ đều nằm gọn trên web nên thầy cô đỡ phải in, photo nhiều bản nháp; tập giảng trực tuyến qua Zoom cũng giúp thầy cô và học sinh không phải đi lại ra trung tâm, tiết kiệm xăng xe và giảm khí thải CO₂.'
          ),
          bullet('Cách nhóm đo hiệu quả ngay trên ứng dụng: ', [
            run('Đo thời gian soạn một bài trước và sau khi dùng web '),
            redRun('[điền số phút tiết kiệm]'),
            run(
              ', đếm số giáo án và phiếu tiến bộ đã số hóa (ước tính lượng giấy tiết kiệm), số buổi Zoom đã thực hiện, số thầy cô vùng khó khăn nhận suất tài trợ và điểm tự tin đứng lớp thầy cô tự chấm (thang 1–10).'
            ),
          ]),

          // II.7
          subHeading('7. Nguồn lực và kế hoạch triển khai'),
          p(
            'Nhóm em mong PHY-ENGLISH không dừng lại sau cuộc thi mà sẽ lớn dần thành một “Nhóm Trợ giảng trẻ kết hợp Nền tảng AI” hoạt động bền bỉ với hai phần bổ trợ cho nhau: (1) Trang web AI giúp thầy cô soạn bài và tự luyện mỗi ngày, cũng là cách tự nhiên nhất để thầy cô ở trường khác biết đến dự án; (2) Đội ngũ Trợ giảng trẻ gồm học sinh THPT giỏi tiếng Anh – Vật lí và anh chị sinh viên đại học cùng hỗ trợ rà bài mẫu, tập giảng Zoom 1-1 và tổ chức các buổi chia sẻ trải nghiệm cho tổ bộ môn.',
            { spaceAfter: 35 }
          ),
          bullet(
            'Cách mời, hướng dẫn và trả học bổng cho cộng tác viên mới: ',
            'Chúng em dự kiến mời các bạn trong CLB Tiếng Anh, Vật lí ở trường THPT và anh chị sinh viên ĐH Sư phạm, ĐH KHTN, ĐH Bách khoa, ĐH Ngoại ngữ (IELTS từ 7.0 hoặc tương đương) làm một bài kiểm tra ngắn về thuật ngữ Vật lí 10–12; hướng dẫn kỹ cách giao tiếp lễ phép, tôn trọng chuyên môn của thầy cô khi tập giảng; trả học bổng rõ ràng theo từng buổi (50.000đ/buổi 30 phút) và theo bài rà lỗi kèm giấy chứng nhận hoạt động cộng đồng.'
          ),
          bullet(
            'Cách giới thiệu tới các trường THPT trên cả nước: ',
            'Mời thầy cô mở web dùng thử miễn phí và tặng 01 buổi chia sẻ mẫu trực tuyến (45–60 phút) cho Tổ Vật lí của trường để thầy cô trực tiếp trải nghiệm thấy thật sự có ích rồi mới cân nhắc đồng hành lâu dài.'
          ),
          roadmapKpiTable,
          p(
            [
              run('Những hỗ trợ nhóm em rất mong nhận được từ Ban Tổ chức và các thầy cô cố vấn: ', { bold: true }),
              run(
                '(1) Kết nối thêm các thầy cô Vật lí và Tiếng Anh giàu kinh nghiệm để góp ý hoàn thiện tài liệu hướng dẫn trợ giảng; (2) Kết nối các CLB sinh viên ĐH Sư phạm – KHTN – Ngoại ngữ để mở rộng đội ngũ cộng tác viên; (3) Kết nối Sở GD&ĐT và các trường THPT (nhất là các trường ở khu vực còn khó khăn của thành phố) để nhóm sớm trao tận tay 10 suất Pro miễn phí và tổ chức các buổi chia sẻ mẫu.'
              ),
            ],
            { spaceBefore: 45 }
          ),
        ],
      },

      // ======================================================================
      // SECTION 3: TÀI LIỆU MINH CHỨNG & PHỤ LỤC (KHÔNG TÍNH VÀO 10 TRANG)
      // ======================================================================
      {
        properties: {
          type: SectionType.NEXT_PAGE,
          page: {
            size: A4_PAGE_SIZE,
            margin: MAIN_MARGINS,
            pageNumbers: { start: 1 },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  run('PHY-ENGLISH · Tài liệu minh chứng & Phụ lục kèm theo (Không tính vào giới hạn 10 trang)', {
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
                  run('Tài liệu minh chứng & Phụ lục dự án PHY-ENGLISH   |   Phụ lục – Trang ', {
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
          sectionHeading('TÀI LIỆU MINH CHỨNG & PHỤ LỤC KÈM THEO', { spaceBefore: 0 }),
          p(
            '(Phần Tài liệu minh chứng và Phụ lục dưới đây được nhóm em tổng hợp thêm để Ban Giám khảo tiện kiểm tra số liệu khảo sát, bảng tính chi phí, lịch trực trợ giảng và ảnh chụp thực tế của web; theo Thể lệ QĐ 3342/QĐ-BGDĐT, phần này không tính vào giới hạn 10 trang chính của Bản thuyết minh.)',
            { italics: true, size: 22, color: MUTED_HEX, spaceAfter: 65 }
          ),

          calloutBox(
            'NHẮC NHÓM KIỂM TRA LẠI TRƯỚC KHI NỘP TRÊN HTTP://DEAN1665.VN (NHỚ XÓA KHUNG NÀY TRƯỚC KHI NỘP)',
            [
              p(
                [
                  run('1) Số trang & phông chữ: ', { bold: true, size: 21 }),
                  run('Phần chính (Trang 1 – Trang 10) đã căn chuẩn Times New Roman cỡ chữ 14pt, gọn trong ≤ 10 trang. ', { size: 21 }),
                  run('2) Điền số liệu thật: ', { bold: true, size: 21 }),
                  redRun(
                    'Nhớ điền đủ tất cả chỗ CHỮ MÀU ĐỎ (lớp học của 5 bạn, số liệu khảo sát/dùng thử thật, nguồn trích dẫn) rồi đổi hết sang chữ màu đen (đường link web công khai https://phy-english-1.ai.studio đã được điền sẵn).',
                    { size: 21 }
                  ),
                  run(' 3) Chữ ký & hạn nộp: ', { bold: true, size: 21 }),
                  run('Ký đủ 06 chữ ký ở Trang 1, kẹp đủ 05 giấy đồng ý của bố/mẹ/người giám hộ (khoản 1 Mục VI Thể lệ – Phụ lục 04) và nộp Vòng Cơ sở trước 17h00 ngày 20/02/2027 (Phụ lục 05).', {
                    size: 21,
                  }),
                ],
                { spaceBefore: 15, spaceAfter: 15, line: 235 }
              ),
            ],
            { variant: 'warn' }
          ),

          subHeading('Phụ lục 1. Bảng tổng hợp kết quả khảo sát thực tế'),
          surveyTable,

          subHeading('Phụ lục 2. Chi tiết tiền duy trì hàng tháng & Kiểm tra số buổi trực của 05 học sinh'),
          p('a) Bảng dự tính tiền duy trì web và hoạt động hàng tháng khi mở rộng (2.400.000đ/tháng):', {
            bold: true,
            size: 24,
            spaceAfter: 35,
          }),
          fixedCostTable,
          p('b) Bảng tính số buổi Zoom của 05 bạn trợ giảng (giữ nguyên tắc tối đa 02 buổi/tuần/bạn):', {
            bold: true,
            size: 24,
            spaceBefore: 70,
            spaceAfter: 35,
          }),
          mentorCapacityTable,

          subHeading('Phụ lục 3. Bảng dự tính Thu – Chi – Tiền dư trong 12 tháng đầu'),
          p(
            'Số vốn 5.000.000đ ban đầu (không vay mượn) đủ để bù phần chi nhiều hơn thu trong 6 tháng đầu (4.185.000đ) và vẫn còn dự phòng 815.000đ. Từ Tháng 6 dự án bắt đầu hòa vốn và cuối Năm 1 dự kiến dư ròng +19.845.000đ để hoàn vốn và tiếp tục nâng cấp:',
            { size: 24, spaceAfter: 40 }
          ),
          cashflow12mTable,

          new Paragraph({ children: [new PageBreak()] }),

          subHeading('Phụ lục 4. Kế hoạch chạy thử so sánh 03 bài học & 12 đầu việc kiểm tra'),
          p('a) 03 bài học đại diện lớp 10–11–12 nhóm em chọn để so sánh với STEM English, AI-PhysicsBook, ELSA & ChatGPT Voice:', {
            bold: true,
            size: 24,
            spaceAfter: 35,
          }),
          benchmarkLessonsTable,
          p('b) Danh sách 12 đầu việc kiểm tra thực tế trước vòng Quốc gia:', {
            bold: true,
            size: 24,
            spaceBefore: 70,
            spaceAfter: 35,
          }),
          benchmarkChecklistTable,

          subHeading('Phụ lục 5. Danh mục 05 bộ minh chứng & Khung dán ảnh chụp thực tế'),
          bullet(
            'Minh chứng 1 (Trang web đang chạy thật): ',
            'Đường link công khai https://phy-english-1.ai.studio, Mã QR đã quét thử bằng 4G và ảnh chụp Xưởng giáo án song ngữ (Kho 3 lớp), Phòng luyện nói 5 khu vực và đồ thị mô phỏng Vật lí tự tạo theo bài (ví dụ bài Sự rơi tự do v–t/s–t).',
            { size: 24 }
          ),
          bullet(
            'Minh chứng 2 (Các buổi tập giảng Zoom 1-1): ',
            'Ảnh chụp Góc Trợ giảng, ảnh và biên bản buổi tập giảng Zoom thật giữa thầy cô Vật lí với các bạn trong nhóm kèm phiếu nhận xét cụ thể.',
            { size: 24 }
          ),
          bullet(
            'Minh chứng 3 (Thầy cô nhận xét & kết quả trước–sau): ',
            'Bảng bấm giờ thời gian soạn bài trước và sau khi dùng web, phiếu nhận xét của giáo viên Vật lí và giáo viên Tiếng Anh, cùng Phiếu tiến bộ PDF xuất từ ứng dụng.',
            { size: 24 }
          ),
          bullet(
            'Minh chứng 4 (So sánh công cụ khác & Phiếu khảo sát): ',
            'Ảnh chụp thử cùng 01 bài học trên STEM English, AI-PhysicsBook, ELSA; bảng tổng hợp phiếu khảo sát thầy cô/học sinh và bảng giá thị trường có nguồn.',
            { size: 24 }
          ),
          bullet(
            'Minh chứng 5 (Giấy tờ pháp lí, Xác nhận của nhà trường & Thư mục minh chứng từng thành viên): ',
            [
              run(
                'Nguồn trích dẫn QĐ 2371/QĐ-TTg, CV 8151/BGDĐT-ĐANN, thống kê số trường THPT, giấy xác nhận cho dùng thử của Ban Giám hiệu/Tổ Vật lí, đủ 05 giấy đồng ý của cha, mẹ hoặc người giám hộ theo khoản 1 Mục VI Thể lệ (Phụ lục 04 – QĐ 3342/QĐ-BGDĐT) và thư mục Drive chia sẵn 05 ngăn lưu bản nháp, phiếu rà lỗi, biên bản Zoom của từng bạn: ',
                { size: 24 }
              ),
              redRun('[Điền link thư mục Google Drive Minh_Chung_PHY_ENGLISH]', { size: 24 }),
              run('.', { size: 24 }),
            ],
            { size: 24 }
          ),
          p('', { spaceBefore: 30, spaceAfter: 20 }),
          imagePlaceholderBox(
            '[DÁN ẢNH CHỤP MÀN HÌNH TRANG WEB THẬT 1 & 2 TẠI ĐÂY TRƯỚC KHI NỘP]',
            'Gợi ý dán 2 ảnh cạnh nhau: (Bên trái) Xưởng giáo án song ngữ 2 cột & Kho 3 lớp; (Bên phải) Mô phỏng Vật lí tự tạo theo bài kèm giọng đọc mẫu AI và màn hình chấm phát âm.'
          ),
          p('', { spaceBefore: 30, spaceAfter: 20 }),
          imagePlaceholderBox(
            '[DÁN MÃ QR CÔNG KHAI (ĐÃ QUÉT THỬ 4G) & ẢNH BUỔI TẬP GIẢNG ZOOM THẬT TẠI ĐÂY]',
            'Nhớ tạo Mã QR từ đúng đường link công khai https://phy-english-1.ai.studio và quét thử trên cả iPhone lẫn Android trước khi in đóng quyển.'
          ),
        ],
      },
    ],
  });
}

export async function downloadSVStartupProposalDocx(): Promise<void> {
  const doc = buildSVStartupProposalDocument();
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'Thuyet_Minh_Du_An_PHY_ENGLISH_SV_STARTUP_IX.docx';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
