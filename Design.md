# 🎨 QuizGuard — Frontend Design System & UI/UX Specification

> **Mục đích:** Bộ tiêu chuẩn thiết kế giao diện (Design System & Layout Spec) thống nhất cho **toàn bộ 4 thành viên** phát triển Frontend (**Next.js 16 App Router + Tailwind CSS v4 + Lucide Icons**), đảm bảo mọi màn hình do TV1, TV2, TV3, TV4 xây dựng đều đồng nhất 100% về màu sắc, bố cục, trải nghiệm người dùng và chuẩn code.
>
> **Tài liệu liên quan:** [Overview.md](./Overview.md) · [docs/task-assignment.md](./docs/task-assignment.md) · [docs/upload-pipeline.md](./docs/upload-pipeline.md)

---

## 1. Triết lý thiết kế & Tinh túy chắt lọc từ các nền tảng thực tế

QuizGuard không sao chép nguyên xi một trang web nào, mà **chắt lọc điểm mạnh nhất của 6 nền tảng hàng đầu** và chuẩn hóa về một ngôn ngữ thiết kế **Sạch – Nghiêm túc – Ít xao nhãng – Trực quan dữ liệu**:

| Cụm màn hình | Nền tảng tham khảo | Tinh túy UX/UI được chắt lọc áp dụng cho QuizGuard |
|---|---|---|
| **Auth & Role-based Dashboard** | **Testportal** & **Canvas LMS** | Sidebar trái gọn gàng phân tách tuyệt đối theo vai trò (`Teacher` / `Student` / `Admin`), thẻ KPI tổng quan phía trên, thao tác chính đặt ở góc trên phải. |
| **Ngân hàng câu hỏi** | **Canvas LMS (New Quizzes – Item Bank)** | Thẻ trắng viền mảnh (`border-slate-200`), bộ lọc chip theo Tag / Độ khó / Nguồn (`AI` vs `Thủ công`), menu thao tác 3 chấm (`⋯`) kèm modal xác nhận xóa rõ ràng chống mất dữ liệu. |
| **Upload tài liệu & Duyệt câu hỏi AI** | **Azota** & **Google Forms** | Vùng kéo thả file PDF/DOCX/PPTX lớn, thanh tiến trình xử lý cục bộ + **ước tính Token**, chuyển sang giao diện **Review Split-screen** cho sửa trực tiếp câu hỏi/đáp án/giải thích/ảnh sơ đồ trước khi bấm "Lưu vào ngân hàng". |
| **Cấu hình Phòng thi & Chống gian lận** | **Testportal (Honest Respondent)** | Form chia từng card rõ ràng; cụm cấu hình chống gian lận hiển thị có điều kiện (*chọn "Cảnh báo & Khóa/Tự nộp"* mới bật ô nhập *"Số lần rời trang tối đa"*). |
| **Pre-test Lobby (Phòng chờ thi)** | **TestGorilla** & **HackerRank** | Bảng kiểm tra sẵn sàng thiết bị (*Trình duyệt Desktop · Fullscreen API · Kết nối mạng*), khung nội quy giám sát minh bạch và checkbox **Cam kết trung thực** bắt buộc tích mới mở khóa nút "Bắt đầu làm bài". |
| **Exam Room (Màn hình làm bài)** | **Exam.net** & **HackerRank** | **Distraction-free** (ẩn toàn bộ sidebar điều hướng web): Header cố định chứa đồng hồ server + trạng thái autosave/offline + bộ đếm vi phạm + nút Nộp bài; giữa là thẻ câu hỏi rộng rãi; bên phải là **Question Palette** lưới 5 cột mã hóa màu (*Đã làm / Chưa làm / Xem lại*). |
| **Monitoring Dashboard Realtime** | **Exam.net** | Bảng thí sinh cập nhật trực tiếp qua Socket.IO kèm chấm trạng thái màu; chuông/toast cảnh báo tức thì khi SV thoát fullscreen hoặc chuyển tab; thanh điều khiển nhanh toàn phòng (Mở/Đóng/+10p); click 1 dòng SV mở **Drawer trượt bên phải** xem timeline vi phạm & can thiệp (Mở khóa / Cộng giờ / Buộc nộp). |
| **Báo cáo Phổ điểm & Vi phạm** | **Quizizz** & **Testportal** | Chia 3 tab trực quan: **Tổng quan** (KPI + Histogram phổ điểm 0–10 + Câu khó nhất), **Theo câu hỏi** (thanh tỉ lệ đúng/sai xanh–đỏ từng câu), **Theo thí sinh** (bảng điểm kèm cột *Số lần vi phạm* & mức độ trung thực) + nút **Xuất Excel** cố định góc trên phải. |

