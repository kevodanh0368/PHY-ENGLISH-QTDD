import type {
  CorpusItem,
  LessonPlan,
  MistakeEntry,
  PlatformConfigData,
  ZoomBooking,
} from '../types/phyEnglish';

export interface FoundingMember {
  id: string;
  name: string;
  initials: string;
  credential: string;
  roleTitle: string;
  responsibilities: string;
  specialties: string[];
  accentTone: string;
}

export const FOUNDING_STUDENTS: FoundingMember[] = [
  {
    id: 'pham-nam-khanh',
    name: 'Phạm Nam Khánh',
    initials: 'NK',
    credential: 'IELTS 7.0 · Học sinh giỏi Vật lí',
    roleTitle: 'Trưởng nhóm · Đồng kiểm tra Lớp 1 (Kiến thức Vật lí)',
    responsibilities:
      'Điều phối dự án; cùng 4 bạn đồng kiểm tra giáo án song ngữ (phụ trách Lớp 1: đối chiếu bản gốc, độ chính xác định luật, điều kiện áp dụng, vectơ & đồ thị Vật lí).',
    specialties: ['Kiểm tra Lớp 1 (Kiến thức Lí)', 'Đọc công thức', 'Phát biểu định luật'],
    accentTone: 'bg-[#164E78]',
  },
  {
    id: 'nguyen-nha-thai-an',
    name: 'Nguyễn Nhã Thái An',
    initials: 'TA',
    credential: 'IELTS 8.0',
    roleTitle: 'Ngữ liệu · Đồng kiểm tra Lớp 2 (Ngữ pháp & 2 cột)',
    responsibilities:
      'Cùng 4 bạn đồng kiểm tra giáo án song ngữ (phụ trách Lớp 2: chuẩn hóa ngữ pháp sư phạm, câu giảng tự nhiên dễ nói và căn khớp 2 cột Việt–Anh); huấn luyện ngữ điệu lên lớp.',
    specialties: ['Kiểm tra Lớp 2 (Ngữ pháp 2 cột)', 'Điều chỉnh ngữ điệu', 'Ngữ pháp sư phạm'],
    accentTone: 'bg-[#0F766E]',
  },
  {
    id: 'le-minh-anh',
    name: 'Lê Minh Anh',
    initials: 'MA',
    credential: 'IELTS 7.5',
    roleTitle: 'Phát âm · Đồng kiểm tra Lớp 3 (Thuật ngữ & IPA)',
    responsibilities:
      'Cùng 4 bạn đồng kiểm tra giáo án song ngữ (phụ trách Lớp 3: rà soát thuật ngữ Vật lí, phiên âm IPA, trọng âm từ đa âm tiết & âm cuối); trực tiếp sửa phát âm 1-1 cho giáo viên.',
    specialties: ['Kiểm tra Lớp 3 (Thuật ngữ & IPA)', 'Sửa phát âm', 'Sửa trọng âm'],
    accentTone: 'bg-[#1D4ED8]',
  },
  {
    id: 'tran-ha-quang-minh',
    name: 'Trần Hà Quang Minh',
    initials: 'QM',
    credential: 'IELTS 7.5',
    roleTitle: 'Phản xạ Zoom · Đồng kiểm tra Lớp 4 (Hỏi đáp & SOS)',
    responsibilities:
      'Cùng 4 bạn đồng kiểm tra giáo án song ngữ (phụ trách Lớp 4: rà soát câu lệnh lớp học, câu hỏi bất ngờ của học sinh & câu chữa cháy SOS); đóng vai học sinh tương tác qua Zoom 1-1.',
    specialties: ['Kiểm tra Lớp 4 (Hỏi đáp & SOS)', 'Tập giảng Zoom', 'Xử lí tình huống'],
    accentTone: 'bg-[#0369A1]',
  },
  {
    id: 'le-huy-phong',
    name: 'Lê Huy Phong',
    initials: 'HP',
    credential: 'IELTS 7.0 · SAT 1510',
    roleTitle: 'Điều phối & Minh chứng · Đồng kiểm tra Lớp 5 (Công thức & Đơn vị)',
    responsibilities:
      'Cùng 4 bạn đồng kiểm tra giáo án song ngữ (phụ trách Lớp 5: kiểm tra cách đọc công thức 2 lớp, kí hiệu Hy Lạp, đơn vị SI & lập phiếu minh chứng sửa lỗi); điều phối lịch Zoom & tài chính.',
    specialties: ['Kiểm tra Lớp 5 (Công thức & SI)', 'Tổng hợp minh chứng', 'Điều phối lịch hẹn'],
    accentTone: 'bg-[#334155]',
  },
];

export const GUIDING_TEACHER = {
  name: 'ThS. Nguyễn Thị Huệ',
  initials: 'NH',
  role: 'Giáo viên hướng dẫn · Cố vấn chuyên môn Vật lí',
  school: 'Trường THPT Quang Trung – Đống Đa, Hà Nội',
  description:
    'Trực tiếp cố vấn chuyên môn Vật lí THPT, giám sát chất lượng sư phạm và hoạt động trợ giảng của đội ngũ 5 học sinh.',
};

