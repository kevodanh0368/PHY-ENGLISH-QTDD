export interface FidelityFlag {
  originalExcerpt: string;
  concernVi: string;
  suggestionVi: string;
}

export interface BilingualSectionInput {
  id: string;
  headingVi: string;
  headingEn: string;
  contentVi: string;
  contentEn: string;
}

/**
 * Bộ quy tắc câu lệnh dịch chuẩn Vật lí do nhóm dự án PHY-ENGLISH thiết kế.
 * Nguyên tắc cốt lõi:
 * - Giáo viên sử dụng dịch vụ tự chịu trách nhiệm về tính đúng đắn của kiến thức Vật lí trong giáo án gốc nạp vào.
 * - Nhiệm vụ của hệ thống là đảm bảo AI dịch trung thành 100%, chuẩn thuật ngữ – công thức – đơn vị SI so với bản gốc,
 *   và đối chiếu tự động để bắt lỗi dịch sai/thiếu ý.
 */
export const PHYSICS_TRANSLATION_LOCK_RULES = `
QUY TẮC KHÓA CHUẨN DỊCH THUẬT VẬT LÍ (BẮT BUỘC TUÂN THỦ):
A. RANH GIỚI TRÁCH NHIỆM:
   - Kiến thức chuyên môn Vật lí trong giáo án gốc thuộc trách nhiệm của giáo viên nạp bài.
   - TUYỆT ĐỐI KHÔNG tự ý sửa đổi, bình luận đúng/sai, thêm mới hay lược bỏ kiến thức Vật lí từ bản gốc tiếng Việt.
   - Nhiệm vụ duy nhất là chuyển ngữ sang tiếng Anh sư phạm Vật lí TRUNG THÀNH 100% với bản gốc.

B. KHÓA CHUẨN CÁC CẶP THUẬT NGỮ VẬT LÍ DỄ DỊCH NHẦM (KHÔNG ĐƯỢC ĐÁNH TRÁO):
   1. "quãng đường" -> "distance" (KHÔNG dịch thành displacement).
   2. "độ dịch chuyển" -> "displacement" (KHÔNG dịch thành distance).
   3. "tốc độ" -> "speed" (KHÔNG dịch thành velocity).
   4. "vận tốc" -> "velocity" (KHÔNG dịch thành speed).
   5. "khối lượng" -> "mass" (KHÔNG dịch thành weight).
   6. "trọng lượng" -> "weight"; "trọng lực" -> "gravitational force" / "gravity" / "weight" (KHÔNG dịch thành mass).
   7. "nhiệt lượng" -> "heat" / "thermal energy" (KHÔNG dịch thành temperature).
   8. "nhiệt độ" -> "temperature" (KHÔNG dịch thành heat).
   9. "động lượng" -> "momentum" (KHÔNG dịch thành impulse).
   10. "xung lượng (của lực)" -> "impulse" (KHÔNG dịch thành momentum).
   11. "lực hướng tâm" -> "centripetal force" (TUYỆT ĐỐI KHÔNG dịch thành centrifugal force).
   12. "lực li tâm" -> "centrifugal force".
   13. "công (cơ học)" -> "work"; "công suất" -> "power" (KHÔNG đánh tráo work và power).
   14. "từ thông" -> "magnetic flux"; "cảm ứng từ" -> "magnetic field" / "magnetic flux density" / "magnetic induction".
   15. "gia tốc rơi tự do" -> "acceleration due to gravity" / "free-fall acceleration"; "hiệu điện thế" -> "potential difference" / "voltage"; "suất điện động" -> "electromotive force (emf)".

C. BẢO TOÀN TUYỆT ĐỐI CÔNG THỨC, CON SỐ, KÝ HIỆU & ĐƠN VỊ SI:
   - Giữ nguyên 100% giá trị số, hằng số, số mũ, dấu vectơ và đơn vị SI (m/s, m/s², km/h, N, J, W, Pa, Hz, rad/s, V, A, Ω, T, Wb, kg...) đúng như giáo án gốc (chỉ đổi dấu phẩy thập phân kiểu Việt như 9,8 sang 9.8 ở cột tiếng Anh).
   - Giữ nguyên ký hiệu đại lượng theo giáo án của giáo viên (ví dụ U, s, d, A, ω, Φ); nếu ký hiệu quốc tế thường viết khác (ví dụ U vs V cho hiệu điện thế), vẫn giữ nhất quán và có thể ghi chú ngắn trong verificationFlags để giáo viên biết.

D. MỤC ĐÍCH CỦA MẢNG verificationFlags:
   - CHỈ dùng để báo các điểm có nguy cơ DỊCH CHƯA SÁT BẢN GỐC (câu gốc viết tắt, đa nghĩa, hoặc khác biệt ký hiệu giữa SGK Việt Nam và tiếng Anh quốc tế) để giáo viên kiểm tra đối chiếu lại bản dịch. KHÔNG chấm điểm hay phê bình kiến thức gốc của giáo viên.
`.trim();

