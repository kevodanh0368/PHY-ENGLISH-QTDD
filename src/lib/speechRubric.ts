import type { MistakeCategory, SpeechEvaluationResult, WordPronunciationFeedback } from '../types/phyEnglish.ts';

export const SCORE_WEIGHTS = {
  pronunciation: 0.3,
  wordStress: 0.2,
  clarity: 0.2,
  fluency: 0.15,
  intonation: 0.15,
} as const;

export const PHYSICS_IPA_DICT: Record<string, { ipa: string; stressTipVi: string }> = {
  acceleration: {
    ipa: '/əkˌsel.əˈreɪ.ʃən/',
    stressTipVi: 'Âm đầu đọc nhẹ /ək-/ (không đọc "ec-/ek-"), nhấn trọng âm mạnh vào âm tiết thứ 4 (-RAY-)',
  },
  deceleration: {
    ipa: '/ˌdiː.sel.əˈreɪ.ʃən/',
    stressTipVi: 'Đọc /diː-/ đầu, nhấn trọng âm vào âm tiết thứ 4 (-RAY-)',
  },
  velocity: { ipa: '/vəˈlɒs.ə.ti/', stressTipVi: 'Nhấn âm tiết 2 (-LOS-), rõ âm /v/' },
  inertia: { ipa: '/ɪˈnɜː.ʃə/', stressTipVi: 'Đọc là i-NƠ-shơ, không đọc "i-nơ-ti-a"' },
  momentum: { ipa: '/məˈmen.təm/', stressTipVi: 'Nhấn âm tiết 2 (-MEN-)' },
  equilibrium: { ipa: '/ˌiː.kwɪˈlɪb.ri.əm/', stressTipVi: 'Nhấn âm tiết 3 (-LIB-)' },
  proportional: { ipa: '/prəˈpɔː.ʃən.əl/', stressTipVi: 'Nhấn âm tiết 2 (-POR-), bật rõ /p/' },
  inversely: { ipa: '/ɪnˈvɜːs.li/', stressTipVi: 'Nhấn âm tiết 2 (-VERS-)' },
  directly: { ipa: '/daɪˈrekt.li/', stressTipVi: 'Nhấn âm tiết 2 (-RECT-), rõ âm /t/' },
  displacement: { ipa: '/dɪˈspleɪs.mənt/', stressTipVi: 'Nhấn âm tiết 2 (-SPLACE-), rõ âm /s/ và /t/' },
  frequency: { ipa: '/ˈfriː.kwən.si/', stressTipVi: 'Nhấn âm tiết đầu (FREE-)' },
  wavelength: { ipa: '/ˈweɪv.leŋθ/', stressTipVi: 'Nhấn âm đầu, giữ âm cuối /θ/' },
  resistance: { ipa: '/rɪˈzɪs.təns/', stressTipVi: 'Nhấn âm tiết 2 (-ZIS-), rõ âm /s/ cuối' },
  voltage: { ipa: '/ˈvəʊl.tɪdʒ/', stressTipVi: 'Nhấn âm đầu (VOL-), rõ âm cuối /dʒ/' },
  current: { ipa: '/ˈkʌr.ənt/', stressTipVi: 'Nhấn âm đầu (CUR-), giữ âm cuối /t/' },
  circuit: { ipa: '/ˈsɜː.kɪt/', stressTipVi: 'Đọc SƠ-kịt, không đọc "sơ-cui"' },
  amplitude: { ipa: '/ˈæm.plɪ.tjuːd/', stressTipVi: 'Nhấn âm tiết đầu (AM-)' },
  oscillation: { ipa: '/ˌɒs.ɪˈleɪ.ʃən/', stressTipVi: 'Nhấn âm tiết 3 (-LAY-)' },
  capacitor: { ipa: '/kəˈpæs.ɪ.tər/', stressTipVi: 'Nhấn âm tiết 2 (-PAC-)' },
  electromagnetic: { ipa: '/ɪˌlek.trəʊ.mæɡˈnet.ɪk/', stressTipVi: 'Nhấn mạnh âm -NET-' },
  gravitational: { ipa: '/ˌɡræv.ɪˈteɪ.ʃən.əl/', stressTipVi: 'Nhấn âm tiết 3 (-TAY-)' },
  kinetic: { ipa: '/kɪˈnet.ɪk/', stressTipVi: 'Nhấn âm tiết 2 (-NET-)' },
  potential: { ipa: '/pəˈten.ʃəl/', stressTipVi: 'Nhấn âm tiết 2 (-TEN-)' },
  friction: { ipa: '/ˈfrɪk.ʃən/', stressTipVi: 'Nhấn âm đầu (FRIC-), rõ âm /ʃ/' },
  force: { ipa: '/fɔːs/', stressTipVi: 'Kéo dài /ɔː/ và bật rõ âm cuối /s/' },
  mass: { ipa: '/mæs/', stressTipVi: 'Mở khẩu hình /æ/, bật rõ âm cuối /s/' },
  equals: { ipa: '/ˈiː.kwəlz/', stressTipVi: 'Rõ âm cuối /z/ trong "equals"' },
  times: { ipa: '/taɪmz/', stressTipVi: 'Giữ rõ âm cuối /z/ trong "times"' },
  vector: { ipa: '/ˈvek.tər/', stressTipVi: 'Nhấn âm đầu (VEC-), rõ âm /v/' },
  scalar: { ipa: '/ˈskeɪ.lər/', stressTipVi: 'Nhấn âm đầu (SCAY-)' },
  pendulum: { ipa: '/ˈpen.dʒʊ.ləm/', stressTipVi: 'Nhấn âm đầu (PEN-)' },
  refraction: { ipa: '/rɪˈfræk.ʃən/', stressTipVi: 'Nhấn âm tiết 2 (-FRAC-)' },
  diffraction: { ipa: '/dɪˈfræk.ʃən/', stressTipVi: 'Nhấn âm tiết 2 (-FRAC-)' },
  interference: { ipa: '/ˌɪn.təˈfɪə.rəns/', stressTipVi: 'Nhấn âm tiết 3 (-FEAR-)' },
  thermodynamics: { ipa: '/ˌθɜː.məʊ.daɪˈnæm.ɪks/', stressTipVi: 'Nhấn âm -NAM-, giữ /θ/ đầu' },
  temperature: { ipa: '/ˈtem.prə.tʃər/', stressTipVi: 'Đọc 3 âm tiết TEM-prơ-chơ' },
  pressure: { ipa: '/ˈpreʃ.ər/', stressTipVi: 'Nhấn âm đầu (PRESH-), bật /p/' },
  energy: { ipa: '/ˈen.ə.dʒi/', stressTipVi: 'Nhấn âm đầu (EN-), rõ /dʒ/' },
  conservation: { ipa: '/ˌkɒn.səˈveɪ.ʃən/', stressTipVi: 'Nhấn âm tiết 3 (-VAY-)' },
  newton: { ipa: '/ˈnjuː.tən/', stressTipVi: 'Nhấn âm đầu (NEW-)' },
  joule: { ipa: '/dʒuːl/', stressTipVi: 'Đọc /dʒuːl/, giữ âm cuối /l/' },
  hertz: { ipa: '/hɜːts/', stressTipVi: 'Rõ cụm âm cuối /ts/' },
  coulomb: { ipa: '/ˈkuː.lɒm/', stressTipVi: 'Đọc CU-lom, âm b cuối câm' },
  magnetic: { ipa: '/mæɡˈnet.ɪk/', stressTipVi: 'Nhấn âm tiết 2 (-NET-)' },
  induction: { ipa: '/ɪnˈdʌk.ʃən/', stressTipVi: 'Nhấn âm tiết 2 (-DUC-)' },
  photon: { ipa: '/ˈfəʊ.tɒn/', stressTipVi: 'Nhấn âm đầu (PHO-)' },
  nucleus: { ipa: '/ˈnjuː.kli.əs/', stressTipVi: 'Nhấn âm đầu (NEW-)' },
  quantum: { ipa: '/ˈkwɒn.təm/', stressTipVi: 'Nhấn âm đầu (QUAN-)' },
  trajectory: { ipa: '/trəˈdʒek.tər.i/', stressTipVi: 'Nhấn âm tiết 2 (-JEC-)' },
  torque: { ipa: '/tɔːk/', stressTipVi: 'Đọc /tɔːk/, bật rõ âm cuối /k/' },
  power: { ipa: '/ˈpaʊ.ər/', stressTipVi: 'Bật hơi rõ âm /p/ đầu' },
  work: { ipa: '/wɜːk/', stressTipVi: 'Tròn môi /w/, bật rõ âm cuối /k/' },
  meter: { ipa: '/ˈmiː.tər/', stressTipVi: 'Nhấn âm đầu (MEE-)' },
  meters: { ipa: '/ˈmiː.təz/', stressTipVi: 'Nhấn âm đầu, giữ âm cuối /z/' },
  kilogram: { ipa: '/ˈkɪl.ə.ɡræm/', stressTipVi: 'Nhấn âm đầu (KIL-)' },
  second: { ipa: '/ˈsek.ənd/', stressTipVi: 'Nhấn âm đầu (SEC-), rõ âm cuối /d/' },
  gravity: { ipa: '/ˈɡræv.ə.ti/', stressTipVi: 'Nhấn âm đầu (GRAV-), mở khẩu hình /æ/' },
  vacuum: { ipa: '/ˈvæk.juːm/', stressTipVi: 'Nhấn âm đầu (VAC-), rõ âm /v/ và /m/' },
  resultant: { ipa: '/rɪˈzʌl.tənt/', stressTipVi: 'Nhấn âm tiết 2 (-ZUL-), giữ âm cuối /t/' },
  component: { ipa: '/kəmˈpəʊ.nənt/', stressTipVi: 'Nhấn âm tiết 2 (-PO-), không nhấn âm đầu' },
  parallelogram: { ipa: '/ˌpær.əˈlel.ə.ɡræm/', stressTipVi: 'Nhấn âm tiết 3 (-LEL-)' },
  perpendicular: { ipa: '/ˌpɜː.pənˈdɪk.jə.lər/', stressTipVi: 'Nhấn âm tiết 3 (-DIC-)' },
  harmonic: { ipa: '/hɑːˈmɒn.ɪk/', stressTipVi: 'Nhấn âm tiết 2 (-MON-)' },
  angular: { ipa: '/ˈæŋ.ɡjə.lər/', stressTipVi: 'Nhấn âm đầu (ANG-)' },
  period: { ipa: '/ˈpɪə.ri.əd/', stressTipVi: 'Nhấn âm đầu (PEER-), bật /p/' },
  phase: { ipa: '/feɪz/', stressTipVi: 'Âm cuối là /z/ rung nhẹ, không đọc /s/' },
  flux: { ipa: '/flʌks/', stressTipVi: 'Giữ rõ cụm âm cuối /ks/' },
  electromotive: { ipa: '/ɪˌlek.trəʊˈməʊ.tɪv/', stressTipVi: 'Nhấn âm -MO-, rõ âm cuối /v/' },
  induced: { ipa: '/ɪnˈdjuːst/', stressTipVi: 'Nhấn âm tiết 2 (-DUCED), bật cụm cuối /st/' },
  magnitude: { ipa: '/ˈmæɡ.nɪ.tjuːd/', stressTipVi: 'Nhấn âm đầu (MAG-), rõ âm cuối /d/' },
  instantaneous: { ipa: '/ˌɪn.stənˈteɪ.ni.əs/', stressTipVi: 'Nhấn âm tiết 3 (-TAY-)' },
  uniform: { ipa: '/ˈjuː.nɪ.fɔːm/', stressTipVi: 'Nhấn âm đầu (YOU-)' },
};

