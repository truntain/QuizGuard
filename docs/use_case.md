# Bộ Sơ Đồ Hệ Thống QuizGuard (Chuẩn UML & Slide 16:9)

> **Quy cách hình ảnh:** Toàn bộ **11 sơ đồ** được xuất ở độ phân giải cao **`2400 × 1500` px** (tỉ lệ **16:10**), nền trắng, chữ lớn dễ đọc trên máy chiếu.  
> **Gợi ý đặt vào Slide 16:9 (`13.33" × 7.5"`):**
> - **Bố cục 2 cột (ảnh chiếm 2/3 chiều rộng slide):** Đặt kích thước ảnh khoảng **`8.8" × 5.5"`** (chiếm 66% bề ngang và 73% chiều cao slide, còn lại 1/3 bên cạnh ghi các ý chính).
> - **Bố cục toàn khung giữa (ảnh chiếm ~2/3 diện tích slide):** Đặt kích thước ảnh khoảng **`9.6" × 6.0"`** căn giữa dưới tiêu đề slide.
>
> **Thư mục chứa ảnh:** `../diagrams/`

---

## Danh mục 11 sơ đồ

| STT | Tên sơ đồ | Tệp ảnh |
| :---: | :--- | :--- |
| 1 | Sơ đồ giải pháp tổng quan của hệ thống QuizGuard | `diagrams/01_overview_solution.png` |
| 2 | Sơ đồ phân rã chức năng tổng quát (BFD cấp 1) của hệ thống QuizGuard | `diagrams/02_bfd_overview.png` |
| 3 | Sơ đồ Use Case tổng quan của hệ thống QuizGuard (3 tác nhân) | `diagrams/03_usecase_overview.png` |
| 3a | Sơ đồ Use Case chi tiết – Tác nhân Giảng viên (Teacher) | `diagrams/03a_usecase_teacher.png` |
| 3b | Sơ đồ Use Case chi tiết – Tác nhân Sinh viên (Student) | `diagrams/03b_usecase_student.png` |
| 3c | Sơ đồ Use Case chi tiết – Tác nhân Quản trị viên (Admin) | `diagrams/03c_usecase_admin.png` |
| 4 | Sơ đồ luồng xử lý tài liệu dung lượng lớn và sinh câu hỏi bằng AI | `diagrams/04_seq_ai_pipeline.png` |
| 5 | Biểu đồ tuần tự sinh viên vào phòng bằng mã PIN và đồng bộ đồng hồ Server | `diagrams/05_seq_join_exam.png` |
| 6 | Biểu đồ tuần tự phát hiện gian lận và cảnh báo thời gian thực | `diagrams/06_seq_proctor_realtime.png` |
| 7 | Sơ đồ trạng thái vòng đời lượt làm bài (Attempt) | `diagrams/07_state_attempt.png` |
| 8 | Sơ đồ kiến trúc tổng thể của hệ thống QuizGuard | `diagrams/08_system_architecture.png` |

---

## 1. Sơ đồ giải pháp tổng quan của hệ thống QuizGuard

![Sơ đồ giải pháp tổng quan của hệ thống QuizGuard](../diagrams/01_overview_solution.png)

---

## 2. Sơ đồ phân rã chức năng tổng quát (BFD cấp 1) của hệ thống QuizGuard

![Sơ đồ phân rã chức năng tổng quát (BFD cấp 1) của hệ thống QuizGuard](../diagrams/02_bfd_overview.png)

---

## 3. Sơ đồ Use Case tổng quan của hệ thống QuizGuard

Hệ thống gồm **3 tác nhân chính**: **Giảng viên (Teacher)**, **Sinh viên (Student)** và **Quản trị viên (Admin)**.

![Sơ đồ Use Case tổng quan của hệ thống QuizGuard](../diagrams/03_usecase_overview.png)

---

## 3a. Sơ đồ Use Case chi tiết – Tác nhân Giảng viên (Teacher)

![Sơ đồ Use Case chi tiết – Tác nhân Giảng viên (Teacher)](../diagrams/03a_usecase_teacher.png)

---

## 3b. Sơ đồ Use Case chi tiết – Tác nhân Sinh viên (Student)

![Sơ đồ Use Case chi tiết – Tác nhân Sinh viên (Student)](../diagrams/03b_usecase_student.png)

---

## 3c. Sơ đồ Use Case chi tiết – Tác nhân Quản trị viên (Admin)

![Sơ đồ Use Case chi tiết – Tác nhân Quản trị viên (Admin)](../diagrams/03c_usecase_admin.png)

---

## 4. Sơ đồ luồng xử lý tài liệu dung lượng lớn và sinh câu hỏi bằng AI

![Sơ đồ luồng xử lý tài liệu dung lượng lớn và sinh câu hỏi bằng AI](../diagrams/04_seq_ai_pipeline.png)

---

## 5. Biểu đồ tuần tự sinh viên vào phòng bằng mã PIN và đồng bộ đồng hồ Server

![Biểu đồ tuần tự sinh viên vào phòng bằng mã PIN và đồng bộ đồng hồ Server](../diagrams/05_seq_join_exam.png)

---

## 6. Biểu đồ tuần tự phát hiện gian lận và cảnh báo thời gian thực

![Biểu đồ tuần tự phát hiện gian lận và cảnh báo thời gian thực](../diagrams/06_seq_proctor_realtime.png)

---

## 7. Sơ đồ trạng thái vòng đời lượt làm bài (Attempt)

![Sơ đồ trạng thái vòng đời lượt làm bài (Attempt)](../diagrams/07_state_attempt.png)

---

## 8. Sơ đồ kiến trúc tổng thể của hệ thống QuizGuard

![Sơ đồ kiến trúc tổng thể của hệ thống QuizGuard](../diagrams/08_system_architecture.png)