export const DEMO_LESSON_PLAN: LessonPlan = {
  id: 'demo-vat-li-10-tong-hop-luc',
  ownerId: 'demo',
  ownerName: 'DỮ LIỆU TRẢI NGHIỆM – PHY-ENGLISH',
  title: 'Bài 13: Tổng hợp và phân tích lực. Cân bằng lực',
  grade: '10',
  textbook: 'Kết nối tri thức với cuộc sống',
  periods: 2,
  englishLevel: 'basic',
  englishRatio: 60,
  reviewStatus: 'mentor_reviewed',
  sharedForReview: true,
  reviewedBy:
    'Nhóm 05 HS đồng kiểm tra (Nam Khánh · Thái An · Minh Anh · Quang Minh · Huy Phong · Minh họa quy trình)',
  reviewNotes:
    'Cả 05 học sinh đã đồng kiểm tra 5 lớp (kiến thức Lí, ngữ pháp 2 cột, thuật ngữ IPA, câu hỏi phản xạ, công thức/đơn vị SI) đối chiếu với giáo án gốc tiếng Việt (dữ liệu trải nghiệm mẫu).',
  isDemo: true,
  sourceText: `BÀI 13: TỔNG HỢP VÀ PHÂN TÍCH LỰC. CÂN BẰNG LỰC (Vật lí 10 – Kết nối tri thức với cuộc sống)
I. MỤC TIÊU BÀI HỌC
1. Kiến thức:
- Nêu được khái niệm tổng hợp lực, hợp lực và phân tích lực.
- Vận dụng quy tắc hình bình hành tìm hợp lực của hai lực đồng quy.
- Phát biểu được điều kiện cân bằng của chất điểm.
II. TIẾN TRÌNH DẠY HỌC
Hoạt động 1: Khởi động (5 phút) – Quan sát hình ảnh hai tàu kéo cùng kéo một con tàu lớn vào cảng. Hỏi học sinh: làm thế nào thay thế hai lực kéo bằng một lực duy nhất có tác dụng tương đương?
Hoạt động 2: Hình thành kiến thức – Tổng hợp lực đồng quy (20 phút)
- Thí nghiệm với hai lực kế và vòng nhẫn đặt trên bảng từ.
- Quy tắc hình bình hành: F = F1 + F2 (vectơ), độ lớn F = sqrt(F1^2 + F2^2 + 2F1F2 cos(alpha)).
Hoạt động 3: Điều kiện cân bằng và phân tích lực (15 phút)
- Điều kiện cân bằng: tổng các lực tác dụng lên vật bằng không.
- Phân tích lực theo hai phương vuông góc trên mặt phẳng nghiêng.
Hoạt động 4: Luyện tập và vận dụng (5 phút).`,
  verificationFlags: [
    {
      originalExcerpt: 'Tổng các lực tác dụng lên vật bằng không thì vật luôn đứng yên.',
      concernVi:
        'Lưu ý đối chiếu chuyên môn: Theo định luật I Newton, khi hợp lực bằng không, vật đứng yên HOẶC chuyển động thẳng đều (không chỉ đứng yên).',
      suggestionVi:
        'Đề nghị giáo viên xác nhận lại ý diễn đạt để tránh học sinh hiểu nhầm cân bằng chỉ có nghĩa là đứng yên.',
    },
  ],
  bilingualSections: [
    {
      id: 'sec-1',
      headingVi: 'I. Mục tiêu bài học',
      headingEn: 'I. Learning Objectives',
      sectionType: 'Mục tiêu',
      contentVi:
        '1. Kiến thức: Hiểu khái niệm tổng hợp lực, phân tích lực và điều kiện cân bằng lực.\n2. Kĩ năng: Biểu diễn vectơ lực và áp dụng quy tắc hình bình hành để xác định hợp lực của hai lực đồng quy.',
      contentEn:
        '1. Knowledge: Understand the concepts of composition of forces, resolution of a force, and equilibrium conditions.\n2. Skills: Represent force vectors and apply the parallelogram rule to determine the resultant force of two concurrent forces.',
    },
    {
      id: 'sec-2',
      headingVi: 'Hoạt động 1: Khởi động – Tình huống thực tế (5 phút)',
      headingEn: 'Activity 1: Warm-up – Real-world Context (5 minutes)',
      sectionType: 'Hoạt động dạy học',
      contentVi:
        'GV chiếu hình ảnh hai tàu lai dắt cùng kéo một tàu chở hàng vào cảng, yêu cầu HS thảo luận cặp đôi trong 2 phút.\nCâu hỏi cho HS: Có thể thay thế hai lực kéo bằng một lực duy nhất có cùng tác dụng không?',
      contentEn:
        'The teacher shows an image of two tugboats pulling a cargo ship into port and asks students to discuss in pairs for 2 minutes.\nQuestion for students: Can we replace these two pulling forces with a single force that has the exact same effect?',
    },
    {
      id: 'sec-3',
      headingVi: 'Hoạt động 2: Tổng hợp hai lực đồng quy & Quy tắc hình bình hành (20 phút)',
      headingEn: 'Activity 2: Composition of Concurrent Forces & Parallelogram Rule (20 minutes)',
      sectionType: 'Hình thành kiến thức',
      contentVi:
        'GV chia lớp thành 4 nhóm làm thí nghiệm với bảng từ, vòng nhẫn và 2 lực kế; HS ghi số liệu vào phiếu học tập.\nLời giảng: Tổng hợp lực là thay thế hai hay nhiều lực bằng một lực duy nhất có tác dụng giống hệt như các lực ấy.\nLời giảng: Để tìm hợp lực F của hai lực đồng quy F₁ và F₂, ta vẽ hình bình hành có hai cạnh là F₁ và F₂; đường chéo từ điểm đồng quy biểu diễn hợp lực F.',
      contentEn:
        'The teacher divides the class into 4 groups to perform an experiment with a magnetic board, a ring, and two spring scales; students record the readings on their worksheets.\nLecture: Composition of forces means replacing two or more forces with one single resultant force that produces the same effect.\nLecture: To find the resultant force F of two concurrent forces F₁ and F₂, draw a parallelogram with sides F₁ and F₂; the diagonal from their common point represents F.',
    },
    {
      id: 'sec-4',
      headingVi: 'Hoạt động 3: Phân tích lực và Điều kiện cân bằng (15 phút)',
      headingEn: 'Activity 3: Resolution of a Force & Equilibrium Conditions (15 minutes)',
      sectionType: 'Hình thành kiến thức',
      contentVi:
        'GV vẽ hình vật đặt trên mặt phẳng nghiêng lên bảng và gọi HS nhận xét phương của trọng lực P.\nLời giảng: Ta phân tích trọng lực P thành hai thành phần vuông góc: Px song song với mặt phẳng nghiêng và Py vuông góc với mặt phẳng nghiêng.\nCâu hỏi chốt kiến thức: Điều kiện để một vật đứng cân bằng dưới tác dụng của nhiều lực là gì?\nKết luận: Hợp lực tác dụng lên vật phải bằng không (F = F₁ + F₂ + ... = 0).',
      contentEn:
        'The teacher draws a block on an inclined plane on the board and asks students to describe the direction of its weight P.\nLecture: We resolve the weight P into two perpendicular components: Px parallel to the inclined plane and Py perpendicular to the inclined plane.\nKey question: What is the condition for an object to remain in equilibrium under several forces?\nConclusion: The net force acting on the object must equal zero (F = F₁ + F₂ + ... = 0).',
    },
    {
      id: 'sec-5',
      headingVi: 'Hoạt động 4: Củng cố và giao nhiệm vụ về nhà (5 phút)',
      headingEn: 'Activity 4: Practice & Homework Assignment (5 minutes)',
      sectionType: 'Luyện tập',
      contentVi:
        'GV tổ chức HS làm nhanh bài tập trắc nghiệm cá nhân rồi chữa nhanh trên bảng.\nCâu hỏi luyện tập: Tính độ lớn hợp lực của hai lực F₁ và F₂ khi góc hợp bởi chúng lần lượt là 0°, 90° và 180°.\nGV dặn dò HS hoàn thành bài tập trong sách giáo khoa.',
      contentEn:
        'The teacher organizes a quick individual quiz and reviews the answers on the board.\nPractice question: Calculate the magnitude of the resultant force of F₁ and F₂ when the angle between them is 0°, 90°, and 180°.\nThe teacher reminds students to complete the textbook exercises at home.',
    },
  ],
  teachingScript: [
    {
      id: 'scr-1',
      stage: 'Khởi động',
      vietnameseCue: 'Chào lớp và dẫn vào hình ảnh hai tàu kéo cùng kéo một con tàu lớn.',
      englishSpeech:
        'Good morning, class. Look at the screen. Two tugboats are pulling one big ship. Today, we will learn how to combine forces into one single resultant force.',
      ipa: '/ɡʊd ˈmɔː.nɪŋ klɑːs | lʊk ət ðə skriːn | tuː ˈtʌɡ.bəʊts ɑː ˈpʊl.ɪŋ wʌn bɪɡ ʃɪp | təˈdeɪ wiː wɪl lɜːn haʊ tuː kəmˈbaɪn ˈfɔː.sɪz ˈɪn.tuː wʌn ˈsɪŋ.ɡəl rɪˈzʌl.tənt fɔːs/',
      deliveryTipVi: 'Ngắt nhẹ sau "Look at the screen." Nhấn trọng âm vào từ "re-SUL-tant force".',
    },
    {
      id: 'scr-2',
      stage: 'Giới thiệu khái niệm',
      vietnameseCue: 'Định nghĩa tổng hợp lực một cách ngắn gọn, dễ hiểu.',
      englishSpeech:
        'Composition of forces means replacing two or more forces with one single force that has the same effect on the object.',
      ipa: '/ˌkɒm.pəˈzɪʃ.ən əv ˈfɔː.sɪz miːnz rɪˈpleɪ.sɪŋ tuː ɔː mɔː ˈfɔː.sɪz wɪð wʌn ˈsɪŋ.ɡəl fɔːs ðæt hæz ðə seɪm ɪˈfekt ɒn ði ˈɒb.dʒɪkt/',
      deliveryTipVi: 'Đọc rõ âm cuối /s/ ở "forces" và nhấn vào cụm "same effect".',
    },
    {
      id: 'scr-3',
      stage: 'Hướng dẫn thí nghiệm',
      vietnameseCue: 'Yêu cầu học sinh quan sát số chỉ lực kế và giữ vòng nhẫn đứng yên ở tâm.',
      englishSpeech:
        'Please pull the two spring scales gently until the ring stays at the center point O. Read the values carefully and record them in your table.',
      ipa: '/pliːz pʊl ðə tuː sprɪŋ skeɪlz ˈdʒent.li ʌnˈtɪl ðə rɪŋ steɪz ət ðə ˈsen.tər pɔɪnt əʊ | riːd ðə ˈvæl.juːz ˈkeə.fəl.i ænd rɪˈkɔːd ðəm ɪn jɔː ˈteɪ.bəl/',
      deliveryTipVi: 'Nói chậm rãi cụm "spring scales" (lực kế) và "center point O".',
    },
    {
      id: 'scr-4',
      stage: 'Giới thiệu quy tắc hình bình hành',
      vietnameseCue: 'Vẽ hai vectơ lực trên bảng và chỉ vào đường chéo hình bình hành.',
      englishSpeech:
        'Now, let us apply the parallelogram rule. Draw two vectors F one and F two from the same point. The diagonal represents the resultant force F.',
      ipa: '/naʊ let ʌs əˈplaɪ ðə ˌpær.əˈlel.ə.ɡræm ruːl | drɔː tuː ˈvek.təz ef wʌn ænd ef tuː frɒm ðə seɪm pɔɪnt | ðə daɪˈæɡ.ən.əl ˌrep.rɪˈzents ðə rɪˈzʌl.tənt fɔːs ef/',
      deliveryTipVi: 'Chú ý trọng âm chính của "parallelogram": /ˌpær.əˈlel.ə.ɡræm/ (nhấn vào LEL).',
    },
    {
      id: 'scr-5',
      stage: 'Phân tích lực',
      vietnameseCue: 'Chuyển sang phân tích lực thành hai thành phần vuông góc.',
      englishSpeech:
        'Resolution of a force is the reverse process. We split one force into two perpendicular components along the x-axis and the y-axis.',
      ipa: '/ˌrez.əˈluː.ʃən əv ə fɔːs ɪz ðə rɪˈvɜːs ˈprəʊ.ses | wiː splɪt wʌn fɔːs ˈɪn.tuː tuː ˌpɜː.pənˈdɪk.jə.lər kəmˈpəʊ.nənts əˈlɒŋ ði eks ˈæk.sɪs ænd ðə waɪ ˈæk.sɪs/',
      deliveryTipVi: 'Phát âm rõ "per-pen-DI-cu-lar com-PO-nents".',
    },
    {
      id: 'scr-6',
      stage: 'Chốt điều kiện cân bằng',
      vietnameseCue: 'Nhấn mạnh vật ở trạng thái cân bằng khi hợp lực bằng không.',
      englishSpeech:
        'An object is in equilibrium when the net force acting on it equals zero. Remember, it can be at rest or moving at constant velocity.',
      ipa: '/æn ˈɒb.dʒɪkt ɪz ɪn ˌiː.kwɪˈlɪb.ri.əm wen ðə net fɔːs ˈæk.tɪŋ ɒn ɪt ˈiː.kwəlz ˈzɪə.rəʊ | rɪˈmem.bər ɪt kæn biː ət rest ɔː ˈmuː.vɪŋ ət ˈkɒn.stənt vəˈlɒs.ə.ti/',
      deliveryTipVi: 'Nhấn giọng ở "equals zero" và cụm "at rest or moving at constant velocity".',
    },
  ],
  terms: [
    {
      id: 't-1',
      termEn: 'resultant force',
      ipa: '/rɪˈzʌl.tənt fɔːs/',
      meaningVi: 'hợp lực',
      definitionEn: 'A single force that has the same effect as two or more forces acting together.',
      exampleEn: 'The diagonal of the parallelogram represents the resultant force.',
      pronunciationGuideVi: 'Nhấn âm 2: ri-ZÂL-tầnt, nhớ đọc rõ âm /t/ ở cuối "resultant".',
      confusableNoteVi: 'Cũng thường gọi là "net force" (hợp lực ròng).',
    },
    {
      id: 't-2',
      termEn: 'composition of forces',
      ipa: '/ˌkɒm.pəˈzɪʃ.ən əv ˈfɔː.sɪz/',
      meaningVi: 'tổng hợp lực',
      definitionEn: 'The process of combining two or more forces into a single resultant force.',
      exampleEn: 'Today we study the composition of concurrent forces.',
      pronunciationGuideVi: 'Nhấn âm 3: com-pơ-ZI-shần; "forces" có 2 âm tiết /ˈfɔː.sɪz/.',
    },
    {
      id: 't-3',
      termEn: 'resolution of a force',
      ipa: '/ˌrez.əˈluː.ʃən əv ə fɔːs/',
      meaningVi: 'phân tích lực',
      definitionEn: 'The process of splitting one force into two or more component forces.',
      exampleEn: 'Resolution of a force is the opposite of composition of forces.',
      pronunciationGuideVi: 'Nhấn âm 3: re-zơ-LU-shần.',
    },
    {
      id: 't-4',
      termEn: 'concurrent forces',
      ipa: '/kənˈkʌr.ənt ˈfɔː.sɪz/',
      meaningVi: 'các lực đồng quy',
      definitionEn: 'Forces whose lines of action intersect at a single point.',
      exampleEn: 'Two concurrent forces act on the same point O.',
      pronunciationGuideVi: 'Nhấn âm 2: cần-KƠ-rầnt.',
    },
    {
      id: 't-5',
      termEn: 'parallelogram rule',
      ipa: '/ˌpær.əˈlel.ə.ɡræm ruːl/',
      meaningVi: 'quy tắc hình bình hành',
      definitionEn: 'A geometric rule using two adjacent sides and the diagonal to add vectors.',
      exampleEn: 'We use the parallelogram rule to find the vector sum.',
      pronunciationGuideVi: 'Nhấn mạnh âm LEL: pa-rơ-LEL-ơ-gram.',
    },
    {
      id: 't-6',
      termEn: 'equilibrium',
      ipa: '/ˌiː.kwɪˈlɪb.ri.əm/',
      meaningVi: 'trạng thái cân bằng',
      definitionEn: 'A state in which all forces acting on an object balance each other so the net force is zero.',
      exampleEn: 'The ring remains at rest because it is in equilibrium.',
      pronunciationGuideVi: 'Nhấn âm 3: i-qui-LIB-ri-ầm.',
    },
    {
      id: 't-7',
      termEn: 'magnitude',
      ipa: '/ˈmæɡ.nɪ.tjuːd/',
      meaningVi: 'độ lớn (của đại lượng vectơ)',
      definitionEn: 'The numerical size or strength of a physical quantity, without direction.',
      exampleEn: 'Calculate the magnitude of the resultant force in newtons.',
      pronunciationGuideVi: 'Nhấn âm 1: MAG-ni-tiuđ.',
    },
    {
      id: 't-8',
      termEn: 'direction',
      ipa: '/dəˈrek.ʃən/',
      meaningVi: 'phương, chiều / hướng',
      definitionEn: 'The line or course along which a force or vector acts.',
      exampleEn: 'A force vector has both magnitude and direction.',
      pronunciationGuideVi: 'Nhấn âm 2: đơ-REK-shần.',
    },
    {
      id: 't-9',
      termEn: 'component force',
      ipa: '/kəmˈpəʊ.nənt fɔːs/',
      meaningVi: 'lực thành phần',
      definitionEn: 'One of the perpendicular parts into which a single force is resolved.',
      exampleEn: 'Fx is the horizontal component force.',
      pronunciationGuideVi: 'Nhấn âm 2: cầm-PÔU-nầnt.',
    },
    {
      id: 't-10',
      termEn: 'perpendicular',
      ipa: '/ˌpɜː.pənˈdɪk.jə.lər/',
      meaningVi: 'vuông góc',
      definitionEn: 'At an angle of 90 degrees to a given line or surface.',
      exampleEn: 'We resolve the force into two perpendicular axes.',
      pronunciationGuideVi: 'Nhấn âm 3: pơ-pần-DIK-iu-lơ.',
    },
    {
      id: 't-11',
      termEn: 'inclined plane',
      ipa: '/ɪnˈklaɪnd pleɪn/',
      meaningVi: 'mặt phẳng nghiêng',
      definitionEn: 'A flat supporting surface tilted at an angle to the horizontal.',
      exampleEn: 'A block slides down a smooth inclined plane.',
      pronunciationGuideVi: 'Đọc rõ âm /d/ nối nhẹ sang "plane": in-KLAINĐ plein.',
    },
    {
      id: 't-12',
      termEn: 'spring scale',
      ipa: '/sprɪŋ skeɪl/',
      meaningVi: 'lực kế lò xo',
      definitionEn: 'A measuring instrument used to measure force in newtons by stretching a spring.',
      exampleEn: 'Check that the spring scale reads zero before measuring.',
      pronunciationGuideVi: 'Đọc rõ cụm phụ âm đầu /spr/ và /sk/.',
    },
    {
      id: 't-13',
      termEn: 'line of action',
      ipa: '/laɪn əv ˈæk.ʃən/',
      meaningVi: 'giá của lực',
      definitionEn: 'The straight line along which a force acts.',
      exampleEn: 'Two balanced forces have the same line of action.',
      pronunciationGuideVi: 'Nối âm nhẹ "line of" thành /laɪn əv/.',
    },
    {
      id: 't-14',
      termEn: 'vector quantity',
      ipa: '/ˈvek.tər ˈkwɒn.tə.ti/',
      meaningVi: 'đại lượng vectơ',
      definitionEn: 'A physical quantity that has both magnitude and direction.',
      exampleEn: 'Force is a vector quantity, whereas mass is a scalar quantity.',
      pronunciationGuideVi: 'Nhấn âm 1 ở cả hai từ: VEK-tơ KWON-tơ-ti.',
      confusableNoteVi: 'Phân biệt với "scalar quantity" (đại lượng vô hướng) như mass, speed, distance.',
    },
    {
      id: 't-15',
      termEn: 'mass vs. weight',
      ipa: '/mæs/ — /weɪt/',
      meaningVi: 'khối lượng và trọng lượng',
      definitionEn: 'Mass is the amount of matter (kg, scalar); weight is the gravitational force (N, vector).',
      exampleEn: 'Weight equals mass times gravitational acceleration, while mass stays constant.',
      pronunciationGuideVi: 'Weight đọc là /weɪt/ (không đọc âm g, h).',
      confusableNoteVi: 'Cặp dễ nhầm kinh điển: speed vs. velocity, mass vs. weight, distance vs. displacement.',
    },
  ],
  formulas: [
    {
      id: 'f-1',
      titleVi: 'Công thức tổng hợp hai lực (dạng vectơ)',
      latex: '\\vec{F} = \\vec{F}_1 + \\vec{F}_2',
      mathReading: 'Vector F equals vector F sub one plus vector F sub two.',
      mathReadingIpa: '/ˈvek.tər ef ˈiː.kwəlz ˈvek.tər ef sʌb wʌn plʌs ˈvek.tər ef sʌb tuː/',
      physicsMeaning:
        'The resultant force vector equals the vector sum of the two component forces F one and F two.',
      physicsMeaningIpa: '/ðə rɪˈzʌl.tənt fɔːs ˈvek.tər ˈiː.kwəlz ðə ˈvek.tər sʌm əv ðə tuː kəmˈpəʊ.nənt ˈfɔː.sɪz ef wʌn ænd ef tuː/',
      unitsNoteVi: 'Đơn vị lực trong hệ SI là niutơn (newton, kí hiệu N).',
    },
    {
      id: 'f-2',
      titleVi: 'Độ lớn hợp lực của hai lực đồng quy hợp nhau góc α',
      latex: 'F = \\sqrt{F_1^2 + F_2^2 + 2F_1F_2\\cos\\alpha}',
      mathReading:
        'F equals the square root of F one squared plus F two squared plus two F one F two cosine alpha.',
      mathReadingIpa: '/ef ˈiː.kwəlz ðə skweə ruːt əv ef wʌn skweəd plʌs ef tuː skweəd plʌs tuː ef wʌn ef tuː ˈkəʊ.saɪn ˈæl.fə/',
      physicsMeaning:
        'The magnitude of the resultant force depends on the magnitudes of the two forces and the cosine of the angle alpha between them.',
      physicsMeaningIpa: '/ðə ˈmæɡ.nɪ.tjuːd əv ðə rɪˈzʌl.tənt fɔːs dɪˈpendz ɒn ðə ˈmæɡ.nɪ.tjuːdz əv ðə tuː ˈfɔː.sɪz ænd ðə ˈkəʊ.saɪn əv ði ˈæŋ.ɡəl ˈæl.fə bɪˈtwiːn ðem/',
      unitsNoteVi: 'Chữ cái Hy Lạp α đọc là "alpha" /ˈæl.fə/.',
    },
    {
      id: 'f-3',
      titleVi: 'Điều kiện cân bằng của chất điểm',
      latex: '\\vec{F}_{\\text{net}} = \\vec{F}_1 + \\vec{F}_2 + \\dots + \\vec{F}_n = \\vec{0}',
      mathReading: 'Vector F net equals vector F one plus vector F two up to vector F sub n equals zero vector.',
      mathReadingIpa: '/ˈvek.tər ef net ˈiː.kwəlz ˈvek.tər ef wʌn plʌs ˈvek.tər ef tuː ʌp tuː ˈvek.tər ef sʌb en ˈiː.kwəlz ˈzɪə.rəʊ ˈvek.tər/',
      physicsMeaning:
        'An object is in equilibrium when the vector sum of all forces acting on it equals zero.',
      physicsMeaningIpa: '/æn ˈɒb.dʒɪkt ɪz ɪn ˌiː.kwɪˈlɪb.ri.əm wen ðə ˈvek.tər sʌm əv ɔːl ˈfɔː.sɪz ˈæk.tɪŋ ɒn ɪt ˈiː.kwəlz ˈzɪə.rəʊ/',
      unitsNoteVi: 'Chỉ số dưới "net" đọc là "F net" (hợp lực).',
    },
    {
      id: 'f-4',
      titleVi: 'Hai thành phần vuông góc khi phân tích lực',
      latex: 'F_x = F\\cos\\theta, \\quad F_y = F\\sin\\theta',
      mathReading: 'F sub x equals F cosine theta, and F sub y equals F sine theta.',
      mathReadingIpa: '/ef sʌb eks ˈiː.kwəlz ef ˈkəʊ.saɪn ˈθiː.tə | ænd ef sʌb waɪ ˈiː.kwəlz ef saɪn ˈθiː.tə/',
      physicsMeaning:
        'The horizontal component equals the force times cosine theta, and the vertical component equals the force times sine theta.',
      physicsMeaningIpa: '/ðə ˌhɒr.ɪˈzɒn.təl kəmˈpəʊ.nənt ˈiː.kwəlz ðə fɔːs taɪmz ˈkəʊ.saɪn ˈθiː.tə | ænd ðə ˈvɜː.tɪ.kəl kəmˈpəʊ.nənt ˈiː.kwəlz ðə fɔːs taɪmz saɪn ˈθiː.tə/',
      unitsNoteVi: 'θ đọc là "theta" /ˈθiː.tə/; sin đọc là "sine" /saɪn/, cos đọc là "cosine" /ˈkəʊ.saɪn/.',
    },
    {
      id: 'f-5',
      titleVi: 'Giới hạn độ lớn của hợp lực',
      latex: '|F_1 - F_2| \\le F \\le F_1 + F_2',
      mathReading:
        'The absolute value of F one minus F two is less than or equal to F, which is less than or equal to F one plus F two.',
      mathReadingIpa: '/ði ˈæb.sə.luːt ˈvæl.juː əv ef wʌn ˈmaɪ.nəs ef tuː ɪz les ðæn ɔː ˈiː.kwəl tuː ef | wɪtʃ ɪz les ðæn ɔː ˈiː.kwəl tuː ef wʌn plʌs ef tuː/',
      physicsMeaning:
        'The magnitude of the resultant force always lies between the difference and the sum of the two individual forces.',
      physicsMeaningIpa: '/ðə ˈmæɡ.nɪ.tjuːd əv ðə rɪˈzʌl.tənt fɔːs ˈɔːl.weɪz laɪz bɪˈtwiːn ðə ˈdɪf.ər.əns ænd ðə sʌm əv ðə tuː ˌɪn.dɪˈvɪdʒ.u.əl ˈfɔː.sɪz/',
      unitsNoteVi: 'Kí hiệu |...| đọc là "the absolute value of ...".',
    },
  ],
  laws: [
    {
      id: 'l-1',
      nameVi: 'Quy tắc hình bình hành',
      nameEn: 'The Parallelogram Rule of Vector Addition',
      statementVi:
        'Nếu hai lực đồng quy làm thành hai cạnh của một hình bình hành, thì đường chéo kẻ từ điểm đồng quy biểu diễn hợp lực của chúng.',
      formulaLatex: '\\vec{F} = \\vec{F}_1 + \\vec{F}_2',
      conditionsVi: 'Áp dụng cho hai lực đồng quy (có giá cắt nhau tại một điểm) tác dụng lên cùng một vật rắn.',
      exampleEn: 'If F1 = 3 N and F2 = 4 N act at 90 degrees, the resultant force has a magnitude of 5 N.',
      levelEasy:
        'Draw two forces as two sides of a parallelogram. The diagonal from the same point is the resultant force.',
      levelEasyIpa: '/drɔː tuː ˈfɔː.sɪz æz tuː saɪdz əv ə ˌpær.əˈlel.ə.ɡræm | ðə daɪˈæɡ.ən.əl frɒm ðə seɪm pɔɪnt ɪz ðə rɪˈzʌl.tənt fɔːs/',
      levelClassroom:
        'When two concurrent forces are represented by two adjacent sides of a parallelogram, the diagonal drawn from their common point represents the resultant force.',
      levelClassroomIpa: '/wen tuː kənˈkʌr.ənt ˈfɔː.sɪz ɑː ˌrep.rɪˈzen.tɪd baɪ tuː əˈdʒeɪ.sənt saɪdz əv ə ˌpær.əˈlel.ə.ɡræm | ðə daɪˈæɡ.ən.əl drɔːn frɒm ðeə ˈkɒm.ən pɔɪnt ˌrep.rɪˈzents ðə rɪˈzʌl.tənt fɔːs/',
      levelAcademic:
        'If two concurrent force vectors acting on a particle are represented in magnitude and direction by two adjacent sides of a parallelogram, their vector sum is represented by the diagonal originating from their point of intersection.',
      levelAcademicIpa: '/ɪf tuː kənˈkʌr.ənt fɔːs ˈvek.təz ˈæk.tɪŋ ɒn ə ˈpɑː.tɪ.kəl ɑː ˌrep.rɪˈzen.tɪd ɪn ˈmæɡ.nɪ.tjuːd ænd dəˈrek.ʃən baɪ tuː əˈdʒeɪ.sənt saɪdz əv ə ˌpær.əˈlel.ə.ɡræm | ðeə ˈvek.tər sʌm ɪz ˌrep.rɪˈzen.tɪd baɪ ðə daɪˈæɡ.ən.əl əˈrɪdʒ.ɪ.neɪ.tɪŋ frɒm ðeə pɔɪnt əv ˌɪn.təˈsek.ʃən/',
    },
    {
      id: 'l-2',
      nameVi: 'Điều kiện cân bằng của một chất điểm',
      nameEn: 'Condition for Equilibrium of a Particle',
      statementVi:
        'Muốn cho một chất điểm đứng cân bằng thì hợp lực của các lực tác dụng lên nó phải bằng không.',
      formulaLatex: '\\sum \\vec{F}_i = \\vec{0}',
      conditionsVi: 'Chất điểm ở trạng thái cân bằng (đứng yên hoặc chuyển động thẳng đều) trong hệ quy chiếu quán tính.',
      exampleEn: 'A lamp hanging motionless from a ceiling has tension balancing its weight, so the net force is zero.',
      levelEasy: 'For an object to be in equilibrium, all forces on it must add up to zero.',
      levelEasyIpa: '/fɔːr æn ˈɒb.dʒɪkt tuː biː ɪn ˌiː.kwɪˈlɪb.ri.əm | ɔːl ˈfɔː.sɪz ɒn ɪt mʌst æd ʌp tuː ˈzɪə.rəʊ/',
      levelClassroom:
        'An object is in equilibrium when the vector sum of all forces acting on it is equal to zero.',
      levelClassroomIpa: '/æn ˈɒb.dʒɪkt ɪz ɪn ˌiː.kwɪˈlɪb.ri.əm wen ðə ˈvek.tər sʌm əv ɔːl ˈfɔː.sɪz ˈæk.tɪŋ ɒn ɪt ɪz ˈiː.kwəl tuː ˈzɪə.rəʊ/',
      levelAcademic:
        'A necessary and sufficient condition for translational equilibrium of a particle in an inertial frame of reference is that the vector sum of all external forces acting upon it vanishes.',
      levelAcademicIpa: '/ə ˈnes.ə.sər.i ænd səˈfɪʃ.ənt kənˈdɪʃ.ən fɔː trænzˈleɪ.ʃən.əl ˌiː.kwɪˈlɪb.ri.əm əv ə ˈpɑː.tɪ.kəl ɪn æn ɪˈnɜː.ʃəl freɪm əv ˈref.ər.əns ɪz ðæt ðə ˈvek.tər sʌm əv ɔːl ɪkˈstɜː.nəl ˈfɔː.sɪz ˈæk.tɪŋ əˈpɒn ɪt ˈvæn.ɪ.ʃɪz/',
    },
  ],
  classroomPhrases: [
    {
      id: 'cp-1',
      category: 'Chào hỏi & Mở bài',
      english: 'Good morning, everyone. Today we are going to learn about composition and resolution of forces.',
      ipa: '/ɡʊd ˈmɔː.nɪŋ ˈev.ri.wʌn | təˈdeɪ wiː ɑː ˈɡəʊ.ɪŋ tuː lɜːn əˈbaʊt ˌkɒm.pəˈzɪʃ.ən ænd ˌrez.əˈluː.ʃən əv ˈfɔː.sɪz/',
      vietnamese: 'Chào cả lớp. Hôm nay chúng ta sẽ học bài Tổng hợp và phân tích lực.',
    },
    {
      id: 'cp-2',
      category: 'Đặt câu hỏi',
      english: 'What happens when two forces act in the same direction?',
      ipa: '/wɒt ˈhæp.ənz wen tuː ˈfɔː.sɪz ækt ɪn ðə seɪm dəˈrek.ʃən/',
      vietnamese: 'Điều gì xảy ra khi hai lực tác dụng cùng chiều nhau?',
    },
    {
      id: 'cp-3',
      category: 'Giao nhiệm vụ',
      english: 'Please work in groups of four and complete the measurement table in five minutes.',
      ipa: '/pliːz wɜːk ɪn ɡruːps əv fɔːr ænd kəmˈpliːt ðə ˈmeʒ.ə.mənt ˈteɪ.bəl ɪn faɪv ˈmɪn.ɪts/',
      vietnamese: 'Các em làm việc theo nhóm 4 và hoàn thành bảng đo trong 5 phút nhé.',
    },
    {
      id: 'cp-4',
      category: 'Hướng dẫn vẽ hình',
      english: 'First, draw the x-axis parallel to the inclined plane and the y-axis perpendicular to it.',
      ipa: '/fɜːst | drɔː ði eks ˈæk.sɪs ˈpær.ə.lel tuː ði ɪnˈklaɪnd pleɪn ænd ðə waɪ ˈæk.sɪs ˌpɜː.pənˈdɪk.jə.lər tuː ɪt/',
      vietnamese: 'Đầu tiên, vẽ trục Ox song song với mặt phẳng nghiêng và trục Oy vuông góc với nó.',
    },
    {
      id: 'cp-5',
      category: 'Kiểm tra mức hiểu',
      english: 'Does this step make sense to everyone, or should I explain it one more time?',
      ipa: '/dʌz ðɪs step meɪk sens tuː ˈev.ri.wʌn | ɔː ʃʊd aɪ ɪkˈspleɪn ɪt wʌn mɔː taɪm/',
      vietnamese: 'Bước này cả lớp đã rõ chưa, hay cô/thầy giải thích lại một lần nữa nhé?',
    },
    {
      id: 'cp-6',
      category: 'Nhận xét & Khuyến khích',
      english: 'Excellent observation! You remembered to include both magnitude and direction.',
      ipa: '/ˈek.sə.lənt ˌɒb.zəˈveɪ.ʃən | juː rɪˈmem.bəd tuː ɪnˈkluːd bəʊθ ˈmæɡ.nɪ.tjuːd ænd dəˈrek.ʃən/',
      vietnamese: 'Nhận xét rất tốt! Em đã nhớ nêu đủ cả độ lớn và hướng của lực.',
    },
    {
      id: 'cp-7',
      category: 'Chỉnh lỗi nhẹ nhàng',
      english: 'You are very close. Check the sign of cosine alpha when the angle is greater than 90 degrees.',
      ipa: '/juː ɑː ˈver.i kləʊs | tʃek ðə saɪn əv ˈkəʊ.saɪn ˈæl.fə wen ði ˈæŋ.ɡəl ɪz ˈɡreɪ.tər ðæn ˈnaɪn.ti dɪˈɡriːz/',
      vietnamese: 'Em làm gần đúng rồi. Hãy kiểm tra dấu của cos alpha khi góc lớn hơn 90 độ nhé.',
    },
    {
      id: 'cp-8',
      category: 'Hướng dẫn thí nghiệm',
      english: 'Make sure the ring does not touch the magnetic board so we can minimize friction.',
      ipa: '/meɪk ʃɔː ðə rɪŋ dʌz nɒt tʌtʃ ðə mæɡˈnet.ɪk bɔːd səʊ wiː kæn ˈmɪn.ɪ.maɪz ˈfrɪk.ʃən/',
      vietnamese: 'Đảm bảo vòng nhẫn không chạm bảng từ để giảm thiểu lực ma sát nhé.',
    },
    {
      id: 'cp-9',
      category: 'Chốt kiến thức',
      english: 'To summarize, remember three key ideas: vector sum, parallelogram rule, and zero net force.',
      ipa: '/tuː ˈsʌm.ə.raɪz | rɪˈmem.bər θriː kiː aɪˈdɪəz | ˈvek.tər sʌm | ˌpær.əˈlel.ə.ɡræm ruːl | ænd ˈzɪə.rəʊ net fɔːs/',
      vietnamese: 'Tóm lại, hãy nhớ 3 ý chính: tổng vectơ, quy tắc hình bình hành và hợp lực bằng không.',
    },
    {
      id: 'cp-10',
      category: 'Giao bài tập về nhà',
      english: 'For homework, please solve exercises 1 and 2 on page 58 and prepare your diagrams.',
      ipa: '/fɔː ˈhəʊm.wɜːk | pliːz sɒlv ˈek.sə.saɪ.zɪz wʌn ænd tuː ɒn peɪdʒ ˌfɪf.tiˈeɪt ænd prɪˈpeə jɔː ˈdaɪ.ə.ɡræmz/',
      vietnamese: 'Về nhà, các em làm bài tập 1 và 2 trang 58 và vẽ sẵn hình biểu diễn lực nhé.',
    },
  ],
  studentQuestions: [
    {
      id: 'sq-1',
      studentType: 'Học sinh chưa hiểu bài',
      questionEn: 'Teacher, why can we not just add 3 newtons and 4 newtons to get 7 newtons every time?',
      questionIpa: '/ˈtiː.tʃər | waɪ kæn wiː nɒt dʒʌst æd θriː ˈnjuː.tənz ænd fɔː ˈnjuː.tənz tuː ɡet ˈsev.ən ˈnjuː.tənz ˈev.ri taɪm/',
      questionVi: 'Thưa cô/thầy, tại sao ta không thể cứ cộng 3 N với 4 N thành 7 N trong mọi trường hợp ạ?',
      sampleAnswerEn:
        'Great question! Because force is a vector quantity, direction matters. We only get 7 newtons when both forces pull in the exact same direction.',
      sampleAnswerIpa: '/ɡreɪt ˈkwes.tʃən | bɪˈkɒz fɔːs ɪz ə ˈvek.tər ˈkwɒn.tə.ti | dəˈrek.ʃən ˈmæt.əz | wiː ˈəʊn.li ɡet ˈsev.ən ˈnjuː.tənz wen bəʊθ ˈfɔː.sɪz pʊl ɪn ði ɪɡˈzækt seɪm dəˈrek.ʃən/',
      sampleAnswerVi:
        'Câu hỏi rất hay! Vì lực là đại lượng vectơ nên hướng rất quan trọng. Ta chỉ được 7 N khi hai lực kéo cùng một hướng.',
    },
    {
      id: 'sq-2',
      studentType: 'Học sinh khá',
      questionEn: 'What if the angle between F1 and F2 is 90 degrees? Does the formula become simpler?',
      questionIpa: '/wɒt ɪf ði ˈæŋ.ɡəl bɪˈtwiːn ef wʌn ænd ef tuː ɪz ˈnaɪn.ti dɪˈɡriːz | dʌz ðə ˈfɔː.mjə.lə bɪˈkʌm ˈsɪm.plər/',
      questionVi: 'Nếu góc giữa F1 và F2 là 90 độ thì công thức có gọn hơn không ạ?',
      sampleAnswerEn:
        'Yes! Cosine of 90 degrees equals zero, so the formula simplifies to the Pythagorean theorem: F equals the square root of F1 squared plus F2 squared.',
      sampleAnswerIpa: '/jes | ˈkəʊ.saɪn əv ˈnaɪn.ti dɪˈɡriːz ˈiː.kwəlz ˈzɪə.rəʊ | səʊ ðə ˈfɔː.mjə.lə ˈsɪm.plɪ.faɪz tuː ðə paɪˌθæɡ.əˈriː.ən ˈθɪə.rəm | ef ˈiː.kwəlz ðə skweə ruːt əv ef wʌn skweəd plʌs ef tuː skweəd/',
      sampleAnswerVi:
        'Đúng rồi! Cos 90 độ bằng 0 nên công thức rút gọn thành định lí Py-ta-go: F bằng căn bậc hai của F1 bình cộng F2 bình.',
    },
    {
      id: 'sq-3',
      studentType: 'Học sinh giỏi',
      questionEn: 'Is it possible for three forces of 2 N, 3 N, and 6 N to be in equilibrium?',
      questionIpa: '/ɪz ɪt ˈpɒs.ə.bəl fɔː θriː ˈfɔː.sɪz əv tuː ˈnjuː.tənz | θriː ˈnjuː.tənz | ænd sɪks ˈnjuː.tənz tuː biː ɪn ˌiː.kwɪˈlɪb.ri.əm/',
      questionVi: 'Liệu ba lực có độ lớn 2 N, 3 N và 6 N có thể cân bằng nhau được không ạ?',
      sampleAnswerEn:
        'No, they cannot. The maximum resultant of 2 N and 3 N is only 5 N, which is smaller than 6 N, so they can never balance the 6 N force.',
      sampleAnswerIpa: '/nəʊ ðeɪ ˈkæn.ɒt | ðə ˈmæk.sɪ.məm rɪˈzʌl.tənt əv tuː ˈnjuː.tənz ænd θriː ˈnjuː.tənz ɪz ˈəʊn.li faɪv ˈnjuː.tənz | wɪtʃ ɪz ˈsmɔː.lər ðæn sɪks ˈnjuː.tənz | səʊ ðeɪ kæn ˈnev.ər ˈbæl.əns ðə sɪks ˈnjuː.tən fɔːs/',
      sampleAnswerVi:
        'Không thể được. Hợp lực lớn nhất của 2 N và 3 N chỉ là 5 N, nhỏ hơn 6 N nên không thể cân bằng với lực 6 N.',
    },
    {
      id: 'sq-4',
      studentType: 'Học sinh hay phản biện',
      questionEn: 'If the net force is zero, does that always mean the object is not moving?',
      questionIpa: '/ɪf ðə net fɔːs ɪz ˈzɪə.rəʊ | dʌz ðæt ˈɔːl.weɪz miːn ði ˈɒb.dʒɪkt ɪz nɒt ˈmuː.vɪŋ/',
      questionVi: 'Nếu hợp lực bằng không thì có phải lúc nào vật cũng đứng yên không ạ?',
      sampleAnswerEn:
        'Not necessarily. Zero net force means zero acceleration, so the object can either stay at rest or keep moving at a constant velocity in a straight line.',
      sampleAnswerIpa: '/nɒt ˌnes.əˈser.əl.i | ˈzɪə.rəʊ net fɔːs miːnz ˈzɪə.rəʊ əkˌsel.əˈreɪ.ʃən | səʊ ði ˈɒb.dʒɪkt kæn ˈaɪ.ðər steɪ ət rest ɔː kiːp ˈmuː.vɪŋ ət ə ˈkɒn.stənt vəˈlɒs.ə.ti ɪn ə streɪt laɪn/',
      sampleAnswerVi:
        'Không hẳn vậy. Hợp lực bằng không nghĩa là gia tốc bằng không, nên vật có thể đứng yên hoặc chuyển động thẳng đều với vận tốc không đổi.',
    },
    {
      id: 'sq-5',
      studentType: 'Học sinh giỏi tiếng Anh',
      questionEn: 'When resolving weight on an inclined plane, why do we choose axes parallel and perpendicular to the slope rather than horizontal and vertical?',
      questionIpa: '/wen rɪˈzɒl.vɪŋ weɪt ɒn æn ɪnˈklaɪnd pleɪn | waɪ duː wiː tʃuːz ˈæk.siːz ˈpær.ə.lel ænd ˌpɜː.pənˈdɪk.jə.lər tuː ðə sləʊp ˈrɑː.ðər ðæn ˌhɒr.ɪˈzɒn.təl ænd ˈvɜː.tɪ.kəl/',
      questionVi: 'Khi phân tích trọng lực trên mặt phẳng nghiêng, vì sao ta chọn hệ trục song song và vuông góc với mặt nghiêng thay vì ngang và thẳng đứng ạ?',
      sampleAnswerEn:
        'Because the object moves along the slope, aligning the x-axis with the incline makes acceleration zero along the y-axis, which greatly simplifies the equations.',
      sampleAnswerIpa: '/bɪˈkɒz ði ˈɒb.dʒɪkt muːvz əˈlɒŋ ðə sləʊp | əˈlaɪ.nɪŋ ði eks ˈæk.sɪs wɪð ði ˈɪn.klaɪn meɪks əkˌsel.əˈreɪ.ʃən ˈzɪə.rəʊ əˈlɒŋ ðə waɪ ˈæk.sɪs | wɪtʃ ˈɡreɪt.li ˈsɪm.plɪ.faɪz ði ɪˈkweɪ.ʒənz/',
      sampleAnswerVi:
        'Vì vật chuyển động dọc theo mặt nghiêng, chọn trục Ox dọc mặt nghiêng giúp gia tốc theo trục Oy bằng 0, làm phương trình đơn giản hơn rất nhiều.',
    },
    {
      id: 'sq-6',
      studentType: 'Học sinh chưa hiểu bài',
      questionEn: 'How do I know which component uses sine and which one uses cosine?',
      questionIpa: '/haʊ duː aɪ nəʊ wɪtʃ kəmˈpəʊ.nənt ˈjuː.zɪz saɪn ænd wɪtʃ wʌn ˈjuː.zɪz ˈkəʊ.saɪn/',
      questionVi: 'Làm sao em biết thành phần nào dùng sin, thành phần nào dùng cos ạ?',
      sampleAnswerEn:
        'Look at the angle theta. The side adjacent to theta uses cosine, and the side opposite to theta uses sine.',
      sampleAnswerIpa: '/lʊk ət ði ˈæŋ.ɡəl ˈθiː.tə | ðə saɪd əˈdʒeɪ.sənt tuː ˈθiː.tə ˈjuː.zɪz ˈkəʊ.saɪn | ænd ðə saɪd ˈɒp.ə.zɪt tuː ˈθiː.tə ˈjuː.zɪz saɪn/',
      sampleAnswerVi: 'Hãy nhìn vào góc theta. Cạnh kề với góc theta dùng cos, cạnh đối diện góc theta dùng sin.',
    },
    {
      id: 'sq-7',
      studentType: 'Học sinh khá',
      questionEn: 'Can we resolve one force into components that are not perpendicular to each other?',
      questionIpa: '/kæn wiː rɪˈzɒlv wʌn fɔːs ˈɪn.tuː kəmˈpəʊ.nənts ðæt ɑː nɒt ˌpɜː.pənˈdɪk.jə.lər tuː iːtʃ ˈʌð.ər/',
      questionVi: 'Ta có thể phân tích một lực thành hai thành phần không vuông góc với nhau không ạ?',
      sampleAnswerEn:
        'Yes, mathematically you can resolve a force along any two chosen directions, as long as they form a parallelogram with the original force as the diagonal.',
      sampleAnswerIpa: '/jes | ˌmæθ.əˈmæt.ɪ.kəl.i juː kæn rɪˈzɒlv ə fɔːs əˈlɒŋ ˈen.i tuː ˈtʃəʊ.zən dəˈrek.ʃənz | æz lɒŋ æz ðeɪ fɔːm ə ˌpær.əˈlel.ə.ɡræm wɪð ði əˈrɪdʒ.ɪ.nəl fɔːs æz ðə daɪˈæɡ.ən.əl/',
      sampleAnswerVi:
        'Có, về mặt toán học em có thể phân tích theo hai phương bất kì miễn là tạo thành hình bình hành có đường chéo là lực ban đầu.',
    },
    {
      id: 'sq-8',
      studentType: 'Học sinh hay phản biện',
      questionEn: 'In our experiment, why did our measured resultant force differ slightly from the calculated value?',
      questionIpa: '/ɪn aʊər ɪkˈsper.ɪ.mənt | waɪ dɪd aʊər ˈmeʒ.əd rɪˈzʌl.tənt fɔːs ˈdɪf.ər ˈslaɪt.li frɒm ðə ˈkæl.kjə.leɪ.tɪd ˈvæl.juː/',
      questionVi: 'Trong thí nghiệm vừa rồi, vì sao hợp lực đo được hơi lệch so với giá trị tính toán ạ?',
      sampleAnswerEn:
        'That difference comes from experimental errors, such as friction between the ring and the board, or slight parallax error when reading the spring scales.',
      sampleAnswerIpa: '/ðæt ˈdɪf.ər.əns kʌmz frɒm ɪkˌsper.ɪˈmen.təl ˈer.əz | sʌtʃ æz ˈfrɪk.ʃən bɪˈtwiːn ðə rɪŋ ænd ðə bɔːd | ɔː slaɪt ˈpær.ə.læks ˈer.ər wen ˈriː.dɪŋ ðə sprɪŋ skeɪlz/',
      sampleAnswerVi:
        'Sự chênh lệch đó đến từ sai số thí nghiệm, như ma sát giữa vòng nhẫn với bảng hoặc sai số góc nhìn khi đọc số chỉ lực kế.',
    },
    {
      id: 'sq-9',
      studentType: 'Học sinh giỏi',
      questionEn: 'Does the parallelogram rule still apply if the two forces act at different points on a rigid body?',
      questionIpa: '/dʌz ðə ˌpær.əˈlel.ə.ɡræm ruːl stɪl əˈplaɪ ɪf ðə tuː ˈfɔː.sɪz ækt ət ˈdɪf.ər.ənt pɔɪnts ɒn ə ˈrɪdʒ.ɪd ˈbɒd.i/',
      questionVi: 'Quy tắc hình bình hành còn đúng nếu hai lực đặt tại hai điểm khác nhau trên vật rắn không ạ?',
      sampleAnswerEn:
        'Only if their lines of action intersect at a single point, so we can slide the vectors along their lines of action to that concurrent point.',
      sampleAnswerIpa: '/ˈəʊn.li ɪf ðeə laɪnz əv ˈæk.ʃən ˌɪn.təˈsekt ət ə ˈsɪŋ.ɡəl pɔɪnt | səʊ wiː kæn slaɪd ðə ˈvek.təz əˈlɒŋ ðeə laɪnz əv ˈæk.ʃən tuː ðæt kənˈkʌr.ənt pɔɪnt/',
      sampleAnswerVi:
        'Chỉ đúng khi giá của hai lực cắt nhau tại một điểm, khi đó ta có thể trượt hai lực trên giá của chúng về điểm đồng quy đó.',
    },
    {
      id: 'sq-10',
      studentType: 'Học sinh giỏi tiếng Anh',
      questionEn: 'What is the difference between mass and weight in everyday English versus Physics?',
      questionIpa: '/wɒt ɪz ðə ˈdɪf.ər.əns bɪˈtwiːn mæs ænd weɪt ɪn ˈev.ri.deɪ ˈɪŋ.ɡlɪʃ ˈvɜː.səs ˈfɪz.ɪks/',
      questionVi: 'Sự khác biệt giữa mass và weight trong tiếng Anh đời thường và trong Vật lí là gì ạ?',
      sampleAnswerEn:
        'In everyday life people mix them up, but in Physics, mass is the scalar amount of matter measured in kilograms, while weight is the gravitational force vector measured in newtons.',
      sampleAnswerIpa: '/ɪn ˈev.ri.deɪ laɪf ˈpiː.pəl mɪks ðem ʌp | bʌt ɪn ˈfɪz.ɪks | mæs ɪz ðə ˈskeɪ.lər əˈmaʊnt əv ˈmæt.ər ˈmeʒ.əd ɪn ˈkɪl.ə.ɡræmz | waɪl weɪt ɪz ðə ˌɡræv.ɪˈteɪ.ʃən.əl fɔːs ˈvek.tər ˈmeʒ.əd ɪn ˈnjuː.tənz/',
      sampleAnswerVi:
        'Trong đời thường mọi người hay dùng lẫn lộn, nhưng trong Vật lí, khối lượng (mass) là đại lượng vô hướng đo bằng kg, còn trọng lượng (weight) là vectơ lực hút Trái Đất đo bằng N.',
    },
  ],
  practiceRoadmap: [
    {
      step: 1,
      titleVi: 'Luyện 15 thuật ngữ lực & cặp từ dễ nhầm',
      durationMinutes: 6,
      focusVi: 'Trọng âm các từ đa âm tiết: resultant, parallelogram, equilibrium, perpendicular.',
    },
    {
      step: 2,
      titleVi: 'Đọc thành thạo 5 công thức tổng hợp & phân tích lực',
      durationMinutes: 5,
      focusVi: 'Phân biệt rõ cách đọc biểu thức toán và ý nghĩa Vật lí của F = sqrt(...).',
    },
    {
      step: 3,
      titleVi: 'Nói đuổi (Shadowing) 6 đoạn kịch bản lời giảng',
      durationMinutes: 8,
      focusVi: 'Ngắt nghỉ tự nhiên ở tốc độ 0,85x trước khi tăng lên 1,0x.',
    },
    {
      step: 4,
      titleVi: 'Phản xạ với 3 câu hỏi bất ngờ của học sinh',
      durationMinutes: 6,
      focusVi: 'Tập trả lời ngắn gọn, bình tĩnh khi học sinh hỏi về góc 90° và cân bằng chuyển động đều.',
    },
  ],
};

