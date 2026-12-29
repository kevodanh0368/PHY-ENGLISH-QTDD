import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  ChevronRight,
  Copy,
  Download,
  FileDown,
  Film,
  Image as ImageIcon,
  Loader2,
  Mic,
  MicOff,
  Monitor,
  Play,
  Presentation,
  Square,
  Video,
  X,
} from 'lucide-react';
import pptSlideCoverHeroImg from '../assets/images/ppt_slide_cover_hero_1798387412693.jpg';
import pptSlideProblemImg from '../assets/images/ppt_slide_problem_1797594796725.jpg';
import pptSlideReverseMentoringImg from '../assets/images/ppt_slide_reverse_mentoring_1797594799182.jpg';
import pptSlideBilingualAppImg from '../assets/images/ppt_slide_bilingual_app_1797594800551.jpg';
import pptSlideZoomFreefallImg from '../assets/images/ppt_slide_zoom_freefall_1797594800947.jpg';
import pptSlideImpactModelImg from '../assets/images/ppt_slide_impact_model_1797594804189.jpg';
import pptSlideThreeGradesImg from '../assets/images/ppt_slide_three_grades_1797594801729.jpg';
import { downloadProtectedExport } from '../lib/proposalDownload';
import { PresentationCoverSlide } from './PresentationCoverSlide';
import { EditableSolutionSlide } from './EditableSolutionSlide';
import { EditableImpactSlide } from './EditableImpactSlide';

interface VideoStudioModalProps {
  open: boolean;
  onClose: () => void;
}

interface VideoScene {
  id: number;
  startSec: number;
  endSec: number;
  timeRange: string;
  speaker: string;
  title: string;
  subtitle: string;
  cameraCue: string;
  script: string;
  slideBullets: string[];
  badge: string;
  isAiDisclosure?: boolean;
}

const TOTAL_TARGET_SEC = 170; // 02:50 (safely below 03:00 SV_STARTUP IX limit)
const APP_PUBLIC_URL = 'https://phy-english-1.ai.studio';