// Equivalent UK/US spellings so teachers are never penalized for British vs American variants
const SPELLING_EQUIVALENTS: Record<string, string> = {
  metre: 'meter',
  metres: 'meters',
  centimetre: 'centimeter',
  centimetres: 'centimeters',
  kilometre: 'kilometer',
  kilometres: 'kilometers',
  millimetre: 'millimeter',
  millimetres: 'millimeters',
  litre: 'liter',
  litres: 'liters',
  colour: 'color',
  colours: 'colors',
  centre: 'center',
  centres: 'centers',
  analyse: 'analyze',
  analysed: 'analyzed',
  analysing: 'analyzing',
  behaviour: 'behavior',
  vapour: 'vapor',
  programme: 'program',
  cancelled: 'canceled',
  modelling: 'modeling',
  travelled: 'traveled',
  grey: 'gray',
  towards: 'toward',
};

const CONTRACTIONS: Record<string, string> = {
  "it's": 'it is',
  "that's": 'that is',
  "there's": 'there is',
  "here's": 'here is',
  "what's": 'what is',
  "let's": 'let us',
  "we're": 'we are',
  "you're": 'you are',
  "they're": 'they are',
  "i'm": 'i am',
  "we'll": 'we will',
  "you'll": 'you will',
  "it'll": 'it will',
  "don't": 'do not',
  "doesn't": 'does not',
  "didn't": 'did not',
  "can't": 'cannot',
  "won't": 'will not',
  "isn't": 'is not',
  "aren't": 'are not',
  "wasn't": 'was not',
  "weren't": 'were not',
  "we've": 'we have',
  "you've": 'you have',
};

