import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';

const FONT = 'Times New Roman';
const TEXT_COLOR = '111827';
const MUTED_COLOR = '475569';
const PRIMARY_HEX = '164E78';
const SUBHEAD_HEX = '0F3D63';
const DIVIDER_BG = 'E8F1F8';
const LIGHT_BG = 'F8FAFC';
const ZEBRA_BG = 'F8FAFC';
const EMERALD_BG = 'ECFDF5';
const EMERALD_HEX = '065F46';
const BORDER_HEX = '94A3B8';
const INNER_BORDER_HEX = 'CBD5E1';

const TABLE_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 6, color: BORDER_HEX },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: BORDER_HEX },
  left: { style: BorderStyle.SINGLE, size: 6, color: BORDER_HEX },
  right: { style: BorderStyle.SINGLE, size: 6, color: BORDER_HEX },
  insideHorizontal: { style: BorderStyle.SINGLE, size: 4, color: INNER_BORDER_HEX },
  insideVertical: { style: BorderStyle.SINGLE, size: 4, color: INNER_BORDER_HEX },
};

const NO_BORDERS = {
  top: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  bottom: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  left: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  right: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideHorizontal: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
  insideVertical: { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' },
};

const BOX_BORDERS = {
  top: { style: BorderStyle.SINGLE, size: 6, color: INNER_BORDER_HEX },
  bottom: { style: BorderStyle.SINGLE, size: 6, color: INNER_BORDER_HEX },
  left: { style: BorderStyle.SINGLE, size: 18, color: PRIMARY_HEX },
  right: { style: BorderStyle.SINGLE, size: 6, color: INNER_BORDER_HEX },
};

export interface LessonDocxPayload {
  title?: string;
  grade?: string;
  textbook?: string;
  periods?: number;
  ownerName?: string;
  schoolName?: string;
  reviewStatus?: string;
  reviewedBy?: string;
  reviewNotes?: string;
  bilingualSections?: Array<{
    headingVi: string;
    headingEn: string;
    contentVi: string;
    contentEn: string;
  }>;
  teachingScript?: Array<{
    stage: string;
    vietnameseCue: string;
    englishSpeech: string;
    ipa?: string;
    deliveryTipVi?: string;
  }>;
  terms?: Array<{
    termEn: string;
    ipa: string;
    meaningVi: string;
    pronunciationGuideVi?: string;
  }>;
  formulas?: Array<{
    titleVi: string;
    latex: string;
    mathReading: string;
    physicsMeaning: string;
  }>;
  laws?: Array<{
    nameVi: string;
    nameEn: string;
    standardEn: string;
    simpleEn?: string;
    formulaLatex?: string;
  }>;
}

/**
 * Convert raw LaTeX snippets into clean printable Unicode math for Microsoft Word.
 */
function formatReadableMath(raw: string): string {
  if (!raw) return '';
  let text = raw
    .replace(/\$\$([\s\S]*?)\$\$/g, '$1')
    .replace(/\$([^$\n]+?)\$/g, '$1')
    .replace(/\\left|\\right/g, '')
    .replace(/\\vec\{([^}]+)\}/g, '$1⃗')
    .replace(/\\overrightarrow\{([^}]+)\}/g, '$1⃗')
    .replace(/\\frac\{([^}]+)\}\{([^}]+)\}/g, '($1)/($2)')
    .replace(/\\sqrt\{([^}]+)\}/g, '√($1)')
    .replace(/\\Delta/g, 'Δ')
    .replace(/\\Phi/g, 'Φ')
    .replace(/\\Omega/g, 'Ω')
    .replace(/\\omega/g, 'ω')
    .replace(/\\alpha/g, 'α')
    .replace(/\\beta/g, 'β')
    .replace(/\\gamma/g, 'γ')
    .replace(/\\theta/g, 'θ')
    .replace(/\\varphi|\\phi/g, 'φ')
    .replace(/\\lambda/g, 'λ')
    .replace(/\\pi/g, 'π')
    .replace(/\\mu/g, 'μ')
    .replace(/\\rho/g, 'ρ')
    .replace(/\\cdot/g, '·')
    .replace(/\\times/g, '×')
    .replace(/\\pm/g, '±')
    .replace(/\\approx/g, '≈')
    .replace(/\\le|\\leq/g, '≤')
    .replace(/\\ge|\\geq/g, '≥')
    .replace(/\\neq/g, '≠')
    .replace(/\\to|\\rightarrow/g, '→')
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/\^2\b/g, '²')
    .replace(/\^3\b/g, '³')
    .replace(/\^\{2\}/g, '²')
    .replace(/\^\{3\}/g, '³')
    .replace(/\^\{-1\}/g, '⁻¹')
    .replace(/\^\{-2\}/g, '⁻²')
    .replace(/\^0\b/g, '⁰')
    .replace(/_\{([^}]+)\}/g, '_$1')
    .replace(/\\([a-zA-Z]+)/g, '$1')
    .replace(/[{}]/g, '');

  // Clean trivial parentheses around single numbers/symbols in simple fractions: (1)/(2) -> 1/2
  text = text.replace(/\(([a-zA-Z0-9ΔΦωαβγπ]+)\)\/\(([a-zA-Z0-9ΔΦωαβγπ]+)\)/g, '$1/$2');
  return text.replace(/\s{2,}/g, ' ').trim();
}

