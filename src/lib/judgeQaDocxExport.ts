import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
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
const ACCENT_HEX = '0F766E';
const DARK_HEX = '111827';
const MUTED_HEX = '475569';
const BORDER_HEX = 'CBD5E1';
const LIGHT_SHADE = 'F1F5F9';
const QUOTE_BG = 'F0F9FF';
const WARN_BG = 'FFFBEB';
const WARN_BORDER = 'D97706';

const A4_PAGE_SIZE = { width: 11906, height: 16838 };
const PAGE_MARGINS = { top: 850, bottom: 850, left: 1150, right: 850 };

const THIN_BORDERS = {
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
    size: opts?.size ?? 25,
    bold: opts?.bold,
    italics: opts?.italics,
    color: opts?.color ?? DARK_HEX,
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
            size: opts?.size ?? 25,
            color: opts?.color,
          }),
        ]
      : content;

  return new Paragraph({
    alignment: opts?.align ?? AlignmentType.JUSTIFIED,
    spacing: {
      before: opts?.spaceBefore ?? 22,
      after: opts?.spaceAfter ?? 48,
      line: opts?.line ?? 255,
    },
    keepNext: opts?.keepNext,
    children,
  });
}

function bullet(leadBold: string, body: string, size = 24): Paragraph {
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { before: 14, after: 34, line: 250 },
    indent: { left: 260, hanging: 160 },
    children: [
      run('• ', { bold: true, size, color: PRIMARY_HEX }),
      run(leadBold, { bold: true, size }),
      run(body, { size }),
    ],
  });
}

function sectionTitle(text: string, pageBreakBefore = false): Paragraph {
  return new Paragraph({
    pageBreakBefore,
    spacing: { before: pageBreakBefore ? 0 : 120, after: 55 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 10, color: PRIMARY_HEX } },
    keepNext: true,
    children: [run(text, { bold: true, size: 28, color: PRIMARY_HEX })],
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
  lines: string[],
  opts?: {
    align?: (typeof AlignmentType)[keyof typeof AlignmentType];
    bold?: boolean;
    size?: number;
    shadeFill?: string;
    color?: string;
  }
): TableCell {
  const fontSize = opts?.size ?? 22;
  return new TableCell({
    shading: opts?.shadeFill
      ? { type: ShadingType.CLEAR, fill: opts.shadeFill, color: 'auto' }
      : undefined,
    verticalAlign: VerticalAlign.TOP,
    margins: { top: 40, bottom: 40, left: 65, right: 65 },
    borders: THIN_BORDERS,
    children: lines.map(
      (line) =>
        new Paragraph({
          alignment: opts?.align ?? AlignmentType.LEFT,
          spacing: { before: 6, after: 12, line: 225 },
          children: [run(line, { bold: opts?.bold, size: fontSize, color: opts?.color })],
        })
    ),
  });
}

interface QaScenario {
  number: string;
  topic: string;
  question: string;
  judgeIntent: string;
  speaker: string;
  answer: string;
  avoid: string;
}

function scenarioCard(item: QaScenario): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, fill: PRIMARY_HEX, color: 'auto' },
            margins: { top: 45, bottom: 45, left: 95, right: 95 },
            borders: THIN_BORDERS,
            children: [
              new Paragraph({
                spacing: { before: 4, after: 4, line: 225 },
                children: [
                  run(`TÌNH HUỐNG ${item.number}: `, { bold: true, size: 23, color: 'FDE68A' }),
                  run(item.topic.toUpperCase(), { bold: true, size: 23, color: 'FFFFFF' }),
                ],
              }),
            ],
          }),
        ],
      }),
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, fill: 'FFFFFF', color: 'auto' },
            margins: { top: 65, bottom: 65, left: 95, right: 95 },
            borders: THIN_BORDERS,
            children: [
              p(
                [
                  run('Câu hỏi Giám khảo: ', { bold: true, size: 23, color: PRIMARY_HEX }),
                  run(`“${item.question}”`, { bold: true, italics: true, size: 23 }),
                ],
                { spaceBefore: 6, spaceAfter: 24 }
              ),
              p(
                [
                  run('Ý đồ chấm điểm: ', { bold: true, size: 22, color: MUTED_HEX }),
                  run(item.judgeIntent, { size: 22, color: MUTED_HEX }),
                  run('   |   Người nhận micro: ', { bold: true, size: 22, color: ACCENT_HEX }),
                  run(item.speaker, { bold: true, size: 22, color: ACCENT_HEX }),
                ],
                { spaceBefore: 4, spaceAfter: 28 }
              ),
              new Paragraph({
                alignment: AlignmentType.JUSTIFIED,
                shading: { type: ShadingType.CLEAR, fill: QUOTE_BG, color: 'auto' },
                border: {
                  left: { style: BorderStyle.SINGLE, size: 16, color: PRIMARY_HEX, space: 6 },
                },
                indent: { left: 80, right: 40 },
                spacing: { before: 20, after: 28, line: 245 },
                children: [
                  run('Gợi ý trả lời (30–45 giây): ', { bold: true, size: 23, color: PRIMARY_HEX }),
                  run(`“${item.answer}”`, { size: 23 }),
                ],
              }),
              p(
                [
                  run('Lưu ý nên tránh: ', { bold: true, size: 21, color: WARN_BORDER }),
                  run(item.avoid, { italics: true, size: 21, color: MUTED_HEX }),
                ],
                { spaceBefore: 4, spaceAfter: 6 }
              ),
            ],
          }),
        ],
      }),
    ],
  });
}