export const DEMO_LESSON_PLAN_11: LessonPlan = {
  id: 'demo-lesson-11-shm',
  ownerId: 'demo',
  ownerName: 'Giáo án mẫu chuẩn hóa · PHY-ENGLISH',
  title: 'Bài 1–2: Dao động điều hòa và Các đại lượng đặc trưng',
  grade: '11',
  textbook: 'Kết nối tri thức với cuộc sống',
  periods: 2,
  englishLevel: 'intermediate',
  englishRatio: 50,
  reviewStatus: 'mentor_reviewed',
  sharedForReview: true,
  reviewedBy:
    'Nhóm 05 HS đồng kiểm tra (Nam Khánh · Thái An · Minh Anh · Quang Minh · Huy Phong · Minh họa quy trình)',
  reviewNotes:
    'Cả 05 học sinh đã đồng kiểm tra 5 lớp đối chiếu CT GDPT 2018 Vật lí 11 (KNTT), chuẩn hóa ngữ pháp 2 cột, IPA và cách đọc pha dao động, tần số góc.',
  isDemo: true,
  verificationFlags: [],
  bilingualSections: [
    {
      id: 's11-1',
      headingVi: 'I. Mục tiêu bài học',
      headingEn: 'I. Learning Objectives',
      sectionType: 'Mục tiêu',
      contentVi:
        '• Nêu được khái niệm dao động cơ, dao động tuần hoàn và dao động điều hòa.\n• Xác định được biên độ (A), chu kì (T), tần số (f), tần số góc (ω) và độ lệch pha từ phương trình và đồ thị li độ – thời gian (x–t).\n• Viết và đọc đúng phương trình x = A cos(ωt + φ) bằng tiếng Anh trong lớp học song ngữ.',
      contentEn:
        '• State the definitions of mechanical oscillation, periodic motion, and simple harmonic motion.\n• Identify amplitude (A), period (T), frequency (f), angular frequency (ω), and phase difference from equations and displacement–time (x–t) graphs.\n• Write and pronounce the equation x = A cos(ωt + φ) accurately in English in a bilingual classroom.',
    },
    {
      id: 's11-2',
      headingVi: 'II. Khởi động & Quan sát thực tế',
      headingEn: 'II. Warm-up & Real-world Observation',
      sectionType: 'Khởi động',
      contentVi:
        'GV cho HS quan sát quả lắc đồng hồ, dây đàn ghi-ta rung và con lắc lò xo rồi gọi HS phát biểu.\nCâu hỏi cho HS: Chuyển động lặp đi lặp lại quanh một vị trí cân bằng gọi là gì?',
      contentEn:
        'The teacher asks students to observe a clock pendulum, a vibrating guitar string, and a spring-mass oscillator, then share their observations.\nQuestion for students: What do we call a motion that repeats back and forth around an equilibrium position?',
    },
    {
      id: 's11-3',
      headingVi: 'III. Hình thành kiến thức: Phương trình & Đồ thị dao động điều hòa',
      headingEn: 'III. Core Concept: Equation & Graph of Simple Harmonic Motion',
      sectionType: 'Hình thành kiến thức',
      contentVi:
        'GV trình chiếu đồ thị li độ – thời gian (x–t), hướng dẫn HS đối chiếu các đại lượng trong phương trình.\nLời giảng: Dao động điều hòa là dao động trong đó li độ của vật là một hàm côsin (hoặc sin) của thời gian: x = A cos(ωt + φ).\n• A > 0 là biên độ — độ dịch chuyển cực đại khỏi vị trí cân bằng.\n• T (s) là chu kì — thời gian thực hiện một dao động toàn phần; f = 1/T (Hz) là tần số.\n• ω = 2π/T = 2πf (rad/s) là tần số góc.',
      contentEn:
        'The teacher displays a displacement–time (x–t) graph and guides students to match each physical quantity with the equation.\nLecture: Simple harmonic motion is an oscillation whose displacement is a cosine (or sine) function of time: x = A cos(ωt + φ).\n• A > 0 is the amplitude — the maximum displacement from the equilibrium position.\n• T (s) is the period — the time for one complete oscillation; f = 1/T (Hz) is the frequency.\n• ω = 2π/T = 2πf (rad/s) is the angular frequency.',
    },
    {
      id: 's11-4',
      headingVi: 'IV. Vận tốc, gia tốc và tính chất kéo về',
      headingEn: 'IV. Velocity, Acceleration & Restoring Property',
      sectionType: 'Luyện tập',
      contentVi:
        'GV tổ chức HS phân tích đồ thị x–t theo nhóm để rút ra công thức vận tốc và gia tốc.\nLời giảng: Vận tốc là v = -ωA sin(ωt + φ) và gia tốc là a = -ω²x.\nCâu hỏi cho HS: Vectơ gia tốc trong dao động điều hòa luôn hướng về đâu?\nKết luận: Gia tốc luôn hướng về vị trí cân bằng và có độ lớn tỉ lệ thuận với độ lớn li độ.',
      contentEn:
        'The teacher organizes students in groups to analyze the x–t graph and derive the velocity and acceleration equations.\nLecture: The velocity is v = -ωA sin(ωt + φ) and the acceleration is a = -ω²x.\nQuestion for students: Which direction does the acceleration vector always point in simple harmonic motion?\nConclusion: The acceleration always points toward the equilibrium position and is directly proportional to the displacement.',
    },
  ],
  teachingScript: [
    {
      id: 'scr11-1',
      stage: 'Mở bài',
      vietnameseCue: 'Giới thiệu bài Dao động điều hòa bằng câu ngắn gọn, dễ nói.',
      englishSpeech:
        'Good morning, class. Today we will study simple harmonic motion. Look at this hanging spring moving up and down around one fixed point.',
      ipa: '/ɡʊd ˈmɔː.nɪŋ klɑːs | təˈdeɪ wiː wɪl ˈstʌd.i ˈsɪm.pəl hɑːˈmɒn.ɪk ˈməʊ.ʃən | lʊk æt ðɪs ˈhæŋ.ɪŋ sprɪŋ ˈmuː.vɪŋ ʌp ænd daʊn əˈraʊnd wʌn fɪkst pɔɪnt/',
      deliveryTipVi: 'Nhấn rõ "simple harmonic motion" và dùng tay mô phỏng chuyển động lên xuống.',
    },
    {
      id: 'scr11-2',
      stage: 'Định nghĩa biên độ & vị trí cân bằng',
      vietnameseCue: 'Giải thích vị trí cân bằng và biên độ A.',
      englishSpeech:
        'The center point is called the equilibrium position. The maximum distance from the equilibrium position is the amplitude, written as capital A.',
      ipa: '/ðə ˈsen.tər pɔɪnt ɪz kɔːld ði ˌiː.kwɪˈlɪb.ri.əm pəˈzɪʃ.ən | ðə ˈmæk.sɪ.məm ˈdɪs.təns frɒm ði ˌiː.kwɪˈlɪb.ri.əm pəˈzɪʃ.ən ɪz ði ˈæm.plɪ.tjuːd | ˈrɪt.ən æz ˈkæp.ɪ.təl eɪ/',
      deliveryTipVi: 'Tách rõ 2 câu ngắn; nhấn âm 1 của "AM-pli-tude".',
    },
    {
      id: 'scr11-3',
      stage: 'Giải thích chu kì và tần số',
      vietnameseCue: 'Phân biệt chu kì T (giây) và tần số f (Héc).',
      englishSpeech:
        'Period T is the time needed for one complete oscillation. Frequency f is the number of oscillations in one second, measured in hertz.',
      ipa: '/ˈpɪə.ri.əd tiː ɪz ðə taɪm ˈniː.dɪd fɔː wʌn kəmˈpliːt ˌɒs.ɪˈleɪ.ʃən | ˈfriː.kwən.si ef ɪz ðə ˈnʌm.bər əv ˌɒs.ɪˈleɪ.ʃənz ɪn wʌn ˈsek.ənd | ˈmeʒ.əd ɪn hɜːts/',
      deliveryTipVi: 'Đọc rõ "hertz" /hɜːts/ có âm cuối /ts/ nhẹ.',
    },
    {
      id: 'scr11-4',
      stage: 'Đọc phương trình dao động',
      vietnameseCue: 'Hướng dẫn học sinh đọc phương trình x = A cos(ωt + φ).',
      englishSpeech:
        'The displacement equation is x equals A cosine of omega t plus phi. Here, omega is the angular frequency in radians per second.',
      ipa: '/ðə dɪˈspleɪs.mənt ɪˈkweɪ.ʒən ɪz eks ˈiː.kwəlz eɪ ˈkəʊ.saɪn əv əʊˈmiː.ɡə tiː plʌs faɪ | hɪər | əʊˈmiː.ɡə ɪz ði ˈæŋ.ɡjə.lər ˈfriː.kwən.si ɪn ˈreɪ.di.ənz pɜː ˈsek.ənd/',
      deliveryTipVi: 'Đọc chậm chữ cái Hy Lạp: omega /əʊˈmiː.ɡə/ và phi /faɪ/.',
    },
    {
      id: 'scr11-5',
      stage: 'Tổng kết đặc điểm gia tốc',
      vietnameseCue: 'Nhấn mạnh công thức a = -ω²x.',
      englishSpeech:
        'Remember this key rule. Acceleration always points toward the equilibrium position, and its equation is a equals minus omega squared x.',
      ipa: '/rɪˈmem.bər ðɪs kiː ruːl | əkˌsel.əˈreɪ.ʃən ˈɔːl.weɪz pɔɪnts təˈwɔːdz ði ˌiː.kwɪˈlɪb.ri.əm pəˈzɪʃ.ən | ænd ɪts ɪˈkweɪ.ʒən ɪz eɪ ˈiː.kwəlz ˈmaɪ.nəs əʊˈmiː.ɡə skweəd eks/',
      deliveryTipVi: 'Ngắt nghỉ sau "key rule" để học sinh ghi nhớ.',
    },
  ],
  terms: [
    {
      id: 't11-1',
      termEn: 'simple harmonic motion',
      ipa: '/ˈsɪm.pəl hɑːˈmɒn.ɪk ˈməʊ.ʃən/',
      meaningVi: 'dao động điều hòa',
      definitionEn: 'Periodic motion whose displacement varies sinusoidally with time.',
      exampleEn: 'A mass on an ideal spring performs simple harmonic motion.',
      pronunciationGuideVi: 'Nhấn âm 2 của har-MON-ic.',
    },
    {
      id: 't11-2',
      termEn: 'oscillation',
      ipa: '/ˌɒs.ɪˈleɪ.ʃən/',
      meaningVi: 'sự dao động',
      definitionEn: 'Repeated back-and-forth movement around an equilibrium position.',
      exampleEn: 'One complete oscillation takes one period T.',
      pronunciationGuideVi: 'Nhấn âm 3: o-si-LÂY-shần.',
    },
    {
      id: 't11-3',
      termEn: 'amplitude',
      ipa: '/ˈæm.plɪ.tjuːd/',
      meaningVi: 'biên độ dao động',
      definitionEn: 'The maximum displacement from the equilibrium position.',
      exampleEn: 'Amplitude is always a positive value.',
      pronunciationGuideVi: 'Nhấn âm 1: AM-pli-tiuđ.',
    },
    {
      id: 't11-4',
      termEn: 'displacement',
      ipa: '/dɪˈspleɪs.mənt/',
      meaningVi: 'li độ / độ dịch chuyển',
      definitionEn: 'The directed distance of the oscillating object from equilibrium.',
      exampleEn: 'Displacement can be positive, negative, or zero.',
      pronunciationGuideVi: 'Nhấn âm 2: đis-PLÂY-smầnt.',
      confusableNoteVi: 'Khác với "distance" (quãng đường luôn dương).',
    },
    {
      id: 't11-5',
      termEn: 'period',
      ipa: '/ˈpɪə.ri.əd/',
      meaningVi: 'chu kì',
      definitionEn: 'The time required to complete one full oscillation.',
      exampleEn: 'The period is measured in seconds.',
      pronunciationGuideVi: 'Nhấn âm 1: PIA-ri-ợt.',
    },
    {
      id: 't11-6',
      termEn: 'frequency',
      ipa: '/ˈfriː.kwən.si/',
      meaningVi: 'tần số',
      definitionEn: 'The number of complete oscillations per second.',
      exampleEn: 'Frequency is the reciprocal of the period.',
      pronunciationGuideVi: 'Nhấn âm 1: PHRI-quần-si.',
    },
    {
      id: 't11-7',
      termEn: 'angular frequency',
      ipa: '/ˈæŋ.ɡjə.lər ˈfriː.kwən.si/',
      meaningVi: 'tần số góc (ω)',
      definitionEn: 'The rate of change of phase angle per unit time, equal to 2πf.',
      exampleEn: 'Angular frequency is measured in radians per second.',
      pronunciationGuideVi: 'Đọc rõ "ANG-giu-lơ".',
    },
    {
      id: 't11-8',
      termEn: 'phase difference',
      ipa: '/feɪz ˈdɪf.ər.əns/',
      meaningVi: 'độ lệch pha',
      definitionEn: 'The difference between the phase angles of two oscillations.',
      exampleEn: 'When the phase difference is zero, two waves oscillate in phase.',
      pronunciationGuideVi: 'Phase đọc /feɪz/ (âm cuối /z/).',
    },
  ],
  formulas: [
    {
      id: 'f11-1',
      titleVi: 'Phương trình li độ của dao động điều hòa',
      latex: 'x = A\\cos(\\omega t + \\varphi)',
      mathReading: 'x equals A cosine of omega t plus phi.',
      mathReadingIpa: '/eks ˈiː.kwəlz eɪ ˈkəʊ.saɪn əv əʊˈmiː.ɡə tiː plʌs faɪ/',
      physicsMeaning: 'Displacement depends sinusoidally on time with amplitude A and angular frequency omega.',
      physicsMeaningIpa: '/dɪˈspleɪs.mənt dɪˈpendz ˌsaɪ.njəˈsɔɪ.dəl.i ɒn taɪm wɪð ˈæm.plɪ.tjuːd eɪ ænd ˈæŋ.ɡjə.lər ˈfriː.kwən.si əʊˈmiː.ɡə/',
      unitsNoteVi: 'x và A cùng đơn vị (cm hoặc m); ω đo bằng rad/s; φ đo bằng rad.',
    },
    {
      id: 'f11-2',
      titleVi: 'Liên hệ giữa tần số góc, chu kì và tần số',
      latex: '\\omega = \\frac{2\\pi}{T} = 2\\pi f',
      mathReading: 'Omega equals two pi over T, which equals two pi f.',
      mathReadingIpa: '/əʊˈmiː.ɡə ˈiː.kwəlz tuː paɪ ˈəʊ.vər tiː | wɪtʃ ˈiː.kwəlz tuː paɪ ef/',
      physicsMeaning: 'Angular frequency equals two pi divided by the period, or two pi times the frequency.',
      physicsMeaningIpa: '/ˈæŋ.ɡjə.lər ˈfriː.kwən.si ˈiː.kwəlz tuː paɪ dɪˈvaɪ.dɪd baɪ ðə ˈpɪə.ri.əd | ɔː tuː paɪ taɪmz ðə ˈfriː.kwən.si/',
      unitsNoteVi: 'π đọc là "pi" /paɪ/, đơn vị tần số f là hertz (Hz).',
    },
    {
      id: 'f11-3',
      titleVi: 'Công thức gia tốc trong dao động điều hòa',
      latex: 'a = -\\omega^2 x',
      mathReading: 'a equals minus omega squared x.',
      mathReadingIpa: '/eɪ ˈiː.kwəlz ˈmaɪ.nəs əʊˈmiː.ɡə skweəd eks/',
      physicsMeaning: 'Acceleration is directly proportional to displacement and always opposite in direction.',
      physicsMeaningIpa: '/əkˌsel.əˈreɪ.ʃən ɪz dəˈrekt.li prəˈpɔː.ʃən.əl tuː dɪˈspleɪs.mənt ænd ˈɔːl.weɪz ˈɒp.ə.zɪt ɪn dəˈrek.ʃən/',
      unitsNoteVi: 'Dấu trừ đọc là "minus" /ˈmaɪ.nəs/ thể hiện chiều luôn hướng về vị trí cân bằng.',
    },
    {
      id: 'f11-4',
      titleVi: 'Hệ thức độc lập với thời gian',
      latex: 'A^2 = x^2 + \\frac{v^2}{\\omega^2}',
      mathReading: 'A squared equals x squared plus v squared over omega squared.',
      mathReadingIpa: '/eɪ skweəd ˈiː.kwəlz eks skweəd plʌs viː skweəd ˈəʊ.vər əʊˈmiː.ɡə skweəd/',
      physicsMeaning: 'At any instant, the amplitude relates displacement and velocity independently of time.',
      physicsMeaningIpa: '/æt ˈen.i ˈɪn.stənt | ði ˈæm.plɪ.tjuːd rɪˈleɪts dɪˈspleɪs.mənt ænd vəˈlɒs.ə.ti ˌɪn.dɪˈpen.dənt.li əv taɪm/',
      unitsNoteVi: 'Phân số đọc là "... over ..." cho gọn và tự nhiên khi đứng lớp.',
    },
  ],
  laws: [
    {
      id: 'l11-1',
      nameVi: 'Đặc trưng của dao động điều hòa',
      nameEn: 'Defining Law of Simple Harmonic Motion',
      statementVi: 'Trong dao động điều hòa, gia tốc luôn tỉ lệ thuận với li độ và luôn hướng về vị trí cân bằng.',
      formulaLatex: 'a = -\\omega^2 x',
      conditionsVi: 'Hệ dao động tự do, bỏ qua ma sát và lực cản.',
      exampleEn: 'When the mass moves to the right, the acceleration pulls it back to the left.',
      levelEasy: 'In simple harmonic motion, acceleration always pulls the object back to the center.',
      levelEasyIpa: '/ɪn ˈsɪm.pəl hɑːˈmɒn.ɪk ˈməʊ.ʃən | əkˌsel.əˈreɪ.ʃən ˈɔːl.weɪz pʊlz ði ˈɒb.dʒɪkt bæk tuː ðə ˈsen.tər/',
      levelClassroom: 'Acceleration is proportional to displacement and always points toward the equilibrium position.',
      levelClassroomIpa: '/əkˌsel.əˈreɪ.ʃən ɪz prəˈpɔː.ʃən.əl tuː dɪˈspleɪs.mənt ænd ˈɔːl.weɪz pɔɪnts təˈwɔːdz ði ˌiː.kwɪˈlɪb.ri.əm pəˈzɪʃ.ən/',
      levelAcademic: 'Simple harmonic motion occurs whenever the restoring acceleration is directly proportional to and oppositely directed from the displacement.',
      levelAcademicIpa: '/ˈsɪm.pəl hɑːˈmɒn.ɪk ˈməʊ.ʃən əˈkɜːz wenˈev.ər ðə rɪˈstɔː.rɪŋ əkˌsel.əˈreɪ.ʃən ɪz dəˈrekt.li prəˈpɔː.ʃən.əl tuː ænd ˈɒp.ə.zɪt.li dəˈrek.tɪd frɒm ðə dɪˈspleɪs.mənt/',
    },
  ],
  classroomPhrases: [
    {
      id: 'cp11-1',
      category: 'Đọc đồ thị sóng/dao động',
      english: 'Look at the highest peak on the graph. What is the amplitude?',
      ipa: '/lʊk æt ðə ˈhaɪ.ɪst piːk ɒn ðə ɡrɑːf | wɒt ɪz ði ˈæm.plɪ.tjuːd/',
      vietnamese: 'Các em nhìn đỉnh cao nhất trên đồ thị. Biên độ bằng bao nhiêu?',
    },
    {
      id: 'cp11-2',
      category: 'Kiểm tra đơn vị',
      english: 'Please check your units. Frequency is in hertz, and period is in seconds.',
      ipa: '/pliːz tʃek jɔː ˈjuː.nɪts | ˈfriː.kwən.si ɪz ɪn hɜːts | ænd ˈpɪə.ri.əd ɪz ɪn ˈsek.əndz/',
      vietnamese: 'Các em kiểm tra lại đơn vị nhé. Tần số tính bằng Hz, chu kì tính bằng giây.',
    },
    {
      id: 'cp11-3',
      category: 'Đặt câu hỏi suy luận',
      english: 'Where is the speed maximum — at the center or at the turning point?',
      ipa: '/weər ɪz ðə spiːd ˈmæk.sɪ.məm | æt ðə ˈsen.tər ɔːr æt ðə ˈtɜː.nɪŋ pɔɪnt/',
      vietnamese: 'Tốc độ lớn nhất ở đâu — ở vị trí cân bằng hay ở vị trí biên?',
    },
  ],
  studentQuestions: [
    {
      id: 'sq11-1',
      studentType: 'Học sinh chưa hiểu bài',
      questionEn: 'Teacher, why is there a minus sign in the acceleration formula a equals minus omega squared x?',
      questionIpa: '/ˈtiː.tʃər | waɪ ɪz ðeər ə ˈmaɪ.nəs saɪn ɪn ði əkˌsel.əˈreɪ.ʃən ˈfɔː.mjə.lə/',
      questionVi: 'Thưa cô/thầy, vì sao công thức gia tốc a = -ω²x lại có dấu trừ ạ?',
      sampleAnswerEn: 'The minus sign shows direction. When displacement is positive, acceleration points back in the negative direction toward equilibrium.',
      sampleAnswerIpa: '/ðə ˈmaɪ.nəs saɪn ʃəʊz dəˈrek.ʃən | wen dɪˈspleɪs.mənt ɪz ˈpɒz.ə.tɪv | əkˌsel.əˈreɪ.ʃən pɔɪnts bæk ɪn ðə ˈneɡ.ə.tɪv dəˈrek.ʃən təˈwɔːdz ˌiː.kwɪˈlɪb.ri.əm/',
      sampleAnswerVi: 'Dấu trừ thể hiện chiều. Khi li độ dương, gia tốc hướng ngược lại theo chiều âm để kéo vật về vị trí cân bằng.',
    },
    {
      id: 'sq11-2',
      studentType: 'Học sinh khá',
      questionEn: 'If we double the amplitude, does the period of the spring pendulum change?',
      questionIpa: '/ɪf wiː ˈdʌb.əl ði ˈæm.plɪ.tjuːd | dʌz ðə ˈpɪə.ri.əd əv ðə sprɪŋ ˈpen.djə.ləm tʃeɪndʒ/',
      questionVi: 'Nếu tăng gấp đôi biên độ thì chu kì con lắc lò xo có thay đổi không ạ?',
      sampleAnswerEn: 'No, the period stays the same. For an ideal spring, period depends only on mass and spring stiffness, not on amplitude.',
      sampleAnswerIpa: '/nəʊ | ðə ˈpɪə.ri.əd steɪz ðə seɪm | fɔːr æn aɪˈdɪəl sprɪŋ | ˈpɪə.ri.əd dɪˈpendz ˈəʊn.li ɒn mæs ænd sprɪŋ ˈstɪf.nəs | nɒt ɒn ˈæm.plɪ.tjuːd/',
      sampleAnswerVi: 'Không, chu kì giữ nguyên. Với con lắc lò xo lí tưởng, chu kì chỉ phụ thuộc khối lượng và độ cứng k, không phụ thuộc biên độ.',
    },
  ],
  practiceRoadmap: [
    { step: 1, titleVi: 'Luyện 8 thuật ngữ cốt lõi về dao động', durationMinutes: 5, focusVi: 'Phân biệt amplitude, period, frequency, displacement.' },
    { step: 2, titleVi: 'Đọc thành thạo 4 công thức dao động điều hòa', durationMinutes: 5, focusVi: 'Đọc chuẩn kí hiệu Hy Lạp omega (ω), phi (φ), pi (π).' },
    { step: 3, titleVi: 'Thuyết minh mô phỏng Sóng & Dao động ở Khu 5', durationMinutes: 5, focusVi: 'Kéo thanh trượt biên độ A, tần số f và giải thích bằng tiếng Anh.' },
  ],
};

