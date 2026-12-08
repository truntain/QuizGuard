# 📋 Phân công Công việc & Lộ trình Triển khai (Nhóm 4 Thành viên)

> Tài liệu điều phối công việc cho dự án **QuizGuard** (IT4409 – SOICT, HUST).  
> Tham chiếu kỹ thuật bắt buộc:
> - Kiến trúc, ERD, REST API, Socket Events & Quy tắc nghiệp vụ (`BR-01` → `BR-13`): **[Overview.md](../Overview.md)**
> - Quy chuẩn Thiết kế Giao diện, Màu sắc, Component & Layout Frontend: **[Design.md](../Design.md)**
> - Cài đặt PostgreSQL & Prisma đồng bộ cho cả nhóm: **[database-setup.md](./database-setup.md)**
> - Thiết kế chi tiết Upload tài liệu nặng & Tối ưu Token AI: **[upload-pipeline.md](./upload-pipeline.md)**

---

## 🗺️ Tổng quan 4 giai đoạn triển khai

```mermaid
flowchart LR
    P0["Giai đoạn 0 ✅<br>Nền tảng & DB<br>(Đã xong trên main)"] --> P1["Giai đoạn 1<br>Auth, RBAC & Layout<br>(Chốt khung chung)"]
    P1 --> P2["Giai đoạn 2 & 3<br>4 nhánh song song<br>(MVP + Proctoring + AI)"]
    P2 --> P4["Giai đoạn 4<br>Tích hợp, Bảo mật,<br>Test tải & Deploy"]
```

| Thành viên | Vai trò chính | Nhánh Giai đoạn 1 | Nhánh Giai đoạn 2 & 3 |
|---|---|---|---|
| **TV1** | Trưởng nhóm · Auth BE, Phòng thi PIN, Làm bài & Chấm điểm | `feat/auth-be` | `feat/rooms-attempts` |
| **TV2** | Users/Admin BE, Ngân hàng câu hỏi & Sinh đề AI | `feat/users-admin-be` | `feat/questions-ai` |
| **TV3** | Auth/Layout FE, Trình tạo Đề thi & Lớp học | `feat/auth-layouts-fe` | `feat/exams-classes` |
| **TV4** | UI Kit/Admin FE, Chống gian lận, Giám sát Realtime & Phổ điểm | `feat/ui-kit-admin-fe` | `feat/proctor-reports` |

---

## ✅ Giai đoạn 0: Hạ tầng nền tảng (ĐÃ HOÀN THÀNH)

Đã đẩy sẵn trên nhánh `main` (Next.js `:3000`, NestJS `:3001/api`, Prisma ORM với 14 bảng PostgreSQL, Axios interceptor & Zustand store).

**Việc bắt buộc của cả 4 thành viên trước khi code:**
- [ ] Kéo code mới nhất: `git pull origin main`
- [ ] Làm đúng 4 bước trong **[docs/database-setup.md](./database-setup.md)** để tạo DB `quizguard`, chạy `npm run db:migrate` và `npm run db:seed` (có sẵn 4 tài khoản mẫu mật khẩu `123456`).
- [ ] Chạy thử cả 2 server (`backend` tại `http://localhost:3001/api/health`, `frontend` tại `http://localhost:3000`) không báo lỗi.

---

## 🔐 Giai đoạn 1: Xác thực, Phân quyền & Khung giao diện (2–3 ngày)

> **Mục tiêu:** Hoàn thiện đăng nhập JWT, phân quyền 3 vai trò (`student`, `teacher`, `admin`) và bộ khung Layout để Giai đoạn 2 & 3 cả 4 người code song song không bị phụ thuộc nhau.

