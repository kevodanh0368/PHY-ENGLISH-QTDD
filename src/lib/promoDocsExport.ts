import {
  AlignmentType,
  BorderStyle,
  Document,
  PageBreak,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
  VerticalAlign,
} from 'docx';

const FONT = 'Times New Roman';
const TEXT_COLOR = '111827';
const MUTED_COLOR = '475569';
const PRIMARY_HEX = '164E78';
const ACCENT_BG = 'EEF4F8';
const EMERALD_BG = 'ECFDF5';
const EMERALD_HEX = '065F46';
const BORDER_COLOR = '94A3B8';

const PROJECT_FULL_NAME =
  'PHY-ENGLISH – Hệ thống hỗ trợ giáo viên giảng dạy Vật lí song ngữ bằng AI kết hợp trợ giảng học sinh';
const SCHOOL_NAME = 'Trường THPT Quang Trung – Đống Đa, Hà Nội';
const APP_URL = 'https://ais-pre-4nrquejfejxauz2adhw7ne-556131840927.asia-northeast1.run.app';

const THIN_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 6, color: BORDER_COLOR },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: BORDER_COLOR },
  left: { style: BorderStyle.SINGLE, size: 6, color: BORDER_COLOR },
  right: { style: BorderStyle.SINGLE, size: 6, color: BORDER_COLOR },
};

const PRIMARY_BOX_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 12, color: PRIMARY_HEX },
  bottom: { style: BorderStyle.SINGLE, size: 12, color: PRIMARY_HEX },
  left: { style: BorderStyle.SINGLE, size: 12, color: PRIMARY_HEX },
  right: { style: BorderStyle.SINGLE, size: 12, color: PRIMARY_HEX },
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
    size: opts?.size ?? 26, // 13pt default
    bold: opts?.bold ?? false,
    italics: opts?.italics ?? false,
    color: opts?.color ?? TEXT_COLOR,
  });
}

function p(
  text: string | TextRun[],
  opts?: {
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    spaceBefore?: number;
    spaceAfter?: number;
    line?: number;
    indentLeft?: number;
    bold?: boolean;
    italics?: boolean;
    size?: number;
    color?: string;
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
    spacing: {
      before: opts?.spaceBefore ?? 50,
      after: opts?.spaceAfter ?? 90,
      line: opts?.line ?? 290,
    },
    indent: opts?.indentLeft ? { left: opts.indentLeft } : undefined,
  });
}

function heading(text: string, size = 28) {
  return p(text, {
    align: AlignmentType.LEFT,
    bold: true,
    size,
    color: PRIMARY_HEX,
    spaceBefore: 180,
    spaceAfter: 90,
  });
}

function bullet(lead: string, body: string, size = 25) {
  return p(
    [
      run('• ', { bold: true, size, color: PRIMARY_HEX }),
      ...(lead ? [run(lead, { bold: true, size })] : []),
      run(body, { size }),
    ],
    {
      align: AlignmentType.JUSTIFIED,
      indentLeft: 280,
      spaceBefore: 30,
      spaceAfter: 60,
    }
  );
}

function headerCell(text: string, widthPct: number, size = 22) {
  return new TableCell({
    width: { size: widthPct, type: WidthType.PERCENTAGE },
    shading: { type: ShadingType.CLEAR, color: 'auto', fill: PRIMARY_HEX },
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 90, bottom: 90, left: 100, right: 100 },
    borders: THIN_BORDERS,
    children: [
      p(text, {
        align: AlignmentType.CENTER,
        bold: true,
        size,
        color: 'FFFFFF',
        spaceBefore: 10,
        spaceAfter: 10,
        line: 250,
      }),
    ],
  });
}

function bodyCell(
  lines: string[],
  opts?: {
    widthPct?: number;
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    bold?: boolean;
    fill?: string;
    size?: number;
  }
) {
  const size = opts?.size ?? 22;
  return new TableCell({
    width: opts?.widthPct ? { size: opts.widthPct, type: WidthType.PERCENTAGE } : undefined,
    shading: opts?.fill ? { type: ShadingType.CLEAR, color: 'auto', fill: opts.fill } : undefined,
    verticalAlign: VerticalAlign.TOP,
    margins: { top: 80, bottom: 80, left: 100, right: 100 },
    borders: THIN_BORDERS,
    children: lines.map((line) =>
      p(line, {
        align: opts?.align ?? AlignmentType.LEFT,
        bold: opts?.bold,
        size,
        spaceBefore: 15,
        spaceAfter: 35,
        line: 255,
      })
    ),
  });
}

// ============================================================================
// 1. HƯỚNG DẪN TỪNG BƯỚC SỬ DỤNG ỨNG DỤNG CHO GIÁO VIÊN KHÁCH HÀNG (.docx)
// ============================================================================
export function buildTeacherGuideDocument(): Document {
  const bannerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: PRIMARY_HEX },
            margins: { top: 180, bottom: 180, left: 220, right: 220 },
            borders: NO_BORDERS,
            children: [
              p('TÀI LIỆU HƯỚNG DẪN SỬ DỤNG DÀNH CHO GIÁO VIÊN', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 22,
                color: 'BAE6FD',
                spaceBefore: 0,
                spaceAfter: 60,
              }),
              p(PROJECT_FULL_NAME, {
                align: AlignmentType.CENTER,
                bold: true,
                size: 30,
                color: 'FFFFFF',
                spaceBefore: 20,
                spaceAfter: 70,
                line: 280,
              }),
              p('“Luyện trước khi dạy – Tự tin khi đứng lớp Vật lí song ngữ”', {
                align: AlignmentType.CENTER,
                italics: true,
                size: 24,
                color: 'E0F2FE',
                spaceBefore: 0,
                spaceAfter: 0,
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const stepsOverviewTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Bước', 10),
          headerCell('Tên bước & Mục trong ứng dụng', 26),
          headerCell('Thời lượng', 14),
          headerCell('Thầy/Cô thực hiện gì & Nhận được gì?', 50),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Bước 1'], { align: AlignmentType.CENTER, bold: true, fill: ACCENT_BG }),
          bodyCell(['Mở ứng dụng & Chọn bài dạy', '(Trang chủ / Giáo án của tôi)'], { bold: true }),
          bodyCell(['1–2 phút'], { align: AlignmentType.CENTER }),
          bodyCell([
            'Mở nhanh các giáo án ví dụ trải nghiệm thử (Vật lí 10, 11, 12) hoặc bấm "+ Tạo giáo án song ngữ" để tải file Word/PDF/TXT giáo án tiếng Việt sẵn có của thầy/cô.',
          ]),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Bước 2'], { align: AlignmentType.CENTER, bold: true, fill: ACCENT_BG }),
          bodyCell(['Nhận giáo án song ngữ 2 cột', '(Giáo án của tôi)'], { bold: true }),
          bodyCell(['2–3 phút'], { align: AlignmentType.CENTER }),
          bodyCell([
            'Hệ thống tự tạo bảng Việt – Anh giữ nguyên kiến thức Vật lí, kèm kịch bản lời giảng, thuật ngữ (IPA) và cách đọc công thức. Thầy/cô có thể sửa trực tiếp và bấm "Xuất file Word (.docx)".',
          ]),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Bước 3'], { align: AlignmentType.CENTER, bold: true, fill: ACCENT_BG }),
          bodyCell(['Luyện nói & Phản xạ đứng lớp', '(Phòng luyện phản xạ · Dịch nhanh & SOS)'], {
            bold: true,
          }),
          bodyCell(['15–20 phút'], { align: AlignmentType.CENTER }),
          bodyCell([
            'Nghe giọng mẫu và ghi âm từng câu ngắn để nhận chấm điểm đúng thực lực (không ép giọng bản xứ), luyện đọc công thức KaTeX kết hợp mô phỏng đồ thị Vật lí tương tác tự sinh theo từng giáo án, tập trả lời câu hỏi học sinh AI và tra câu SOS đứng lớp.',
          ]),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Bước 4'], { align: AlignmentType.CENTER, bold: true, fill: ACCENT_BG }),
          bodyCell(['Gom lỗi & Tập giảng Zoom 1-1', '(Sổ tay lỗi sai · Tập giảng với học sinh)'], {
            bold: true,
          }),
          bodyCell(['30 phút'], { align: AlignmentType.CENTER }),
          bodyCell([
            'Các từ/công thức đọc còn vấp được gom vào "Sổ tay lỗi sai". Đặt lịch 1 buổi Zoom 30 phút cùng học sinh trợ giảng THPT (IELTS 7.0–8.0) để tập giảng thử trước người thật an toàn, thoải mái.',
          ]),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Bước 5'], { align: AlignmentType.CENTER, bold: true, fill: ACCENT_BG }),
          bodyCell(['Ôn cấp tốc & Theo dõi tiến bộ', '(Tôi sắp lên lớp · Tiến bộ của tôi)'], {
            bold: true,
          }),
          bodyCell(['3–10 phút'], { align: AlignmentType.CENTER }),
          bodyCell([
            'Ngay trước tiết dạy, bấm "Tôi sắp lên lớp (3 · 5 · 10 phút)" để lọc nhanh 3–5 lỗi ưu tiên nhất, công thức và câu mở bài. Sau tiết dạy, xem biểu đồ điểm luyện nói và in báo cáo tiến bộ cá nhân.',
          ]),
        ],
      }),
    ],
  });

  const quickStartBox = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: EMERALD_BG },
            margins: { top: 130, bottom: 130, left: 180, right: 180 },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 8, color: EMERALD_HEX },
              bottom: { style: BorderStyle.SINGLE, size: 8, color: EMERALD_HEX },
              left: { style: BorderStyle.SINGLE, size: 24, color: EMERALD_HEX },
              right: { style: BorderStyle.SINGLE, size: 8, color: EMERALD_HEX },
            },
            children: [
              p('MẸO TRẢI NGHIỆM NHANH TRONG 5 PHÚT CHO LẦN ĐẦU TIÊN', {
                align: AlignmentType.LEFT,
                bold: true,
                size: 24,
                color: EMERALD_HEX,
                spaceBefore: 0,
                spaceAfter: 60,
              }),
              p(
                '1) Mở Trang chủ → Chọn một giáo án ví dụ trải nghiệm Vật lí 10, 11 hoặc 12 phù hợp với lớp thầy/cô đang dạy.   ' +
                  '2) Bấm "Vào phòng luyện phản xạ" → Nghe mẫu 2 công thức và bấm Ghi âm thử 1 câu giảng ngắn để xem phản hồi chi tiết.   ' +
                  '3) Thử kéo thanh trượt ở phần Mô phỏng Vật lí tương tác để tập diễn đạt đồ thị như đang chỉ bảng.',
                { size: 23, spaceBefore: 0, spaceAfter: 0, line: 270 }
              ),
            ],
          }),
        ],
      }),
    ],
  });

  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1134, bottom: 1134, left: 1300, right: 1134 },
          },
        },
        children: [
          bannerTable,
          p('', { spaceBefore: 60, spaceAfter: 60 }),
          p(
            'Kính gửi Quý Thầy/Cô giáo viên Vật lí,',
            { bold: true, size: 26, spaceBefore: 40, spaceAfter: 60 }
          ),
          p(
            'Thầy/Cô nắm vững chuyên môn Vật lí nhưng còn e ngại khi soạn giáo án tiếng Anh, lo đọc nhầm kí hiệu công thức hoặc lúng túng lúc học sinh đặt câu hỏi? PHY-ENGLISH được xây dựng dành riêng cho giáo viên phổ thông không chuyên tiếng Anh: giao diện hoàn toàn bằng tiếng Việt dễ thao tác, chấm phát âm đúng năng lực thực tế (ưu tiên rõ ràng, dễ hiểu cho học sinh thay vì ép giọng bản xứ) và kết hợp học sinh trợ giảng THPT đồng hành.',
            { size: 25 }
          ),
          heading('I. TÓM TẮT QUY TRÌNH 5 BƯỚC TRÊN MỘT TRANG'),
          stepsOverviewTable,
          p('', { spaceBefore: 80, spaceAfter: 40 }),
          heading('II. HƯỚNG DẪN CHI TIẾT TỪNG BƯỚC THAO TÁC'),

          p('Bước 1. Truy cập ứng dụng và chọn bài giảng cần chuẩn bị (1–2 phút)', {
            bold: true,
            size: 26,
            color: PRIMARY_HEX,
            spaceBefore: 120,
            spaceAfter: 50,
          }),
          bullet(
            'Mở trình duyệt web: ',
            `Truy cập đường dẫn ${APP_URL} trên máy tính hoặc điện thoại (nên dùng Chrome hoặc Edge để micro ghi âm ổn định nhất). Thầy/cô có thể trải nghiệm ngay lập tức không cần cài đặt phần mềm.`
          ),
          bullet(
            'Cách 1 – Trải nghiệm thử trên giáo án ví dụ có sẵn: ',
            'Ngay tại Trang chủ, hệ thống đưa sẵn các giáo án ví dụ minh họa để thầy/cô dùng thử nhanh các tính năng cho cả 3 khối lớp: Vật lí 10 (Độ dịch chuyển và Quãng đường), Vật lí 11 (Dao động điều hòa) và Vật lí 12 (Từ thông và Cảm ứng điện từ).'
          ),
          bullet(
            'Cách 2 – Tải giáo án tiếng Việt của riêng thầy/cô: ',
            'Bấm nút "+ Tạo giáo án song ngữ" ở Trang chủ (hoặc vào mục "Giáo án của tôi"), tải lên tệp .docx, .pdf, .txt hoặc dán trực tiếp nội dung giáo án hiện có.'
          ),

          p('Bước 2. Kiểm tra giáo án song ngữ hai cột và xuất file Word (2–3 phút)', {
            bold: true,
            size: 26,
            color: PRIMARY_HEX,
            spaceBefore: 120,
            spaceAfter: 50,
          }),
          bullet(
            'Giáo án 2 cột Việt – Anh: ',
            'Giữ nguyên tiến trình hoạt động sư phạm và độ chính xác khoa học của kiến thức Vật lí. Các thuật ngữ đã được giáo viên chuyên môn kiểm duyệt đều hiển thị rõ trạng thái để thầy/cô yên tâm sử dụng.'
          ),
          bullet(
            'Tự động tách bộ công cụ đứng lớp: ',
            'Hệ thống tách sẵn Kịch bản lời giảng từng giai đoạn, Bảng thuật ngữ trọng tâm (kèm phiên âm IPA và nghĩa tiếng Việt) và Cách đọc công thức/kí hiệu Hy Lạp (như Δx, ω, Φ) thành lời nói tiếng Anh tự nhiên.'
          ),
          bullet(
            'Tải về sử dụng ngay: ',
            'Thầy/cô có thể chỉnh sửa lại câu chữ theo thói quen dạy học của mình rồi bấm "Xuất file Word (.docx)" để lưu hoặc in mang lên lớp.'
          ),

          p('Bước 3. Luyện nói và phản xạ an toàn trong “Phòng luyện phản xạ” (15–20 phút)', {
            bold: true,
            size: 26,
            color: PRIMARY_HEX,
            spaceBefore: 120,
            spaceAfter: 50,
          }),
          bullet(
            'Luyện nói từng câu ngắn không áp lực: ',
            'Bấm "Vào phòng luyện phản xạ", nghe giọng mẫu (có thể chỉnh tốc độ chậm/vừa), sau đó bấm ghi âm câu ngắn. Hệ thống chấm đúng thực lực theo thang 100 điểm minh bạch (5 tiêu chí: độ đầy đủ nội dung, độ rõ âm tiết, phát âm thuật ngữ Vật lí, trọng âm – nhịp điệu và sự trôi chảy), tuyệt đối không nâng điểm ảo và không đánh lỗi vặt giọng bản xứ.'
          ),
          bullet(
            'Luyện đọc công thức & mô phỏng Vật lí tương tác tự sinh theo bài: ',
            'Vừa luyện nói công thức hiển thị chuẩn toán học KaTeX vừa kéo thả trực tiếp mô phỏng đồ thị Vật lí tự sinh theo đúng giáo án thầy/cô tải lên (ví dụ sự rơi tự do v–t/s–t, vectơ lực, đồ thị d–t, con lắc lò xo, cảm ứng điện từ hoặc bất kỳ bài học nào khác) như đang thao tác trên bảng thông minh.'
          ),
          bullet(
            'Hỏi đáp giả lập học sinh AI & Dịch nhanh SOS: ',
            'Tập phản xạ trả lời các câu hỏi học sinh hay thắc mắc. Khi bí câu điều phối lớp học (nhắc trật tự, gọi học sinh lên bảng, kiểm tra hiểu bài), mở mục "Dịch nhanh & SOS" để nhận ngay 1 câu tiếng Anh chuẩn đứng lớp ngắn gọn kèm IPA và nút đọc mẫu tức thì.'
          ),

          p('Bước 4. Lưu sổ tay lỗi sai và tập giảng 1-1 cùng học sinh trợ giảng (30 phút)', {
            bold: true,
            size: 26,
            color: PRIMARY_HEX,
            spaceBefore: 120,
            spaceAfter: 50,
          }),
          bullet(
            'Gom lỗi tập trung: ',
            'Những thuật ngữ hoặc công thức thầy/cô đọc còn vấp sẽ được lưu vào mục "Sổ tay lỗi sai" để luyện lại đúng trọng tâm, tránh ôn dàn trải.'
          ),
          bullet(
            'Đặt lịch tập giảng Zoom 30 phút: ',
            'Vào mục "Tập giảng với học sinh" để chọn khung giờ phù hợp cùng đội ngũ 5 học sinh trợ giảng THPT (IELTS 7.0–8.0, vững Vật lí). Thầy/cô có thể chủ động bật quyền chia sẻ Sổ tay lỗi sai để các em đóng vai học sinh thật, góp ý phát âm thân thiện và đặt câu hỏi tự nhiên trước khi thầy/cô đứng lớp thật.'
          ),

          p('Bước 5. Ôn cấp tốc trước giờ lên lớp và theo dõi tiến bộ (3–10 phút)', {
            bold: true,
            size: 26,
            color: PRIMARY_HEX,
            spaceBefore: 120,
            spaceAfter: 50,
          }),
          bullet(
            'Chế độ “Tôi sắp lên lớp (3 · 5 · 10 phút)”: ',
            'Trước tiết dạy 3–10 phút (giờ ra chơi), bấm nút "Tôi sắp lên lớp" ngay góc trên Trang chủ. Hệ thống lọc gọn 3–5 lỗi ưu tiên nhất, công thức trọng tâm và câu mở bài để thầy/cô nhẩm lại siêu nhanh.'
          ),
          bullet(
            'Theo dõi tiến bộ thực chất: ',
            'Mục "Tiến bộ của tôi" lưu lại thời gian luyện tập, biểu đồ tăng trưởng điểm luyện nói qua từng lần thử và tự đánh giá độ tự tin trước – sau (có nút In/Lưu báo cáo PDF cho hồ sơ chuyên môn).'
          ),

          p('', { spaceBefore: 60, spaceAfter: 40 }),
          quickStartBox,

          heading('III. GIẢI ĐÁP NHANH CHO GIÁO VIÊN MỚI BẮT ĐẦU'),
          bullet(
            'Tôi chưa quen dùng máy tính/AI thì có dùng được không? ',
            'Hoàn toàn được. Thầy/cô không cần biết viết câu lệnh (prompt) cho AI; mọi tính năng đều là nút bấm tiếng Việt rõ ràng, chỉ cần tải giáo án của mình hoặc bấm thử trên giáo án ví dụ có sẵn.'
          ),
          bullet(
            'Tôi phát âm tiếng Anh chưa chuẩn bản xứ có bị chấm điểm quá thấp không? ',
            'Không. Tiêu chí chấm của PHY-ENGLISH đặt mục tiêu “giảng rõ ràng, đúng thuật ngữ Vật lí để học sinh hiểu bài”, không yêu cầu giọng Anh–Anh hay Anh–Mỹ.'
          ),
          bullet(
            'Dữ liệu giáo án và bản ghi âm của tôi có an toàn không? ',
            'Mặc định bản ghi âm chỉ dùng chấm điểm ngay trong phiên, không tự động lưu lên máy chủ. Thầy/cô toàn quyền kiểm soát việc lưu trữ, chỉ gửi kèm đoạn ghi âm cho học sinh trợ giảng ở lỗi khó khi tự tay bấm nút và có thể gỡ âm thanh bất cứ lúc nào.'
          ),

          p(
            `Đơn vị thực hiện: Nhóm dự án PHY-ENGLISH – ${SCHOOL_NAME} (Cố vấn chuyên môn: ThS. Nguyễn Thị Huệ).`,
            {
              align: AlignmentType.CENTER,
              italics: true,
              size: 22,
              color: MUTED_COLOR,
              spaceBefore: 160,
              spaceAfter: 20,
            }
          ),
        ],
      },
    ],
  });
}