export const DEMO_LESSON_PLAN_12: LessonPlan = {
  id: 'demo-lesson-12-induction',
  ownerId: 'demo',
  ownerName: 'Giáo án mẫu chuẩn hóa · PHY-ENGLISH',
  title: 'Bài 16: Từ thông. Hiện tượng cảm ứng điện từ (Định luật Faraday & Lenz)',
  grade: '12',
  textbook: 'Kết nối tri thức với cuộc sống',
  periods: 2,
  englishLevel: 'intermediate',
  englishRatio: 50,
  reviewStatus: 'mentor_reviewed',
  sharedForReview: true,
  reviewedBy:
    'Nhóm 05 HS đồng kiểm tra (Nam Khánh · Thái An · Minh Anh · Quang Minh · Huy Phong · Minh họa quy trình)',
  reviewNotes:
    'Cả 05 học sinh đã đồng kiểm tra 5 lớp đối chiếu CT GDPT 2018 Vật lí 12 (Chương Từ trường), chuẩn hóa cách đọc từ thông (Φ), suất điện động cảm ứng và định luật Lenz.',
  isDemo: true,
  verificationFlags: [],
  bilingualSections: [
    {
      id: 's12-1',
      headingVi: 'I. Mục tiêu bài học',
      headingEn: 'I. Learning Objectives',
      sectionType: 'Mục tiêu',
      contentVi:
        '• Định nghĩa được từ thông (Φ = B S cos α) và nêu đơn vị vêbe (Wb).\n• Mô tả được hiện tượng cảm ứng điện từ khi từ thông qua mạch kín biến thiên.\n• Phát biểu và vận dụng được định luật Faraday và định luật Lenz bằng tiếng Anh rõ ràng, tự tin.',
      contentEn:
        '• Define magnetic flux (Φ = B S cos α) and state its SI unit, the weber (Wb).\n• Describe electromagnetic induction when magnetic flux through a closed loop changes.\n• State and apply Faraday’s Law and Lenz’s Law clearly and confidently in English.',
    },
    {
      id: 's12-2',
      headingVi: 'II. Khái niệm Từ thông',
      headingEn: 'II. Concept of Magnetic Flux',
      sectionType: 'Hình thành kiến thức',
      contentVi:
        'GV vẽ hình khung dây diện tích S đặt trong từ trường đều B và hướng dẫn HS xác định góc α.\nLời giảng: Từ thông qua diện tích S là đại lượng vô hướng được tính bằng Φ = B S cos α, đơn vị SI là vêbe (Wb).\nCâu hỏi cho HS: Từ thông qua khung dây đạt giá trị lớn nhất khi góc α bằng bao nhiêu?',
      contentEn:
        'The teacher draws a wire loop of area S placed in a uniform magnetic field B and guides students to identify the angle α.\nLecture: The magnetic flux through an area S is the scalar quantity Φ = B S cos α, measured in webers (Wb).\nQuestion for students: At what angle α does the magnetic flux through the loop reach its maximum value?',
    },
    {
      id: 's12-3',
      headingVi: 'III. Định luật Faraday và Định luật Lenz',
      headingEn: 'III. Faraday’s Law & Lenz’s Law',
      sectionType: 'Hình thành kiến thức',
      contentVi:
        'GV làm thí nghiệm đưa nam châm lại gần và ra xa cuộn dây nối với điện kế; HS quan sát độ lệch kim và thảo luận nhóm.\nCâu hỏi cho HS: Khi nào thì trong cuộn dây xuất hiện dòng điện cảm ứng?\n• Định luật Faraday: Độ lớn suất điện động cảm ứng tỉ lệ thuận với tốc độ biến thiên từ thông qua mạch kín: |e_c| = N |ΔΦ/Δt|.\n• Định luật Lenz: Dòng điện cảm ứng có chiều sao cho từ trường do nó sinh ra chống lại sự biến thiên của từ thông ban đầu.',
      contentEn:
        'The teacher moves a bar magnet toward and away from a coil connected to a galvanometer; students observe the needle deflection and discuss in groups.\nQuestion for students: When does an induced current appear in the coil?\n• Faraday’s Law: The magnitude of the induced emf is directly proportional to the rate of change of magnetic flux: |e_c| = N |ΔΦ/Δt|.\n• Lenz’s Law: The induced current flows in a direction that opposes the change in magnetic flux that produced it.',
    },
  ],
  teachingScript: [
    {
      id: 'scr12-1',
      stage: 'Mở bài & Gợi mở thí nghiệm',
      vietnameseCue: 'Đưa nam châm lại gần cuộn dây để dẫn vào hiện tượng cảm ứng điện từ.',
      englishSpeech:
        'Good morning, everyone. Today we will learn about magnetic flux and electromagnetic induction. Watch the galvanometer needle when I move this magnet into the coil.',
      ipa: '/ɡʊd ˈmɔː.nɪŋ ˈev.ri.wʌn | təˈdeɪ wiː wɪl lɜːn əˈbaʊt mæɡˈnet.ɪk flʌks ænd ɪˌlek.trəʊ.mæɡˈnet.ɪk ɪnˈdʌk.ʃən | wɒtʃ ðə ˌɡæl.vəˈnɒm.ɪ.tər ˈniː.dəl wen aɪ muːv ðɪs ˈmæɡ.nət ˈɪn.tuː ðə kɔɪl/',
      deliveryTipVi: 'Tách câu ngắn; đọc chậm "electromagnetic induction".',
    },
    {
      id: 'scr12-2',
      stage: 'Giới thiệu từ thông',
      vietnameseCue: 'Giải thích công thức Φ = B S cos α.',
      englishSpeech:
        'Magnetic flux measures how many magnetic field lines pass through a surface. Its formula is phi equals B times S times cosine alpha.',
      ipa: '/mæɡˈnet.ɪk flʌks ˈmeʒ.əz haʊ ˈmen.i mæɡˈnet.ɪk fiːld laɪnz pɑːs θruː ə ˈsɜː.fɪs | ɪts ˈfɔː.mjə.lə ɪz faɪ ˈiː.kwəlz biː taɪmz es taɪmz ˈkəʊ.saɪn ˈæl.fə/',
      deliveryTipVi: 'Nhấn rõ "field lines" và "cosine alpha".',
    },
    {
      id: 'scr12-3',
      stage: 'Phát biểu Định luật Faraday',
      vietnameseCue: 'Nêu nguyên nhân sinh ra suất điện động cảm ứng.',
      englishSpeech:
        'When the magnetic flux through a closed loop changes, an induced emf appears. The faster the flux changes, the larger the induced voltage.',
      ipa: '/wen ðə mæɡˈnet.ɪk flʌks θruː ə kləʊzd luːp ˈtʃeɪn.dʒɪz | æn ɪnˈdjuːst ˌiː.emˈef əˈpɪəz | ðə ˈfɑː.stər ðə flʌks ˈtʃeɪn.dʒɪz | ðə ˈlɑː.dʒər ði ɪnˈdjuːst ˈvəʊl.tɪdʒ/',
      deliveryTipVi: 'Đọc "emf" thành từng chữ cái /iː-em-ef/.',
    },
    {
      id: 'scr12-4',
      stage: 'Giải thích Định luật Lenz',
      vietnameseCue: 'Nhấn mạnh ý nghĩa dấu trừ — chống lại nguyên nhân sinh ra nó.',
      englishSpeech:
        'Lenz’s law tells us the direction of the induced current. The induced current always creates a magnetic field that opposes the flux change.',
      ipa: '/ˈlen.tsɪz lɔː telz ʌs ðə dəˈrek.ʃən əv ði ɪnˈdjuːst ˈkʌr.ənt | ði ɪnˈdjuːst ˈkʌr.ənt ˈɔːl.weɪz kriˈeɪts ə mæɡˈnet.ɪk fiːld ðæt əˈpəʊ.zɪz ðə flʌks tʃeɪndʒ/',
      deliveryTipVi: 'Nhấn mạnh động từ "opposes" /əˈpəʊ.zɪz/.',
    },
  ],
  terms: [
    {
      id: 't12-1',
      termEn: 'magnetic flux',
      ipa: '/mæɡˈnet.ɪk flʌks/',
      meaningVi: 'từ thông (Φ)',
      definitionEn: 'A measure of the total magnetic field passing through a given surface area.',
      exampleEn: 'Magnetic flux is measured in webers.',
      pronunciationGuideVi: 'Đọc rõ âm cuối /ks/ của "flux".',
    },
    {
      id: 't12-2',
      termEn: 'electromagnetic induction',
      ipa: '/ɪˌlek.trəʊ.mæɡˈnet.ɪk ɪnˈdʌk.ʃən/',
      meaningVi: 'hiện tượng cảm ứng điện từ',
      definitionEn: 'The production of an electromotive force across a conductor in a changing magnetic field.',
      exampleEn: 'Generators work based on electromagnetic induction.',
      pronunciationGuideVi: 'Tách nhịp: i-lek-trôu-mag-NE-tik in-ĐẮK-shần.',
    },
    {
      id: 't12-3',
      termEn: 'induced current',
      ipa: '/ɪnˈdjuːst ˈkʌr.ənt/',
      meaningVi: 'dòng điện cảm ứng',
      definitionEn: 'An electric current generated in a closed circuit by a changing magnetic flux.',
      exampleEn: 'Moving the magnet faster creates a stronger induced current.',
      pronunciationGuideVi: 'Nhấn âm 2: in-ĐIU-st KƠ-rầnt.',
    },
    {
      id: 't12-4',
      termEn: 'electromotive force (emf)',
      ipa: '/ɪˌlek.trəʊˈməʊ.tɪv fɔːs/',
      meaningVi: 'suất điện động',
      definitionEn: 'The electrical energy supplied per unit charge, measured in volts.',
      exampleEn: 'Faraday’s law calculates the induced emf in a coil.',
      pronunciationGuideVi: 'Trên lớp có thể đọc gọn là "e-m-f".',
    },
    {
      id: 't12-5',
      termEn: 'closed loop',
      ipa: '/kləʊzd luːp/',
      meaningVi: 'mạch kín / vòng dây kín',
      definitionEn: 'A complete conducting path through which electric current can flow.',
      exampleEn: 'An induced current only flows inside a closed loop.',
      pronunciationGuideVi: 'Closed đọc âm cuối /zd/.',
    },
    {
      id: 't12-6',
      termEn: 'normal vector',
      ipa: '/ˈnɔː.məl ˈvek.tər/',
      meaningVi: 'vectơ pháp tuyến',
      definitionEn: 'A vector perpendicular to a given surface.',
      exampleEn: 'Alpha is the angle between the magnetic field and the normal vector.',
      pronunciationGuideVi: 'Nhấn âm 1 ở cả hai từ: NO-mồ VEK-tơ.',
    },
  ],
  formulas: [
    {
      id: 'f12-1',
      titleVi: 'Công thức tính từ thông',
      latex: '\\Phi = B S \\cos\\alpha',
      mathReading: 'Phi equals B times S times cosine alpha.',
      mathReadingIpa: '/faɪ ˈiː.kwəlz biː taɪmz es taɪmz ˈkəʊ.saɪn ˈæl.fə/',
      physicsMeaning: 'Magnetic flux equals magnetic field strength times area times cosine of angle alpha.',
      physicsMeaningIpa: '/mæɡˈnet.ɪk flʌks ˈiː.kwəlz mæɡˈnet.ɪk fiːld streŋθ taɪmz ˈeə.ri.ə taɪmz ˈkəʊ.saɪn əv ˈæŋ.ɡəl ˈæl.fə/',
      unitsNoteVi: 'B tính bằng tesla (T), S tính bằng m², Φ tính bằng weber (Wb).',
    },
    {
      id: 'f12-2',
      titleVi: 'Định luật Faraday (suất điện động cảm ứng)',
      latex: 'e_c = -\\frac{\\Delta \\Phi}{\\Delta t}',
      mathReading: 'e sub c equals minus delta phi over delta t.',
      mathReadingIpa: '/iː sʌb siː ˈiː.kwəlz ˈmaɪ.nəs ˈdel.tə faɪ ˈəʊ.vər ˈdel.tə tiː/',
      physicsMeaning: 'The induced emf equals the negative rate of change of magnetic flux with respect to time.',
      physicsMeaningIpa: '/ði ɪnˈdjuːst ˌiː.emˈef ˈiː.kwəlz ðə ˈneɡ.ə.tɪv reɪt əv tʃeɪndʒ əv mæɡˈnet.ɪk flʌks wɪð rɪˈspekt tuː taɪm/',
      unitsNoteVi: 'Δ đọc là "delta" /ˈdel.tə/ nghĩa là độ biến thiên.',
    },
    {
      id: 'f12-3',
      titleVi: 'Độ lớn suất điện động cảm ứng cho cuộn dây N vòng',
      latex: '|e_c| = N \\left|\\frac{\\Delta \\Phi}{\\Delta t}\\right|',
      mathReading: 'The magnitude of e sub c equals N times the absolute value of delta phi over delta t.',
      mathReadingIpa: '/ðə ˈmæɡ.nɪ.tjuːd əv iː sʌb siː ˈiː.kwəlz en taɪmz ði ˈæb.sə.luːt ˈvæl.juː əv ˈdel.tə faɪ ˈəʊ.vər ˈdel.tə tiː/',
      physicsMeaning: 'For a coil with N turns, the induced emf increases N times.',
      physicsMeaningIpa: '/fɔːr ə kɔɪl wɪð en tɜːnz | ði ɪnˈdjuːst ˌiː.emˈef ɪnˈkriː.sɪz en taɪmz/',
      unitsNoteVi: 'N là số vòng dây (number of turns).',
    },
  ],
  laws: [
    {
      id: 'l12-1',
      nameVi: 'Định luật Faraday về cảm ứng điện từ',
      nameEn: 'Faraday’s Law of Electromagnetic Induction',
      statementVi: 'Độ lớn của suất điện động cảm ứng xuất hiện trong mạch kín tỉ lệ thuận với tốc độ biến thiên từ thông qua mạch kín đó.',
      formulaLatex: '|e_c| = N \\left|\\frac{\\Delta \\Phi}{\\Delta t}\\right|',
      conditionsVi: 'Mạch kín đặt trong từ trường có từ thông biến thiên theo thời gian.',
      exampleEn: 'Pulling a magnet out of a coil quickly produces a higher voltage than pulling it slowly.',
      levelEasy: 'A changing magnetic flux creates voltage. Faster change gives larger voltage.',
      levelEasyIpa: '/ə ˈtʃeɪn.dʒɪŋ mæɡˈnet.ɪk flʌks kriˈeɪts ˈvəʊl.tɪdʒ | ˈfɑː.stər tʃeɪndʒ ɡɪvz ˈlɑː.dʒər ˈvəʊl.tɪdʒ/',
      levelClassroom: 'The magnitude of the induced emf is directly proportional to the rate of change of magnetic flux through the closed loop.',
      levelClassroomIpa: '/ðə ˈmæɡ.nɪ.tjuːd əv ði ɪnˈdjuːst ˌiː.emˈef ɪz dəˈrekt.li prəˈpɔː.ʃən.əl tuː ðə reɪt əv tʃeɪndʒ əv mæɡˈnet.ɪk flʌks θruː ðə kləʊzd luːp/',
      levelAcademic: 'According to Faraday’s law, the electromotive force induced in any closed circuit equals the negative time derivative of the magnetic flux enclosed by the circuit.',
      levelAcademicIpa: '/əˈkɔː.dɪŋ tuː ˈfær.ə.deɪz lɔː | ði ɪˌlek.trəʊˈməʊ.tɪv fɔːs ɪnˈdjuːst ɪn ˈen.i kləʊzd ˈsɜː.kɪt ˈiː.kwəlz ðə ˈneɡ.ə.tɪv taɪm dɪˈrɪv.ə.tɪv əv ðə mæɡˈnet.ɪk flʌks/',
    },
    {
      id: 'l12-2',
      nameVi: 'Định luật Lenz về chiều dòng điện cảm ứng',
      nameEn: 'Lenz’s Law',
      statementVi: 'Dòng điện cảm ứng xuất hiện trong mạch kín có chiều sao cho từ trường cảm ứng có tác dụng chống lại sự biến thiên của từ thông ban đầu qua mạch kín.',
      formulaLatex: 'e_c = -\\frac{\\Delta \\Phi}{\\Delta t}',
      conditionsVi: 'Là hệ quả của định luật bảo toàn năng lượng.',
      exampleEn: 'When the magnetic flux increases, the induced magnetic field points in the opposite direction.',
      levelEasy: 'The induced current always opposes the change in magnetic flux.',
      levelEasyIpa: '/ði ɪnˈdjuːst ˈkʌr.ənt ˈɔːl.weɪz əˈpəʊ.zɪz ðə tʃeɪndʒ ɪn mæɡˈnet.ɪk flʌks/',
      levelClassroom: 'An induced current flows in a direction such that its own magnetic field opposes the change in flux that produced it.',
      levelClassroomIpa: '/æn ɪnˈdjuːst ˈkʌr.ənt fləʊz ɪn ə dəˈrek.ʃən sʌtʃ ðæt ɪts əʊn mæɡˈnet.ɪk fiːld əˈpəʊ.zɪz ðə tʃeɪndʒ ɪn flʌks ðæt prəˈdjuːst ɪt/',
      levelAcademic: 'Lenz’s law expresses energy conservation by requiring the induced current to oppose the variation in magnetic flux generating it.',
      levelAcademicIpa: '/ˈlen.tsɪz lɔː ɪkˈspres.ɪz ˈen.ə.dʒi ˌkɒn.səˈveɪ.ʃən baɪ rɪˈkwaɪə.rɪŋ ði ɪnˈdjuːst ˈkʌr.ənt tuː əˈpəʊz ðə ˌveə.riˈeɪ.ʃən ɪn mæɡˈnet.ɪk flʌks/',
    },
  ],
  classroomPhrases: [
    {
      id: 'cp12-1',
      category: 'Dẫn dắt thí nghiệm',
      english: 'Observe the needle carefully. Does it deflect when the magnet stops moving?',
      ipa: '/əbˈzɜːv ðə ˈniː.dəl ˈkeə.fəl.i | dʌz ɪt dɪˈflekt wen ðə ˈmæɡ.nət stɒps ˈmuː.vɪŋ/',
      vietnamese: 'Các em quan sát kĩ kim điện kế. Kim có lệch khi nam châm dừng lại không?',
    },
    {
      id: 'cp12-2',
      category: 'Củng cố quy tắc bàn tay phải',
      english: 'Use the right-hand rule to find the direction of the induced current.',
      ipa: '/juːz ðə raɪt hænd ruːl tuː faɪnd ðə dəˈrek.ʃən əv ði ɪnˈdjuːst ˈkʌr.ənt/',
      vietnamese: 'Các em dùng quy tắc nắm bàn tay phải để xác định chiều dòng điện cảm ứng nhé.',
    },
  ],
  studentQuestions: [
    {
      id: 'sq12-1',
      studentType: 'Học sinh chưa hiểu bài',
      questionEn: 'Teacher, if I hold a very strong magnet completely still inside the coil, will there be an induced current?',
      questionIpa: '/ˈtiː.tʃər | ɪf aɪ həʊld ə ˈver.i strɒŋ ˈmæɡ.nət kəmˈpliːt.li stɪl ɪnˈsaɪd ðə kɔɪl | wɪl ðeə biː æn ɪnˈdjuːst ˈkʌr.ənt/',
      questionVi: 'Thưa cô/thầy, nếu em giữ yên một nam châm cực mạnh trong lòng cuộn dây thì có dòng điện cảm ứng không ạ?',
      sampleAnswerEn: 'No, there will be no induced current. Even a strong magnetic field produces zero induced emf if the magnetic flux does not change.',
      sampleAnswerIpa: '/nəʊ | ðeə wɪl biː nəʊ ɪnˈdjuːst ˈkʌr.ənt | ˈiː.vən ə strɒŋ mæɡˈnet.ɪk fiːld prəˈdjuː.sɪz ˈzɪə.rəʊ ɪnˈdjuːst ˌiː.emˈef ɪf ðə mæɡˈnet.ɪk flʌks dʌz nɒt tʃeɪndʒ/',
      sampleAnswerVi: 'Không có dòng điện cảm ứng. Dù từ trường rất mạnh nhưng nếu từ thông không biến thiên thì suất điện động cảm ứng bằng 0.',
    },
    {
      id: 'sq12-2',
      studentType: 'Học sinh giỏi',
      questionEn: 'How is Lenz’s law connected to the law of conservation of energy?',
      questionIpa: '/haʊ ɪz ˈlen.tsɪz lɔː kəˈnek.tɪd tuː ðə lɔː əv ˌkɒn.səˈveɪ.ʃən əv ˈen.ə.dʒi/',
      questionVi: 'Định luật Lenz liên hệ thế nào với định luật bảo toàn năng lượng ạ?',
      sampleAnswerEn: 'Because the induced current opposes the motion of the magnet, we must do mechanical work to push it, and that work turns into electrical energy.',
      sampleAnswerIpa: '/bɪˈkɒz ði ɪnˈdjuːst ˈkʌr.ənt əˈpəʊ.zɪz ðə ˈməʊ.ʃən əv ðə ˈmæɡ.nət | wiː mʌst duː məˈkæn.ɪ.kəl wɜːk tuː pʊʃ ɪt | ænd ðæt wɜːk tɜːnz ˈɪn.tuː ɪˈlek.trɪ.kəl ˈen.ə.dʒi/',
      sampleAnswerVi: 'Vì dòng điện cảm ứng chống lại chuyển động của nam châm, ta phải tốn công cơ học để đẩy nó, và công đó chuyển hóa thành điện năng.',
    },
  ],
  practiceRoadmap: [
    { step: 1, titleVi: 'Luyện 6 thuật ngữ từ thông & cảm ứng điện từ', durationMinutes: 5, focusVi: 'Trọng âm electromagnetic induction, induced current.' },
    { step: 2, titleVi: 'Đọc chuẩn 3 công thức Từ thông & Faraday', durationMinutes: 5, focusVi: 'Đọc đúng delta phi over delta t.' },
    { step: 3, titleVi: 'Phát biểu định luật Faraday & Lenz cấp độ Dễ nói', durationMinutes: 6, focusVi: 'Luyện câu ngắn, chắc ý, không cần học thuộc câu dài.' },
  ],
};