interface ConfusableRule {
  viPattern: RegExp;
  viExcludePattern?: RegExp;
  requiredEnPattern: RegExp;
  forbiddenEnPattern?: RegExp;
  viLabel: string;
  expectedEnLabel: string;
  mistakenEnLabel?: string;
}

const CONFUSABLE_PHYSICS_RULES: ConfusableRule[] = [
  {
    viPattern: /\bđộ dịch chuyển\b/i,
    viExcludePattern: /\bquãng đường\b/i,
    requiredEnPattern: /\bdisplacement(s)?\b/i,
    forbiddenEnPattern: /\bdistance(s)?\b/i,
    viLabel: 'độ dịch chuyển',
    expectedEnLabel: 'displacement',
    mistakenEnLabel: 'distance',
  },
  {
    viPattern: /\bquãng đường\b/i,
    viExcludePattern: /\bđộ dịch chuyển\b/i,
    requiredEnPattern: /\b(distance(s)?|path length)\b/i,
    forbiddenEnPattern: /\bdisplacement(s)?\b/i,
    viLabel: 'quãng đường',
    expectedEnLabel: 'distance',
    mistakenEnLabel: 'displacement',
  },
  {
    viPattern: /\bvận tốc\b/i,
    viExcludePattern: /\btốc độ\b/i,
    requiredEnPattern: /\bvelocit(y|ies)\b/i,
    forbiddenEnPattern: /\bspeed(s)?\b/i,
    viLabel: 'vận tốc',
    expectedEnLabel: 'velocity',
    mistakenEnLabel: 'speed',
  },
  {
    viPattern: /\btốc độ\b/i,
    viExcludePattern: /\bvận tốc\b/i,
    requiredEnPattern: /\bspeed(s)?\b/i,
    forbiddenEnPattern: /\bvelocit(y|ies)\b/i,
    viLabel: 'tốc độ',
    expectedEnLabel: 'speed',
    mistakenEnLabel: 'velocity',
  },
  {
    viPattern: /\bkhối lượng\b/i,
    viExcludePattern: /\b(trọng lượng|trọng lực|cân nặng)\b/i,
    requiredEnPattern: /\bmass(es)?\b/i,
    forbiddenEnPattern: /\bweight(s)?\b/i,
    viLabel: 'khối lượng',
    expectedEnLabel: 'mass',
    mistakenEnLabel: 'weight',
  },
  {
    viPattern: /\btrọng lượng\b/i,
    viExcludePattern: /\bkhối lượng\b/i,
    requiredEnPattern: /\bweight(s)?\b/i,
    forbiddenEnPattern: /\bmass(es)?\b/i,
    viLabel: 'trọng lượng',
    expectedEnLabel: 'weight',
    mistakenEnLabel: 'mass',
  },
  {
    viPattern: /\bnhiệt lượng\b/i,
    viExcludePattern: /\bnhiệt độ\b/i,
    requiredEnPattern: /\b(heat|thermal energy)\b/i,
    forbiddenEnPattern: /\btemperature(s)?\b/i,
    viLabel: 'nhiệt lượng',
    expectedEnLabel: 'heat / thermal energy',
    mistakenEnLabel: 'temperature',
  },
  {
    viPattern: /\bnhiệt độ\b/i,
    viExcludePattern: /\bnhiệt lượng\b/i,
    requiredEnPattern: /\btemperature(s)?\b/i,
    viLabel: 'nhiệt độ',
    expectedEnLabel: 'temperature',
  },
  {
    viPattern: /\bđộng lượng\b/i,
    viExcludePattern: /\bxung lượng\b/i,
    requiredEnPattern: /\bmomentum\b/i,
    forbiddenEnPattern: /\bimpulse\b/i,
    viLabel: 'động lượng',
    expectedEnLabel: 'momentum',
    mistakenEnLabel: 'impulse',
  },
  {
    viPattern: /\bxung lượng\b/i,
    viExcludePattern: /\bđộng lượng\b/i,
    requiredEnPattern: /\bimpulse\b/i,
    forbiddenEnPattern: /\bmomentum\b/i,
    viLabel: 'xung lượng',
    expectedEnLabel: 'impulse',
    mistakenEnLabel: 'momentum',
  },
  {
    viPattern: /\blực hướng tâm\b/i,
    viExcludePattern: /\blực li tâm\b/i,
    requiredEnPattern: /\bcentripetal\b/i,
    forbiddenEnPattern: /\bcentrifugal\b/i,
    viLabel: 'lực hướng tâm',
    expectedEnLabel: 'centripetal force',
    mistakenEnLabel: 'centrifugal force',
  },
  {
    viPattern: /\btừ thông\b/i,
    viExcludePattern: /\bcảm ứng từ\b/i,
    requiredEnPattern: /\b(magnetic\s+flux|flux)\b/i,
    viLabel: 'từ thông',
    expectedEnLabel: 'magnetic flux',
  },
  {
    viPattern: /\bcông suất\b/i,
    viExcludePattern: /\bcông cơ học\b|\bsinh công\b/i,
    requiredEnPattern: /\bpower\b/i,
    viLabel: 'công suất',
    expectedEnLabel: 'power',
  },
  {
    viPattern: /\bsuất điện động\b/i,
    requiredEnPattern: /\b(electromotive force|emf)\b/i,
    viLabel: 'suất điện động',
    expectedEnLabel: 'electromotive force (emf)',
  },
];