// ============================================================================
// 2. TỜ RƠI 1 TRANG A4 IN PHÁT TẠI GIAN HÀNG / GỬI GIÁO VIÊN (.docx)
// ============================================================================
export function buildOnePageLeafletDocument(): Document {
  const headerBanner = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: PRIMARY_HEX },
            margins: { top: 130, bottom: 130, left: 180, right: 180 },
            borders: NO_BORDERS,
            children: [
              p('SV_STARTUP LẦN THỨ IX · KHỐI THPT · KINH DOANH TẠO TÁC ĐỘNG XÃ HỘI', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 18,
                color: 'BAE6FD',
                spaceBefore: 0,
                spaceAfter: 35,
                line: 220,
              }),
              p(PROJECT_FULL_NAME, {
                align: AlignmentType.CENTER,
                bold: true,
                size: 25,
                color: 'FFFFFF',
                spaceBefore: 10,
                spaceAfter: 45,
                line: 255,
              }),
              p('“LUYỆN TRƯỚC KHI DẠY – TỰ TIN KHI ĐỨNG LỚP VẬT LÍ SONG NGỮ”', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 20,
                color: 'FDE68A',
                spaceBefore: 0,
                spaceAfter: 0,
                line: 220,
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const twoColMain = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          // Left Column: Problem + Value + Highlights
          new TableCell({
            width: { size: 48, type: WidthType.PERCENTAGE },
            margins: { top: 100, bottom: 100, left: 110, right: 110 },
            borders: THIN_BORDERS,
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'FFFFFF' },
            children: [
              p('1. VÌ SAO GIÁO VIÊN VẬT LÍ CẦN PHY-ENGLISH?', {
                align: AlignmentType.LEFT,
                bold: true,
                size: 21,
                color: PRIMARY_HEX,
                spaceBefore: 10,
                spaceAfter: 50,
                line: 230,
              }),
              p(
                '• Tốn 3–4 giờ tự dịch mỗi giáo án tiếng Việt sang tiếng Anh nhưng vẫn lo sai chuẩn thuật ngữ Vật lí.',
                { size: 20, spaceBefore: 10, spaceAfter: 35, line: 235 }
              ),
              p(
                '• Ngại đọc công thức, kí hiệu Hy Lạp (Δx, ω, Φ) và lúng túng khi học sinh bất ngờ hỏi bằng tiếng Anh.',
                { size: 20, spaceBefore: 10, spaceAfter: 35, line: 235 }
              ),
              p(
                '• Thiếu môi trường tập giảng thử an toàn, chi phí thấp trước khi bước vào lớp dạy song ngữ theo Kết luận 91-KL/TW.',
                { size: 20, spaceBefore: 10, spaceAfter: 70, line: 235 }
              ),

              p('2. ĐIỂM KHÁC BIỆT CHỈ CÓ Ở PHY-ENGLISH', {
                align: AlignmentType.LEFT,
                bold: true,
                size: 21,
                color: PRIMARY_HEX,
                spaceBefore: 40,
                spaceAfter: 50,
                line: 230,
              }),
              p(
                '✓ Thiết kế riêng cho GV không chuyên: Không ép giọng bản xứ, chấm nói trung thực theo thang 100 điểm minh bạch.',
                { size: 20, spaceBefore: 10, spaceAfter: 35, line: 235 }
              ),
              p(
                '✓ Chuẩn chương trình GDPT 2018: Tích hợp sẵn các giáo án ví dụ trải nghiệm thử & cơ chế tự sinh mô phỏng đồ thị Vật lí tương tác theo từng bài.',
                { size: 20, spaceBefore: 10, spaceAfter: 35, line: 235 }
              ),
              p(
                '✓ Kết hợp AI + Con người thật: Luyện nền cùng AI (24/7) + Tập giảng Zoom 1-1 cùng 5 học sinh THPT IELTS 7.0–8.0.',
                { size: 20, spaceBefore: 10, spaceAfter: 35, line: 235 }
              ),
              p(
                '✓ Rút ngắn thời gian soạn bài song ngữ xuống còn 45–60 phút/tiết, giữ nguyên chuyên môn Vật lí.',
                { size: 20, spaceBefore: 10, spaceAfter: 20, line: 235 }
              ),
            ],
          }),

          // Right Column: 5-Step Flow
          new TableCell({
            width: { size: 52, type: WidthType.PERCENTAGE },
            margins: { top: 100, bottom: 100, left: 110, right: 110 },
            borders: THIN_BORDERS,
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: ACCENT_BG },
            children: [
              p('3. QUY TRÌNH SỬ DỤNG CHỈ VỚI 5 BƯỚC ĐƠN GIẢN', {
                align: AlignmentType.LEFT,
                bold: true,
                size: 21,
                color: PRIMARY_HEX,
                spaceBefore: 10,
                spaceAfter: 55,
                line: 230,
              }),
              p(
                [
                  run('Bước 1 – Chọn bài dạy (1 phút): ', { bold: true, size: 20, color: PRIMARY_HEX }),
                  run('Mở giáo án ví dụ trải nghiệm thử lớp 10–11–12 hoặc tải file giáo án tiếng Việt (.docx/.pdf/.txt) của chính thầy/cô.', { size: 20 }),
                ],
                { spaceBefore: 15, spaceAfter: 45, line: 235 }
              ),
              p(
                [
                  run('Bước 2 – Nhận giáo án 2 cột (2 phút): ', { bold: true, size: 20, color: PRIMARY_HEX }),
                  run('Tự động tạo bảng Việt–Anh, lời giảng, bảng thuật ngữ IPA, cách đọc công thức & xuất ngay file Word.', { size: 20 }),
                ],
                { spaceBefore: 15, spaceAfter: 45, line: 235 }
              ),
              p(
                [
                  run('Bước 3 – Phòng luyện phản xạ (15 phút): ', { bold: true, size: 20, color: PRIMARY_HEX }),
                  run('Nghe mẫu, ghi âm từng câu ngắn nhận chấm điểm thật, kéo thả mô phỏng đồ thị, hỏi đáp HS AI & tra câu SOS.', { size: 20 }),
                ],
                { spaceBefore: 15, spaceAfter: 45, line: 235 }
              ),
              p(
                [
                  run('Bước 4 – Tập giảng Zoom 1-1 (30 phút): ', { bold: true, size: 20, color: PRIMARY_HEX }),
                  run('Gom lỗi vào Sổ tay lỗi sai và đặt lịch tập giảng thử cùng học sinh trợ giảng IELTS 7.0–8.0.', { size: 20 }),
                ],
                { spaceBefore: 15, spaceAfter: 45, line: 235 }
              ),
              p(
                [
                  run('Bước 5 – Tôi sắp lên lớp (5–15 phút): ', { bold: true, size: 20, color: PRIMARY_HEX }),
                  run('Ôn siêu tốc từ khóa + công thức + lỗi hay quên ngay trước giờ dạy và theo dõi biểu đồ tiến bộ.', { size: 20 }),
                ],
                { spaceBefore: 15, spaceAfter: 15, line: 235 }
              ),
            ],
          }),
        ],
      }),
    ],
  });

  const packagesTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          headerCell('GÓI FREE (0đ · Cộng đồng)', 33, 19),
          headerCell('GÓI PRO (249.000đ/năm · Dự kiến)', 33, 19),
          headerCell('ZOOM 80k/buổi · B2B 50k/TK/th', 34, 19),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(
            [
              '• Trải nghiệm thử giáo án ví dụ 10–12, chuyển đổi thử giáo án cá nhân & Kho cộng đồng.',
              '• Luyện phát âm, công thức KaTeX & Dịch nhanh SOS.',
              '• Tài trợ 10 suất Pro cho giáo viên vùng khó khăn của thành phố.',
            ],
            { widthPct: 33, size: 19 }
          ),
          bodyCell(
            [
              '• Tải không giới hạn giáo án cá nhân & xuất Word 2 cột.',
              '• Đầy đủ Lộ trình 5 khu vực Phòng luyện phản xạ khép kín + Sổ tay lỗi sai.',
              '• Giá phễu siêu mềm (~700đ/ngày) · Ôn siêu tốc trước giờ lên lớp.',
            ],
            { widthPct: 33, size: 19 }
          ),
          bodyCell(
            [
              '• PRO+ (179k/th): AI + 02 buổi Zoom 1-1 mức 80.000đ/buổi/người (chi học bổng HS 50k/buổi 30p).',
              '• B2B Trường học: 50.000đ/tài khoản/tháng (tổ 10 GV = 6tr/năm; Zoom nhóm thêm 50k/buổi/người).',
            ],
            { widthPct: 34, size: 19, fill: EMERALD_BG }
          ),
        ],
      }),
    ],
  });

  const footerBox = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F8FAFC' },
            margins: { top: 90, bottom: 90, left: 140, right: 140 },
            borders: PRIMARY_BOX_BORDERS,
            children: [
              p(
                [
                  run('TRẢI NGHIỆM TRỰC TIẾP NGAY TẠI: ', { bold: true, size: 20, color: PRIMARY_HEX }),
                  run(APP_URL, { bold: true, size: 19, color: TEXT_COLOR }),
                ],
                { align: AlignmentType.CENTER, spaceBefore: 10, spaceAfter: 35, line: 225 }
              ),
              p(
                `Đội thi: Phạm Nam Khánh · Nguyễn Nhã Thái An · Lê Minh Anh · Trần Hà Quang Minh · Lê Huy Phong | Cố vấn: ThS. Nguyễn Thị Huệ | ${SCHOOL_NAME}`,
                {
                  align: AlignmentType.CENTER,
                  italics: true,
                  size: 18,
                  color: MUTED_COLOR,
                  spaceBefore: 0,
                  spaceAfter: 0,
                  line: 220,
                }
              ),
            ],
          }),
        ],
      }),
    ],
  });

  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 720, bottom: 720, left: 820, right: 820 }, // ~1.25-1.45cm compact 1-page A4
          },
        },
        children: [
          headerBanner,
          p('', { spaceBefore: 40, spaceAfter: 30, line: 160 }),
          twoColMain,
          p('4. MÔ HÌNH DỊCH VỤ LINH HOẠT & CAM KẾT TÁC ĐỘNG XÃ HỘI', {
            align: AlignmentType.LEFT,
            bold: true,
            size: 21,
            color: PRIMARY_HEX,
            spaceBefore: 110,
            spaceAfter: 50,
            line: 230,
          }),
          packagesTable,
          p('', { spaceBefore: 50, spaceAfter: 30, line: 160 }),
          footerBox,
        ],
      },
    ],
  });
}