export const DEMO_LESSON_PLAN_FREE_FALL: LessonPlan = {
  id: 'demo-vat-li-10-su-roi-tu-do',
  ownerId: 'demo',
  ownerName: 'DỮ LIỆU TRẢI NGHIỆM – PHY-ENGLISH',
  title: 'Bài 10: Sự rơi tự do',
  grade: '10',
  textbook: 'Kết nối tri thức với cuộc sống',
  periods: 2,
  englishLevel: 'basic',
  englishRatio: 60,
  reviewStatus: 'mentor_reviewed',
  sharedForReview: true,
  reviewedBy:
    'Nhóm 05 HS đồng kiểm tra (Nam Khánh · Thái An · Minh Anh · Quang Minh · Huy Phong · Giáo án mẫu chuẩn)',
  reviewNotes:
    'Đã hoàn thiện đồng kiểm tra 5 lớp (kiến thức Vật lí 10 KNTT, bảng song ngữ 2 cột chuẩn Công văn 5512, IPA thuật ngữ rơi tự do, 6 câu hỏi phản xạ HS và cách đọc 5 công thức rơi tự do).',
  isDemo: true,
  sourceText: `BÀI 10: SỰ RƠI TỰ DO (Vật lí 10 – Kết nối tri thức với cuộc sống)
I. MỤC TIÊU BÀI HỌC
1. Kiến thức:
- Nêu được khái niệm sự rơi tự do là sự rơi chỉ dưới tác dụng của trọng lực.
- Phân tích được ảnh hưởng của lực cản không khí qua thí nghiệm tờ giấy – viên bi và thí nghiệm ống Newton.
- Nêu được đặc điểm của chuyển động rơi tự do: phương thẳng đứng, chiều từ trên xuống dưới, là chuyển động thẳng nhanh dần đều với gia tốc rơi tự do g (g ≈ 9,8 m/s²).
- Viết và vận dụng được các công thức: v = g.t, h = 1/2.g.t², v² = 2.g.h.
II. TIẾN TRÌNH DẠY HỌC
Hoạt động 1: Khởi động (5 phút) – Thả đồng thời một viên phấn và một tờ giấy phẳng từ cùng độ cao, sau đó vo tròn tờ giấy rồi thả lại. Học sinh dự đoán và giải thích vì sao kết quả thay đổi.
Hoạt động 2: Sự rơi trong không khí và thí nghiệm ống Newton (15 phút)
- Thí nghiệm với ống Newton có không khí và ống Newton đã hút chân không chứa viên bi chì và chiếc lông chim.
- Rút ra định nghĩa sự rơi tự do.
Hoạt động 3: Đặc điểm và công thức chuyển động rơi tự do (15 phút)
- Phương thẳng đứng, chiều từ trên xuống dưới, chuyển động thẳng nhanh dần đều không vận tốc đầu (v0 = 0).
- Gia tốc rơi tự do g phụ thuộc vĩ độ địa lí và độ cao; thường lấy g ≈ 9,8 m/s² hoặc 10 m/s².
- Các công thức: v = gt, h = 1/2 gt², v² = 2gh và đồ thị v–t, s–t.
Hoạt động 4: Luyện tập và vận dụng (10 phút) – Tính thời gian rơi và vận tốc chạm đất khi thả vật từ độ cao h = 20 m.`,
  verificationFlags: [
    {
      originalExcerpt: 'Trong thực tế, vật nặng hơn luôn rơi nhanh hơn vật nhẹ hơn.',
      concernVi:
        'Lưu ý đối chiếu chuyên môn: Đây là quan niệm sai phổ biến của học sinh khi bỏ qua lực cản không khí. Trong chân không (rơi tự do), mọi vật dù nặng hay nhẹ đều rơi nhanh như nhau với cùng gia tốc g.',
      suggestionVi:
        'Giáo viên nên nhấn mạnh bằng thí nghiệm vo tròn tờ giấy và ống Newton để học sinh tự bác bỏ quan niệm sai này.',
    },
  ],
  bilingualSections: [
    {
      id: 'ff-sec-1',
      headingVi: 'I. Mục tiêu bài học (Chuẩn Công văn 5512)',
      headingEn: 'I. Learning Objectives (Official Dispatch 5512 Standard)',
      sectionType: 'Mục tiêu',
      contentVi:
        '1. Kiến thức: Hiểu định nghĩa sự rơi tự do, vai trò của lực cản không khí và đặc điểm chuyển động rơi tự do.\n2. Kĩ năng: Vận dụng các công thức v = gt, h = ½gt², v² = 2gh và đọc được đồ thị v–t, s–t của chuyển động rơi tự do.',
      contentEn:
        '1. Knowledge: Understand the definition of free fall, the role of air resistance, and the characteristics of free-fall motion.\n2. Skills: Apply the equations v = gt, h = ½gt², and v² = 2gh, and interpret the v–t and s–t graphs of free fall.',
    },
    {
      id: 'ff-sec-2',
      headingVi: 'Hoạt động 1: Khởi động – Tờ giấy và viên bi (5 phút)',
      headingEn: 'Activity 1: Warm-up – A Sheet of Paper and a Marble (5 minutes)',
      sectionType: 'Hoạt động dạy học',
      contentVi:
        'GV thả đồng thời một viên bi và một tờ giấy phẳng từ cùng độ cao, sau đó vo tròn tờ giấy rồi thả lại; HS quan sát và thảo luận cặp đôi trong 2 phút.\nCâu hỏi 1 cho HS: Nếu thầy/cô thả cùng lúc viên bi và tờ giấy phẳng, vật nào chạm đất trước?\nCâu hỏi 2 cho HS: Vì sao khi vo tròn tờ giấy thì hai lần thả lại cho kết quả khác nhau?',
      contentEn:
        'The teacher drops a marble and a flat sheet of paper from the same height simultaneously, then crumples the paper and drops them again; students observe and discuss in pairs for 2 minutes.\nQuestion 1 for students: If I drop this marble and this flat sheet of paper at the same time, which one hits the floor first?\nQuestion 2 for students: Why did crumpling the paper produce a different result in the second drop?',
    },
    {
      id: 'ff-sec-3',
      headingVi: 'Hoạt động 2: Thí nghiệm ống Newton & Khái niệm sự rơi tự do (15 phút)',
      headingEn: 'Activity 2: Newton’s Tube Experiment & Concept of Free Fall (15 minutes)',
      sectionType: 'Hình thành kiến thức',
      contentVi:
        'GV cho HS quan sát video/thí nghiệm viên bi chì và lông chim rơi trong ống Newton khi còn không khí và khi đã hút chân không; HS ghi nhận xét vào phiếu học tập.\nCâu hỏi cho HS: Khi hút hết không khí trong ống Newton, viên bi chì và lông chim rơi như thế nào?\nLời giảng chốt kiến thức: Khi loại bỏ lực cản không khí, mọi vật rơi nhanh như nhau. Sự rơi tự do là sự rơi chỉ dưới tác dụng của trọng lực.',
      contentEn:
        'The teacher shows students a video/experiment of a lead ball and a feather falling in Newton’s tube with air and in a vacuum; students write their observations on their worksheets.\nQuestion for students: When all the air is pumped out of Newton’s tube, how do the lead ball and the feather fall?\nKey lecture takeaway: Without air resistance, all objects fall at the same rate. Free fall is the motion of an object falling solely under the influence of gravity.',
    },
    {
      id: 'ff-sec-4',
      headingVi: 'Hoạt động 3: Đặc điểm chuyển động & Công thức rơi tự do (15 phút)',
      headingEn: 'Activity 3: Motion Characteristics & Free-Fall Equations (15 minutes)',
      sectionType: 'Hình thành kiến thức',
      contentVi:
        'GV hướng dẫn HS sử dụng bảng số liệu thí nghiệm để rút ra tính chất và công thức chuyển động rơi tự do.\nLời giảng: Sự rơi tự do là chuyển động thẳng nhanh dần đều theo phương thẳng đứng, chiều từ trên xuống dưới, vận tốc đầu v₀ = 0 và gia tốc g ≈ 9,8 m/s².\nLời giảng công thức: Ta có ba công thức cơ bản: v = gt, h = ½gt² và v² = 2gh.\nCâu hỏi cho HS: Đồ thị vận tốc theo thời gian (v–t) và quãng đường theo thời gian (s–t) của vật rơi tự do có dạng gì?',
      contentEn:
        'The teacher guides students to use the experimental data table to deduce the properties and equations of free-fall motion.\nLecture: Free fall is uniformly accelerated motion vertically downwards with zero initial velocity (v₀ = 0) and constant acceleration g ≈ 9.8 m/s².\nEquations: We have three basic equations: v = gt, h = ½gt², and v² = 2gh.\nQuestion for students: What are the shapes of the velocity–time (v–t) graph and the distance–time (s–t) graph in free fall?',
    },
    {
      id: 'ff-sec-5',
      headingVi: 'Hoạt động 4: Luyện tập nhanh & Vận dụng thực tế (10 phút)',
      headingEn: 'Activity 4: Quick Practice & Real-world Application (10 minutes)',
      sectionType: 'Luyện tập',
      contentVi:
        'GV chia nhóm đôi giải nhanh bài tập và mời đại diện 1 nhóm lên bảng trình bày.\nĐề bài cho HS: Một vật được thả rơi tự do từ độ cao h = 20 m (lấy g = 10 m/s²). Hãy tính thời gian rơi và vận tốc khi chạm đất.\nLời giảng chốt đáp án: Thời gian rơi là t = √(2h/g) = 2 giây và vận tốc chạm đất là v = gt = 20 m/s.',
      contentEn:
        'The teacher pairs students to solve a quick problem and invites one group representative to present on the board.\nPractice problem: An object is dropped from rest from a height of h = 20 m (take g = 10 m/s²). Calculate the fall time and the impact velocity.\nSolution summary: The fall time is t = √(2h/g) = 2 seconds, and the impact velocity is v = gt = 20 m/s.',
    },
  ],
  teachingScript: [
    {
      id: 'ff-scr-1',
      stage: 'Khởi động',
      vietnameseCue: 'Chào lớp và thả thử viên bi cùng tờ giấy phẳng trước lớp.',
      englishSpeech:
        'Good morning, class. Look at this marble and this flat sheet of paper. If I drop them from the same height, which one will hit the floor first?',
      ipa: '/ɡʊd ˈmɔː.nɪŋ klɑːs | lʊk ət ðɪs ˈmɑː.bəl ænd ðɪs flæt ʃiːt əv ˈpeɪ.pər | ɪf aɪ drɒp ðem frɒm ðə seɪm haɪt | wɪtʃ wʌn wɪl hɪt ðə flɔː fɜːst/',
      deliveryTipVi: 'Giơ cao hai vật trước khi nói "which one will hit the floor first?" để tạo tương tác.',
    },
    {
      id: 'ff-scr-2',
      stage: 'Thí nghiệm ống Newton',
      vietnameseCue: 'Chỉ vào thí nghiệm ống Newton khi đã hút hết không khí bên trong.',
      englishSpeech:
        'Now look at Newton’s tube. When we remove all the air inside to create a vacuum, the feather and the lead ball hit the bottom at the exact same time.',
      ipa: '/naʊ lʊk ət ˈnjuː.tənz tjuːb | wen wiː rɪˈmuːv ɔːl ði eər ɪnˈsaɪd tuː kriˈeɪt ə ˈvæk.juːm | ðə ˈfeð.ər ænd ðə led bɔːl hɪt ðə ˈbɒt.əm ət ði ɪɡˈzækt seɪm taɪm/',
      deliveryTipVi: 'Chú ý: "lead" (chì) đọc là /led/ (giống "red"), không đọc là /liːd/.',
    },
    {
      id: 'ff-scr-3',
      stage: 'Định nghĩa sự rơi tự do',
      vietnameseCue: 'Chốt định nghĩa ngắn gọn, dễ nhớ cho cả lớp ghi bài.',
      englishSpeech:
        'Free fall is the motion of an object falling only under the force of gravity, with zero air resistance.',
      ipa: '/friː fɔːl ɪz ðə ˈməʊ.ʃən əv æn ˈɒb.dʒɪkt ˈfɔː.lɪŋ ˈəʊn.li ˈʌn.dər ðə fɔːs əv ˈɡræv.ə.ti | wɪð ˈzɪə.rəʊ eə rɪˈzɪs.təns/',
      deliveryTipVi: 'Kéo dài âm /iː/ ở "free", tròn môi /ɔː/ ở "fall", nhấn mạnh "only under the force of gravity".',
    },
    {
      id: 'ff-scr-4',
      stage: 'Đặc điểm & Gia tốc g',
      vietnameseCue: 'Nêu 3 đặc điểm của chuyển động rơi tự do và giá trị gia tốc g.',
      englishSpeech:
        'Free fall is a uniformly accelerated motion vertically downwards. Near the Earth’s surface, gravitational acceleration g is about nine point eight meters per second squared.',
      ipa: '/friː fɔːl ɪz ə ˈjuː.nɪ.fɔːm.li əkˈsel.ə.reɪ.tɪd ˈməʊ.ʃən ˈvɜː.tɪ.kəl.i ˈdaʊn.wədz | nɪə ði ɜːθs ˈsɜː.fɪs | ˌɡræv.ɪˈteɪ.ʃən.əl əkˌsel.əˈreɪ.ʃən dʒiː ɪz əˈbaʊt naɪn pɔɪnt eɪt ˈmiː.təz pɜː ˈsek.ənd skweəd/',
      deliveryTipVi: 'Đọc số thập phân 9,8 là "nine point eight" và đơn vị là "meters per second squared".',
    },
    {
      id: 'ff-scr-5',
      stage: 'Hướng dẫn đọc công thức',
      vietnameseCue: 'Viết 3 công thức lên bảng và mời học sinh đọc theo.',
      englishSpeech:
        'Let us write down the three main equations: v equals g times t, h equals one half g t squared, and v squared equals two g h.',
      ipa: '/let ʌs raɪt daʊn ðə θriː meɪn ɪˈkweɪ.ʒənz | viː ˈiː.kwəlz dʒiː taɪmz tiː | eɪtʃ ˈiː.kwəlz wʌn hɑːf dʒiː tiː skweəd | ænd viː skweəd ˈiː.kwəlz tuː dʒiː eɪtʃ/',
      deliveryTipVi: 'Ngắt nghỉ rõ giữa 3 công thức, chú ý âm cuối /d/ ở "squared".',
    },
    {
      id: 'ff-scr-6',
      stage: 'Chốt bài & Củng cố',
      vietnameseCue: 'Tổng kết 3 ý trọng tâm của tiết học trước khi giao bài tập.',
      englishSpeech:
        'To summarize, in free fall, all objects fall with the same acceleration g, regardless of their mass, as long as air resistance is negligible.',
      ipa: '/tuː ˈsʌm.ə.raɪz | ɪn friː fɔːl | ɔːl ˈɒb.dʒɪkts fɔːl wɪð ðə seɪm əkˌsel.əˈreɪ.ʃən dʒiː | rɪˈɡɑːd.ləs əv ðeə mæs | æz lɒŋ æz eə rɪˈzɪs.təns ɪz ˈneɡ.lɪ.dʒə.bəl/',
      deliveryTipVi: 'Nhấn rõ cụm "regardless of their mass" (không phụ thuộc vào khối lượng).',
    },
  ],
  terms: [
    {
      id: 'ff-t-1',
      termEn: 'free fall',
      ipa: '/friː fɔːl/',
      meaningVi: 'sự rơi tự do',
      definitionEn: 'The motion of a body falling solely under the influence of gravity.',
      exampleEn: 'In free fall, the only force acting on the object is gravity.',
      pronunciationGuideVi: 'Kéo dài /iː/ ở "free" và tròn môi /ɔː/ ở "fall" (tránh đọc thành "phô").',
    },
    {
      id: 'ff-t-2',
      termEn: 'air resistance',
      ipa: '/eə rɪˈzɪs.təns/',
      meaningVi: 'lực cản không khí',
      definitionEn: 'The frictional force exerted by air against a moving object.',
      exampleEn: 'Air resistance slows down the flat sheet of paper.',
      pronunciationGuideVi: 'Nhấn âm 2 ở "re-SIS-tance", đọc rõ âm cuối /s/.',
    },
    {
      id: 'ff-t-3',
      termEn: 'vacuum',
      ipa: '/ˈvæk.juːm/',
      meaningVi: 'chân không',
      definitionEn: 'A space completely empty of air and other matter.',
      exampleEn: 'Inside a vacuum, a feather and a stone fall at the exact same rate.',
      pronunciationGuideVi: 'Nhấn âm 1: VAK-iu-ầm (2 âm tiết gọn).',
    },
    {
      id: 'ff-t-4',
      termEn: 'Newton’s tube',
      ipa: '/ˈnjuː.tənz tjuːb/',
      meaningVi: 'ống Newton',
      definitionEn: 'A glass tube used to demonstrate free fall after pumping out the air.',
      exampleEn: 'We pump the air out of Newton’s tube to remove air resistance.',
      pronunciationGuideVi: 'Đọc rõ âm /z/ sở hữu cách ở "Newton’s".',
    },
    {
      id: 'ff-t-5',
      termEn: 'gravitational acceleration',
      ipa: '/ˌɡræv.ɪˈteɪ.ʃən.əl əkˌsel.əˈreɪ.ʃən/',
      meaningVi: 'gia tốc rơi tự do (gia tốc trọng trường)',
      definitionEn: 'The constant acceleration of an object in free fall near the Earth’s surface (g ≈ 9.8 m/s²).',
      exampleEn: 'Gravitational acceleration near Earth is approximately 9.8 meters per second squared.',
      pronunciationGuideVi: 'Chia nhịp khi nói: gra-vi-TAY-shần-ồl / ậc-se-lơ-RAY-shần.',
    },
    {
      id: 'ff-t-6',
      termEn: 'gravity',
      ipa: '/ˈɡræv.ə.ti/',
      meaningVi: 'trọng lực / lực hấp dẫn',
      definitionEn: 'The attractive force exerted by the Earth on all objects with mass.',
      exampleEn: 'Gravity pulls every object vertically downwards toward the Earth.',
      pronunciationGuideVi: 'Nhấn âm 1: GRA-vơ-ti.',
    },
    {
      id: 'ff-t-7',
      termEn: 'vertically downwards',
      ipa: '/ˈvɜː.tɪ.kəl.i ˈdaʊn.wədz/',
      meaningVi: 'theo phương thẳng đứng, chiều từ trên xuống dưới',
      definitionEn: 'Straight down along the vertical line toward the center of the Earth.',
      exampleEn: 'The acceleration vector g always points vertically downwards.',
      pronunciationGuideVi: 'Nhấn âm 1 ở cả hai từ: VƠ-ti-cờ-li ĐAO-uơđz.',
    },
    {
      id: 'ff-t-8',
      termEn: 'uniformly accelerated motion',
      ipa: '/ˈjuː.nɪ.fɔːm.li əkˈsel.ə.reɪ.tɪd ˈməʊ.ʃən/',
      meaningVi: 'chuyển động nhanh dần đều',
      definitionEn: 'Motion in which the velocity increases by equal amounts in equal intervals of time.',
      exampleEn: 'Free fall is a classic example of uniformly accelerated motion.',
      pronunciationGuideVi: 'Đọc rõ đuôi /ɪd/ ở "accelerated".',
    },
    {
      id: 'ff-t-9',
      termEn: 'initial velocity',
      ipa: '/ɪˈnɪʃ.əl vəˈlɒs.ə.ti/',
      meaningVi: 'vận tốc ban đầu (v₀)',
      definitionEn: 'The velocity of an object at the starting moment t = 0.',
      exampleEn: 'When an object is dropped from rest, its initial velocity is zero.',
      pronunciationGuideVi: 'Nhấn âm 2: i-NI-shồl vơ-LO-sơ-ti.',
    },
    {
      id: 'ff-t-10',
      termEn: 'height / altitude',
      ipa: '/haɪt/ — /ˈæl.tɪ.tjuːd/',
      meaningVi: 'độ cao (h)',
      definitionEn: 'The vertical distance of an object above the ground or reference level.',
      exampleEn: 'The ball is released from a height of 20 meters.',
      pronunciationGuideVi: '"height" đọc là /haɪt/ (như "high" thêm âm /t/, không đọc là "hây").',
      confusableNoteVi: 'Phân biệt "height" /haɪt/ (độ cao) với "weight" /weɪt/ (trọng lượng).',
    },
    {
      id: 'ff-t-11',
      termEn: 'negligible',
      ipa: '/ˈneɡ.lɪ.dʒə.bəl/',
      meaningVi: 'không đáng kể (có thể bỏ qua)',
      definitionEn: 'So small or unimportant as to be safely ignored in calculations.',
      exampleEn: 'Air resistance is negligible for a small heavy steel ball.',
      pronunciationGuideVi: 'Nhấn âm 1: NEG-li-giơ-bồl.',
    },
    {
      id: 'ff-t-12',
      termEn: 'free-fall time',
      ipa: '/friː fɔːl taɪm/',
      meaningVi: 'thời gian rơi tự do',
      definitionEn: 'The total time taken by a freely falling object to reach the ground.',
      exampleEn: 'Free-fall time depends on the height h and gravitational acceleration g.',
      pronunciationGuideVi: 'Đọc rõ âm cuối /m/ của "time".',
    },
  ],
  formulas: [
    {
      id: 'ff-f-1',
      titleVi: 'Giá trị gia tốc rơi tự do gần mặt đất',
      latex: 'g \\approx 9.8\\text{ m/s}^2',
      mathReading: 'g is approximately equal to nine point eight meters per second squared.',
      mathReadingIpa: '/dʒiː ɪz əˈprɒk.sɪ.mət.li ˈiː.kwəl tuː naɪn pɔɪnt eɪt ˈmiː.təz pɜː ˈsek.ənd skweəd/',
      physicsMeaning:
        'Each second during free fall, the downward velocity of the object increases by about nine point eight meters per second.',
      physicsMeaningIpa: '/iːtʃ ˈsek.ənd ˈdjʊə.rɪŋ friː fɔːl | ðə ˈdaʊn.wəd vəˈlɒs.ə.ti əv ði ˈɒb.dʒɪkt ɪnˈkriː.sɪz baɪ əˈbaʊt naɪn pɔɪnt eɪt ˈmiː.təz pɜː ˈsek.ənd/',
      unitsNoteVi: 'Đọc dấu phẩy thập phân tiếng Anh là "point" (9.8 -> nine point eight).',
    },
    {
      id: 'ff-f-2',
      titleVi: 'Công thức vận tốc tức thời khi rơi tự do',
      latex: 'v = g t',
      mathReading: 'v equals g times t.',
      mathReadingIpa: '/viː ˈiː.kwəlz dʒiː taɪmz tiː/',
      physicsMeaning:
        'The instantaneous velocity of a freely falling object is directly proportional to the elapsed time t.',
      physicsMeaningIpa: '/ði ˌɪn.stənˈteɪ.ni.əs vəˈlɒs.ə.ti əv ə ˈfriː.li ˈfɔː.lɪŋ ˈɒb.dʒɪkt ɪz daɪˈrekt.li prəˈpɔː.ʃən.əl tuː ði ɪˈlæpst taɪm tiː/',
      unitsNoteVi: 'v đo bằng m/s (meters per second), t đo bằng s (seconds).',
    },
    {
      id: 'ff-f-3',
      titleVi: 'Công thức quãng đường (độ cao) rơi tự do',
      latex: 'h = \\frac{1}{2} g t^2',
      mathReading: 'h equals one half g t squared.',
      mathReadingIpa: '/eɪtʃ ˈiː.kwəlz wʌn hɑːf dʒiː tiː skweəd/',
      physicsMeaning:
        'The distance fallen is proportional to the square of the fall time, giving a parabolic s–t graph.',
      physicsMeaningIpa: '/ðə ˈdɪs.təns ˈfɔː.lən ɪz prəˈpɔː.ʃən.əl tuː ðə skweər əv ðə fɔːl taɪm | ˈɡɪv.ɪŋ ə ˌpær.əˈbɒl.ɪk es tiː ɡrɑːf/',
      unitsNoteVi: 'Phân số ½ đọc là "one half" hoặc "a half"; t² đọc là "t squared".',
    },
    {
      id: 'ff-f-4',
      titleVi: 'Hệ thức độc lập thời gian của sự rơi tự do',
      latex: 'v^2 = 2 g h',
      mathReading: 'v squared equals two g h.',
      mathReadingIpa: '/viː skweəd ˈiː.kwəlz tuː dʒiː eɪtʃ/',
      physicsMeaning:
        'The square of the impact velocity equals twice the product of gravitational acceleration and height.',
      physicsMeaningIpa: '/ðə skweər əv ði ˈɪm.pækt vəˈlɒs.ə.ti ˈiː.kwəlz twaɪs ðə ˈprɒd.ʌkt əv ˌɡræv.ɪˈteɪ.ʃən.əl əkˌsel.əˈreɪ.ʃən ænd haɪt/',
      unitsNoteVi: 'Giúp tính nhanh vận tốc chạm đất v = √(2gh) mà không cần biết thời gian t.',
    },
    {
      id: 'ff-f-5',
      titleVi: 'Công thức thời gian rơi từ độ cao h',
      latex: 't = \\sqrt{\\frac{2h}{g}}',
      mathReading: 't equals the square root of two h over g.',
      mathReadingIpa: '/tiː ˈiː.kwəlz ðə skweə ruːt əv tuː eɪtʃ ˈəʊ.vər dʒiː/',
      physicsMeaning:
        'The time taken to reach the ground depends only on the drop height and gravitational acceleration, not on mass.',
      physicsMeaningIpa: '/ðə taɪm ˈteɪ.kən tuː riːtʃ ðə ɡraʊnd dɪˈpendz ˈəʊn.li ɒn ðə drɒp haɪt ænd ˌɡræv.ɪˈteɪ.ʃən.əl əkˌsel.əˈreɪ.ʃən | nɒt ɒn mæs/',
      unitsNoteVi: 'Dấu căn bậc hai đọc là "the square root of ..."; phân số đọc là "... over ...".',
    },
  ],
  laws: [
    {
      id: 'ff-l-1',
      nameVi: 'Khái niệm & Đặc điểm của sự rơi tự do',
      nameEn: 'Definition and Characteristics of Free Fall',
      statementVi:
        'Sự rơi tự do là sự rơi chỉ dưới tác dụng của trọng lực. Chuyển động rơi tự do là chuyển động thẳng nhanh dần đều theo phương thẳng đứng, chiều từ trên xuống dưới với gia tốc không đổi g.',
      formulaLatex: 'v = gt, \\quad h = \\frac{1}{2}gt^2',
      conditionsVi: 'Vật được thả không vận tốc đầu (v₀ = 0) và bỏ qua lực cản không khí (hoặc trong chân không).',
      exampleEn: 'A steel ball dropped from 20 m takes 2 seconds to hit the ground and reaches 20 m/s (with g = 10 m/s²).',
      levelEasy: 'Free fall is falling only because of gravity. The object speeds up downwards at a constant acceleration g.',
      levelEasyIpa: '/friː fɔːl ɪz ˈfɔː.lɪŋ ˈəʊn.li bɪˈkɒz əv ˈɡræv.ə.ti | ði ˈɒb.dʒɪkt spiːdz ʌp ˈdaʊn.wədz ət ə ˈkɒn.stənt əkˌsel.əˈreɪ.ʃən dʒiː/',
      levelClassroom:
        'Free fall is uniformly accelerated straight-line motion vertically downwards under gravity alone, with zero initial velocity and constant acceleration g.',
      levelClassroomIpa: '/friː fɔːl ɪz ˈjuː.nɪ.fɔːm.li əkˈsel.ə.reɪ.tɪd streɪt laɪn ˈməʊ.ʃən ˈvɜː.tɪ.kəl.i ˈdaʊn.wədz ˈʌn.dər ˈɡræv.ə.ti əˈləʊn | wɪð ˈzɪə.rəʊ ɪˈnɪʃ.əl vəˈlɒs.ə.ti ænd ˈkɒn.stənt əkˌsel.əˈreɪ.ʃən dʒiː/',
      levelAcademic:
        'In the absence of aerodynamic drag, a body released from rest near the Earth’s surface undergoes one-dimensional uniformly accelerated motion directed vertically downwards with gravitational acceleration g.',
      levelAcademicIpa: '/ɪn ði ˈæb.səns əv ˌeə.rəʊ.daɪˈnæm.ɪk dræɡ | ə ˈbɒd.i rɪˈliːst frɒm rest nɪə ði ɜːθs ˈsɜː.fɪs ˌʌn.dəˈɡəʊz wʌn dɪˈmen.ʃən.əl ˈjuː.nɪ.fɔːm.li əkˈsel.ə.reɪ.tɪd ˈməʊ.ʃən daɪˈrek.tɪd ˈvɜː.tɪ.kəl.i ˈdaʊn.wədz wɪð ˌɡræv.ɪˈteɪ.ʃən.əl əkˌsel.əˈreɪ.ʃən dʒiː/',
    },
    {
      id: 'ff-l-2',
      nameVi: 'Tính độc lập với khối lượng trong chân không (Galileo)',
      nameEn: 'Galileo’s Principle of Free Fall',
      statementVi:
        'Tại cùng một nơi trên Trái Đất và gần mặt đất, mọi vật rơi tự do với cùng một gia tốc g, không phụ thuộc vào khối lượng hay kích thước của vật.',
      formulaLatex: 'a = g \\approx 9.8\\text{ m/s}^2 \\; (\\text{independent of } m)',
      conditionsVi: 'Tại cùng một vị trí địa lí, ở gần mặt đất và bỏ qua lực cản không khí.',
      exampleEn: 'In Newton’s evacuated tube, a feather and a lead ball reach the bottom simultaneously.',
      levelEasy: 'Without air, heavy and light objects fall together at the exact same speed.',
      levelEasyIpa: '/wɪˈðaʊt eə | ˈhev.i ænd laɪt ˈɒb.dʒɪkts fɔːl təˈɡeð.ər ət ði ɪɡˈzækt seɪm spiːd/',
      levelClassroom:
        'At the same location near the Earth’s surface, all freely falling objects have the same acceleration g, regardless of their mass.',
      levelClassroomIpa: '/æt ðə seɪm ləʊˈkeɪ.ʃən nɪə ði ɜːθs ˈsɜː.fɪs | ɔːl ˈfriː.li ˈfɔː.lɪŋ ˈɒb.dʒɪkts hæv ðə seɪm əkˌsel.əˈreɪ.ʃən dʒiː | rɪˈɡɑːd.ləs əv ðeə mæs/',
      levelAcademic:
        'At a given geographic location near the Earth’s surface, the free-fall acceleration g is identical for all bodies regardless of their mass or composition when air resistance is eliminated.',
      levelAcademicIpa: '/æt ə ˈɡɪv.ən ˌdʒi.əˈɡræf.ɪk ləʊˈkeɪ.ʃən nɪə ði ɜːθs ˈsɜː.fɪs | ðə friː fɔːl əkˌsel.əˈreɪ.ʃən dʒiː ɪz aɪˈden.tɪ.kəl fɔːr ɔːl ˈbɒd.iz rɪˈɡɑːd.ləs əv ðeə mæs ɔː ˌkɒm.pəˈzɪʃ.ən wen eə rɪˈzɪs.təns ɪz ɪˈlɪm.ɪ.neɪ.tɪd/',
    },
  ],
  classroomPhrases: [
    {
      id: 'ff-cp-1',
      category: 'Chào hỏi & Mở bài',
      english: 'Good morning, everyone. Today we are going to explore Free Fall.',
      ipa: '/ɡʊd ˈmɔː.nɪŋ ˈev.ri.wʌn | təˈdeɪ wiː ɑː ˈɡəʊ.ɪŋ tuː ɪkˈsplɔː friː fɔːl/',
      vietnamese: 'Chào cả lớp. Hôm nay chúng ta sẽ cùng khám phá bài Sự rơi tự do.',
    },
    {
      id: 'ff-cp-2',
      category: 'Đặt câu hỏi dự đoán',
      english: 'If I drop a stone and a flat sheet of paper at the same time, which one lands first?',
      ipa: '/ɪf aɪ drɒp ə stəʊn ænd ə flæt ʃiːt əv ˈpeɪ.pər ət ðə seɪm taɪm | wɪtʃ wʌn lændz fɜːst/',
      vietnamese: 'Nếu cô/thầy thả một viên đá và một tờ giấy phẳng cùng lúc, vật nào chạm đất trước?',
    },
    {
      id: 'ff-cp-3',
      category: 'Dẫn thí nghiệm ống Newton',
      english: 'Watch closely as I flip Newton’s tube upside down. Notice both objects reach the bottom together!',
      ipa: '/wɒtʃ ˈkləʊs.li æz aɪ flɪp ˈnjuː.tənz tjuːb ˌʌp.saɪd daʊn | ˈnəʊ.tɪs bəʊθ ˈɒb.dʒɪkts riːtʃ ðə ˈbɒt.əm təˈɡeð.ər/',
      vietnamese: 'Các em quan sát kĩ khi cô/thầy lật ngược ống Newton nhé. Hãy chú ý cả hai vật chạm đáy cùng lúc!',
    },
    {
      id: 'ff-cp-4',
      category: 'Phân tích đồ thị v–t & s–t',
      english: 'Look at the velocity-time graph: it is a straight line through the origin, and its slope equals g.',
      ipa: '/lʊk ət ðə vəˈlɒs.ə.ti taɪm ɡrɑːf | ɪt ɪz ə streɪt laɪn θruː ði ˈɒr.ɪ.dʒɪn | ænd ɪts sləʊp ˈiː.kwəlz dʒiː/',
      vietnamese: 'Hãy nhìn đồ thị v–t: đó là đường thẳng đi qua gốc tọa độ và độ dốc của nó chính bằng g.',
    },
    {
      id: 'ff-cp-5',
      category: 'Kiểm tra mức hiểu',
      english: 'Does the fall time depend on the mass of the object in a vacuum?',
      ipa: '/dʌz ðə fɔːl taɪm dɪˈpend ɒn ðə mæs əv ði ˈɒb.dʒɪkt ɪn ə ˈvæk.juːm/',
      vietnamese: 'Trong chân không, thời gian rơi có phụ thuộc vào khối lượng của vật không các em?',
    },
    {
      id: 'ff-cp-6',
      category: 'Nhận xét & Khuyến khích',
      english: 'Spot on! You correctly identified that air resistance caused the difference, not mass.',
      ipa: '/spɒt ɒn | juː kəˈrekt.li aɪˈden.tɪ.faɪd ðæt eə rɪˈzɪs.təns kɔːzd ðə ˈdɪf.ər.əns | nɒt mæs/',
      vietnamese: 'Chính xác tuyệt đối! Em đã chỉ đúng rằng lực cản không khí gây ra sự khác biệt, chứ không phải khối lượng.',
    },
    {
      id: 'ff-cp-7',
      category: 'Hướng dẫn bài tập nhanh',
      english: 'Take g equals ten meters per second squared, and calculate the time for a 20-meter drop.',
      ipa: '/teɪk dʒiː ˈiː.kwəlz ten ˈmiː.təz pɜː ˈsek.ənd skweəd | ænd ˈkæl.kjə.leɪt ðə taɪm fɔːr ə ˈtwen.ti ˈmiː.tər drɒp/',
      vietnamese: 'Lấy g = 10 m/s², các em hãy tính thời gian rơi từ độ cao 20 m nhé.',
    },
    {
      id: 'ff-cp-8',
      category: 'Chốt kiến thức',
      english: 'Remember our three formulas: v equals g t, h equals one half g t squared, and v squared equals two g h.',
      ipa: '/rɪˈmem.bər aʊə θriː ˈfɔː.mjə.ləz | viː ˈiː.kwəlz dʒiː tiː | eɪtʃ ˈiː.kwəlz wʌn hɑːf dʒiː tiː skweəd | ænd viː skweəd ˈiː.kwəlz tuː dʒiː eɪtʃ/',
      vietnamese: 'Hãy nhớ 3 công thức cốt lõi: v = gt, h = ½gt² và v² = 2gh nhé.',
    },
  ],
  studentQuestions: [
    {
      id: 'ff-sq-1',
      studentType: 'Học sinh chưa hiểu bài',
      questionEn: 'Teacher, why does a feather fall much slower than a stone in our classroom?',
      questionIpa: '/ˈtiː.tʃər | waɪ dʌz ə ˈfeð.ər fɔːl mʌtʃ ˈsləʊ.ər ðæn ə stəʊn ɪn aʊə ˈklɑːs.ruːm/',
      questionVi: 'Thưa cô/thầy, tại sao trong lớp học chiếc lông chim lại rơi chậm hơn hòn đá rất nhiều ạ?',
      sampleAnswerEn:
        'Because of air resistance! The feather has a large surface area compared to its small weight, so the air pushes up strongly against it.',
      sampleAnswerIpa: '/bɪˈkɒz əv eə rɪˈzɪs.təns | ðə ˈfeð.ər hæz ə lɑːdʒ ˈsɜː.fɪs ˈeə.ri.ə kəmˈpeəd tuː ɪts smɔːl weɪt | səʊ ði eə ˈpʊʃ.ɪz ʌp ˈstrɒŋ.li əˈɡenst ɪt/',
      sampleAnswerVi:
        'Đó là do lực cản không khí! Chiếc lông chim có diện tích bề mặt lớn so với trọng lượng rất nhỏ nên không khí cản lại rất mạnh.',
    },
    {
      id: 'ff-sq-2',
      studentType: 'Học sinh hay phản biện',
      questionEn: 'Wait—if a 10-kilogram ball has ten times more gravity pulling it than a 1-kilogram ball, why doesn’t it fall ten times faster?',
      questionIpa: '/weɪt | ɪf ə ten ˈkɪl.ə.ɡræm bɔːl hæz ten taɪmz mɔː ˈɡræv.ə.ti ˈpʊl.ɪŋ ɪt ðæn ə wʌn ˈkɪl.ə.ɡræm bɔːl | waɪ ˈdʌz.ənt ɪt fɔːl ten taɪmz ˈfɑːs.tər/',
      questionVi: 'Khoan đã ạ, nếu quả bóng 10 kg chịu trọng lực lớn gấp 10 lần quả bóng 1 kg thì sao nó không rơi nhanh gấp 10 lần ạ?',
      sampleAnswerEn:
        'Brilliant question! The 10-kilogram ball has ten times more force, but also ten times more inertia (mass), so acceleration a equals F over m equals g for both.',
      sampleAnswerIpa: '/ˈbrɪl.jənt ˈkwes.tʃən | ðə ten ˈkɪl.ə.ɡræm bɔːl hæz ten taɪmz mɔː fɔːs | bʌt ˈɔːl.səʊ ten taɪmz mɔːr ɪˈnɜː.ʃə | səʊ əkˌsel.əˈreɪ.ʃən eɪ ˈiː.kwəlz ef ˈəʊ.vər em ˈiː.kwəlz dʒiː fɔː bəʊθ/',
      sampleAnswerVi:
        'Câu hỏi xuất sắc! Quả bóng 10 kg chịu lực lớn gấp 10 lần nhưng quán tính (khối lượng) cũng lớn gấp 10 lần, nên tỉ số a = P/m = g hoàn toàn như nhau.',
    },
    {
      id: 'ff-sq-3',
      studentType: 'Học sinh khá',
      questionEn: 'Is gravitational acceleration g exactly 9.8 meters per second squared everywhere on Earth?',
      questionIpa: '/ɪz ˌɡræv.ɪˈteɪ.ʃən.əl əkˌsel.əˈreɪ.ʃən dʒiː ɪɡˈzækt.li naɪn pɔɪnt eɪt ˈmiː.təz pɜː ˈsek.ənd skweəd ˈev.ri.weər ɒn ɜːθ/',
      questionVi: 'Gia tốc rơi tự do g có đúng bằng 9,8 m/s² ở mọi nơi trên Trái Đất không ạ?',
      sampleAnswerEn:
        'No, g varies slightly with latitude and altitude. It is about 9.78 m/s² at the equator and 9.83 m/s² at the poles.',
      sampleAnswerIpa: '/nəʊ | dʒiː ˈveə.riz ˈslaɪt.li wɪð ˈlæt.ɪ.tjuːd ænd ˈæl.tɪ.tjuːd | ɪt ɪz əˈbaʊt naɪn pɔɪnt ˈsev.ən eɪt ət ði ɪˈkweɪ.tər ænd naɪn pɔɪnt eɪt θriː ət ðə pəʊlz/',
      sampleAnswerVi:
        'Không hoàn toàn giống nhau, g thay đổi nhẹ theo vĩ độ và độ cao: khoảng 9,78 m/s² ở xích đạo và 9,83 m/s² ở hai địa cực.',
    },
    {
      id: 'ff-sq-4',
      studentType: 'Học sinh chưa hiểu bài',
      questionEn: 'If I throw a ball straight downwards instead of dropping it, is it still free fall with v = gt?',
      questionIpa: '/ɪf aɪ θrəʊ ə bɔːl streɪt ˈdaʊn.wədz ɪnˈsted əv ˈdrɒp.ɪŋ ɪt | ɪz ɪt stɪl friː fɔːl wɪð viː ˈiː.kwəlz dʒiː tiː/',
      questionVi: 'Nếu em ném mạnh quả bóng thẳng xuống thay vì thả nhẹ thì có còn dùng v = gt không ạ?',
      sampleAnswerEn:
        'Once it leaves your hand, only gravity acts on it, so acceleration is still g. However, its initial velocity v0 is not zero, so we use v equals v0 plus g t.',
      sampleAnswerIpa: '/wʌns ɪt liːvz jɔː hænd | ˈəʊn.li ˈɡræv.ə.ti ækts ɒn ɪt | səʊ əkˌsel.əˈreɪ.ʃən ɪz stɪl dʒiː | haʊˈev.ər ɪts ɪˈnɪʃ.əl vəˈlɒs.ə.ti viː nɔːt ɪz nɒt ˈzɪə.rəʊ | səʊ wiː juːz viː ˈiː.kwəlz viː nɔːt plʌs dʒiː tiː/',
      sampleAnswerVi:
        'Sau khi rời tay, vật vẫn có gia tốc g nhưng vận tốc ban đầu v₀ khác 0, nên ta phải dùng v = v₀ + gt thay vì v = gt.',
    },
    {
      id: 'ff-sq-5',
      studentType: 'Học sinh giỏi tiếng Anh',
      questionEn: 'Why is the distance-time graph of free fall a curve instead of a straight line?',
      questionIpa: '/waɪ ɪz ðə ˈdɪs.təns taɪm ɡrɑːf əv friː fɔːl ə kɜːv ɪnˈsted əv ə streɪt laɪn/',
      questionVi: 'Vì sao đồ thị quãng đường – thời gian s–t của sự rơi tự do lại là đường cong mà không phải đường thẳng ạ?',
      sampleAnswerEn:
        'Because distance is proportional to time squared (h equals one half g t squared), the object covers more distance each second, forming a parabola.',
      sampleAnswerIpa: '/bɪˈkɒz ˈdɪs.təns ɪz prəˈpɔː.ʃən.əl tuː taɪm skweəd | ði ˈɒb.dʒɪkt ˈkʌv.əz mɔː ˈdɪs.təns iːtʃ ˈsek.ənd | ˈfɔː.mɪŋ ə pəˈræb.ə.lə/',
      sampleAnswerVi:
        'Vì quãng đường tỉ lệ với bình phương thời gian (h = ½gt²), mỗi giây sau vật đi được xa hơn nên đồ thị là một nhánh đường parabol.',
    },
    {
      id: 'ff-sq-6',
      studentType: 'Học sinh giỏi',
      questionEn: 'How would free fall be different if we did Newton’s tube experiment on the Moon?',
      questionIpa: '/haʊ wʊd friː fɔːl biː ˈdɪf.ər.ənt ɪf wiː dɪd ˈnjuː.tənz tjuːb ɪkˈsper.ɪ.mənt ɒn ðə muːn/',
      questionVi: 'Sự rơi tự do sẽ khác thế nào nếu làm thí nghiệm ống Newton trên Mặt Trăng ạ?',
      sampleAnswerEn:
        'The Moon already has no atmosphere, so we wouldn’t even need a tube! Both objects would still land together, just slower because lunar gravity is about one sixth of Earth’s.',
      sampleAnswerIpa: '/ðə muːn ɔːlˈred.i hæz nəʊ ˈæt.məs.fɪə | səʊ wiː ˈwʊd.ənt ˈiː.vən niːd ə tjuːb | bəʊθ ˈɒb.dʒɪkts wʊd stɪl lænd təˈɡeð.ər | dʒʌst ˈsləʊ.ər bɪˈkɒz ˈluː.nə ˈɡræv.ə.ti ɪz əˈbaʊt wʌn sɪksθ əv ɜːθs/',
      sampleAnswerVi:
        'Mặt Trăng vốn không có khí quyển nên không cần ống chân không! Hai vật vẫn chạm đất cùng lúc nhưng rơi chậm hơn vì gia tốc trọng trường chỉ bằng khoảng 1/6 Trái Đất.',
    },
  ],
  practiceRoadmap: [
    {
      step: 1,
      titleVi: 'Luyện 12 thuật ngữ lõi & IPA bài Sự rơi tự do',
      durationMinutes: 4,
      focusVi: 'Trọng âm gravitational acceleration, air resistance, vacuum và phân biệt height / weight.',
    },
    {
      step: 2,
      titleVi: 'Đọc chuẩn 5 công thức & kéo mô phỏng đồ thị v–t, s–t',
      durationMinutes: 5,
      focusVi: 'Đọc đúng nine point eight meters per second squared, one half g t squared và thử kéo thanh độ cao h.',
    },
    {
      step: 3,
      titleVi: 'Luyện phản xạ 6 câu hỏi bất ngờ & tập giảng 3 phút',
      durationMinutes: 6,
      focusVi: 'Giải thích ngắn gọn quan niệm sai “vật nặng rơi nhanh hơn” bằng thí nghiệm ống Newton.',
    },
  ],
};