const VIDEO_SCENES: VideoScene[] = [
  {
    id: 1,
    startSec: 0,
    endSec: 25,
    timeRange: '0:00 – 0:25',
    speaker: 'Cả 5 bạn + Nam Khánh (Trưởng nhóm)',
    title: 'Căn cứ pháp lý mới & Bài toán thật',
    subtitle: 'KL 91-KL/TW · QĐ 2371/QĐ-TTg · CV 8151/BGDĐT-ĐANN',
    cameraCue:
      'Cảnh 01 (0:00–0:07 · ĐIỆN THOẠI NGANG · CÓ MẶT 5 HS): Sân trường đứng chữ V vẫy tay chào. Cảnh 02 (0:07–0:25 · ĐIỆN THOẠI NGANG · CÓ MẶT GV + NAM KHÁNH): Cận cảnh GV lật giáo án tiếng Việt gạch công thức → Nam Khánh đứng lớp học giơ 1-2-3 ngón tay nêu 3 rào cản.',
    script:
      '[Cả 5 bạn đồng thanh]: Good morning, Judges! Welcome to PHY-ENGLISH! [Nam Khánh]: Kính chào Ban Giám khảo SV_STARTUP lần thứ IX! Triển khai Kết luận 91-KL/TW, Quyết định 2371 của Thủ tướng Chính phủ và Công văn 8151 của Bộ GD&ĐT về đưa tiếng Anh thành ngôn ngữ thứ hai trong trường học, nhiều thầy cô Vật lí THPT không chuyên tiếng Anh đang đối mặt ba rào cản rất thật: mất nhiều giờ tự chuyển giáo án song ngữ, lúng túng khi đọc công thức – thuật ngữ và thiếu môi trường an toàn để tập giảng trước khi lên lớp.',
    slideBullets: [
      'Cơ sở pháp lý: Kết luận 91-KL/TW · QĐ 2371/QĐ-TTg · CV 8151/BGDĐT-ĐANN',
      'Rào cản 1: Mất nhiều giờ tự chuyển giáo án tiếng Việt sang giáo án song ngữ',
      'Rào cản 2: Lúng túng phát âm thuật ngữ & đọc công thức Vật lí (F=ma, h=½gt², Φ)',
      'Rào cản 3: Thiếu môi trường an toàn, không áp lực để tập giảng thử trước giờ lên lớp',
    ],
    badge: 'CẢNH 01–02 · ĐIỆN THOẠI NGANG · CÓ MẶT 5 HS & GV',
  },
  {
    id: 2,
    startSec: 25,
    endSec: 52,
    timeRange: '0:25 – 0:52',
    speaker: 'Thái An',
    title: 'Lợi thế khác biệt & Mô hình Trợ giảng ngược',
    subtitle: 'Reverse Mentoring: HS hỗ trợ ngôn ngữ · GV thẩm định chuyên môn',
    cameraCue:
      'Cảnh 03 (0:25–0:42 · ĐIỆN THOẠI NGANG · CÓ MẶT THÁI AN): Đứng bên trái bảng trắng vẽ sẵn 3 ô mũi tên, tay chỉ lần lượt từng ô. Cảnh 04 (0:42–0:52 · ĐIỆN THOẠI NGANG QUA VAI): Thái An & Minh Anh ngồi cạnh laptop mở sẵn web PHY-ENGLISH.',
    script:
      '[Thái An]: Trên thị trường đã có các công cụ AI đa năng và học liệu STEM tiếng Anh. Vì vậy, PHY-ENGLISH không chạy đua tạo công nghệ lõi mới, mà tổ chức lại thành một quy trình luyện giảng chuyên biệt cho giáo viên Vật lí Việt Nam từ chính giáo án song ngữ của thầy cô. Điểm khác biệt cốt lõi là mô hình Trợ giảng ngược – Reverse Mentoring: AI hỗ trợ luyện tập chủ động, còn 5 học sinh THPT IELTS 7.0 đến 8.0 đồng hành sửa phát âm và phản xạ giao tiếp; thầy cô luôn giữ quyền quyết định về chuyên môn Vật lí.',
    slideBullets: [
      'Không chạy đua công nghệ lõi mới — tổ chức đúng quy trình luyện giảng Vật lí song ngữ',
      'Bước 1: Chuyển giáo án song ngữ 2 cột Việt–Anh căn dòng + IPA + cách đọc công thức',
      'Bước 2: Phòng luyện phản xạ 5 khu + Sổ tay lỗi sai + Mô phỏng động tự sinh theo bài',
      'Bước 3: Trợ giảng ngược (Reverse Mentoring) — 5 HS IELTS 7.0–8.0 kèm Zoom 1-1',
    ],
    badge: 'CẢNH 03–04 · ĐIỆN THOẠI NGANG · CÓ MẶT THÁI AN',
  },
  {
    id: 3,
    startSec: 52,
    endSec: 102,
    timeRange: '0:52 – 1:42',
    speaker: 'Minh Anh · Quang Minh · GV thật',
    title: 'Demo sản phẩm chạy thực tế & Minh chứng Zoom',
    subtitle: 'Bấm từng câu đọc tức thì · Xuất Word · Zoom 30p bài Sự rơi tự do',
    cameraCue:
      'Cảnh 05–06 (0:52–1:20 · QUAY MÀN HÌNH LAPTOP F11 · LỒNG TIẾNG MINH ANH): Cuộn bảng 2 cột → bấm đọc câu → bôi đen cụm từ → Xuất Word → Phòng luyện & kéo Mô phỏng. Cảnh 07 (1:20–1:32 · ZOOM THẬT CÓ MẶT QUANG MINH + GV): Thị phạm tiếng Anh bài Sự rơi tự do. Cảnh 08 (1:32–1:42 · ĐIỆN THOẠI NGANG CÓ MẶT GV): Phỏng vấn 10s.',
    script:
      '[Minh Anh – lồng tiếng trên Demo App]: Sản phẩm web đã chạy thực tế: chuyển giáo án tiếng Việt sang bảng song ngữ hai cột căn khớp từng dòng, bấm vào bất kì câu nào hoặc bôi đen cụm từ khó là đọc mẫu ngay lập tức kèm phiên âm IPA, cách đọc công thức và xuất file Word. Thầy cô còn có Phòng luyện phản xạ 5 khu khép kín, Sổ tay lỗi sai và mô phỏng Vật lí tương tác tự sinh theo từng giáo án. [Quang Minh – nói trực tiếp trên Zoom bằng tiếng Anh, kèm phụ đề Việt]: "In a vacuum, with no air resistance, the acceleration due to gravity g is approximately nine point eight meters per second squared. — Teacher, does a five-kilogram iron ball fall faster than a one-kilogram ball?" [Giáo viên thật – nói 8–10s]: "Trước đây tôi rất ngại đọc công thức bằng tiếng Anh. Tập thử trên app và trao đổi qua Zoom với các em học sinh giúp tôi tự tin, chủ động hơn hẳn khi đứng lớp."',
    slideBullets: [
      'Giáo án song ngữ 2 cột Việt–Anh căn dòng 1-1 · Bấm câu hoặc bôi đen cụm từ đọc ngay 0 giây',
      'Xuất file Word (.docx) giáo án song ngữ giữ nguyên bố cục bài dạy của giáo viên',
      'Phòng luyện phản xạ 5 khu · Đọc công thức · Mô phỏng động tự sinh theo bài · Sổ tay lỗi sai',
      'Tập giảng Zoom 30 phút thực chiến (Giáo án mẫu bài Sự rơi tự do – Vật lí 10)',
    ],
    badge: 'CẢNH 05–08 · QUAY MÀN HÌNH APP + ZOOM THẬT + PHỎNG VẤN GV',
  },
  {
    id: 4,
    startSec: 102,
    endSec: 126,
    timeRange: '1:42 – 2:06',
    speaker: 'Huy Phong',
    title: 'Mô hình bền vững, Công suất thật & Tác động xã hội',
    subtitle: 'Trần công suất 40 buổi Zoom/tháng · Tài trợ 10 suất Pro vùng khó khăn của thành phố',
    cameraCue:
      'Cảnh 09 (1:42–1:55 · ĐIỆN THOẠI NGANG CÓ MẶT HUY PHONG + CẮT MÀN HÌNH APP): 6s Huy Phong thuyết trình gói dịch vụ + 7s màn hình Gói dịch vụ & lịch Zoom. Cảnh 10 (1:55–2:06 · ĐIỆN THOẠI NGANG CÓ MẶT HUY PHONG): Đứng lệch trái chừa góc phải chèn thẻ Tài trợ 10 suất Pro cho giáo viên vùng khó khăn của thành phố.',
    script:
      '[Huy Phong]: PHY-ENGLISH vận hành bền vững với gói cá nhân chỉ 249.000 đồng một năm, học phí Zoom 1-1 chỉ 80.000 đồng mỗi buổi, và gói B2B trường học chỉ 50.000 đồng một tài khoản mỗi tháng. Dự án dành học bổng 50.000 đồng mỗi buổi 30 phút để thu hút học sinh giỏi, giữ trần 40 buổi mỗi tháng để đảm bảo việc học. Đặc biệt, dự án dành tặng 10 suất Pro miễn phí cho giáo viên vùng khó khăn của thành phố, đúng tinh thần triển khai thực chất của Đề án Quốc gia.',
    slideBullets: [
      'Gói linh hoạt: FREE (0đ) · PRO (249k/năm) · Zoom 80k/buổi · B2B 50k/TK/tháng',
      'Học bổng HS giỏi: 50.000đ/buổi 30p (~100k/giờ online + chứng nhận cộng đồng)',
      'Trần công suất thật: 5 HS × tối đa 2 buổi/tuần = 40 buổi Zoom/tháng',
      'Tài trợ 10 suất Pro miễn phí cho giáo viên vùng khó khăn của thành phố',
    ],
    badge: 'CẢNH 09–10 · ĐIỆN THOẠI CÓ MẶT HUY PHONG + MÀN HÌNH APP',
  },
  {
    id: 5,
    startSec: 126,
    endSec: 146,
    timeRange: '2:06 – 2:26',
    speaker: 'Nam Khánh',
    title: 'Đội ngũ 5 học sinh THPT & Kiểm chứng 3 khối',
    subtitle: 'Cố vấn chuyên môn: Cô Nguyễn Thị Huệ · Kiểm chứng Lớp 10–11–12',
    cameraCue:
      'Cảnh 11 (2:06–2:18 · ĐIỆN THOẠI NGANG CÓ MẶT 5 HS & CÔ HUỆ): 4 đoạn hậu trường làm việc thật (mỗi đoạn 3s) + cô Nguyễn Thị Huệ góp ý. Cảnh 12 (2:18–2:26 · TẢI ẢNH SLIDE 1080P CẢNH NÀY): Bảng Kiểm chứng 3 khối Lớp 10–11–12.',
    script:
      '[Nam Khánh – lồng tiếng ấm áp]: Dưới sự hướng dẫn chuyên môn của cô Nguyễn Thị Huệ, 5 thành viên chúng em trực tiếp phụ trách từ thiết kế sư phạm, đối chiếu kiến thức Vật lí, chuẩn hóa phát âm IPA đến điều phối Zoom. Nhóm đang tiếp tục hoàn thiện bộ kiểm chứng đối chứng trên 3 bài học đại diện các khối 10, 11 và 12, đo lường thực tế hiệu quả trước và sau khi sử dụng.',
    slideBullets: [
      '5 HS THPT Quang Trung – Đống Đa (IELTS 7.0–8.0) · Cố vấn: Cô Nguyễn Thị Huệ',
      'Khối 10: Định luật II Newton & Sự rơi tự do (Lực, gia tốc, vectơ)',
      'Khối 11: Dao động điều hòa & Sóng cơ (Biên độ, tần số, pha, đồ thị)',
      'Khối 12: Định luật I Nhiệt động lực học & Từ trường (Nội năng, từ thông)',
    ],
    badge: 'CẢNH 11–12 · HẬU TRƯỜNG 5 HS & CÔ HUỆ + ẢNH SLIDE 3 KHỐI',
  },
  {
    id: 6,
    startSec: 146,
    endSec: 165,
    timeRange: '2:26 – 2:45',
    speaker: 'Thái An & Cả 5 bạn đồng thanh',
    title: 'Luyện trước khi dạy – Tự tin khi đứng lớp',
    subtitle: 'Trường THPT Quang Trung – Đống Đa, Hà Nội · SV_STARTUP lần thứ IX',
    cameraCue:
      'Cảnh 13a (2:26–2:36 · ĐIỆN THOẠI NGANG · LỚP HỌC): Thầy/cô viết công thức tiếng Anh trên bảng, HS giơ tay sôi nổi (lồng tiếng Thái An). Cảnh 13b (2:36–2:45 · ĐIỆN THOẠI NGANG · CÓ MẶT 5 HS SÂN TRƯỜNG): 5 bạn đồng thanh hô slogan song ngữ + cúi chào, chèn mã QR góc phải.',
    script:
      '[Thái An – lồng tiếng trên cảnh lớp học]: Khi một thầy cô tự tin đứng lớp song ngữ, hàng trăm học sinh phổ thông sẽ được tiếp cận khoa học bằng tiếng Anh ngay tại trường mình – và học sinh THPT cũng có cơ hội đóng góp tri thức cho chính cộng đồng giáo dục. [Cả 5 bạn đồng thanh – sân trường]: PHY-ENGLISH – Practice before teaching! Luyện trước khi dạy, tự tin khi đứng lớp! Xin trân trọng cảm ơn Ban Giám khảo!',
    slideBullets: [
      '1 Giáo viên tự tin đứng lớp song ngữ → Lan tỏa tới hàng trăm học sinh mỗi năm học',
      'Khơi dậy tinh thần cống hiến của học sinh THPT qua mô hình Trợ giảng ngược',
      'PHY-ENGLISH — Practice before teaching! Luyện trước khi dạy, tự tin khi đứng lớp!',
      'Xin trân trọng cảm ơn Ban Giám khảo Cuộc thi SV_STARTUP lần thứ IX!',
    ],
    badge: 'CẢNH 13 · ĐIỆN THOẠI NGANG · LỚP HỌC & 5 HS SÂN TRƯỜNG',
  },
  {
    id: 7,
    startSec: 165,
    endSec: 170,
    timeRange: '2:45 – 2:50 (5s cuối)',
    speaker: 'Màn hình tĩnh (không đọc thoại)',
    title: 'KÊ KHAI SỬ DỤNG TRÍ TUỆ NHÂN TẠO (AI)',
    subtitle: 'Thực hiện nghiêm túc điểm e khoản 2 Mục II Thể lệ SV_STARTUP IX (QĐ 3342/QĐ-BGDĐT)',
    cameraCue:
      'Cảnh 14 (2:45–2:50 · TẢI ẢNH SLIDE 1080P CẢNH NÀY): Kéo dài đứng yên trọn 05 giây cuối trên CapCut, nhạc nền mờ dần (Fade out) và kết thúc đúng 02:50.',
    script: '(Không đọc lời thoại — giữ màn hình tĩnh đúng 05 giây để Ban Giám khảo đọc rõ).',
    slideBullets: [
      '1. Phần nhóm học sinh trực tiếp thực hiện: Lên ý tưởng, khảo sát thực tế, thiết kế quy trình luyện giảng song ngữ, đối chiếu kiến thức Vật lí – tiếng Anh, biên soạn giáo án Zoom, dẫn dắt tập giảng 1-1 và tự quay dựng video.',
      '2. Phần công cụ AI hỗ trợ có kiểm soát: Hỗ trợ lập trình nguyên mẫu giao diện web, gợi ý chuyển đổi giáo án song ngữ 2 cột và hỗ trợ đọc mẫu / phân tích phát âm (đều do giáo viên & nhóm rà soát trước khi sử dụng).',
      '3. Cam kết trung thực: Toàn bộ hình ảnh, cảnh demo ứng dụng và trải nghiệm giáo viên trong video đều được ghi hình thực tế tại Trường THPT Quang Trung – Đống Đa, Hà Nội.',
    ],
    badge: 'CẢNH 14 · ẢNH SLIDE 1080P BẮT BUỘC · 05 GIÂY CUỐI',
    isAiDisclosure: true,
  },
];