### 👨‍💻 TV1 — Backend Auth & Guards (`feat/auth-be`)
- **Thư mục sở hữu:** `backend/src/modules/auth/`, `backend/src/common/`
- [ ] Cài `@nestjs/jwt`, `@nestjs/passport`, `passport`, `passport-jwt`, `@types/passport-jwt`.
- [ ] `POST /api/auth/register`: Hash mật khẩu bằng `bcrypt` (cost 10). Sinh viên tạo xong ở trạng thái `active`; Giảng viên mặc định `pending` chờ Admin duyệt (`BR-12`).
- [ ] `POST /api/auth/login`: Kiểm tra trạng thái tài khoản (`locked` / `pending` trả 403), trả `accessToken` (15 phút) + gắn `refreshToken` (7 ngày) vào `httpOnly cookie` (`SameSite=Lax`), lưu hash token vào bảng `refresh_tokens`.
- [ ] `POST /api/auth/refresh` & `POST /api/auth/logout`: Cấp lại access token mới / đánh dấu `revoked = true` và xóa cookie.
- [ ] Viết bộ dùng chung trong `backend/src/common/`: `JwtStrategy`, `JwtAuthGuard`, `@Roles(...)` decorator, `RolesGuard`, `@CurrentUser()` decorator.
- **Tiêu chí xong:** Đăng nhập được bằng 4 tài khoản seed; route gắn `@Roles('teacher')` chặn đúng khi SV gọi (trả `403`).

### 👨‍💻 TV2 — Backend Users & Admin (`feat/users-admin-be`)
- **Thư mục sở hữu:** `backend/src/modules/users/`, `backend/src/modules/admin/`
- [ ] `GET /api/users/me` & `PUT /api/users/me`: Xem và cập nhật họ tên, MSSV, avatar, đổi mật khẩu (kiểm tra mật khẩu cũ).
- [ ] `GET /api/admin/users?role=&status=&search=&page=&limit=`: Danh sách người dùng có lọc và phân trang (chỉ `admin`).
- [ ] `PATCH /api/admin/users/:id`: Duyệt tài khoản GV (`pending → active`), khóa/mở khóa (`locked ↔ active`), đổi vai trò.
- [ ] `GET /api/admin/stats`: Trả số lượng user theo role, số phòng thi, số lượt gọi AI.
- **Tiêu chí xong:** Admin lấy được danh sách GV `pending` và duyệt thành `active` để GV đăng nhập được.

### 👨‍💻 TV3 — Frontend Auth & App Shell (`feat/auth-layouts-fe`)
- **Thư mục sở hữu:** `frontend/components/providers/`, `frontend/app/(auth)/`, `frontend/app/(dashboard)/layout.tsx`, `frontend/app/(dashboard)/teacher/layout.tsx`, `frontend/app/(dashboard)/student/layout.tsx`
- [ ] Viết `AuthProvider` bọc root layout: Khi tải lại trang (F5), tự gọi `POST /api/auth/refresh` + `GET /api/users/me` để khôi phục phiên vào `useAuthStore`.
- [ ] Trang `/login` (S02) và `/register` (S03 — cho chọn vai trò SV / GV, hiện thông báo chờ duyệt nếu đăng ký GV).
- [ ] Component `RoleGuard` bảo vệ route theo vai trò (chưa đăng nhập đẩy về `/login`, sai vai trò đẩy sang `/403`).
- [ ] Khung Sidebar cho `/teacher/*` (Dashboard, Lớp học, Ngân hàng câu hỏi, Sinh đề AI, Đề thi, Phòng thi) và Header cho `/student/*` (Dashboard, Nhập PIN, Lịch sử thi).
- **Tiêu chí xong:** Đăng nhập bằng tài khoản `teacher@gmail.com`, `sv1@gmail.com`, `admin@gmail.com` tự chuyển đúng màn hình; bấm F5 không bị mất đăng nhập.

### 👨‍💻 TV4 — Frontend UI Kit dùng chung & Màn hình Admin (`feat/ui-kit-admin-fe`)
- **Thư mục sở hữu:** `frontend/components/ui/`, `frontend/app/page.tsx`, `frontend/app/profile/`, `frontend/app/403/`, `frontend/app/(dashboard)/admin/`
- [ ] Xây bộ UI components chuẩn Tailwind dùng chung cho cả nhóm: `Button`, `Input`, `Select`, `Modal`, `Table`, `Badge`, `Pagination`, `Toast`.
- [ ] Trang Landing `/` (S01), trang Hồ sơ cá nhân `/profile` (S05), trang lỗi `/403` (S06).
- [ ] Trang Admin `/admin/users` (A02) & `/admin/teacher-requests` (A03): Bảng người dùng, bộ lọc role/status, nút **Duyệt GV** / **Khóa** nối API của TV2.
- **Tiêu chí xong:** Cả nhóm import được component từ `@/components/ui/*`; Admin duyệt/khóa user chạy thông end-to-end.