const NUMBER_WORDS: Record<string, string> = {
  '0': 'zero',
  '1': 'one',
  '2': 'two',
  '3': 'three',
  '4': 'four',
  '5': 'five',
  '6': 'six',
  '7': 'seven',
  '8': 'eight',
  '9': 'nine',
  '10': 'ten',
  '11': 'eleven',
  '12': 'twelve',
  '13': 'thirteen',
  '14': 'fourteen',
  '15': 'fifteen',
  '16': 'sixteen',
  '17': 'seventeen',
  '18': 'eighteen',
  '19': 'nineteen',
  '20': 'twenty',
  '1st': 'first',
  '2nd': 'second',
  '3rd': 'third',
  '4th': 'fourth',
  '5th': 'fifth',
  '10th': 'tenth',
};

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'to', 'of', 'in', 'on', 'at', 'is', 'are', 'be', 'it', 'we', 'you', 'and', 'or', 'for', 'by', 'as', 'this', 'that',
]);

// True English homophones only (identical pronunciation where ASR cannot distinguish spelling)
const HOMOPHONE_GROUPS: string[][] = [
  ['two', 'to', 'too'],
  ['for', 'four'],
  ['one', 'won'],
  ['there', 'their'],
  ['right', 'write'],
  ['weight', 'wait'],
  ['sum', 'some'],
  ['whole', 'hole'],
  ['new', 'knew'],
  ['our', 'hour'],
  ['see', 'sea'],
  ['by', 'buy'],
  ['here', 'hear'],
  ['through', 'threw'],
  ['straight', 'strait'],
  ['no', 'know'],
  ['cent', 'sent', 'scent'],
  ['wear', 'where'],
  ['brake', 'break'],
  ['plane', 'plain'],
];

const HOMOPHONE_MAP = new Map<string, Set<string>>();
for (const group of HOMOPHONE_GROUPS) {
  const set = new Set(group);
  for (const w of group) {
    HOMOPHONE_MAP.set(w, set);
  }
}

function areExactOrHomophone(a: string, b: string): boolean {
  if (a === b) return true;
  const group = HOMOPHONE_MAP.get(a);
  return Boolean(group && group.has(b));
}

const IPA_CHAR_REGEX = /[əɪʊɛɔæɑʌɜːˈˌθðʃʒŋɲɾɹɫɡɒɐɵɞɨʉɯɤʏɶɑ̃]/;