// ============================================================================
// 3. HỒ SƠ SẢN XUẤT VIDEO DỰ THI 02:55 – CHUẨN PHỤ LỤC 02 (.docx)
// (Bản sạch hoàn chỉnh: Xóa trùng lặp · Đủ Storyboard S1–S25 · Áp dụng 5 tối ưu)
// ============================================================================
export function buildVideoScriptPhuLuc02Document(): Document {
  const overviewTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          bodyCell(['Tên dự án'], { bold: true, fill: ACCENT_BG, widthPct: 26, size: 20 }),
          bodyCell([PROJECT_FULL_NAME], { bold: true, widthPct: 74, size: 20 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Chủ đề xuyên suốt'], { bold: true, fill: ACCENT_BG, widthPct: 26, size: 20 }),
          bodyCell(['Khi học trò đồng hành cùng thầy cô'], { widthPct: 74, size: 20 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Slogan'], { bold: true, fill: ACCENT_BG, widthPct: 26, size: 20 }),
          bodyCell([
            'Luyện trước khi dạy – Tự tin khi đứng lớp (cập nhật đồng bộ với Poster nếu nhóm chốt câu slogan mới).',
          ], { widthPct: 74, size: 20 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Đơn vị & Lĩnh vực'], { bold: true, fill: ACCENT_BG, widthPct: 26, size: 20 }),
          bodyCell([`${SCHOOL_NAME} · Khối THPT · Lĩnh vực: Kinh doanh tạo tác động xã hội`], {
            widthPct: 74,
            size: 20,
          }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Giáo viên hướng dẫn'], { bold: true, fill: ACCENT_BG, widthPct: 26, size: 20 }),
          bodyCell(['ThS. Nguyễn Thị Huệ (Cố vấn chuyên môn Vật lí)'], { widthPct: 74, size: 20 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Nhóm 05 học sinh'], { bold: true, fill: ACCENT_BG, widthPct: 26, size: 20 }),
          bodyCell([
            'Phạm Nam Khánh (IELTS 7.0 · HSG Lí), Nguyễn Nhã Thái An (IELTS 8.0), Lê Minh Anh (IELTS 7.5), Trần Hà Quang Minh (IELTS 7.5), Lê Huy Phong (IELTS 7.0 · SAT 1510).',
          ], { widthPct: 74, size: 20 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Thời lượng & Kỹ thuật'], { bold: true, fill: ACCENT_BG, widthPct: 26, size: 20 }),
          bodyCell([
            'Chuẩn 02 phút 55 giây (tuyệt đối ≤ 03:00) | 16:9 Full HD (1920 × 1080) | 30fps | MP4 (H.264) | Dung lượng ≤ 500 MB.',
          ], { widthPct: 74, size: 20 }),
        ],
      }),
    ],
  });

  const honestyNoticeBox = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: EMERALD_BG },
            margins: { top: 100, bottom: 100, left: 140, right: 140 },
            borders: PRIMARY_BOX_BORDERS,
            children: [
              p(
                [
                  run('NGUYÊN TẮC TRUNG THỰC DỮ LIỆU & KÊ KHAI AI (QĐ 3342/QĐ-BGDĐT): ', {
                    bold: true,
                    size: 20,
                    color: PRIMARY_HEX,
                  }),
                  run(
                    'Các chỉ số khảo sát và kết quả thử nghiệm thực tế được đánh dấu bằng nhãn [CẦN ĐIỀN SỐ LIỆU THẬT: X, Y%, A, B, T1→T2, C1→C2] để nhóm điền đúng từ bản thuyết minh, tuyệt đối không suy đoán hay phóng đại. Toàn bộ số liệu tài chính (hòa vốn Tháng 6, DT 68,3tr, thặng dư 19,8tr) ghi rõ là số liệu dự kiến năm đầu. Khung kết 04 giây cuối bắt buộc hiển thị Mã QR trải nghiệm App thật và dòng Kê khai minh bạch sử dụng AI.',
                    { size: 20 }
                  ),
                ],
                { spaceBefore: 10, spaceAfter: 10, line: 245 }
              ),
            ],
          }),
        ],
      }),
    ],
  });

  const scriptTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Phân đoạn & Giờ', 19, 20),
          headerCell('Lời thoại VO & Hội thoại hoàn chỉnh (Tốc độ chuẩn 135–145 từ/phút)', 81, 20),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Cảnh 1', '00:00 – 00:12', '(12 giây)', 'Mở đầu'], {
            bold: true,
            fill: ACCENT_BG,
            size: 19,
          }),
          bodyCell(
            [
              '(Âm thanh hiện trường 3 giây: tiếng bút ghi trên giấy, tiếng lật sách giáo khoa Vật lí, tiếng gõ bàn phím nhẹ).',
              'VO Nữ (Nguyễn Nhã Thái An, trầm ấm): "Sau mỗi tiết dạy, thầy cô vẫn miệt mài bên trang giáo án. Kiến thức Vật lí thì đã nằm lòng... nhưng khi chuyển sang giảng dạy song ngữ, rào cản lớn nhất không phải là chuyên môn."',
            ],
            { size: 19 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Cảnh 2', '00:12 – 00:30', '(18 giây)', 'Tính cấp thiết'], {
            bold: true,
            fill: ACCENT_BG,
            size: 19,
          }),
          bodyCell(
            [
              'VO Nam (Phạm Nam Khánh, rõ ràng, tự nhiên): "Bám sát Kết luận 91 của Bộ Chính trị về lộ trình đưa tiếng Anh thành ngôn ngữ thứ hai trong trường học, nhiều giáo viên Vật lí tâm huyết đang đứng trước áp lực kép: vừa chuẩn hóa thuật ngữ, cách đọc công thức, vừa thiếu công cụ tự luyện khép kín trước giờ lên lớp." (Mã QĐ 2371/QĐ-TTg & CV 8151/BGDĐT-ĐANN hiện tinh tế ở góc màn hình, không cần đọc thành tiếng).',
              'VO Nữ (Nguyễn Nhã Thái An): "Khảo sát thực tế của nhóm với [X] giáo viên Vật lí cho thấy [Y]% thầy cô gặp khó khăn khi chuẩn bị bài giảng song ngữ và mong muốn một môi trường thực hành an toàn, thực chiến."',
            ],
            { size: 19 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Cảnh 3', '00:30 – 00:45', '(15 giây)', 'Giới thiệu dự án'], {
            bold: true,
            fill: ACCENT_BG,
            size: 19,
          }),
          bodyCell(
            [
              'VO Nam (Phạm Nam Khánh, tăng năng lượng): "Từ chính trăn trở ấy, chúng em – nhóm học sinh Trường THPT Quang Trung – Đống Đa, Hà Nội – đã xây dựng PHY-ENGLISH: Hệ thống huấn luyện và hỗ trợ giáo viên giảng dạy Vật lí song ngữ bằng AI kết hợp học sinh trợ giảng."',
              'VO Nữ (Nguyễn Nhã Thái An, nhấn rõ): "PHY-ENGLISH – Luyện trước khi dạy, Tự tin khi đứng lớp."',
            ],
            { size: 19 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Cảnh 4', '00:45 – 01:25', '(40 giây)', 'Demo 04 cụm đắt giá'], {
            bold: true,
            fill: ACCENT_BG,
            size: 19,
          }),
          bodyCell(
            [
              '(Tập trung quay chậm, rõ nét 04 cụm tính năng cốt lõi – mỗi cụm 9–12 giây để BGK kịp đọc và cảm nhận sản phẩm chạy thật):',
              '• [00:45–00:55 · Cụm 1] VO Nam (Nam Khánh): "Đây là sản phẩm web đang vận hành thực tế của PHY-ENGLISH. Tại Xưởng giáo án song ngữ hai cột, thầy cô đối chiếu trực tiếp nội dung Việt – Anh kèm Hộp cảnh báo kiểm chứng để rà soát độ chuẩn xác kiến thức trước khi dùng."',
              '• [00:55–01:07 · Cụm 2] VO Nữ (Thái An): "Bước vào Phòng luyện phản xạ 5 khu vực khép kín, thầy cô luyện từ khóa, đọc công thức hai lớp với giọng đọc mẫu AI [chừa 2 giây nghe rõ âm thanh mẫu từ app], kết hợp mô phỏng đồ thị Vật lí tương tác tự sinh theo đúng giáo án thầy cô tải lên."',
              '• [01:07–01:16 · Cụm 3] VO Nam (Nam Khánh): "Trước giờ vào tiết, tính năng Ôn cấp tốc và Dịch nhanh SOS hỗ trợ tra cứu tức thì; mọi lỗi cần sửa tự động lưu vào Sổ tay lỗi sai và cập nhật trên Phiếu tiến bộ."',
              '• [01:16–01:25 · Cụm 4] VO Nữ (Thái An): "Và tại Góc trợ giảng, thầy cô đặt lịch tập giảng Zoom 1-1 trực tiếp cùng đội ngũ học sinh trợ giảng."',
            ],
            { size: 19 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Cảnh 5', '01:25 – 01:50', '(25 giây chuẩn)', 'Reverse Mentoring'], {
            bold: true,
            fill: EMERALD_BG,
            size: 19,
          }),
          bodyCell(
            [
              '• [01:25–01:29 · 4s] VO Nữ (Thái An, ấm áp): "Điểm khác biệt cốt lõi là mô hình Trợ giảng ngược – Khi học trò đồng hành cùng thầy cô."',
              '• [01:29–01:42 · 13s · Hội thoại tiếng Anh – Việt thu âm trực tiếp, phụ đề song ngữ]:',
              '  – Giáo viên Vật lí: "According to Newton’s Second Law, the acceleration of an object is directly proportional to the net force..." (khựng nhẹ ở từ "inversely")',
              '  – Lê Minh Anh (Trợ giảng phát âm, lễ phép, mỉm cười): "Dạ cô nhấn trọng âm vào âm tiết thứ hai ạ: in-VERSE-ly proportional to its mass."',
              '  – Giáo viên (đọc lại trôi chảy, tự tin): "...and inversely proportional to its mass. Cảm ơn em, phần thí nghiệm ở đây cô sẽ giữ cách dẫn dắt thực tế để các bạn dễ hiểu hơn."',
              '• [01:42–01:50 · 8s · Lồng clip Zoom thật của Trần Hà Quang Minh đặt câu hỏi phản xạ chạy nền B-roll + Infographic 3 vai trò]:',
              '  VO Nam (Nam Khánh, dứt khoát): "AI giúp tự luyện chủ động, học sinh hỗ trợ phát âm và phản xạ ngôn ngữ, còn thầy cô luôn làm chủ tuyệt đối tri thức Vật lí và nghiệp vụ sư phạm."',
            ],
            { size: 19, fill: EMERALD_BG }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Cảnh 6', '01:50 – 02:10', '(20 giây)', 'Minh chứng thực tế'], {
            bold: true,
            fill: ACCENT_BG,
            size: 19,
          }),
          bodyCell(
            [
              '• [01:50–02:04 · 14s] VO Nữ (Thái An): "Qua thử nghiệm thực tế với [A] giáo viên và [B] buổi tập giảng, thời gian chuẩn bị giáo án song ngữ giảm từ [T1] xuống còn [T2], mức độ tự tin trước giờ lên lớp tăng từ [C1] lên [C2]."',
              '• [02:04–02:10 · 6s] Giáo viên trải nghiệm (phỏng vấn trực tiếp, ghi rõ họ tên ở góc dưới): "[CHÈN 1 CÂU NHẬN XÉT THẬT ~12–15 TỪ CỦA GIÁO VIÊN ĐÃ TRẢI NGHIỆM]"',
            ],
            { size: 19 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Cảnh 7', '02:10 – 02:30', '(20 giây)', 'Kinh doanh & Tác động (Kinh tế–Xã hội–Môi trường)'], {
            bold: true,
            fill: ACCENT_BG,
            size: 19,
          }),
          bodyCell(
            [
              '(Infographic 04 hiện đủ bảng 4 gói giá FREE/PRO/PRO+/B2B, vốn 5tr, công suất 40 buổi/tháng, chương trình tài trợ 10 suất Pro cho GV vùng khó khăn của thành phố và biểu tượng giáo dục xanh giảm giấy in & di chuyển; VO chốt gọn đủ 3 trụ cột kinh tế – xã hội – môi trường theo Mục 3f Phụ lục 02):',
              '• [02:10–02:19 · 9s] VO Nam (Lê Huy Phong): "Dự án vận hành bền vững theo mô hình freemium – từ gói cá nhân 249 nghìn một năm đến gói trường học 50 nghìn một tài khoản mỗi tháng, giữ trần 40 buổi Zoom mỗi tháng để đảm bảo việc học của trợ giảng."',
              '• [02:19–02:30 · 11s] VO Nữ (Thái An): "Dự kiến hòa vốn vào tháng thứ 6, doanh thu năm đầu 68,3 triệu và thặng dư 19,8 triệu đồng; dành tài trợ 10 suất Pro miễn phí cho giáo viên vùng khó khăn của thành phố, đồng thời số hóa học liệu và tập giảng trực tuyến giúp giảm in ấn giấy và di chuyển."',
            ],
            { size: 19 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Cảnh 8', '02:30 – 02:45', '(15 giây)', 'Vai trò 5 thành viên & Mở rộng'], {
            bold: true,
            fill: ACCENT_BG,
            size: 19,
          }),
          bodyCell(
            [
              '(Bắt buộc thể hiện rõ vai trò, phần việc nổi bật của cả 05 thành viên bằng 5 thẻ tên Lower-third hiện tuần tự/song song trên hình theo Mục 3e Phụ lục 02 & hỗ trợ Phụ lục 06):',
              '• [02:30–02:39 · 9s] VO Nam (Nam Khánh): "Đứng sau PHY-ENGLISH là 5 học sinh THPT Quang Trung – Đống Đa với 5 lớp kiểm duyệt độc lập – từ kiến thức Vật lí, ngữ liệu 2 cột, phát âm IPA, phản xạ Zoom đến công thức SI và tài chính – dưới sự cố vấn chuyên môn của Thạc sĩ Nguyễn Thị Huệ."',
              '• [02:39–02:45 · 6s] VO Nữ (Thái An): "Từ môn Vật lí, chúng em hướng tới nhân rộng mạng lưới học sinh trợ giảng sang các môn Khoa học Tự nhiên trên cả nước."',
            ],
            { size: 19 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Cảnh 9', '02:45 – 02:55', '(10 giây)', 'Kết & Kê khai AI'], {
            bold: true,
            fill: EMERALD_BG,
            size: 19,
          }),
          bodyCell(
            [
              '• [02:45–02:51 · 6s] VO (Thái An & Nam Khánh, truyền cảm hứng): "Công nghệ không thay thế người thầy. Khi học trò đồng hành cùng thầy cô, mọi rào cản ngôn ngữ đều có thể vượt qua. PHY-ENGLISH – Luyện trước khi dạy, Tự tin khi đứng lớp!"',
              '• [02:51–02:55 · 4s cuối · End-screen tĩnh, nhạc nhỏ dần Fade out]: Hiển thị Logo PHY-ENGLISH + Mã QR trải nghiệm App thật + Nguyên văn khung Kê khai AI (điểm e khoản 2 Mục II Thể lệ – QĐ 3342/QĐ-BGDĐT): "Kê khai sử dụng AI: Dự án sử dụng công cụ AI hỗ trợ dựng nguyên mẫu web, giọng đọc mẫu và chấm luyện nói. 100% ý tưởng, ngữ liệu Vật lí 5 lớp kiểm duyệt, thử nghiệm thực tế và quay dựng video do 05 học sinh trực tiếp thực hiện dưới sự cố vấn của ThS. Nguyễn Thị Huệ."',
            ],
            { size: 19, fill: EMERALD_BG }
          ),
        ],
      }),
    ],
  });

  const storyboardRows: Array<[string, string, string, string]> = [
    [
      'S1 · 00:00–00:04',
      'Cận cảnh (CU) / Góc ngang / Tĩnh',
      'Tay giáo viên gạch chân thuật ngữ Vật lí trong sách, bên cạnh là laptop mở bản giáo án. Ánh sáng tự nhiên qua cửa sổ.',
      '(Không chữ – giữ khung hình sạch, giàu cảm xúc)',
    ],
    [
      'S2 · 00:04–00:08',
      'Trung cảnh (MS) / Góc 3/4 / Dolly nhẹ vào',
      'Giáo viên Vật lí ngồi bàn làm việc cuối buổi chiều, nét mặt tâm huyết, đang tra cứu cách đọc công thức tiếng Anh.',
      'Lower-third nhẹ: KHI HỌC TRÒ ĐỒNG HÀNH CÙNG THẦY CÔ',
    ],
    [
      'S3 · 00:08–00:12',
      'Cận cảnh màn hình / Qua vai (OTS)',
      'Giáo viên mở nhiều tab từ điển, tài liệu rời rạc, kiên trì ghi chú lên giáo án giấy.',
      '(Chuyển cảnh cắt mềm)',
    ],
    [
      'S4 · 00:12–00:18',
      'Toàn cảnh (WS) / Góc rộng / Pan chậm',
      'Sân trường & hành lang lớp học Trường THPT Quang Trung – Đống Đa giờ học, không khí nghiêm túc, hiện đại.',
      'Lộ trình tiếng Anh thành ngôn ngữ thứ 2 · KL 91-KL/TW · QĐ 2371 · CV 8151',
    ],
    [
      'S5 · 00:18–00:24',
      'Trung cảnh (MS) / Góc ngang / Tĩnh',
      'Giáo viên đứng bục giảng viết công thức Vật lí lên bảng; cắt nối sang cảnh giáo viên chuẩn bị bài.',
      'Áp lực kép: Chuẩn hóa thuật ngữ • Thiếu công cụ tự luyện',
    ],
    [
      'S6 · 00:24–00:30',
      'Đồ họa Infographic 01 nền sáng',
      'Biểu đồ tròn (Donut Chart) màu xanh ngọc hiển thị kết quả khảo sát thực tế trên nền trắng sạch.',
      'Khảo sát thực tế: [X] GV Vật lí • [Y]% gặp rào cản ngôn ngữ',
    ],
    [
      'S7 · 00:30–00:36',
      'Trung cảnh (MS) / Tracking nhẹ',
      '5 học sinh mặc đồng phục ngồi quây quần quanh laptop, vẽ sơ đồ quy trình trên giấy, trao đổi cùng ThS. Nguyễn Thị Huệ.',
      'Trường THPT Quang Trung – Đống Đa, Hà Nội',
    ],
    [
      'S8 · 00:36–00:41',
      'Cận cảnh (CU) / Góc cao nhẹ',
      'Cận cảnh tay học sinh kiểm tra giao diện thật của ứng dụng web PHY-ENGLISH đang chạy trên laptop.',
      'Logo PHY-ENGLISH · Hệ thống huấn luyện & hỗ trợ Vật lí song ngữ',
    ],
    [
      'S9 · 00:41–00:45',
      'Đồ họa Title Card / Zoom nhẹ',
      'Khung nhận diện Logo PHY-ENGLISH sáng rõ trên nền xanh dương đậm – xanh ngọc kèm Slogan.',
      'PHY-ENGLISH · Luyện trước khi dạy – Tự tin khi đứng lớp',
    ],
    [
      'S10 · 00:45–00:55',
      'Quay màn hình 1080p (Cụm 1 · 10s)',
      'Mở Xưởng giáo án song ngữ hai cột: cuộn xem đối chiếu Việt – Anh, bấm sửa 1 đoạn thật và rê chuột vào Hộp cảnh báo kiểm chứng.',
      'Cụm 1: Xưởng giáo án 2 cột & Hộp cảnh báo kiểm chứng',
    ],
    [
      'S11 · 00:55–01:02',
      'Quay màn hình 1080p (Cụm 2a · 7s)',
      'Mở Phòng luyện phản xạ 5 khu vực khép kín → bấm vào Khu 1b Đọc công thức 2 lớp (kèm chuẩn IPA) → bấm loa phát rõ giọng đọc mẫu AI trong 2 giây.',
      'Cụm 2: Phòng luyện 5 khu khép kín · Đọc công thức 2 lớp · Giọng AI mẫu',
    ],
    [
      'S12 · 01:02–01:07',
      'Quay màn hình ghép nhịp nhanh (Cụm 2b · 5s)',
      'Hiển thị mô phỏng Vật lí tương tác tự sinh & đồng bộ theo giáo án đang kéo thanh trượt trực tiếp (ví dụ Sự rơi tự do v–t/s–t, Vectơ lực, Đồ thị d–t, Con lắc lò xo, Cảm ứng điện từ và chế độ Tự sinh theo bài bất kỳ).',
      'Mô phỏng Vật lí tương tác tự sinh theo từng giáo án (kéo thanh trượt trực tiếp)',
    ],
    [
      'S13 · 01:07–01:16',
      'Quay màn hình 1080p (Cụm 3 · 9s)',
      'Mở Ôn cấp tốc trước giờ lên lớp & Dịch nhanh SOS (gõ 1 thuật ngữ hiện ngay tiếng Anh + IPA), cắt sang Sổ tay lỗi sai & Phiếu tiến bộ 100 điểm.',
      'Cụm 3: Ôn cấp tốc · Dịch nhanh SOS → Sổ tay lỗi sai & Phiếu tiến bộ',
    ],
    [
      'S14 · 01:16–01:25',
      'Quay màn hình 1080p (Cụm 4 · 9s)',
      'Mở Góc trợ giảng: hiển thị hồ sơ 5 học sinh trợ giảng IELTS 7.0–8.0 và thao tác bấm đặt lịch buổi tập giảng Zoom 1-1.',
      'Cụm 4: Góc trợ giảng · Đặt lịch tập giảng Zoom 1-1',
    ],
    [
      'S15 · 01:25–01:34',
      'Trung cảnh hai người (2-Shot) / Tĩnh',
      'Phòng học sáng tự nhiên: Giáo viên Vật lí ngồi cạnh Lê Minh Anh trước laptop mở PHY-ENGLISH. Cô đọc câu tiếng Anh Định luật II Newton và khựng nhẹ ở từ "inversely".',
      'TRỢ GIẢNG NGƯỢC (Reverse Mentoring) · Phụ đề song ngữ Anh – Việt',
    ],
    [
      'S16 · 01:34–01:42',
      'Cận cảnh luân phiên (OTS / Close-up)',
      'Lê Minh Anh lễ phép mỉm cười gợi ý nhấn trọng âm "in-VERSE-ly"; cắt sang cô giáo đọc lại trôi chảy, tự tin và chủ động trao đổi cách dẫn thí nghiệm.',
      'in-VERSE-ly proportional to its mass (Phụ đề song ngữ Anh – Việt)',
    ],
    [
      'S17 · 01:42–01:50',
      'Clip Zoom thật (B-roll 4s) → Infographic 02 (4s)',
      'Chạy nền buổi Zoom 1-1 thật Trần Hà Quang Minh đặt câu hỏi phản xạ cùng GV, chuyển mượt sang Infographic 3 vai trò (AI | Học sinh | Giáo viên).',
      'AI: Tự luyện 24/7 • Học sinh: Ngôn ngữ & phản xạ • Giáo viên: Làm chủ chuyên môn',
    ],
    [
      'S18 · 01:50–02:04',
      'Đồ họa Infographic 03 + B-roll thực tế',
      'Thanh so sánh Trước – Sau (Before/After Bar) thể hiện số GV thử nghiệm, số buổi tập giảng, thời gian chuẩn bị bài và mức độ tự tin.',
      'Thử nghiệm thực tế: [A] GV · [B] buổi · Soạn bài [T1]→[T2] · Tự tin [C1]→[C2]',
    ],
    [
      'S19 · 02:04–02:10',
      'Cận cảnh trung bình (MCU) / Ánh sáng tự nhiên',
      'Phỏng vấn trực tiếp 01 giáo viên Vật lí đã trải nghiệm app và buổi tập giảng Zoom, nói tự nhiên, chân thành trong 5–6 giây.',
      'Lower-third: Thầy/Cô [Họ tên thật] · GV Vật lí [Tên trường]',
    ],
    [
      'S20 · 02:10–02:16',
      'Đồ họa Infographic 04 – Khung 1',
      'Hiển thị 4 thẻ gói dịch vụ gọn gàng trên nền trắng: FREE (0đ), PRO (249k/năm), PRO+ (179k/tháng), Gói trường học (50k/TK/tháng).',
      'Mô hình Freemium: FREE 0đ · PRO 249k/năm · PRO+ 179k/th · B2B 50k/TK/th',
    ],
    [
      'S21 · 02:16–02:23',
      'Đồ họa Infographic 04 – Khung 2',
      '4 thẻ chỉ số tài chính dự kiến năm đầu (Vốn 5tr · Hòa vốn Tháng 6 · DT 68,3tr · Thặng dư 19,8tr) kèm thanh công suất trần 40 buổi/tháng (≤2 buổi/tuần/HS).',
      'Số liệu dự kiến Năm 1 · Trần 40 buổi Zoom/tháng (5 HS × 2b/tuần)',
    ],
    [
      'S22 · 02:23–02:30',
      'Đồ họa Infographic 04 – Khung 3',
      'Thẻ chương trình tài trợ 10 suất Pro miễn phí cho giáo viên vùng khó khăn của thành phố kèm icon Giáo dục xanh (giảm in ấn giấy giáo án & giảm di chuyển nhờ tập giảng trực tuyến).',
      'Xã hội: Tài trợ 10 suất Pro cho GV vùng khó khăn của thành phố · Môi trường: Số hóa giảm giấy in & di chuyển',
    ],
    [
      'S23 · 02:30–02:39',
      'Trung cảnh (MS) / Pan chậm ấm áp',
      'Cả 5 học sinh ngồi thảo luận cùng ThS. Nguyễn Thị Huệ đang góp ý chuyên môn Vật lí; hiện dải 5 thẻ vai trò nổi bật của từng thành viên phía dưới khung hình.',
      'Nam Khánh (Lí & Lộ trình 5 khu) · Thái An (Giáo án 2 cột) · Minh Anh (IPA) · Quang Minh (Zoom) · Huy Phong (SI & Tài chính) · GVHD: ThS. Nguyễn Thị Huệ',
    ],
    [
      'S24 · 02:39–02:45',
      'Toàn cảnh lớp học (WS) / Ánh sáng sáng',
      'Giáo viên Vật lí tự tin giảng bài song ngữ trên bảng, học sinh giơ tay phát biểu hào hứng; chuyển đồ họa định hướng mở rộng Hóa – Sinh (KHTN).',
      'Tầm nhìn: Mở rộng mạng lưới trợ giảng & nhân rộng sang các môn KHTN',
    ],
    [
      'S25 · 02:45–02:55',
      'Đội hình 5 HS (02:45–02:51) → End-screen tĩnh (02:51–02:55)',
      '5 học sinh đứng tự tin, mỉm cười giữa sân trường THPT Quang Trung – Đống Đa; cắt sang End-screen giữ tĩnh 04 giây cuối hiển thị đủ Logo, QR và nguyên văn Kê khai AI.',
      'Logo PHY-ENGLISH · Mã QR App thật · Kê khai AI (điểm e khoản 2 Mục II Thể lệ – QĐ 3342/QĐ-BGDĐT): AI hỗ trợ nguyên mẫu/giọng đọc/chấm âm; 100% nội dung Vật lí, kiểm duyệt 5 lớp & video do 5 HS thực hiện.',
    ],
  ];

  const storyboardTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Shot & Giờ', 16, 19),
          headerCell('Cỡ cảnh / Góc / Chuyển động', 20, 19),
          headerCell('Nội dung hình ảnh (Visual Action)', 38, 19),
          headerCell('Chữ trên màn hình (On-Screen Text)', 26, 19),
        ],
      }),
      ...storyboardRows.map(
        ([shot, framing, action, text], idx) =>
          new TableRow({
            children: [
              bodyCell([shot], {
                bold: true,
                fill: idx === 14 || idx === 15 || idx === 24 ? EMERALD_BG : ACCENT_BG,
                size: 18,
              }),
              bodyCell([framing], { size: 18 }),
              bodyCell([action], { size: 18 }),
              bodyCell([text], { size: 18 }),
            ],
          })
      ),
    ],
  });

  const crewTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Thành viên & Năng lực', 24, 19),
          headerCell('Vai trò chính trong Video', 24, 19),
          headerCell('Nhiệm vụ cụ thể (Thống nhất 100% · Không chồng chéo)', 52, 19),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Phạm Nam Khánh', 'Trưởng nhóm · IELTS 7.0 · HSG Vật lí'], {
            bold: true,
            fill: ACCENT_BG,
            size: 19,
          }),
          bodyCell(['Đạo diễn tổng thể, VO Nam chính & Đồng kiểm tra Lớp 1 (Kiến thức Lí)'], { size: 19 }),
          bodyCell([
            'Điều phối timeline chuẩn 02:55; cùng 4 bạn đồng kiểm tra giáo án song ngữ (phụ trách Lớp 1: kiến thức Vật lí & đối chiếu bản gốc); thu VO Nam chính; quay màn hình Phòng luyện phản xạ 5 khu vực khép kín & mô phỏng đồ thị Vật lí tự sinh theo bài; duyệt bản dựng cuối cùng ThS. Nguyễn Thị Huệ.',
          ], { size: 19 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Nguyễn Nhã Thái An', 'IELTS 8.0'], {
            bold: true,
            fill: ACCENT_BG,
            size: 19,
          }),
          bodyCell(['Biên kịch, VO Nữ chính & Đồng kiểm tra Lớp 2 (Ngữ pháp sư phạm)'], { size: 19 }),
          bodyCell([
            'Điền số liệu thật vào kịch bản; cùng 4 bạn đồng kiểm tra giáo án song ngữ (phụ trách Lớp 2: ngữ pháp sư phạm & căn dòng 2 cột); thu VO Nữ chính; quay màn hình Xưởng giáo án, Hộp cảnh báo, Giọng đọc AI, Ôn cấp tốc & Dịch nhanh SOS; soát chính tả phụ đề song ngữ.',
          ], { size: 19 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Lê Minh Anh', 'IELTS 7.5'], {
            bold: true,
            fill: ACCENT_BG,
            size: 19,
          }),
          bodyCell(['Trợ giảng Phát âm (Cảnh 5), Đồ họa Canva & Đồng kiểm tra Lớp 3 (IPA)'], { size: 19 }),
          bodyCell([
            'Lên hình chính Cảnh 5 (Reverse Mentoring) vai trợ giảng phát âm; cùng 4 bạn đồng kiểm tra giáo án song ngữ (phụ trách Lớp 3: thuật ngữ Vật lí & phiên âm IPA/trọng âm); quay màn hình Đọc công thức 2 lớp, Sổ tay lỗi sai & Phiếu tiến bộ; thiết kế 4 Infographic & End-screen.',
          ], { size: 19 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Trần Hà Quang Minh', 'IELTS 7.5'], {
            bold: true,
            fill: ACCENT_BG,
            size: 19,
          }),
          bodyCell(['Quay phim / Thu âm (DOP), Demo Zoom & Đồng kiểm tra Lớp 4 (Phản xạ)'], { size: 19 }),
          bodyCell([
            'Quay toàn bộ cảnh Full HD 16:9 với tripod & micro cài áo; cùng 4 bạn đồng kiểm tra giáo án song ngữ (phụ trách Lớp 4: câu lệnh lớp học, hỏi đáp phản xạ & câu SOS); lên hình B-roll Zoom 1-1 (S17); quay màn hình Góc trợ giảng & buổi Zoom 1-1 thật.',
          ], { size: 19 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Lê Huy Phong', 'IELTS 7.0 · SAT 1510'], {
            bold: true,
            fill: ACCENT_BG,
            size: 19,
          }),
          bodyCell(['Dữ liệu Minh chứng, Dựng phim & Đồng kiểm tra Lớp 5 (Công thức & Tổng hợp)'], { size: 19 }),
          bodyCell([
            'Kiểm soát 100% số liệu thật/dự kiến; cùng 4 bạn đồng kiểm tra giáo án song ngữ (phụ trách Lớp 5: cách đọc công thức, kí hiệu, đơn vị SI & tổng hợp Phiếu minh chứng sửa lỗi); thu VO phần tài chính (Cảnh 7); dựng hậu kỳ CapCut PC, trộn nhạc/SFX & xuất MP4 Full HD.',
          ], { size: 19 }),
        ],
      }),
    ],
  });

  const scheduleTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Giai đoạn', 16, 19),
          headerCell('Thời gian', 16, 19),
          headerCell('Đầu việc trọng tâm', 46, 19),
          headerCell('Phụ trách chính', 22, 19),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tiền kỳ'], { bold: true, fill: ACCENT_BG, size: 19 }),
          bodyCell(['Ngày 1'], { size: 19 }),
          bodyCell(['Điền đủ số liệu thật [X, Y%, A, B, T1→T2, C1→C2]; chốt slogan & kịch bản; xin lịch quay với GV; kiểm tra app chạy ổn định.'], { size: 19 }),
          bodyCell(['Nam Khánh, Thái An, Huy Phong'], { size: 19 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tư liệu số'], { bold: true, fill: ACCENT_BG, size: 19 }),
          bodyCell(['Ngày 2'], { size: 19 }),
          bodyCell(['Quay màn hình 04 cụm tính năng thật (1080p 60fps) theo đúng phân công; thiết kế 4 Infographic, Lower-third & End-screen (QR + Kê khai AI).'], { size: 19 }),
          bodyCell(['Cả 5 bạn (quay màn hình); Minh Anh & Huy Phong (đồ họa)'], { size: 19 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Quay buổi 1'], { bold: true, fill: ACCENT_BG, size: 19 }),
          bodyCell(['Ngày 3 (Chiều)'], { size: 19 }),
          bodyCell(['Quay Cảnh 1 (GV soạn bài ánh sáng chiều), Cảnh 5 (Reverse Mentoring trực tiếp & B-roll Zoom 1-1), Cảnh 6 (Phỏng vấn GV 5–6s).'], { size: 19 }),
          bodyCell(['Quang Minh (DOP), Nam Khánh, Minh Anh, Thái An'], { size: 19 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Quay buổi 2'], { bold: true, fill: ACCENT_BG, size: 19 }),
          bodyCell(['Ngày 4 (Sáng)'], { size: 19 }),
          bodyCell(['Quay Cảnh 2 (Sân trường), Cảnh 3 (Nhóm thảo luận cùng GVHD), Cảnh 8 (Đội ngũ & lớp học), Cảnh 9 (Đội hình 5 HS kết thúc).'], { size: 19 }),
          bodyCell(['Cả 5 thành viên & ThS. Nguyễn Thị Huệ'], { size: 19 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Thu âm & Dựng thô'], { bold: true, fill: ACCENT_BG, size: 19 }),
          bodyCell(['Ngày 5'], { size: 19 }),
          bodyCell(['Thu âm VO trong phòng kín yên tĩnh (chừa 1s đầu/cuối mỗi câu); dựng bản thô (Rough Cut) khóa chặt tổng thời lượng đúng 02:55.'], { size: 19 }),
          bodyCell(['Thái An, Nam Khánh, Huy Phong'], { size: 19 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Hậu kỳ'], { bold: true, fill: ACCENT_BG, size: 19 }),
          bodyCell(['Ngày 6'], { size: 19 }),
          bodyCell(['Chèn 4 Infographic & End-screen (QR + Kê khai AI), chỉnh màu tự nhiên, trộn nhạc nền/SFX đúng ngưỡng dB, hoàn thiện phụ đề Việt & song ngữ.'], { size: 19 }),
          bodyCell(['Huy Phong (dựng), Minh Anh (đồ họa), Thái An (phụ đề)'], { size: 19 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Kiểm duyệt'], { bold: true, fill: EMERALD_BG, size: 19 }),
          bodyCell(['Ngày 7'], { fill: EMERALD_BG, size: 19 }),
          bodyCell(['Chiếu thử cho ThS. Nguyễn Thị Huệ góp ý; chỉnh lỗi nhỏ; xuất MP4 Full HD 1080p và rà soát 12 mục Checklist trước khi nộp thi.'], { fill: EMERALD_BG, size: 19 }),
          bodyCell(['Cả nhóm & ThS. Nguyễn Thị Huệ'], { fill: EMERALD_BG, size: 19 }),
        ],
      }),
    ],
  });

  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 850, bottom: 850, left: 900, right: 900 },
          },
        },
        children: [
          p('HỒ SƠ SẢN XUẤT VIDEO DỰ THI SV_STARTUP LẦN THỨ IX (BẢN SẠCH HOÀN CHỈNH)', {
            align: AlignmentType.CENTER,
            bold: true,
            size: 27,
            color: PRIMARY_HEX,
            spaceBefore: 0,
            spaceAfter: 35,
          }),
          p('Chuẩn Phụ lục 02 – Quyết định 3342/QĐ-BGDĐT · Thời lượng chuẩn 02:55 · Đầy đủ Storyboard S1–S25', {
            align: AlignmentType.CENTER,
            italics: true,
            size: 20,
            color: MUTED_COLOR,
            spaceBefore: 0,
            spaceAfter: 90,
          }),

          overviewTable,
          p('', { spaceBefore: 40, spaceAfter: 20, line: 120 }),
          honestyNoticeBox,

          heading('1. KỊCH BẢN LỜI THOẠI HOÀN CHỈNH (09 PHÂN ĐOẠN · THỜI LƯỢNG CHUẨN 02:55)', 25),
          p(
            'Đan xen 2 giọng đọc chính (Thái An – giọng nữ ấm áp; Nam Khánh – giọng nam rõ ràng; Huy Phong bổ trợ phần tài chính). Đọc tự nhiên 135–145 từ/phút, chừa nhịp thở để hình ảnh và âm thanh hiện trường tự kể chuyện.',
            { italics: true, size: 19, color: MUTED_COLOR, spaceBefore: 0, spaceAfter: 65 }
          ),
          scriptTable,

          heading('2. STORYBOARD CHI TIẾT ĐẦY ĐỦ 25 CÚ MÁY (S1 – S25)', 25),
          p(
            'Tỉ lệ khung hình 16:9 | Độ phân giải 1920 × 1080 (Full HD) | 30fps (hoặc 24fps chuẩn tài liệu). Mọi cú máy điện thoại bắt buộc xoay ngang và đặt trên tripod.',
            { italics: true, size: 19, color: MUTED_COLOR, spaceBefore: 0, spaceAfter: 65 }
          ),
          storyboardTable,

          heading('3. HƯỚNG DẪN DIỄN XUẤT (ACTING DIRECTION)', 25),
          bullet(
            'Nguyên tắc tối thượng: ',
            'Tôn trọng tuyệt đối vị thế người thầy. Không diễn kịch, không phóng đại hay làm quá.'
          ),
          bullet(
            'Giáo viên Vật lí: ',
            'Cảnh 1 thể hiện sự tâm huyết, cầu toàn (tuyệt đối không tỏ ra yếu kém). Cảnh 5 lắng nghe học sinh góp ý phát âm cởi mở nhưng chủ động quyết định cách dẫn dắt sư phạm. Cảnh 8–9 tự tin, mỉm cười tương tác cùng học sinh.'
          ),
          bullet(
            'Học sinh trợ giảng (Minh Anh & Quang Minh): ',
            'Ngôn ngữ cơ thể lễ phép, khiêm tốn (gọi "Dạ cô/thầy..."), phát âm tiếng Anh rõ ràng, tự nhiên, tốc độ vừa phải.'
          ),
          bullet(
            'Đội hình 5 học sinh: ',
            'Mặc đồng phục Trường THPT Quang Trung – Đống Đa gọn gàng; khi thảo luận trao đổi thật với nhau thay vì nhìn chằm chằm vào ống kính; ở cảnh kết S25 đứng tự tin, ánh mắt tươi sáng.'
          ),

          heading('4. HƯỚNG DẪN THIẾT KẾ 04 TẤM INFOGRAPHIC & END-SCREEN', 25),
          p(
            'Bảng màu thống nhất: Xanh dương đậm #0F4C81 | Xanh ngọc #00A896 | Trắng #FFFFFF | Chữ chính #1E293B. Font không chân hỗ trợ tiếng Việt tốt: Be Vietnam Pro hoặc Plus Jakarta Sans.',
            { italics: true, size: 19, color: MUTED_COLOR, spaceBefore: 0, spaceAfter: 50 }
          ),
          bullet(
            'Infographic 01 – Khảo sát nhu cầu (S6 · 00:24–00:30 · Huy Phong dữ liệu, Minh Anh thiết kế): ',
            'Biểu đồ tròn (Donut Chart) xanh ngọc trên nền trắng, hiển thị tối đa 02 con số lớn [X] GV và [Y]%.'
          ),
          bullet(
            'Infographic 02 – 3 Vai trò Reverse Mentoring (S17 · 01:46–01:50 · Minh Anh & Thái An): ',
            '3 cột phẳng tối giản: AI (Tự luyện chủ động 24/7) | Học sinh (Ngôn ngữ & phản xạ) | Giáo viên (Chuyên môn Vật lí & sư phạm).'
          ),
          bullet(
            'Infographic 03 – Kiểm chứng thực tế Trước – Sau (S18 · 01:50–02:04 · Huy Phong & Nam Khánh): ',
            'Thanh so sánh Before/After thể hiện mức giảm thời gian chuẩn bị bài [T1]→[T2] và tăng độ tự tin [C1]→[C2].'
          ),
          bullet(
            'Infographic 04 – Mô hình kinh doanh & Tác động Kinh tế – Xã hội – Môi trường (S20–S22 · 02:10–02:30 · Huy Phong & Minh Anh): ',
            'Khung 1: 4 gói giá (FREE 0đ, PRO 249k/năm, PRO+ 179k/tháng, Trường học 50k/TK/tháng). Khung 2: Vốn 5tr, Hòa vốn Tháng 6, DT 68,3tr, Thặng dư 19,8tr, Trần 40 buổi/tháng (ghi chú rõ "Dự kiến năm đầu"). Khung 3: Thẻ tài trợ 10 suất Pro cho giáo viên vùng khó khăn của thành phố + 1 thẻ icon Môi trường xanh (số hóa giáo án giảm giấy in & tập giảng trực tuyến giảm di chuyển).'
          ),
          bullet(
            'Dải 5 thẻ vai trò thành viên (S23 · 02:30–02:39 · Minh Anh): ',
            'Thanh Lower-third gọn đẹp ở đáy khung hình (cách mép dưới 12%) nêu rõ phần việc nổi bật của cả 5 học sinh: Nam Khánh (Lí & Lộ trình 5 khu) | Thái An (Giáo án 2 cột & ngữ liệu) | Minh Anh (Thuật ngữ & IPA) | Quang Minh (Hỏi đáp & Zoom) | Huy Phong (Công thức SI, tài chính & minh chứng).'
          ),
          bullet(
            'End-screen bắt buộc (S25 · 02:51–02:55 · Minh Anh): ',
            'Logo PHY-ENGLISH + Slogan + Mã QR truy cập App công khai + Chép nguyên văn câu Kê khai AI chuẩn điểm e khoản 2 Mục II Thể lệ (QĐ 3342/QĐ-BGDĐT): "Kê khai sử dụng AI: Dự án sử dụng AI hỗ trợ dựng nguyên mẫu web, giọng đọc mẫu và chấm luyện nói. 100% ý tưởng, ngữ liệu Vật lí 5 lớp kiểm duyệt, thử nghiệm thực tế và quay dựng video do 05 học sinh trực tiếp thực hiện dưới sự cố vấn của ThS. Nguyễn Thị Huệ."'
          ),

          heading('5. DANH SÁCH QUAY MÀN HÌNH 04 CỤM TRỌNG TÂM (PHỦ ĐỦ 12 TÍNH NĂNG THẬT)', 25),
          p(
            'Cài đặt chung: 1920 × 1080, 60fps, ẩn thanh dấu trang (bookmarks bar), tắt thông báo máy tính, phóng to trình duyệt 110–125%. Mỗi thành viên quay đúng phân hệ mình phụ trách rồi gửi file gốc cho Lê Huy Phong dựng:',
            { italics: true, size: 19, color: MUTED_COLOR, spaceBefore: 0, spaceAfter: 50 }
          ),
          bullet(
            'Cụm 1 – Giáo án song ngữ & Kiểm chứng (Thái An): ',
            '(1) Xưởng giáo án song ngữ 2 cột (cuộn đối chiếu Việt–Anh, sửa thật 1 đoạn); (2) Hộp cảnh báo kiểm chứng (nhấp xem cảnh báo rà soát thuật ngữ).'
          ),
          bullet(
            'Cụm 2 – Phòng luyện giảng, Đọc công thức & Mô phỏng (Nam Khánh, Minh Anh, Thái An): ',
            '(3) Tổng quan Phòng luyện phản xạ 5 khu vực khép kín (Nam Khánh); (4) Đọc công thức 2 lớp kèm chuẩn IPA & nghe sửa lỗi GV (Minh Anh); (5) Bấm loa phát giọng đọc mẫu AI rõ 2 giây (Thái An); (6) Mô phỏng đồ thị Vật lí tương tác tự sinh theo giáo án kéo thanh trượt thật (Nam Khánh).'
          ),
          bullet(
            'Cụm 3 – Ôn cấp tốc, SOS & Theo dõi tiến bộ (Thái An, Minh Anh): ',
            '(7) Ôn cấp tốc trước giờ lên lớp & (8) Dịch nhanh SOS 15+ tình huống (Thái An); (9) Sổ tay lỗi sai & (10) Phiếu tiến bộ thang 100 điểm – 5 thành phần (Minh Anh).'
          ),
          bullet(
            'Cụm 4 – Đồng hành cùng Trợ giảng (Quang Minh): ',
            '(11) Góc trợ giảng & giao diện đặt lịch; (12) Màn hình buổi tập giảng Zoom 1-1 thật có chia sẻ PHY-ENGLISH & Hỏi đáp AI.'
          ),

          heading('6. NHẠC NỀN HỢP PHÁP, TRỘN ÂM (MIXING) & PHỤ ĐỀ SONG NGỮ', 25),
          bullet(
            'Nhạc nền bản quyền hợp pháp (Huy Phong chọn từ YouTube Audio Library / Pixabay / Mixkit): ',
            'Chia 4 chặng cảm xúc: 00:00–00:30 (Piano nhẹ lắng đọng) → 00:30–01:25 (Thêm nhịp hiện đại tươi sáng) → 01:25–01:50 (Hạ nhỏ nền ấm cho hội thoại tiếng Anh) → 01:50–02:55 (Đẩy cao trào truyền cảm hứng và Fade out 4s cuối).'
          ),
          bullet(
            'Thông số trộn âm (Huy Phong): ',
            'Giọng VO & hội thoại trực tiếp -6 dB đến -3 dB; Nhạc nền khi có thoại -22 dB đến -18 dB; SFX (tiếng bút giấy, click chuột, chuyển cảnh nhẹ) khoảng -18 dB.'
          ),
          bullet(
            'Phụ đề (Thái An kiểm duyệt): ',
            'Phụ đề tiếng Việt 100% đặt ở vùng an toàn cách mép dưới 10%. Riêng đoạn hội thoại tiếng Anh Cảnh 5 (01:29–01:42) hiển thị phụ đề song ngữ Anh – Việt.'
          ),

          heading('7. PHÂN CÔNG NHIỆM VỤ THỐNG NHẤT CHO 05 HỌC SINH', 25),
          crewTable,

          heading('8. LỊCH QUAY VÀ DỰNG VIDEO (KẾ HOẠCH 07 NGÀY)', 25),
          scheduleTable,

          heading('9. CHECKLIST 12 ĐIỂM BẮT BUỘC TRƯỚC KHI NỘP BÀI DỰ THI (PHỤ LỤC 02 & 05)', 25),
          bullet('☐ Thời lượng chuẩn 02:50 – 02:55: ', 'Tuyệt đối không vượt quá 03:00.'),
          bullet('☐ Kỹ thuật hình ảnh chuẩn: ', 'MP4 (H.264), Full HD 1920 × 1080 (≥ 720p), tỉ lệ 16:9, không có viền đen, dung lượng ≤ 500 MB.'),
          bullet('☐ Đủ 09 phân đoạn & 25 cú máy (S1–S25): ', 'Phần Reverse Mentoring đạt tròn 25 giây, không bị lố giờ.'),
          bullet('☐ Trình diễn sản phẩm thật rõ nét: ', '4 cụm trọng tâm phủ đủ 12 tính năng & mô phỏng Vật lí tự sinh theo bài đang chạy thật, không dùng ảnh giả lập (mockup).'),
          bullet('☐ Đủ 06 nội dung cốt lõi của Phụ lục 02: ', 'Có rõ vai trò/phần việc nổi bật của cả 05 thành viên (S23) và đủ 3 tác động Kinh tế – Xã hội – Môi trường (S20–S22).'),
          bullet('☐ 100% số liệu thực tế đã điền đủ: ', 'Không còn bất kỳ nhãn giữ chỗ [X], [Y]%, [A], [B], [T1]→[T2], [C1]→[C2] hay câu nhận xét mẫu nào.'),
          bullet('☐ Ghi chú minh bạch tài chính: ', 'Hòa vốn Tháng 6, DT 68,3tr, Thặng dư 19,8tr, Trần 40 buổi/tháng đều ghi rõ là số liệu dự kiến năm đầu.'),
          bullet('☐ Ngôn từ chuẩn mực khoa học: ', 'Không chứa từ khẳng định tuyệt đối thiếu đối chứng ("đầu tiên", "duy nhất", "tốt nhất").'),
          bullet('☐ Bản quyền & Văn bản đồng ý người chưa thành niên (khoản 1 Mục VI Thể lệ): ', 'Nhạc nền royalty-free, không dùng ảnh AI thay người thật/minh chứng thật; có văn bản đồng ý của cha, mẹ hoặc người giám hộ cho cả 05 học sinh chưa thành niên và sự đồng ý ghi hình của thầy cô tham gia.'),
          bullet('☐ End-screen chuẩn SV_STARTUP IX: ', '04 giây cuối (02:51–02:55) hiển thị rõ Mã QR link công khai (đã Publish) và nguyên văn Kê khai minh bạch sử dụng AI theo điểm e khoản 2 Mục II Thể lệ (QĐ 3342/QĐ-BGDĐT).'),
          bullet('☐ Chính tả & Phụ đề 100% chuẩn xác: ', 'Đủ phụ đề tiếng Việt, phụ đề song ngữ ở Cảnh 5; đúng tên trường, GVHD ThS. Nguyễn Thị Huệ và 5 thành viên.'),
          bullet('☐ Đúng hạn nộp Vòng Cơ sở (Phụ lục 05): ', 'Hoàn tất xuất bản video và nộp hồ sơ trực tuyến trên http://dean1665.vn trước 17h00 ngày 20/02/2027.'),

          heading('10. DANH SÁCH 03 HẠNG MỤC SỐ LIỆU & TƯ LIỆU THẬT NHÓM CẦN BỔ SUNG TRƯỚC NGÀY QUAY', 25),
          bullet(
            '1. Khảo sát nhu cầu (Cảnh 2 – S6): ',
            'Tổng số giáo viên Vật lí khảo sát [X] và tỷ lệ % gặp rào cản ngôn ngữ [Y]% (lấy đúng từ bản thuyết minh).'
          ),
          bullet(
            '2. Kết quả thử nghiệm & Câu nhận xét thật (Cảnh 6 – S18, S19): ',
            'Số GV trải nghiệm [A], số buổi tập giảng [B], thời gian soạn bài trước/sau [T1]→[T2], độ tự tin [C1]→[C2] kèm thang điểm, và 1 câu nhận xét thật ~12–15 từ có ghi họ tên GV.'
          ),
          bullet(
            '3. Bộ tư liệu nhận diện (cho Minh Anh & Huy Phong): ',
            'File PNG nền trong suốt của Logo PHY-ENGLISH, Logo Trường THPT Quang Trung – Đống Đa và ảnh Mã QR tải từ ứng dụng.'
          ),
        ],
      },
    ],
  });
}