---

## 2. Design Tokens (Quy chuẩn màu sắc, chữ, bo góc & icon)

> [!IMPORTANT]
> **Quy tắc bắt buộc cho cả 4 thành viên:** Không tự chế màu Hex tùy ý trong class Tailwind (`bg-[#...]`). Chỉ sử dụng đúng hệ màu `slate` + `indigo` + 4 màu ngữ nghĩa (`emerald`, `amber`, `red`, `blue`) dưới đây.

### 2.1. Bảng màu chuẩn (Color Palette)

| Vai trò | Tailwind Class | Mã Hex | Mục đích sử dụng |
|---|---|---|---|
| **Primary (Thương hiệu)** | `bg-indigo-600` · `hover:bg-indigo-700` · `text-indigo-600` | `#4F46E5` | Nút hành động chính (CTA), item sidebar đang active, vòng focus input, mã PIN |
| **Primary Soft** | `bg-indigo-50` · `border-indigo-200` · `text-indigo-700` | `#EEF2FF` | Nền đáp án đang chọn, badge thông tin chính, tag nổi bật |
| **Page Canvas (Dashboard)** | `bg-slate-50` | `#F8FAFC` | Nền trang mặc định cho toàn bộ trang Dashboard, Login, Lobby |
| **Exam Canvas (Phòng thi)** | `bg-slate-100` | `#F1F5F9` | Nền dịu mắt hơn giúp nổi bật thẻ câu hỏi trắng khi làm bài lâu |
| **Surface (Card / Modal)** | `bg-white` + `border-slate-200` | `#FFFFFF` | Mọi card nội dung, bảng dữ liệu, sidebar, header, modal |
| **Projector Dark (Chiếu PIN)** | `bg-slate-950` + card `bg-slate-900` | `#020617` | Chỉ dùng cho màn chiếu máy chiếu `T14 (/teacher/rooms/[id]/present)` |
| **Text Chính** | `text-slate-900` | `#0F172A` | Tiêu đề trang, nội dung câu hỏi, giá trị KPI |
| **Text Phụ** | `text-slate-600` · `text-slate-500` | `#475569` | Mô tả phụ, label nhỏ, thời gian, metadata |
| **Success (Thành công / Mở)** | `emerald-600` / nền `emerald-50` / viền `emerald-200` | `#059669` | Phòng `Đang mở`, câu `Đã làm`, trạng thái `Đã lưu`, SV `Đang làm` |
| **Warning (Cảnh báo / Chờ)** | `amber-600` / nền `amber-50` / viền `amber-200` | `#D97706` | Câu `Đánh dấu xem lại`, đồng hồ `< 5 phút`, tài khoản `pending`, offline |
| **Danger (Lỗi / Vi phạm)** | `red-600` / nền `red-50` / viền `red-200` | `#DC2626` | Vi phạm gian lận, bài `Bị khóa`, đồng hồ `< 1 phút`, nút Xóa / Đóng phòng |
| **Info (Lịch trình / AI)** | `blue-600` / nền `blue-50` / viền `blue-200` | `#2563EB` | Phòng `Đã lên lịch`, tiến trình AI đang xử lý |

### 2.2. Typography (Kiểu chữ & Phân cấp)

- **Font chính:** `Geist` (`font-sans`, đã cấu hình sẵn ở `app/layout.tsx`).
- **Font số liệu / mã:** `Geist Mono` (`font-mono`) — **bắt buộc dùng** cho: Mã PIN 6 số, Đồng hồ đếm ngược, MSSV, Mã lớp, Timestamp log vi phạm.