> **🚩 Mốc chốt Giai đoạn 1:** Merge cả 4 PR vào `main` → Cả 4 thành viên chạy `git pull origin main` trước khi tạo nhánh Giai đoạn 2 & 3.

---

## 🚀 Giai đoạn 2 & 3: Các tính năng cốt lõi & Điểm nhấn (4 nhánh song song)

### 👨‍💻 TV1 — Phòng thi mã PIN, Làm bài, Đồng hồ Server & Chấm điểm
- **Nhánh Git:** `feat/rooms-attempts`
- **Thư mục sở hữu:**
  - BE: `backend/src/modules/rooms/`, `backend/src/modules/attempts/`, `backend/src/jobs/`
  - FE: `frontend/app/(dashboard)/teacher/rooms/` *(trừ `monitor/` và `results/`)*, `frontend/app/join/`, `frontend/app/exam/[roomId]/`, `frontend/hooks/useServerTimer.ts`, `frontend/hooks/useAutosave.ts`

**Checklist Backend:**
- [ ] `GET/POST/PUT /api/rooms`: Tạo phòng từ `examId` → **snapshot toàn bộ câu hỏi + đáp án vào `exam_snapshot`** (`BR-10`), sinh mã PIN 6 số duy nhất trong các phòng `scheduled | open` (`BR-01`), lưu `proctor_config`.
- [ ] `POST /api/rooms/:id/open`, `/close`, `/extend`, `/publish`: Điều khiển trạng thái phòng thi.
- [ ] `POST /api/rooms/join`: SV nhập PIN 6 số → kiểm tra trạng thái phòng & quyền thuộc lớp (nếu phòng gắn `classId`).
- [ ] `POST /api/rooms/:id/attempts`: Tạo mới hoặc trả về `Attempt` cũ nếu SV F5/vào lại (`BR-02`), tính `deadline = min(startedAt + duration, closeAt)` (`BR-03`), xáo trộn câu hỏi & đáp án theo `shuffle_seed`, **tuyệt đối loại bỏ `is_correct` trước khi trả về client** (`NFR-05`).
- [ ] `GET /api/attempts/:id`: Khôi phục đề + đáp án đã lưu + `serverNow` + `deadline`.
- [ ] `PUT /api/attempts/:id/answers` & `/bulk`: Autosave 1 câu / đồng bộ nhiều câu sau offline; từ chối request sau `deadline + 5s` (`BR-04`).
- [ ] `POST /api/attempts/:id/submit`: Chấm điểm tự động quy thang 10 (`BR-09`), lưu `score`, `correct_count`, chuyển `submitted`.
- [ ] Cài `@nestjs/schedule`, viết Cron job chạy mỗi 10 giây: tự động mở/đóng phòng theo lịch và tự nộp (`auto_submitted`) + chấm điểm các attempt quá `deadline + 5s` (`BR-05`).

**Checklist Frontend:**
- [ ] `/teacher/rooms` (T12) & `/teacher/rooms/new` (T13): Danh sách phòng, form cấu hình thời gian/xáo trộn/giám sát/xem kết quả, nút Mở/Đóng/Gia hạn.
- [ ] `/teacher/rooms/[id]/present` (T14): Màn hình chiếu mã PIN cỡ lớn + QR code + bộ đếm số SV đã vào.
- [ ] `/join` (U02) & `/exam/[roomId]/lobby` (U03): Nhập PIN 6 số, xem nội quy thi, kiểm tra hỗ trợ Fullscreen, nút "Bắt đầu làm bài".
- [ ] `/exam/[roomId]/attempt` (U04): Giao diện làm bài (bảng điều hướng số câu, đánh dấu xem lại, `useServerTimer` tính `serverOffset` từ `GET /api/time`, `useAutosave` debounce 500ms + queue `localStorage` khi offline, modal xác nhận nộp bài U06). *Chừa điểm gắn hook `useProctor` của TV4.*
- [ ] `/exam/[roomId]/submitted` (U07): Màn hình nộp bài thành công.

---

### 👨‍💻 TV2 — Ngân hàng câu hỏi & AI sinh câu hỏi từ tài liệu
- **Nhánh Git:** `feat/questions-ai`
- **Thư mục sở hữu:**
  - BE: `backend/src/modules/questions/`, `backend/src/modules/ai/`
  - FE: `frontend/app/(dashboard)/teacher/questions/`, `frontend/app/(dashboard)/teacher/ai-generate/`, `frontend/workers/doc-extractor.worker.ts`