// ============================================================================
// 4. GIÁO ÁN ZOOM 30 PHÚT CHO HỌC SINH TRỢ GIẢNG – BÀI: SỰ RƠI TỰ DO (VẬT LÍ 10)
// ============================================================================
export function buildZoomFreeFallPlanDocument(): Document {
  const bannerTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: PRIMARY_HEX },
            margins: { top: 140, bottom: 140, left: 180, right: 180 },
            borders: NO_BORDERS,
            children: [
              p('GIÁO ÁN ZOOM 30 PHÚT DÀNH CHO HỌC SINH TRỢ GIẢNG (REVERSE MENTORING)', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 28,
                color: 'FFFFFF',
                spaceBefore: 0,
                spaceAfter: 40,
              }),
              p('BÀI HỌC MẪU: SỰ RƠI TỰ DO (FREE FALL · VẬT LÍ 10 · CHƯƠNG TRÌNH GDPT 2018)', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 24,
                color: 'DBEAFE',
                spaceBefore: 0,
                spaceAfter: 30,
              }),
              p(`${PROJECT_FULL_NAME} · ${SCHOOL_NAME}`, {
                align: AlignmentType.CENTER,
                italics: true,
                size: 21,
                color: 'E2E8F0',
                spaceBefore: 0,
                spaceAfter: 0,
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const principleBox = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: EMERALD_BG },
            margins: { top: 110, bottom: 110, left: 150, right: 150 },
            borders: PRIMARY_BOX_BORDERS,
            children: [
              p('NGUYÊN TẮC VÀNG CỦA MÔ HÌNH TRỢ GIẢNG NGƯỢC (REVERSE MENTORING)', {
                align: AlignmentType.LEFT,
                bold: true,
                size: 23,
                color: EMERALD_HEX,
                spaceBefore: 0,
                spaceAfter: 40,
              }),
              p(
                'Học sinh trợ giảng KHÔNG dạy lại kiến thức Vật lí cho thầy/cô. Nhiệm vụ của học sinh là đồng hành hỗ trợ phát âm thuật ngữ, cách đọc công thức, ngữ điệu đứng lớp và luyện phản xạ hỏi – đáp bằng tiếng Anh. Mọi nội dung chuyên môn Vật lí và phương pháp sư phạm đều do thầy/cô quyết định.',
                { size: 23, spaceBefore: 0, spaceAfter: 0, line: 265 }
              ),
            ],
          }),
        ],
      }),
    ],
  });

  const timelineTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Phần & Thời gian', 18),
          headerCell('Hoạt động chính trên Zoom', 34),
          headerCell('Cách triển khai / Lời thoại mẫu cho học sinh trợ giảng', 48),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Phần 1', '(03 phút)'], { widthPct: 18, bold: true, fill: ACCENT_BG, align: AlignmentType.CENTER }),
          bodyCell(['Mở đầu & Chốt mục tiêu buổi luyện'], { widthPct: 34, bold: true }),
          bodyCell(
            [
              '"Em chào thầy/cô ạ! Hôm nay buổi Zoom 30 phút mình sẽ cùng luyện phần giảng tiếng Anh bài Free Fall (Sự rơi tự do). Thầy/cô muốn tập trung vào thí nghiệm ống Newton & định nghĩa, phần công thức, hay chạy cả bài ạ?"',
              'Thao tác: Chia sẻ màn hình Tab Giáo án 2 cột trên PHY-ENGLISH.',
            ],
            { widthPct: 48 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Phần 2', '(07 phút)'], { widthPct: 18, bold: true, fill: ACCENT_BG, align: AlignmentType.CENTER }),
          bodyCell(['Chỉnh phát âm 10 thuật ngữ lõi'], { widthPct: 34, bold: true }),
          bodyCell(
            [
              'Học sinh đọc mẫu 2 lần (1 lần chậm tách âm tiết, 1 lần tốc độ tự nhiên) → Thầy/cô lặp lại.',
              'Khen trước, chỉ chỉnh tối đa 1–2 lỗi âm cuối hoặc trọng âm quan trọng nhất (xem Bảng mục II).',
            ],
            { widthPct: 48 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Phần 3', '(05 phút)'], { widthPct: 18, bold: true, fill: ACCENT_BG, align: AlignmentType.CENTER }),
          bodyCell(['Luyện đọc 4 công thức & đơn vị Vật lí'], { widthPct: 34, bold: true }),
          bodyCell(
            [
              'Luyện phản xạ nói miệng khi viết bảng: g ≈ 9,8 m/s², v = gt, h = ½gt², v² = 2gh.',
              'Chú ý đọc dấu thập phân là "point" và m/s² là "meters per second squared".',
            ],
            { widthPct: 48 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Phần 4', '(08 phút)'], { widthPct: 18, bold: true, fill: ACCENT_BG, align: AlignmentType.CENTER }),
          bodyCell(['Thầy/cô tập giảng thử 3 phút & góp ý tích cực'], { widthPct: 34, bold: true }),
          bodyCell(
            [
              'Học sinh tắt micro, bấm giờ 3 phút để thầy/cô giảng liền mạch (không cắt ngang).',
              'Góp ý theo công thức 2 khen – 1 chỉnh (tối đa 3 từ) – 1 mẹo đứng lớp ngắn gọn.',
            ],
            { widthPct: 48 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Phần 5', '(05 phút)'], { widthPct: 18, bold: true, fill: ACCENT_BG, align: AlignmentType.CENTER }),
          bodyCell(['Đóng vai xử lí 2 quan niệm sai của học sinh'], { widthPct: 34, bold: true }),
          bodyCell(
            [
              'Học sinh đóng vai HS lớp 10 đặt 2 câu hỏi kinh điển (vật nặng rơi nhanh hơn; nhầm vận tốc không đổi với gia tốc không đổi) để thầy/cô phản xạ bằng tiếng Anh.',
            ],
            { widthPct: 48 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Phần 6', '(02 phút)'], { widthPct: 18, bold: true, fill: ACCENT_BG, align: AlignmentType.CENTER }),
          bodyCell(['Tổng kết & gửi Phiếu 3 dòng'], { widthPct: 34, bold: true }),
          bodyCell(
            [
              'Cảm ơn thầy/cô, dán Phiếu tổng kết 3 dòng (điểm tốt – 3 từ cần ôn – 1 mẹo ngắn) vào khung Chat Zoom trước khi kết thúc.',
            ],
            { widthPct: 48 }
          ),
        ],
      }),
    ],
  });

  const vocabRows: Array<[string, string, string, string, string]> = [
    ['1', 'Free fall', '/friː fɔːl/', 'Sự rơi tự do', 'Kéo dài /iː/ ở "free", tròn môi /ɔː/ ở "fall" (tránh đọc "phô").'],
    ['2', 'Gravity', '/ˈɡræv.ə.ti/', 'Trọng lực', 'Nhấn âm 1 GRA-vi-ty.'],
    ['3', 'Air resistance', '/eə rɪˈzɪs.təns/', 'Lực cản không khí', 'Nhấn âm 2 re-SIS-tance, giữ âm cuối /-s/.'],
    ['4', 'Vacuum', '/ˈvæk.juːm/', 'Chân không', 'Đọc "VÁC-kiu-ầm", không đọc "va-cum".'],
    ['5', 'Acceleration', '/əkˌsel.əˈreɪ.ʃən/', 'Gia tốc', 'Nhấn âm 4 ac-ce-le-RA-tion.'],
    ['6', 'Constant', '/ˈkɒn.stənt/', 'Không đổi / hằng số', 'Giữ rõ cụm /-st-/ và âm cuối /-t/.'],
    ['7', 'Velocity', '/vəˈlɒs.ə.ti/', 'Vận tốc', 'Nhấn âm 2 ve-LO-ci-ty.'],
    ['8', 'Feather', '/ˈfeð.ər/', 'Lông chim', 'Âm /ð/ đặt nhẹ đầu lưỡi giữa hai hàm răng.'],
    ['9', 'Simultaneously', '/ˌsɪm.əlˈteɪ.ni.əs.li/', 'Đồng thời / cùng lúc', 'Khi đứng lớp có thể thay bằng cụm dễ hơn: "at the same time".'],
    ['10', 'Vertically downwards', '/ˈvɜː.tɪ.kli ˈdaʊn.wədz/', 'Thẳng đứng hướng xuống', 'Nhấn VER-ti-cally và bật âm /-z/ cuối "downwards".'],
  ];

  const vocabTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('STT', 6),
          headerCell('Thuật ngữ', 20),
          headerCell('Phiên âm (IPA)', 22),
          headerCell('Nghĩa Vật lí', 18),
          headerCell('Lưu ý phát âm cho thầy/cô', 34),
        ],
      }),
      ...vocabRows.map((row, idx) =>
        new TableRow({
          children: [
            bodyCell([row[0]], { widthPct: 6, align: AlignmentType.CENTER, fill: idx % 2 === 1 ? ACCENT_BG : undefined }),
            bodyCell([row[1]], { widthPct: 20, bold: true, fill: idx % 2 === 1 ? ACCENT_BG : undefined }),
            bodyCell([row[2]], { widthPct: 22, fill: idx % 2 === 1 ? ACCENT_BG : undefined }),
            bodyCell([row[3]], { widthPct: 18, fill: idx % 2 === 1 ? ACCENT_BG : undefined }),
            bodyCell([row[4]], { widthPct: 34, fill: idx % 2 === 1 ? ACCENT_BG : undefined }),
          ],
        })
      ),
    ],
  });

  const roleplayTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Tình huống quan niệm sai', 24),
          headerCell('Câu hỏi của học sinh trợ giảng (đóng vai HS lớp 10)', 36),
          headerCell('Gợi ý phản hồi ngắn gọn cho thầy/cô', 40),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tình huống 1:', 'Vật nặng luôn rơi nhanh hơn vật nhẹ'], { widthPct: 24, bold: true, fill: ACCENT_BG }),
          bodyCell(
            ['"Teacher, I think a 5-kilogram iron ball always falls faster than a 1-kilogram ball because it is heavier. Is that true?"'],
            { widthPct: 36 }
          ),
          bodyCell(
            ['"That is a very good question! In the air, air resistance affects light objects more. But in a vacuum, with no air resistance, both balls have the same acceleration g, so they fall at the same rate."'],
            { widthPct: 40 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tình huống 2:', 'Nhầm vận tốc không đổi với gia tốc không đổi'], { widthPct: 24, bold: true, fill: ACCENT_BG }),
          bodyCell(['"Teacher, during free fall, is the velocity constant?"'], { widthPct: 36 }),
          bodyCell(
            ['"Careful! The acceleration g is constant, not the velocity. As the object falls, its velocity increases by about 9.8 meters per second every second."'],
            { widthPct: 40 }
          ),
        ],
      }),
    ],
  });

  const summaryBox = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: ACCENT_BG },
            margins: { top: 110, bottom: 110, left: 150, right: 150 },
            borders: PRIMARY_BOX_BORDERS,
            children: [
              p('MẪU PHIẾU TỔNG KẾT 3 DÒNG (DÁN VÀO KHUNG CHAT ZOOM CUỐI BUỔI)', {
                align: AlignmentType.LEFT,
                bold: true,
                size: 23,
                color: PRIMARY_HEX,
                spaceBefore: 0,
                spaceAfter: 50,
              }),
              p('TỔNG KẾT BUỔI ZOOM – BÀI: FREE FALL (SỰ RƠI TỰ DO)', { bold: true, size: 22, spaceAfter: 30 }),
              p('1. Điểm thầy/cô làm rất tốt: [VD: Ngữ điệu đặt câu hỏi mở đầu tự nhiên, đọc rõ công thức v = gt]', { size: 22, spaceAfter: 25 }),
              p('2. 03 từ cần ôn thêm 2 phút trước khi lên lớp: air resistance / vacuum / acceleration', { size: 22, spaceAfter: 25 }),
              p('3. Mẹo nhỏ đứng lớp: Dùng "at the same time" thay cho "simultaneously"; đọc m/s² là "meters per second squared".', { size: 22, spaceAfter: 0 }),
            ],
          }),
        ],
      }),
    ],
  });

  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1000, bottom: 1000, left: 1100, right: 1000 },
          },
        },
        children: [
          bannerTable,
          p('', { spaceBefore: 40, spaceAfter: 40 }),
          principleBox,

          heading('I. TIẾN TRÌNH BUỔI ZOOM 30 PHÚT', 26),
          timelineTable,

          heading('II. BẢNG 10 THUẬT NGỮ LÕI & LỖI PHÁT ÂM CẦN LƯU Ý', 26),
          vocabTable,

          heading('III. CÁCH ĐỌC 04 CÔNG THỨC & ĐƠN VỊ CHUẨN VẬT LÍ', 26),
          bullet('1. Gia tốc rơi tự do (g ≈ 9,8 m/s²): ', '"The acceleration due to gravity, g, is approximately nine point eight meters per second squared."'),
          bullet('2. Vận tốc tức thời (v = g · t): ', '"Velocity v equals g times t." (hoặc "v equals g multiplied by t").'),
          bullet('3. Quãng đường rơi (h = ½ g t²): ', '"The distance h equals one half g t squared." (hoặc "half g t squared").'),
          bullet('4. Hệ thức độc lập thời gian (v² = 2 g h): ', '"v squared equals two g h."'),

          heading('IV. KHUNG 05 CÂU GIẢNG MẪU (CHO PHẦN TẬP GIẢNG 3 PHÚT)', 26),
          bullet('1. Dẫn nhập: ', '"Good morning, class! If I drop a heavy book and a sheet of paper at the same height, which one hits the floor first?"'),
          bullet('2. Nêu vấn đề ống Newton: ', '"Why does the book fall faster? Is it because it is heavier, or because of air resistance?"'),
          bullet('3. Định nghĩa rơi tự do: ', '"In a vacuum, without air resistance, a feather and a hammer hit the ground at the same time. We call this motion free fall."'),
          bullet('4. Đặc điểm chuyển động: ', '"Free fall is a straight-line motion, vertically downwards, with constant acceleration g."'),
          bullet('5. Chốt công thức: ', '"When an object starts from rest, its velocity is v equals g t, and the distance fallen is h equals one half g t squared."'),

          heading('V. ĐÓNG VAI XỬ LÍ 02 QUAN NIỆM SAI CỦA HỌC SINH (05 PHÚT)', 26),
          roleplayTable,

          heading('VI. MẪU PHIẾU GỬI THẦY/CÔ SAU BUỔI ZOOM', 26),
          summaryBox,
          p(`Ứng dụng thực hành trực tuyến: ${APP_URL}`, {
            align: AlignmentType.CENTER,
            italics: true,
            size: 21,
            color: MUTED_COLOR,
            spaceBefore: 120,
            spaceAfter: 0,
          }),
        ],
      },
    ],
  });
}

