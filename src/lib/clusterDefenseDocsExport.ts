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
import { PHYSICS_IPA_DICT } from './speechRubric.ts';

const FONT = 'Times New Roman';
const PRIMARY_HEX = '164E78';
const ACCENT_HEX = '0F766E';
const TEXT_HEX = '111827';
const MUTED_HEX = '475569';
const BORDER_HEX = 'CBD5E1';
const LIGHT_SHADE = 'F1F5F9';
const CALLOUT_SHADE = 'EFF6FF';
const EMERALD_SHADE = 'ECFDF5';

const BODY_SIZE = 26; // 13pt (easy to read printed on stage & rehearsal)
const TABLE_SIZE = 23; // 11.5pt
const SUBTITLE_SIZE = 22; // 11pt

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
      after: opts?.spaceAfter ?? 90,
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
      after: opts?.spaceAfter ?? 90,
      line: 276,
    },
    children: runs,
  });
}

function sectionTitle(text: string): Paragraph {
  return new Paragraph({
    spacing: { before: 220, after: 110, line: 276 },
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 8, color: PRIMARY_HEX },
    },
    children: [run(text, { bold: true, size: 28, color: PRIMARY_HEX })],
  });
}

function subHeading(text: string, color = PRIMARY_HEX): Paragraph {
  return new Paragraph({
    spacing: { before: 160, after: 70, line: 276 },
    children: [run(text, { bold: true, size: 26, color })],
  });
}

function bullet(leadBold: string, rest: string, size = BODY_SIZE): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    indent: { left: 360, hanging: 200 },
    spacing: { before: 0, after: 70, line: 276 },
    children: [
      run('• ', { bold: true, color: PRIMARY_HEX, size }),
      ...(leadBold ? [run(leadBold, { bold: true, size })] : []),
      run(rest, { size }),
    ],
  });
}

function calloutBox(title: string, paragraphs: string[], shade = CALLOUT_SHADE, accent = PRIMARY_HEX): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
      bottom: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
      right: { style: BorderStyle.SINGLE, size: 4, color: BORDER_HEX },
      left: { style: BorderStyle.SINGLE, size: 22, color: accent },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, fill: shade },
            margins: { top: 110, bottom: 110, left: 160, right: 140 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: 60, line: 264 },
                children: [run(title, { bold: true, size: 24, color: accent })],
              }),
              ...paragraphs.map(
                (line, idx) =>
                  new Paragraph({
                    alignment: AlignmentType.JUSTIFIED,
                    spacing: { before: 0, after: idx === paragraphs.length - 1 ? 0 : 60, line: 268 },
                    children: [run(line, { size: 24 })],
                  })
              ),
            ],
          }),
        ],
      }),
    ],
  });
}

function headerCell(text: string, widthPct: number, size = TABLE_SIZE): TableCell {
  return new TableCell({
    width: { size: widthPct, type: WidthType.PERCENTAGE },
    shading: { type: ShadingType.CLEAR, fill: PRIMARY_HEX },
    margins: { top: 90, bottom: 90, left: 100, right: 100 },
    children: [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 0, after: 0, line: 250 },
        children: [run(text, { bold: true, size, color: 'FFFFFF' })],
      }),
    ],
  });
}

function bodyCell(
  lines: string[],
  opts?: {
    widthPct?: number;
    bold?: boolean;
    italics?: boolean;
    color?: string;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    shadeFill?: string;
    size?: number;
  }
): TableCell {
  const sz = opts?.size ?? TABLE_SIZE;
  return new TableCell({
    width: opts?.widthPct ? { size: opts.widthPct, type: WidthType.PERCENTAGE } : undefined,
    shading: opts?.shadeFill ? { type: ShadingType.CLEAR, fill: opts.shadeFill } : undefined,
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    children: lines.map(
      (line, idx) =>
        new Paragraph({
          alignment: opts?.align ?? AlignmentType.LEFT,
          spacing: { before: 0, after: idx === lines.length - 1 ? 0 : 45, line: 252 },
          children: [
            run(line, {
              bold: opts?.bold,
              italics: opts?.italics,
              color: opts?.color,
              size: sz,
            }),
          ],
        })
    ),
  });
}

