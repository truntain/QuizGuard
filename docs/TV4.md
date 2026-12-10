# 📋 Tổng hợp Nhiệm vụ Thành viên 4 (TV4) — QuizGuard

> **Vai trò chính:** UI Kit/Admin FE, Chống gian lận, Giám sát Realtime & Thống kê Phổ điểm  
> **Nguồn điều phối:** [task-assignment.md](./task-assignment.md)  
> **Tài liệu tham chiếu bắt buộc:**
> - Kiến trúc, ERD, REST API, Socket Events & Quy tắc nghiệp vụ (`BR-01` → `BR-13`): [Overview.md](../Overview.md)
> - Quy chuẩn Thiết kế Giao diện, Màu sắc, Component & Layout Frontend: [Design.md](../Design.md)
> - Cài đặt PostgreSQL & Prisma đồng bộ: [database-setup.md](./database-setup.md)

---

## 🗺️ Lộ trình & Nhánh Git

| Giai đoạn | Nhánh Git | Trọng tâm |
|---|---|---|
| **Giai đoạn 0** | `main` | Kéo code nền tảng, cài đặt DB & kiểm tra chạy local |
| **Giai đoạn 1** | `feat/ui-kit-admin-fe` | Bộ UI Kit dùng chung (`@/components/ui/*`), Landing/Profile/403 & Màn hình Admin |
| **Giai đoạn 2 & 3** | `feat/proctor-reports` | Chống gian lận (`useProctor`, `ProctorGateway`), Giám sát Realtime & Phổ điểm/Xuất Excel |
| **Giai đoạn 4** | Phối hợp nhóm | Tích hợp chéo với TV1, gia cố bảo mật, test tải & chuẩn bị bảo vệ |

---

## ✅ Giai đoạn 0: Chuẩn bị nền tảng (Bắt buộc trước khi code)

- [ ] Kéo code mới nhất: `git pull origin main`
- [ ] Làm đúng 4 bước trong [database-setup.md](./database-setup.md) để tạo DB `quizguard`, chạy `npm run db:migrate` và `npm run db:seed` (có sẵn 4 tài khoản mẫu mật khẩu `123456`).
- [ ] Chạy thử cả 2 server không báo lỗi:
  - Backend: `http://localhost:3001/api/health`
  - Frontend: `http://localhost:3000`

---

## 🔐 Giai đoạn 1: Frontend UI Kit dùng chung & Màn hình Admin

- **Nhánh Git:** `feat/ui-kit-admin-fe`
- **Thư mục sở hữu:**
  - `frontend/components/ui/`
  - `frontend/app/page.tsx`
  - `frontend/app/profile/`
  - `frontend/app/403/`
  - `frontend/app/(dashboard)/admin/`

### Checklist công việc
- [ ] Xây bộ UI components chuẩn Tailwind dùng chung cho cả nhóm: `Button`, `Input`, `Select`, `Modal`, `Table`, `Badge`, `Pagination`, `Toast`.
- [ ] Xây dựng trang Landing `/` (`S01`), trang Hồ sơ cá nhân `/profile` (`S05`), trang lỗi `/403` (`S06`).
- [ ] Xây dựng trang Admin `/admin/users` (`A02`) & `/admin/teacher-requests` (`A03`):
  - Bảng người dùng, bộ lọc `role`/`status`.
  - Nút **Duyệt GV** / **Khóa** nối API của TV2.
- [ ] **Tiêu chí xong:** Cả nhóm import được component từ `@/components/ui/*`; Admin duyệt/khóa user chạy thông end-to-end.

> **🚩 Mốc chốt Giai đoạn 1:** Merge PR vào `main` → chạy `git pull origin main` trước khi tạo nhánh Giai đoạn 2 & 3.

---

## 🚀 Giai đoạn 2 & 3: Chống gian lận, Giám sát Realtime & Thống kê Phổ điểm

- **Nhánh Git:** `feat/proctor-reports`
- **Thư mục sở hữu:**
  - **Backend:**
    - `backend/src/modules/proctor/`
    - `backend/src/modules/reports/`
  - **Frontend:**
    - `frontend/hooks/useProctor.ts`
    - `frontend/lib/socket.ts`
    - `frontend/components/proctor/`
    - `frontend/app/(dashboard)/teacher/rooms/[id]/monitor/`
    - `frontend/app/(dashboard)/teacher/rooms/[id]/results/`
    - `frontend/app/(dashboard)/student/attempts/`
    - `frontend/app/(dashboard)/student/history/`

### Checklist Backend
- [ ] Cài đặt thư viện: `@nestjs/websockets`, `@nestjs/platform-socket.io`, `socket.io`, `exceljs`.
- [ ] Xây dựng `ProctorGateway` (Socket.IO, xác thực JWT khi handshake):
  - Quản lý các room: `attempt:{attemptId}`, `room:{roomId}:students`, `room:{roomId}:proctor`.
  - Lắng nghe sự kiện: `attempt:join`, `monitor:join` (kiểm tra đúng chủ phòng), `proctor:heartbeat` (15s/lần), `proctor:violation`.
  - Gộp sự kiện trùng trong 1s (`BR-06`), đánh dấu `severity = high` nếu rời trang > 10s (`BR-07`), ghi `CheatLog`, tăng `violation_count`.
  - Nếu `violation_count >= maxViolations` → thực thi `onExceed` (`log_only | auto_submit | lock` theo `BR-08`), phát `proctor:warning` / `attempt:locked` / `attempt:force_submitted` tới SV và `monitor:violation` / `monitor:student_update` tới GV.