function normalizeForCompare(str: string): string {
  return str
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/**
 * Remove leading duplicated heading text from contentVi / contentEn.
 * Handles cases where punctuation or dashes differ (e.g. "II. TIẾN TRÌNH - TIẾT 1" vs "II. TIẾN TRÌNH TIẾT 1").
 */
function stripDuplicateHeading(heading: string, content: string): string {
  const cleanHeading = (heading || '').trim();
  const cleanContent = (content || '').trim();
  if (!cleanHeading || !cleanContent) return cleanContent;

  const headingWords = normalizeForCompare(cleanHeading).split(' ').filter(Boolean);
  if (headingWords.length < 2) return cleanContent;

  // Tokenize content with original char indices so we can slice cleanly after the matching prefix
  const tokenRegex = /[\p{L}\p{N}]+/gu;
  const contentTokens: Array<{ word: string; start: number; end: number }> = [];
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(cleanContent)) !== null) {
    contentTokens.push({
      word: match[0].toLowerCase(),
      start: match.index,
      end: match.index + match[0].length,
    });
    if (contentTokens.length >= headingWords.length + 2) break;
  }

  if (contentTokens.length < headingWords.length) return cleanContent;

  let allMatch = true;
  for (let i = 0; i < headingWords.length; i += 1) {
    if (contentTokens[i].word !== headingWords[i]) {
      allMatch = false;
      break;
    }
  }

  if (!allMatch) return cleanContent;

  let cutIndex = contentTokens[headingWords.length - 1].end;
  // Also skip trailing punctuation/brackets/whitespace immediately after the duplicated heading
  while (cutIndex < cleanContent.length && /[\s):.\-–—;!?]/.test(cleanContent[cutIndex])) {
    cutIndex += 1;
  }
  return cleanContent.slice(cutIndex).trim();
}

interface ParsedBlock {
  kind: 'subhead' | 'bullet' | 'paragraph';
  label?: string;
  text: string;
}

/**
 * Split single-block AI lesson text into properly structured Công văn 5512 sub-headings,
 * bullet lists, and clean paragraphs ready to print.
 */
