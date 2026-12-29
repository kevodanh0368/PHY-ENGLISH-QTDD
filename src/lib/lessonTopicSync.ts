import type { LessonPlan } from '../types/phyEnglish';
import { DEMO_SHADOWING_IPA, DEMO_SHADOWING_SENTENCES, LAB_EXPERIMENTS_DEMO } from '../data/demoData';

export type BuiltInDiagramMode = 'freefall' | 'vectors' | 'graph' | 'shm' | 'flux';
export type DiagramMode = BuiltInDiagramMode | 'custom';

export interface LabExperimentStep {
  id: string;
  stage: string;
  vietnamese: string;
  english: string;
  ipa?: string;
}

export interface ConfusablePairItem {
  pair: string;
  vi: string;
  note: string;
}

function normalizeVietnamese(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function buildLessonSearchText(lesson: LessonPlan): string {
  const parts = [
    lesson.id,
    lesson.title,
    lesson.grade || '',
    ...lesson.terms.map((t) => `${t.termEn} ${t.meaningVi}`),
    ...lesson.formulas.map((f) => `${f.titleVi} ${f.latex} ${f.physicsMeaning}`),
    ...lesson.bilingualSections.slice(0, 3).map((s) => `${s.headingVi} ${s.headingEn}`),
  ];
  return normalizeVietnamese(parts.join(' '));
}

/**
 * Checks whether the active lesson matches one of the instant animated canvas templates.
 * Returns null for any other uploaded Physics lesson so the UI auto-generates a
 * tailored interactive simulation directly from the teacher's lesson plan.
 */
export function detectBuiltInDiagramMatch(lesson: LessonPlan): BuiltInDiagramMode | null {
  const text = buildLessonSearchText(lesson);

  // 1. Free fall (Sự rơi tự do)
  if (
    text.includes('roi tu do') ||
    text.includes('free fall') ||
    text.includes('free-fall') ||
    text.includes('ong newton') ||
    text.includes('gia toc roi tu do') ||
    text.includes('gravitational acceleration')
  ) {
    return 'freefall';
  }

  // 2. Simple Harmonic Motion (Dao động điều hòa)
  if (
    text.includes('dao dong dieu hoa') ||
    text.includes('simple harmonic') ||
    text.includes('con lac lo xo') ||
    text.includes('spring pendulum') ||
    text.includes('bien do') ||
    text.includes('oscillation')
  ) {
    return 'shm';
  }

  // 3. Magnetic Flux & Electromagnetic Induction (Từ thông & Cảm ứng điện từ)
  if (
    text.includes('tu thong') ||
    text.includes('cam ung dien tu') ||
    text.includes('magnetic flux') ||
    text.includes('electromagnetic induction') ||
    text.includes('faraday') ||
    text.includes('lenz')
  ) {
    return 'flux';
  }

  // 4. Displacement-time graph / uniform motion (Đồ thị d-t / Chuyển động thẳng đều)
  if (
    text.includes('do thi do dich chuyen') ||
    text.includes('displacement-time') ||
    text.includes('displacement versus time') ||
    text.includes('chuyen dong thang deu') ||
    text.includes('constant velocity')
  ) {
    return 'graph';
  }

  // 5. Force composition & resolution (Tổng hợp và phân tích lực)
  if (
    text.includes('tong hop') ||
    text.includes('phan tich luc') ||
    text.includes('can bang luc') ||
    text.includes('hinh binh hanh') ||
    text.includes('resultant force') ||
    text.includes('parallelogram')
  ) {
    return 'vectors';
  }

  return null;
}

/**
 * Automatically maps the currently displayed LessonPlan to either a matching
 * instant animated simulation or 'custom' (auto-generated from the teacher's lesson plan).
 */
export function detectLessonDiagramMode(lesson: LessonPlan): DiagramMode {
  return detectBuiltInDiagramMatch(lesson) ?? 'custom';
}

const FREEFALL_EXPERIMENTS: LabExperimentStep[] = [
  {
    id: 'ff-exp-1',
    stage: 'Giới thiệu dụng cụ',
    vietnamese:
      'Hôm nay chúng ta dùng ống Newton hút chân không, một viên bi sắt, một tờ giấy, cổng quang điện và đồng hồ đo thời gian hiện số.',
    english:
      'Today we will use a Newton vacuum tube, a steel ball, a sheet of paper, a photogate, and a digital timer.',
    ipa: '/təˈdeɪ wiː wɪl juːz ə ˈnjuː.tən ˈvæk.juːm tjuːb | ə stiːl bɔːl | ə ʃiːt əv ˈpeɪ.pər | ə ˈfəʊ.təʊ.ɡeɪt | ænd ə ˈdɪdʒ.ɪ.təl ˈtaɪ.mər/',
  },
  {
    id: 'ff-exp-2',
    stage: 'Hướng dẫn lắp đặt',
    vietnamese:
      'Đặt nam châm điện ở đỉnh giá đỡ để giữ viên bi sắt và chỉnh cổng quang điện ở độ cao h cần đo.',
    english:
      'Mount the electromagnet at the top of the stand to hold the steel ball and adjust the photogate to height h.',
    ipa: '/maʊnt ði ɪˌlek.trəʊˈmæɡ.nət æt ðə tɒp əv ðə stænd tuː həʊld ðə stiːl bɔːl ænd əˈdʒʌst ðə ˈfəʊ.təʊ.ɡeɪt tuː haɪt eɪtʃ/',
  },
  {
    id: 'ff-exp-3',
    stage: 'Yêu cầu quan sát',
    vietnamese:
      'Quan sát viên bi sắt và lông vũ rơi trong ống Newton sau khi đã hút hết không khí ra ngoài.',
    english:
      'Observe the steel ball and the feather falling inside the Newton tube after all the air has been pumped out.',
    ipa: '/əbˈzɜːv ðə stiːl bɔːl ænd ðə ˈfeð.ər ˈfɔː.lɪŋ ɪnˈsaɪd ðə ˈnjuː.tən tjuːb ˈɑːf.tər ɔːl ði eər hæz biːn pʌmpt aʊt/',
  },
  {
    id: 'ff-exp-4',
    stage: 'Đọc kết quả đo',
    vietnamese:
      'Ghi lại thời gian rơi t trên đồng hồ hiện số và lặp lại phép đo ba lần cho mỗi độ cao h để lấy giá trị trung bình.',
    english:
      'Record the fall time t on the digital timer and repeat the measurement three times for each height h to find the average.',
    ipa: '/rɪˈkɔːd ðə fɔːl taɪm tiː ɒn ðə ˈdɪdʒ.ɪ.təl ˈtaɪ.mər ænd rɪˈpiːt ðə ˈmeʒ.ə.mənt θriː taɪmz fɔːr iːtʃ haɪt eɪtʃ tuː faɪnd ði ˈæv.ər.ɪdʒ/',
  },
  {
    id: 'ff-exp-5',
    stage: 'Giải thích hiện tượng',
    vietnamese:
      'Trong chân không, không có lực cản không khí nên mọi vật rơi xuống chạm đáy cùng một lúc với cùng gia tốc g.',
    english:
      'In a vacuum, there is no air resistance, so all objects hit the bottom at the same time with the same acceleration g.',
    ipa: '/ɪn ə ˈvæk.juːm | ðeər ɪz nəʊ eər rɪˈzɪs.təns | səʊ ɔːl ˈɒb.dʒekts hɪt ðə ˈbɒt.əm æt ðə seɪm taɪm wɪð ðə seɪm əkˌsel.əˈreɪ.ʃən dʒiː/',
  },
  {
    id: 'ff-exp-6',
    stage: 'Nhắc nhở an toàn',
    vietnamese:
      'Luôn đặt tấm đệm hứng ở chân giá đỡ và không đưa tay xuống dưới khi thả viên bi sắt nặng.',
    english:
      'Always place the cushion pad at the base of the stand and keep your hands clear when releasing the heavy steel ball.',
    ipa: '/ˈɔːl.weɪz pleɪs ðə ˈkʊʃ.ən pæd æt ðə beɪs əv ðə stænd ænd kiːp jɔː hændz klɪər wen rɪˈliː.sɪŋ ðə ˈhev.i stiːl bɔːl/',
  },
  {
    id: 'ff-exp-7',
    stage: 'Rút ra kết luận',
    vietnamese:
      'Từ đồ thị h theo t bình phương, ta kết luận sự rơi tự do là chuyển động thẳng nhanh dần đều với gia tốc g khoảng 9,8 m/s².',
    english:
      'From the height versus time-squared graph, we conclude that free fall is uniformly accelerated motion with g around 9.8 meters per second squared.',
    ipa: '/frɒm ðə haɪt ˈvɜː.səs taɪm skweəd ɡrɑːf | wiː kənˈkluːd ðæt friː fɔːl ɪz ˈjuː.nɪ.fɔːm.li əkˈsel.ə.reɪ.tɪd ˈməʊ.ʃən wɪð dʒiː əˈraʊnd naɪn pɔɪnt eɪt ˈmiː.təz pɜː ˈsek.ənd skweəd/',
  },
];

const GRAPH_EXPERIMENTS: LabExperimentStep[] = [
  {
    id: 'gr-exp-1',
    stage: 'Giới thiệu dụng cụ',
    vietnamese:
      'Hôm nay chúng ta dùng máng thẳng, xe lăn chuyển động đều, thước đo chiều dài và cổng quang đo thời gian.',
    english:
      'Today we will use a straight track, a constant-speed cart, a meter ruler, and photogate timers.',
  },
  {
    id: 'gr-exp-2',
    stage: 'Hướng dẫn lắp đặt',
    vietnamese:
      'Đặt máng nằm ngang trên bàn thí nghiệm và đặt các cổng quang cách đều nhau từng khoảng 20 cm.',
    english:
      'Set the track horizontally on the lab table and space the photogates evenly twenty centimeters apart.',
  },
  {
    id: 'gr-exp-3',
    stage: 'Yêu cầu quan sát',
    vietnamese:
      'Quan sát chuyển động của xe lăn và nhận xét khoảng thời gian đi qua mỗi đoạn đường bằng nhau.',
    english:
      'Observe the motion of the cart and notice the time intervals taken to pass each equal distance.',
  },
  {
    id: 'gr-exp-4',
    stage: 'Đọc kết quả đo',
    vietnamese:
      'Ghi cặp giá trị độ dịch chuyển d và thời gian t vào bảng số liệu rồi biểu diễn lên hệ trục tọa độ.',
    english:
      'Record each displacement d and time t pair in your data table and plot them on the coordinate axes.',
  },
  {
    id: 'gr-exp-5',
    stage: 'Giải thích hiện tượng',
    vietnamese:
      'Các điểm đo nằm gần như trên một đường thẳng đi qua gốc tọa độ chứng tỏ vận tốc của xe không đổi.',
    english:
      'The plotted points lie nearly on a straight line through the origin, showing that the velocity of the cart is constant.',
  },
  {
    id: 'gr-exp-6',
    stage: 'Nhắc nhở an toàn',
    vietnamese:
      'Chặn đầu cuối máng bằng miếng đệm cao su để xe lăn không rơi xuống khỏi mặt bàn.',
    english:
      'Place a rubber bumper at the end of the track so the cart does not roll off the table.',
  },
  {
    id: 'gr-exp-7',
    stage: 'Rút ra kết luận',
    vietnamese:
      'Độ dốc của đồ thị độ dịch chuyển – thời gian cho ta trực tiếp giá trị vận tốc v = Δd/Δt.',
    english:
      'The slope of the displacement versus time graph directly gives us the velocity v equals delta d over delta t.',
  },
];

const SHM_EXPERIMENTS: LabExperimentStep[] = [
  {
    id: 'shm-exp-1',
    stage: 'Giới thiệu dụng cụ',
    vietnamese:
      'Hôm nay chúng ta dùng giá đỡ, lò xo nhẹ, quả nặng có khối lượng m, thước thẳng và đồng hồ bấm giây.',
    english:
      'Today we will use a retort stand, a light spring, a hanging mass m, a vertical ruler, and a stopwatch.',
  },
  {
    id: 'shm-exp-2',
    stage: 'Hướng dẫn lắp đặt',
    vietnamese:
      'Treo lò xo thẳng đứng, đánh dấu vị trí cân bằng O rồi kéo vật xuống một biên độ A nhỏ và thả nhẹ.',
    english:
      'Hang the spring vertically, mark the equilibrium position O, then pull the mass down by a small amplitude A and release gently.',
  },
  {
    id: 'shm-exp-3',
    stage: 'Yêu cầu quan sát',
    vietnamese:
      'Quan sát tốc độ của vật khi đi qua vị trí cân bằng O và khi tới hai vị trí biên +A và -A.',
    english:
      'Observe the speed of the mass as it passes the equilibrium position O and as it reaches the two extremes plus A and minus A.',
  },
  {
    id: 'shm-exp-4',
    stage: 'Đọc kết quả đo',
    vietnamese:
      'Đo thời gian của 10 dao động toàn phần rồi chia cho 10 để giảm sai số khi xác định chu kì T.',
    english:
      'Measure the time for ten complete oscillations and divide by ten to reduce timing error when finding the period T.',
  },
  {
    id: 'shm-exp-5',
    stage: 'Giải thích hiện tượng',
    vietnamese:
      'Lực kéo về luôn hướng về vị trí cân bằng O và có độ lớn tỉ lệ thuận với li độ x.',
    english:
      'The restoring force always points toward the equilibrium position O and its magnitude is proportional to the displacement x.',
  },
  {
    id: 'shm-exp-6',
    stage: 'Nhắc nhở an toàn',
    vietnamese:
      'Không kéo lò xo vượt quá giới hạn đàn hồi và giữ giá đỡ vững chắc để tránh lật đổ.',
    english:
      'Do not stretch the spring beyond its elastic limit and keep the stand stable to prevent tipping.',
  },
  {
    id: 'shm-exp-7',
    stage: 'Rút ra kết luận',
    vietnamese:
      'Chu kì dao động điều hòa T chỉ phụ thuộc vào khối lượng m và độ cứng k, không phụ thuộc biên độ nhỏ A.',
    english:
      'The period T of simple harmonic motion depends only on mass m and stiffness k, not on a small amplitude A.',
  },
];

const FLUX_EXPERIMENTS: LabExperimentStep[] = [
  {
    id: 'flux-exp-1',
    stage: 'Giới thiệu dụng cụ',
    vietnamese:
      'Hôm nay chúng ta dùng một ống dây nhiều vòng, nam châm thẳng, dây nối và điện kế có vạch 0 ở giữa.',
    english:
      'Today we will use a multi-turn coil, a bar magnet, connecting wires, and a center-zero galvanometer.',
  },
  {
    id: 'flux-exp-2',
    stage: 'Hướng dẫn lắp đặt',
    vietnamese:
      'Nối hai đầu ống dây kín mạch với điện kế và kiểm tra kim điện kế đang chỉ đúng vạch số 0.',
    english:
      'Connect both ends of the coil in a closed loop with the galvanometer and check that the needle rests at zero.',
  },
  {
    id: 'flux-exp-3',
    stage: 'Yêu cầu quan sát',
    vietnamese:
      'Quan sát chiều lệch và độ lớn góc lệch của kim điện kế khi đưa nam châm lại gần, giữ đứng yên và kéo ra xa ống dây.',
    english:
      'Observe the direction and magnitude of the galvanometer deflection as you move the magnet in, hold it still, and pull it out.',
  },
  {
    id: 'flux-exp-4',
    stage: 'Đọc kết quả đo',
    vietnamese:
      'So sánh góc lệch của kim điện kế khi dịch chuyển nam châm chậm và khi dịch chuyển nam châm thật nhanh.',
    english:
      'Compare the deflection angle of the galvanometer when moving the magnet slowly versus moving it rapidly.',
  },
  {
    id: 'flux-exp-5',
    stage: 'Giải thích hiện tượng',
    vietnamese:
      'Dòng điện cảm ứng chỉ xuất hiện khi từ thông qua ống dây biến thiên; giữ nam châm đứng yên thì kim trở về 0.',
    english:
      'An induced current appears only when the magnetic flux through the coil changes; holding the magnet still returns the needle to zero.',
  },
  {
    id: 'flux-exp-6',
    stage: 'Nhắc nhở an toàn',
    vietnamese:
      'Đặt nam châm xa điện thoại và đồng hồ; không làm rơi mạnh nam châm vì có thể làm giảm từ tính.',
    english:
      'Keep strong magnets away from phones and watches, and avoid dropping them so they do not lose magnetization.',
  },
  {
    id: 'flux-exp-7',
    stage: 'Rút ra kết luận',
    vietnamese:
      'Suất điện động cảm ứng tỉ lệ với tốc độ biến thiên từ thông theo định luật Faraday và chiều dòng điện tuân theo định luật Lenz.',
    english:
      'The induced electromotive force is proportional to the rate of change of magnetic flux by Faraday’s Law, and its direction obeys Lenz’s Law.',
  },
];

export function getLessonExperiments(lesson: LessonPlan): LabExperimentStep[] {
  const mode = detectLessonDiagramMode(lesson);
  switch (mode) {
    case 'freefall':
      return FREEFALL_EXPERIMENTS;
    case 'graph':
      return GRAPH_EXPERIMENTS;
    case 'shm':
      return SHM_EXPERIMENTS;
    case 'flux':
      return FLUX_EXPERIMENTS;
    case 'vectors':
    default:
      return LAB_EXPERIMENTS_DEMO;
  }
}

export function getLessonConfusablePairs(lesson: LessonPlan): ConfusablePairItem[] {
  const mode = detectLessonDiagramMode(lesson);
  if (mode === 'freefall') {
    return [
      {
        pair: 'Mass vs. Weight',
        vi: 'Khối lượng (kg) vs. Trọng lượng (N)',
        note: 'Mọi vật rơi tự do có gia tốc g như nhau không phụ thuộc Mass; còn Weight P = mg tỉ lệ với khối lượng.',
      },
      {
        pair: 'Velocity (v) vs. Acceleration (g)',
        vi: 'Vận tốc rơi (m/s) vs. Gia tốc rơi tự do (m/s²)',
        note: 'Trong rơi tự do, g gần như không đổi (~9,8 m/s²), còn vận tốc v = gt tăng đều theo thời gian.',
      },
      {
        pair: 'Free Fall vs. Air Resistance',
        vi: 'Sự rơi tự do vs. Rơi có lực cản không khí',
        note: 'Free fall là sự rơi chỉ chịu tác dụng của trọng lực (trong chân không hoặc khi lực cản không khí không đáng kể).',
      },
    ];
  }
  if (mode === 'shm') {
    return [
      {
        pair: 'Period (T) vs. Frequency (f)',
        vi: 'Chu kì (s) vs. Tần số (Hz)',
        note: 'Period T là thời gian thực hiện 1 dao động toàn phần; Frequency f = 1/T là số dao động trong 1 giây.',
      },
      {
        pair: 'Displacement (x) vs. Amplitude (A)',
        vi: 'Li độ (x) vs. Biên độ (A)',
        note: 'Displacement x thay đổi liên tục và có thể âm/dương; Amplitude A là giá trị cực đại luôn dương.',
      },
      {
        pair: 'Phase vs. Initial Phase',
        vi: 'Pha dao động (ωt + φ) vs. Pha ban đầu (φ)',
        note: 'Phase xác định trạng thái dao động tại thời điểm t; Initial phase xác định trạng thái tại t = 0.',
      },
    ];
  }
  if (mode === 'flux') {
    return [
      {
        pair: 'Magnetic Field (B) vs. Magnetic Flux (Φ)',
        vi: 'Cảm ứng từ (T) vs. Từ thông (Wb)',
        note: 'Magnetic field B đặc trưng cho độ mạnh từ trường tại một điểm; Magnetic flux Φ = BScosα là lượng đường sức xuyên qua diện tích S.',
      },
      {
        pair: 'Induced EMF vs. Induced Current',
        vi: 'Suất điện động cảm ứng (V) vs. Dòng điện cảm ứng (A)',
        note: 'Induced EMF xuất hiện ngay cả khi mạch hở; Induced current chỉ xuất hiện khi mạch kín.',
      },
      {
        pair: 'Flux (Φ) vs. Change in Flux (ΔΦ)',
        vi: 'Từ thông vs. Độ biến thiên từ thông',
        note: 'Từ thông lớn nhưng không đổi (ΔΦ = 0) thì KHÔNG sinh ra dòng điện cảm ứng.',
      },
    ];
  }
  return [
    {
      pair: 'Speed vs. Velocity',
      vi: 'Tốc độ (vô hướng) vs. Vận tốc (vectơ)',
      note: 'Speed chỉ có độ lớn (m/s); Velocity có cả độ lớn và hướng.',
    },
    {
      pair: 'Mass vs. Weight',
      vi: 'Khối lượng (kg) vs. Trọng lượng (N)',
      note: 'Mass là lượng vật chất (không đổi); Weight là lực hút Trái Đất P = mg.',
    },
    {
      pair: 'Distance vs. Displacement',
      vi: 'Quãng đường vs. Độ dịch chuyển',
      note: 'Distance luôn dương; Displacement là vectơ nối điểm đầu và điểm cuối.',
    },
  ];
}

export function getLessonShadowingItems(
  lesson: LessonPlan
): Array<{ text: string; ipa?: string }> {
  const items: Array<{ text: string; ipa?: string }> = [];
  const seen = new Set<string>();

  const pushUnique = (text: string, ipa?: string) => {
    const clean = text.trim();
    if (!clean || clean.length < 12) return;
    const key = clean.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    items.push({ text: clean, ipa });
  };

  for (const s of lesson.teachingScript) {
    pushUnique(s.englishSpeech, s.ipa);
  }
  for (const l of lesson.laws) {
    pushUnique(l.levelClassroom, l.levelClassroomIpa);
  }
  if (items.length < 3) {
    for (const sec of lesson.bilingualSections) {
      const sentences = sec.contentEn
        .replace(/([.!?])\s+/g, '$1§SPLIT§')
        .split('§SPLIT§')
        .map((s) => s.trim())
        .filter((s) => s.length >= 20 && s.length <= 180);
      for (const sent of sentences.slice(0, 2)) {
        pushUnique(sent);
        if (items.length >= 6) break;
      }
      if (items.length >= 6) break;
    }
  }

  if (items.length > 0) return items;
  return DEMO_SHADOWING_SENTENCES.map((text, idx) => ({ text, ipa: DEMO_SHADOWING_IPA[idx] }));
}