**Checklist Backend:**
- [ ] `GET /api/questions?search=&tag=&difficulty=&source=&status=&page=&limit=`: Danh sách câu hỏi của GV có lọc & phân trang server-side.
- [ ] `POST/GET/PUT/DELETE /api/questions`: CRUD câu hỏi (`single | multiple`), 2–6 phương án, giải thích, độ khó, gắn tags (`connectOrCreate`).
- [ ] **AI – Phần 1 (MVP chạy thông trước theo [docs/upload-pipeline.md](./upload-pipeline.md)):**
  - [ ] Cài `@google/generative-ai`, `multer`, `@types/multer`.
  - [ ] `POST /api/ai/jobs`: Nhận gói tri thức `multipart` (JSON text theo trang + ảnh sơ đồ WebP đã nén), lưu ảnh (local `/uploads` hoặc Cloudinary/Supabase Storage), tạo `AI_JOB` (`queued`), trả `202 {jobId}`.
  - [ ] Gọi Multimodal AI (bật `responseMimeType: application/json`), validate JSON đầu ra (retry tối đa 2 lần mỗi chunk), lưu câu hỏi trạng thái `draft` (`BR-11`) gắn `source_page` và `image_url`.
  - [ ] `GET /api/ai/jobs/:id`, `GET /api/ai/jobs/:id/questions`, `POST /api/ai/jobs/:id/questions/:qid/regenerate` (chỉ gửi lại đúng 1 chunk chứa `source_page`), `POST /api/ai/jobs/:id/approve` (chuyển `draft → approved`).
- [ ] **AI – Phần 2 (Pipeline tài liệu lớn & tối ưu token):**
  - [ ] Cài `@nestjs/bullmq`, `bullmq`, `ioredis` kết nối Redis (Upstash) chạy `AiWorker` bất đồng bộ, đẩy `ai:progress` / `ai:done` qua Socket.IO.
  - [ ] Cài đặt Chunking theo chương (~3.000 từ, chồng lấn 200 từ) + **Chunk Sampling** (khi số chunk `K > N`, chỉ lấy mẫu tối đa `N` chunk phân bố đều để khóa trần token), trạng thái `partial` nếu chỉ lỗi 1 vài chunk.