| Cấp độ | Tailwind Classes | Ví dụ áp dụng |
|---|---|---|
| **Page Title (H1)** | `text-2xl font-bold text-slate-900 tracking-tight` | "Quản lý Phòng thi PIN", "Ngân hàng câu hỏi" |
| **Section Title (H2)** | `text-base lg:text-lg font-bold text-slate-900` | Tiêu đề card, tiêu đề từng bước cấu hình |
| **Question Text** | `text-base lg:text-lg font-medium text-slate-900 leading-relaxed` | Nội dung câu hỏi trong phòng thi |
| **Body Text** | `text-sm text-slate-700 leading-relaxed` | Nội dung bảng, mô tả, phương án trả lời |
| **Label / Form Field** | `text-sm font-medium text-slate-700 mb-1` | Nhãn trên ô input |
| **Caption / Meta** | `text-xs text-slate-500` | Ngày tạo, số câu đã làm, chú thích nhỏ |
| **KPI Number** | `text-3xl font-extrabold text-slate-900 tabular-nums` | Điểm trung bình `7.85`, số thí sinh `42` |

### 2.3. Spacing, Border Radius, Shadow & Icons

- **Thư viện Icon duy nhất:** `lucide-react` (không dùng FontAwesome hay emoji làm icon nút bấm).
  - Trong Button / Badge / Table: `w-4 h-4`
  - Trong Sidebar / Header / Section Header: `w-5 h-5`
  - Trong KPI Card / Empty State: `w-6 h-6` đến `w-10 h-10`
- **Bo góc (Radius):**
  - Card, Modal, Panel lớn: `rounded-2xl` (`16px`)
  - Button, Input, Select, Alert Banner: `rounded-xl` (`12px`)
  - Question Palette ô số, Tag, Filter chip: `rounded-lg` (`8px`)
  - Status Badge, Avatar: `rounded-full`
- **Đổ bóng (Elevation):**
  - Card thường: `shadow-sm border border-slate-200` (ưu tiên đường viền mảnh rõ nét thay vì bóng đậm).
  - Modal / Drawer nổi: `shadow-xl` kèm nền mờ `bg-slate-900/50`.
- **Khoảng cách nội bộ (Padding):**
  - Trang Dashboard: `p-6 lg:p-8` bên trong `max-w-7xl mx-auto space-y-6`.
  - Card chuẩn: `p-5` hoặc `p-6`.

---

## 3. Bốn Kiến trúc Layout chuẩn (App Shells)

Toàn bộ các route trong Next.js App Router phải thuộc đúng **1 trong 4 khung Layout** sau:

### 3.1. `AuthShell` — Dành cho `/login`, `/register`, `/join`, `/exam/[roomId]/submitted`
```text
┌───────────────────────────────────────────────────────────┐
│  bg-slate-50 · min-h-screen · flex items-center justify-center p-4
│                                                           │
│              ┌─────────────────────────────┐              │
│              │  [Logo ShieldCheck] QuizGuard│              │
│              │  max-w-md w-full bg-white   │              │
│              │  rounded-2xl border p-8     │              │
│              └─────────────────────────────┘              │
└───────────────────────────────────────────────────────────┘
```

### 3.2. `DashboardShell` — Dành cho `/teacher/*`, `/student/*`, `/admin/*` (TV3 xây khung chung)
```text
┌───────────────┬───────────────────────────────────────────┐
│ Sidebar cố định│ Top Header (h-16 bg-white border-b)       │
│ w-64 bg-white │ [Breadcrumb / Page Title]  [Avatar + Role]│
│ border-r      ├───────────────────────────────────────────┤
│               │ Main Content (bg-slate-50 p-6 lg:p-8)     │
│ [Logo]        │ max-w-7xl mx-auto                         │
│               │                                           │
│ • Dashboard   │  ┌─────────┐ ┌─────────┐ ┌─────────┐     │
│ • Lớp học     │  │ KPI 1   │ │ KPI 2   │ │ KPI 3   │     │
│ • Ngân hàng   │  └─────────┘ └─────────┘ └─────────┘     │
│ • Sinh đề AI  │  ┌───────────────────────────────────┐    │
│ • Đề thi      │  │ Table / Card Content              │    │
│ • Phòng thi   │  └───────────────────────────────────┘    │
│               │                                           │
│ [Đăng xuất]   │                                           │
└───────────────┴───────────────────────────────────────────┘
```
- **Mobile (`< lg`):** Sidebar tự thu thành nút Hamburger mở Drawer trượt từ trái.
- **Menu theo từng vai trò (tách biệt tuyệt đối như Testportal):**
  - **Teacher:** `Dashboard (/teacher)` · `Lớp học (/teacher/classes)` · `Ngân hàng câu hỏi (/teacher/questions)` · `Sinh đề AI (/teacher/ai-generate)` · `Đề thi (/teacher/exams)` · `Phòng thi (/teacher/rooms)`
  - **Student:** `Dashboard (/student)` · `Vào phòng bằng PIN (/join)` · `Lớp học (/student/classes)` · `Lịch sử thi (/student/history)`
  - **Admin:** `Tổng quan (/admin)` · `Quản lý người dùng (/admin/users)` · `Duyệt giảng viên (/admin/teacher-requests)`