export const DEMO_LESSON_PLANS: LessonPlan[] = [
  DEMO_LESSON_PLAN_FREE_FALL,
  DEMO_LESSON_PLAN,
  DEMO_LESSON_PLAN_11,
  DEMO_LESSON_PLAN_12,
];

export const DEMO_SHADOWING_SENTENCES = [
  'Good morning, class. Today we will explore composition and resolution of forces.',
  'Force is a vector quantity because it has both magnitude and direction.',
  'Composition of forces means replacing two or more forces with one single resultant force.',
  'Let us apply the parallelogram rule to find the vector sum of F one and F two.',
  'The diagonal drawn from the common point represents the resultant force.',
  'F equals the square root of F one squared plus F two squared plus two F one F two cosine alpha.',
  'Resolution of a force is the reverse process of splitting one force into two perpendicular components.',
  'On an inclined plane, we resolve weight into a component parallel to the slope and one perpendicular to it.',
  'An object is in equilibrium when the net force acting on it equals zero.',
  'Remember, zero net force means the object stays at rest or moves at constant velocity.',
];

export const DEMO_SHADOWING_IPA: string[] = [
  '/ɡʊd ˈmɔː.nɪŋ klɑːs | təˈdeɪ wiː wɪl ɪkˈsplɔː ˌkɒm.pəˈzɪʃ.ən ænd ˌrez.əˈluː.ʃən əv ˈfɔː.sɪz/',
  '/fɔːs ɪz ə ˈvek.tər ˈkwɒn.tə.ti bɪˈkɒz ɪt hæz bəʊθ ˈmæɡ.nɪ.tjuːd ænd dəˈrek.ʃən/',
  '/ˌkɒm.pəˈzɪʃ.ən əv ˈfɔː.sɪz miːnz rɪˈpleɪ.sɪŋ tuː ɔː mɔː ˈfɔː.sɪz wɪð wʌn ˈsɪŋ.ɡəl rɪˈzʌl.tənt fɔːs/',
  '/let ʌs əˈplaɪ ðə ˌpær.əˈlel.ə.ɡræm ruːl tuː faɪnd ðə ˈvek.tər sʌm əv ef wʌn ænd ef tuː/',
  '/ðə daɪˈæɡ.ən.əl drɔːn frɒm ðə ˈkɒm.ən pɔɪnt ˌrep.rɪˈzents ðə rɪˈzʌl.tənt fɔːs/',
  '/ef ˈiː.kwəlz ðə skweə ruːt əv ef wʌn skweəd plʌs ef tuː skweəd plʌs tuː ef wʌn ef tuː ˈkəʊ.saɪn ˈæl.fə/',
  '/ˌrez.əˈluː.ʃən əv ə fɔːs ɪz ðə rɪˈvɜːs ˈprəʊ.ses əv ˈsplɪt.ɪŋ wʌn fɔːs ˈɪn.tuː tuː ˌpɜː.pənˈdɪk.jə.lər kəmˈpəʊ.nənts/',
  '/ɒn æn ɪnˈklaɪnd pleɪn | wiː rɪˈzɒlv weɪt ˈɪn.tuː ə kəmˈpəʊ.nənt ˈpær.ə.lel tuː ðə sləʊp ænd wʌn ˌpɜː.pənˈdɪk.jə.lər tuː ɪt/',
  '/æn ˈɒb.dʒɪkt ɪz ɪn ˌiː.kwɪˈlɪb.ri.əm wen ðə net fɔːs ˈæk.tɪŋ ɒn ɪt ˈiː.kwəlz ˈzɪə.rəʊ/',
  '/rɪˈmem.bər | ˈzɪə.rəʊ net fɔːs miːnz ði ˈɒb.dʒɪkt steɪz ət rest ɔː muːvz ət ˈkɒn.stənt vəˈlɒs.ə.ti/',
];