interface PptVisualAsset {
  id: number;
  sceneLabel: string;
  title: string;
  fileName: string;
  imageUrl: string;
  pptTip: string;
  suggestedText: string;
}

const PPT_VISUAL_ASSETS: PptVisualAsset[] = [
  {
    id: 0,
    sceneLabel: 'Slide 01 · Trang bìa mở đầu (Trước khi thuyết trình)',
    title: 'Ảnh nền Trang bìa chính thức — Lăng kính Quang học & Sóng Vật lí',
    fileName: 'PPT_Slide_00_Trang_Bia_Trinh_Chieu_16x9.jpg',
    imageUrl: pptSlideCoverHeroImg,
    pptTip: 'Ảnh nền gốc chưa có chữ (nền navy đậm thoáng 55% bên trái) — dùng nếu muốn tự chỉnh bố cục chữ riêng, hoặc tải ngay bản Trang đầu hoàn chỉnh ở khung trên.',
    suggestedText: 'PHY-ENGLISH · Hệ thống huấn luyện và hỗ trợ giáo viên giảng dạy Vật lí song ngữ bằng AI kết hợp học sinh trợ giảng · SV_STARTUP lần thứ IX',
  },
  {
    id: 1,
    sceneLabel: 'Slide 02 · Cảnh 01–02 (0:00–0:25)',
    title: 'Căn cứ pháp lý & 3 rào cản của giáo viên Vật lí',
    fileName: 'PPT_Slide_01_Bai_Toan_Thuc_Tien_16x9.jpg',
    imageUrl: pptSlideProblemImg,
    pptTip: 'Nền kem trống sẵn bên trái — chèn chữ tiêu đề màu xanh navy đậm (#0F2342) và 3 gạch đầu dòng rất nổi bật.',
    suggestedText: 'KL 91-KL/TW · QĐ 2371/QĐ-TTg · CV 8151 | 3 rào cản: Chuyển giáo án song ngữ lâu · Ngại đọc công thức · Thiếu nơi tập giảng',
  },
  {
    id: 2,
    sceneLabel: 'Slide 03 · Cảnh 03–04 (0:25–0:52)',
    title: 'Mô hình Trợ giảng ngược (Reverse Mentoring)',
    fileName: 'PPT_Slide_02_Tro_Giang_Nguoc_16x9.jpg',
    imageUrl: pptSlideReverseMentoringImg,
    pptTip: 'Đặt làm ảnh minh họa toàn khung hoặc chèn thanh tiêu đề ngắn ở cạnh trên khi Thái An giải thích vai trò HS IELTS 7.0–8.0 & GV.',
    suggestedText: 'HS hỗ trợ ngôn ngữ & phản xạ · Giáo viên giữ quyền quyết định chuyên môn Vật lí trên giáo án song ngữ',
  },
  {
    id: 3,
    sceneLabel: 'Slide 04 · Cảnh 05–06 (0:52–1:20)',
    title: 'Hệ sinh thái tự luyện AI & Giáo án song ngữ 2 cột',
    fileName: 'PPT_Slide_03_Demo_App_Song_Ngu_16x9.jpg',
    imageUrl: pptSlideBilingualAppImg,
    pptTip: 'Nền xanh tối trống sẵn bên trái — gõ chữ trắng / vàng hổ phách liệt kê 4 tính năng ngay cạnh hình laptop minh họa.',
    suggestedText: 'Giáo án song ngữ 2 cột căn dòng · Đọc mẫu 0 giây + IPA · Xuất Word giữ bố cục · Mô phỏng Vật lí tự sinh theo bài',
  },
  {
    id: 4,
    sceneLabel: 'Slide 05 · Cảnh 07–08 (1:20–1:42)',
    title: 'Zoom 1-1 thực chiến · Bài mẫu Sự rơi tự do (Free Fall)',
    fileName: 'PPT_Slide_04_Zoom_Su_Roi_Tu_Do_16x9.jpg',
    imageUrl: pptSlideZoomFreefallImg,
    pptTip: 'Đặt làm nền chuyển cảnh trước khi cắt vào video Zoom thật của Quang Minh hoặc làm nền chèn trích dẫn lời giáo viên.',
    suggestedText: 'Zoom 30 phút 1-1 · In a vacuum, g ≈ 9.8 m/s² · Tập giảng an toàn trước khi đứng lớp',
  },
  {
    id: 5,
    sceneLabel: 'Slide 06 · Cảnh 09–10 (1:42–2:06)',
    title: 'Mô hình bền vững · 40 buổi/tháng & Tài trợ 10 suất Pro vùng khó',
    fileName: 'PPT_Slide_05_Tac_Dong_Xa_Hoi_10_Suat_Pro_16x9.jpg',
    imageUrl: pptSlideImpactModelImg,
    pptTip: 'Khoảng xanh navy rộng bên trái — đặt biểu giá (PRO 249k/năm · Zoom 80k/buổi · B2B 50k/TK/th) và con số nổi bật "40 buổi/tháng · Tài trợ 10 suất Pro vùng khó khăn của thành phố".',
    suggestedText: 'PRO 249k/năm · Zoom 80k/buổi · B2B 50k/TK/th | Học bổng HS 50k/30p | Tài trợ 10 suất Pro cho GV vùng khó khăn của thành phố',
  },
  {
    id: 6,
    sceneLabel: 'Slide 07 · Cảnh 11–13 (2:06–2:45)',
    title: 'Lộ trình kiểm chứng 3 khối Vật lí (Lớp 10 – 11 – 12)',
    fileName: 'PPT_Slide_06_Kiem_Chung_3_Khoi_16x9.jpg',
    imageUrl: pptSlideThreeGradesImg,
    pptTip: 'Ảnh đã chia sẵn 3 khung cực cân xứng cho 3 khối — chỉ cần thêm 3 nhãn "LỚP 10 · LỚP 11 · LỚP 12" ở đầu mỗi khung.',
    suggestedText: 'Lớp 10: Định luật II Newton & Rơi tự do · Lớp 11: Dao động & Sóng · Lớp 12: Nhiệt động lực học & Từ trường',
  },
];

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function pickSupportedVideoMime(): { mimeType: string; ext: 'mp4' | 'webm' } {
  if (typeof MediaRecorder === 'undefined') {
    return { mimeType: 'video/webm', ext: 'webm' };
  }
  const candidates: Array<{ mimeType: string; ext: 'mp4' | 'webm' }> = [
    { mimeType: 'video/mp4;codecs=avc1,mp4a.40.2', ext: 'mp4' },
    { mimeType: 'video/mp4', ext: 'mp4' },
    { mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { mimeType: 'video/webm', ext: 'webm' },
  ];
  for (const c of candidates) {
    if (MediaRecorder.isTypeSupported(c.mimeType)) return c;
  }
  return { mimeType: '', ext: 'webm' };
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function renderSlideToCanvas(
  canvas: HTMLCanvasElement,
  scene: VideoScene,
  progressRatio?: number
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = 1920;
  const H = 1080;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }

  const bg = ctx.createLinearGradient(0, 0, W, H);
  if (scene.isAiDisclosure) {
    bg.addColorStop(0, '#0B1D36');
    bg.addColorStop(1, '#102A4C');
  } else {
    bg.addColorStop(0, '#0D213F');
    bg.addColorStop(0.55, '#13355B');
    bg.addColorStop(1, '#0A192F');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Subtle academic grid
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let gx = 120; gx < W; gx += 120) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, H);
    ctx.stroke();
  }
  for (let gy = 120; gy < H; gy += 120) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(W, gy);
    ctx.stroke();
  }

  // Top gold/emerald bar
  ctx.fillStyle = scene.isAiDisclosure ? '#10B981' : '#D9A441';
  ctx.fillRect(0, 0, W, 14);

  // Header badge
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  drawRoundedRect(ctx, 110, 68, 560, 56, 12);
  ctx.fill();
  ctx.font = '700 24px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillStyle = scene.isAiDisclosure ? '#6EE7B7' : '#FCD34D';
  ctx.fillText(scene.badge, 138, 105);

  ctx.textAlign = 'right';
  ctx.font = '700 26px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillStyle = '#E2E8F0';
  ctx.fillText('PHY-ENGLISH · SV_STARTUP IX', W - 110, 102);
  ctx.font = '500 20px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(`Mốc thời gian: ${scene.timeRange}`, W - 110, 134);
  ctx.textAlign = 'left';

  // Main Title
  ctx.font = '800 62px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillStyle = '#FFFFFF';
  const titleLines = wrapCanvasText(ctx, scene.title, W - 220);
  let y = 215;
  for (const line of titleLines) {
    ctx.fillText(line, 110, y);
    y += 76;
  }

  // Subtitle
  ctx.font = '600 30px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillStyle = scene.isAiDisclosure ? '#A7F3D0' : '#93C5FD';
  const subLines = wrapCanvasText(ctx, scene.subtitle, W - 220);
  y += 6;
  for (const line of subLines) {
    ctx.fillText(line, 110, y);
    y += 42;
  }

  // Main Content Card
  const cardY = y + 26;
  const cardH = H - cardY - 120;
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  drawRoundedRect(ctx, 110, cardY, W - 220, cardH, 24);
  ctx.fill();
  ctx.strokeStyle = scene.isAiDisclosure
    ? 'rgba(16,185,129,0.55)'
    : 'rgba(217,164,65,0.45)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Bullet items
  let itemY = cardY + 68;
  const bulletFontSize = scene.isAiDisclosure ? 31 : 34;
  const bulletLineHeight = scene.isAiDisclosure ? 46 : 48;
  ctx.font = `500 ${bulletFontSize}px system-ui, -apple-system, Segoe UI, sans-serif`;

  for (const bullet of scene.slideBullets) {
    ctx.fillStyle = scene.isAiDisclosure ? '#34D399' : '#FBBF24';
    ctx.beginPath();
    ctx.arc(165, itemY - 11, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F8FAFC';
    const wrapped = wrapCanvasText(ctx, bullet, W - 360);
    for (const wLine of wrapped) {
      ctx.fillText(wLine, 195, itemY);
      itemY += bulletLineHeight;
    }
    itemY += scene.isAiDisclosure ? 26 : 22;
  }

  // Footer bar
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(110, H - 86, W - 220, 1.5);
  ctx.font = '600 22px system-ui, -apple-system, Segoe UI, sans-serif';
  ctx.fillStyle = '#CBD5E1';
  ctx.fillText(
    'Trường THPT Quang Trung – Đống Đa, Hà Nội · Khối THPT · Lĩnh vực Kinh doanh tạo tác động xã hội',
    110,
    H - 44
  );
  ctx.textAlign = 'right';
  ctx.fillStyle = scene.isAiDisclosure ? '#6EE7B7' : '#FCD34D';
  ctx.fillText(`Cảnh ${scene.id}/7`, W - 110, H - 44);
  ctx.textAlign = 'left';

  // Live thin bottom progress line (also guarantees continuous frame updates in captureStream)
  if (typeof progressRatio === 'number') {
    const clamped = Math.max(0, Math.min(1, progressRatio));
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, H - 8, W, 8);
    ctx.fillStyle = scene.isAiDisclosure ? '#10B981' : '#F59E0B';
    ctx.fillRect(0, H - 8, Math.round(W * clamped), 8);
  }
}