### 3.3. `ExamShell` — Distraction-Free cho `/exam/[roomId]/attempt` (TV1 + TV4)
- **Không có Sidebar**, không có menu điều hướng rời trang, không có footer quảng cáo (chuẩn Exam.net).
- Chỉ gồm **Sticky Header (`h-16`)** + lưới **12 cột** (`lg:col-span-8` Thẻ câu hỏi + `lg:col-span-4` Question Palette bên phải).

### 3.4. `ProjectorShell` — Dark Mode độ tương phản cao cho `/teacher/rooms/[id]/present` (TV1)
- Nền `bg-slate-950`, chữ trắng, mã PIN `text-7xl sm:text-8xl font-mono text-indigo-400`, khung QR trắng lớn `260×260px` để sinh viên ngồi cuối giảng đường vẫn quét và đọc rõ.

---

## 4. Thư viện UI Components chuẩn (`frontend/components/ui/` — TV4 xây dựng)

Mọi thành viên ưu tiên import từ `@/components/ui/*` (khi chưa merge thì dùng đúng class Tailwind dưới đây để khớp 100%):

### 4.1. Button (`5 variants`)
| Variant | Tailwind Class chuẩn | Khi nào dùng |
|---|---|---|
| **Primary** | `bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl px-4 py-2.5 text-sm disabled:opacity-50 transition` | Lưu, Tạo mới, Bắt đầu thi, Nộp bài |
| **Secondary** | `bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-medium rounded-xl px-4 py-2.5 text-sm transition` | Hủy, Làm mới, Quay lại, Xem trước |
| **Success** | `bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl px-4 py-2.5 text-sm transition` | Mở phòng ngay, Duyệt câu hỏi, Duyệt GV |
| **Danger** | `bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl px-4 py-2.5 text-sm transition` | Xóa, Đóng phòng sớm, Buộc nộp bài, Khóa tài khoản |
| **Ghost / Soft** | `bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-semibold rounded-xl px-3.5 py-2 text-xs` | Nút hành động phụ trong hàng bảng (Giám sát, Sao chép PIN) |

### 4.2. Input / Select / Textarea
```text
w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900
placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500
disabled:bg-slate-100 disabled:text-slate-500
```
- Lỗi validation dưới input: `text-xs text-red-600 mt-1` + đổi viền input thành `border-red-400 focus:ring-red-500`.

### 4.3. Bảng màu Status Badge cố định toàn dự án (`rounded-full border px-2.5 py-0.5 text-xs font-semibold`)

| Nhóm | Trạng thái | Nhãn tiếng Việt | Class màu cố định |
|---|---|---|---|
| **Room** | `draft` | Nháp | `bg-slate-100 text-slate-700 border-slate-200` |
| **Room** | `scheduled` | Đã lên lịch | `bg-blue-50 text-blue-700 border-blue-200` |
| **Room** | `open` | Đang mở | `bg-emerald-50 text-emerald-700 border-emerald-200` |
| **Room** | `closed` | Đã đóng | `bg-amber-50 text-amber-700 border-amber-200` |
| **Room** | `published` | Đã công bố điểm | `bg-indigo-50 text-indigo-700 border-indigo-200` |
| **Attempt** | `in_progress` | Đang làm bài | `bg-emerald-50 text-emerald-700 border-emerald-200` |
| **Attempt** | `locked` | Bị khóa (vi phạm) | `bg-red-50 text-red-700 border-red-200` |
| **Attempt** | `submitted` / `auto_submitted` | Đã nộp / Tự nộp | `bg-indigo-50 text-indigo-700 border-indigo-200` |
| **Connection** | `disconnected` | Mất kết nối | `bg-slate-100 text-slate-600 border-slate-300` |
| **Difficulty** | `easy` / `medium` / `hard` | Dễ / TB / Khó | `emerald` / `amber` / `red` (soft badge) |
| **User** | `active` / `pending` / `locked` | Hoạt động / Chờ duyệt / Đã khóa | `emerald` / `amber` / `red` |