function truncateExcerpt(text: string, maxLen = 110): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen - 1)}…`;
}

/**
 * Rút trích các cụm "số + đơn vị Vật lí" trong văn bản tiếng Việt để đối chiếu sang cột tiếng Anh.
 * Ví dụ: "9,8 m/s²", "10 m/s", "50 Hz", "220 V", "0,5 kg"
 */
function extractNumericUnitTokens(text: string): Array<{ raw: string; normalizedNumber: string; unit: string }> {
  const regex = /(\d+(?:[.,]\d+)?)\s*(m\/s²|m\/s2|m\/s\^2|m\/s|km\/h|rad\/s|Hz|kHz|MHz|mN|kN|N|kJ|J|kW|MW|W|kPa|Pa|mV|kV|V|mA|A|kΩ|MΩ|Ω|mT|T|mWb|Wb|kg|cm|mm|nm|μm|°C|eV)\b/g;
  const results: Array<{ raw: string; normalizedNumber: string; unit: string }> = [];
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    results.push({
      raw: match[0],
      normalizedNumber: match[1].replace(',', '.'),
      unit: match[2],
    });
  }
  return results;
}

function normalizeUnitForSearch(unit: string): string[] {
  if (unit === 'm/s²' || unit === 'm/s2' || unit === 'm/s^2') {
    return ['m/s²', 'm/s2', 'm/s^2', 'm\\cdot s^{-2}', 'm s^{-2}', 'm·s⁻²', 'meters per second squared', 'metres per second squared'];
  }
  if (unit === 'Ω') {
    return ['Ω', '\\Omega', 'ohm'];
  }
  if (unit === '°C') {
    return ['°C', '^\\circ C', 'degrees Celsius', 'degree Celsius'];
  }
  return [unit];
}

/**
 * Bộ kiểm tra tự động đối chiếu bản dịch tiếng Anh với giáo án tiếng Việt gốc.
 * Chỉ bắt lỗi DỊCH SAI / DỊCH THIẾU / LỆCH THUẬT NGỮ / RƠI SỐ LIỆU & ĐƠN VỊ SI so với bản gốc,
 * không phán xét hay sửa kiến thức Vật lí gốc của giáo viên.
 */
export function auditTranslationFidelity(sections: BilingualSectionInput[]): FidelityFlag[] {
  const flags: FidelityFlag[] = [];
  const seenKeys = new Set<string>();

  const pushFlag = (key: string, flag: FidelityFlag) => {
    if (seenKeys.has(key) || flags.length >= 20) return;
    seenKeys.add(key);
    flags.push(flag);
  };

  for (const sec of sections) {
    const linesVi = (sec.contentVi || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const linesEn = (sec.contentEn || '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    // 1. Đối chiếu mức độ đầy đủ theo từng dòng (phát hiện AI tự ý tóm tắt/cắt bớt)
    if (linesVi.length >= 3 && linesEn.length < Math.floor(linesVi.length * 0.7)) {
      pushFlag(`completeness-${sec.id}`, {
        originalExcerpt: `${sec.headingVi} (${linesVi.length} ý gốc)`,
        concernVi: `Cảnh báo đối chiếu bản dịch: Cột tiếng Anh chỉ có ${linesEn.length} dòng trong khi cột tiếng Việt gốc có ${linesVi.length} dòng — có thể AI đã gộp hoặc dịch thiếu ý.`,
        suggestionVi: `Thầy/cô rà lại mục “${sec.headingVi}” và bấm “Sửa” nếu cần bổ sung đầy đủ từng gạch đầu dòng tương ứng 1-1.`,
      });
    }

    // 2. Đối chiếu cặp thuật ngữ Vật lí dễ dịch nhầm trên từng cặp dòng 1-1 (khi số dòng khớp) hoặc toàn mục
    const pairCount = linesVi.length === linesEn.length ? linesVi.length : 0;
    if (pairCount > 0) {
      for (let i = 0; i < pairCount; i++) {
        const lineVi = linesVi[i];
        const lineEn = linesEn[i];
        for (const rule of CONFUSABLE_PHYSICS_RULES) {
          if (!rule.viPattern.test(lineVi)) continue;
          if (rule.viExcludePattern && rule.viExcludePattern.test(lineVi)) continue;

          const hasExpected = rule.requiredEnPattern.test(lineEn);
          const hasMistaken = rule.forbiddenEnPattern ? rule.forbiddenEnPattern.test(lineEn) : false;

          if (!hasExpected && hasMistaken) {
            pushFlag(`term-${sec.id}-${i}-${rule.viLabel}`, {
              originalExcerpt: truncateExcerpt(lineVi),
              concernVi: `Đối chiếu thuật ngữ Vật lí: Bản gốc dùng “${rule.viLabel}”, nhưng bản dịch tiếng Anh lại xuất hiện “${rule.mistakenEnLabel}” và thiếu “${rule.expectedEnLabel}”.`,
              suggestionVi: `Kiểm tra lại dòng tương ứng ở cột tiếng Anh và thay bằng “${rule.expectedEnLabel}” để khớp đúng thuật ngữ bản gốc.`,
            });
          } else if (!hasExpected && lineVi.length >= 15) {
            // Only flag missing expected term when the Vietnamese line clearly focuses on that concept
            pushFlag(`term-miss-${sec.id}-${i}-${rule.viLabel}`, {
              originalExcerpt: truncateExcerpt(lineVi),
              concernVi: `Đối chiếu thuật ngữ Vật lí: Bản gốc có nhắc “${rule.viLabel}” nhưng dòng dịch tiếng Anh chưa thấy cụm chuẩn “${rule.expectedEnLabel}”.`,
              suggestionVi: `Đối chiếu lại bản dịch cột tiếng Anh của dòng này xem AI có diễn giải khác đi so với bản gốc không.`,
            });
          }
        }
      }
    } else {
      // Fallback: section-level check for mistaken confusable terms only (strict to avoid false positives)
      const fullVi = sec.contentVi || '';
      const fullEn = sec.contentEn || '';
      for (const rule of CONFUSABLE_PHYSICS_RULES) {
        if (!rule.forbiddenEnPattern) continue;
        if (!rule.viPattern.test(fullVi)) continue;
        if (rule.viExcludePattern && rule.viExcludePattern.test(fullVi)) continue;
        if (!rule.requiredEnPattern.test(fullEn) && rule.forbiddenEnPattern.test(fullEn)) {
          pushFlag(`sec-term-${sec.id}-${rule.viLabel}`, {
            originalExcerpt: `${sec.headingVi} (chứa “${rule.viLabel}”)`,
            concernVi: `Đối chiếu thuật ngữ Vật lí: Bản gốc dùng “${rule.viLabel}” nhưng bản dịch tiếng Anh lại dùng “${rule.mistakenEnLabel}” thay vì “${rule.expectedEnLabel}”.`,
            suggestionVi: `Rà lại mục “${sec.headingVi}” và chỉnh về thuật ngữ chuẩn “${rule.expectedEnLabel}”.`,
          });
        }
      }
    }

    // 3. Đối chiếu con số kèm đơn vị SI giữa cột gốc Việt và cột dịch Anh
    const numericUnitsVi = extractNumericUnitTokens(sec.contentVi || '');
    const enNormalized = (sec.contentEn || '').replace(/,/g, '.');
    for (const token of numericUnitsVi) {
      const escapedNum = token.normalizedNumber.replace('.', '\\.');
      const hasNumber = new RegExp(`(?:^|[^\\d])${escapedNum}(?!\\d)`).test(enNormalized);
      const unitVariants = normalizeUnitForSearch(token.unit);
      const hasUnit = unitVariants.some((u) => enNormalized.includes(u));

      if (!hasNumber || !hasUnit) {
        pushFlag(`num-unit-${sec.id}-${token.raw}`, {
          originalExcerpt: `${sec.headingVi}: “${token.raw}”`,
          concernVi: `Đối chiếu số liệu & đơn vị SI: Bản gốc có giá trị “${token.raw}” nhưng bản dịch tiếng Anh đang bị thiếu hoặc sai lệch con số/đơn vị tương ứng.`,
          suggestionVi: `Kiểm tra lại mục “${sec.headingVi}” ở cột tiếng Anh để bảo toàn đúng số liệu “${token.normalizedNumber} ${token.unit}” như bản gốc.`,
        });
      }
    }
  }

  return flags;
}