export const DEMO_MISTAKES: MistakeEntry[] = [
  {
    id: 'demo-mistake-1',
    ownerId: 'demo',
    lessonId: DEMO_LESSON_PLAN.id,
    lessonTitle: DEMO_LESSON_PLAN.title,
    category: 'stress',
    spokenContent: 'pa-RA-lle-lo-gram rule',
    suggestedCorrection: 'Parallelogram rule',
    explanationVi:
      'Phiên âm /ˌpær.əˈlel.ə.ɡræm/ (par-a-LEL-o-gram): trọng âm chính rơi vào âm tiết thứ 3 ("LEL"), không phải âm tiết thứ 2. Nhấn đúng giúp học sinh nghe rõ từ ngay lần đầu.',
    repeatCount: 2,
    status: 'needs_practice',
    needsMentorSupport: true,
    sharedWithMentor: false,
    isDemo: true,
  },
  {
    id: 'demo-mistake-2',
    ownerId: 'demo',
    lessonId: DEMO_LESSON_PLAN.id,
    lessonTitle: DEMO_LESSON_PLAN.title,
    category: 'formula',
    spokenContent: 'F equal square root F1 two plus F2 two',
    suggestedCorrection: 'F equals the square root of F one squared plus F two squared.',
    explanationVi:
      'Cần chia động từ "equals" có âm /z/ và đọc số mũ 2 là "squared" thay vì "two".',
    repeatCount: 3,
    status: 'needs_practice',
    needsMentorSupport: true,
    sharedWithMentor: false,
    isDemo: true,
  },
  {
    id: 'demo-mistake-3',
    ownerId: 'demo',
    lessonId: DEMO_LESSON_PLAN.id,
    lessonTitle: DEMO_LESSON_PLAN.title,
    category: 'terminology',
    spokenContent: 'The object has a big weight of 5 kilograms.',
    suggestedCorrection: 'The object has a mass of 5 kilograms.',
    explanationVi:
      'Kilogram (kg) là đơn vị của khối lượng (mass), còn trọng lượng (weight) là lực và đo bằng newton (N).',
    repeatCount: 1,
    status: 'improved',
    needsMentorSupport: false,
    sharedWithMentor: false,
    isDemo: true,
  },
];