function buildHeaderFooter(docHeaderTitle: string) {
  return {
    headers: {
      default: new Header({
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [
              run(docHeaderTitle, { italics: true, size: 18, color: MUTED_HEX }),
            ],
          }),
        ],
      }),
    },
    footers: {
      default: new Footer({
        children: [
          new Paragraph({
            alignment: AlignmentType.RIGHT,
            children: [
              run('PHY-ENGLISH · SV_STARTUP lần thứ IX (Khối THPT)  |  Trang ', {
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
  };
}

/**
 * 1. KỊCH BẢN THUYẾT TRÌNH 10 PHÚT & 10 PHÚT HỎI – ĐÁP THI CẤP CỤM (SV_STARTUP LẦN THỨ IX)
 */
export function buildClusterPitch10MinDocument(): Document {
  const scheduleTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: TABLE_BORDERS,
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Thời gian', 15),
          headerCell('Nội dung & Tiêu chí chấm (Phụ lục 03)', 45),
          headerCell('Slide / Demo', 16),
          headerCell('Người trình bày', 24),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['00:00 – 01:15', '(1 phút 15s)'], { align: AlignmentType.CENTER, bold: true }),
          bodyCell(['Mở đầu ấn tượng, bài toán thực tế của GV Vật lí & đối tượng thụ hưởng (TC1 – 20 điểm).']),
          bodyCell(['Slide 1 – 2'], { align: AlignmentType.CENTER }),
          bodyCell(['Phạm Nam Khánh', '(Trưởng nhóm)'], { bold: true }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['01:15 – 02:45', '(1 phút 30s)'], { align: AlignmentType.CENTER, bold: true, shadeFill: LIGHT_SHADE }),
          bodyCell(['Giải pháp PHY-ENGLISH, mô hình kép, lộ trình 5 khu khép kín & Quy trình 5 lớp kiểm duyệt (TC3 – 25 điểm).'], { shadeFill: LIGHT_SHADE }),
          bodyCell(['Slide 3 – 4'], { align: AlignmentType.CENTER, shadeFill: LIGHT_SHADE }),
          bodyCell(['Nguyễn Nhã Thái An', '(Ngữ liệu · Lớp 2)'], { bold: true, shadeFill: LIGHT_SHADE }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['02:45 – 05:00', '(2 phút 15s)'], { align: AlignmentType.CENTER, bold: true }),
          bodyCell(['DEMO TRỰC TIẾP trên ứng dụng thật: Giáo án 2 cột → Phòng luyện phản xạ 5 khu vực khép kín (Từ khóa & Công thức, Điều hành lớp, Định luật – Đồ thị – Thí nghiệm, HS hỏi bất ngờ, Tổng duyệt AI) → Đọc mẫu & Chấm AI (~1 giây) → Gửi ghi âm cho Trợ giảng (TC2 & TC3).']),
          bodyCell(['Chiếu web thật', '(có video dự phòng)'], { align: AlignmentType.CENTER, color: ACCENT_HEX, bold: true }),
          bodyCell(['Lê Minh Anh (dẫn & đọc mẫu)', '+ Phạm Nam Khánh (thao tác)'], { bold: true }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['05:00 – 06:30', '(1 phút 30s)'], { align: AlignmentType.CENTER, bold: true, shadeFill: LIGHT_SHADE }),
          bodyCell(['Mô hình Học sinh trợ giảng (Peer-mentor), kết quả thí điểm & Kê khai minh bạch việc sử dụng AI (TC2 & TC5 – 20 điểm).'], { shadeFill: LIGHT_SHADE }),
          bodyCell(['Slide 5 – 6'], { align: AlignmentType.CENTER, shadeFill: LIGHT_SHADE }),
          bodyCell(['Trần Hà Quang Minh', '(Phản xạ · Lớp 4)'], { bold: true, shadeFill: LIGHT_SHADE }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['06:30 – 08:30', '(2 phút 00s)'], { align: AlignmentType.CENTER, bold: true }),
          bodyCell(['Mô hình kinh doanh tạo tác động xã hội (BMC), 4 gói dịch vụ, hòa vốn Tháng 6, tác động Kinh tế – Xã hội – Môi trường & lộ trình 12 tháng (TC4 – 15 điểm & TC1).']),
          bodyCell(['Slide 7 – 8'], { align: AlignmentType.CENTER }),
          bodyCell(['Lê Huy Phong', '(Điều phối · Lớp 5)'], { bold: true }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['08:30 – 09:30', '(1 phút 00s)'], { align: AlignmentType.CENTER, bold: true, shadeFill: LIGHT_SHADE }),
          bodyCell(['Khẳng định năng lực làm chủ của 5 học sinh, thông điệp kết, mã QR trải nghiệm & mời BGK đặt câu hỏi (TC5).'], { shadeFill: LIGHT_SHADE }),
          bodyCell(['Slide 9 (QR)'], { align: AlignmentType.CENTER, shadeFill: LIGHT_SHADE }),
          bodyCell(['Phạm Nam Khánh', '+ Cả nhóm chào'], { bold: true, shadeFill: LIGHT_SHADE }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['09:30 – 10:00', '(30 giây)'], { align: AlignmentType.CENTER, italics: true }),
          bodyCell(['Khoảng đệm an toàn chuyển micro / thao tác demo để tuyệt đối không bị cắt giờ.'], { italics: true }),
          bodyCell(['—'], { align: AlignmentType.CENTER }),
          bodyCell(['Toàn đội'], { italics: true }),
        ],
      }),
    ],
  });

  const slideOutlineTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: TABLE_BORDERS,
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Slide', 10),
          headerCell('Tiêu đề hiển thị trên màn hình', 32),
          headerCell('Nội dung trực quan nên đưa lên Slide (ít chữ, rõ số)', 58),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Slide 1'], { align: AlignmentType.CENTER, bold: true }),
          bodyCell(['Bìa dự án PHY-ENGLISH'], { bold: true }),
          bodyCell(['Tên dự án, Logo, Trường THPT Quang Trung – Đống Đa, 5 thành viên + GVHD ThS. Nguyễn Thị Huệ, khẩu hiệu: "AI chuyên sâu Vật lí + Học sinh trợ giảng".']),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Slide 2'], { align: AlignmentType.CENTER, bold: true, shadeFill: LIGHT_SHADE }),
          bodyCell(['3 Nút thắt của GV Vật lí không chuyên'], { bold: true, shadeFill: LIGHT_SHADE }),
          bodyCell(['3 biểu tượng lớn: (1) Soạn song ngữ tốn giờ, dễ sai SI; (2) Ngại phát âm thuật ngữ dài; (3) Thiếu người tập giảng an toàn + Biểu đồ số liệu khảo sát thực tế của nhóm.'], { shadeFill: LIGHT_SHADE }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Slide 3'], { align: AlignmentType.CENTER, bold: true }),
          bodyCell(['Giải pháp kép & Lộ trình 5 khu khép kín'], { bold: true }),
          bodyCell(['Sơ đồ trực quan 2 trụ cột (AI Vật lí 24/7 + 5 HS trợ giảng IELTS 7.0–8.0) và lộ trình luyện phản xạ 5 khu vực khép kín chuẩn Công văn 5512.']),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Slide 4'], { align: AlignmentType.CENTER, bold: true, shadeFill: LIGHT_SHADE }),
          bodyCell(['Quy trình 5 lớp kiểm duyệt & Điểm khác biệt'], { bold: true, shadeFill: LIGHT_SHADE }),
          bodyCell(['Sơ đồ 5 bậc (L1 Vật lí – Khánh → L2 2 cột – Thái An → L3 Nghe & sửa lỗi phát âm GV – Minh Anh → L4 Phản xạ – Quang Minh → L5 Công thức SI – Huy Phong) + Bảng so sánh ngắn với ChatGPT & ELSA.'], { shadeFill: LIGHT_SHADE }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['DEMO'], { align: AlignmentType.CENTER, bold: true, color: ACCENT_HEX }),
          bodyCell(['Trình diễn trực tiếp ứng dụng thật (2p15s)'], { bold: true, color: ACCENT_HEX }),
          bodyCell(['Mở sẵn bài Sự rơi tự do (Vật lí 10): Giáo án 2 cột → Mô phỏng đồ thị rơi tự do → Đọc mẫu 0,85× → Chấm AI 1 lần (~1 giây) → Sổ tay lỗi & Cổng Trợ giảng.']),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Slide 5'], { align: AlignmentType.CENTER, bold: true, shadeFill: LIGHT_SHADE }),
          bodyCell(['Mô hình Học sinh trợ giảng (Peer-mentor)'], { bold: true, shadeFill: LIGHT_SHADE }),
          bodyCell(['Ảnh thật buổi tập giảng Zoom cùng GV Vật lí; nhấn mạnh định vị "Bạn đồng hành ngôn ngữ" (15–20 phút/buổi), không gây áp lực phán xét.'], { shadeFill: LIGHT_SHADE }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Slide 6'], { align: AlignmentType.CENTER, bold: true }),
          bodyCell(['Kết quả thí điểm & Kê khai AI minh bạch'], { bold: true }),
          bodyCell(['Biểu đồ cải thiện thời gian soạn bài & điểm phát âm qua thử nghiệm 03 bài Vật lí 10–12 + Khung kê khai minh bạch AI theo QĐ 3342/QĐ-BGDĐT.']),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Slide 7'], { align: AlignmentType.CENTER, bold: true, shadeFill: LIGHT_SHADE }),
          bodyCell(['Mô hình kinh doanh (BMC) & 4 gói dịch vụ'], { bold: true, shadeFill: LIGHT_SHADE }),
          bodyCell(['Bảng gọn 4 gói: FREE (0đ) · PRO (249k/năm) · PRO+ (179k/th) · B2B Trường (50k/TK/th) · Vốn 5tr, định phí 2,4tr/th, trần 40 buổi Zoom/th, hòa vốn Tháng 6.'], { shadeFill: LIGHT_SHADE }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Slide 8'], { align: AlignmentType.CENTER, bold: true }),
          bodyCell(['Tác động Kinh tế – Xã hội – Môi trường & Lộ trình'], { bold: true }),
          bodyCell(['3 cột tác động: Tài trợ 10 suất Pro cho giáo viên vùng khó khăn của thành phố; Tiết kiệm >80% chi phí trường; Giảm in ấn giấy tờ + Lộ trình 12 tháng mở rộng STEM.']),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Slide 9'], { align: AlignmentType.CENTER, bold: true, shadeFill: LIGHT_SHADE }),
          bodyCell(['Thông điệp kết & Mã QR trải nghiệm trực tiếp'], { bold: true, shadeFill: LIGHT_SHADE }),
          bodyCell(['Ảnh cả 5 thành viên + GVHD, mã QR lớn quét vào ứng dụng thật, lời cảm ơn Ban Giám khảo.'], { shadeFill: LIGHT_SHADE }),
        ],
      }),
    ],
  });

  const qaItems: Array<{
    q: string;
    speaker: string;
    points: string[];
  }> = [
    {
      q: 'Câu 1: Giáo viên có thể dùng ChatGPT dịch bài và ELSA luyện phát âm miễn phí. Tại sao phải dùng PHY-ENGLISH?',
      speaker: 'Nguyễn Nhã Thái An + Lê Minh Anh',
      points: [
        'ChatGPT là AI tổng quát: giáo viên không chuyên mất nhiều thời gian viết lệnh (prompt), dễ bị dịch sai thuật ngữ Vật lí (như acceleration, displacement vs distance) và không gắn mô phỏng hay cấu trúc Công văn 5512.',
        'ELSA dạy giao tiếp đời sống, không có từ điển phát âm công thức & đơn vị SI (như 9,8 m/s², h = ½gt²).',
        'PHY-ENGLISH gom trọn quy trình trong 3 phút + có 5 lớp kiểm duyệt Vật lí + có Học sinh trợ giảng tập giảng Zoom 1-1 — điều không ứng dụng AI đơn lẻ nào thay thế được.',
      ],
    },
    {
      q: 'Câu 2: Các em là học sinh THPT, phần công nghệ AI các em tự làm được đến đâu hay nhờ AI/người lớn làm hết?',
      speaker: 'Phạm Nam Khánh (Trưởng nhóm)',
      points: [
        'Nhóm kê khai minh bạch 100%: chúng em sử dụng nền tảng phát triển có AI hỗ trợ để xây nhanh giao diện web và gọi API xử lí giọng nói/ngữ liệu.',
        'Toàn bộ chất xám sư phạm và kiểm chứng thực tế do 5 học sinh trực tiếp làm chủ: lộ trình luyện phản xạ 5 khu vực khép kín theo nỗi đau thật của GV Vật lí; quy trình 5 lớp kiểm duyệt; trực tiếp nghe bản ghi lỗi phát âm của giáo viên để tìm cách hướng dẫn sửa khẩu hình/trọng âm; rubric 5 tiêu chí không nâng điểm ảo; thiết kế cơ chế tự sinh mô phỏng đồ thị Vật lí tương tác theo từng giáo án và tự tổ chức khảo sát – thí điểm.',
        'Mỗi thành viên đều nắm chắc phần việc của mình và có thể giải trình, chỉnh sửa trực tiếp ngay trước Ban Giám khảo.',
      ],
    },
    {
      q: 'Câu 3: Làm sao đảm bảo AI chấm phát âm chính xác, không chấm bừa hay nâng điểm ảo?',
      speaker: 'Lê Minh Anh (Phát âm · Lớp 3)',
      points: [
        'Hệ thống chấm 1 lần duy nhất trực tiếp từ bản ghi âm gốc của giáo viên (tốc độ chỉ ~1 giây), không dùng nhận diện nháp dễ sai.',
        'Kết hợp AI nghe trực tiếp nguyên âm/âm cuối với bộ chuẩn chấm điểm Vật lí 100 điểm (Phát âm 30, Trọng âm 20, Độ rõ 20, Trôi chảy 15, Ngữ điệu 15), có ngưỡng lọc im lặng (không nói gì sẽ báo 0 điểm, không bịa lời) và đối chiếu bộ từ điển IPA Vật lí.',
        'Quan trọng hơn, với những lỗi giáo viên hay lặp lại trong Sổ tay lỗi sai, em trực tiếp nghe lại giọng đọc của thầy cô, chẩn đoán nguyên nhân phát âm lệch kiểu Việt – Anh (như nuốt âm cuối /s, z, t, θ/ hoặc nhấn nhầm trọng âm), rồi viết mẹo đặt khẩu hình/tách nhịp cụ thể và tập lại cùng thầy cô cho đến khi vượt mốc 65/100 trở lên.',
      ],
    },
    {
      q: 'Câu 4: Học sinh đi làm trợ giảng cho giáo viên có "ngược vai", gây ngại không? Và lấy đâu thời gian học chính khóa?',
      speaker: 'Trần Hà Quang Minh (Phản xạ · Lớp 4)',
      points: [
        'Không hề "dạy lại" thầy cô: Trợ giảng định vị là "bạn đồng hành ngôn ngữ". Thầy cô là chuyên gia Vật lí, trợ giảng đóng vai khán giả/học sinh thật để thầy cô thử nhịp giảng, bắt lỗi phát âm và luyện phản xạ câu hỏi trước giờ lên lớp.',
        'Không ảnh hưởng việc học: Ở giai đoạn đầu, nhóm đặt trần 40 buổi Zoom/tháng cho 5 bạn sáng lập (mỗi bạn chỉ ~2 buổi cuối tuần, 20–30 phút/buổi). Khi mở rộng, dự án vận hành theo mô hình Trung tâm Trợ giảng trẻ tuyển thêm học sinh chuyên và sinh viên ĐH Sư phạm, KHTN, Bách khoa, Ngoại ngữ (IELTS ≥ 7.0) để chia tải bền vững.',
      ],
    },
    {
      q: 'Câu 5: Mô hình kinh doanh với học sinh THPT có quá tham vọng? Nếu trường công không có ngân sách mua B2B thì sao?',
      speaker: 'Lê Huy Phong (Điều phối · Lớp 5)',
      points: [
        'Cấu trúc tài chính rất gọn nhẹ: vốn khởi tạo 5 triệu đồng (không vay), định phí chỉ 2,4 triệu/tháng, không tốn mặt bằng vật lí vì vận hành theo mô hình Trung tâm Trợ giảng trực tuyến kết hợp Nền tảng AI.',
        'Nếu trường công chưa có ngân sách ngay, nhóm đi bằng 2 mũi: (1) Dùng gói FREE + tặng 01 buổi tập huấn mẫu 45–60 phút trực tuyến cho Tổ Vật lí làm kênh quảng bá Trung tâm rồi GV tự nâng cấp PRO chỉ 249.000đ/năm; (2) Kết nối quỹ khuyến học/tài trợ ngoại khóa để cấp gói B2B cho cả tổ chuyên môn.',
      ],
    },
    {
      q: 'Câu 6: Dữ liệu giáo án và bản ghi âm giọng nói của giáo viên được bảo mật ra sao? Có vi phạm bản quyền SGK không?',
      speaker: 'Phạm Nam Khánh hoặc Lê Huy Phong',
      points: [
        'Mặc định bản ghi âm giọng nói chỉ dùng chấm điểm tức thời trong phiên luyện, không tự động lưu tệp âm thanh lên máy chủ và chỉ thu âm sau khi giáo viên bấm đồng ý. Riêng với lỗi phát âm khó cần trợ giảng nghe lại để hướng dẫn khẩu hình, giáo viên mới chủ động bấm nút “Gửi kèm đoạn ghi âm cho Trợ giảng” trên ứng dụng — và có toàn quyền bấm “Gỡ đoạn ghi âm” hoặc xóa bất cứ lúc nào.',
        'Về độ chính xác kiến thức của giáo án song ngữ khi nhiều giáo viên tự tải bài lên: dự án phân định rõ trách nhiệm — kiến thức chuyên môn Vật lí trong giáo án gốc nạp vào do chính giáo viên sử dụng dịch vụ chịu trách nhiệm; còn PHY-ENGLISH thiết kế bộ câu lệnh khóa chặt 15 cặp thuật ngữ Vật lí dễ nhầm và chạy bộ đối chiếu tự động bản dịch tiếng Anh với bản gốc tiếng Việt để bắt ngay lỗi dịch thiếu dòng, rơi số liệu/đơn vị SI hoặc dịch sai thuật ngữ (distance/displacement, speed/velocity, mass/weight...).',
        'Các giáo án ví dụ minh họa đưa sẵn trên ứng dụng chỉ dùng để giáo viên trải nghiệm thử tính năng, do nhóm tự biên soạn khung dạy song ngữ theo chương trình GDPT 2018 & Công văn 5512; giáo án thầy cô tải lên lưu riêng tư theo tài khoản cá nhân, chỉ đưa lên Kho cộng đồng khi thầy cô tự bấm chia sẻ.',
      ],
    },
    {
      q: 'Câu 7: Dự án mới tập trung vào môn Vật lí THPT, khả năng mở rộng sang các môn khác thế nào?',
      speaker: 'Nguyễn Nhã Thái An hoặc Phạm Nam Khánh',
      points: [
        'Lộ trình 5 khu vực luyện phản xạ khép kín, chấm phát âm AI và mô hình Trung tâm Trợ giảng trẻ là khung mô-đun dùng chung.',
        'Nhóm chủ động làm sâu 100% môn Vật lí THPT trước để tạo độ tin cậy và mô phỏng chuẩn xác nhất; sau khi đứng vững, chỉ cần bổ sung bộ từ điển IPA chuyên ngành và tuyển thêm sinh viên Sư phạm Toán – Hóa – Sinh là nhân rộng trực tiếp sang toàn khối KHTN.',
      ],
    },
    {
      q: 'Câu 8: Thầy cô lớn tuổi, ngại công nghệ có sử dụng được ứng dụng này không?',
      speaker: 'Lê Minh Anh',
      points: [
        'Giao diện thiết kế tối giản, hướng dẫn 100% tiếng Việt, chữ rõ, 1 lần bấm là thu âm & chấm điểm ngay, Dịch nhanh ra thẳng 1 câu chuẩn đứng lớp.',
        'Có sẵn chế độ "Tôi sắp lên lớp (3 · 5 · 10 phút)" tự lọc 3–5 lỗi ưu tiên nhất để nghe nhẩm gọn trên 1 màn hình, cộng thêm trợ giảng trẻ hỗ trợ cầm tay chỉ việc ngay buổi đầu.',
      ],
    },
    {
      q: 'Câu 9: Khi 5 bạn sáng lập lên đại học hoặc các trường toàn quốc đăng ký đông, lấy đâu nhân lực trợ giảng và quảng bá Trung tâm thế nào?',
      speaker: 'Phạm Nam Khánh & Lê Huy Phong (Câu ghi điểm mở rộng)',
      points: [
        'Tầm nhìn của nhóm là xây dựng một “Trung tâm Trợ giảng trẻ kết hợp Nền tảng AI PHY-ENGLISH” hoạt động thật: 5 bạn sáng lập là hạt nhân ban hành Quy chuẩn tuyển – đào tạo Trợ giảng (IELTS ≥ 7.0 + vượt bài kiểm tra thuật ngữ Vật lí + kỹ năng góp ý sư phạm chuẩn mực).',
        'Trung tâm tuyển cộng tác viên là học sinh giỏi THPT và sinh viên ĐH Sư phạm, KHTN, Bách khoa, Ngoại ngữ theo cơ chế trả thù lao minh bạch (50.000đ/buổi Zoom 30p ≈ 100.000đ/giờ online + thù lao hiệu đính giáo án + chứng nhận cộng đồng) — vừa mở rộng công suất không giới hạn, vừa tạo việc làm tri thức đúng chuyên môn cho người trẻ.',
        'Để quảng bá tới các trường THPT toàn quốc với chi phí thấp, chính ứng dụng web PHY-ENGLISH dùng thử miễn phí kết hợp tặng 01 buổi chuyên đề/tập huấn mẫu trực tuyến (45–60 phút) cho Tổ Vật lí từng trường sẽ là cầu nối tạo niềm tin thực tế.',
      ],
    },
    {
      q: 'Câu 10: Rủi ro lớn nhất của dự án hiện nay là gì và nhóm kiểm soát thế nào?',
      speaker: 'Lê Huy Phong',
      points: [
        '3 rủi ro lớn nhất đã có phương án kiểm soát: (1) AI dịch lệch thuật ngữ Vật lí → khóa bằng bộ đối chiếu tự động bản dịch với bản gốc & quy trình 5 lớp kiểm duyệt có cố vấn ThS. Nguyễn Thị Huệ; (2) Chi phí API AI tăng → tối ưu dung lượng âm thanh, dùng chung kho bài chuẩn & hạn mức gói FREE; (3) Chất lượng trợ giảng không đều khi tuyển thêm HS/SV → bắt buộc thi đầu vào chuẩn IPA–Vật lí, có phiếu đánh giá của giáo viên sau mỗi buổi và thưởng phạt minh bạch.',
      ],
    },
    {
      q: 'Câu 11: Sau cuộc thi, nếu không đạt giải cao các em có tiếp tục duy trì dự án không?',
      speaker: 'Phạm Nam Khánh (chốt tầm nhìn & trách nhiệm xã hội)',
      points: [
        'Mục đích lớn nhất của nhóm không phải chỉ để đi thi mà là xây dựng một Trung tâm Trợ giảng trẻ hoạt động thật kết hợp Nền tảng AI PHY-ENGLISH, thu hút học sinh – sinh viên giỏi ngoại ngữ và chuyên môn cùng đồng hành với giáo viên Việt Nam.',
        'Ngay từ Trường THPT Quang Trung – Đống Đa, nhóm vẫn tiếp tục vận hành thật, mở rộng dần sang mạng lưới sinh viên Sư phạm/KHTN, quảng bá tới các trường THPT toàn quốc và giữ vững cam kết tài trợ 10 suất Pro cho giáo viên vùng khó khăn của thành phố.',
      ],
    },
  ];

  const qaParagraphs: (Paragraph | Table)[] = [];
  qaItems.forEach((item) => {
    qaParagraphs.push(subHeading(item.q, PRIMARY_HEX));
    qaParagraphs.push(
      richP([
        run('Người trả lời gợi ý: ', { bold: true, color: ACCENT_HEX, size: 24 }),
        run(item.speaker, { bold: true, italics: true, color: ACCENT_HEX, size: 24 }),
      ], { spaceAfter: 50 })
    );
    item.points.forEach((pt) => {
      qaParagraphs.push(bullet('', pt, 24));
    });
  });

  return new Document({
    creator: 'PHY-ENGLISH Team – THPT Quang Trung – Đống Đa',
    title: 'Kịch bản Thuyết trình 10 phút & Hỏi đáp Thi Cấp Cụm – PHY-ENGLISH',
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 }, // A4
            margin: { top: 1000, bottom: 1000, left: 1200, right: 1000 },
          },
        },
        ...buildHeaderFooter('PHY-ENGLISH · Kịch bản Thuyết trình 10 phút & Hỏi – Đáp Thi Cấp Cụm'),
        children: [
          p('CUỘC THI “HỌC SINH, SINH VIÊN VỚI Ý TƯỞNG KHỞI NGHIỆP” LẦN THỨ IX (SV_STARTUP)', {
            align: AlignmentType.CENTER,
            bold: true,
            size: 22,
            color: MUTED_HEX,
            spaceAfter: 40,
          }),
          p('KỊCH BẢN THUYẾT TRÌNH 10 PHÚT & 10 PHÚT HỎI – ĐÁP', {
            align: AlignmentType.CENTER,
            bold: true,
            size: 32,
            color: PRIMARY_HEX,
            spaceAfter: 40,
          }),
          p('VÒNG THI CẤP CỤM – KHỐI THPT (LĨNH VỰC KINH DOANH TẠO TÁC ĐỘNG XÃ HỘI)', {
            align: AlignmentType.CENTER,
            bold: true,
            size: 24,
            color: ACCENT_HEX,
            spaceAfter: 110,
          }),
          calloutBox(
            'THÔNG TIN ĐỘI THI & NGUYÊN TẮC BÁO CÁO (10 PHÚT TRÌNH BÀY + 10 PHÚT HỎI ĐÁP)',
            [
              '• Tên dự án: PHY-ENGLISH – Hệ thống hỗ trợ giáo viên giảng dạy Vật lí song ngữ bằng AI kết hợp học sinh trợ giảng.',
              '• Đơn vị: Trường THPT Quang Trung – Đống Đa, Hà Nội | GVHD: ThS. Nguyễn Thị Huệ.',
              '• 05 thành viên trực tiếp trình bày & phản biện: Phạm Nam Khánh (Trưởng nhóm), Nguyễn Nhã Thái An, Lê Minh Anh, Trần Hà Quang Minh, Lê Huy Phong.',
              '• Mục tiêu bấm giờ: Trình bày gọn trong 09 phút 15 giây – 09 phút 30 giây (chừa 30 giây dự phòng chuyển micro/demo), bám sát 5 tiêu chí Khối THPT (Phụ lục 03 – QĐ 3342/QĐ-BGDĐT ngày 16/11/2026).',
            ]
          ),

          sectionTitle('PHẦN I. BẢNG PHÂN BỔ THỜI GIAN & PHÂN VAI 05 THÀNH VIÊN (10 PHÚT)'),
          scheduleTable,

          sectionTitle('PHẦN II. KỊCH BẢN LỜI THOẠI CHI TIẾT TỪNG PHÚT'),

          subHeading('1. MỞ ĐẦU & TÍNH CẦN THIẾT (00:00 – 01:15) — Phạm Nam Khánh (Slide 1 – 2)'),
          p(
            '“Kính thưa Quý thầy cô trong Ban Giám khảo! Để mở đầu, xin phép đặt một câu hỏi rất thực tế tại các trường THPT hiện nay: Khi thực hiện chủ trương từng bước đưa tiếng Anh trở thành ngôn ngữ thứ hai trong trường học, rào cản lớn nhất không nằm ở học sinh, mà nằm ở nỗi ngại đứng lớp của giáo viên bộ môn không chuyên ngoại ngữ.'
          ),
          p(
            'Thầy cô Vật lí rất vững chuyên môn, nhưng khi dạy song ngữ lại vấp phải 3 nút thắt lớn: Thứ nhất, soạn giáo án song ngữ tốn hàng giờ, dịch bằng công cụ chung dễ sai thuật ngữ và ký hiệu chuẩn SI. Thứ hai, ngại phát âm sai các từ dài như acceleration, gravitational, meters per second squared trước học sinh. Thứ ba, thiếu môi trường tập giảng an toàn và sợ tốn kém khi thuê gia sư bên ngoài.'
          ),
          p(
            '[Chuyển Slide 2 – Số liệu khảo sát] Chúng em là nhóm PHY-ENGLISH đến từ Trường THPT Quang Trung – Đống Đa, gồm 5 học sinh dưới sự hướng dẫn của cô ThS. Nguyễn Thị Huệ. Qua khảo sát thực tế tại trường và cụm, thầy cô không thiếu tài liệu lý thuyết – thầy cô cần một công cụ chuẩn bị trước giờ lên lớp thật nhanh, chuẩn Vật lí và có người đồng hành thực chiến. Đó là lý do dự án PHY-ENGLISH ra đời.”'
          ),
          p('(Ghi chú: Đọc đúng con số khảo sát thực tế đã điền trong Bản thuyết minh để khớp 100% với hồ sơ.)', {
            italics: true,
            size: SUBTITLE_SIZE,
            color: MUTED_HEX,
          }),

          subHeading('2. GIẢI PHÁP, ĐIỂM MỚI & QUY TRÌNH 5 LỚP KIỂM DUYỆT (01:15 – 02:45) — Nguyễn Nhã Thái An (Slide 3 – 4)'),
          p(
            '“Kính thưa Ban Giám khảo, điểm khác biệt cốt lõi của PHY-ENGLISH không phải là một ứng dụng dịch thuật hay học tiếng Anh đại trà như ChatGPT hay ELSA. Chúng em xây dựng mô hình kép: Công cụ AI chuyên biệt cho Vật lí THPT kết hợp đội ngũ Học sinh trợ giảng có nền tảng IELTS 7.0 đến 8.0.'
          ),
          p(
            'Hệ thống xây dựng một quy trình khép kín giúp giáo viên chuẩn bị bài nhanh và luyện phản xạ theo đúng 5 khu vực rõ ràng (~25–30 phút/bài): từ chuyển đổi giáo án Word/PDF sang bản song ngữ 2 cột chuẩn Công văn 5512, đi qua Từ khóa & Công thức 2 lớp, Điều hành lớp học, Diễn giải kiến thức Vật lí (Định luật – Mô phỏng động tự sinh theo bài – Thí nghiệm), Phản xạ Hỏi – Đáp bất ngờ, đến Tổng duyệt đứng lớp và chế độ Ôn khẩn cấp 3–10 phút trước giờ vào tiết.'
          ),
          p(
            '[Chuyển Slide 4 – 5 lớp kiểm duyệt] Đặc biệt, để giải quyết rủi ro AI dịch sai bản chất khoa học, chính 5 học sinh chúng em — đều có nền tảng tiếng Anh học thuật IELTS từ 7.0 đến 8.0 kết hợp thế mạnh Vật lí — xây dựng Quy trình kiểm duyệt 5 lớp: Lớp 1 do Khánh (HSG Vật lí, IELTS 7.0) kiểm tra bản chất Vật lí; Lớp 2 do em (IELTS 8.0) chuẩn hóa câu tiếng Anh 2 cột dễ nói trên lớp; Lớp 3 do Minh Anh (IELTS 7.5) trực tiếp nghe lại lỗi phát âm thực tế của giáo viên để chẩn đoán nguyên nhân và hướng dẫn cách sửa khẩu hình, trọng âm; Lớp 4 do Quang Minh (IELTS 7.5) kiểm tra tình huống hỏi đáp học sinh; và Lớp 5 do Huy Phong (IELTS 7.0, SAT 1510) soát công thức, đơn vị SI. Nhờ vậy, thầy cô không chỉ đọc đúng tiếng Anh mà còn dạy chuẩn xác Vật lí. Sau đây, xin kính mời Ban Giám khảo theo dõi phần demo trực tiếp sản phẩm đang chạy thật của nhóm.”'
          ),

          subHeading('3. DEMO TRỰC TIẾP TRÊN ỨNG DỤNG THẬT (02:45 – 05:00) — Lê Minh Anh (dẫn & nói) + Phạm Nam Khánh (thao tác)', ACCENT_HEX),
          calloutBox(
            'CHUẨN BỊ KỸ THUẬT CHO 2 PHÚT 15 GIÂY DEMO',
            [
              '• Mở sẵn tab ứng dụng trên bài Sự rơi tự do (Free Fall – Vật lí 10), đã đăng nhập và cấp quyền micro trước khi lên sân khấu.',
              '• Dùng 4G/điểm phát sóng riêng của nhóm (không phụ thuộc Wi-Fi hội trường); luôn có sẵn 1 video quay màn hình 90 giây dự phòng có âm thanh.',
            ],
            EMERALD_SHADE,
            ACCENT_HEX
          ),
          p('', { spaceAfter: 30 }),
          bullet(
            'Bước 1 – Giáo án song ngữ & Đồ thị đồng bộ (35 giây): ',
            'Minh Anh dẫn: “Trên màn hình là bài Sự rơi tự do – Vật lí 10. Chỉ từ một file giáo án tiếng Việt, hệ thống tách thành bảng song ngữ 2 cột đối chiếu chuẩn Công văn 5512 và tự động đồng bộ toàn bộ từ vựng, câu giao tiếp, câu hỏi phản xạ và mô phỏng đồ thị rơi tự do đúng với bài đang học. Thầy cô kéo thanh thông số ngay trên lớp để vừa thao tác vừa diễn giải bằng tiếng Anh.”'
          ),
          bullet(
            'Bước 2 – Giới thiệu Lộ trình 5 khu vực khép kín & Chấm phát âm AI trực tiếp (65 giây): ',
            'Minh Anh dẫn: “Ưu điểm tạo nên khác biệt lớn nhất của PHY-ENGLISH là Phòng luyện phản xạ được thiết kế thành một lộ trình 5 khu vực khép kín, không chồng chéo, gói gọn trong 25–30 phút cho mỗi bài dạy: (1) Từ khóa & Đọc công thức 2 lớp toán – vật lí, (2) Câu khẩu lệnh Điều hành lớp học, (3) Diễn giải kiến thức Vật lí gồm Định luật 3 mức độ, Đồ thị – Mô phỏng động tự sinh theo giáo án và Thí nghiệm, (4) Phản xạ Học sinh hỏi bất ngờ, và (5) Tổng duyệt đứng lớp từ luyện từng câu lời giảng, Nói đuổi (Shadowing) đến Tập giảng giả lập với AI.” [Khánh lia nhanh thanh 5 khu vực trên màn hình để Ban Giám khảo thấy rõ tiến trình khép kín, rồi dừng ở Khu 2 – Điều hành lớp] → “Công cụ chọn giọng Anh–Anh/Anh–Mỹ, nghe chậm 0,85 lần và chấm phát âm AI được nhúng trực tiếp ngay trong từng khu.” [Khánh bấm Đọc mẫu câu “Work in groups of four.”; Minh Anh đọc trực tiếp vào micro, có thể cố tình bỏ nhẹ một âm cuối rồi dừng đọc] → “Chỉ khoảng 1 giây sau khi dừng đọc, hệ thống chấm một lần duy nhất từ bản ghi âm gốc theo 5 tiêu chí trên thang 100 điểm, không tự nâng điểm. Các từ được đánh dấu màu xanh, vàng, đỏ kèm phiên âm IPA và cho phép lưu ngay vào Sổ tay lỗi sai để luyện lại.”'
          ),
          bullet(
            'Bước 3 – Gửi kèm đoạn ghi âm cho Trợ giảng & Tải Giáo án Word (35 giây): ',
            'Minh Anh dẫn: “Với các lỗi khó tự sửa, thầy cô bấm ngay nút Gửi kèm đoạn ghi âm cho Trợ giảng (mặc định không tự lưu giọng nói để bảo mật, chỉ gửi khi thầy cô chủ động bấm và xóa được bất cứ lúc nào). Khi em mở Cổng Trợ giảng, em bấm nghe trực tiếp giọng đọc của thầy cô để nhập mẹo sửa khẩu hình gửi trả về Sổ tay, đặt lịch tập giảng Zoom 1-1 và xuất giáo án ra file Word chuẩn in ấn.”'
          ),

          subHeading('4. HỌC SINH TRỢ GIẢNG, KẾT QUẢ THÍ ĐIỂM & MINH BẠCH AI (05:00 – 06:30) — Trần Hà Quang Minh (Slide 5 – 6)'),
          p(
            '“Kính thưa Ban Giám khảo, công nghệ AI chỉ giải quyết khoảng 70% chặng đường tự luyện; 30% quyết định sự tự tin trên bục giảng đến từ sự đồng hành của con người. Cả 5 học sinh sáng lập chúng em đều đạt chứng chỉ tiếng Anh IELTS từ 7.0 đến 8.0, trong đó có bạn đạt SAT 1510 và Học sinh giỏi Vật lí — đủ chuẩn phát âm và phản xạ học thuật để đồng hành thực chất cùng thầy cô. Qua các buổi tập giảng ngắn 15–20 phút trên Zoom, chúng em đóng vai học sinh thật, đặt các câu hỏi bất ngờ bằng tiếng Anh và giúp thầy cô điều chỉnh nhịp nói, ngữ điệu – tạo ra không gian đồng hành bình đẳng, không áp lực phán xét.'
          ),
          p(
            '[Chuyển Slide 6 – Minh chứng thử nghiệm & Kê khai AI] Trong giai đoạn thí điểm tại Trường THPT Quang Trung – Đống Đa cùng Tổ Vật lí với 03 bài trọng tâm lớp 10–12, kết quả bước đầu cho thấy: thời gian chuẩn bị bài giảng song ngữ giảm rõ rệt, điểm phát âm thực tế của giáo viên cải thiện rõ sau từng lượt luyện trên Sổ tay lỗi sai, và thầy cô tự tin hơn khi điều hành lớp học bằng tiếng Anh.'
          ),
          p(
            'Nhóm cũng kê khai minh bạch việc sử dụng AI đúng theo Thể lệ cuộc thi: chúng em dùng nền tảng hỗ trợ AI để lập trình nhanh giao diện web và gọi API đọc mẫu/chấm nói; toàn bộ ý tưởng sư phạm, lộ trình luyện phản xạ 5 khu vực khép kín, quy trình 5 lớp kiểm duyệt Vật lí, quá trình trực tiếp nghe sửa phát âm – tập giảng Zoom cùng giáo viên và thí điểm thực tế đều do 5 học sinh trực tiếp làm chủ.”'
          ),

          subHeading('5. MÔ HÌNH KINH DOANH, TÀI CHÍNH & TÁC ĐỘNG BỀN VỮNG (06:30 – 08:30) — Lê Huy Phong (Slide 7 – 8)'),
          p(
            '“Kính thưa Ban Giám khảo, vì dự thi ở lĩnh vực Kinh doanh tạo tác động xã hội, chúng em thiết kế mô hình vừa đủ sức tự nuôi sống hệ thống, vừa giữ tinh thần phụng sự giáo dục phổ thông. Trong giai đoạn dự thi, ứng dụng hoàn toàn miễn phí thử nghiệm. Sau cuộc thi, nhóm vận hành theo mô hình Freemium kết hợp B2B trường học:'
          ),
          bullet('Gói FREE (0 đồng): ', 'Cho phép giáo viên trải nghiệm thử các giáo án ví dụ minh họa Vật lí 10–12, dùng thử chuyển đổi chính giáo án cá nhân và tham khảo Kho giáo án cộng đồng.'),
          bullet('Gói PRO cá nhân (249.000đ/năm – chỉ ~20.750đ/tháng): ', 'Tự luyện AI không giới hạn, biên lãi gộp 63,9%.'),
          bullet('Gói PRO+ (179.000đ/tháng): ', 'Gồm tự luyện AI và 02 buổi tập giảng Zoom 1-1 cùng học sinh trợ giảng.'),
          bullet('Gói B2B Trường học (50.000đ/tài khoản/tháng; gói 10 GV chỉ 6 triệu/năm): ', 'Kèm 01 buổi tập giảng cho cả tổ bộ môn mỗi tháng, biên lãi gộp 70%.' ),
          p(
            'Về tính khả thi với học sinh THPT: vốn khởi tạo 5 triệu đồng không vay nợ, định phí vận hành khoảng 2,4 triệu đồng/tháng. Nhóm đặt trần công suất tối đa 40 buổi Zoom/tháng cho 5 học sinh – mỗi bạn chỉ tham gia khoảng 2 buổi cuối tuần, tuyệt đối không ảnh hưởng việc học chính khóa. Dự kiến đạt điểm hòa vốn từ Tháng 6 với 5 trường B2B, 24 gói PRO và 6 gói PRO+.'
          ),
          p(
            '[Chuyển Slide 8 – Tầm nhìn Trung tâm & Tác động] Xa hơn khuôn khổ cuộc thi, tầm nhìn của chúng em là xây dựng một “Trung tâm Trợ giảng trẻ kết hợp Nền tảng AI PHY-ENGLISH” hoạt động thực tế: ứng dụng web AI làm công cụ chuẩn hóa hàng ngày và kênh quảng bá tự nhiên kèm các buổi chuyên đề mẫu 45–60 phút trực tuyến tới các trường THPT toàn quốc; còn Trung tâm sẽ tuyển chọn, đào tạo và trả thù lao minh bạch (~100.000đ/giờ trực tuyến) cho mạng lưới học sinh giỏi và sinh viên ĐH Sư phạm, KHTN, Bách khoa, Ngoại ngữ có IELTS ≥ 7.0. Dự án đồng thời cam kết tài trợ 10 suất Pro miễn phí cho giáo viên vùng khó khăn của thành phố, giúp nhà trường tiết kiệm hơn 80% chi phí và số hóa toàn bộ giáo án xanh.”'
          ),

          subHeading('6. KẾT LUẬN & MỜI HỎI ĐÁP (08:30 – 09:30) — Phạm Nam Khánh + Cả nhóm (Slide 9)'),
          p(
            '“Kính thưa Ban Giám khảo! PHY-ENGLISH xuất phát từ một mong muốn rất giản dị của nhóm học sinh THPT Quang Trung – Đống Đa: dùng chính nền tảng tiếng Anh IELTS 7.0 đến 8.0, tư duy Vật lí và công nghệ của mình để tiếp sức cho thầy cô tự tin bước vào lớp học song ngữ, và từng bước kết nối thế hệ học sinh – sinh viên tài năng trên cả nước cùng chung tay. Trên màn hình là mã QR để Quý thầy cô Ban Giám khảo có thể quét và trải nghiệm trực tiếp ứng dụng ngay trên điện thoại. Phần trình bày của nhóm PHY-ENGLISH đến đây là kết thúc. Chúng em rất mong nhận được những câu hỏi, góp ý quý báu từ Quý Ban Giám khảo để dự án ngày càng hoàn thiện hơn. Xin trân trọng cảm ơn!”'
          ),
          p('(Cả 5 thành viên cúi chào đồng đều, đứng thẳng, sẵn sàng bước vào 10 phút Hỏi – Đáp.)', {
            italics: true,
            size: SUBTITLE_SIZE,
            color: MUTED_HEX,
          }),

          new Paragraph({ children: [new PageBreak()] }),

          sectionTitle('PHẦN III. DÀN Ý 09 SLIDE POWERPOINT / CANVA ĐỒNG BỘ KỊCH BẢN'),
          slideOutlineTable,

          sectionTitle('PHẦN IV. BỘ 11 CÂU HỎI PHẢN BIỆN TRỌNG TÂM (10 PHÚT HỎI – ĐÁP)'),
          calloutBox(
            'NGUYÊN TẮC VÀNG KHI TRẢ LỜI BAN GIÁM KHẢO',
            [
              '• Gói gọn mỗi câu trả lời trong 30 – 45 giây: Cảm ơn câu hỏi → Đi thẳng ý chính → Nêu dẫn chứng thật → Chốt giá trị.',
              '• Chia nhau trả lời theo đúng mảng phụ trách để BGK thấy rõ cả 5 thành viên đều làm chủ dự án (tránh 1 bạn trả lời hết).',
              '• Gặp câu hỏi góp ý về hạn chế: Thẳng thắn ghi nhận tinh thần cầu thị, không tranh cãi hơn thua, nêu hướng khắc phục cụ thể.',
            ]
          ),
          ...qaParagraphs,

          sectionTitle('PHẦN V. CHECKLIST CHUẨN BỊ TRƯỚC GIỜ THI CẤP CỤM'),
          bullet('Tập chạy bấm giờ ít nhất 3 lần: ', 'Giữ tổng thời gian trình bày trong khoảng 09 phút 15 giây – 09 phút 30 giây, tập chuyển micro mượt giữa 5 thành viên.'),
          bullet('Chuẩn bị 2 phương án Demo: ', '(A) Demo trực tiếp bằng 4G/hotspot riêng, mở sẵn bài Sự rơi tự do & kiểm tra micro; (B) Video quay màn hình 90 giây có âm thanh để bật ngay nếu mạng sự cố.'),
          bullet('Đồng bộ 100% số liệu: ', 'Số liệu khảo sát, số tiết thí điểm, tên lớp và mốc thời gian giữa Bản thuyết minh, Slide và lời thoại phải khớp hoàn toàn.'),
          bullet('Hồ sơ minh chứng giấy đặt bàn BGK: ', 'In sẵn Bản thuyết minh dự án (≤10 trang), Bộ Phiếu 5 HS kiểm duyệt 4 bài, Nhật ký Minh Anh nghe & hướng dẫn GV sửa lỗi phát âm (kèm cẩm nang tra cứu khẩu hình Vật lí), ảnh buổi tập giảng Zoom và phiếu nhận xét của GV Vật lí.'),
        ],
      },
    ],
  });
}