export function buildJudgeQaPracticeDocument(): Document {
  const scenarios: QaScenario[] = [
    {
      number: '01',
      topic: 'Hỏi xoáy về công nghệ AI & Mức độ học sinh tự làm chủ',
      question: 'Ứng dụng này có phải các em nhờ AI lập trình hộ hết không? Thực chất học sinh làm gì trong đó?',
      judgeIntent: 'Kiểm tra tính trung thực khi dùng AI & đóng góp thật của học sinh (Phụ lục 03 & 06).',
      speaker: 'Phạm Nam Khánh (Trưởng nhóm)',
      answer:
        'Dạ chúng em kê khai rất trung thực theo Thể lệ: nhóm không tự phát minh công nghệ AI lõi, mà dùng công cụ AI hỗ trợ dựng giao diện và đọc mẫu. Nhưng toàn bộ quy trình khép kín 4 bước xuất phát từ chính giờ Vật lí trên lớp, việc chạy thử phát hiện AI đọc nhầm kí hiệu phiên âm IPA và đơn vị đo (m/s², Ω, °C) rồi viết câu lệnh yêu cầu sửa đi sửa lại, cùng quy trình 5 bạn tự rà lỗi bài mẫu đều do chúng em trực tiếp thực hiện và kiểm thử với thầy cô.',
      avoid: 'Không tự nhận mình “tự viết thuật toán AI lõi” hoặc nói chung chung kiểu “nhóm em tự code hết từ đầu” để tránh bị hỏi sâu về code.',
    },
    {
      number: '02',
      topic: 'Hỏi xoáy về đối thủ có sẵn (ChatGPT, ELSA, Google Dịch)',
      question: 'Đã có ChatGPT, Google Dịch hay ELSA Speak miễn phí rồi, tại sao thầy cô phải dùng PHY-ENGLISH?',
      judgeIntent: 'Kiểm tra tính mới, khác biệt và lý do khách hàng chọn giải pháp (Phụ lục 03 – 25–30đ).',
      speaker: 'Nguyễn Nhã Thái An (Soạn tiếng Anh · Rà 2 cột)',
      answer:
        'Dạ các công cụ đó rất mạnh ở từng mảng riêng, nhưng thầy cô bận rộn phải tự mở ChatGPT gõ câu lệnh, tự ghép bảng 2 cột, rồi lại nhảy sang ứng dụng khác tập đọc mà vẫn thiếu đồ thị Vật lí hay câu chữa cháy khi đứng lớp. PHY-ENGLISH gom trọn 3 việc vào đúng một quy trình khép kín làm riêng cho môn Vật lí THPT và có thêm học sinh tập giảng Zoom 1-1, giúp thầy cô mở lên là dùng được ngay trong 25–30 phút buổi tối.',
      avoid: 'Không chê bai hay hạ thấp đối thủ; hãy công nhận họ giỏi ở việc chung và nhấn mạnh nhóm mình tối ưu trọn gói riêng cho môn Vật lí THPT.',
    },
    {
      number: '03',
      topic: 'Hỏi xoáy về tâm lý & văn hóa thầy – trò (Trợ giảng ngược)',
      question: 'Học sinh làm trợ giảng cho thầy cô, các em có sợ thầy cô tự ái hoặc bị hiểu nhầm là học sinh dạy ngược lại thầy cô không?',
      judgeIntent: 'Đánh giá tính thực tế, hiểu biết tâm lý sư phạm và ứng xử văn hóa học đường.',
      speaker: 'Trần Hà Quang Minh (Phản xạ lớp học · Zoom)',
      answer:
        'Dạ đây chính là điều nhóm lo nhất ngay từ đầu nên đặt ranh giới rất lễ phép và rõ ràng: thầy cô luôn làm chủ 100% kiến thức Vật lí và phương pháp dạy. Chúng em tuyệt đối không “dạy” thầy cô mà chỉ đóng vai đôi tai luyện nghe góp ý phát âm và đóng vai học sinh đặt câu hỏi bất ngờ trong phòng Zoom 1-1 riêng tư, nên không khí rất nhẹ nhàng, thầy cô thoải mái hơn nhiều so với khi đứng trước cả lớp.',
      avoid: 'Tránh dùng các từ dễ gây hiểu nhầm như “chấm điểm thầy cô”, “đào tạo lại giáo viên” hay “sửa bài cho thầy cô”.',
    },
    {
      number: '04',
      topic: 'Hỏi xoáy về nguy cơ AI dịch sai kiến thức Vật lí',
      question: 'Nếu AI dịch sai bản chất Vật lí (ví dụ nhầm mass với weight) mà thầy cô không để ý, dạy sai cho cả lớp thì sao?',
      judgeIntent: 'Kiểm tra khả năng lường trước rủi ro học thuật và cơ chế kiểm soát chất lượng.',
      speaker: 'Phạm Nam Khánh (phối hợp Nguyễn Nhã Thái An)',
      answer:
        'Dạ nhóm thiết kế 3 lớp bảo vệ: thứ nhất, trên giáo án 2 cột luôn hiện hộp nhắc “Kiểm tra lại thuật ngữ” và để thầy cô chỉnh sửa, chốt nội dung cuối cùng; thứ hai, toàn bộ bài mẫu lớp 10–12 đều qua 5 bước rà lỗi của 5 bạn và được cô ThS. Nguyễn Thị Huệ thẩm định chuyên môn; thứ ba, những cặp từ dễ nhầm như mass/weight hay speed/velocity đều có lưu ý riêng ngay trong bài.',
      avoid: 'Không khẳng định “AI của nhóm chính xác 100%” — luôn nhấn mạnh AI chỉ là trợ lý, thầy cô và quy trình 5 bước rà lỗi mới là chốt chặn cuối.',
    },
    {
      number: '05',
      topic: 'Hỏi xoáy về lịch học lớp 12 & nguy cơ quá tải lịch Zoom',
      question: 'Cả 5 em đều đang học lớp 12 sắp thi đại học, lấy đâu thời gian trực Zoom? Lỡ nhiều thầy cô đặt lịch cùng lúc thì có vỡ trận không?',
      judgeIntent: 'Kiểm tra tính khả thi vận hành và sự thực tế của kế hoạch nhân lực.',
      speaker: 'Lê Huy Phong (Điều phối · Tài chính)',
      answer:
        'Dạ nhóm đã tính trần công suất ngay từ đầu để không ảnh hưởng bài vở: mỗi bạn chỉ nhận tối đa 2 buổi/tuần (tổng 1 tiếng/tuần), cả 5 bạn là 40 buổi/tháng. Dự kiến cuối năm đầu phần có phí mới dùng 27 buổi/tháng, vẫn dư 13 buổi để hỗ trợ thầy cô vùng khó khăn và đổi ca cho nhau lúc ôn thi. Khi lịch vượt 30 buổi/tháng, nhóm kết nối thêm các em lớp 10–11 trong CLB Tiếng Anh và anh chị sinh viên ĐH Sư phạm, Ngoại ngữ vào phụ tiếp.',
      avoid: 'Không hứa suông kiểu “bọn em sẽ cố gắng sắp xếp thức khuya để trực hết” — giám khảo cần thấy con số giới hạn rõ ràng.',
    },
    {
      number: '06',
      topic: 'Hỏi xoáy về bản quyền giáo án & quyền riêng tư giọng nói',
      question: 'Thầy cô rất ngại tải giáo án tâm huyết lên mạng sợ bị lộ, hoặc ghi âm giọng nói bị rò rỉ. Nhóm xử lí thế nào?',
      judgeIntent: 'Kiểm tra yếu tố an toàn dữ liệu, pháp lý và quyền riêng tư người dùng (Mục II.4).',
      speaker: 'Lê Minh Anh (Phát âm · Sổ lỗi sai)',
      answer:
        'Dạ trên web chúng em tách rõ Kho 3 lớp: giáo án thầy cô tải lên mặc định là riêng tư, chỉ một mình thầy cô xem được; chỉ khi thầy cô tự tay bấm chia sẻ mới đưa vào Kho dùng chung (ghi rõ tên tác giả, phi thương mại và cho gỡ xuống bất cứ lúc nào). Micro ghi âm cũng do thầy cô chủ động bấm bật, hệ thống không tự động lưu giọng nói lên máy chủ và chỉ gửi lỗi khó cho trợ giảng khi thầy cô bấm đồng ý.',
      avoid: 'Tránh trả lời mơ hồ “web bảo mật lắm ạ” mà không nêu rõ cơ chế Kho 3 lớp và nút tự chủ động chia sẻ.',
    },
    {
      number: '07',
      topic: 'Hỏi xoáy về khả năng thu phí & tự nuôi dự án',
      question: 'Giáo viên trường công lập liệu có sẵn sàng trả tiền mua gói PRO 249.000đ/năm hay gói Trường học không?',
      judgeIntent: 'Kiểm tra tính thuyết phục của mô hình kinh doanh và cách tiếp cận thị trường.',
      speaker: 'Lê Huy Phong (Điều phối · Tài chính)',
      answer:
        'Dạ nhóm không bán ngay mà mở miễn phí cho thầy cô dùng thử và tặng 1 buổi chia sẻ mẫu trực tuyến 45–60 phút cho Tổ Vật lí trải nghiệm trước. Khi thầy cô thấy thực sự tiết kiệm thời gian soạn bài, mức phí PRO chỉ 249.000đ/năm (khoảng 20.750đ/tháng) và gói Trường học chia ra chỉ 50.000đ/thầy cô/tháng — tiết kiệm 70–80% so với thuê gia sư 1-1 nên rất nhẹ, nhà trường và thầy cô đều dễ tiếp cận.',
      avoid: 'Không phóng đại doanh thu hay nói “chắc chắn 100% trường sẽ mua”; giữ giọng chân thành, dựa trên dùng thử thấy ích rồi mới đồng hành.',
    },
    {
      number: '08',
      topic: 'Hỏi trực tiếp từng cá nhân để chấm điểm học sinh nổi trội (Phụ lục 06)',
      question: 'Trong quá trình làm dự án, lỗi nào làm em nhớ nhất? Nếu có thêm thời gian, em muốn cải thiện điều gì nhất?',
      judgeIntent: 'Phát hiện năng lực cá nhân nổi trội, tư duy phản biện và tinh thần cầu thị (Phụ lục 06).',
      speaker: 'Mỗi thành viên tự trả lời phần của mình (xem bảng bên dưới)',
      answer:
        'Mỗi bạn kể gọn 1 kỉ niệm thật gắn đúng bước mình phụ trách (20–25 giây), sau đó nêu thẳng 1 điểm nhóm tự thấy còn hạn chế và hướng nâng cấp tiếp theo (ví dụ: mở rộng thêm bài mẫu môn Hóa – Sinh, tối ưu nhẹ hơn nữa khi mạng trường yếu, mở rộng đội ngũ cộng tác viên sinh viên).',
      avoid: 'Không trả lời “em thấy sản phẩm của nhóm đã rất hoàn hảo rồi, không cần sửa gì thêm” — giám khảo rất thích học sinh biết tự nhìn ra giới hạn.',
    },
  ];

  // Bảng phân công bắt micro nhanh (Trang 1)
  const speakerMapTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Thành viên (Lớp 12A1)', 25, 21),
          headerCell('Nhóm câu hỏi phụ trách chính', 40, 21),
          headerCell('Từ khóa chốt ăn điểm cần nhớ', 35, 21),
        ],
      }),
      ...[
        [
          '1. Phạm Nam Khánh\n(Trưởng nhóm · HSG Lí)',
          'Tình huống 01 (AI & làm chủ), Tình huống 04 (Kiến thức Vật lí), Tổng quan ý tưởng & đồ thị theo bài',
          'Quy trình khép kín 4 bước · 3 lớp bảo vệ kiến thức · Kê khai AI trung thực',
        ],
        [
          '2. Nguyễn Nhã Thái An\n(IELTS 8.0 · Rà 2 cột)',
          'Tình huống 02 (So sánh đối thủ), Bộ bài mẫu lớp 10–12, Câu giảng tự nhiên & câu chữa cháy SOS',
          'Gom 3 việc vào 1 chỗ · 25–30 phút/bài · Khác biệt riêng cho Vật lí THPT',
        ],
        [
          '3. Lê Minh Anh\n(IELTS 7.5 · Phát âm)',
          'Tình huống 06 (Quyền riêng tư & Kho 3 lớp), Sổ tay lỗi sai, Thang 5 tiêu chí tự theo dõi',
          'Kho 3 lớp riêng tư · Chủ động bật micro · 5 tiêu chí chỉ để tự theo dõi',
        ],
        [
          '4. Trần Hà Quang Minh\n(IELTS 7.5 · Zoom)',
          'Tình huống 03 (Trợ giảng ngược & văn hóa thầy trò), Trải nghiệm tập giảng Zoom 1-1 & kết quả bấm giờ',
          'Thầy cô làm chủ 100% chuyên môn · Phòng Zoom 1-1 riêng tư, lễ phép',
        ],
        [
          '5. Lê Huy Phong\n(IELTS 7.0 · SAT 1510)',
          'Tình huống 05 (Lịch lớp 12 & trần 40 buổi), Tình huống 07 (Mức phí & hòa vốn), Quy ước đọc SI',
          'Tối đa 2 buổi/tuần/bạn · Hòa vốn Tháng 6 · 10 suất Pro vùng khó khăn',
        ],
      ].map(
        ([name, scope, keys]) =>
          new TableRow({
            children: [
              bodyCell(name.split('\n'), { bold: true, size: 21, shadeFill: LIGHT_SHADE }),
              bodyCell([scope], { size: 21 }),
              bodyCell([keys], { size: 21, color: PRIMARY_HEX }),
            ],
          })
      ),
    ],
  });

  // Bảng câu chuyện cá nhân 30 giây cho Phụ lục 06
  const personalStoryTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Thành viên (12A1)', 20, 21),
          headerCell('Kỉ niệm / Lỗi thật đáng nhớ nhất (20 giây)', 42, 21),
          headerCell('Điểm em muốn cải thiện thêm (10 giây)', 38, 21),
        ],
      }),
      ...[
        [
          'Phạm Nam Khánh',
          'Lúc đầu đồ thị mô phỏng chỉ là vài hình cố định, chưa khớp bài thầy cô tải lên; em phải mô tả lại quy trình để web tự tạo đồ thị theo đúng dữ kiện bài học (như v–t, s–t).',
          'Muốn chuẩn hóa thêm nhiều dạng đồ thị điện xoay chiều và hạt nhân lớp 12 để thầy cô giảng trực quan hơn nữa.',
        ],
        [
          'Nguyễn Nhã Thái An',
          'Khi rà 2 cột bài Định luật II Newton, bản dịch thô khiến “mass” và “weight” dễ bị hiểu lẫn; em đã viết lại câu giải thích ngắn đúng chất đứng lớp kèm mẫu câu chữa cháy.',
          'Muốn biên soạn thêm nhiều mẫu câu dẫn dắt mở bài vui vẻ để học sinh đỡ căng thẳng khi học bằng tiếng Anh.',
        ],
        [
          'Lê Minh Anh',
          'Khi nghe thầy cô tập đọc thử, thấy nhiều thầy cô hay vấp trọng âm các từ dài như “acceleration”, “equilibrium”; em chia nhịp ngắn và gom vào Sổ lỗi sai ôn 3–5 phút giờ ra chơi.',
          'Muốn bổ sung thêm phần nhắc nối âm tự nhiên trong câu dài để giọng giảng của thầy cô nghe mượt hơn nữa.',
        ],
        [
          'Trần Hà Quang Minh',
          'Ấn tượng nhất là buổi tập giảng Zoom đầu tiên: lúc đầu thầy cô hơi ngại nói tiếng Anh trước học sinh, nhưng sau 10 phút đóng vai hỏi đáp vui vẻ thì thầy cô cười rất thoải mái.',
          'Muốn hoàn thiện bộ kịch bản hướng dẫn ngắn cho các bạn trợ giảng mới ở CLB trường khác dễ làm quen nhanh.',
        ],
        [
          'Lê Huy Phong',
          'Khi chạy thử, giọng AI đọc kí hiệu “m/s²”, “Ω”, “°C” bị ngắt kỳ cục; nhóm phải lập bảng quy ước SI rồi viết câu lệnh yêu cầu AI sửa và kiểm thử lại nhiều lần mới mượt.',
          'Muốn tối ưu dung lượng trang web nhẹ hơn nữa để các thầy cô ở khu vực sóng 4G yếu vẫn bấm nghe mượt ngay.',
        ],
      ].map(
        ([name, story, improve]) =>
          new TableRow({
            children: [
              bodyCell([name], { bold: true, size: 21, shadeFill: LIGHT_SHADE }),
              bodyCell([story], { size: 21 }),
              bodyCell([improve], { size: 21 }),
            ],
          })
      ),
    ],
  });

  // Khung 5 nguyên tắc vàng
  const goldenRulesBox = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: { type: ShadingType.CLEAR, fill: WARN_BG, color: 'auto' },
            margins: { top: 75, bottom: 75, left: 110, right: 100 },
            borders: {
              top: { style: BorderStyle.SINGLE, size: 4, color: WARN_BORDER },
              bottom: { style: BorderStyle.SINGLE, size: 4, color: WARN_BORDER },
              left: { style: BorderStyle.SINGLE, size: 18, color: WARN_BORDER },
              right: { style: BorderStyle.SINGLE, size: 4, color: WARN_BORDER },
            },
            children: [
              p('5 NGUYÊN TẮC VÀNG KHI ĐỨNG TRẢ LỜI BAN GIÁM KHẢO', {
                bold: true,
                size: 24,
                color: WARN_BORDER,
                spaceBefore: 0,
                spaceAfter: 30,
              }),
              bullet('1. Trả lời thẳng vào câu hỏi trước, giải thích sau: ', 'Gói gọn mỗi câu trong 30–45 giây, không kể lan man để giám khảo kịp hỏi thêm nhiều ý hay.'),
              bullet('2. Chuyển micro nhịp nhàng cho nhau: ', 'Bạn trả lời chính nói 2–3 câu trọng tâm rồi mỉm cười chuyển micro: “Về phần số liệu/kỹ thuật này em xin mời bạn Phong/Khánh bổ sung ạ” — ghi điểm làm việc nhóm tuyệt đối.'),
              bullet('3. Không bao giờ “nổ” hay giấu lỗi: ', 'Cái gì có dùng AI thì nhận thẳng; cái gì chưa kịp làm thì nói rõ “nhóm em đã ghi nhận và đưa vào kế hoạch tháng tới”.'),
              bullet('4. Luôn mở sẵn trang web thật trên máy/điện thoại: ', 'Khi giám khảo hỏi về tính năng nào (như đồ thị theo bài, đọc công thức 2 lớp hay Kho 3 lớp), vừa nói vừa chỉ trực tiếp trên màn hình.'),
              bullet('5. Giữ nụ cười, ánh mắt nhìn giám khảo và giọng nói lễ phép: ', 'Bắt đầu bằng “Dạ em cảm ơn câu hỏi rất hay của thầy/cô ạ…” để tạo thiện cảm ngay từ giây đầu tiên.'),
            ],
          }),
        ],
      }),
    ],
  });

  return new Document({
    creator: 'PHY-ENGLISH Student Team - Lop 12A1 THPT Quang Trung Dong Da',
    title: 'Cẩm nang Phản biện & Trả lời Ban Giám khảo – Dự án PHY-ENGLISH (SV_STARTUP IX)',
    description:
      '8 tình huống hỏi đáp thực tế, bảng phân công trả lời cho 5 học sinh lớp 12A1 và hướng dẫn ăn điểm Phụ lục 03 & 06',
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
                  run('PHY-ENGLISH · Cẩm nang Phản biện & Trả lời Ban Giám khảo (SV_STARTUP lần thứ IX)', {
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
                  run('Lớp 12A1 – Trường THPT Quang Trung – Đống Đa, Hà Nội   |   Trang ', {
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
          p('CẨM NANG TẬP DƯỢT PHẢN BIỆN & TRẢ LỜI BAN GIÁM KHẢO', {
            align: AlignmentType.CENTER,
            bold: true,
            size: 30,
            color: PRIMARY_HEX,
            spaceBefore: 0,
            spaceAfter: 18,
          }),
          p('DỰ ÁN: PHY-ENGLISH – HỖ TRỢ GIÁO VIÊN GIẢNG DẠY VẬT LÍ SONG NGỮ', {
            align: AlignmentType.CENTER,
            bold: true,
            size: 24,
            spaceBefore: 0,
            spaceAfter: 14,
          }),
          p(
            'Cuộc thi SV_STARTUP lần thứ IX (Khối THPT) · Nhóm 05 học sinh Lớp 12A1 – Trường THPT Quang Trung – Đống Đa, Hà Nội · GVHD: ThS. Nguyễn Thị Huệ',
            { align: AlignmentType.CENTER, italics: true, size: 21, color: MUTED_HEX, spaceAfter: 65 }
          ),

          sectionTitle('I. BẢNG PHÂN CÔNG BẮT MICRO NHANH CHO 05 THÀNH VIÊN'),
          p(
            'Để cả 5 bạn đều có cơ hội lên tiếng trước Hội đồng và tránh bị động khi giám khảo đặt câu hỏi bất ngờ, nhóm thống nhất phân công người nhận micro chính theo đúng phần việc từng bạn đã làm:',
            { size: 23, spaceAfter: 35 }
          ),
          speakerMapTable,
          p('', { spaceBefore: 35, spaceAfter: 15 }),
          goldenRulesBox,

          sectionTitle('II. 08 TÌNH HUỐNG GIÁM KHẢO HỎI XOÁY & GỢI Ý TRẢ LỜI ĂN ĐIỂM', true),
          ...scenarios.flatMap((sc, idx) => [
            scenarioCard(sc),
            ...(idx === 3 ? [new Paragraph({ children: [new PageBreak()] })] : [p('', { spaceBefore: 16, spaceAfter: 16 })]),
          ]),

          sectionTitle('III. CÂU CHUYỆN CÁ NHÂN 30 GIÂY CỦA TỪNG BẠN (ĂN ĐIỂM PHỤ LỤC 06)', true),
          p(
            'Ở Vòng Chung kết, Tổ chấm thi có riêng Phiếu ghi nhận học sinh có năng lực nổi trội (Phụ lục 06) dựa trên 5 biểu hiện: trực tiếp làm chủ phần việc, giải quyết khó khăn phát sinh, chuyên môn phù hợp, tự nhận ra giới hạn để cải tiến và trung thực về AI. Mỗi bạn nhớ nắm chắc 1 câu chuyện thật của chính mình dưới đây:',
            { size: 23, spaceAfter: 40 }
          ),
          personalStoryTable,
        ],
      },
    ],
  });
}