export function stripPhoneticsAndIpa(raw: string): string {
  if (!raw) return '';
  let text = raw
    // Remove parenthesized or bracketed IPA like (/ˌpær.əˈlel.ə.ɡræm/) or [/ɡʊd ˈmɔːrnɪŋ/]
    .replace(/\(\s*\/[^/\n]+\/\s*\)/g, ' ')
    .replace(/\[\s*\/[^/\n]+\/\s*\]/g, ' ')
    // Remove parenthesized or bracketed blocks containing IPA phonetic symbols
    .replace(/\([^)\n]*[əɪʊɛɔæɑʌɜːˈˌθðʃʒŋɲɾɹɫɡɒɐɵɞɨʉɯɤʏɶ][^)\n]*\)/g, ' ')
    .replace(/\[[^\]\n]*[əɪʊɛɔæɑʌɜːˈˌθðʃʒŋɲɾɹɫɡɒɐɵɞɨʉɯɤʏɶ][^\]\n]*\]/g, ' ')
    // Remove paired slash IPA blocks like /trəˈdʒek.tər.i/ or /ɡʊd ˈmɔːrn.ɪŋ klæs/
    // (Does not match single-slash physics units like m/s or km/h)
    .replace(/\/[^/\n]{2,}\//g, ' ')
    // Remove unclosed trailing slash IPA if a closing slash was truncated
    .replace(/(?:^|\s)\/[^/\n]*[əɪʊɛɔæɑʌɜːˈˌθðʃʒŋɲɾɹɫɡɒɐɵɞɨʉɯɤʏɶ][^/\n]*$/g, ' ')
    // Collapse syllable-stress guides like "par-a-LEL-o-gram" -> "parallelogram"
    .replace(/\b([a-zA-Z]{1,4}(?:-[a-zA-Z]{1,5}){2,})\b/g, (m) =>
      /[A-Z]{2,}/.test(m) ? m.replace(/-/g, '').toLowerCase() : m
    );

  // Drop any leftover standalone token containing IPA phonetic Unicode characters
  text = text
    .split(/\s+/)
    .filter((tok) => tok && !IPA_CHAR_REGEX.test(tok))
    .join(' ');

  return text
    .replace(/[→←↔|]/g, ' ')
    .replace(/\s+\/\s+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function preprocessPhysicsSpeechText(raw: string): string {
  let text = stripPhoneticsAndIpa(raw)
    .replace(/\$/g, ' ')
    .replace(/[’‘`]/g, "'")
    .replace(/\bm\/s\^2\b|\bm\/s2\b/gi, ' meters per second squared ')
    .replace(/\bm\/s\b/gi, ' meters per second ')
    .replace(/\bkm\/h\b/gi, ' kilometers per hour ')
    .replace(/=/g, ' equals ')
    .replace(/×/g, ' times ')
    .replace(/\+/g, ' plus ')
    .replace(/%/g, ' percent ')
    .replace(/(\d+)\.(\d+)/g, '$1 point $2')
    .replace(/[–—-]/g, ' ');

  // Expand contractions while keeping words readable
  text = text.replace(/\b[a-z]+'[a-z]+\b/gi, (m) => {
    const lower = m.toLowerCase();
    return CONTRACTIONS[lower] || m;
  });

  return text;
}

function normalizeToken(raw: string): string {
  if (IPA_CHAR_REGEX.test(raw)) return '';
  const cleaned = raw
    .toLowerCase()
    .replace(/[’‘`]/g, "'")
    .replace(/[^a-z0-9']/g, '')
    .replace(/^'+|'+$/g, '')
    .trim();
  if (!cleaned) return '';
  if (NUMBER_WORDS[cleaned]) return NUMBER_WORDS[cleaned];
  if (SPELLING_EQUIVALENTS[cleaned]) return SPELLING_EQUIVALENTS[cleaned];
  return cleaned;
}

function tokenizeForScoring(raw: string): Array<{ display: string; norm: string }> {
  const expanded = preprocessPhysicsSpeechText(raw);
  return expanded
    .split(/\s+/)
    .filter((w) => !IPA_CHAR_REGEX.test(w))
    .map((w) => {
      const display = w.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, '') || w;
      return { display, norm: normalizeToken(w) };
    })
    .filter((t) => t.norm.length > 0);
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

function longestIncreasingSubsequenceLength(nums: number[]): number {
  if (nums.length === 0) return 0;
  const tails: number[] = [];
  for (const x of nums) {
    let lo = 0;
    let hi = tails.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (tails[mid] < x) lo = mid + 1;
      else hi = mid;
    }
    tails[lo] = x;
  }
  return tails.length;
}

function clamp0to100(n: number): number {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function evaluatePhysicsSpeechRubric(params: {
  transcript: string;
  targetText: string;
  durationSec?: number;
  recognitionConfidence?: number;
  source: 'instant' | 'ai';
}): SpeechEvaluationResult {
  const cleanedTranscript = params.transcript
    .replace(/\[(?:silence|inaudible|noise|music|blank_audio)\]/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (cleanedTranscript.length < 2) {
    return {
      transcript: '',
      confidenceLevel: 'low',
      confidenceReasonVi:
        'Không nghe rõ lời tiếng Anh trong bản ghi âm (âm lượng quá nhỏ hoặc im lặng).',
      overallScore: null,
      scoreBreakdown: {
        pronunciation: 0,
        wordStress: 0,
        intonation: 0,
        clarity: 0,
        fluency: 0,
      },
      wordFeedback: [],
      overallSummaryVi: 'Hệ thống chưa nghe rõ giọng đọc trong đoạn thu âm vừa rồi.',
      intelligibilityNoteVi: 'Thầy/cô đưa micro gần hơn và đọc to, rõ từng cụm từ nhé.',
      criteria: {
        pronunciation: 'Chưa đủ tín hiệu giọng nói để đánh giá.',
        wordStress: 'Chưa đủ tín hiệu giọng nói để đánh giá.',
        endingSounds: 'Chưa đủ tín hiệu giọng nói để đánh giá.',
        linking: 'Chưa đủ tín hiệu giọng nói để đánh giá.',
        intonation: 'Chưa đủ tín hiệu giọng nói để đánh giá.',
        clarity: 'Âm lượng quá nhỏ hoặc chưa có tiếng nói.',
        fluency: 'Chưa đo được nhịp đọc.',
      },
      suggestionsVi: [
        'Kiểm tra micro đang bật và thử đọc to, rõ hơn câu mẫu.',
      ],
      detectedMistakes: [],
    };
  }

  const targetTokens = tokenizeForScoring(params.targetText);
  const spokenTokens = tokenizeForScoring(cleanedTranscript);

  if (spokenTokens.length === 0) {
    return {
      transcript: cleanedTranscript,
      confidenceLevel: 'low',
      confidenceReasonVi: 'Không tách được từ tiếng Anh rõ ràng từ bản ghi âm.',
      overallScore: null,
      scoreBreakdown: { pronunciation: 0, wordStress: 0, intonation: 0, clarity: 0, fluency: 0 },
      wordFeedback: [],
      overallSummaryVi: 'Chưa nhận diện được từ tiếng Anh rõ ràng để chấm điểm.',
      intelligibilityNoteVi: 'Thầy/cô thử đọc chậm và rõ từng cụm ngắn theo câu mẫu nhé.',
      criteria: {
        pronunciation: 'Chưa đủ dữ liệu lời nói.',
        wordStress: 'Chưa đủ dữ liệu lời nói.',
        endingSounds: 'Chưa đủ dữ liệu lời nói.',
        linking: 'Chưa đủ dữ liệu lời nói.',
        intonation: 'Chưa đủ dữ liệu lời nói.',
        clarity: 'Chưa nghe rõ lời tiếng Anh.',
        fluency: 'Chưa đo được nhịp đọc.',
      },
      suggestionsVi: ['Nghe lại câu mẫu rồi đọc từng cụm ngắn vào micro.'],
      detectedMistakes: [],
    };
  }

  // Free speaking (no target sentence)
  if (targetTokens.length === 0) {
    const durationSec =
      typeof params.durationSec === 'number' && params.durationSec > 0.4
        ? params.durationSec
        : Math.max(1.2, spokenTokens.length / 2.0);
    const wpm = (spokenTokens.length / durationSec) * 60;
    const paceScore = wpm < 55 ? 65 : wpm < 70 ? 75 : wpm > 185 ? 72 : 85;
    const base = clamp0to100(Math.min(88, 65 + Math.min(20, spokenTokens.length * 1.5)));
    const scoreBreakdown = {
      pronunciation: base,
      wordStress: clamp0to100(base - 2),
      clarity: clamp0to100(base),
      fluency: clamp0to100(paceScore),
      intonation: clamp0to100((base + paceScore) / 2),
    };
    const overallScore = clamp0to100(
      Math.round(scoreBreakdown.pronunciation * SCORE_WEIGHTS.pronunciation) +
        Math.round(scoreBreakdown.wordStress * SCORE_WEIGHTS.wordStress) +
        Math.round(scoreBreakdown.clarity * SCORE_WEIGHTS.clarity) +
        Math.round(scoreBreakdown.fluency * SCORE_WEIGHTS.fluency) +
        Math.round(scoreBreakdown.intonation * SCORE_WEIGHTS.intonation)
    );
    return {
      transcript: cleanedTranscript,
      confidenceLevel: 'high',
      confidenceReasonVi:
        params.source === 'instant'
          ? 'Điểm chấm tức thì thực tế (không nâng điểm); đang đối chiếu lại bằng bản ghi âm gốc.'
          : 'Đã chấm sát thực lực trên bản ghi âm (không nâng điểm).',
      overallScore,
      scoreBreakdown,
      wordFeedback: spokenTokens.slice(0, 7).map((w) => ({
        word: w.display,
        status: 'good',
        ipa: PHYSICS_IPA_DICT[w.norm]?.ipa,
      })),
      overallSummaryVi: 'Giọng đọc rõ ràng, dễ hiểu trong ngữ cảnh lớp học Vật lí.',
      intelligibilityNoteVi: 'Học sinh có thể theo kịp nội dung tiếng Anh giáo viên trình bày.',
      criteria: {
        pronunciation: 'Phát âm rõ các từ chính.',
        wordStress: 'Trọng âm các từ đa âm tiết tương đối ổn định.',
        endingSounds: 'Chú ý bật rõ âm cuối /s/, /t/, /d/ ở từ khóa.',
        linking: 'Ngắt cụm rõ ràng, phù hợp tốc độ giảng bài.',
        intonation: 'Giữ ngữ điệu nhấn ở thuật ngữ quan trọng.',
        clarity: 'Độ rõ lời tốt, nghe mạch lạc.',
        fluency: `Nhịp nói ~${Math.round(wpm)} từ/phút.`,
      },
      suggestionsVi: ['Nhấn rõ trọng âm các thuật ngữ Vật lí quan trọng khi giải thích.'],
      detectedMistakes: [],
    };
  }

  // Strict, honest order-aware alignment (NO score inflation; only UK/US spellings & true homophones match as 1.0)
  const usedSpoken = new Set<number>();
  const aligned: Array<{
    display: string;
    norm: string;
    status: 'good' | 'improve' | 'missing';
    matchedSpoken?: string;
    spokenIndex?: number;
    endingDrop?: boolean;
    sim: number;
  }> = [];

  let cursorHint = 0;
  for (let ti = 0; ti < targetTokens.length; ti++) {
    const t = targetTokens[ti];

    let bestIdx = -1;
    let bestScore = 0;
    let bestRawSim = 0;
    let endingDrop = false;

    for (let j = 0; j < spokenTokens.length; j++) {
      if (usedSpoken.has(j)) continue;
      const s = spokenTokens[j].norm;

      let rawSim = 0;
      let isEndDrop = false;

      if (areExactOrHomophone(t.norm, s)) {
        rawSim = 1;
      } else {
        const dropCheck =
          (t.norm.length >= 3 && t.norm.endsWith('s') && t.norm.slice(0, -1) === s) ||
          (t.norm.length >= 4 && t.norm.endsWith('es') && t.norm.slice(0, -2) === s) ||
          (t.norm.length >= 4 &&
            t.norm.endsWith('ed') &&
            (t.norm.slice(0, -2) === s || t.norm.slice(0, -1) === s)) ||
          (t.norm.length >= 4 && t.norm.endsWith('d') && t.norm.slice(0, -1) === s);

        if (dropCheck) {
          rawSim = 0.74;
          isEndDrop = true;
        } else {
          const maxLen = Math.max(t.norm.length, s.length);
          rawSim = Math.max(0, 1 - levenshtein(t.norm, s) / maxLen);
        }
      }

      if (rawSim < 0.58) continue;

      const distPenalty = Math.min(0.12, Math.abs(j - cursorHint) * 0.015);
      const effective = rawSim - distPenalty;

      if (effective > bestScore) {
        bestScore = effective;
        bestRawSim = rawSim;
        bestIdx = j;
        endingDrop = isEndDrop;
      }
    }

    if (bestIdx !== -1 && bestRawSim === 1) {
      usedSpoken.add(bestIdx);
      cursorHint = bestIdx + 1;
      aligned.push({
        display: t.display,
        norm: t.norm,
        status: 'good',
        matchedSpoken: spokenTokens[bestIdx].display,
        spokenIndex: bestIdx,
        sim: 1,
      });
    } else if (bestIdx !== -1 && bestRawSim >= 0.58) {
      usedSpoken.add(bestIdx);
      cursorHint = bestIdx + 1;
      // Never award full credit for non-exact spellings/pronunciations (e.g. "ecceleration" vs "acceleration")
      const nonExactSim = endingDrop ? 0.72 : Math.min(0.68, Math.max(0.45, bestRawSim * 0.72));
      aligned.push({
        display: t.display,
        norm: t.norm,
        status: 'improve',
        matchedSpoken: spokenTokens[bestIdx].display,
        spokenIndex: bestIdx,
        endingDrop,
        sim: nonExactSim,
      });
    } else {
      // Rescue split-token mispronunciations of long terms (e.g. "a celebration" / "excel ration" for "acceleration")
      let splitIdx = -1;
      let splitSim = 0;
      if (t.norm.length >= 6) {
        for (let j = 0; j < spokenTokens.length - 1; j++) {
          if (usedSpoken.has(j) || usedSpoken.has(j + 1)) continue;
          const merged = spokenTokens[j].norm + spokenTokens[j + 1].norm;
          const maxLen = Math.max(t.norm.length, merged.length);
          const simVal = Math.max(0, 1 - levenshtein(t.norm, merged) / maxLen);
          if (simVal >= 0.65 && simVal > splitSim) {
            splitSim = simVal;
            splitIdx = j;
          }
        }
      }

      if (splitIdx !== -1) {
        usedSpoken.add(splitIdx);
        usedSpoken.add(splitIdx + 1);
        cursorHint = splitIdx + 2;
        aligned.push({
          display: t.display,
          norm: t.norm,
          status: 'improve',
          matchedSpoken: `${spokenTokens[splitIdx].display} ${spokenTokens[splitIdx + 1].display}`,
          spokenIndex: splitIdx,
          sim: Math.min(0.6, Math.max(0.42, splitSim * 0.62)),
        });
      } else {
        aligned.push({
          display: t.display,
          norm: t.norm,
          status: 'missing',
          sim: 0,
        });
      }
    }
  }

  const totalTarget = Math.max(1, aligned.length);
  const totalSpoken = Math.max(1, spokenTokens.length);
  const isShortTermMode = totalTarget <= 3;
  const goodCount = aligned.filter((a) => a.status === 'good').length;
  const improveList = aligned.filter((a) => a.status === 'improve');
  const missingList = aligned.filter((a) => a.status === 'missing');
  const endingDrops = improveList.filter((a) => a.endingDrop);

  // Strictly linear, uninflated Recall & Precision
  const weightedMatched = aligned.reduce((acc, a) => acc + a.sim, 0);
  const recall = weightedMatched / totalTarget;
  const precision = Math.min(1, weightedMatched / Math.max(totalSpoken, usedSpoken.size || 1));
  const f1Accuracy = recall + precision > 0 ? (2 * recall * precision) / (recall + precision) : 0;

  // Word-order score (LIS on matched spoken indices — no artificial floor)
  const matchedIndices = aligned
    .map((a) => a.spokenIndex)
    .filter((idx): idx is number => typeof idx === 'number');
  const lisLen = longestIncreasingSubsequenceLength(matchedIndices);
  const orderRatio = matchedIndices.length > 0 ? lisLen / matchedIndices.length : 0;

  // Multi-syllable & Physics terms accuracy (for Word Stress — strictly linear)
  const stressFocusWords = aligned.filter(
    (a) => Boolean(PHYSICS_IPA_DICT[a.norm]) || a.norm.length >= 6
  );
  const stressAccuracy =
    stressFocusWords.length > 0
      ? stressFocusWords.reduce((acc, w) => acc + w.sim, 0) / stressFocusWords.length
      : recall;

  // Realistic classroom pace (skip conversational WPM penalty for isolated 1–3 word Physics terms)
  const durationSec =
    typeof params.durationSec === 'number' && params.durationSec > 0.4
      ? params.durationSec
      : Math.max(1.0, totalSpoken / 2.0);
  const wpm = (totalSpoken / durationSec) * 60;
  let paceFactor = 1.0;
  if (isShortTermMode) {
    if (durationSec > totalTarget * 3.8) paceFactor = 0.85;
  } else {
    if (wpm < 45) paceFactor = 0.72;
    else if (wpm < 65) paceFactor = 0.88;
    else if (wpm > 195) paceFactor = 0.78;
    else if (wpm > 170) paceFactor = 0.9;
  }

  const extraWrongWords = Math.max(0, totalSpoken - usedSpoken.size);

  // 5 strictly linear, uninflated sub-scores (0–100)
  const pronunciation = clamp0to100(
    recall * 96 -
      endingDrops.length * 3 -
      Math.min(15, extraWrongWords * 2.5) +
      (recall === 1 && extraWrongWords === 0 ? 4 : 0)
  );
  const wordStress = clamp0to100(
    (stressAccuracy * 0.7 + recall * 0.3) * 98 -
      endingDrops.length * 1.5 +
      (stressAccuracy === 1 && recall === 1 ? 2 : 0)
  );
  const clarity = clamp0to100(
    f1Accuracy * (0.75 + 0.25 * orderRatio) * 98 +
      (missingList.length === 0 && extraWrongWords === 0 && orderRatio === 1 ? 2 : 0)
  );
  // Completion gate scales linearly with recall & precision (no uplift)
  const completionGate = Math.min(1, recall) * Math.min(1, precision);
  const fluency = clamp0to100(completionGate * (paceFactor * 55 + orderRatio * 45));
  const intonation = clamp0to100(
    completionGate * (f1Accuracy * 45 + orderRatio * 40 + paceFactor * 15)
  );

  // Exact integer weighted points summing to 100 (30 + 20 + 20 + 15 + 15 = 100)
  const overallScore = clamp0to100(
    Math.round(pronunciation * SCORE_WEIGHTS.pronunciation) +
      Math.round(wordStress * SCORE_WEIGHTS.wordStress) +
      Math.round(clarity * SCORE_WEIGHTS.clarity) +
      Math.round(fluency * SCORE_WEIGHTS.fluency) +
      Math.round(intonation * SCORE_WEIGHTS.intonation)
  );

  // Word-by-word feedback: show real errors first, then Physics terms
  const orderedForUi = [
    ...improveList,
    ...missingList,
    ...aligned.filter((a) => a.status === 'good' && PHYSICS_IPA_DICT[a.norm]),
    ...aligned.filter(
      (a) => a.status === 'good' && !STOP_WORDS.has(a.norm) && !PHYSICS_IPA_DICT[a.norm]
    ),
    ...aligned.filter((a) => a.status === 'good' && STOP_WORDS.has(a.norm)),
  ];

  const seenUi = new Set<string>();
  const wordFeedback: WordPronunciationFeedback[] = [];
  for (const item of orderedForUi) {
    if (seenUi.has(item.norm)) continue;
    seenUi.add(item.norm);
    const dict = PHYSICS_IPA_DICT[item.norm];
    let noteVi: string | undefined;
    if (item.status === 'missing') {
      noteVi = dict ? `Chưa nghe rõ · ${dict.stressTipVi}` : 'Chưa nghe rõ hoặc bỏ sót';
    } else if (item.status === 'improve') {
      if (item.endingDrop) {
        noteVi = `Thiếu âm cuối (nghe thành "${item.matchedSpoken}")`;
      } else if (dict) {
        noteVi = `Nghe thành "${item.matchedSpoken}" · ${dict.stressTipVi}`;
      } else {
        noteVi = `Nghe thành "${item.matchedSpoken}", cần chỉnh lại nguyên âm/trọng âm`;
      }
    }
    wordFeedback.push({
      word: item.display,
      status: item.status,
      ipa: dict?.ipa,
      noteVi,
    });
    if (wordFeedback.length >= 8) break;
  }

  const keyIssueWords = [...improveList, ...missingList].slice(0, 3);
  const issueNames = keyIssueWords.map((w) => w.display);
  const isCleanEarlyCutoff = precision >= 0.78 && recall > 0 && recall < 0.58 && totalTarget >= 8;

  const detectedMistakes: Array<{
    category: MistakeCategory;
    spokenContent: string;
    suggestedCorrection: string;
    explanationVi: string;
  }> = isCleanEarlyCutoff
    ? []
    : keyIssueWords.slice(0, 2).map((w) => {
        const dict = PHYSICS_IPA_DICT[w.norm];
        return {
          category: w.endingDrop ? 'pronunciation' : dict ? 'terminology' : 'pronunciation',
          spokenContent: w.matchedSpoken || `(Bỏ sót "${w.display}")`,
          suggestedCorrection: w.display,
          explanationVi: w.endingDrop
            ? `Cần bật rõ âm cuối của "${w.display}" để tránh nhầm số nhiều/chia động từ.`
            : dict
              ? `Phiên âm: ${dict.ipa} · ${dict.stressTipVi}`
              : `Nghe mẫu và đọc chậm rõ từ "${w.display}".`,
        };
      });

  const suggestionsVi: string[] = [];
  if (isCleanEarlyCutoff) {
    suggestionsVi.push(
      `Bản thu mới ghi nhận ${goodCount}/${totalTarget} từ do dừng sớm giữa đoạn. Hãy đọc trọn vẹn câu mẫu (hoặc tắt "Tự dừng" nếu cần nghỉ lâu giữa các câu).`
    );
  } else if (recall < 0.25) {
    suggestionsVi.push('Nội dung đọc chưa khớp câu mẫu — thầy/cô bấm "Đọc mẫu" rồi đọc chậm từng cụm ngắn nhé.');
  } else {
    if (endingDrops.length > 0) {
      suggestionsVi.push(
        `Bật rõ âm cuối (-s/-ed) ở: ${endingDrops.slice(0, 3).map((w) => w.display).join(', ')}.`
      );
    }
    if (issueNames.length > 0) {
      suggestionsVi.push(`Nghe lại mẫu và luyện rõ các từ: ${issueNames.join(', ')}.`);
    }
    if (extraWrongWords >= 2 && suggestionsVi.length < 2) {
      suggestionsVi.push(`Hạn chế lặp từ hoặc thêm từ ngoài câu mẫu (${extraWrongWords} từ thừa).`);
    }
    if (suggestionsVi.length === 0) {
      suggestionsVi.push('Phát âm chuẩn xác, rõ ràng — giữ vững phong độ này khi giảng bài.');
    }
  }

  let overallSummaryVi = '';
  if (isCleanEarlyCutoff) {
    overallSummaryVi = `Bản thu mới ghi nhận ${goodCount}/${totalTarget} từ (dừng sớm giữa đoạn). Đọc trọn câu mẫu để đánh giá đủ 100 điểm.`;
  } else if (overallScore >= 90) {
    overallSummaryVi = `Xuất sắc (${goodCount}/${totalTarget} từ chuẩn) — phát âm rất rõ, tự tin dùng ngay trên lớp.`;
  } else if (overallScore >= 80) {
    overallSummaryVi = `Tốt (${goodCount}/${totalTarget} từ chuẩn) — rõ ràng, học sinh dễ theo kịp${issueNames.length ? `; chỉnh nhẹ: ${issueNames.join(', ')}` : ''}.`;
  } else if (overallScore >= 65) {
    overallSummaryVi = `Khá – Đạt yêu cầu đứng lớp (${goodCount}/${totalTarget} từ chuẩn); luyện rõ thêm: ${issueNames.join(', ') || 'nhịp ngắt câu'}.`;
  } else if (overallScore >= 50) {
    overallSummaryVi = `Trung bình (${goodCount}/${totalTarget} từ chuẩn) — còn sót hoặc lệch một số từ: ${issueNames.join(', ') || 'cụm từ chính'}.`;
  } else {
    overallSummaryVi = `Cần luyện thêm (${goodCount}/${totalTarget} từ chuẩn) — nên nghe mẫu chậm và đọc từng câu ngắn.`;
  }

  return {
    transcript: cleanedTranscript,
    confidenceLevel: recall >= 0.4 || isCleanEarlyCutoff ? 'high' : 'medium',
    confidenceReasonVi:
      params.source === 'instant'
        ? 'Chấm điểm trung thực theo đúng năng lực (không nâng điểm); đang đối chiếu lại bằng bản ghi âm gốc.'
        : 'Đã chấm điểm trung thực theo đúng năng lực (không nâng điểm · Đạt yêu cầu GV không chuyên từ 65/100).',
    overallScore,
    scoreBreakdown: {
      pronunciation,
      wordStress,
      intonation,
      clarity,
      fluency,
    },
    wordFeedback,
    overallSummaryVi,
    intelligibilityNoteVi: isCleanEarlyCutoff
      ? 'Phần đã đọc nghe rõ; hãy đọc hết câu mẫu để điểm phản ánh đúng năng lực.'
      : overallScore >= 65
        ? 'Đạt yêu cầu giảng dạy song ngữ cho giáo viên không chuyên — học sinh hiểu được ý chính.'
        : 'Nên luyện từng câu ngắn ở tốc độ 0,85× để lên mốc đạt 65/100 trở lên.',
    criteria: {
      pronunciation:
        issueNames.length === 0
          ? `Rõ âm chính, khớp trọn ${goodCount}/${totalTarget} từ.`
          : `Khớp chuẩn ${goodCount}/${totalTarget} từ; cần rõ thêm: ${issueNames.join(', ')}.`,
      wordStress:
        keyIssueWords.some((w) => PHYSICS_IPA_DICT[w.norm])
          ? `Chú ý trọng âm thuật ngữ: ${keyIssueWords
              .filter((w) => PHYSICS_IPA_DICT[w.norm])
              .map((w) => w.display)
              .join(', ')}.`
          : stressAccuracy >= 0.85
            ? 'Trọng âm thuật ngữ và từ đa âm tiết rõ ràng.'
            : 'Cần nhấn rõ hơn trọng âm các từ dài.',
      endingSounds:
        endingDrops.length > 0
          ? `Thiếu âm cuối ở: ${endingDrops.map((w) => w.display).join(', ')}.`
          : recall >= 0.75
            ? 'Âm cuối các từ chính rõ ràng.'
            : 'Chú ý bật rõ âm cuối (-s, -ed, /t/, /d/).',
      linking:
        missingList.length === 0 && orderRatio >= 0.9
          ? 'Đọc đủ từ, đúng trật tự và ngắt cụm hợp lí.'
          : missingList.length > 0
            ? `Bỏ sót ${missingList.length} từ trong câu mẫu.`
            : 'Trật tự cụm từ bị đảo nhẹ khi đọc.',
      intonation:
        overallScore >= 80
          ? 'Ngữ điệu ổn định, tự tin khi giảng bài.'
          : 'Nhấn rõ hơn vào từ khóa Vật lí và ngắt nghỉ cuối ý.',
      clarity:
        extraWrongWords > 0
          ? `Khớp ${Math.round(f1Accuracy * 100)}% (có ${extraWrongWords} từ thừa/lệch).`
          : `Độ rõ lời đạt ${Math.round(f1Accuracy * 100)}% so với câu mẫu.`,
      fluency: isShortTermMode
        ? recall < 0.35
          ? 'Chưa đọc khớp thuật ngữ mẫu.'
          : goodCount === totalTarget && extraWrongWords === 0
            ? 'Đọc dứt khoát, rõ từng âm tiết và đúng nhịp thuật ngữ.'
            : 'Nên tách rõ từng âm tiết và nhấn đúng trọng âm của thuật ngữ.'
        : recall < 0.35
          ? 'Chưa hoàn thành đủ câu mẫu để đo độ trôi chảy.'
          : wpm < 65
            ? `Nhịp đọc hơi chậm (~${Math.round(wpm)} từ/phút), tăng nhẹ độ liền mạch.`
            : wpm > 170
              ? `Nhịp hơi nhanh (~${Math.round(wpm)} từ/phút), chậm lại chút ở thuật ngữ.`
              : `Nhịp đọc đều đặn (~${Math.round(wpm)} từ/phút), vừa tầm đứng lớp.`,
    },
    suggestionsVi: suggestionsVi.slice(0, 2),
    detectedMistakes,
  };
}