---

## 5. Đặc tả Layout & Wireframe chi tiết theo từng cụm màn hình

### 5.1. Ngân hàng câu hỏi (`/teacher/questions` — TV2 · Chuẩn Canvas Item Bank)
```text
┌─────────────────────────────────────────────────────────────────────┐
│ Ngân hàng câu hỏi (128 câu)             [🤖 Sinh bằng AI] [+ Thêm câu]│
├─────────────────────────────────────────────────────────────────────┤
│ [🔍 Tìm nội dung...] [Tag ▼] [Độ khó ▼] [Nguồn: Tất cả/AI/Tay ▼]    │
├─────────────────────────────────────────────────────────────────────┤
│ ☐ | Nội dung câu hỏi & Tag              | Loại   | Độ khó | Nguồn| ⋯│
│ ☐ | Phương thức nào của Fetch API...    | 1 ĐA   | [Dễ]   | [Tay]| ⋯│
│   | #Web API  [🖼️ Có ảnh sơ đồ]         |        |        |      |  │
│ ☐ | Dựa vào sơ đồ luồng JWT ở Hình 3... | Nhiều  | [TB]   | [AI] | ⋯│
├─────────────────────────────────────────────────────────────────────┤
│ Hiển thị 1–20 / 128 câu                         [<] [1] [2] [3] [>] │
└─────────────────────────────────────────────────────────────────────┘
```
- **Điểm UX bắt buộc:**
  - Nếu câu hỏi có `imageUrl`, hiện badge nhỏ `[🖼️ Có hình]` và cho click xem ảnh phóng to.
  - Modal Thêm/Sửa câu hỏi (`T05`) cho chọn loại `Một đáp án` (radio) hoặc `Nhiều đáp án` (checkbox), nút `+ Thêm phương án` (2–6 phương án), ô nhập Giải thích và nhập nhiều Tag dạng chip.

---

### 5.2. Upload tài liệu & Duyệt câu hỏi AI (`/teacher/ai-generate` → `/review` — TV2 · Chuẩn Azota + Pipeline Token)
Thiết kế dạng **Wizard 3 bước** có thanh Stepper trên cùng (`1. Tải tài liệu & Cấu hình` → `2. AI đang xử lý` → `3. Duyệt & Lưu`):

- **Bước 1 (`/teacher/ai-generate` — Split 2 cột `lg:grid-cols-12`):**
  - **Cột trái (`7 cột`):** Vùng kéo thả lớn (`border-2 border-dashed border-slate-300 rounded-2xl`) nhận PDF/DOCX/PPTX **không giới hạn dung lượng** (hoặc tab *Dán văn bản*). Khi chọn file xong, Web Worker chạy ngầm hiện thanh tiến trình `Đang đọc trang 45/120...`, sau đó hiện **Hộp Xem trước Gói tri thức**:
    - Số trang · Số từ · Số ảnh sơ đồ giữ lại (đã lọc ảnh rác) · **Ước tính Token** (ví dụ `~28.000 tokens`).
    - Input chọn khoảng trang: `Từ trang [ 10 ] đến trang [ 45 ]` (mặc định chọn toàn bộ, kèm gợi ý khoanh đúng chương để tiết kiệm token).
  - **Cột phải (`5 cột`):** Form cấu hình: Số câu (`5–50`), Độ khó (`Dễ / TB / Khó / Trộn`), Loại câu (`1 đáp án / Nhiều đáp án / Trộn`), Ngôn ngữ (`Tiếng Việt / English`), Tag gắn sẵn → Nút CTA lớn `🤖 Bắt đầu sinh câu hỏi`.

- **Bước 2 (`/teacher/ai-generate/[jobId]`):**
  - Card căn giữa hiện tiến độ realtime qua Socket `ai:progress` (`Đang xử lý đoạn 3/5 — 60%`), dòng thông báo *"Bạn có thể đóng tab này, hệ thống vẫn tiếp tục xử lý nền"*.