const TERM_META_VI: Record<string, { vi: string; group: string }> = {
  acceleration: { vi: 'Gia tốc', group: 'Cơ học & Động học' },
  deceleration: { vi: 'Gia tốc hãm / chuyển động chậm dần', group: 'Cơ học & Động học' },
  velocity: { vi: 'Vận tốc', group: 'Cơ học & Động học' },
  displacement: { vi: 'Độ dịch chuyển', group: 'Cơ học & Động học' },
  trajectory: { vi: 'Quỹ đạo chuyển động', group: 'Cơ học & Động học' },
  instantaneous: { vi: 'Tức thời (vận tốc/gia tốc tức thời)', group: 'Cơ học & Động học' },
  uniform: { vi: 'Đều (chuyển động thẳng đều)', group: 'Cơ học & Động học' },
  gravity: { vi: 'Trọng lực / sự hấp dẫn', group: 'Cơ học & Động lực học' },
  gravitational: { vi: 'Thuộc về trọng trường / hấp dẫn', group: 'Cơ học & Động lực học' },
  vacuum: { vi: 'Chân không', group: 'Cơ học & Động lực học' },
  inertia: { vi: 'Quán tính', group: 'Cơ học & Động lực học' },
  force: { vi: 'Lực', group: 'Cơ học & Động lực học' },
  mass: { vi: 'Khối lượng', group: 'Cơ học & Động lực học' },
  friction: { vi: 'Lực ma sát', group: 'Cơ học & Động lực học' },
  momentum: { vi: 'Động lượng', group: 'Cơ học & Động lực học' },
  equilibrium: { vi: 'Trạng thái cân bằng', group: 'Cơ học & Động lực học' },
  torque: { vi: 'Moment lực', group: 'Cơ học & Động lực học' },
  resultant: { vi: 'Hợp lực / vectơ tổng hợp', group: 'Cơ học & Động lực học' },
  component: { vi: 'Thành phần (lực/vectơ)', group: 'Cơ học & Động lực học' },
  vector: { vi: 'Đại lượng vectơ', group: 'Cơ học & Động lực học' },
  scalar: { vi: 'Đại lượng vô hướng', group: 'Cơ học & Động lực học' },
  magnitude: { vi: 'Độ lớn của đại lượng', group: 'Cơ học & Động lực học' },
  parallelogram: { vi: 'Quy tắc hình bình hành', group: 'Cơ học & Động lực học' },
  perpendicular: { vi: 'Vuông góc', group: 'Cơ học & Động lực học' },
  kinetic: { vi: 'Động năng (thuộc chuyển động)', group: 'Công & Năng lượng' },
  potential: { vi: 'Thế năng / điện thế', group: 'Công & Năng lượng' },
  energy: { vi: 'Năng lượng', group: 'Công & Năng lượng' },
  conservation: { vi: 'Định luật bảo toàn', group: 'Công & Năng lượng' },
  work: { vi: 'Công cơ học', group: 'Công & Năng lượng' },
  power: { vi: 'Công suất', group: 'Công & Năng lượng' },
  oscillation: { vi: 'Dao động', group: 'Dao động & Sóng' },
  harmonic: { vi: 'Điều hòa (dao động điều hòa)', group: 'Dao động & Sóng' },
  amplitude: { vi: 'Biên độ dao động', group: 'Dao động & Sóng' },
  frequency: { vi: 'Tần số', group: 'Dao động & Sóng' },
  period: { vi: 'Chu kì', group: 'Dao động & Sóng' },
  phase: { vi: 'Pha dao động', group: 'Dao động & Sóng' },
  angular: { vi: 'Góc (tần số góc / vận tốc góc)', group: 'Dao động & Sóng' },
  pendulum: { vi: 'Con lắc', group: 'Dao động & Sóng' },
  wavelength: { vi: 'Bước sóng', group: 'Dao động & Sóng' },
  refraction: { vi: 'Khúc xạ ánh sáng / sóng', group: 'Dao động & Sóng' },
  diffraction: { vi: 'Nhiễu xạ sóng', group: 'Dao động & Sóng' },
  interference: { vi: 'Giao thoa sóng', group: 'Dao động & Sóng' },
  resistance: { vi: 'Điện trở', group: 'Điện học & Từ trường' },
  voltage: { vi: 'Hiệu điện thế / điện áp', group: 'Điện học & Từ trường' },
  current: { vi: 'Cường độ dòng điện', group: 'Điện học & Từ trường' },
  circuit: { vi: 'Mạch điện', group: 'Điện học & Từ trường' },
  capacitor: { vi: 'Tụ điện', group: 'Điện học & Từ trường' },
  magnetic: { vi: 'Từ tính / từ trường', group: 'Điện học & Từ trường' },
  electromagnetic: { vi: 'Điện từ', group: 'Điện học & Từ trường' },
  induction: { vi: 'Cảm ứng điện từ', group: 'Điện học & Từ trường' },
  induced: { vi: 'Cảm ứng (dòng điện / suất điện động)', group: 'Điện học & Từ trường' },
  flux: { vi: 'Từ thông', group: 'Điện học & Từ trường' },
  electromotive: { vi: 'Suất điện động', group: 'Điện học & Từ trường' },
  thermodynamics: { vi: 'Nhiệt động lực học', group: 'Vật lí Nhiệt & Hiện đại' },
  temperature: { vi: 'Nhiệt độ', group: 'Vật lí Nhiệt & Hiện đại' },
  pressure: { vi: 'Áp suất', group: 'Vật lí Nhiệt & Hiện đại' },
  photon: { vi: 'Hạt photon (lượng tử ánh sáng)', group: 'Vật lí Nhiệt & Hiện đại' },
  nucleus: { vi: 'Hạt nhân nguyên tử', group: 'Vật lí Nhiệt & Hiện đại' },
  quantum: { vi: 'Lượng tử', group: 'Vật lí Nhiệt & Hiện đại' },
  proportional: { vi: 'Tỉ lệ (với)', group: 'Toán – Đơn vị SI & Biểu thức' },
  directly: { vi: 'Tỉ lệ thuận (directly proportional)', group: 'Toán – Đơn vị SI & Biểu thức' },
  inversely: { vi: 'Tỉ lệ nghịch (inversely proportional)', group: 'Toán – Đơn vị SI & Biểu thức' },
  equals: { vi: 'Bằng (dấu = khi đọc công thức)', group: 'Toán – Đơn vị SI & Biểu thức' },
  times: { vi: 'Nhân với (dấu × khi đọc công thức)', group: 'Toán – Đơn vị SI & Biểu thức' },
  meter: { vi: 'Mét (m)', group: 'Toán – Đơn vị SI & Biểu thức' },
  meters: { vi: 'Mét (số nhiều – m/s, m/s²)', group: 'Toán – Đơn vị SI & Biểu thức' },
  kilogram: { vi: 'Kilôgam (kg)', group: 'Toán – Đơn vị SI & Biểu thức' },
  second: { vi: 'Giây (s)', group: 'Toán – Đơn vị SI & Biểu thức' },
  newton: { vi: 'Niutơn (N – đơn vị lực)', group: 'Toán – Đơn vị SI & Biểu thức' },
  joule: { vi: 'Jun (J – đơn vị công/năng lượng)', group: 'Toán – Đơn vị SI & Biểu thức' },
  hertz: { vi: 'Héc (Hz – đơn vị tần số)', group: 'Toán – Đơn vị SI & Biểu thức' },
  coulomb: { vi: 'Culông (C – đơn vị điện tích)', group: 'Toán – Đơn vị SI & Biểu thức' },
};