export const DEMO_BOOKING_EXAMPLE: ZoomBooking = {
  id: 'demo-booking-example',
  teacherId: 'demo',
  teacherName: 'DỮ LIỆU TRẢI NGHIỆM – Giáo viên mẫu',
  lessonId: DEMO_LESSON_PLAN_FREE_FALL.id,
  lessonTitle: DEMO_LESSON_PLAN_FREE_FALL.title,
  mentorId: 'tran-ha-quang-minh',
  mentorName: 'Trần Hà Quang Minh (IELTS 7.5)',
  focusTopics: ['Sửa phát âm', 'Đọc công thức', 'Hỏi đáp bất ngờ'],
  scheduledDate: '2026-12-20',
  scheduledTime: '20:00',
  durationMinutes: 30,
  shareMistakeProfile: true,
  notes: 'Minh họa quy trình đặt lịch tập giảng 30 phút bài Sự rơi tự do (5p sửa lỗi – 10p tập giảng – 10p hỏi đáp – 5p nhận xét).',
  status: 'confirmed',
  zoomLink: '',
  mentorFeedback:
    'Mẫu phiếu nhận xét sau buổi học: Giáo viên dẫn thí nghiệm ống Newton rất tự nhiên; cần chú ý đọc "nine point eight meters per second squared" và âm /iː/ ở "free fall".',
  nextPracticePlan: 'Ôn lại 5 công thức rơi tự do (h = ½gt²) và luyện phản xạ giải thích quan niệm sai "vật nặng rơi nhanh hơn".',
  isDemo: true,
};

export const ENGLISH_SOS_LIBRARY = [
  {
    id: 'sos-1',
    situationVi: 'Chưa nghe rõ câu hỏi của học sinh',
    english: 'Could you repeat your question, please?',
    ipa: '/kʊd juː rɪˈpiːt jɔː ˈkwes.tʃən pliːz/',
    vietnamese: 'Em có thể nhắc lại câu hỏi giúp cô/thầy được không?',
    tipVi: 'Mỉm cười, nói chậm và mở tay nhẹ để học sinh tự tin nhắc lại.',
  },
  {
    id: 'sos-2',
    situationVi: 'Học sinh nói tiếng Anh quá nhanh',
    english: 'Could you speak a little more slowly, please?',
    ipa: '/kʊd juː spiːk ə ˈlɪt.əl mɔː ˈsləʊ.li pliːz/',
    vietnamese: 'Em nói chậm lại một chút giúp cả lớp cùng nghe rõ nhé.',
    tipVi: 'Hoàn toàn chuyên nghiệp, đồng thời giúp các bạn khác trong lớp theo kịp.',
  },
  {
    id: 'sos-3',
    situationVi: 'Cần vài giây suy nghĩ câu trả lời tiếng Anh',
    english: 'Give me a moment to think about that.',
    ipa: '/ɡɪv miː ə ˈməʊ.mənt tuː θɪŋk əˈbaʊt ðæt/',
    vietnamese: 'Chờ cô/thầy một chút để suy nghĩ kĩ về câu hỏi này nhé.',
    tipVi: 'Hít thở sâu 2 giây, tránh ngập ngừng "ờ... à..." kéo dài.',
  },
  {
    id: 'sos-4',
    situationVi: 'Học sinh chưa hiểu cách diễn đạt vừa rồi',
    english: 'Let me explain it in another way.',
    ipa: '/let miː ɪkˈspleɪn ɪt ɪn əˈnʌð.ər weɪ/',
    vietnamese: 'Để cô/thầy giải thích theo một cách khác dễ hiểu hơn nhé.',
    tipVi: 'Sau câu này, chuyển sang câu ngắn hơn hoặc ví dụ đời sống.',
  },
  {
    id: 'sos-5',
    situationVi: 'Muốn dùng hình vẽ/sơ đồ thay cho lời nói dài',
    english: 'Let me draw a diagram on the board to make it clearer.',
    ipa: '/let miː drɔː ə ˈdaɪ.ə.ɡræm ɒn ðə bɔːd tuː meɪk ɪt ˈklɪə.rər/',
    vietnamese: 'Để cô/thầy vẽ sơ đồ lên bảng cho rõ hơn nhé.',
    tipVi: 'Lợi thế lớn của giáo viên Vật lí: hình vẽ luôn giúp tiết kiệm lời giải thích.',
  },
  {
    id: 'sos-6',
    situationVi: 'Học sinh hỏi câu khó ngoài giáo án cần kiểm chứng',
    english: "That's an interesting question. Let me check that carefully and answer you next lesson.",
    ipa: '/ðæts æn ˈɪn.trəs.tɪŋ ˈkwes.tʃən | let miː tʃek ðæt ˈkeə.fəl.i ænd ˈɑːn.sər juː nekst ˈles.ən/',
    vietnamese: 'Câu hỏi rất thú vị. Để cô/thầy kiểm tra thật chính xác và giải đáp vào tiết sau nhé.',
    tipVi: 'Ghi nhận sự tò mò của học sinh thay vì lúng túng đoán bừa.',
  },
  {
    id: 'sos-7',
    situationVi: 'Chuyển sang tiếng Việt để chốt kiến thức khó',
    english: 'Let me explain this important part in Vietnamese so everyone understands accurately.',
    ipa: '/let miː ɪkˈspleɪn ðɪs ɪmˈpɔː.tənt pɑːt ɪn ˌvjet.nəˈmiːz səʊ ˈev.ri.wʌn ˌʌn.dəˈstændz ˈæk.jə.rət.li/',
    vietnamese: 'Phần quan trọng này cô/thầy sẽ giải thích bằng tiếng Việt để cả lớp nắm thật chính xác.',
    tipVi: 'Trong lớp song ngữ, chuyển ngữ có chủ đích là kỹ thuật sư phạm chuẩn xác.',
  },
  {
    id: 'sos-8',
    situationVi: 'Mời cả lớp cùng suy nghĩ để có thêm thời gian',
    english: 'What do the rest of you think about this question?',
    ipa: '/wɒt duː ðə rest əv juː θɪŋk əˈbaʊt ðɪs ˈkwes.tʃən/',
    vietnamese: 'Các bạn khác trong lớp nghĩ sao về câu hỏi này?',
    tipVi: 'Tạo tương tác lớp học và giúp giáo viên có thêm 15–20 giây chuẩn bị ý.',
  },
  {
    id: 'sos-9',
    situationVi: 'Quên một từ tiếng Anh chuyên ngành giữa giờ',
    english: 'In Vietnamese we call this..., and let us check the English term together.',
    ipa: '/ɪn ˌvjet.nəˈmiːz wiː kɔːl ðɪs | ænd let ʌs tʃek ði ˈɪŋ.ɡlɪʃ tɜːm təˈɡeð.ər/',
    vietnamese: 'Trong tiếng Việt ta gọi đây là..., chúng ta cùng xem lại thuật ngữ tiếng Anh nhé.',
    tipVi: 'Biến khoảnh khắc quên từ thành hoạt động cùng học tích cực.',
  },
  {
    id: 'sos-10',
    situationVi: 'Kiểm tra lại mình đã hiểu đúng ý học sinh chưa',
    english: 'So if I understand you correctly, you are asking about... right?',
    ipa: '/səʊ ɪf aɪ ˌʌn.dəˈstænd juː kəˈrekt.li | juː ɑːr ˈɑːs.kɪŋ əˈbaʊt | raɪt/',
    vietnamese: 'Nếu cô/thầy hiểu đúng ý em thì em đang hỏi về..., đúng không?',
    tipVi: 'Xác nhận lại câu hỏi trước khi trả lời giúp tránh trả lời lạc đề.',
  },
];

export const DEMO_CORPUS_ITEMS: CorpusItem[] = [
  {
    id: 'corpus-demo-1',
    authorId: 'demo',
    grade: '10',
    textbook: 'Kết nối tri thức với cuộc sống',
    chapter: 'Chương III: Động lực học',
    lessonName: 'Bài 13: Tổng hợp và phân tích lực',
    itemType: 'term',
    englishLevel: 'basic',
    titleEn: 'Resultant force (Net force)',
    titleVi: 'Hợp lực',
    ipa: '/rɪˈzʌl.tənt fɔːs/',
    contentEn: 'A single force that produces the same effect as two or more forces acting together.',
    contentVi: 'Lực duy nhất có tác dụng giống hệt như các lực thành phần tác dụng đồng thời.',
    status: 'ai_draft',
    isDemo: true,
  },
  {
    id: 'corpus-demo-2',
    authorId: 'demo',
    grade: '10',
    textbook: 'Kết nối tri thức với cuộc sống',
    chapter: 'Chương III: Động lực học',
    lessonName: 'Bài 13: Tổng hợp và phân tích lực',
    itemType: 'formula',
    englishLevel: 'intermediate',
    titleEn: 'Magnitude of two concurrent forces',
    titleVi: 'Độ lớn hợp lực của hai lực đồng quy',
    formulaLatex: 'F = \\sqrt{F_1^2 + F_2^2 + 2F_1F_2\\cos\\alpha}',
    contentEn: 'F equals the square root of F1 squared plus F2 squared plus two F1 F2 cosine alpha.',
    contentVi: 'Áp dụng khi biết độ lớn hai lực đồng quy và góc hợp bởi phương chiều của chúng.',
    status: 'ai_draft',
    isDemo: true,
  },
  {
    id: 'corpus-demo-3',
    authorId: 'demo',
    grade: '10',
    textbook: 'Chân trời sáng tạo',
    chapter: 'Chương II: Động học',
    lessonName: 'Đồ thị độ dịch chuyển – thời gian',
    itemType: 'graph',
    englishLevel: 'intermediate',
    titleEn: 'Slope of a displacement–time graph',
    titleVi: 'Độ dốc của đồ thị độ dịch chuyển – thời gian',
    formulaLatex: 'v = \\frac{\\Delta d}{\\Delta t}',
    contentEn: 'The slope of a displacement versus time graph represents the velocity of the object.',
    contentVi: 'Hệ số góc (độ dốc) của đồ thị d–t cho biết vận tốc của vật.',
    status: 'ai_draft',
    isDemo: true,
  },
  {
    id: 'corpus-demo-4',
    authorId: 'demo',
    grade: '11',
    textbook: 'Kết nối tri thức với cuộc sống',
    chapter: 'Chương I: Dao động',
    lessonName: 'Dao động điều hòa',
    itemType: 'formula',
    englishLevel: 'intermediate',
    titleEn: 'Simple harmonic motion equation',
    titleVi: 'Phương trình dao động điều hòa',
    formulaLatex: 'x = A\\cos(\\omega t + \\varphi)',
    contentEn: 'x equals A times cosine of omega t plus phi.',
    contentVi: 'Trong đó A là biên độ (amplitude), ω là tần số góc (angular frequency), φ là pha ban đầu (initial phase).',
    status: 'ai_draft',
    isDemo: true,
  },
  {
    id: 'corpus-demo-5',
    authorId: 'demo',
    grade: '12',
    textbook: 'Cánh diều',
    chapter: 'Chương I: Vật lí nhiệt',
    lessonName: 'Định luật I nhiệt động lực học',
    itemType: 'law',
    englishLevel: 'advanced',
    titleEn: 'First Law of Thermodynamics',
    titleVi: 'Định luật I Nhiệt động lực học',
    formulaLatex: '\\Delta U = A + Q',
    contentEn: 'The change in internal energy of a system equals the sum of work done on it and heat transferred to it.',
    contentVi: 'Độ biến thiên nội năng của vật bằng tổng công và nhiệt lượng mà vật nhận được.',
    status: 'ai_draft',
    isDemo: true,
  },
];

export const DEFAULT_PLATFORM_CONFIG: PlatformConfigData = {
  packages: [
    {
      id: 'FREE',
      name: 'FREE – Trải nghiệm & Cộng đồng',
      subtitle: 'Dành cho giáo viên bắt đầu làm quen dạy Vật lí song ngữ & giáo viên vùng khó khăn của thành phố',
      priceLabel: '0đ (Miễn phí cộng đồng)',
      durationLabel: 'Không giới hạn thời gian trải nghiệm mẫu',
      mentorSessionsLabel: 'Kho dùng chung · Tài trợ 10 suất Pro cho GV vùng khó khăn của thành phố',
      features: [
        'Trải nghiệm thử trên các giáo án ví dụ Vật lí 10–12, dùng thử chuyển đổi giáo án cá nhân & Kho dùng chung',
        'Dịch nhanh câu Vật lí chuẩn đứng lớp & tra cứu thuật ngữ chuẩn hóa IPA',
        'Luyện thuật ngữ cơ bản và nghe giọng mẫu AI tự nhiên',
        'Trải nghiệm phòng luyện phản xạ 5 khu & mô phỏng đồ thị Vật lí tự sinh theo bài',
      ],
    },
    {
      id: 'PRO',
      name: 'PRO – Luyện tập cá nhân hóa',
      subtitle: 'Gói phễu giá mềm dành cho giáo viên tự chuẩn bị giáo án song ngữ (~700đ/ngày)',
      priceLabel: '249.000đ / năm (~21.000đ / tháng · Dự kiến)',
      durationLabel: 'Trọn 01 năm học · Không giới hạn bài',
      mentorSessionsLabel: 'Tự luyện AI không giới hạn · Tài trợ 10 suất Pro vùng khó khăn của thành phố',
      features: [
        'Chuyển đổi giáo án Word/PDF/TXT sang giáo án song ngữ 2 cột không giới hạn',
        'Tự động tạo trọn bộ học liệu & mô phỏng đồ thị tương tác từ chính giáo án của giáo viên',
        'Luyện phát âm, công thức, định luật, Shadowing và Tập giảng với AI',
        'Sổ tay lỗi sai thông minh & Hồ sơ tiến bộ năng lực thực tế',
        'Lộ trình ôn tập cấp tốc "Tôi sắp lên lớp" (3 · 5 · 10 phút)',
      ],
    },
    {
      id: 'PRO+',
      name: 'PRO+ – Đồng hành Zoom 1-1 cùng HS giỏi',
      subtitle: 'Học phí Zoom chỉ 80.000đ/buổi/người · Gói trường chỉ 50.000đ/tài khoản/tháng',
      priceLabel: '179.000đ / tháng (80k/buổi Zoom · Dự kiến)',
      durationLabel: 'Gồm trọn AI PRO + 02 buổi Zoom 1-1 / tháng',
      mentorSessionsLabel: 'Chi 50k/buổi 30p (~100k/giờ online) cho HS trợ giảng',
      features: [
        'Bao gồm toàn bộ quyền lợi của gói PRO (249.000đ/năm)',
        '02 buổi tập giảng 1-1 qua Zoom (30p) mức 80.000đ/buổi/người cùng HS IELTS 7.0–8.5',
        'Học sinh trợ giảng rà ngữ liệu, sửa phát âm, trọng âm và luyện hỏi đáp bất ngờ',
        'Phiếu nhận xét chi tiết sau mỗi buổi + 56% doanh thu gói chi học bổng HS trợ giảng',
        'Gói B2B Trường học: 50.000đ/tài khoản/tháng (tổ 10 GV = 6tr/năm; Zoom nhóm thêm 50k/buổi/người)',
      ],
    },
  ],
  impactTargets: {
    targetTeachers: 100,
    targetLessons: 300,
    targetSessions: 150,
    targetStudentsReached: 4000,
  },
};

export const LAB_EXPERIMENTS_DEMO = [
  {
    id: 'exp-1',
    stage: 'Giới thiệu dụng cụ',
    vietnamese: 'Hôm nay chúng ta dùng bảng từ, hai lực kế lò xo, một vòng nhẫn nhẹ và thước đo góc.',
    english: 'Today we will use a magnetic board, two spring scales, a light ring, and a protractor.',
    ipa: '/təˈdeɪ wiː wɪl juːz ə mæɡˈnet.ɪk bɔːd | tuː sprɪŋ skeɪlz | ə laɪt rɪŋ | ænd ə prəˈtræk.tər/',
  },
  {
    id: 'exp-2',
    stage: 'Hướng dẫn lắp đặt',
    vietnamese: 'Gắn cố định hai lực kế lên bảng từ và móc dây vào vòng nhẫn ở vị trí tâm O.',
    english: 'Attach the two spring scales firmly to the magnetic board and hook the strings to the ring at point O.',
    ipa: '/əˈtætʃ ðə tuː sprɪŋ skeɪlz ˈfɜːm.li tuː ðə mæɡˈnet.ɪk bɔːd ænd hʊk ðə strɪŋz tuː ðə rɪŋ ət pɔɪnt əʊ/',
  },
  {
    id: 'exp-3',
    stage: 'Yêu cầu quan sát',
    vietnamese: 'Quan sát vị trí của vòng nhẫn khi các em tăng dần độ lớn của lực F1.',
    english: 'Observe the position of the ring carefully as you gradually increase the magnitude of force F1.',
    ipa: '/əbˈzɜːv ðə pəˈzɪʃ.ən əv ðə rɪŋ ˈkeə.fəl.i æz juː ˈɡrædʒ.u.ə.li ɪnˈkriːs ðə ˈmæɡ.nɪ.tjuːd əv fɔːs ef wʌn/',
  },
  {
    id: 'exp-4',
    stage: 'Đọc kết quả đo',
    vietnamese: 'Đặt mắt vuông góc với vạch chia của lực kế để tránh sai số thị sai khi đọc số đo.',
    english: 'Keep your eyes perpendicular to the scale markings to avoid parallax error when reading the measurement.',
    ipa: '/kiːp jɔːr aɪz ˌpɜː.pənˈdɪk.jə.lər tuː ðə skeɪl ˈmɑː.kɪŋz tuː əˈvɔɪd ˈpær.ə.læks ˈer.ər wen ˈriː.dɪŋ ðə ˈmeʒ.ə.mənt/',
  },
  {
    id: 'exp-5',
    stage: 'Giải thích hiện tượng',
    vietnamese: 'Vòng nhẫn đứng yên ở tâm O vì lực kéo của dây thứ ba cân bằng đúng với hợp lực của F1 và F2.',
    english: 'The ring stays motionless at point O because the third pulling force exactly balances the resultant of F1 and F2.',
    ipa: '/ðə rɪŋ steɪz ˈməʊ.ʃən.ləs ət pɔɪnt əʊ bɪˈkɒz ðə θɜːd ˈpʊl.ɪŋ fɔːs ɪɡˈzækt.li ˈbæl.ən.sɪz ðə rɪˈzʌl.tənt əv ef wʌn ænd ef tuː/',
  },
  {
    id: 'exp-6',
    stage: 'Nhắc nhở an toàn',
    vietnamese: 'Không kéo lực kế vượt quá giới hạn đo để tránh làm hỏng lò xo hoặc bật dây.',
    english: 'Do not pull the spring scale beyond its maximum range to avoid damaging the spring or snapping the string.',
    ipa: '/duː nɒt pʊl ðə sprɪŋ skeɪl bɪˈjɒnd ɪts ˈmæk.sɪ.məm reɪndʒ tuː əˈvɔɪd ˈdæm.ɪ.dʒɪŋ ðə sprɪŋ ɔː ˈsnæp.ɪŋ ðə strɪŋ/',
  },
  {
    id: 'exp-7',
    stage: 'Rút ra kết luận',
    vietnamese: 'Từ bảng số liệu, ta kết luận hợp lực tuân theo quy tắc hình bình hành trong phạm vi sai số thí nghiệm.',
    english: 'From our data table, we conclude that the resultant force follows the parallelogram rule within experimental error.',
    ipa: '/frɒm aʊər ˈdeɪ.tə ˈteɪ.bəl | wiː kənˈkluːd ðæt ðə rɪˈzʌl.tənt fɔːs ˈfɒl.əʊz ðə ˌpær.əˈlel.ə.ɡræm ruːl wɪˈðɪn ɪkˌsper.ɪˈmen.təl ˈer.ər/',
  },
];