- **Bước 3 (`/teacher/ai-generate/[jobId]/review` — Chuẩn Azota Review Editor):**
  - Sticky bar trên cùng: `Đã chọn 18/20 câu` · nút `Chọn tất cả` · nút xanh `✅ Lưu 18 câu vào Ngân hàng`.
  - Danh sách thẻ câu hỏi nháp: mỗi thẻ hiển thị **số trang nguồn (`Trang 14`)**, **ảnh sơ đồ đính kèm** (nếu có `imageUrl`), nội dung câu & 4 đáp án **cho sửa trực tiếp inline**, nút `🔄 Sinh lại câu này` (`regenerate`) và nút `🗑️ Bỏ qua`.
  - Nếu `AI_JOB.status === 'partial'`, hiện banner vàng trên đầu: *"Một số đoạn gặp lỗi khi sinh, bạn vẫn có thể duyệt và lưu các câu hỏi hợp lệ bên dưới."*

---

### 5.3. Trình tạo Đề thi (`/teacher/exams/new` — TV3 · Split 2 cột)
- **Tab chuyển chế độ:** `Chọn thủ công` | `Sinh ngẫu nhiên theo ma trận`.
- **Chế độ thủ công (`lg:grid-cols-12`):**
  - **Bên trái (`7 cột`):** Danh sách câu hỏi `approved` từ ngân hàng (ô tìm kiếm, lọc Tag/Độ khó, nút `+ Thêm vào đề`). Câu nào đã thêm rồi đổi nút thành `✓ Đã thêm`.
  - **Bên phải (`5 cột` — Sticky):** Thông tin đề (Tên đề, Mô tả), danh sách các câu đã chọn (có nút lên/xuống `↑ ↓`, ô nhập điểm từng câu, nút xóa `×`), tổng kết chân card: `Tổng: 20 câu · 10.0 điểm` + nút `👁️ Xem trước` và `💾 Lưu đề thi`.
- **Chế độ Ma trận ngẫu nhiên:** Bảng thêm từng dòng điều kiện `[Tag] × [Độ khó] × [Số câu] × [Điểm/câu]` (hiện ngay số câu khả dụng trong ngân hàng, ví dụ `còn 12 câu`) → bấm `Tạo đề tự động`.

---

### 5.4. Phòng chờ Pre-test Lobby (`/exam/[roomId]/lobby` — TV1 · Chuẩn TestGorilla / HackerRank)
- **Header màu `bg-indigo-600`:** Tên phòng thi, tên Giảng viên, thời lượng, số câu hỏi.
- **Khối Kiểm tra điều kiện (System Check):** Cảnh báo rõ nếu trình duyệt không hỗ trợ Fullscreen API (iOS Safari / mobile) và khuyến nghị dùng Chrome/Edge trên laptop.
- **Khối Nội quy giám sát (Honest Respondent Notice):** Liệt kê minh bạch các quy tắc phòng đang bật (`Bắt buộc Fullscreen`, `Phát hiện chuyển tab`, `Chặn copy/paste`, `Tối đa N vi phạm → hành động khi vượt ngưỡng`).
- **Cam kết trung thực:** Checkbox *"Tôi đã đọc kỹ nội quy..."* bắt buộc tích mới bật nút **`Bắt đầu làm bài`** (tự kích hoạt `requestFullscreen()` khi bấm).

---

### 5.5. Màn hình Làm bài thi (`/exam/[roomId]/attempt` — TV1 + TV4 · Chuẩn Exam.net + HackerRank)
```text
┌─────────────────────────────────────────────────────────────────────────┐
│ [Tên phòng] · ☁️ Đã lưu tự động   │ [⏱️ 14:32] │ [⚠️ 0/3] │ [📤 Nộp bài]│
├──────────────────────────────────────────────────┬──────────────────────┤
│ Câu 3 / 20 · [Chọn 1 đáp án] (0.5đ)   [🚩 Xem lại]│ Danh sách câu (8/20) │
│ ──────────────────────────────────────────────── │ [1✓][2✓][3●][4 ][5 ] │
│ Nội dung câu hỏi hiển thị rộng rãi, rõ ràng...   │ [6✓][7⚑][8 ][9 ][10] │
│ [Ảnh sơ đồ minh họa nếu có - max-h-80]           │ ...                  │
│                                                  │                      │
│ ┌──────────────────────────────────────────────┐ │ Chú thích:           │
│ │ [A] Phương án A                              │ │ 🟩 Đã làm            │
│ └──────────────────────────────────────────────┘ │ 🟨 Đánh dấu xem lại  │
│ ┌──────────────────────────────────────────────┐ │ ⬜ Chưa làm          │
│ │ [B] Phương án B (đang chọn - bg-indigo-50)   │ │                      │
│ └──────────────────────────────────────────────┘ │                      │
│ [← Câu trước]                      [Câu tiếp →]  │                      │
└──────────────────────────────────────────────────┴──────────────────────┘
```
- **Ngưỡng màu đồng hồ (`useServerTimer`):**
  - Bình thường: `bg-slate-50 text-slate-900 border-slate-200`
  - Còn $\le 5$ phút: `bg-amber-50 text-amber-700 border-amber-300`
  - Còn $\le 1$ phút: `bg-red-50 text-red-700 border-red-300 animate-pulse`