// ============================================================================
// 5. MẪU PHIẾU ĐỒNG KIỂM TRA & NHẬT KÝ SỬA LỖI GIÁO ÁN SONG NGỮ (5 HỌC SINH)
// (Dùng cho 5 HS điền lỗi thực tế đã phát hiện/sửa và lưu làm Minh chứng SV_STARTUP IX)
// ============================================================================
export interface LessonReviewErrorRow {
  location: string;
  category: string;
  aiOriginal: string;
  issueReason: string;
  correctedText: string;
  reviewerName: string;
}

export interface LessonReviewEvidenceOptions {
  evidenceCode?: string;
  lessonTitle?: string;
  grade?: string;
  textbook?: string;
  teacherName?: string;
  schoolName?: string;
  reviewDate?: string;
  checkedReviewers?: string[];
  errors?: LessonReviewErrorRow[];
  generalNote?: string;
}

const FIVE_STUDENT_REVIEW_LAYERS = [
  {
    stt: '1',
    name: 'Phạm Nam Khánh',
    cred: 'IELTS 7.0 · HSG Vật lí',
    layer: 'Lớp 1: Kiến thức Vật lí & Đối chiếu bản gốc',
    scope:
      'Đối chiếu đủ hoạt động với giáo án gốc giáo viên gửi; kiểm tra độ chuẩn xác định luật, điều kiện áp dụng, vectơ & đồ thị.',
  },
  {
    stt: '2',
    name: 'Nguyễn Nhã Thái An',
    cred: 'IELTS 8.0',
    layer: 'Lớp 2: Ngữ pháp sư phạm & Bố cục 2 cột',
    scope:
      'Kiểm tra câu giảng tiếng Anh tự nhiên dễ nói cho giáo viên không chuyên, chuẩn ngữ pháp sư phạm và căn khớp 2 cột Việt–Anh.',
  },
  {
    stt: '3',
    name: 'Lê Minh Anh',
    cred: 'IELTS 7.5',
    layer: 'Lớp 3: Thuật ngữ Vật lí & Phiên âm IPA',
    scope:
      'Rà soát thuật ngữ Vật lí chuyên ngành, kiểm tra phiên âm IPA, trọng âm từ đa âm tiết, âm cuối & cặp từ dễ phát âm sai.',
  },
  {
    stt: '4',
    name: 'Trần Hà Quang Minh',
    cred: 'IELTS 7.5',
    layer: 'Lớp 4: Phản xạ lớp học & Tình huống hỏi đáp',
    scope:
      'Kiểm tra câu lệnh điều phối lớp học, bộ câu hỏi bất ngờ / quan niệm sai của học sinh và câu chữa cháy SOS đứng lớp.',
  },
  {
    stt: '5',
    name: 'Lê Huy Phong',
    cred: 'IELTS 7.0 · SAT 1510',
    layer: 'Lớp 5: Công thức, Kí hiệu, Đơn vị & Tổng soát',
    scope:
      'Kiểm tra cách đọc công thức hai lớp, kí hiệu Hy Lạp (Δ, ω, Φ), đơn vị SI và tổng hợp số lượng lỗi đã sửa làm minh chứng.',
  },
];