- [ ] Xây dựng REST fallback & Can thiệp giám thị:
  - `POST /api/attempts/:id/violations` (gửi bù khi rớt socket).
  - `POST /api/attempts/:id/unlock`, `/extend`, `/force-submit`.
- [ ] Xây dựng `ReportsModule`:
  - `GET /api/rooms/:id/monitor`: Trả snapshot ban đầu toàn bộ thí sinh + trạng thái + số vi phạm.
  - `GET /api/rooms/:id/results`: Bảng điểm, chỉ số (ĐTB, trung vị, độ lệch chuẩn, min, max, tỉ lệ đạt), mảng dữ liệu **Histogram phổ điểm** (`0–1`, `1–2`, …, `9–10`), tỉ lệ làm đúng từng câu.
  - `GET /api/rooms/:id/results/export`: Xuất file `.xlsx` (bảng điểm + tổng số vi phạm) bằng `exceljs`.
  - `GET /api/attempts/:id/result` (tôn trọng `result_visibility`: `none | score | full`) & `GET /api/me/attempts` (lịch sử thi SV).

### Checklist Frontend
- [ ] `frontend/lib/socket.ts`: Khởi tạo `socket.io-client` gắn JWT.
- [ ] Hook `useProctor` + `ViolationModal` (`frontend/hooks/useProctor.ts`, `frontend/components/proctor/`):
  - Bắt `visibilitychange`, `window.blur`, `fullscreenchange`.
  - Chặn `copy`/`cut`/`paste`/`contextmenu` & phím tắt (`F12`, `Ctrl+C/V/U/Shift+I`).
  - Gửi socket + đệm `localStorage` gửi bù khi online.
  - Hiện modal cảnh báo `k / maxViolations` và màn hình khóa bài.
- [ ] `/teacher/rooms/[id]/monitor` (`T15` & `T16`):
  - Dashboard realtime (thẻ thống kê nhanh, bảng thí sinh tự cập nhật, nhấp nháy đỏ + toast khi có vi phạm).
  - Drawer xem timeline `CheatLog` từng SV.
  - Nút **Mở khóa** / **Cộng giờ** / **Buộc nộp**.
- [ ] `/teacher/rooms/[id]/results` (`T17` & `T18`):
  - Bảng điểm, biểu đồ **Histogram phổ điểm** (`chart.js` / `recharts`).
  - Phân tích câu hỏi sai nhiều nhất, nút **Xuất Excel**, xem bài làm chi tiết 1 SV.
- [ ] `/student/attempts/[id]` (`U08`) & `/student/history` (`U09`):
  - SV xem kết quả chi tiết & lịch sử các bài đã thi.

---

## 🛡️ Giai đoạn 4: Tích hợp, Bảo mật, Test tải & Đóng gói bảo vệ

- [ ] **Tích hợp chéo (TV1 + TV4):** Gắn `useProctor` vào màn thi `/exam/[roomId]/attempt`; kiểm tra luồng chuyển tab 3 lần → tự nộp bài → Dashboard GV hiện đỏ trong < 2 giây.
- [ ] **Gia cố bảo mật (TV1 + TV4):** Cài `helmet`, `@nestjs/throttler` giới hạn 5 lần/phút cho `/api/auth/login` và `/api/rooms/join` (`BR-13` chống dò PIN 6 số), sanitize HTML câu hỏi (`DOMPurify`).
- [ ] **Test đồng thời & Deploy (Cả nhóm):** Test 20–30 tab thi cùng lúc; deploy Frontend (**Vercel**), Backend (**Render / Railway**), PostgreSQL (**Neon / Supabase**), Redis (**Upstash**).
- [ ] **Chuẩn bị bảo vệ (Cả nhóm):** Tập dượt kịch bản demo 10 phút (mục 21 [Overview.md](../Overview.md)) và quay sẵn video dự phòng bước AI + bước giám sát realtime.

---

## 🔀 Quy tắc Git & Phối hợp cần tuân thủ

1. **Không push trực tiếp lên `main`:** Luôn tách nhánh từ `main` mới nhất:
   ```powershell
   git checkout main
   git pull origin main
   git checkout -b feat/ten-nhanh-cua-ban
   ```
2. **Đúng địa bàn:** Chỉ sửa các file trong **Thư mục sở hữu** của mình. Nếu cần đăng ký module mới vào `backend/src/app.module.ts`, chỉ thêm dòng import module của mình.
3. **Thay đổi Database (`schema.prisma`):** Hiện tại 14 bảng đã đủ cho toàn bộ MVP. Nếu phát sinh thêm cột, **nhắn nhóm trước** để chỉ 1 người chạy `npm run db:migrate -- --name ...` và merge lên `main`, các bạn khác `git pull` + `npm run db:migrate`.
4. **Quy ước Commit & PR:** Dùng `feat: ...`, `fix: ...`, `docs: ...`, `refactor: ...`. Tạo Pull Request lên GitHub để ít nhất 1 thành viên khác kiểm tra trước khi merge vào `main`.