function parseStructuredContent(raw: string): ParsedBlock[] {
  if (!raw || !raw.trim()) return [];

  let text = formatReadableMath(raw)
    .replace(/\r\n/g, '\n')
    .replace(/\u00A0/g, ' ');

  // 1. Insert line breaks before Công văn 5512 sub-labels (Vietnamese & English) even if mashed inline
  const inlineSubheadPatterns: Array<[RegExp, string]> = [
    // a. Mục tiêu / b. Nội dung / c. Sản phẩm / d. Tổ chức thực hiện / d. Kết luận
    [
      /([^\n])\s+(?=[a-dA-D][.)]\s+(?:Mục tiêu|Nội dung|Sản phẩm|Tổ chức thực hiện|Kết luận|Đánh giá|Kiến thức|Năng lực|Phẩm chất|Nhiệm vụ|Thực hiện|Báo cáo|Hoạt động|Objective|Objectives|Content|Learning product|Learning products|Expected product|Expected products|Product|Products|Implementation|Organization|Procedure|Conclusion|Transition conclusion|Assessment|Activity|Knowledge|Skills|Competences|Qualities)\b)/gu,
      '$1\n',
    ],
    // Bước 1 / Step 1
    [/([^\n])\s+(?=(?:Bước\s*[1-4]|Step\s*[1-4])\s*[:.\-–])/giu, '$1\n'],
    // Numbered objectives: 1. Kiến thức / 2. Năng lực / 3. Phẩm chất / 1. Knowledge / 2. Skills
    [
      /([^\n])\s+(?=[1-4]\.\s+(?:Kiến thức|Kĩ năng|Kỹ năng|Năng lực|Phẩm chất|Về kiến thức|Về năng lực|Về phẩm chất|Knowledge|Skills|Competences|Competencies|Qualities|Attitude)\b)/gu,
      '$1\n',
    ],
    // Inline sub-roles: Giáo viên: / Học sinh: / GV: / HS: / Teacher: / Students:
    [
      /([.!?:”"])\s+(?=(?:Hoạt động của GV|Hoạt động của HS|Chuyển giao nhiệm vụ|Thực hiện nhiệm vụ|Báo cáo,\s*thảo luận|Kết luận,\s*nhận định)\s*[:.\-–]?)/giu,
      '$1\n',
    ],
    // Inline bullet points mashed into one line: "câu hỏi: - Vật nào... - Theo em..."
    [/([:.?!;”")\]])\s+(?=[-•+]\s+[\p{Lu}])/gu, '$1\n'],
    [/([^\n])\s+(?=•\s+)/gu, '$1\n'],
  ];

  for (const [pattern, replacement] of inlineSubheadPatterns) {
    text = text.replace(pattern, replacement);
  }

  const rawLines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const subheadRegex =
    /^((?:[a-dA-D][.)]\s+(?:Mục tiêu|Nội dung|Sản phẩm học tập|Sản phẩm dự kiến|Sản phẩm|Tổ chức thực hiện|Kết luận chuyển tiếp|Kết luận,\s*nhận định|Kết luận|Đánh giá|Objective|Objectives|Content|Learning products?|Expected products?|Products?|Implementation|Organization|Procedure|Transition conclusion|Conclusion|Assessment)|(?:Bước\s*[1-4]|Step\s*[1-4])(?:\s*[:.\-–]\s*[^:.\n]{2,45})?|[1-4]\.\s+(?:Về kiến thức|Về năng lực|Về phẩm chất|Kiến thức|Kĩ năng|Kỹ năng|Năng lực|Phẩm chất|Knowledge|Skills|Competences|Competencies|Qualities)|(?:Chuyển giao nhiệm vụ|Thực hiện nhiệm vụ|Báo cáo,\s*thảo luận|Kết luận,\s*nhận định|Hoạt động của GV|Hoạt động của HS|Hoạt động của giáo viên|Hoạt động của học sinh)))(?:\s*[:.\-–]\s*|\s+|$)([\s\S]*)$/iu;

  const bulletRegex = /^([-–—•+*])\s+([\s\S]+)$/;

  const blocks: ParsedBlock[] = [];

  for (const line of rawLines) {
    const subMatch = line.match(subheadRegex);
    if (subMatch) {
      const label = subMatch[1].replace(/[:.\-–\s]+$/, '').trim();
      const rest = (subMatch[2] || '').trim();
      blocks.push({ kind: 'subhead', label, text: rest });
      continue;
    }

    const bulletMatch = line.match(bulletRegex);
    if (bulletMatch) {
      blocks.push({ kind: 'bullet', text: bulletMatch[2].trim() });
      continue;
    }

    // Check generic bold-prefix label like "Lưu ý: ..." or "Note: ..."
    const colonLabelMatch = line.match(/^([^:]{2,36}):\s+([\s\S]+)$/);
    if (
      colonLabelMatch &&
      /^(?:Mục tiêu|Nội dung|Sản phẩm|Tổ chức|Kết luận|Giáo viên|Học sinh|Lưu ý|Ví dụ|Gợi ý|Đáp án|Objective|Content|Product|Teacher|Students|Note|Example|Answer|Tip|Formula)/i.test(
        colonLabelMatch[1].trim()
      )
    ) {
      blocks.push({
        kind: 'subhead',
        label: colonLabelMatch[1].trim(),
        text: colonLabelMatch[2].trim(),
      });
      continue;
    }

    blocks.push({ kind: 'paragraph', text: line });
  }

  return blocks;
}

function makeRun(
  text: string,
  opts: {
    bold?: boolean;
    italics?: boolean;
    size?: number;
    color?: string;
    noProof?: boolean;
  } = {}
): TextRun {
  return new TextRun({
    text,
    font: FONT,
    size: opts.size ?? 23,
    bold: opts.bold,
    italics: opts.italics,
    color: opts.color ?? TEXT_COLOR,
    noProof: opts.noProof ?? true,
  });
}

function renderCellBlocks(
  heading: string,
  content: string,
  isVietnamese: boolean
): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  const cleanHeading = formatReadableMath((heading || '').trim());
  const strippedContent = stripDuplicateHeading(heading, content);
  const blocks = parseStructuredContent(strippedContent);

  if (cleanHeading) {
    paragraphs.push(
      new Paragraph({
        spacing: { before: 20, after: blocks.length > 0 ? 70 : 20, line: 264 },
        children: [
          makeRun(cleanHeading, {
            bold: true,
            size: 23,
            color: SUBHEAD_HEX,
            noProof: isVietnamese,
          }),
        ],
      })
    );
  }

  for (const blk of blocks) {
    if (blk.kind === 'subhead') {
      const runs: TextRun[] = [
        makeRun(blk.text ? `${blk.label}: ` : `${blk.label}`, {
          bold: true,
          size: 22,
          color: PRIMARY_HEX,
          noProof: isVietnamese,
        }),
      ];
      if (blk.text) {
        runs.push(
          makeRun(blk.text, {
            size: 22,
            color: TEXT_COLOR,
            noProof: isVietnamese,
          })
        );
      }
      paragraphs.push(
        new Paragraph({
          spacing: { before: 70, after: 35, line: 264 },
          children: runs,
        })
      );
    } else if (blk.kind === 'bullet') {
      paragraphs.push(
        new Paragraph({
          indent: { left: 260, hanging: 150 },
          spacing: { before: 15, after: 35, line: 264 },
          children: [
            makeRun('– ', { bold: true, size: 22, color: PRIMARY_HEX, noProof: true }),
            makeRun(blk.text, { size: 22, color: TEXT_COLOR, noProof: isVietnamese }),
          ],
        })
      );
    } else {
      paragraphs.push(
        new Paragraph({
          spacing: { before: 20, after: 45, line: 264 },
          children: [
            makeRun(blk.text, { size: 22, color: TEXT_COLOR, noProof: isVietnamese }),
          ],
        })
      );
    }
  }

  if (paragraphs.length === 0) {
    paragraphs.push(
      new Paragraph({
        spacing: { before: 20, after: 20 },
        children: [makeRun('', { size: 22, noProof: true })],
      })
    );
  }

  return paragraphs;
}

function sectionHeading(title: string): Paragraph {
  return new Paragraph({
    spacing: { before: 240, after: 110, line: 276 },
    keepNext: true,
    border: {
      bottom: { style: BorderStyle.SINGLE, size: 8, color: PRIMARY_HEX, space: 3 },
    },
    children: [
      makeRun(title, {
        bold: true,
        size: 25,
        color: PRIMARY_HEX,
        noProof: true,
      }),
    ],
  });
}

function headerCell(text: string, widthPct: number, align: (typeof AlignmentType)[keyof typeof AlignmentType] = AlignmentType.CENTER): TableCell {
  return new TableCell({
    width: { size: widthPct, type: WidthType.PERCENTAGE },
    shading: { type: ShadingType.CLEAR, color: 'auto', fill: PRIMARY_HEX },
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 100, bottom: 100, left: 120, right: 120 },
    children: [
      new Paragraph({
        alignment: align,
        spacing: { before: 0, after: 0, line: 240 },
        children: [
          makeRun(text, {
            bold: true,
            size: 22,
            color: 'FFFFFF',
            noProof: true,
          }),
        ],
      }),
    ],
  });
}

export function buildBilingualLessonPlanDocument(payload: LessonDocxPayload): Document {
  const {
    title = 'BÀI HỌC VẬT LÍ SONG NGỮ',
    grade = '10',
    textbook = 'Kết nối tri thức với cuộc sống',
    periods,
    ownerName,
    schoolName,
    reviewStatus,
    reviewedBy,
    reviewNotes,
    bilingualSections = [],
    teachingScript = [],
    terms = [],
    formulas = [],
    laws = [],
  } = payload;

  const isVerified = reviewStatus === 'teacher_verified' || reviewStatus === 'mentor_reviewed';
  const verificationLabel =
    reviewStatus === 'teacher_verified'
      ? 'Đã được 05 học sinh trợ giảng đồng kiểm tra đối chiếu bản gốc & Giáo viên Vật lí xác nhận chuyên môn'
      : reviewStatus === 'mentor_reviewed'
        ? 'Đã được nhóm học sinh trợ giảng đồng kiểm tra đối chiếu với giáo án gốc'
        : reviewStatus === 'pending_review'
          ? 'Đang trong quy trình 05 học sinh trợ giảng đồng kiểm tra đối chiếu bản gốc'
          : 'Bản nháp song ngữ AI – Khuyến nghị giáo viên rà soát thuật ngữ & công thức trước khi in giảng dạy';

  const cleanTeacher =
    ownerName && !ownerName.toUpperCase().includes('DỮ LIỆU TRẢI NGHIỆM')
      ? ownerName
      : '................................................';

  const cleanSchool = schoolName?.trim() || 'TRƯỜNG THPT QUANG TRUNG – ĐỐNG ĐA';
  const cleanTitle = formatReadableMath(title.trim());

  // 1. Official Công văn 5512 2-column top administrative header
  const adminHeaderTable = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders: NO_BORDERS,
    rows: [
      new TableRow({
        children: [
          new TableCell({
            width: { size: 46, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            margins: { top: 20, bottom: 20, left: 20, right: 60 },
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 20 },
                children: [makeRun(cleanSchool.toUpperCase(), { bold: true, size: 22, color: PRIMARY_HEX })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 20 },
                children: [makeRun('TỔ VẬT LÍ – CÔNG NGHỆ', { bold: true, size: 22, color: TEXT_COLOR })],
              }),
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 0 },
                children: [makeRun('──────────', { size: 18, color: PRIMARY_HEX })],
              }),
            ],
          }),
          new TableCell({
            width: { size: 54, type: WidthType.PERCENTAGE },
            borders: NO_BORDERS,
            margins: { top: 20, bottom: 20, left: 60, right: 20 },
            children: [
              new Paragraph({
                alignment: AlignmentType.LEFT,
                spacing: { before: 0, after: 25 },
                children: [
                  makeRun('Giáo viên soạn giảng: ', { bold: true, size: 21 }),
                  makeRun(cleanTeacher, { size: 21 }),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.LEFT,
                spacing: { before: 0, after: 25 },
                children: [
                  makeRun('Môn học: ', { bold: true, size: 21 }),
                  makeRun(`Vật lí song ngữ – Lớp ${grade}`, { size: 21 }),
                  ...(periods
                    ? [
                        makeRun(`   |   Thời lượng: `, { bold: true, size: 21 }),
                        makeRun(`${periods} tiết`, { size: 21 }),
                      ]
                    : []),
                ],
              }),
              new Paragraph({
                alignment: AlignmentType.LEFT,
                spacing: { before: 0, after: 0 },
                children: [
                  makeRun('Bộ sách giáo khoa: ', { bold: true, size: 21 }),
                  makeRun(textbook, { italics: true, size: 21 }),
                ],
              }),
            ],
          }),
        ],
      }),
    ],
  });

  // 2. Centered official Lesson Title block
  const titleBlock: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 160, after: 50, line: 276 },
      children: [
        makeRun('KẾ HOẠCH BÀI DẠY SONG NGỮ (VIỆT – ANH)', {
          bold: true,
          size: 30,
          color: PRIMARY_HEX,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 20, after: 120, line: 276 },
      children: [
        makeRun(cleanTitle.toUpperCase(), {
          bold: true,
          size: 27,
          color: TEXT_COLOR,
        }),
      ],
    }),
  ];

  // 3. Compact Verification Status Box
  const statusBox = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({
        children: [
          new TableCell({
            shading: {
              type: ShadingType.CLEAR,
              color: 'auto',
              fill: isVerified ? EMERALD_BG : LIGHT_BG,
            },
            borders: BOX_BORDERS,
            margins: { top: 80, bottom: 80, left: 130, right: 120 },
            children: [
              new Paragraph({
                spacing: { before: 0, after: reviewedBy || reviewNotes ? 35 : 0, line: 250 },
                children: [
                  makeRun('Trạng thái kiểm duyệt: ', {
                    bold: true,
                    size: 20,
                    color: isVerified ? EMERALD_HEX : PRIMARY_HEX,
                  }),
                  makeRun(verificationLabel, {
                    bold: isVerified,
                    size: 20,
                    color: TEXT_COLOR,
                  }),
                ],
              }),
              ...(reviewedBy
                ? [
                    new Paragraph({
                      spacing: { before: 0, after: reviewNotes ? 30 : 0, line: 245 },
                      children: [
                        makeRun('Đội ngũ rà soát: ', { bold: true, size: 19, color: MUTED_COLOR }),
                        makeRun(reviewedBy, { size: 19, color: MUTED_COLOR }),
                      ],
                    }),
                  ]
                : []),
              ...(reviewNotes
                ? [
                    new Paragraph({
                      spacing: { before: 0, after: 0, line: 245 },
                      children: [
                        makeRun('Ghi chú đối chiếu: ', { bold: true, size: 19, color: MUTED_COLOR }),
                        makeRun(reviewNotes, { italics: true, size: 19, color: MUTED_COLOR }),
                      ],
                    }),
                  ]
                : []),
            ],
          }),
        ],
      }),
    ],
  });

  const children: Array<Paragraph | Table> = [
    adminHeaderTable,
    ...titleBlock,
    statusBox,
  ];

  // SECTION I: TWO-COLUMN BILINGUAL LESSON PLAN
  if (bilingualSections.length > 0) {
    children.push(sectionHeading('I. TIẾN TRÌNH DẠY HỌC SONG NGỮ HAI CỘT (VIỆT – ANH)'));

    const sectionRows: TableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('GIÁO ÁN TIẾNG VIỆT (BẢN GỐC)', 50),
          headerCell('BẢN CHUYỂN ĐỔI TIẾNG ANH (ENGLISH VERSION)', 50),
        ],
      }),
    ];

    for (const sec of bilingualSections) {
      const strippedVi = stripDuplicateHeading(sec.headingVi, sec.contentVi);
      const strippedEn = stripDuplicateHeading(sec.headingEn, sec.contentEn);
      const isDividerOnly = !strippedVi && !strippedEn;

      if (isDividerOnly) {
        sectionRows.push(
          new TableRow({
            cantSplit: true,
            children: [
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                shading: { type: ShadingType.CLEAR, color: 'auto', fill: DIVIDER_BG },
                verticalAlign: VerticalAlign.CENTER,
                margins: { top: 90, bottom: 90, left: 130, right: 130 },
                children: [
                  new Paragraph({
                    spacing: { before: 0, after: 0, line: 250 },
                    children: [
                      makeRun(formatReadableMath(sec.headingVi || ''), {
                        bold: true,
                        size: 23,
                        color: PRIMARY_HEX,
                        noProof: true,
                      }),
                    ],
                  }),
                ],
              }),
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                shading: { type: ShadingType.CLEAR, color: 'auto', fill: DIVIDER_BG },
                verticalAlign: VerticalAlign.CENTER,
                margins: { top: 90, bottom: 90, left: 130, right: 130 },
                children: [
                  new Paragraph({
                    spacing: { before: 0, after: 0, line: 250 },
                    children: [
                      makeRun(formatReadableMath(sec.headingEn || ''), {
                        bold: true,
                        size: 23,
                        color: PRIMARY_HEX,
                        noProof: false,
                      }),
                    ],
                  }),
                ],
              }),
            ],
          })
        );
      } else {
        sectionRows.push(
          new TableRow({
            children: [
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                verticalAlign: VerticalAlign.TOP,
                margins: { top: 110, bottom: 110, left: 130, right: 130 },
                children: renderCellBlocks(sec.headingVi, sec.contentVi, true),
              }),
              new TableCell({
                width: { size: 50, type: WidthType.PERCENTAGE },
                verticalAlign: VerticalAlign.TOP,
                margins: { top: 110, bottom: 110, left: 130, right: 130 },
                children: renderCellBlocks(sec.headingEn, sec.contentEn, false),
              }),
            ],
          })
        );
      }
    }

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: sectionRows,
      })
    );
  }

  // SECTION II: DIRECT TEACHING SCRIPT TABLE
  if (teachingScript.length > 0) {
    children.push(sectionHeading('II. KỊCH BẢN LỜI GIẢNG TRỰC TIẾP TRÊN LỚP'));

    const scriptRows: TableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Giai đoạn', 18),
          headerCell('Lời giảng tiếng Anh & Phiên âm gợi ý', 52),
          headerCell('Mục đích tiếng Việt & Lưu ý nhấn giọng', 30),
        ],
      }),
      ...teachingScript.map((line, idx) =>
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: 18, type: WidthType.PERCENTAGE },
              shading: {
                type: ShadingType.CLEAR,
                color: 'auto',
                fill: idx % 2 === 1 ? ZEBRA_BG : 'FFFFFF',
              },
              verticalAlign: VerticalAlign.TOP,
              margins: { top: 85, bottom: 85, left: 100, right: 100 },
              children: [
                new Paragraph({
                  spacing: { before: 0, after: 0, line: 250 },
                  children: [
                    makeRun(`${idx + 1}. ${line.stage}`, {
                      bold: true,
                      size: 21,
                      color: SUBHEAD_HEX,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 52, type: WidthType.PERCENTAGE },
              shading: {
                type: ShadingType.CLEAR,
                color: 'auto',
                fill: idx % 2 === 1 ? ZEBRA_BG : 'FFFFFF',
              },
              verticalAlign: VerticalAlign.TOP,
              margins: { top: 85, bottom: 85, left: 110, right: 110 },
              children: [
                new Paragraph({
                  spacing: { before: 0, after: line.ipa ? 35 : 0, line: 255 },
                  children: [
                    makeRun(`"${formatReadableMath(line.englishSpeech)}"`, {
                      size: 22,
                      color: TEXT_COLOR,
                      noProof: false,
                    }),
                  ],
                }),
                ...(line.ipa
                  ? [
                      new Paragraph({
                        spacing: { before: 0, after: 0, line: 240 },
                        children: [
                          makeRun(line.ipa, {
                            italics: true,
                            size: 19,
                            color: MUTED_COLOR,
                            noProof: true,
                          }),
                        ],
                      }),
                    ]
                  : []),
              ],
            }),
            new TableCell({
              width: { size: 30, type: WidthType.PERCENTAGE },
              shading: {
                type: ShadingType.CLEAR,
                color: 'auto',
                fill: idx % 2 === 1 ? ZEBRA_BG : 'FFFFFF',
              },
              verticalAlign: VerticalAlign.TOP,
              margins: { top: 85, bottom: 85, left: 100, right: 100 },
              children: [
                new Paragraph({
                  spacing: { before: 0, after: line.deliveryTipVi ? 30 : 0, line: 250 },
                  children: [makeRun(line.vietnameseCue, { size: 21 })],
                }),
                ...(line.deliveryTipVi
                  ? [
                      new Paragraph({
                        spacing: { before: 0, after: 0, line: 240 },
                        children: [
                          makeRun('Nhấn giọng: ', {
                            bold: true,
                            italics: true,
                            size: 19,
                            color: PRIMARY_HEX,
                          }),
                          makeRun(line.deliveryTipVi, {
                            italics: true,
                            size: 19,
                            color: MUTED_COLOR,
                          }),
                        ],
                      }),
                    ]
                  : []),
              ],
            }),
          ],
        })
      ),
    ];

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: scriptRows,
      })
    );
  }

  // SECTION III: KEY PHYSICS TERMINOLOGY TABLE
  if (terms.length > 0) {
    children.push(sectionHeading('III. BẢNG THUẬT NGỮ VẬT LÍ TRỌNG TÂM & PHIÊN ÂM IPA'));

    const termRows: TableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('STT', 7),
          headerCell('Thuật ngữ tiếng Anh', 27),
          headerCell('Phiên âm IPA', 22),
          headerCell('Nghĩa Vật lí & Mẹo phát âm', 44),
        ],
      }),
      ...terms.map((t, idx) =>
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: 7, type: WidthType.PERCENTAGE },
              shading: {
                type: ShadingType.CLEAR,
                color: 'auto',
                fill: idx % 2 === 1 ? ZEBRA_BG : 'FFFFFF',
              },
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 75, bottom: 75, left: 60, right: 60 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 0 },
                  children: [makeRun(String(idx + 1), { bold: true, size: 21, color: PRIMARY_HEX })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 27, type: WidthType.PERCENTAGE },
              shading: {
                type: ShadingType.CLEAR,
                color: 'auto',
                fill: idx % 2 === 1 ? ZEBRA_BG : 'FFFFFF',
              },
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 75, bottom: 75, left: 100, right: 100 },
              children: [
                new Paragraph({
                  spacing: { before: 0, after: 0 },
                  children: [
                    makeRun(t.termEn, { bold: true, size: 22, color: SUBHEAD_HEX, noProof: false }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 22, type: WidthType.PERCENTAGE },
              shading: {
                type: ShadingType.CLEAR,
                color: 'auto',
                fill: idx % 2 === 1 ? ZEBRA_BG : 'FFFFFF',
              },
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 75, bottom: 75, left: 90, right: 90 },
              children: [
                new Paragraph({
                  spacing: { before: 0, after: 0 },
                  children: [makeRun(t.ipa || '', { italics: true, size: 20, color: MUTED_COLOR })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 44, type: WidthType.PERCENTAGE },
              shading: {
                type: ShadingType.CLEAR,
                color: 'auto',
                fill: idx % 2 === 1 ? ZEBRA_BG : 'FFFFFF',
              },
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 75, bottom: 75, left: 100, right: 100 },
              children: [
                new Paragraph({
                  spacing: { before: 0, after: t.pronunciationGuideVi ? 25 : 0, line: 245 },
                  children: [makeRun(t.meaningVi, { bold: true, size: 21 })],
                }),
                ...(t.pronunciationGuideVi
                  ? [
                      new Paragraph({
                        spacing: { before: 0, after: 0, line: 240 },
                        children: [
                          makeRun(t.pronunciationGuideVi, {
                            italics: true,
                            size: 19,
                            color: MUTED_COLOR,
                          }),
                        ],
                      }),
                    ]
                  : []),
              ],
            }),
          ],
        })
      ),
    ];

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: termRows,
      })
    );
  }

  // SECTION IV: FORMULAS TWO-LAYER READING TABLE
  if (formulas.length > 0) {
    children.push(sectionHeading('IV. BẢNG CÔNG THỨC VẬT LÍ & CÁCH ĐỌC HAI LỚP'));

    const formulaRows: TableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('STT', 6),
          headerCell('Công thức & Tên gọi', 26),
          headerCell('Lớp 1: Đọc biểu thức toán học', 32),
          headerCell('Lớp 2: Diễn đạt ý nghĩa Vật lí', 36),
        ],
      }),
      ...formulas.map((f, idx) =>
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: 6, type: WidthType.PERCENTAGE },
              shading: {
                type: ShadingType.CLEAR,
                color: 'auto',
                fill: idx % 2 === 1 ? ZEBRA_BG : 'FFFFFF',
              },
              verticalAlign: VerticalAlign.CENTER,
              margins: { top: 80, bottom: 80, left: 50, right: 50 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 0 },
                  children: [makeRun(String(idx + 1), { bold: true, size: 21, color: PRIMARY_HEX })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 26, type: WidthType.PERCENTAGE },
              shading: {
                type: ShadingType.CLEAR,
                color: 'auto',
                fill: idx % 2 === 1 ? ZEBRA_BG : 'FFFFFF',
              },
              verticalAlign: VerticalAlign.TOP,
              margins: { top: 80, bottom: 80, left: 95, right: 95 },
              children: [
                new Paragraph({
                  spacing: { before: 0, after: 35, line: 245 },
                  children: [makeRun(f.titleVi, { bold: true, size: 21, color: SUBHEAD_HEX })],
                }),
                new Paragraph({
                  spacing: { before: 0, after: 0, line: 245 },
                  children: [
                    makeRun(formatReadableMath(f.latex), {
                      bold: true,
                      size: 22,
                      color: PRIMARY_HEX,
                    }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 32, type: WidthType.PERCENTAGE },
              shading: {
                type: ShadingType.CLEAR,
                color: 'auto',
                fill: idx % 2 === 1 ? ZEBRA_BG : 'FFFFFF',
              },
              verticalAlign: VerticalAlign.TOP,
              margins: { top: 80, bottom: 80, left: 95, right: 95 },
              children: [
                new Paragraph({
                  spacing: { before: 0, after: 0, line: 250 },
                  children: [makeRun(formatReadableMath(f.mathReading), { size: 21, noProof: false })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 36, type: WidthType.PERCENTAGE },
              shading: {
                type: ShadingType.CLEAR,
                color: 'auto',
                fill: idx % 2 === 1 ? ZEBRA_BG : 'FFFFFF',
              },
              verticalAlign: VerticalAlign.TOP,
              margins: { top: 80, bottom: 80, left: 95, right: 95 },
              children: [
                new Paragraph({
                  spacing: { before: 0, after: 0, line: 250 },
                  children: [makeRun(formatReadableMath(f.physicsMeaning), { size: 21, noProof: false })],
                }),
              ],
            }),
          ],
        })
      ),
    ];

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: formulaRows,
      })
    );
  }

  // SECTION V: LAWS & DEFINITIONS (if present)
  if (laws.length > 0) {
    children.push(sectionHeading('V. PHÁT BIỂU ĐỊNH LUẬT / ĐỊNH NGHĨA BẰNG TIẾNG ANH'));

    const lawRows: TableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [
          headerCell('Định luật / Khái niệm', 28),
          headerCell('Phát biểu chuẩn trên lớp (English)', 72),
        ],
      }),
      ...laws.map((law, idx) =>
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: 28, type: WidthType.PERCENTAGE },
              shading: {
                type: ShadingType.CLEAR,
                color: 'auto',
                fill: idx % 2 === 1 ? ZEBRA_BG : 'FFFFFF',
              },
              verticalAlign: VerticalAlign.TOP,
              margins: { top: 80, bottom: 80, left: 100, right: 100 },
              children: [
                new Paragraph({
                  spacing: { before: 0, after: 25 },
                  children: [makeRun(law.nameVi, { bold: true, size: 21, color: SUBHEAD_HEX })],
                }),
                new Paragraph({
                  spacing: { before: 0, after: 0 },
                  children: [
                    makeRun(law.nameEn, { italics: true, size: 20, color: MUTED_COLOR, noProof: false }),
                  ],
                }),
              ],
            }),
            new TableCell({
              width: { size: 72, type: WidthType.PERCENTAGE },
              shading: {
                type: ShadingType.CLEAR,
                color: 'auto',
                fill: idx % 2 === 1 ? ZEBRA_BG : 'FFFFFF',
              },
              verticalAlign: VerticalAlign.TOP,
              margins: { top: 80, bottom: 80, left: 110, right: 110 },
              children: [
                new Paragraph({
                  spacing: { before: 0, after: law.simpleEn ? 40 : 0, line: 255 },
                  children: [
                    makeRun('Bản chuẩn: ', { bold: true, size: 21, color: PRIMARY_HEX }),
                    makeRun(formatReadableMath(law.standardEn), { size: 21, noProof: false }),
                  ],
                }),
                ...(law.simpleEn
                  ? [
                      new Paragraph({
                        spacing: { before: 0, after: 0, line: 250 },
                        children: [
                          makeRun('Bản dễ nói: ', { bold: true, italics: true, size: 20, color: MUTED_COLOR }),
                          makeRun(formatReadableMath(law.simpleEn), {
                            italics: true,
                            size: 20,
                            color: MUTED_COLOR,
                            noProof: false,
                          }),
                        ],
                      }),
                    ]
                  : []),
              ],
            }),
          ],
        })
      ),
    ];

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        borders: TABLE_BORDERS,
        rows: lawRows,
      })
    );
  }

  // Official Print-Ready Signature Block (Chuẩn hồ sơ Tổ chuyên môn)
  children.push(
    new Paragraph({ spacing: { before: 260, after: 40 }, children: [] }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      borders: NO_BORDERS,
      rows: [
        new TableRow({
          cantSplit: true,
          children: [
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: NO_BORDERS,
              margins: { top: 40, bottom: 40, left: 60, right: 60 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 20 },
                  children: [makeRun('DUYỆT CỦA TỔ CHUYÊN MÔN', { bold: true, size: 22, color: PRIMARY_HEX })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 460 },
                  children: [makeRun('(Ký, ghi rõ họ tên)', { italics: true, size: 20, color: MUTED_COLOR })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 0 },
                  children: [makeRun('................................................', { bold: true, size: 21 })],
                }),
              ],
            }),
            new TableCell({
              width: { size: 50, type: WidthType.PERCENTAGE },
              borders: NO_BORDERS,
              margins: { top: 40, bottom: 40, left: 60, right: 60 },
              children: [
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 20 },
                  children: [
                    makeRun('Hà Nội, ngày ..... tháng ..... năm 2026', {
                      italics: true,
                      size: 20,
                      color: MUTED_COLOR,
                    }),
                  ],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 20 },
                  children: [makeRun('GIÁO VIÊN SOẠN GIẢNG', { bold: true, size: 22, color: PRIMARY_HEX })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 380 },
                  children: [makeRun('(Ký, ghi rõ họ tên)', { italics: true, size: 20, color: MUTED_COLOR })],
                }),
                new Paragraph({
                  alignment: AlignmentType.CENTER,
                  spacing: { before: 0, after: 0 },
                  children: [makeRun(cleanTeacher, { bold: true, size: 21 })],
                }),
              ],
            }),
          ],
        }),
      ],
    })
  );

  return new Document({
    styles: {
      default: {
        document: {
          run: {
            font: FONT,
            size: 24,
            color: TEXT_COLOR,
          },
          paragraph: {
            spacing: { line: 276, after: 60 },
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906, // A4 210mm
              height: 16838, // A4 297mm
            },
            margin: {
              top: 1020, // 1.8 cm
              bottom: 1020, // 1.8 cm
              left: 1304, // 2.3 cm (standard hole-punch / binding left margin)
              right: 907, // 1.6 cm
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                border: {
                  bottom: { style: BorderStyle.SINGLE, size: 4, color: INNER_BORDER_HEX, space: 3 },
                },
                children: [
                  makeRun(
                    `Kế hoạch bài dạy song ngữ · Vật lí ${grade} · ${cleanTitle.slice(0, 70)}`,
                    { italics: true, size: 18, color: MUTED_COLOR }
                  ),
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
                border: {
                  top: { style: BorderStyle.SINGLE, size: 4, color: INNER_BORDER_HEX, space: 3 },
                },
                children: [
                  makeRun('PHY-ENGLISH · Luyện trước khi dạy – Tự tin khi đứng lớp    |    Trang ', {
                    italics: true,
                    size: 18,
                    color: MUTED_COLOR,
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: FONT,
                    size: 18,
                    bold: true,
                    color: PRIMARY_HEX,
                  }),
                  makeRun(' / ', { size: 18, color: MUTED_COLOR }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    font: FONT,
                    size: 18,
                    bold: true,
                    color: PRIMARY_HEX,
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });
}