export const DEFAULT_FOUR_ASSIGNED_LESSONS: LessonReviewEvidenceOptions[] = [
  {
    evidenceCode: 'MC-GA-2026-01',
    lessonTitle: 'Bài 10: Sự rơi tự do (Free Fall · Giáo án tập giảng Zoom 1-1)',
    grade: '10',
    textbook: 'Kết nối tri thức với cuộc sống',
    teacherName: 'Tổ Vật lí – Trường THPT Quang Trung – Đống Đa',
    schoolName: SCHOOL_NAME,
  },
  {
    evidenceCode: 'MC-GA-2026-02',
    lessonTitle: 'Bài 13: Tổng hợp và phân tích lực. Cân bằng lực',
    grade: '10',
    textbook: 'Kết nối tri thức với cuộc sống',
    teacherName: 'Tổ Vật lí – Trường THPT Quang Trung – Đống Đa',
    schoolName: SCHOOL_NAME,
  },
  {
    evidenceCode: 'MC-GA-2026-03',
    lessonTitle: 'Bài 1–2: Dao động điều hòa và Các đại lượng đặc trưng',
    grade: '11',
    textbook: 'Kết nối tri thức với cuộc sống',
    teacherName: 'Tổ Vật lí – Trường THPT Quang Trung – Đống Đa',
    schoolName: SCHOOL_NAME,
  },
  {
    evidenceCode: 'MC-GA-2026-04',
    lessonTitle: 'Bài 16: Từ thông. Hiện tượng cảm ứng điện từ (Định luật Faraday & Lenz)',
    grade: '12',
    textbook: 'Kết nối tri thức với cuộc sống',
    teacherName: 'Tổ Vật lí – Trường THPT Quang Trung – Đống Đa',
    schoolName: SCHOOL_NAME,
  },
];

