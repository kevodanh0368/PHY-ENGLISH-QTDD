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
const ACCENT_HEX = '0F766E';
const AMBER_HEX = '92400E';
const TEXT_HEX = '111827';
const MUTED_HEX = '475569';
const BORDER_HEX = 'CBD5E1';
const LIGHT_SHADE = 'F1F5F9';
const CALLOUT_SHADE = 'EFF6FF';
const EMERALD_SHADE = 'ECFDF5';
const AMBER_SHADE = 'FFFBEB';

const BODY_SIZE = 25; // 12.5pt (rõ nét, dễ cầm đọc khi quay)
const TABLE_SIZE = 22; // 11pt (vừa đủ không gian cho bảng phân cảnh 5 cột)

const TABLE_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
  bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
  left: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
  right: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
};

function run(
  text: string,
  opts?: { bold?: boolean; italics?: boolean; size?: number; color?: string }
): TextRun {
  return new TextRun({
    text,
    font: FONT,
    size: opts?.size ?? BODY_SIZE,
    bold: opts?.bold ?? false,
    italics: opts?.italics ?? false,
    color: opts?.color ?? TEXT_HEX,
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
  }
): Paragraph {
  return new Paragraph({
    alignment: opts?.align ?? AlignmentType.JUSTIFIED,
    spacing: {
      before: opts?.spaceBefore ?? 0,
      after: opts?.spaceAfter ?? 85,
      line: 276,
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
    indentLeft?: number;
  }
): Paragraph {
  return new Paragraph({
    alignment: opts?.align ?? AlignmentType.JUSTIFIED,
    indent: opts?.indentLeft ? { left: opts.indentLeft } : undefined,
    spacing: {
      before: opts?.spaceBefore ?? 0,
      after: opts?.spaceAfter ?? 85,
      line: 276,
    },
    children: runs,
  });
}

function bullet(leadBold: string, rest: string): Paragraph {
  return richP(
    [
      run('• ', { bold: true, color: PRIMARY_HEX }),
      ...(leadBold ? [run(leadBold, { bold: true })] : []),
      run(rest),
    ],
    { indentLeft: 260, spaceAfter: 65 }
  );
}

function sectionTitle(text: string): Paragraph {
  return new Paragraph({
    spacing: { before: 200, after: 100, line: 276 },
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 8, color: PRIMARY_HEX },
    },
    children: [run(text, { bold: true, size: 28, color: PRIMARY_HEX })],
  });
}

function subHeading(text: string, color = PRIMARY_HEX): Paragraph {
  return new Paragraph({
    spacing: { before: 150, after: 65, line: 276 },
    children: [run(text, { bold: true, size: 26, color })],
  });
}

function calloutBox(
  title: string,
  lines: string[],
  shade = CALLOUT_SHADE,
  accent = PRIMARY_HEX
): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: accent },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: accent },
      left: { style: BorderStyle.SINGLE, size: 18, color: accent },
      right: { style: BorderStyle.SINGLE, size: 4, color: accent },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: shade },
            margins: { top: 100, bottom: 100, left: 160, right: 140 },
            children: [
              new Paragraph({
                spacing: { after: 55, line: 260 },
                children: [run(title, { bold: true, size: 24, color: accent })],
              }),
              ...lines.map(
                (line) =>
                  new Paragraph({
                    spacing: { after: 45, line: 260 },
                    children: [run(line, { size: 23, color: TEXT_HEX })],
                  })
              ),
            ],
          }),
        ],
      }),
    ],
  });
}

function headerCell(text: string, widthPct: number): TableCell {
  return new TableCell({
    width: { size: widthPct, type: WidthType.PERCENTAGE },
    shading: { type: ShadingType.CLEAR, color: 'auto', fill: PRIMARY_HEX },
    margins: { top: 90, bottom: 90, left: 100, right: 100 },
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 0, line: 240 },
        children: [run(text, { bold: true, size: TABLE_SIZE, color: 'FFFFFF' })],
      }),
    ],
  });
}

function bodyCell(
  lines: string[],
  opts?: {
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    bold?: boolean;
    italics?: boolean;
    color?: string;
    shadeFill?: string;
    size?: number;
  }
): TableCell {
  return new TableCell({
    shading: opts?.shadeFill
      ? { type: ShadingType.CLEAR, color: 'auto', fill: opts.shadeFill }
      : undefined,
    margins: { top: 80, bottom: 80, left: 95, right: 95 },
    children: lines.map(
      (line, idx) =>
        new Paragraph({
          alignment: opts?.align ?? AlignmentType.LEFT,
          spacing: { after: idx === lines.length - 1 ? 0 : 40, line: 248 },
          children: [
            run(line, {
              bold: opts?.bold,
              italics: opts?.italics,
              color: opts?.color,
              size: opts?.size ?? TABLE_SIZE,
            }),
          ],
        })
    ),
  });
}

function buildHeaderFooter(leftText: string) {
  return {
    headers: {
      default: new Header({
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            border: {
              bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
            },
            spacing: { after: 60 },
            children: [run(leftText, { italics: true, size: 19, color: MUTED_HEX })],
          }),
        ],
      }),
    },
    footers: {
      default: new Footer({
        children: [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            border: {
              top: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
            },
            spacing: { before: 60 },
            children: [
              run('PHY-ENGLISH · Trường THPT Quang Trung – Đống Đa · Trang ', {
                size: 19,
                color: MUTED_HEX,
              }),
              new TextRun({
                children: [PageNumber.CURRENT],
                font: FONT,
                size: 19,
                color: MUTED_HEX,
              }),
            ],
          }),
        ],
      }),
    },
  };
}

function dialogueBlock(
  sceneLabel: string,
  speaker: string,
  duration: string,
  visualCue: string,
  paragraphs: string[]
): Paragraph[] {
  return [
    new Paragraph({
      spacing: { before: 150, after: 45, line: 270 },
      shading: { type: ShadingType.CLEAR, color: 'auto', fill: LIGHT_SHADE },
      border: {
        left: { style: BorderStyle.SINGLE, size: 14, color: PRIMARY_HEX },
      },
      indent: { left: 100 },
      children: [
        run(`${sceneLabel} (${duration}) `, { bold: true, size: 25, color: PRIMARY_HEX }),
        run(`— ${speaker}`, { bold: true, size: 24, color: ACCENT_HEX }),
      ],
    }),
    richP(
      [
        run('Chỉ dẫn hình ảnh & thao tác: ', { bold: true, italics: true, size: 23, color: MUTED_HEX }),
        run(visualCue, { italics: true, size: 23, color: MUTED_HEX }),
      ],
      { spaceAfter: 55 }
    ),
    ...paragraphs.map((text) => p(text, { spaceAfter: 75 })),
  ];
}

/**
 * KỊCH BẢN QUAY & DỰNG VIDEO THUYẾT TRÌNH 10 PHÚT (ĐẦY ĐỦ LỜI THOẠI + STORYBOARD CHI TIẾT)
 * Tham khảo phong cách Quán quân Vietnam Youth Startup – Startup Wheel 2025 (Ecombox)
 */