/**
 * 2. HỒ SƠ CHẨN ĐOÁN & HƯỚNG DẪN GIÁO VIÊN SỬA LỖI PHÁT ÂM + CẨM NANG 72 IPA (LỚP 3 – LÊ MINH ANH)
 */
export function buildIpaGlossaryLayer3Document(): Document {
  const entries = Object.entries(PHYSICS_IPA_DICT);

  const coachingLogRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: [
        headerCell('STT', 6, 21),
        headerCell('Từ / Câu GV gặp lỗi', 18, 21),
        headerCell('Lỗi nghe thấy khi GV đọc', 19, 21),
        headerCell('Nguyên nhân (Việt – Anh)', 17, 21),
        headerCell('Cách Minh Anh hướng dẫn GV sửa', 26, 21),
        headerCell('Trước → Sau', 14, 21),
      ],
    }),
    new TableRow({
      children: [
        bodyCell(['Mẫu 1'], { align: AlignmentType.CENTER, bold: true, shadeFill: EMERALD_SHADE, size: 21 }),
        bodyCell(['acceleration', '(/əkˌsel.əˈreɪ.ʃən/)'], { bold: true, color: PRIMARY_HEX, shadeFill: EMERALD_SHADE, size: 21 }),
        bodyCell(['Đọc "éc-xê-lơ-rây-sừn", nhấn mạnh âm đầu'], { shadeFill: EMERALD_SHADE, size: 21 }),
        bodyCell(['Thói quen đọc theo mặt chữ "ac-" thành /ek-/'], { shadeFill: EMERALD_SHADE, size: 21 }),
        bodyCell(['Tách 5 nhịp "ơ-se-lơ-RÂY-shần", hạ nhẹ âm đầu /ək-/, đẩy cao giọng vào nhịp 4 (-RÂY-)'], { shadeFill: EMERALD_SHADE, size: 21 }),
        bodyCell(['62 → 88/100', '(Đọc rõ nhịp)'], { align: AlignmentType.CENTER, shadeFill: EMERALD_SHADE, size: 21 }),
      ],
    }),
    new TableRow({
      children: [
        bodyCell(['Mẫu 2'], { align: AlignmentType.CENTER, bold: true, shadeFill: EMERALD_SHADE, size: 21 }),
        bodyCell(['meters per second squared'], { bold: true, color: PRIMARY_HEX, shadeFill: EMERALD_SHADE, size: 21 }),
        bodyCell(['Mất âm /z/ ở "meters" và âm /d/ ở "squared"'], { shadeFill: EMERALD_SHADE, size: 21 }),
        bodyCell(['Tiếng Việt không bật phụ âm cuối /z, d/'], { shadeFill: EMERALD_SHADE, size: 21 }),
        bodyCell(['Đọc chậm 2 cụm "MEE-təz | per | SEC-ənd | skweəd", nhắc GV giữ đầu lưỡi chạm lợi trên ở âm cuối /d/'], { shadeFill: EMERALD_SHADE, size: 21 }),
        bodyCell(['66 → 90/100', '(Đủ âm cuối)'], { align: AlignmentType.CENTER, shadeFill: EMERALD_SHADE, size: 21 }),
      ],
    }),
    new TableRow({
      children: [
        bodyCell(['Mẫu 3'], { align: AlignmentType.CENTER, bold: true, shadeFill: EMERALD_SHADE, size: 21 }),
        bodyCell(['inversely proportional'], { bold: true, color: PRIMARY_HEX, shadeFill: EMERALD_SHADE, size: 21 }),
        bodyCell(['Nhấn sai sang âm 1 "IN-vơ-li"'], { shadeFill: EMERALD_SHADE, size: 21 }),
        bodyCell(['Ảnh hưởng trọng âm danh từ tiếng Anh'], { shadeFill: EMERALD_SHADE, size: 21 }),
        bodyCell(['Gõ nhịp tay vào âm 2: "in-VỚT-sli prơ-PO-shơ-nồ", luyện lặp 3 lần ở tốc độ 0,85× rồi ghép vào định luật'], { shadeFill: EMERALD_SHADE, size: 21 }),
        bodyCell(['68 → 89/100', '(Đúng trọng âm)'], { align: AlignmentType.CENTER, shadeFill: EMERALD_SHADE, size: 21 }),
      ],
    }),
    ...Array.from({ length: 8 }, (_, idx) => {
      const shade = idx % 2 === 1 ? LIGHT_SHADE : undefined;
      return new TableRow({
        children: [
          bodyCell([String(idx + 1)], { align: AlignmentType.CENTER, shadeFill: shade, size: 21 }),
          bodyCell(['', ''], { shadeFill: shade, size: 21 }),
          bodyCell(['', ''], { shadeFill: shade, size: 21 }),
          bodyCell(['', ''], { shadeFill: shade, size: 21 }),
          bodyCell(['', ''], { shadeFill: shade, size: 21 }),
          bodyCell(['... → .../100'], { align: AlignmentType.CENTER, color: MUTED_HEX, shadeFill: shade, size: 21 }),
        ],
      });
    }),
  ];

  const glossaryRows: TableRow[] = [
    new TableRow({
      tableHeader: true,
      children: [
        headerCell('STT', 7, 22),
        headerCell('Thuật ngữ tiếng Anh', 21, 22),
        headerCell('Phiên âm chuẩn IPA', 23, 22),
        headerCell('Nghĩa Vật lí', 19, 22),
        headerCell('Mẹo nhấn trọng âm & đặt khẩu hình cho GV Việt Nam', 30, 22),
      ],
    }),
    ...entries.map(([word, info], idx) => {
      const meta = TERM_META_VI[word] ?? { vi: 'Thuật ngữ Vật lí THPT', group: 'Vật lí THPT' };
      const shade = idx % 2 === 1 ? LIGHT_SHADE : undefined;
      return new TableRow({
        children: [
          bodyCell([String(idx + 1)], { align: AlignmentType.CENTER, shadeFill: shade, size: 22 }),
          bodyCell([word], { bold: true, color: PRIMARY_HEX, shadeFill: shade, size: 22 }),
          bodyCell([info.ipa], { shadeFill: shade, size: 22 }),
          bodyCell([meta.vi], { shadeFill: shade, size: 22 }),
          bodyCell([info.stressTipVi], { shadeFill: shade, size: 22 }),
        ],
      });
    }),
  ];

  const signTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: {
      top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
      insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
    },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 33, type: WidthType.PERCENTAGE },
            children: [
              p('HS PHỤ TRÁCH LỚP 3', { align: AlignmentType.CENTER, bold: true, size: 22, spaceAfter: 20 }),
              p('(Ký, ghi rõ họ tên)', { align: AlignmentType.CENTER, italics: true, size: 20, color: MUTED_HEX, spaceAfter: 460 }),
              p('Lê Minh Anh', { align: AlignmentType.CENTER, bold: true, size: 23, spaceAfter: 0 }),
            ],
          }),
          new TableCell({
            width: { size: 34, type: WidthType.PERCENTAGE },
            children: [
              p('GIÁO VIÊN ĐƯỢC HỖ TRỢ', { align: AlignmentType.CENTER, bold: true, size: 22, spaceAfter: 20 }),
              p('(Xác nhận đã luyện & cải thiện)', { align: AlignmentType.CENTER, italics: true, size: 20, color: MUTED_HEX, spaceAfter: 460 }),
              p('.......................................', { align: AlignmentType.CENTER, size: 22, spaceAfter: 0 }),
            ],
          }),
          new TableCell({
            width: { size: 33, type: WidthType.PERCENTAGE },
            children: [
              p('GIÁO VIÊN HƯỚNG DẪN', { align: AlignmentType.CENTER, bold: true, size: 22, spaceAfter: 20 }),
              p('(Ký, ghi rõ họ tên)', { align: AlignmentType.CENTER, italics: true, size: 20, color: MUTED_HEX, spaceAfter: 460 }),
              p('ThS. Nguyễn Thị Huệ', { align: AlignmentType.CENTER, bold: true, size: 23, spaceAfter: 0 }),
            ],
          }),
        ],
      }),
    ],
  });

  return new Document({
    creator: 'PHY-ENGLISH Team – Lê Minh Anh (Kiểm duyệt & Huấn luyện Phát âm Lớp 3)',
    title: `Hồ sơ Chẩn đoán & Hướng dẫn GV Sửa lỗi Phát âm (Lớp 3 – Lê Minh Anh) – PHY-ENGLISH`,
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: { top: 900, bottom: 900, left: 950, right: 900 },
          },
        },
        ...buildHeaderFooter('PHY-ENGLISH · Minh chứng Lớp 3 – Nghe lỗi & Hướng dẫn GV sửa phát âm (Lê Minh Anh)'),
        children: [
          p('MINH CHỨNG ĐÓNG GÓP TRỰC TIẾP – KIỂM DUYỆT & HUẤN LUYỆN PHÁT ÂM LỚP 3', {
            align: AlignmentType.CENTER,
            bold: true,
            size: 22,
            color: MUTED_HEX,
            spaceAfter: 30,
          }),
          p('PHIẾU NGHE LỖI, CHẨN ĐOÁN & HƯỚNG DẪN GIÁO VIÊN SỬA PHÁT ÂM', {
            align: AlignmentType.CENTER,
            bold: true,
            size: 29,
            color: PRIMARY_HEX,
            spaceAfter: 45,
          }),
          p('Dự án PHY-ENGLISH · Trường THPT Quang Trung – Đống Đa · Phụ trách Lớp 3: Lê Minh Anh (IELTS 7.5)', {
            align: AlignmentType.CENTER,
            italics: true,
            size: 23,
            color: ACCENT_HEX,
            spaceAfter: 90,
          }),
          calloutBox(
            'QUY TRÌNH 4 BƯỚC MINH ANH TRỰC TIẾP HỖ TRỢ GIÁO VIÊN SỬA LỖI PHÁT ÂM',
            [
              '• Bước 1 (Nghe lỗi thật theo đồng ý chủ động): Mở Cổng Trợ giảng để bấm nghe trực tiếp đoạn ghi âm ngắn giáo viên chủ động bấm “Gửi kèm đoạn ghi âm cho Trợ giảng” ở các lỗi khó (hoặc nghe trực tiếp trong buổi tập giảng Zoom).',
              '• Bước 2 (Chẩn đoán nguyên nhân): Xác định lỗi thuộc nhóm nào của người Việt học tiếng Anh (đọc theo mặt chữ, nuốt phụ âm cuối /s, z, t, d, θ/, nhấn sai trọng âm từ dài hay ngắt nhịp câu chưa tự nhiên).',
              '• Bước 3 (Thiết kế cách sửa dễ nhớ): Đưa ra mẹo đặt khẩu hình, tách âm tiết hoặc gõ nhịp nhấn bằng tiếng Việt đời thường, sau đó đọc mẫu chậm 0,85× để giáo viên lặp lại 2–3 lần.',
              '• Bước 4 (Kiểm chứng trước – sau): Giáo viên đọc lại trên PHY-ENGLISH để ghi nhận mức cải thiện điểm số và cập nhật mẹo sửa hiệu quả vào bộ hướng dẫn dùng chung cho giáo viên khác.',
            ]
          ),

          sectionTitle('PHẦN I. NHẬT KÝ NGHE LỖI & HƯỚNG DẪN GIÁO VIÊN SỬA PHÁT ÂM THỰC TẾ'),
          p(
            '(03 dòng đầu là ví dụ định dạng điển hình; các dòng đánh số 1–8 dành cho Lê Minh Anh ghi chép trung thực các lỗi thực tế đã nghe và trực tiếp hướng dẫn giáo viên Vật lí sửa tại trường, kèm điểm chấm trên PHY-ENGLISH trước và sau khi sửa.)',
            { italics: true, size: 22, color: MUTED_HEX, spaceAfter: 80 }
          ),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: TABLE_BORDERS,
            rows: coachingLogRows,
          }),
          p('', { spaceBefore: 160, spaceAfter: 40 }),
          signTable,

          new Paragraph({ children: [new PageBreak()] }),

          sectionTitle('PHẦN II. CẨM NANG TRA CỨU PHÁT ÂM IPA & MẸO KHẨU HÌNH VẬT LÍ (DẠNG MỞ)'),
          p(
            'Bảng thuật ngữ Vật lí hay gặp chuẩn Anh – Anh (Oxford/Cambridge) đồng bộ trong ứng dụng PHY-ENGLISH để Minh Anh tra cứu nhanh khi nghe lỗi và hướng dẫn giáo viên luyện đọc; danh mục này liên tục được bổ sung mở rộng theo từng bài giáo viên giảng dạy.',
            { italics: true, size: 22, color: MUTED_HEX, spaceAfter: 80 }
          ),
          new Table({
            width: { size: 100, type: WidthType.PERCENTAGE },
            borders: TABLE_BORDERS,
            rows: glossaryRows,
          }),
        ],
      },
    ],
  });
}