function buildSingleLessonEvidenceElements(
  options: LessonReviewEvidenceOptions = {},
  sheetBadge?: string
): (Paragraph | Table)[] {
  const realErrors = (options.errors || []).filter(
    (e) =>
      e.location.trim() ||
      e.aiOriginal.trim() ||
      e.issueReason.trim() ||
      e.correctedText.trim()
  );
  const hasPrefilledErrors = realErrors.length > 0;
  const checkedSet = new Set(options.checkedReviewers || []);

  const headerBanner = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: PRIMARY_HEX },
            margins: { top: 120, bottom: 120, left: 160, right: 160 },
            borders: NO_BORDERS,
            children: [
              p(
                sheetBadge
                  ? `SV_STARTUP LẦN THỨ IX · PHỤ LỤC MINH CHỨNG KIỂM DUYỆT · ${sheetBadge}`
                  : 'SV_STARTUP LẦN THỨ IX · PHỤ LỤC MINH CHỨNG KIỂM DUYỆT GIÁO ÁN SONG NGỮ',
                {
                  align: AlignmentType.CENTER,
                  bold: true,
                  size: 18,
                  color: 'BAE6FD',
                  spaceBefore: 0,
                  spaceAfter: 35,
                }
              ),
              p('PHIẾU ĐỒNG KIỂM TRA & NHẬT KÝ SỬA LỖI GIÁO ÁN SONG NGỮ (05 HỌC SINH)', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 25,
                color: 'FFFFFF',
                spaceBefore: 8,
                spaceAfter: 36,
              }),
              p(
                `${PROJECT_FULL_NAME} · ${SCHOOL_NAME} · Cố vấn chuyên môn: ThS. Nguyễn Thị Huệ`,
                {
                  align: AlignmentType.CENTER,
                  italics: true,
                  size: 18,
                  color: 'E0F2FE',
                  spaceBefore: 0,
                  spaceAfter: 0,
                }
              ),
            ],
          }),
        ],
      }),
    ],
  });

  const infoTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          bodyCell(['Mã phiếu minh chứng'], { bold: true, fill: ACCENT_BG, widthPct: 22, size: 19 }),
          bodyCell([options.evidenceCode?.trim() || 'MC-GA-2026-.......'], { widthPct: 28, size: 19 }),
          bodyCell(['Ngày kiểm tra'], { bold: true, fill: ACCENT_BG, widthPct: 20, size: 19 }),
          bodyCell([options.reviewDate?.trim() || '....../....../2026'], { widthPct: 30, size: 19 }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Tên bài học Vật lí'], { bold: true, fill: ACCENT_BG, widthPct: 22, size: 19 }),
          bodyCell([options.lessonTitle?.trim() || '...........................................................................'], {
            bold: Boolean(options.lessonTitle?.trim()),
            widthPct: 28,
            size: 19,
          }),
          bodyCell(['Khối lớp & Bộ SGK'], { bold: true, fill: ACCENT_BG, widthPct: 20, size: 19 }),
          bodyCell(
            [
              options.grade
                ? `Vật lí ${options.grade} · ${options.textbook || 'Kết nối tri thức'}`
                : 'Vật lí .... · ☐ KNTT  ☐ CTST  ☐ Cánh diều',
            ],
            { widthPct: 30, size: 19 }
          ),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Giáo viên gửi bản gốc'], { bold: true, fill: ACCENT_BG, widthPct: 22, size: 19 }),
          bodyCell([options.teacherName?.trim() || 'Thầy/Cô ................................................'], {
            widthPct: 28,
            size: 19,
          }),
          bodyCell(['Đơn vị / Trường THPT'], { bold: true, fill: ACCENT_BG, widthPct: 20, size: 19 }),
          bodyCell([options.schoolName?.trim() || 'THPT ........................................................'], {
            widthPct: 30,
            size: 19,
          }),
        ],
      }),
      new TableRow({
        children: [
          bodyCell(['Trạng thái sau soát lỗi'], { bold: true, fill: ACCENT_BG, widthPct: 22, size: 19 }),
          bodyCell(
            [
              hasPrefilledErrors
                ? '☑ Đã đồng kiểm tra 5 lớp & chỉnh sửa đạt chuẩn   ☐ Cần rà soát lại'
                : '☐ Đạt chuẩn bàn giao GV sau chỉnh sửa   ☐ Cần rà soát lại lần 2',
            ],
            { widthPct: 78, size: 19, fill: EMERALD_BG }
          ),
        ],
      }),
    ],
  });

  const countErrorsByStudent = (studentName: string) => {
    if (!hasPrefilledErrors) return '........ lỗi';
    const cnt = realErrors.filter((e) =>
      e.reviewerName.toLowerCase().includes(studentName.toLowerCase().split(' ').slice(-1)[0])
    ).length;
    return `${cnt} lỗi`;
  };

  const fiveStudentTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('STT', 6, 18),
          headerCell('Học sinh kiểm tra', 20, 18),
          headerCell('Lớp kiểm tra phụ trách', 23, 18),
          headerCell('Hạng mục rà soát bắt buộc', 31, 18),
          headerCell('Số lỗi sửa', 10, 18),
          headerCell('Ký xác nhận', 10, 18),
        ],
      }),
      ...FIVE_STUDENT_REVIEW_LAYERS.map((m) => {
        const isChecked = checkedSet.has(m.name);
        return new TableRow({
          children: [
            bodyCell([m.stt], { align: AlignmentType.CENTER, bold: true, fill: ACCENT_BG, size: 18 }),
            bodyCell([m.name, `(${m.cred})`], { bold: true, size: 18 }),
            bodyCell([m.layer], { bold: true, size: 18 }),
            bodyCell([m.scope], { size: 18 }),
            bodyCell([countErrorsByStudent(m.name)], { align: AlignmentType.CENTER, size: 18 }),
            bodyCell([isChecked ? '☑ Đã duyệt' : '☐ .........'], {
              align: AlignmentType.CENTER,
              size: 18,
              fill: isChecked ? EMERALD_BG : undefined,
            }),
          ],
        });
      }),
    ],
  });

  const sampleGuideRows: LessonReviewErrorRow[] = [
    {
      location: 'VD 1 (Mẫu): Hoạt động 3 – Định luật I Newton',
      category: 'Kiến thức Vật lí',
      aiOriginal: '"If net force is zero, the object always stays at rest."',
      issueReason:
        'Thiếu vế "hoặc chuyển động thẳng đều" theo đúng Định luật I Newton trong giáo án gốc.',
      correctedText:
        '"If the net force is zero, the object remains at rest or moves with constant velocity."',
      reviewerName: 'Phạm Nam Khánh',
    },
    {
      location: 'VD 2 (Mẫu): Bảng thuật ngữ & Công thức #2',
      category: 'IPA / Công thức',
      aiOriginal: 'inversely (/ɪnˈvɜːsli/ - nhấn âm 1); g = 9,8 m/s² đọc "meter per second two"',
      issueReason:
        'Sai trọng âm từ inversely (phải nhấn âm 2) và đọc sai đơn vị m/s² chuẩn Vật lí.',
      correctedText:
        'in-VERSE-ly (/ɪnˈvɜːrs.li/); đọc chuẩn: "nine point eight meters per second squared".',
      reviewerName: 'Lê Minh Anh & Lê Huy Phong',
    },
  ];

  const blankRowsCount = hasPrefilledErrors ? Math.max(4, 10 - realErrors.length) : 10;
  const blankRows: LessonReviewErrorRow[] = Array.from({ length: blankRowsCount }, () => ({
    location: '',
    category: '',
    aiOriginal: '',
    issueReason: '',
    correctedText: '',
    reviewerName: '',
  }));

  const errorLogTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('STT', 5, 17),
          headerCell('Vị trí / Mục trong giáo án', 13, 17),
          headerCell('Nhóm lỗi', 11, 17),
          headerCell('Bản nháp AI tạo (Trước khi sửa)', 21, 17),
          headerCell('Lỗi phát hiện & Lí do cần sửa', 18, 17),
          headerCell('Bản đã sửa chuẩn (Sau khi sửa)', 21, 17),
          headerCell('HS phát hiện & Sửa', 11, 17),
        ],
      }),
      ...(!hasPrefilledErrors
        ? sampleGuideRows.map(
            (row, idx) =>
              new TableRow({
                children: [
                  bodyCell([`M${idx + 1}`], {
                    align: AlignmentType.CENTER,
                    fill: 'F8FAFC',
                    size: 17,
                  }),
                  bodyCell([row.location], { fill: 'F8FAFC', size: 17 }),
                  bodyCell([row.category], { fill: 'F8FAFC', size: 17 }),
                  bodyCell([row.aiOriginal], { fill: 'F8FAFC', size: 17 }),
                  bodyCell([row.issueReason], { fill: 'F8FAFC', size: 17 }),
                  bodyCell([row.correctedText], { fill: 'F8FAFC', size: 17 }),
                  bodyCell([row.reviewerName], { fill: 'F8FAFC', size: 17 }),
                ],
              })
          )
        : []),
      ...realErrors.map(
        (row, idx) =>
          new TableRow({
            children: [
              bodyCell([String(idx + 1)], {
                align: AlignmentType.CENTER,
                bold: true,
                fill: ACCENT_BG,
                size: 17,
              }),
              bodyCell([row.location], { size: 17 }),
              bodyCell([row.category], { bold: true, size: 17 }),
              bodyCell([row.aiOriginal], { size: 17 }),
              bodyCell([row.issueReason], { size: 17 }),
              bodyCell([row.correctedText], { fill: EMERALD_BG, size: 17 }),
              bodyCell([row.reviewerName], { bold: true, size: 17 }),
            ],
          })
      ),
      ...blankRows.map(
        (_row, idx) =>
          new TableRow({
            children: [
              bodyCell([String(realErrors.length + idx + 1)], {
                align: AlignmentType.CENTER,
                size: 17,
              }),
              bodyCell(['', ''], { size: 17 }),
              bodyCell(['', ''], { size: 17 }),
              bodyCell(['', ''], { size: 17 }),
              bodyCell(['', ''], { size: 17 }),
              bodyCell(['', ''], { size: 17 }),
              bodyCell(['', ''], { size: 17 }),
            ],
          })
      ),
    ],
  });

  const summaryBox = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F8FAFC' },
            margins: { top: 100, bottom: 100, left: 140, right: 140 },
            borders: PRIMARY_BOX_BORDERS,
            children: [
              p(
                `• Tổng số lỗi đã phát hiện & khắc phục: ${
                  hasPrefilledErrors ? `${realErrors.length} lỗi thực tế` : '...... lỗi'
                }  (Kiến thức Lí: .... | Ngữ pháp/2 cột: .... | Thuật ngữ/IPA: .... | Phản xạ/SOS: .... | Công thức/Đơn vị: ....)`,
                { size: 19, spaceBefore: 10, spaceAfter: 45 }
              ),
              p(
                '• Tổng thời gian nhóm 05 học sinh hoàn tất đồng kiểm duyệt: .......... phút  |  Đã đối chiếu 100% giáo án gốc giáo viên gửi: ☐ Có',
                { size: 19, spaceBefore: 0, spaceAfter: 45 }
              ),
              p(
                `• Ghi chú tổng hợp / Nhận xét của Giáo viên Vật lí: ${
                  options.generalNote?.trim() ||
                  '........................................................................................................................................................................'
                }`,
                { size: 19, spaceBefore: 0, spaceAfter: 10 }
              ),
            ],
          }),
        ],
      }),
    ],
  });

  const signatureTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 33, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            margins: { top: 80, bottom: 40, left: 60, right: 60 },
            children: [
              p('ĐẠI DIỆN 05 HS ĐỒNG KIỂM TRA', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 19,
                color: PRIMARY_HEX,
                spaceAfter: 20,
              }),
              p('(Ký, ghi rõ họ tên)', {
                align: AlignmentType.CENTER,
                italics: true,
                size: 18,
                color: MUTED_COLOR,
                spaceAfter: 420,
              }),
              p('Phạm Nam Khánh', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 19,
                spaceAfter: 0,
              }),
            ],
          }),
          new TableCell({
            width: { size: 34, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            margins: { top: 80, bottom: 40, left: 60, right: 60 },
            children: [
              p('GIÁO VIÊN VẬT LÍ THẨM ĐỊNH', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 19,
                color: PRIMARY_HEX,
                spaceAfter: 20,
              }),
              p('(Xác nhận chuyên môn sau sửa)', {
                align: AlignmentType.CENTER,
                italics: true,
                size: 18,
                color: MUTED_COLOR,
                spaceAfter: 420,
              }),
              p(options.teacherName?.trim() || '..............................................', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 19,
                spaceAfter: 0,
              }),
            ],
          }),
          new TableCell({
            width: { size: 33, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            margins: { top: 80, bottom: 40, left: 60, right: 60 },
            children: [
              p('GIÁO VIÊN HƯỚNG DẪN DỰ ÁN', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 19,
                color: PRIMARY_HEX,
                spaceAfter: 20,
              }),
              p('(Giám sát chất lượng kiểm duyệt)', {
                align: AlignmentType.CENTER,
                italics: true,
                size: 18,
                color: MUTED_COLOR,
                spaceAfter: 420,
              }),
              p('ThS. Nguyễn Thị Huệ', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 19,
                spaceAfter: 0,
              }),
            ],
          }),
        ],
      }),
    ],
  });

  return [
    headerBanner,
    p('', { spaceBefore: 30, spaceAfter: 15, line: 120 }),

    heading('I. THÔNG TIN GIÁO ÁN SONG NGỮ ĐƯỢC KIỂM TRA', 23),
    infoTable,

    heading('II. PHÂN CÔNG 05 HỌC SINH CÙNG KIỂM TRA (QUY TRÌNH ĐỒNG KIỂM DUYỆT 5 LỚP)', 23),
    p(
      'Mỗi giáo án song ngữ do AI tạo nháp đều phải đi qua đủ 05 lớp kiểm tra của cả 05 học sinh trước khi gắn mác kiểm duyệt và gửi giáo viên thẩm định chuyên môn.',
      { italics: true, size: 18, color: MUTED_COLOR, spaceBefore: 0, spaceAfter: 45 }
    ),
    fiveStudentTable,

    heading('III. NHẬT KÝ PHÁT HIỆN & SỬA LỖI CHI TIẾT (LƯU LÀM MINH CHỨNG DỰ THI)', 23),
    p(
      hasPrefilledErrors
        ? 'Bảng dưới ghi nhận trực tiếp các lỗi bản nháp AI đã được 05 học sinh phát hiện và chỉnh sửa thực tế trên hệ thống PHY-ENGLISH (kèm dòng trống bổ sung nếu cần ghi thêm khi in giấy).'
        : 'Hai dòng đầu (M1, M2) là ví dụ hướng dẫn cách ghi minh chứng; học sinh xóa hoặc giữ làm mẫu và điền các lỗi thực tế phát hiện được từ dòng số 1 đến 10 (kèm ảnh chụp màn hình trước/sau nếu có).',
      { italics: true, size: 18, color: MUTED_COLOR, spaceBefore: 0, spaceAfter: 45 }
    ),
    errorLogTable,

    heading('IV. TỔNG HỢP CHỈ SỐ MINH CHỨNG & NHẬN XÉT GIÁO VIÊN', 23),
    summaryBox,

    heading('V. XÁC NHẬN 03 BÊN (LƯU HỒ SƠ MINH CHỨNG SV_STARTUP IX)', 23),
    signatureTable,
  ];
}