- **Overlay Vi phạm (TV4 – chuẩn Testportal):**
  - **Modal Cảnh báo (`U05`):** Khi vi phạm `< maxViolations`, hiện modal nền đỏ nhạt `Cảnh báo vi phạm (2/3 lần)` ghi rõ lý do (*Chuyển tab / Thoát toàn màn hình*), kèm nút **`Quay lại chế độ Toàn màn hình & Tiếp tục`** (bắt buộc bấm mới đóng modal).
  - **Màn Khóa bài (`status === 'locked'`):** Banner đỏ toàn chiều rộng + vô hiệu hóa chọn đáp án, hiện thông báo chờ giám thị mở khóa.

---

### 5.6. Dashboard Giám sát Realtime (`/teacher/rooms/[id]/monitor` — TV4 · Chuẩn Exam.net)
```text
┌─────────────────────────────────────────────────────────────────────────┐
│ Giám sát: Kiểm tra 15p · PIN 482913   [+10 phút] [📢 Nhắc lớp] [🔒 Đóng]│
├─────────────────────────────────────────────────────────────────────────┤
│ [👥 Tổng: 45]  [🟢 Đang làm: 32]  [✅ Đã nộp: 10]  [🚨 Vi phạm >0: 3]   │
├─────────────────────────────────────────────────────────────────────────┤
│ [🔍 Tìm tên/MSSV] [Lọc: Tất cả | Có vi phạm | Mất kết nối | Bị khóa]    │
│ ─────────────────────────────────────────────────────────────────────── │
│ SV / MSSV       | Trạng thái    | Tiến độ  | Vi phạm | Lần cuối | Thao tác│
│ Trần Thị Mai    | 🟢 Đang làm   | 14/20    | 0/3     | —        | [Xem]  │
│ Lê Hoàng Nam ⚠️ | 🔴 Bị khóa    | 08/20    | 3/3 🔴  | Tab 14s  | [Mở khóa]│
│ Phạm Minh Đức   | ⚪ Mất kết nối| 11/20    | 1/3 🟡  | Blur 3s  | [Xem]  │
└─────────────────────────────────────────────────────────────────────────┘
```
- **Hiệu ứng Realtime (Socket.IO):**
  - Khi nhận `monitor:violation`: Dòng của sinh viên đó nhấp nháy nền `bg-red-100` trong 3 giây + nổi **Toast cảnh báo** ở góc trên phải (`⚠️ Lê Hoàng Nam vừa chuyển tab 14 giây (3/3)`).
  - Khi click vào 1 dòng sinh viên → mở **Slide-over Drawer bên phải (`w-full max-w-md`)** (`T16`):
    - Hiển thị **Timeline vi phạm** theo mốc thời gian (`14:05:12 · TAB_HIDDEN · Rời trang 14s · Câu #8 · [Nghiêm trọng]`).
    - 3 nút can thiệp trực tiếp: `🔓 Mở khóa bài` (`unlock`), `⏱️ Cộng +5 phút` (`extend`), `⏹️ Buộc nộp bài` (`force-submit` – có modal xác nhận).

---