export function VideoStudioModal({ open, onClose }: VideoStudioModalProps) {
  const [activeTab, setActiveTab] = useState<'ppt' | 'solution' | 'impact' | 'slides' | 'recorder'>('ppt');
  const [captureSource, setCaptureSource] = useState<'camera' | 'screen'>('camera');
  const [includeMic, setIncludeMic] = useState(true);
  const [startingCapture, setStartingCapture] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingMode, setRecordingMode] = useState<'live' | 'slides' | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [selectedSlideIdx, setSelectedSlideIdx] = useState(0);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const [recordedExt, setRecordedExt] = useState<'mp4' | 'webm'>('webm');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const isInsideIframe = typeof window !== 'undefined' && window.self !== window.top;

  const previewVideoRef = useRef<HTMLVideoElement | null>(null);
  const slideCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const activeStreamsRef = useRef<MediaStream[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const canvasPumpRef = useRef<number | null>(null);
  const selectedSlideIdxRef = useRef(0);
  const elapsedSecRef = useRef(0);

  selectedSlideIdxRef.current = selectedSlideIdx;
  elapsedSecRef.current = elapsedSec;

  const stopAllStreams = useCallback(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (canvasPumpRef.current) {
      window.clearInterval(canvasPumpRef.current);
      canvasPumpRef.current = null;
    }
    for (const stream of activeStreamsRef.current) {
      stream.getTracks().forEach((t) => t.stop());
    }
    activeStreamsRef.current = [];
    if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    if (previewVideoRef.current) {
      previewVideoRef.current.srcObject = null;
    }
  }, []);

  const stopRecording = useCallback(() => {
    const rec = mediaRecorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    }
    setIsRecording(false);
    setStartingCapture(false);
    setRecordingMode(null);
    stopAllStreams();
  }, [stopAllStreams]);

  useEffect(() => {
    if (!open) {
      stopRecording();
    }
    return () => {
      stopAllStreams();
    };
  }, [open, stopRecording, stopAllStreams]);

  // Redraw preview slide whenever selected slide or tab changes
  useEffect(() => {
    if (open && activeTab === 'slides' && slideCanvasRef.current) {
      renderSlideToCanvas(
        slideCanvasRef.current,
        VIDEO_SCENES[selectedSlideIdx],
        isRecording ? elapsedSecRef.current / TOTAL_TARGET_SEC : undefined
      );
    }
  }, [open, activeTab, selectedSlideIdx, isRecording]);

  if (!open) return null;

  const currentSceneByTime =
    VIDEO_SCENES.find((s) => elapsedSec >= s.startSec && elapsedSec < s.endSec) ||
    VIDEO_SCENES[VIDEO_SCENES.length - 1];

  const handleCopyExternalLink = () => {
    navigator.clipboard?.writeText(APP_PUBLIC_URL).catch(() => undefined);
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2500);
  };

  const handleDownloadPptx = () => {
    setErrorMsg(null);
    setStatusMsg('Đang tải file PowerPoint hoàn chỉnh (8 slide gồm Trang bìa mở đầu .pptx)...');
    void downloadProtectedExport(
      '/api/export/video-slides-pptx',
      'Slide_PowerPoint_Thuyet_Trinh_8_Slide_PHY_ENGLISH.pptx',
      'Slide PowerPoint 8 slide (.pptx)'
    ).catch((err) => {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tải file PowerPoint.');
    });
  };

  const startLiveRecording = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    setStartingCapture(true);

    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
    }

    try {
      let videoStream: MediaStream;
      if (captureSource === 'screen') {
        if (!navigator.mediaDevices?.getDisplayMedia) {
          throw new Error('SCREEN_UNSUPPORTED');
        }
        videoStream = await navigator.mediaDevices.getDisplayMedia({
          video: { width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
          audio: true,
        });
      } else {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('CAMERA_UNSUPPORTED');
        }
        videoStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
          audio: includeMic,
        });
      }
      activeStreamsRef.current.push(videoStream);

      const finalStream = new MediaStream();
      videoStream.getVideoTracks().forEach((track) => finalStream.addTrack(track));

      if (captureSource === 'screen' && includeMic) {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          activeStreamsRef.current.push(micStream);
          const ctx = new AudioContext();
          audioCtxRef.current = ctx;
          const dest = ctx.createMediaStreamDestination();
          if (videoStream.getAudioTracks().length > 0) {
            ctx.createMediaStreamSource(videoStream).connect(dest);
          }
          ctx.createMediaStreamSource(micStream).connect(dest);
          dest.stream.getAudioTracks().forEach((t) => finalStream.addTrack(t));
        } catch {
          videoStream.getAudioTracks().forEach((t) => finalStream.addTrack(t));
        }
      } else {
        videoStream.getAudioTracks().forEach((t) => finalStream.addTrack(t));
      }

      if (previewVideoRef.current) {
        previewVideoRef.current.srcObject = videoStream;
        previewVideoRef.current.muted = true;
        previewVideoRef.current.play().catch(() => undefined);
      }

      const { mimeType, ext } = pickSupportedVideoMime();
      setRecordedExt(ext);
      chunksRef.current = [];

      const recorder = mimeType
        ? new MediaRecorder(finalStream, { mimeType, videoBitsPerSecond: 3_500_000 })
        : new MediaRecorder(finalStream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType || 'video/webm' });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          setRecordedUrl(url);
          setStatusMsg(
            `Đã tạo xong file video (${(blob.size / (1024 * 1024)).toFixed(1)} MB · ${formatTimer(elapsedSecRef.current)}). Bấm nút Tải file Video bên dưới để lưu về máy!`
          );
        } else {
          setErrorMsg('Chưa ghi được dữ liệu video. Hãy quay ít nhất 2 giây trước khi bấm Dừng.');
        }
      };

      const vTrack = videoStream.getVideoTracks()[0];
      if (vTrack) {
        vTrack.onended = () => stopRecording();
      }

      recorder.start(300);
      setStartingCapture(false);
      setIsRecording(true);
      setRecordingMode('live');
      setElapsedSec(0);
      const startedAt = Date.now();
      timerRef.current = window.setInterval(() => {
        setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
      }, 250);
    } catch (err) {
      setStartingCapture(false);
      stopAllStreams();
      const raw = err instanceof Error ? err.message : String(err);
      const low = raw.toLowerCase();
      if (
        captureSource === 'screen' &&
        (low.includes('permission') ||
          low.includes('disallowed') ||
          low.includes('policy') ||
          low.includes('notallowed') ||
          raw === 'SCREEN_UNSUPPORTED')
      ) {
        setErrorMsg(
          'Trình duyệt chặn tính năng Quay màn hình khi mở trong khung xem trước AI Studio. Thầy/cô hãy chọn "Xuất Video Slide 1080p" (chạy ngay tại đây) hoặc sao chép link ứng dụng mở ở tab trình duyệt riêng bên ngoài để quay màn hình.'
        );
      } else if (captureSource === 'camera') {
        setErrorMsg(
          `Không thể mở Camera (${raw}). Vui lòng bấm cho phép quyền Camera/Micro trên thanh địa chỉ trình duyệt, hoặc chuyển sang tab "1. Tạo Video Slide 1080p" để quay ngay không cần Camera.`
        );
      } else {
        setErrorMsg(`Không thể bắt đầu quay: ${raw}`);
      }
    }
  };

  const startSlideVideoRecording = async () => {
    setErrorMsg(null);
    setStatusMsg(null);
    if (!slideCanvasRef.current) return;
    if (typeof MediaRecorder === 'undefined' || !slideCanvasRef.current.captureStream) {
      setErrorMsg('Trình duyệt này chưa hỗ trợ ghi video từ khung hình. Hãy tải bộ 7 ảnh PNG Full HD để ghép trên CapCut.');
      return;
    }

    setStartingCapture(true);
    if (recordedUrl) {
      URL.revokeObjectURL(recordedUrl);
      setRecordedUrl(null);
    }

    try {
      setSelectedSlideIdx(0);
      selectedSlideIdxRef.current = 0;
      renderSlideToCanvas(slideCanvasRef.current, VIDEO_SCENES[0], 0);

      const canvasStream = slideCanvasRef.current.captureStream(24);
      activeStreamsRef.current.push(canvasStream);

      const finalStream = new MediaStream();
      canvasStream.getVideoTracks().forEach((t) => finalStream.addTrack(t));

      let micAttached = false;
      if (includeMic && navigator.mediaDevices?.getUserMedia) {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          activeStreamsRef.current.push(micStream);
          micStream.getAudioTracks().forEach((t) => finalStream.addTrack(t));
          micAttached = true;
        } catch {
          // Continue recording clean 1080p video without mic if user denied mic
        }
      }

      const { mimeType, ext } = pickSupportedVideoMime();
      setRecordedExt(ext);
      chunksRef.current = [];

      const recorder = mimeType
        ? new MediaRecorder(finalStream, { mimeType, videoBitsPerSecond: 3_500_000 })
        : new MediaRecorder(finalStream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType || 'video/webm' });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          setRecordedUrl(url);
          setStatusMsg(
            `Đã tạo xong file Video Slide Full HD 1080p (${(blob.size / (1024 * 1024)).toFixed(1)} MB · ${formatTimer(elapsedSecRef.current)}). Bấm nút "Tải về máy" bên dưới!`
          );
        } else {
          setErrorMsg('Video quá ngắn nên chưa kịp lưu khung hình. Hãy để chạy ít nhất 2 giây rồi bấm Dừng.');
        }
      };

      recorder.start(250);
      setStartingCapture(false);
      setIsRecording(true);
      setRecordingMode('slides');
      setElapsedSec(0);
      setStatusMsg(
        micAttached
          ? 'Đang quay Video Slide 1080p + Thu giọng nói trực tiếp! Đọc xong mỗi cảnh hãy bấm "Chuyển sang Slide tiếp theo", xong bấm "Dừng & Xuất file Video".'
          : 'Đang quay Video Slide 1080p (không tiếng)! Bấm "Chuyển sang Slide tiếp theo" để đổi cảnh, xong bấm "Dừng & Xuất file Video".'
      );

      const startedAt = Date.now();
      timerRef.current = window.setInterval(() => {
        setElapsedSec(Math.floor((Date.now() - startedAt) / 1000));
      }, 250);

      // Continuous canvas redraw pump (8fps repaint -> 24fps stream) guarantees non-frozen frames in Chrome/Edge
      canvasPumpRef.current = window.setInterval(() => {
        if (!slideCanvasRef.current) return;
        const secNow = (Date.now() - startedAt) / 1000;
        renderSlideToCanvas(
          slideCanvasRef.current,
          VIDEO_SCENES[selectedSlideIdxRef.current],
          secNow / TOTAL_TARGET_SEC
        );
      }, 125);
    } catch (err) {
      setStartingCapture(false);
      stopAllStreams();
      setErrorMsg(
        err instanceof Error ? err.message : 'Không thể xuất file Video Slide trên trình duyệt này.'
      );
    }
  };

  const downloadSlidePng = (scene: VideoScene) => {
    const tempCanvas = document.createElement('canvas');
    renderSlideToCanvas(tempCanvas, scene);
    const link = document.createElement('a');
    link.href = tempCanvas.toDataURL('image/png');
    link.download = `PHY_ENGLISH_Slide_0${scene.id}${scene.isAiDisclosure ? '_Ke_Khai_AI_5s' : ''}_1080p.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const downloadAllSlidesPng = () => {
    VIDEO_SCENES.forEach((scene, i) => {
      window.setTimeout(() => downloadSlidePng(scene), i * 260);
    });
    setStatusMsg('Đang tải bộ 7 ảnh PNG Full HD 1920×1080 (bao gồm Slide Kê khai AI 5 giây cuối) để thả thẳng vào CapCut.');
  };

  const downloadRecordedVideo = () => {
    if (!recordedUrl) return;
    const link = document.createElement('a');
    link.href = recordedUrl;
    link.download = `PHY_ENGLISH_Video_Vong_Quoc_Gia_${recordingMode === 'slides' ? 'Slide1080p' : 'QuayTrucTiep'}.${recordedExt}`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const activeSlide = VIDEO_SCENES[selectedSlideIdx];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-xs sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="Xưởng quay Video 3 phút Vòng Quốc gia"
    >
      <div className="flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#111827]">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-[#0F2342] px-5 py-4 text-white dark:border-slate-800">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300">
              <Film className="h-3.5 w-3.5" />
              <span>SV_STARTUP IX · Phụ lục 02 · Tối đa 03 phút (1080p)</span>
            </p>
            <h2 className="mt-0.5 text-base font-bold sm:text-lg">
              Xưởng quay Video Vòng Quốc gia &amp; Bộ khung hình Full HD
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setStatusMsg('Đang tải Kịch bản Video 3 phút (.docx)...');
                void downloadProtectedExport(
                  '/api/export/video-script-docx',
                  'Kich_Ban_Video_3_Phut_Phu_Luc_02_PHY_ENGLISH.docx',
                  'Kịch bản Video 3 phút'
                ).catch((err) => {
                  setErrorMsg(err instanceof Error ? err.message : 'Không thể tải Kịch bản Video.');
                });
              }}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-bold text-[#0F2342] transition-colors hover:bg-amber-300"
            >
              <FileDown className="h-4 w-4" />
              <span>Tải Kịch bản Word (.docx)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                stopRecording();
                onClose();
              }}
              className="rounded-lg p-2 text-slate-300 hover:bg-white/10 hover:text-white"
              aria-label="Đóng"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Mode Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-2.5 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isRecording}
              onClick={() => {
                setActiveTab('ppt');
                setErrorMsg(null);
              }}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
                activeTab === 'ppt'
                  ? 'bg-[#164E78] text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Presentation className="h-4 w-4" />
              <span>1. Trang bìa &amp; Bộ Slide PowerPoint (8 slide)</span>
            </button>
            <button
              type="button"
              disabled={isRecording}
              onClick={() => {
                setActiveTab('solution');
                setErrorMsg(null);
              }}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
                activeTab === 'solution'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Presentation className="h-4 w-4" />
              <span>Slide Giải pháp (Tự sửa)</span>
            </button>
            <button
              type="button"
              disabled={isRecording}
              onClick={() => {
                setActiveTab('impact');
                setErrorMsg(null);
              }}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
                activeTab === 'impact'
                  ? 'bg-teal-600 text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Presentation className="h-4 w-4" />
              <span>Slide Tác động xã hội (Tự sửa)</span>
            </button>
            <button
              type="button"
              disabled={isRecording}
              onClick={() => {
                setActiveTab('slides');
                setErrorMsg(null);
              }}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
                activeTab === 'slides'
                  ? 'bg-[#164E78] text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <ImageIcon className="h-4 w-4" />
              <span>2. Khung chữ 1080p & Kê khai AI</span>
            </button>
            <button
              type="button"
              disabled={isRecording}
              onClick={() => {
                setActiveTab('recorder');
                setErrorMsg(null);
              }}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors disabled:opacity-50 ${
                activeTab === 'recorder'
                  ? 'bg-[#164E78] text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-200'
              }`}
            >
              <Video className="h-4 w-4" />
              <span>3. Quay Camera / Màn hình + Máy nhắc chữ</span>
            </button>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono-tabular">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-bold ${
                isRecording
                  ? elapsedSec > TOTAL_TARGET_SEC
                    ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300'
                    : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                  : 'bg-slate-200/70 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {isRecording && <span className="h-2 w-2 animate-pulse rounded-full bg-rose-600" />}
              {formatTimer(elapsedSec)} / {formatTimer(TOTAL_TARGET_SEC)}
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'solution' ? (
            <EditableSolutionSlide
              compact={false}
              onStatus={(msg) => {
                setErrorMsg(null);
                setStatusMsg(msg);
              }}
              onError={(msg) => setErrorMsg(msg)}
            />
          ) : activeTab === 'impact' ? (
            <EditableImpactSlide
              compact={false}
              onStatus={(msg) => {
                setErrorMsg(null);
                setStatusMsg(msg);
              }}
              onError={(msg) => setErrorMsg(msg)}
            />
          ) : activeTab === 'ppt' ? (
            <div className="space-y-6">
              {/* Featured Opening Cover Slide for live stage projection & 1080p export */}
              <PresentationCoverSlide
                onDownloadPptx={handleDownloadPptx}
                onStatus={(msg) => {
                  setErrorMsg(null);
                  setStatusMsg(msg);
                }}
                onError={(msg) => setErrorMsg(msg)}
              />

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#101827] dark:text-white">
                    Trọn bộ PowerPoint hoàn chỉnh (8 slide .pptx) &amp; 7 ảnh nền 16:9
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    File <strong>PowerPoint (.pptx) đã tích hợp sẵn Trang bìa mở đầu (Slide 1) + 6 slide nội dung + Slide Kê khai AI</strong>, hoặc tải gói 7 ảnh nền rời (.zip) để tự tùy biến.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadPptx}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-[#0F2342] shadow-sm hover:bg-amber-300"
                  >
                    <Presentation className="h-4 w-4" />
                    <span>Tải file PowerPoint sẵn 8 slide (.pptx)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setErrorMsg(null);
                      setStatusMsg('Đang tải gói ZIP chứa đủ 7 ảnh nền 16:9...');
                      void downloadProtectedExport(
                        '/api/export/ppt-images-zip',
                        'Bo_7_Anh_PowerPoint_16x9_PHY_ENGLISH.zip',
                        'Gói 7 ảnh nền PowerPoint (.zip)'
                      ).catch((err) => {
                        setErrorMsg(err instanceof Error ? err.message : 'Không thể tải gói ảnh ZIP.');
                      });
                    }}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#164E78] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#113D5E]"
                  >
                    <Download className="h-4 w-4" />
                    <span>Tải gói 7 ảnh nền (.zip)</span>
                  </button>
                </div>
              </div>

              {isInsideIframe && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
                  <span>
                    <strong>Mẹo nếu khung xem trước chặn tải:</strong> Bấm <strong>Sao chép link mở tab riêng</strong> rồi dán vào tab Chrome mới, hoặc bấm chuột phải trực tiếp lên từng ảnh bên dưới → <em>Lưu hình ảnh thành...</em>
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyExternalLink}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400 bg-white px-2.5 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    <span>{copiedLink ? 'Đã sao chép link!' : 'Sao chép link mở tab riêng'}</span>
                  </button>
                </div>
              )}

              {errorMsg && (
                <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {statusMsg && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>{statusMsg}</span>
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                {PPT_VISUAL_ASSETS.map((asset) => (
                  <div
                    key={asset.id}
                    className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#111827]"
                  >
                    <div className="relative aspect-video w-full overflow-hidden bg-[#0F2342]">
                      <img
                        src={asset.imageUrl}
                        alt={asset.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                      <span className="absolute left-3 top-3 rounded-lg bg-[#0F2342]/85 px-2.5 py-1 text-[11px] font-bold text-amber-300 backdrop-blur-xs">
                        {asset.sceneLabel}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <h4 className="text-sm font-bold text-[#101827] dark:text-white">
                          {asset.title}
                        </h4>
                        <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                          <span className="font-semibold text-[#164E78] dark:text-[#38BDF8]">Gợi ý đặt chữ PPT:</span>{' '}
                          {asset.pptTip}
                        </p>
                        <p className="mt-1.5 rounded-lg bg-slate-50 px-2.5 py-2 text-[11px] text-slate-700 dark:bg-slate-900 dark:text-slate-300">
                          <span className="font-semibold">Chữ nên chèn:</span> {asset.suggestedText}
                        </p>
                      </div>
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                        <span className="text-[11px] font-mono-tabular text-slate-500">
                          16:9 Widescreen · JPG
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setStatusMsg(`Đang tải ${asset.fileName}...`);
                            void downloadProtectedExport(
                              `/api/export/ppt-image/${asset.id}`,
                              asset.fileName,
                              asset.fileName
                            ).catch((err) => {
                              setErrorMsg(err instanceof Error ? err.message : `Không thể tải ${asset.fileName}.`);
                            });
                          }}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#0F2342] hover:bg-amber-300"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Tải ảnh này</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : activeTab === 'slides' ? (
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Left: Full HD 1920x1080 Canvas Preview + Instant Video Export */}
              <div className="space-y-4 lg:col-span-8">
                <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-[#0D213F] shadow-sm dark:border-slate-700">
                  <canvas
                    ref={slideCanvasRef}
                    width={1920}
                    height={1080}
                    className="aspect-video w-full"
                  />
                  {isRecording && recordingMode === 'slides' && (
                    <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white shadow">
                      <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
                      <span>ĐANG GHI HÌNH · {formatTimer(elapsedSec)}</span>
                    </div>
                  )}
                </div>

                {/* Primary Controls */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {!isRecording ? (
                    <button
                      type="button"
                      disabled={startingCapture}
                      onClick={startSlideVideoRecording}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-rose-700 disabled:opacity-60"
                    >
                      {startingCapture ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Play className="h-4 w-4 fill-current" />
                      )}
                      <span>
                        {startingCapture
                          ? 'Đang khởi tạo...'
                          : `Bắt đầu quay Video Slide 1080p (${includeMic ? 'kèm thu giọng nói' : 'không tiếng'})`}
                      </span>
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedSlideIdx((prev) =>
                            Math.min(VIDEO_SCENES.length - 1, prev + 1)
                          )
                        }
                        disabled={selectedSlideIdx >= VIDEO_SCENES.length - 1}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#164E78] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#123f61] disabled:opacity-50"
                      >
                        <span>Chuyển sang Slide {Math.min(VIDEO_SCENES.length, selectedSlideIdx + 2)}</span>
                        <ChevronRight className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={stopRecording}
                        className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white dark:bg-white dark:text-slate-900"
                      >
                        <Square className="h-4 w-4 fill-current" />
                        <span>Dừng &amp; Xuất file Video</span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    onClick={() => downloadSlidePng(activeSlide)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <Download className="h-4 w-4" />
                    <span>Tải ảnh PNG Slide {activeSlide.id}</span>
                  </button>

                  <button
                    type="button"
                    onClick={downloadAllSlidesPng}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
                  >
                    <ImageIcon className="h-4 w-4" />
                    <span>Tải trọn bộ 7 ảnh PNG CapCut</span>
                  </button>
                </div>

                {/* Inline Feedback right next to controls so it is never hidden */}
                {errorMsg && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{errorMsg}</span>
                  </div>
                )}
                {statusMsg && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
                    <span className="inline-flex items-center gap-2 font-medium">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      {statusMsg}
                    </span>
                    {recordedUrl && !isRecording && (
                      <button
                        type="button"
                        onClick={downloadRecordedVideo}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Tải về máy (.{recordedExt})</span>
                      </button>
                    )}
                  </div>
                )}

                {recordedUrl && !isRecording && (
                  <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/50">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-[#101827] dark:text-white">
                        File Video vừa quay xong (xem trước &amp; tải về):
                      </p>
                      <button
                        type="button"
                        onClick={downloadRecordedVideo}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#164E78] px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>Tải file Video (.{recordedExt})</span>
                      </button>
                    </div>
                    <video
                      src={recordedUrl}
                      controls
                      className="aspect-video w-full rounded-xl bg-black"
                    />
                  </div>
                )}
              </div>

              {/* Right: Slide Selector + Script for selected slide */}
              <div className="flex flex-col space-y-3 lg:col-span-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-[#101827] dark:text-white">
                    7 phân cảnh chuẩn Vòng Quốc gia
                  </p>
                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={() => setIncludeMic((v) => !v)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:text-slate-300"
                  >
                    {includeMic ? (
                      <Mic className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <MicOff className="h-3.5 w-3.5" />
                    )}
                    <span>{includeMic ? 'Thu micro: Bật' : 'Thu micro: Tắt'}</span>
                  </button>
                </div>

                <div className="space-y-1.5">
                  {VIDEO_SCENES.map((scene, idx) => (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => setSelectedSlideIdx(idx)}
                      className={`w-full rounded-xl border p-2.5 text-left text-xs transition-colors ${
                        selectedSlideIdx === idx
                          ? 'border-[#164E78] bg-[#164E78]/10 dark:border-[#38BDF8] dark:bg-[#38BDF8]/15'
                          : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900/40'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tabular text-[11px] font-bold text-[#164E78] dark:text-[#38BDF8]">
                          Slide {scene.id} · {scene.timeRange}
                        </span>
                        {scene.isAiDisclosure && (
                          <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                            BẮT BUỘC
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate font-semibold text-[#101827] dark:text-white">
                        {scene.title}
                      </p>
                    </button>
                  ))}
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/60">
                  <p className="font-bold text-[#164E78] dark:text-[#38BDF8]">
                    Lời thoại Slide {activeSlide.id} ({activeSlide.speaker}):
                  </p>
                  <p className="mt-1.5 leading-relaxed text-slate-700 dark:text-slate-200">
                    {activeSlide.script}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid gap-5 lg:grid-cols-12">
              {/* Left: Camera / Screen Controls & Preview */}
              <div className="space-y-4 lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={() => {
                      setCaptureSource('camera');
                      setErrorMsg(null);
                    }}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      captureSource === 'camera'
                        ? 'border-[#164E78] bg-[#164E78]/10 text-[#164E78] dark:border-[#38BDF8] dark:text-[#38BDF8]'
                        : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Camera className="h-4 w-4" />
                    <span>Quay Camera đọc thoại</span>
                  </button>
                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={() => {
                      setCaptureSource('screen');
                      setErrorMsg(null);
                    }}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                      captureSource === 'screen'
                        ? 'border-[#164E78] bg-[#164E78]/10 text-[#164E78] dark:border-[#38BDF8] dark:text-[#38BDF8]'
                        : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <Monitor className="h-4 w-4" />
                    <span>Quay màn hình Demo App</span>
                  </button>
                  <button
                    type="button"
                    disabled={isRecording}
                    onClick={() => setIncludeMic((v) => !v)}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                      includeMic
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300'
                        : 'border-slate-200 text-slate-500 dark:border-slate-700'
                    }`}
                  >
                    {includeMic ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                    <span>{includeMic ? 'Thu micro: Bật' : 'Thu micro: Tắt'}</span>
                  </button>
                </div>

                {captureSource === 'screen' && isInsideIframe && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200">
                    <span>
                      <strong>Lưu ý bảo mật trình duyệt:</strong> Quay màn hình chỉ chạy khi mở ứng dụng ở tab Chrome riêng bên ngoài khung xem trước AI Studio.
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyExternalLink}
                      className="inline-flex min-h-[32px] items-center gap-1.5 rounded-lg bg-amber-600 px-3 py-1 text-xs font-bold text-white hover:bg-amber-700"
                    >
                      <Copy className="h-3.5 w-3.5" />
                      <span>{copiedLink ? 'Đã sao chép link!' : 'Sao chép link mở tab riêng'}</span>
                    </button>
                  </div>
                )}

                {/* Live Video / Playback Box */}
                <div className="relative aspect-video overflow-hidden rounded-2xl border border-slate-200 bg-slate-950 dark:border-slate-800">
                  {recordedUrl && !isRecording ? (
                    <video
                      src={recordedUrl}
                      controls
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <>
                      <video
                        ref={previewVideoRef}
                        autoPlay
                        playsInline
                        muted
                        className="h-full w-full object-contain"
                      />
                      {isRecording && (
                        <div className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white shadow">
                          <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
                          <span>ĐANG QUAY · {formatTimer(elapsedSec)}</span>
                        </div>
                      )}
                      {!isRecording && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center text-slate-300">
                          {captureSource === 'screen' ? (
                            <Monitor className="h-10 w-10 text-amber-300" />
                          ) : (
                            <Camera className="h-10 w-10 text-amber-300" />
                          )}
                          <p className="mt-3 text-sm font-semibold text-white">
                            {captureSource === 'screen'
                              ? 'Quay màn hình Demo ứng dụng (16:9 Full HD)'
                              : 'Quay Camera đọc lời thoại kèm Máy nhắc chữ bên phải'}
                          </p>
                          <p className="mt-1 max-w-md text-xs text-slate-400">
                            Bấm nút đỏ bên dưới để bắt đầu. Khi bấm Dừng quay, hệ thống tự tạo file video để xem lại và tải thẳng về máy.
                          </p>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Record / Stop / Download buttons */}
                <div className="flex flex-wrap items-center gap-2.5">
                  {!isRecording ? (
                    <button
                      type="button"
                      disabled={startingCapture}
                      onClick={startLiveRecording}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition-colors hover:bg-rose-700 disabled:opacity-60"
                    >
                      {startingCapture ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Play className="h-4 w-4 fill-current" />
                      )}
                      <span>{startingCapture ? 'Đang mở thiết bị quay...' : 'Bắt đầu quay Video'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={stopRecording}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-slate-800 dark:bg-white dark:text-slate-900"
                    >
                      <Square className="h-4 w-4 fill-current" />
                      <span>Dừng quay &amp; Tạo file Video</span>
                    </button>
                  )}

                  {recordedUrl && !isRecording && (
                    <button
                      type="button"
                      onClick={downloadRecordedVideo}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#164E78] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#123f61]"
                    >
                      <Download className="h-4 w-4" />
                      <span>Tải file Video về máy (.{recordedExt})</span>
                    </button>
                  )}
                </div>

                {/* Inline Error / Status directly beneath buttons */}
                {errorMsg && (
                  <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div className="space-y-2">
                      <p>{errorMsg}</p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setActiveTab('slides');
                            setErrorMsg(null);
                          }}
                          className="rounded-lg bg-[#164E78] px-3 py-1.5 text-xs font-bold text-white"
                        >
                          Mở chế độ Tạo Video Slide 1080p ngay
                        </button>
                        <button
                          type="button"
                          onClick={handleCopyExternalLink}
                          className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-xs font-semibold text-red-800"
                        >
                          {copiedLink ? 'Đã sao chép link!' : 'Sao chép link mở tab riêng'}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                {statusMsg && (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{statusMsg}</span>
                  </div>
                )}
              </div>

              {/* Right: Live 02:50 Teleprompter */}
              <div className="flex flex-col rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/50 lg:col-span-5">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 dark:border-slate-800">
                  <p className="text-xs font-bold text-[#101827] dark:text-white">
                    Máy nhắc chữ 7 phân cảnh (Tổng 02:50)
                  </p>
                  <span className="text-[11px] font-medium text-[#164E78] dark:text-[#38BDF8]">
                    Đang ở: {currentSceneByTime.timeRange}
                  </span>
                </div>
                <div className="mt-3 max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
                  {VIDEO_SCENES.map((scene) => {
                    const isActive = isRecording && currentSceneByTime.id === scene.id;
                    return (
                      <div
                        key={scene.id}
                        className={`rounded-xl border p-3 text-xs transition-all ${
                          isActive
                            ? 'border-[#164E78] bg-white shadow-sm ring-2 ring-[#164E78]/20 dark:border-[#38BDF8] dark:bg-[#111827]'
                            : 'border-slate-200 bg-white/80 dark:border-slate-800 dark:bg-[#111827]/60'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono-tabular text-[11px] font-bold text-[#164E78] dark:text-[#38BDF8]">
                            {scene.timeRange} · {scene.speaker}
                          </span>
                          {isActive && (
                            <span className="rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              ĐANG ĐỌC
                            </span>
                          )}
                        </div>
                        <p className="mt-1 font-semibold text-[#101827] dark:text-white">
                          {scene.title}
                        </p>
                        <p className="mt-1.5 leading-relaxed text-slate-700 dark:text-slate-200">
                          {scene.script}
                        </p>
                        <p className="mt-1.5 text-[11px] italic text-slate-500 dark:text-slate-400">
                          Góc quay: {scene.cameraCue}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