**Checklist Frontend:**
- [ ] `/teacher/questions` (T04 & T05): Bảng câu hỏi, lọc theo tag/độ khó/nguồn, modal thêm/sửa/xóa câu hỏi (hỗ trợ xem ảnh đính kèm nếu có).
- [ ] Web Worker `frontend/workers/doc-extractor.worker.ts`: Dùng `pdfjs-dist`, `mammoth`, `jszip`, `OffscreenCanvas` đọc file **không giới hạn dung lượng** ngay tại trình duyệt → tách text theo trang, lọc ảnh rác (icon/logo/nền/lặp ≥ 3 trang), nén ảnh sơ đồ `≤ 1024px WebP` (trang scan render `1536px`).
- [ ] `/teacher/ai-generate` (T06): Kéo thả file hoặc dán text → hiển thị tiến độ tách cục bộ, xem trước số trang/số ảnh giữ lại/**ước tính token**, cho chọn phạm vi chương/trang & cấu hình sinh đề.
- [ ] `/teacher/ai-generate/[jobId]` (T07) & `/review` (T08): Thanh tiến trình realtime; màn duyệt câu hỏi nháp (sửa nội dung, xem ảnh sơ đồ kèm câu hỏi, bấm sinh lại 1 câu, tick chọn lưu vào ngân hàng).

---

### 👨‍💻 TV3 — Trình tạo Đề thi & Quản lý Lớp học
- **Nhánh Git:** `feat/exams-classes`
- **Thư mục sở hữu:**
  - BE: `backend/src/modules/exams/`, `backend/src/modules/classes/`
  - FE: `frontend/app/(dashboard)/teacher/exams/`, `frontend/app/(dashboard)/teacher/classes/`, `frontend/app/(dashboard)/student/classes/`

**Checklist Backend:**
- [ ] `GET/POST/PUT/DELETE /api/exams`: Tạo đề từ danh sách câu hỏi đã `approved` (kiểm tra sở hữu), tính tổng điểm `total_points`. Chặn sửa/xóa nếu đề đang được dùng bởi phòng có trạng thái `open` (`BR-10`).
- [ ] `POST /api/exams/:id/duplicate`: Nhân bản đề thi (copy toàn bộ `exam_questions`).
- [ ] `POST /api/exams/random`: Sinh đề ngẫu nhiên theo ma trận `{ tag, difficulty, count }` từ ngân hàng câu hỏi `approved` của GV.
- [ ] `GET/POST/PUT/DELETE /api/classes`: CRUD lớp học, tự sinh mã tham gia `joinCode` 8 ký tự duy nhất.
- [ ] `POST /api/classes/join` (SV nhập mã lớp để tham gia) & `DELETE /api/classes/:id/members/:studentId` (GV xóa SV khỏi lớp).

**Checklist Frontend:**
- [ ] `/teacher/exams` (T09): Danh sách đề thi, số câu hỏi, nút Xem trước / Nhân bản / Sửa / Xóa / Tạo phòng thi.
- [ ] `/teacher/exams/new` & `/[id]/edit` (T10): Chọn câu hỏi từ ngân hàng (có lọc tag/độ khó), sắp xếp thứ tự câu, chia điểm từng câu; tab tạo đề ngẫu nhiên theo ma trận.
- [ ] `/teacher/exams/[id]/preview` (T11): Xem trước đề thi dưới góc nhìn sinh viên.
- [ ] `/teacher/classes` (T02) & `/teacher/classes/[id]` (T03): Tạo lớp, copy mã lớp, xem/xóa danh sách thành viên.
- [ ] `/student/classes`: Danh sách lớp SV đang tham gia + ô nhập mã lớp 8 ký tự.

---

### 👨‍💻 TV4 — Chống gian lận, Giám sát Realtime & Thống kê Phổ điểm
- **Nhánh Git:** `feat/proctor-reports`
- **Thư mục sở hữu:**
  - BE: `backend/src/modules/proctor/`, `backend/src/modules/reports/`
  - FE: `frontend/hooks/useProctor.ts`, `frontend/lib/socket.ts`, `frontend/components/proctor/`, `frontend/app/(dashboard)/teacher/rooms/[id]/monitor/`, `frontend/app/(dashboard)/teacher/rooms/[id]/results/`, `frontend/app/(dashboard)/student/attempts/`, `frontend/app/(dashboard)/student/history/`

**Checklist Backend:**
- [ ] Cài `@nestjs/websockets`, `@nestjs/platform-socket.io`, `socket.io`, `exceljs`.
- [ ] `ProctorGateway` (Socket.IO, xác thực JWT khi handshake):
  - Room `attempt:{attemptId}`, `room:{roomId}:students`, `room:{roomId}:proctor`.
  - Nhận `attempt:join`, `monitor:join` (kiểm tra đúng chủ phòng), `proctor:heartbeat` (15s/lần), `proctor:violation`.
  - Gộp sự kiện trùng trong 1s (`BR-06`), đánh dấu `severity = high` nếu rời trang > 10s (`BR-07`), ghi `CheatLog`, tăng `violation_count`.
  - Nếu `violation_count >= maxViolations` → thực thi `onExceed` (`log_only | auto_submit | lock` theo `BR-08`), phát `proctor:warning` / `attempt:locked` / `attempt:force_submitted` tới SV và `monitor:violation` / `monitor:student_update` tới GV.
- [ ] REST fallback & Can thiệp giám thị: `POST /api/attempts/:id/violations` (gửi bù khi rớt socket), `POST /api/attempts/:id/unlock`, `/extend`, `/force-submit`.
- [ ] `ReportsModule`:
  - `GET /api/rooms/:id/monitor`: Trả snapshot ban đầu toàn bộ thí sinh + trạng thái + số vi phạm.
  - `GET /api/rooms/:id/results`: Bảng điểm, chỉ số (ĐTB, trung vị, độ lệch chuẩn, min, max, tỉ lệ đạt), mảng dữ liệu **Histogram phổ điểm** (0–1, 1–2, …, 9–10), tỉ lệ làm đúng từng câu.
  - `GET /api/rooms/:id/results/export`: Xuất file `.xlsx` (bảng điểm + tổng số vi phạm) bằng `exceljs`.
  - `GET /api/attempts/:id/result` (tôn trọng `result_visibility`: `none | score | full`) & `GET /api/me/attempts` (lịch sử thi SV).

**Checklist Frontend:**
- [ ] `frontend/lib/socket.ts` (khởi tạo `socket.io-client` gắn JWT).
- [ ] Hook `useProctor` + `ViolationModal` (`frontend/hooks/useProctor.ts`, `frontend/components/proctor/`): Bắt `visibilitychange`, `window.blur`, `fullscreenchange`, chặn `copy/cut/paste/contextmenu` & phím tắt (`F12`, `Ctrl+C/V/U/Shift+I`), gửi socket + đệm `localStorage` gửi bù khi online, hiện modal cảnh báo `k / maxViolations` và màn khóa bài.
- [ ] `/teacher/rooms/[id]/monitor` (T15 & T16): Dashboard realtime (thẻ thống kê nhanh, bảng thí sinh tự cập nhật, nhấp nháy đỏ + toast khi có vi phạm, drawer xem timeline `CheatLog` từng SV, nút Mở khóa / Cộng giờ / Buộc nộp).
- [ ] `/teacher/rooms/[id]/results` (T17 & T18): Bảng điểm, biểu đồ **Histogram phổ điểm** (`chart.js` / `recharts`), phân tích câu hỏi sai nhiều nhất, nút Xuất Excel, xem bài làm chi tiết 1 SV.
- [ ] `/student/attempts/[id]` (U08) & `/student/history` (U09): SV xem kết quả chi tiết & lịch sử các bài đã thi.

---

## 🛡️ Giai đoạn 4: Tích hợp, Bảo mật, Test tải & Đóng gói bảo vệ

- [ ] **Tích hợp chéo (TV1 + TV4):** Gắn `useProctor` vào màn thi `/exam/[roomId]/attempt`; kiểm tra luồng chuyển tab 3 lần → tự nộp bài → Dashboard GV hiện đỏ trong < 2 giây.
- [ ] **Tích hợp chéo (TV2 + TV3 + TV1):** Upload slide `lec_7-web_api.pdf` → AI sinh câu hỏi → Duyệt → Tạo đề → Mở phòng PIN → SV thi → Xem phổ điểm.
- [ ] **Gia cố bảo mật (TV1 + TV4):** Cài `helmet`, `@nestjs/throttler` giới hạn 5 lần/phút cho `/api/auth/login` và `/api/rooms/join` (`BR-13` chống dò PIN 6 số), sanitize HTML câu hỏi (`DOMPurify`).
- [ ] **Test đồng thời & Deploy (Cả nhóm):** Test 20–30 tab thi cùng lúc; deploy Frontend (**Vercel**), Backend (**Render / Railway**), PostgreSQL (**Neon / Supabase**), Redis (**Upstash**).
- [ ] **Chuẩn bị bảo vệ:** Tập dượt kịch bản demo 10 phút (mục 21 [Overview.md](../Overview.md)) và quay sẵn video dự phòng bước AI + bước giám sát realtime.

---

## 🔀 Quy tắc Git chống xung đột cho 4 thành viên

1. **Không push trực tiếp lên `main`:** Luôn tách nhánh từ `main` mới nhất:
   ```powershell
   git checkout main
   git pull origin main
   git checkout -b feat/ten-nhanh-cua-ban
   ```
2. **Đúng địa bàn:** Chỉ sửa các file trong mục **"Thư mục sở hữu"** của mình. Nếu cần dùng thêm route mới vào `backend/src/app.module.ts`, chỉ thêm dòng import module của mình.
3. **Thay đổi Database (`schema.prisma`):** Hiện tại 14 bảng đã đủ cho toàn bộ MVP. Nếu phát sinh thêm cột, **nhắn nhóm trước** để chỉ 1 người chạy `npm run db:migrate -- --name ...` và merge lên `main`, các bạn khác `git pull` + `npm run db:migrate`.
4. **Quy ước Commit:** `feat: ...`, `fix: ...`, `docs: ...`, `refactor: ...`. Tạo Pull Request lên GitHub để ít nhất 1 thành viên khác kiểm tra trước khi merge vào `main`.