### 5.7. Báo cáo Kết quả & Phổ điểm (`/teacher/rooms/[id]/results` — TV4 · Chuẩn Quizizz + Testportal)
- **Header:** Tên phòng thi, thời gian thi + nút xanh lá nổi bật **`📥 Xuất Excel (.xlsx)`** ở góc trên phải.
- **3 Tab dữ liệu rõ ràng:**
  1. **Tab `Tổng quan`:**
     - Hàng 5 thẻ KPI: `Điểm trung bình` · `Trung vị` · `Cao nhất / Thấp nhất` · `Tỉ lệ đạt (≥ 5.0)` · `Số bài có vi phạm`.
     - **Biểu đồ cột Histogram Phổ điểm** (10 khoảng: `0–1`, `1–2`, …, `9–10`, cột màu `indigo-500`, trục Y là số lượng SV).
     - Thẻ nổi bật **"Top 3 câu hỏi khó nhất"** (tỉ lệ đúng thấp nhất để giảng viên chữa bài ngay trên lớp).
  2. **Tab `Bảng điểm thí sinh`:**
     - Bảng có tìm kiếm & sắp xếp theo Điểm / Số vi phạm: `MSSV | Họ tên | Điểm (/10) | Số câu đúng | Thời gian làm | Vi phạm | Trạng thái | Chi tiết`.
     - Click `Chi tiết` → xem toàn bộ bài làm & timeline vi phạm của thí sinh đó (`T18`).
  3. **Tab `Phân tích câu hỏi`:**
     - Danh sách từng câu hỏi kèm thanh progress tỉ lệ làm đúng (xanh `≥ 70%`, vàng `40–69%`, đỏ `< 40%`) và biểu đồ thanh ngang phân bố tỉ lệ SV chọn từng đáp án `A / B / C / D`.

---

## 6. Quy chuẩn Trạng thái UI & Micro-interactions

Mọi trang có gọi API **bắt buộc** xử lý đủ 4 trạng thái sau (không để màn hình trắng trơn):

1. **Loading State:** Dùng khung Skeleton (`animate-pulse bg-slate-200 rounded-xl`) hoặc spinner `Loader2` của `lucide-react` kèm chữ mô tả ngắn (`Đang tải danh sách phòng thi...`).
2. **Empty State:** Card trắng viền mảnh, icon `w-10 h-10 text-slate-300`, tiêu đề rõ ràng + 1 nút CTA để tạo mới ngay.
3. **Error State:** Banner đỏ `bg-red-50 border border-red-200 text-red-700 rounded-xl p-4` luôn lấy chuỗi lỗi qua `getApiErrorMessage(err)` từ `@/lib/api`.
4. **Hành động nguy hiểm (Xóa, Đóng phòng, Buộc nộp, Nộp bài):** **Luôn có Modal xác nhận**, nút đang gửi phải bật `disabled` và đổi chữ sang `Đang xử lý...` để chống bấm đúp.

---

## 7. Quy chuẩn Responsive & Accessibility

- **Ưu tiên Desktop/Laptop (`1280px` – `1440px`):** Làm bài thi và giám sát realtime tối ưu cho màn hình máy tính.
- **Tablet & Mobile (`< 1024px`):**
  - Mọi lưới 2 cột (`lg:grid-cols-12`) tự xếp dọc thành 1 cột (`grid-cols-1`).
  - Mọi bảng dữ liệu dài bọc trong `<div className="overflow-x-auto">` để không vỡ trang.
  - Ở phòng chờ thi (`U03`), nếu phát hiện màn hình nhỏ hoặc không hỗ trợ Fullscreen API, hiện cảnh báo khuyến nghị chuyển sang laptop.
- **Độ tương phản & Focus:** Mọi nút/input có `focus:ring-2 focus:ring-indigo-500`; chữ đáp án đạt tỷ lệ tương phản $\ge 4.5:1$ (`text-slate-800` trên `bg-white`).

---

## 8. Checklist Review Giao diện trước khi mở Pull Request

Mỗi thành viên tự kiểm tra 6 mục sau trước khi đẩy nhánh FE lên GitHub:
- [ ] Đúng hệ màu `slate` + `indigo` + 4 màu ngữ nghĩa, không hardcode màu lạ.
- [ ] Dùng icon `lucide-react`, dùng `font-mono` cho PIN / Timer / MSSV / Timestamp.
- [ ] Gọi API thông qua `apiGet`/`apiPost`/`apiPut`/`apiPatch`/`apiDelete` và `ENDPOINTS` trong `frontend/services/endpoints.ts`.
- [ ] Đã xử lý đủ 4 trạng thái: Loading, Empty, Error (`getApiErrorMessage`), Confirm Modal.
- [ ] Không sửa các file layout/component ngoài vùng sở hữu ghi trong [docs/task-assignment.md](./docs/task-assignment.md).
- [ ] Chạy `npm run lint` và `npx tsc --noEmit` trong `frontend/` đạt **0 lỗi, 0 cảnh báo**.