export function buildLessonReviewEvidenceDocument(
  options: LessonReviewEvidenceOptions = {}
): Document {
  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 750, bottom: 750, left: 800, right: 800 },
          },
        },
        children: buildSingleLessonEvidenceElements(options),
      },
    ],
  });
}

export function buildMultiLessonReviewPackDocument(
  lessonsInput?: LessonReviewEvidenceOptions[],
  assignedDate?: string
): Document {
  const lessons: LessonReviewEvidenceOptions[] =
    lessonsInput && lessonsInput.length > 0 ? lessonsInput : DEFAULT_FOUR_ASSIGNED_LESSONS;
  const totalLessons = lessons.length;
  const dateLabel = assignedDate?.trim() || '....../....../2026';

  const getCleanErrors = (lesson: LessonReviewEvidenceOptions) =>
    (lesson.errors || []).filter(
      (e) =>
        e.location.trim() ||
        e.aiOriginal.trim() ||
        e.issueReason.trim() ||
        e.correctedText.trim()
    );

  const totalLoggedErrors = lessons.reduce((sum, l) => sum + getCleanErrors(l).length, 0);

  const countStudentAcrossAll = (studentName: string) => {
    if (totalLoggedErrors === 0) return '........ lỗi';
    const lastWord = studentName.toLowerCase().split(' ').slice(-1)[0];
    let cnt = 0;
    for (const l of lessons) {
      for (const e of getCleanErrors(l)) {
        if (e.reviewerName.toLowerCase().includes(lastWord)) cnt += 1;
      }
    }
    return `${cnt} lỗi`;
  };

  const coverBanner = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: PRIMARY_HEX },
            margins: { top: 150, bottom: 150, left: 180, right: 180 },
            borders: NO_BORDERS,
            children: [
              p('SV_STARTUP LẦN THỨ IX · BỘ HỒ SƠ GIAO VIỆC & MINH CHỨNG KIỂM DUYỆT SONG NGỮ', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 18,
                color: 'BAE6FD',
                spaceBefore: 0,
                spaceAfter: 40,
              }),
              p(
                `GIAO VIỆC 05 HỌC SINH ĐỒNG KIỂM TRA CẢ ${String(totalLessons).padStart(2, '0')} BÀI GIÁO ÁN SONG NGỮ`,
                {
                  align: AlignmentType.CENTER,
                  bold: true,
                  size: 27,
                  color: 'FFFFFF',
                  spaceBefore: 10,
                  spaceAfter: 45,
                }
              ),
              p(
                `${PROJECT_FULL_NAME} · ${SCHOOL_NAME} · GVHD: ThS. Nguyễn Thị Huệ · Ngày giao: ${dateLabel}`,
                {
                  align: AlignmentType.CENTER,
                  italics: true,
                  size: 19,
                  color: 'E0F2FE',
                  spaceBefore: 0,
                  spaceAfter: 0,
                }
              ),
            ],
          }),
        ],
      }),
    ],
  });

  const lessonsIndexTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Bài', 7, 18),
          headerCell('Mã phiếu', 16, 18),
          headerCell('Tên bài học Vật lí được giao đồng kiểm tra', 37, 18),
          headerCell('Khối lớp', 11, 18),
          headerCell('Số lỗi sửa', 13, 18),
          headerCell('Trạng thái', 16, 18),
        ],
      }),
      ...lessons.map((lesson, idx) => {
        const errs = getCleanErrors(lesson);
        const code =
          lesson.evidenceCode?.trim() ||
          `MC-GA-2026-${String(idx + 1).padStart(2, '0')}`;
        const checkedCnt = (lesson.checkedReviewers || []).length;
        return new TableRow({
          children: [
            bodyCell([`0${idx + 1}`], {
              align: AlignmentType.CENTER,
              bold: true,
              fill: ACCENT_BG,
              size: 18,
            }),
            bodyCell([code], { align: AlignmentType.CENTER, bold: true, size: 18 }),
            bodyCell([lesson.lessonTitle?.trim() || `Bài giáo án số ${idx + 1}`], {
              bold: true,
              size: 18,
            }),
            bodyCell([lesson.grade ? `Vật lí ${lesson.grade}` : 'Vật lí THPT'], {
              align: AlignmentType.CENTER,
              size: 18,
            }),
            bodyCell([errs.length > 0 ? `${errs.length} lỗi` : '....... lỗi'], {
              align: AlignmentType.CENTER,
              size: 18,
              fill: errs.length > 0 ? EMERALD_BG : undefined,
            }),
            bodyCell(
              [
                checkedCnt === 5 && errs.length > 0
                  ? '☑ Đủ 5/5 HS duyệt'
                  : '☐ Đang rà soát 5 lớp',
              ],
              { align: AlignmentType.CENTER, size: 18 }
            ),
          ],
        });
      }),
    ],
  });

  const overallCrewTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('STT', 6, 18),
          headerCell('Học sinh nhận việc', 21, 18),
          headerCell('Lớp kiểm tra phụ trách (áp dụng cho cả 04 bài)', 26, 18),
          headerCell('Đầu việc bắt buộc trên từng bài', 27, 18),
          headerCell('Tổng lỗi sửa', 10, 18),
          headerCell('Ký nhận việc', 10, 18),
        ],
      }),
      ...FIVE_STUDENT_REVIEW_LAYERS.map((m) =>
        new TableRow({
          children: [
            bodyCell([m.stt], {
              align: AlignmentType.CENTER,
              bold: true,
              fill: ACCENT_BG,
              size: 18,
            }),
            bodyCell([m.name, `(${m.cred})`], { bold: true, size: 18 }),
            bodyCell([m.layer], { bold: true, size: 18 }),
            bodyCell([m.scope], { size: 18 }),
            bodyCell([countStudentAcrossAll(m.name)], { align: AlignmentType.CENTER, size: 18 }),
            bodyCell(['☐ Đã nhận'], { align: AlignmentType.CENTER, size: 18 }),
          ],
        })
      ),
    ],
  });

  const overallSummaryBox = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F8FAFC' },
            margins: { top: 100, bottom: 100, left: 140, right: 140 },
            borders: PRIMARY_BOX_BORDERS,
            children: [
              p(
                `• Phạm vi giao việc: Cả ${totalLessons} bài giáo án song ngữ đều được giao cho đủ 05 học sinh đồng kiểm tra chéo theo 5 lớp chuyên môn (không chia lẻ từng bạn một bài để đảm bảo mọi bài đều đạt chuẩn cả Vật lí, Ngữ pháp 2 cột, Thuật ngữ/IPA, Phản xạ lớp học và Công thức/SI).`,
                { size: 19, spaceBefore: 10, spaceAfter: 45 }
              ),
              p(
                `• Tổng số lỗi bản nháp AI đã phát hiện & sửa toàn đợt (${totalLessons} bài): ${
                  totalLoggedErrors > 0 ? `${totalLoggedErrors} lỗi thực tế đã ghi nhận` : '.......... lỗi (tổng hợp sau khi hoàn tất cả 4 phiếu chi tiết bên dưới)'
                }.`,
                { size: 19, spaceBefore: 0, spaceAfter: 45 }
              ),
              p(
                '• Quy cách lưu minh chứng SV_STARTUP IX: Học sinh điền đủ các lỗi phát hiện & bản sửa chuẩn vào từng Phiếu chi tiết phía sau, chụp ảnh màn hình trước/sau khi sửa trên PHY-ENGLISH và xin chữ ký xác nhận của Giáo viên Vật lí & GVHD ThS. Nguyễn Thị Huệ.',
                { size: 19, spaceBefore: 0, spaceAfter: 10 }
              ),
            ],
          }),
        ],
      }),
    ],
  });

  const overallSignTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 33, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            margins: { top: 80, bottom: 40, left: 60, right: 60 },
            children: [
              p('TRƯỞNG NHÓM NHẬN VIỆC (05 HS)', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 19,
                color: PRIMARY_HEX,
                spaceAfter: 20,
              }),
              p('(Điều phối 5 HS kiểm tra đủ 04 bài)', {
                align: AlignmentType.CENTER,
                italics: true,
                size: 18,
                color: MUTED_COLOR,
                spaceAfter: 380,
              }),
              p('Phạm Nam Khánh', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 19,
                spaceAfter: 0,
              }),
            ],
          }),
          new TableCell({
            width: { size: 34, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            margins: { top: 80, bottom: 40, left: 60, right: 60 },
            children: [
              p('GIÁO VIÊN GIAO VIỆC & THẨM ĐỊNH', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 19,
                color: PRIMARY_HEX,
                spaceAfter: 20,
              }),
              p('(Giao bài & xác nhận nghiệm thu)', {
                align: AlignmentType.CENTER,
                italics: true,
                size: 18,
                color: MUTED_COLOR,
                spaceAfter: 380,
              }),
              p('..............................................', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 19,
                spaceAfter: 0,
              }),
            ],
          }),
          new TableCell({
            width: { size: 33, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            margins: { top: 80, bottom: 40, left: 60, right: 60 },
            children: [
              p('GIÁO VIÊN HƯỚNG DẪN DỰ ÁN', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 19,
                color: PRIMARY_HEX,
                spaceAfter: 20,
              }),
              p('(Phê duyệt bộ minh chứng cả 04 bài)', {
                align: AlignmentType.CENTER,
                italics: true,
                size: 18,
                color: MUTED_COLOR,
                spaceAfter: 380,
              }),
              p('ThS. Nguyễn Thị Huệ', {
                align: AlignmentType.CENTER,
                bold: true,
                size: 19,
                spaceAfter: 0,
              }),
            ],
          }),
        ],
      }),
    ],
  });

  const children: (Paragraph | Table)[] = [
    coverBanner,
    p('', { spaceBefore: 35, spaceAfter: 15, line: 120 }),
    heading(`I. DANH MỤC CẢ ${String(totalLessons).padStart(2, '0')} BÀI GIÁO ÁN SONG NGỮ ĐƯỢC GIAO KIỂM TRA`, 24),
    lessonsIndexTable,
    heading('II. PHÂN CÔNG 05 HỌC SINH CÙNG KIỂM TRA CẢ 04 BÀI (MỖI BẠN 01 LỚP CHUYÊN SÂU)', 24),
    overallCrewTable,
    heading('III. QUY CÁCH TỔNG HỢP & NGHIỆM THU MINH CHỨNG TOÀN ĐỢT', 24),
    overallSummaryBox,
    heading('IV. XÁC NHẬN GIAO VIỆC & NGHIỆM THU BỘ HỒ SƠ', 24),
    overallSignTable,
  ];

  lessons.forEach((lesson, idx) => {
    children.push(new Paragraph({ children: [new PageBreak()] }));
    const sheetOpts: LessonReviewEvidenceOptions = {
      ...lesson,
      evidenceCode:
        lesson.evidenceCode?.trim() ||
        `MC-GA-2026-${String(idx + 1).padStart(2, '0')}`,
      reviewDate: lesson.reviewDate?.trim() || dateLabel,
      schoolName: lesson.schoolName?.trim() || SCHOOL_NAME,
    };
    children.push(
      ...buildSingleLessonEvidenceElements(
        sheetOpts,
        `BÀI ${idx + 1}/${totalLessons}`
      )
    );
  });

  return new Document({
    sections: [
      {
        properties: {
          page: {
            margin: { top: 750, bottom: 750, left: 800, right: 800 },
          },
        },
        children,
      },
    ],
  });
}