export function buildVideoPitch10MinStoryboardDocument(): Document {
  const teamTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: TABLE_BORDERS,
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Thành viên', 23),
          headerCell('Phân đoạn thuyết trình', 25),
          headerCell('Nhiệm vụ quay & hậu kỳ', 34),
          headerCell('Tổng thời lượng nói', 18),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Phạm Nam Khánh', '(Trưởng nhóm · IELTS 7.0 · HSG Lí)'], { bold: true }),
          bodyCell(['Cảnh 1–2 (Mở đầu & Nỗi đau)', 'Cảnh 11 (Đội ngũ & Lời kết)']),
          bodyCell(['Thao tác máy tính & quay màn hình Demo (OBS 1080p) phối hợp Minh Anh; kiểm duyệt độ chính xác Vật lí.']),
          bodyCell(['~2 phút 15 giây'], { align: AlignmentType.CENTER, bold: true }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Nguyễn Nhã Thái An', '(Ngữ liệu · IELTS 8.0)'], { bold: true, shadeFill: LIGHT_SHADE }),
          bodyCell(['Cảnh 3–4 (Giải pháp kép & 5 lớp kiểm duyệt)'], { shadeFill: LIGHT_SHADE }),
          bodyCell(['Thiết kế 9 Slide Full HD sắc nét (ít chữ, cỡ chữ ≥ 24pt); kiểm tra phát âm tiếng Anh & phụ đề video.'], { shadeFill: LIGHT_SHADE }),
          bodyCell(['~1 phút 30 giây'], { align: AlignmentType.CENTER, bold: true, shadeFill: LIGHT_SHADE }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Lê Minh Anh', '(Lớp 3 · IELTS 7.5)'], { bold: true }),
          bodyCell(['Cảnh 5–7 (Demo trực tiếp sản phẩm: Lộ trình 5 khu khép kín, AI ~1s, Gửi ghi âm Trợ giảng)']),
          bodyCell(['Dẫn demo, đọc trực tiếp vào micro để AI chấm & mở Cổng Trợ giảng nghe sửa lỗi phát âm thật.']),
          bodyCell(['~2 phút 30 giây'], { align: AlignmentType.CENTER, bold: true }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Trần Hà Quang Minh', '(Phản xạ · IELTS 7.5)'], { bold: true, shadeFill: LIGHT_SHADE }),
          bodyCell(['Cảnh 8–9 (HS Trợ giảng, Thí điểm & Minh bạch AI)'], { shadeFill: LIGHT_SHADE }),
          bodyCell(['Quay clip B-roll buổi tập giảng Zoom 1-1 thật & cảnh lớp học cùng GV Vật lí; cầm máy quay hỗ trợ góc A-roll.'], { shadeFill: LIGHT_SHADE }),
          bodyCell(['~1 phút 30 giây'], { align: AlignmentType.CENTER, bold: true, shadeFill: LIGHT_SHADE }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Lê Huy Phong', '(Điều phối · IELTS 7.0 · SAT 1510)'], { bold: true }),
          bodyCell(['Cảnh 10 (Mô hình kinh doanh, Tài chính & Tác động)']),
          bodyCell(['Phụ trách dựng phim chính (CapCut PC), ghép Slide PNG 70/30, thanh tiến trình 5 chặng, cân âm thanh & xuất MP4.']),
          bodyCell(['~1 phút 45 giây'], { align: AlignmentType.CENTER, bold: true }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['ThS. Nguyễn Thị Huệ', '(GV hướng dẫn)'], { bold: true, shadeFill: EMERALD_SHADE, color: ACCENT_HEX }),
          bodyCell(['Cố vấn chuyên môn & duyệt bản dựng cuối'], { shadeFill: EMERALD_SHADE }),
          bodyCell(['Duyệt nội dung Vật lí, thẩm định thông điệp sư phạm và hỗ trợ kết nối quay B-roll tại Tổ Vật lí nhà trường.'], { shadeFill: EMERALD_SHADE }),
          bodyCell(['Duyệt tổng thể'], { align: AlignmentType.CENTER, bold: true, shadeFill: EMERALD_SHADE }),
        ],
      }),
    ],
  });

  const storyboardRows: Array<{
    scene: string[];
    who: string[];
    visual: string[];
    overlay: string[];
    audio: string[];
  }> = [
    {
      scene: ['Cảnh 1', '00:00 – 00:25', '(25 giây)'],
      who: ['GV Vật lí (B-roll)', '+ Phạm Nam Khánh', '+ Cả 5 bạn'],
      visual: [
        '• 00:00–00:12: Quay cận bàn làm việc/lớp học, cô giáo Vật lí mở giáo án tiếng Việt, gạch chân thuật ngữ dài (acceleration, inversely proportional), hơi ngập ngừng.',
        '• 00:12–00:25: Cắt nhanh sang 5 bạn mặc đồng phục chỉnh tề đứng đội hình chữ V sáng rõ; Khánh bước nhẹ lên nửa bước nhìn thẳng ống kính.',
      ],
      overlay: [
        '• Hiện logo PHY-ENGLISH rõ nét.',
        '• Dòng phụ đề lớn: “AI chuyên sâu Vật lí + Học sinh trợ giảng”.',
        '• Bắt đầu thanh mục lục trên cùng: [1. Vấn đề].',
      ],
      audio: [
        '• Nhạc nền nhịp cảm hứng nhẹ (-24 dB).',
        '• Khánh nói chậm, dứt khoát câu hỏi mở đầu, mỉm cười tự tin.',
      ],
    },
    {
      scene: ['Cảnh 2', '00:25 – 01:30', '(1 phút 05s)'],
      who: ['Phạm Nam Khánh', '(Slide 1 – 2)'],
      visual: [
        '• Bố cục 70/30: 70% bên trái chiếu ảnh PNG Slide 2 sắc nét; 30% bên phải khung Khánh từ ngực trở lên (quay ngang 16:9, mắt ngang tầm máy).',
        '• Cứ 15 giây cắt về khung toàn màn hình Khánh 3 giây để tạo nhịp tự nhiên.',
      ],
      overlay: [
        '• Slide 2: 3 biểu tượng lớn (Soạn song ngữ · Phát âm thuật ngữ · Thiếu người tập giảng) + biểu đồ khảo sát thực tế.',
        '• Góc trên trái: nhắc gọn “Kết luận 91-KL/TW”.',
      ],
      audio: [
        '• Nhạc nền -26 dB.',
        '• Khánh nhấn rõ 3 con số/nút thắt, tay mở hướng về phía Slide khi chỉ ý.',
      ],
    },
    {
      scene: ['Cảnh 3', '01:30 – 02:20', '(50 giây)'],
      who: ['Nguyễn Nhã Thái An', '(Slide 3)'],
      visual: [
        '• Chuyển cảnh mượt (Slide Wipe) sang Thái An đứng nói (bố cục 70/30 với Slide 3).',
        '• Chèn 6 giây cảnh quay thực tế một thầy/cô mở web PHY-ENGLISH ngay trên laptop và điện thoại qua mã QR.',
      ],
      overlay: [
        '• Thanh mục lục chuyển sang [2. Giải pháp].',
        '• Slide 3: Sơ đồ mô hình kép “70% AI tự luyện + 30% Học sinh trợ giảng”.',
        '• Nhãn nổi bật: “Chạy ngay trên trình duyệt · 0 đồng mua phần cứng”.',
      ],
      audio: [
        '• Nhạc nền -26 dB.',
        '• Giọng Thái An ấm, tốc độ ~140 từ/phút, nhấn mạnh sự khác biệt với app tiếng Anh phổ thông.',
      ],
    },
    {
      scene: ['Cảnh 4', '02:20 – 03:00', '(40 giây)'],
      who: ['Nguyễn Nhã Thái An', '+ B-roll 5 HS', '(Slide 4)'],
      visual: [
        '• 25s bố cục 70/30 với Slide 4 (sơ đồ 5 lớp kiểm duyệt).',
        '• 15s chèn cảnh B-roll 5 học sinh ngồi quanh laptop & phiếu giấy, chỉ tay đối chiếu công thức, đơn vị SI và phiên âm IPA.',
      ],
      overlay: [
        '• Slide 4 hiện lần lượt 5 hộp màu kèm chứng chỉ năng lực: Lớp 1 (Khánh – HSG Lí, IELTS 7.0) → Lớp 2 (Thái An – IELTS 8.0) → Lớp 3 (Minh Anh – IELTS 7.5) → Lớp 4 (Quang Minh – IELTS 7.5) → Lớp 5 (Huy Phong – IELTS 7.0, SAT 1510).',
      ],
      audio: [
        '• Nhạc nền -26 dB.',
        '• Câu cuối chuyển tiếp sang Minh Anh: “Mời Ban Giám khảo xem sản phẩm đang chạy thật.”',
      ],
    },
    {
      scene: ['Cảnh 5', '03:00 – 03:40', '(40 giây)', 'DEMO BƯỚC 1'],
      who: ['Lê Minh Anh (dẫn)', '+ Phạm Nam Khánh (thao tác web)'],
      visual: [
        '• Quay màn hình OBS 1920×1080 (85% khung hình) + khung PiP quay mặt Minh Anh ở góc dưới bên phải (15%).',
        '• Mở bài “Sự rơi tự do – Vật lí 10”: cuộn bảng song ngữ 2 cột → mở mô phỏng đồ thị rơi tự do → kéo thanh trượt độ cao/gia tốc g trực tiếp.',
      ],
      overlay: [
        '• Thanh mục lục chuyển sang [3. Demo thật].',
        '• Khi kéo thanh đồ thị, phóng to nhẹ (zoom 110%) khu vực đồ thị để BGK thấy số liệu chạy tức thì.',
      ],
      audio: [
        '• Hạ nhạc nền xuống -30 dB.',
        '• Minh Anh dẫn ngắn gọn, khớp từng thao tác chuột của Khánh.',
      ],
    },
    {
      scene: ['Cảnh 6', '03:40 – 04:45', '(1 phút 05s)', 'DEMO BƯỚC 2'],
      who: ['Lê Minh Anh (nói micro thật)', '+ Phạm Nam Khánh (thao tác)'],
      visual: [
        '• Mở “Phòng luyện phản xạ – Lộ trình 5 khu vực khép kín”. Khánh bấm/lia chuột rõ qua đủ 5 bước (từ Khu 1 đến Khu 5) để BGK thấy cấu trúc gọn gàng, không chồng chéo và các thẻ con linh hoạt bên trong.',
        '• Chọn tốc độ 0,85× → bấm Đọc mẫu câu “Work in groups of four.” (Khu 2 – Điều hành lớp) → bấm Bấm nói → Minh Anh đọc trực tiếp vào micro (cố tình bỏ nhẹ âm /s/ hoặc /t/ cuối) → dừng đọc → ~1 giây hiện điểm 5 tiêu chí/100 & tô màu từng từ.',
      ],
      overlay: [
        '• Chữ chạy nhỏ liệt kê lộ trình 5 khu vực khép kín (~25–30p/bài): 1. Từ khóa & Công thức · 2. Điều hành lớp học · 3. Diễn giải kiến thức Vật lí (Định luật, Đồ thị, Thí nghiệm) · 4. Phản xạ Hỏi – Đáp · 5. Tổng duyệt đứng lớp (Lời giảng, Nói đuổi & Tập giảng AI).',
        '• Khi hiện kết quả chấm: khoanh sáng nhẹ “~1 giây · Thang 100 điểm · Không nâng điểm ảo”.',
      ],
      audio: [
        '• TẮT HẲN NHẠC NỀN toàn bộ Cảnh 6 để nghe rõ tiếng đọc mẫu AI và giọng thật Minh Anh đọc vào micro!',
        '• Ghi âm trực tiếp âm thanh hệ thống + micro rõ nét.',
      ],
    },
    {
      scene: ['Cảnh 7', '04:45 – 05:30', '(45 giây)', 'DEMO BƯỚC 3'],
      who: ['Lê Minh Anh', '+ Phạm Nam Khánh'],
      visual: [
        '• Ngay dưới bảng kết quả AI, Khánh bấm nút “Gửi kèm đoạn ghi âm cho Trợ giảng” → hiện thông báo xác nhận.',
        '• Chuyển sang tab “Cổng Trợ giảng” → mở mục Lỗi giáo viên chia sẻ → bấm nút Play trên thanh âm thanh nghe lại giọng đọc thật → gõ ngắn 1 dòng mẹo sửa khẩu hình & bấm Lưu → mở Sổ tay GV thấy phản hồi hiện ra → bấm xuất file Word.',
      ],
      overlay: [
        '• Nhãn bảo mật nổi bật góc trên: “Mặc định KHÔNG tự lưu giọng nói · Chỉ gửi khi GV bấm · Gỡ được bất cứ lúc nào”.',
        '• Zoom nhẹ nút Play âm thanh và ô phản hồi của Trợ giảng.',
      ],
      audio: [
        '• Tắt nhạc nền lúc bấm Play nghe lại 3–4 giây giọng đọc trong Cổng Trợ giảng; sau đó bật lại nhạc nền nhẹ (-28 dB).',
      ],
    },
    {
      scene: ['Cảnh 8', '05:30 – 06:25', '(55 giây)'],
      who: ['Trần Hà Quang Minh', '+ Clip Zoom thật', '(Slide 5)'],
      visual: [
        '• 30s Quang Minh đứng thuyết trình (bố cục 70/30 với Slide 5).',
        '• 25s chèn clip ghi màn hình buổi tập giảng Zoom 1-1 thật giữa Quang Minh/Minh Anh và cô giáo Vật lí (cô cười tự tin, trao đổi câu hỏi tiếng Anh).',
      ],
      overlay: [
        '• Thanh mục lục chuyển sang [4. Thí điểm].',
        '• Chữ nổi: “Đội ngũ 5 HS sáng lập đạt IELTS 7.0–8.0 · SAT 1510 · HSG Vật lí · Tập giảng 15–20p bình đẳng, không áp lực”.',
      ],
      audio: [
        '• Nhạc nền -26 dB.',
        '• Giảm tiếng gốc clip Zoom xuống -30 dB để giọng thuyết minh của Quang Minh rõ nhất.',
      ],
    },
    {
      scene: ['Cảnh 9', '06:25 – 07:00', '(35 giây)'],
      who: ['Trần Hà Quang Minh', '(Slide 6)'],
      visual: [
        '• Bố cục 70/30 với Slide 6: hiển thị minh chứng thí điểm tại Tổ Vật lí THPT Quang Trung – Đống Đa (03 bài lớp 10–12, ảnh chụp phiếu 5 lớp & điểm cải thiện trước/sau) + hộp “Kê khai minh bạch AI”.',
      ],
      overlay: [
        '• Tách rõ 2 cột: “AI hỗ trợ (lập trình UI, API giọng đọc/chấm nói)” vs “5 HS trực tiếp làm chủ (sư phạm, lộ trình 5 khu khép kín, 5 lớp kiểm duyệt, nghe sửa phát âm & tập giảng Zoom cùng GV)”.',
      ],
      audio: [
        '• Nhạc nền -26 dB.',
        '• Quang Minh nói rõ ràng, chân thành, thể hiện sự trung thực học thuật đúng Thể lệ SV_STARTUP IX.',
      ],
    },
    {
      scene: ['Cảnh 10', '07:00 – 08:45', '(1 phút 45s)'],
      who: ['Lê Huy Phong', '(Slide 7 – 8)'],
      visual: [
        '• 60s bố cục 70/30 với Slide 7: bảng gọn 4 gói (FREE · PRO · PRO+ · B2B Trường) + biểu đồ hòa vốn Tháng 6.',
        '• 45s chuyển sang Slide 8: Infographic 3 trụ cột tác động (Xã hội – Kinh tế – Môi trường) & lộ trình 12 tháng nhân rộng STEM.',
      ],
      overlay: [
        '• Thanh mục lục chuyển sang [5. Tài chính & Tác động].',
        '• Nhấn nổi bật các con số vàng: “Vốn 5 triệu · Định phí 2,4 triệu/tháng · Trần 40 buổi Zoom/tháng · Hòa vốn Tháng 6 · Tài trợ 10 suất Pro vùng khó khăn của thành phố”.',
      ],
      audio: [
        '• Nhạc nền -25 dB, nhịp sáng và quyết đoán.',
        '• Huy Phong trình bày mạch lạc, tự tin như một CFO trẻ; giải thích ngắn gọn 4 khoản định phí 2,4 triệu và cam kết 2 buổi cuối tuần/bạn.',
      ],
    },
    {
      scene: ['Cảnh 11', '08:45 – 09:35', '(50 giây)'],
      who: ['Phạm Nam Khánh', '+ Cả 5 bạn', '(Slide 9)'],
      visual: [
        '• 30s Slide 9: ảnh chân dung 5 học sinh kèm rõ chứng chỉ (Khánh: IELTS 7.0 · HSG Lí | Thái An: IELTS 8.0 | Minh Anh: IELTS 7.5 | Quang Minh: IELTS 7.5 | Huy Phong: IELTS 7.0 · SAT 1510) + Cố vấn ThS. Nguyễn Thị Huệ + Mã QR lớn.',
        '• 20s chuyển toàn màn hình cảnh cả 5 bạn đứng hàng ngang tươi cười, đồng thanh hô khẩu hiệu và cúi chào trân trọng → giữ màn hình kết với Mã QR 5 giây cuối.',
      ],
      overlay: [
        '• Hiện rõ đường link/Mã QR lớn (tối thiểu 35% chiều cao màn hình) + dòng chữ “Mời Ban Giám khảo quét mã trải nghiệm trực tiếp”.',
      ],
      audio: [
        '• Nhạc nền tăng nhẹ lên -18 dB trong 5 giây kết.',
        '• Cả 5 bạn đồng thanh rõ ràng, đều nhịp: “PHY-ENGLISH – Luyện trước khi dạy, Tự tin khi đứng lớp!”',
      ],
    },
  ];

  const storyboardTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: TABLE_BORDERS,
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Cảnh & Mốc giờ', 13),
          headerCell('Nhân vật / Slide', 15),
          headerCell('Khung hình & Góc quay (A-roll / B-roll / App)', 28),
          headerCell('Chữ nổi, Slide & Hiệu ứng dựng', 24),
          headerCell('Âm thanh & Lưu ý diễn xuất', 20),
        ],
      }),
      ...storyboardRows.map(
        (r, idx) =>
          new TableRow({
            children: [
              bodyCell(r.scene, {
                align: AlignmentType.CENTER,
                bold: true,
                color: idx >= 4 && idx <= 6 ? ACCENT_HEX : PRIMARY_HEX,
                shadeFill: idx % 2 === 1 ? LIGHT_SHADE : undefined,
              }),
              bodyCell(r.who, {
                bold: true,
                shadeFill: idx % 2 === 1 ? LIGHT_SHADE : undefined,
              }),
              bodyCell(r.visual, {
                shadeFill: idx % 2 === 1 ? LIGHT_SHADE : undefined,
              }),
              bodyCell(r.overlay, {
                shadeFill: idx % 2 === 1 ? LIGHT_SHADE : undefined,
              }),
              bodyCell(r.audio, {
                shadeFill: idx % 2 === 1 ? LIGHT_SHADE : undefined,
              }),
            ],
          })
      ),
    ],
  });

  const checklistItems = [
    'Tổng thời lượng video sau khi xuất nằm trong khoảng 09:25 – 09:50 (tuyệt đối không vượt quá 10:00).',
    'Độ phân giải chuẩn MP4 Full HD 1920 × 1080 (30fps hoặc 60fps), không bị dải đen hai bên.',
    'Tất cả 9 Slide ghép trực tiếp từ ảnh PNG sắc nét (không quay mờ qua màn chiếu), cỡ chữ đọc rõ trên điện thoại.',
    'Đoạn Demo Lộ trình 5 khu vực khép kín (Cảnh 6) đã lia chuột rõ đủ 5 bước (cùng các thẻ con) và TẮT HẲN nhạc nền khi nghe mẫu AI + Minh Anh đọc micro.',
    'Đoạn Demo Gửi ghi âm (Cảnh 7) quay rõ nút “Gửi kèm đoạn ghi âm cho Trợ giảng”, thanh nghe lại trong Cổng Trợ giảng và ô nhập hướng dẫn sửa.',
    'Giọng nói 5 thành viên cân bằng âm lượng đều nhau (khoảng -6 dB đến -3 dB), nhạc nền nhỏ dịu (-24 dB đến -28 dB).',
    'Không còn thông báo Zalo/Facebook/thanh dấu trang lộn xộn xuất hiện trong cảnh quay màn hình máy tính.',
    'Đã chèn thanh tiến trình 5 chặng xuyên suốt video (1. Vấn đề → 2. Giải pháp → 3. Demo thật → 4. Thí điểm → 5. Tài chính & Tác động).',
    'Mọi số liệu nói trong video khớp 100% với Bản thuyết minh Word (vốn 5 triệu, định phí 2,4 triệu/tháng, 40 buổi Zoom/tháng, hòa vốn Tháng 6, tài trợ 10 suất Pro cho GV vùng khó khăn của thành phố).',
    'Mã QR ở Cảnh 11 đã dùng điện thoại thật quét thử mở thẳng vào đúng trang web PHY-ENGLISH.',
    'Kiểm tra chính tả toàn bộ chữ chạy (Text Overlay), tên 5 thành viên, GVHD ThS. Nguyễn Thị Huệ và tên Trường THPT Quang Trung – Đống Đa.',
    'Đã xem duyệt lại trọn vẹn từ 00:00 đến cuối cùng trên cả loa laptop và điện thoại trước khi nộp.',
  ];

  const checklistTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: TABLE_BORDERS,
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('STT', 8),
          headerCell('Hạng mục kiểm tra trước khi xuất bản & nộp dự thi', 78),
          headerCell('Đạt', 14),
        ],
      }),
      ...checklistItems.map(
        (item, idx) =>
          new TableRow({
            children: [
              bodyCell([String(idx + 1)], {
                align: AlignmentType.CENTER,
                bold: true,
                shadeFill: idx % 2 === 1 ? LIGHT_SHADE : undefined,
              }),
              bodyCell([item], {
                shadeFill: idx % 2 === 1 ? LIGHT_SHADE : undefined,
              }),
              bodyCell(['☐ Đã duyệt'], {
                align: AlignmentType.CENTER,
                shadeFill: idx % 2 === 1 ? LIGHT_SHADE : undefined,
              }),
            ],
          })
      ),
    ],
  });

  return new Document({
    creator: 'PHY-ENGLISH Team – Trường THPT Quang Trung – Đống Đa',
    title: 'Kịch bản Quay & Dựng Video Thuyết trình 10 phút – Dự án PHY-ENGLISH',
    description:
      'Kịch bản sản xuất video thuyết trình 10 phút đầy đủ lời thoại và bảng phân cảnh chi tiết theo phong cách Startup Wheel / SV_STARTUP lần thứ IX.',
    sections: [
      {
        properties: {
          page: {
            margin: { top: 900, bottom: 900, left: 950, right: 900 },
          },
        },
        ...buildHeaderFooter('PHY-ENGLISH · Kịch bản Quay & Dựng Video Thuyết trình 10 phút (SV_STARTUP IX)'),
        children: [
          p('CUỘC THI HỌC SINH, SINH VIÊN VỚI Ý TƯỞNG KHỞI NGHIỆP LẦN THỨ IX (SV_STARTUP IX)', {
            align: AlignmentType.CENTER,
            bold: true,
            size: 23,
            color: MUTED_HEX,
            spaceAfter: 35,
          }),
          p('KỊCH BẢN QUAY & DỰNG VIDEO THUYẾT TRÌNH 10 PHÚT', {
            align: AlignmentType.CENTER,
            bold: true,
            size: 34,
            color: PRIMARY_HEX,
            spaceAfter: 40,
          }),
          p('DỰ ÁN PHY-ENGLISH — AI CHUYÊN SÂU VẬT LÍ KẾT HỢP HỌC SINH TRỢ GIẢNG', {
            align: AlignmentType.CENTER,
            bold: true,
            size: 25,
            color: ACCENT_HEX,
            spaceAfter: 40,
          }),
          p(
            'Trường THPT Quang Trung – Đống Đa, Hà Nội · GVHD: ThS. Nguyễn Thị Huệ · 05 thành viên: Phạm Nam Khánh, Nguyễn Nhã Thái An, Lê Minh Anh, Trần Hà Quang Minh, Lê Huy Phong',
            {
              align: AlignmentType.CENTER,
              italics: true,
              size: 22,
              color: MUTED_HEX,
              spaceAfter: 110,
            }
          ),

          calloutBox(
            'ĐỊNH HƯỚNG PHONG CÁCH & THÔNG SỐ SẢN XUẤT (HỌC TỪ QUÁN QUÂN STARTUP WHEEL 2025)',
            [
              '• Thời lượng chốt: 09 phút 35 giây (dư 25 giây đệm an toàn trong khung 10 phút). Định dạng xuất: MP4 Full HD 1920 × 1080 (30/60fps).',
              '• 4 nguyên tắc “ăn điểm” kiểu gọi vốn thực chiến: (1) Đi thẳng vào nỗi đau thật trong 25 giây đầu; (2) Nhấn mạnh chạy ngay trên trình duyệt web, 0 đồng mua phần cứng; (3) Demo sản phẩm thật 2 phút 30 giây gồm lộ trình 5 khu vực khép kín, chấm AI ~1 giây & gửi ghi âm cho Trợ giảng; (4) Mọi cam kết đều đi kèm con số thực chứng và đội ngũ 5 HS tự làm chủ.',
              '• Bố cục khung hình chuẩn: Thuyết trình Slide (70% ảnh Slide PNG sắc nét + 30% khung người nói) · Demo trực tiếp (85% màn hình app OBS 1080p + 15% khung mặt Minh Anh góc dưới phải) · Thanh mục lục 5 chặng cố định ở mép trên.',
            ],
            CALLOUT_SHADE,
            PRIMARY_HEX
          ),

          sectionTitle('PHẦN I. PHÂN CÔNG ĐOÀN QUAY – DỰNG & PHÂN BỔ THỜI LƯỢNG'),
          p(
            'Cả 05 thành viên đều xuất hiện đều đặn, mỗi phân đoạn kéo dài từ 40 giây đến 1 phút 45 giây để video luôn có nhịp đổi người nói tươi mới, không gây mệt cho Ban Giám khảo:',
            { spaceAfter: 65 }
          ),
          teamTable,

          new Paragraph({ children: [new PageBreak()] }),

          sectionTitle('PHẦN II. BẢNG PHÂN CẢNH CHI TIẾT (STORYBOARD 11 CẢNH — 00:00 ĐẾN 09:35)'),
          p(
            'Nhóm in bảng này cầm theo trong 02 buổi quay và đặt cạnh màn hình khi Huy Phong dựng phim trên CapCut PC để đảm bảo khớp từng giây giữa hình ảnh, chữ nổi và âm thanh:',
            { spaceAfter: 70 }
          ),
          storyboardTable,

          new Paragraph({ children: [new PageBreak()] }),

          sectionTitle('PHẦN III. LỜI THOẠI ĐẦY ĐỦ TỪNG CẢNH (IN CẦM ĐỌC ĐÚNG NHỊP 135–145 TỪ/PHÚT)'),
          calloutBox(
            'MẸO ĐỌC LỜI THOẠI TỰ NHIÊN TRƯỚC ỐNG KÍNH',
            [
              '• Không cần học thuộc lòng từng chữ như trả bài: chỉ cần giữ đúng 3 ý chính và các con số in đậm, nói với tốc độ 135–145 từ/phút, ngắt hơi rõ sau mỗi dấu chấm.',
              '• Dán tờ gạch đầu dòng chữ to ngay sát bên dưới ống kính camera để mắt luôn nhìn thẳng vào Giám khảo, tuyệt đối không cúi mặt đọc giấy.',
            ],
            EMERALD_SHADE,
            ACCENT_HEX
          ),

          ...dialogueBlock(
            'CẢNH 1 — MỞ ĐẦU GÂY CHÚ Ý (COLD OPEN)',
            'Phạm Nam Khánh',
            '00:00 – 00:25',
            '12 giây đầu quay cảnh thật cô giáo Vật lí soạn giáo án song ngữ, ngập ngừng ở thuật ngữ dài → cắt sang đội hình 5 bạn, hiện Logo PHY-ENGLISH.',
            [
              '“Kính thưa Ban Giám khảo! Các thầy cô giáo Vật lí của chúng ta hoàn toàn làm chủ kiến thức khoa học. Nhưng khi đứng trước yêu cầu dạy Vật lí bằng tiếng Anh theo lộ trình Kết luận 91, ai sẽ là người ngồi tập giảng cùng thầy cô trước giờ lên lớp?”',
              '“Xin kính chào Ban Giám khảo, chúng em là nhóm học sinh Trường THPT Quang Trung – Đống Đa, Hà Nội, mang đến dự án PHY-ENGLISH – Hệ thống hỗ trợ giáo viên giảng dạy Vật lí song ngữ bằng AI chuyên sâu kết hợp Học sinh trợ giảng.”',
            ]
          ),

          ...dialogueBlock(
            'CẢNH 2 — NỖI ĐAU THỊ TRƯỜNG & KHẢO SÁT THỰC TẾ',
            'Phạm Nam Khánh',
            '00:25 – 01:30',
            'Khung hình 70% Slide 2 (3 biểu tượng nút thắt + biểu đồ khảo sát thực tế) + 30% Khánh thuyết trình.',
            [
              '“Từ chính quan sát trong nhà trường và khảo sát thực tế giáo viên Vật lí không chuyên tiếng Anh, chúng em nhận ra thầy cô đang vướng ba nút thắt rất cụ thể:”',
              '“Thứ nhất, soạn một bài giáo án song ngữ mất từ ba đến năm tiếng đồng hồ; còn nếu dùng công cụ dịch tự động thì rất dễ sai bản chất Vật lí, sai cách đọc công thức và đơn vị SI.”',
              '“Thứ hai, thầy cô ngại phát âm các thuật ngữ dài như acceleration hay inversely proportional – chỉ sợ đọc chưa chuẩn trước học sinh. Những ứng dụng học tiếng Anh phổ thông lại chỉ dạy giao tiếp đời thường, không bám sát tiết dạy Vật lí.”',
              '“Thứ ba, thầy cô rất cần một môi trường an toàn để tập giảng thử trước khi lên lớp, nhưng thuê chuyên gia đào tạo riêng thì quá tốn kém. Đó là lý do PHY-ENGLISH ra đời.”',
            ]
          ),

          ...dialogueBlock(
            'CẢNH 3 — GIẢI PHÁP KÉP & KHÔNG TỐN PHẦN CỨNG',
            'Nguyễn Nhã Thái An',
            '01:30 – 02:20',
            'Slide 3 (Sơ đồ 70% AI + 30% HS Trợ giảng) + chèn 6 giây cảnh giáo viên mở web PHY-ENGLISH qua mã QR trên laptop và điện thoại.',
            [
              '“Kính thưa Ban Giám khảo, để giải quyết trọn vẹn ba nút thắt trên, PHY-ENGLISH xây dựng mô hình kép: công nghệ AI giúp giáo viên tự luyện khép kín 24/7 ở 70% chặng đường, còn đội ngũ Học sinh trợ giảng có chứng chỉ tiếng Anh học thuật IELTS từ 7.0 đến 8.0 đồng hành ở 30% quyết định sự tự tin trên bục giảng.”',
              '“Ưu điểm đầu tiên về tính triển khai là toàn bộ hệ thống chạy trực tiếp trên trình duyệt web và mã QR. Nhà trường không cần mua thêm bất kỳ thiết bị phần cứng đắt tiền nào, giáo viên chỉ cần mở máy tính hoặc điện thoại sẵn có là sử dụng được ngay.”',
            ]
          ),

          ...dialogueBlock(
            'CẢNH 4 — QUY TRÌNH 5 LỚP KIỂM DUYỆT VẬT LÍ',
            'Nguyễn Nhã Thái An',
            '02:20 – 03:00',
            'Slide 4 (Sơ đồ 5 lớp kiểm duyệt hiện rõ chứng chỉ IELTS 7.0–8.0, SAT 1510, HSG Lí của từng bạn) + 15 giây B-roll 5 học sinh ngồi rà giáo án.',
            [
              '“Đặc biệt, để triệt tiêu rủi ro AI dịch sai bản chất khoa học, chính năm học sinh chúng em — với nền tảng tiếng Anh học thuật IELTS từ 7.0 đến 8.0 kết hợp thế mạnh Vật lí — đã xây dựng Quy trình kiểm duyệt năm lớp dưới sự cố vấn chuyên môn của cô Nguyễn Thị Huệ:”',
              '“Lớp 1 do Nam Khánh – Học sinh giỏi Vật lí, IELTS 7.0 – kiểm tra độ chính xác Vật lí; Lớp 2 do em – IELTS 8.0 – chuẩn hóa câu tiếng Anh sư phạm hai cột ngắn gọn, tự nhiên; Lớp 3 do Minh Anh – IELTS 7.5 – trực tiếp nghe lại lỗi phát âm thực tế của giáo viên để chẩn đoán và hướng dẫn cách sửa khẩu hình, trọng âm; Lớp 4 do Quang Minh – IELTS 7.5 – kiểm tra tình huống học sinh hỏi bất ngờ; và Lớp 5 do Huy Phong – IELTS 7.0, SAT 1510 – rà soát công thức, kí hiệu và đơn vị SI.”',
              '“Ngay sau đây, xin kính mời Ban Giám khảo theo dõi phần demo trực tiếp trên sản phẩm đang chạy thật của nhóm.”',
            ]
          ),

          ...dialogueBlock(
            'CẢNH 5 — DEMO BƯỚC 1: GIÁO ÁN 2 CỘT & ĐỒ THỊ ĐỒNG BỘ',
            'Lê Minh Anh (dẫn) + Phạm Nam Khánh (thao tác)',
            '03:00 – 03:40',
            '85% màn hình ứng dụng (bài Sự rơi tự do – Vật lí 10) + 15% PiP Minh Anh. Khánh cuộn bảng 2 cột rồi kéo thanh thông số đồ thị.',
            [
              '“Trên màn hình đang là bài Sự rơi tự do – Vật lí 10 chạy trực tiếp trên ứng dụng PHY-ENGLISH. Chỉ từ một file giáo án tiếng Việt, hệ thống tự động tách thành bảng song ngữ hai cột đối chiếu chuẩn Công văn 5512, đồng thời đồng bộ toàn bộ thuật ngữ IPA, công thức và câu giao tiếp lớp học.”',
              '“Đặc biệt, mô phỏng đồ thị Vật lí tương tác được tự sinh và gắn thẳng theo đúng giáo án thầy cô vừa đưa vào. [Khánh kéo thanh thông số độ cao/gia tốc g] Thầy cô chỉ cần kéo thanh thông số như thế này ngay trên lớp để vừa trực quan hóa hiện tượng, vừa diễn giải trôi chảy bằng tiếng Anh.”',
            ]
          ),

          ...dialogueBlock(
            'CẢNH 6 — DEMO BƯỚC 2: LỘ TRÌNH 5 KHU VỰC KHÉP KÍN & CHẤM AI ~1 GIÂY',
            'Lê Minh Anh (đọc trực tiếp) + Phạm Nam Khánh (thao tác)',
            '03:40 – 04:45',
            'TẮT HẲN NHẠC NỀN! Khánh lia chuột qua đủ 5 bước khép kín trong Phòng luyện phản xạ → bấm Đọc mẫu 0,85× → Minh Anh đọc vào micro → ~1 giây hiện điểm.',
            [
              '“Ưu điểm tạo nên sự khác biệt lớn nhất của PHY-ENGLISH là Phòng luyện phản xạ được thiết kế thành một lộ trình năm khu vực khép kín, không chồng chéo, gói gọn trong 25 đến 30 phút cho mỗi bài dạy: [Khánh lia chuột lần lượt 5 bước] Khu 1 – Chuẩn hóa Từ khóa và Đọc công thức hai lớp toán – vật lí; Khu 2 – Câu khẩu lệnh Điều hành lớp học; Khu 3 – Diễn giải kiến thức Vật lí gồm Định luật ba mức độ, Đồ thị mô phỏng động và Thí nghiệm; Khu 4 – Phản xạ Học sinh hỏi bất ngờ; và Khu 5 – Tổng duyệt đứng lớp từ luyện từng câu, nói đuổi Shadowing đến Tập giảng giả lập với AI.”',
              '“Công cụ nghe giọng Anh–Anh, Anh–Mỹ ở tốc độ chậm 0,85 lần và chấm phát âm AI được nhúng trực tiếp ngay trong từng khu vực.” [Khánh dừng ở Khu 2, bấm Đọc mẫu câu “Work in groups of four.” — chừa 2 giây nghe rõ âm thanh mẫu] → [Khánh bấm Bấm nói; Minh Anh đọc trực tiếp vào micro, cố tình bỏ nhẹ 1 âm cuối rồi dừng đọc → ~1 giây hiện kết quả].',
              '“Ban Giám khảo thấy đó: chỉ khoảng một giây sau khi dừng đọc, hệ thống chấm một lần duy nhất trực tiếp từ bản ghi âm gốc theo năm tiêu chí trên thang 100 điểm, tuyệt đối không nâng điểm ảo. Các từ được tô màu xanh, vàng, đỏ kèm phiên âm IPA rõ ràng để thầy cô lưu ngay vào Sổ tay lỗi sai.”',
            ]
          ),

          ...dialogueBlock(
            'CẢNH 7 — DEMO BƯỚC 3: GỬI KÈM GHI ÂM CHO TRỢ GIẢNG & XUẤT WORD',
            'Lê Minh Anh + Phạm Nam Khánh',
            '04:45 – 05:30',
            'Khánh bấm nút “Gửi kèm đoạn ghi âm cho Trợ giảng” → chuyển sang Cổng Trợ giảng bấm Play nghe lại 3–4s → gõ mẹo sửa khẩu hình & Lưu → xuất file Word.',
            [
              '“Về bảo mật, mặc định bản ghi âm chỉ chấm ngay trong phiên và không tự động lưu lên máy chủ. Nhưng với những lỗi phát âm khó tự sửa, thầy cô chỉ cần chủ động bấm nút Gửi kèm đoạn ghi âm cho Trợ giảng ngay tại đây — và có toàn quyền bấm gỡ âm thanh hoặc xóa bất cứ lúc nào.”',
              '“[Khánh chuyển sang Cổng Trợ giảng và bấm Play nghe lại 3 giây] Khi em mở Cổng Trợ giảng, em nghe được trực tiếp giọng đọc của thầy cô để chẩn đoán đúng lỗi khẩu hình hay trọng âm, rồi nhập ngay mẹo sửa dễ nhớ gửi trả thẳng về Sổ tay của thầy cô. Sau đó, thầy cô có thể đặt lịch tập giảng Zoom 1-1 và xuất toàn bộ bài soạn ra file Word chuẩn in ấn.”',
            ]
          ),

          ...dialogueBlock(
            'CẢNH 8 — HỌC SINH TRỢ GIẢNG (30% QUYẾT ĐỊNH SỰ TỰ TIN)',
            'Trần Hà Quang Minh',
            '05:30 – 06:25',
            'Slide 5 (hiện rõ năng lực đội ngũ trợ giảng IELTS 7.0–8.0, SAT 1510, HSG Lí) + chèn 25 giây clip buổi Zoom 1-1 thật giữa học sinh trợ giảng và giáo viên Vật lí.',
            [
              '“Kính thưa Ban Giám khảo, công nghệ AI giúp giáo viên tự luyện bất cứ lúc nào, nhưng sự tự tin thật sự khi bước lên bục giảng lại đến từ tương tác con người. Cả năm học sinh sáng lập chúng em đều đạt chứng chỉ tiếng Anh học thuật IELTS từ 7.0 đến 8.0, trong đó có thành viên đạt SAT 1510 và Học sinh giỏi Vật lí — đủ năng lực phát âm chuẩn và phản xạ học thuật để hỗ trợ thầy cô thực chất.”',
              '“[Chèn clip Zoom thật] Trong các buổi tập giảng ngắn chỉ 15 đến 20 phút trên Zoom, chúng em đóng vai chính học sinh lớp 10, 11, 12, đặt ra các câu hỏi bất ngờ bằng tiếng Anh và nhẹ nhàng góp ý nhịp nói, cách nhấn trọng âm cho thầy cô. Nhờ đó, thầy cô được thực hành trong không gian bình đẳng, ấm áp, hoàn toàn không có áp lực bị chấm điểm hay phán xét.”',
            ]
          ),

          ...dialogueBlock(
            'CẢNH 9 — KẾT QUẢ THÍ ĐIỂM & KÊ KHAI MINH BẠCH AI',
            'Trần Hà Quang Minh',
            '06:25 – 07:00',
            'Slide 6 (Ảnh minh chứng thí điểm tại THPT Quang Trung – Đống Đa + Bảng kê khai minh bạch AI).',
            [
              '“Trong giai đoạn thí điểm tại Tổ Vật lí Trường THPT Quang Trung – Đống Đa với ba bài trọng tâm lớp 10 đến 12, thời gian chuẩn bị bài giảng song ngữ của giáo viên giảm rõ rệt, điểm phát âm thực tế cải thiện đều sau từng lượt luyện và thầy cô tự tin hơn hẳn khi điều hành lớp bằng tiếng Anh.”',
              '“Thực hiện đúng Thể lệ cuộc thi, nhóm kê khai minh bạch việc sử dụng AI: chúng em sử dụng công cụ AI để tăng tốc lập trình giao diện web và kết nối API đọc mẫu, chấm nói; còn toàn bộ ý tưởng sư phạm, lộ trình luyện phản xạ 5 khu vực khép kín, quy trình 5 lớp kiểm duyệt, quá trình trực tiếp nghe sửa lỗi phát âm – tập giảng Zoom cùng thầy cô và thí điểm thực tế đều do năm học sinh chúng em trực tiếp làm chủ.”',
            ]
          ),

          ...dialogueBlock(
            'CẢNH 10 — MÔ HÌNH KINH DOANH, TÀI CHÍNH & TÁC ĐỘNG XÃ HỘI',
            'Lê Huy Phong',
            '07:00 – 08:45',
            'Slide 7 (Bảng 4 gói + Biểu đồ hòa vốn Tháng 6) → chuyển Slide 8 (3 trụ cột tác động & lộ trình 12 tháng STEM).',
            [
              '“Kính thưa Ban Giám khảo, dự thi ở lĩnh vực Kinh doanh tạo tác động xã hội, chúng em thiết kế mô hình vừa đủ sức tự nuôi sống dự án, vừa giữ tinh thần phụng sự giáo dục phổ thông. Trong thời gian dự thi, ứng dụng hoàn toàn miễn phí. Sau cuộc thi, nhóm triển khai bốn gói linh hoạt:”',
              '“Gói FREE 0 đồng cho phép giáo viên trải nghiệm thử trên các giáo án ví dụ có sẵn, dùng thử chuyển đổi chính giáo án của mình và tham khảo Kho cộng đồng; Gói PRO cá nhân chỉ 249.000 đồng một năm – tương đương hơn 20.000 đồng mỗi tháng để tự luyện AI không giới hạn; Gói PRO+ 179.000 đồng một tháng có thêm hai buổi tập giảng Zoom 1-1; và Gói B2B Trường học 50.000 đồng một tài khoản mỗi tháng kèm một buổi tập giảng cho cả tổ bộ môn.”',
              '“Về tính khả thi với học sinh THPT: vốn khởi tạo chỉ 5 triệu đồng không vay nợ; định phí vận hành mở rộng khoảng 2,4 triệu đồng mỗi tháng cho máy chủ đám mây, Zoom Pro, tên miền bảo mật và sinh hoạt CLB trợ giảng. Nhóm đặt trần tối đa 40 buổi Zoom mỗi tháng cho năm bạn – mỗi bạn chỉ tham gia tối đa hai buổi cuối tuần, tuyệt đối không ảnh hưởng việc học chính khóa. Dự án đạt điểm hòa vốn vững chắc từ Tháng 6 với 5 trường B2B, 24 gói PRO và 6 gói PRO+.”',
              '“[Chuyển Slide 8] Về tác động bền vững trên ba trụ cột: Về xã hội, nhóm cam kết tài trợ 10 suất Pro miễn phí cho giáo viên vùng khó khăn của thành phố, đồng thời tuyển trợ giảng kế cận từ CLB Tiếng Anh cụm trường. Về kinh tế, giúp nhà trường tiết kiệm trên 80% chi phí đào tạo. Về môi trường, số hóa toàn bộ giáo án và mô phỏng giúp giảm mạnh in ấn giấy tờ. Trong 12 tháng tới, khung nền tảng mô-đun này sẽ mở rộng trực tiếp sang các môn Toán, Hóa học, Sinh học và Tin học.”',
            ]
          ),

          ...dialogueBlock(
            'CẢNH 11 — ĐỘI NGŨ, MÃ QR TRẢI NGHIỆM & LỜI KẾT',
            'Phạm Nam Khánh + Cả 05 thành viên',
            '08:45 – 09:35',
            'Slide 9 (Chân dung 5 bạn kèm chứng chỉ IELTS 7.0–8.0, SAT 1510, HSG Lí + GVHD ThS. Nguyễn Thị Huệ + Mã QR lớn) → cả 5 bạn đứng hàng ngang đồng thanh chốt khẩu hiệu và cúi chào.',
            [
              'Khánh: “Kính thưa Ban Giám khảo, hành trình đưa tiếng Anh trở thành ngôn ngữ thứ hai trong trường học không thể thiếu những người thầy, người cô tự tin trên bục giảng. Với nền tảng tiếng Anh IELTS 7.0 đến 8.0, tư duy khoa học và tinh thần trách nhiệm của học sinh THPT Quang Trung – Đống Đa, chúng em tin rằng học sinh không chỉ là người thụ hưởng giáo dục, mà còn có thể trở thành những người đồng hành đầy trân trọng cùng thầy cô của mình.”',
              '“Xin kính mời Ban Giám khảo quét mã QR trên màn hình để trải nghiệm trực tiếp ứng dụng PHY-ENGLISH ngay lúc này.”',
              'Cả 05 bạn đồng thanh (tươi cười, rõ ràng): “PHY-ENGLISH – Luyện trước khi dạy, Tự tin khi đứng lớp! Chúng em xin trân trọng cảm ơn Ban Giám khảo!” [Cúi chào đều nhịp · giữ khung Mã QR 5 giây cuối].',
            ]
          ),

          new Paragraph({ children: [new PageBreak()] }),

          sectionTitle('PHẦN IV. HƯỚNG DẪN KỸ THUẬT QUAY – DỰNG & CHECKLIST XUẤT BẢN'),
          subHeading('1. Thiết lập quay hình & thu âm gọn nhẹ (bằng thiết bị sẵn có)'),
          bullet(
            'Góc quay người nói (A-roll): ',
            'Đặt điện thoại trên giá đỡ (tripod) ngang tầm mắt, quay ngang 16:9 ở 1080p 30/60fps. Lấy khung từ ngực trở lên, đứng lệch nhẹ sang bên phải khung hình để chừa khoảng trống ghép Slide. Phông nền lớp học/thư viện sáng đều, tuyệt đối không đứng ngược cửa sổ.'
          ),
          bullet(
            'Thu âm sắc nét: ',
            'Dùng micro cài áo không dây cắm điện thoại (hoặc đặt thêm 1 điện thoại ghi âm ở khoảng cách 20–30 cm rồi đồng bộ tiếng trên CapCut). Tắt quạt, điều hòa, đóng cửa phòng học khi quay.'
          ),
          bullet(
            'Quay màn hình Demo (OBS Studio miễn phí): ',
            'Cài độ phân giải 1920 × 1080, 60fps; ẩn thanh dấu trang (Ctrl+Shift+B), bật chế độ Không làm phiền (tắt thông báo Zalo/Email), phóng to trình duyệt 115–120% cho chữ rõ. Đăng nhập sẵn tài khoản và cấp sẵn quyền micro trước khi bấm Record.'
          ),

          subHeading('2. Quy chuẩn dựng phim trên CapCut PC (đồng bộ màu PHY-ENGLISH)'),
          bullet(
            'Hệ màu & Phông chữ: ',
            'Dùng màu xanh navy chủ đạo #164E78 và xanh ngọc #0F766E; chữ nổi (Text Overlay) dùng font không chân rõ nét (Be Vietnam Pro / Inter / Roboto Bold), nền chữ có độ tương phản cao.'
          ),
          bullet(
            'Thanh tiến trình 5 chặng (Progress Bar): ',
            'Đặt một dải mỏng cao ~36px ở mép trên cùng ghi 5 chặng [1. Vấn đề | 2. Giải pháp | 3. Demo thật | 4. Thí điểm | 5. Tài chính & Tác động], làm nổi màu xanh đậm đúng chặng đang nói để Ban Giám khảo theo dõi mạch 10 phút cực kỳ dễ chịu.'
          ),
          bullet(
            'Cân bằng âm thanh (Audio Mix): ',
            'Giọng nói chính giữ ở mức -6 dB đến -3 dB; nhạc nền Corporate Uplifting giữ ở mức -24 dB đến -28 dB; riêng Cảnh 6 (nghe mẫu AI & đọc micro) và lúc bấm Play nghe lại ghi âm ở Cảnh 7 bắt buộc TẮT HẲN nhạc nền.'
          ),

          subHeading('3. Lịch sản xuất gọn trong 02 buổi cho nhóm 05 học sinh'),
          calloutBox(
            'KẾ HOẠCH 02 BUỔI QUAY & 01 BUỔI DỰNG HOÀN THIỆN',
            [
              '• Buổi 1 (2–3 giờ): Thái An chốt xong 9 Slide xuất PNG 1920×1080 → Khánh + Minh Anh quay xong toàn bộ cảnh màn hình Demo (Cảnh 5–7) → Quang Minh quay 20–30 giây B-roll thực tế cùng cô giáo Vật lí và ghi màn hình 1 buổi Zoom ngắn.',
              '• Buổi 2 (2–3 giờ): Cả 5 bạn mặc đồng phục chỉnh tề, quay tuần tự phần đứng thuyết trình từng cảnh (mỗi cảnh chỉ 40–90 giây nên quay 2–3 lượt chọn bản tự nhiên nhất) + quay cảnh mở đầu & đồng thanh kết.',
              '• Hậu kỳ (1 buổi tối): Gửi toàn bộ file gốc lên Google Drive cho Huy Phong dựng trên CapCut PC → Cả nhóm và GVHD ThS. Nguyễn Thị Huệ xem duyệt 1 lần theo Bảng Checklist dưới đây trước khi xuất MP4 bản cuối.',
            ],
            AMBER_SHADE,
            AMBER_HEX
          ),

          subHeading('4. Bảng Checklist 12 mục bắt buộc trước khi nộp video dự thi'),
          checklistTable,
        ],
      },
    ],
  });
}
