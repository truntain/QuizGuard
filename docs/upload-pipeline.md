# Thiết kế chi tiết: Upload & Xử lý tài liệu để AI sinh câu hỏi

> Tài liệu kỹ thuật cho module **AI** (UC12) của QuizGuard. Phần yêu cầu và thiết kế chung xem tại [Overview.md](../Overview.md):
> UC12 (mục 6.3) · FR-AI (mục 7.4) · NFR-03b (mục 8) · Sequence tổng quan (mục 14.1) · Vòng đời AI Job (mục 15.5) · ERD `AI_JOB`, `QUESTION` (mục 16) · Socket `ai:*` (mục 17.2) · Rủi ro R11, R12 (mục 20).

---

## MỤC LỤC

1. [Bài toán & mục tiêu](#1-bài-toán--mục-tiêu)
2. [Kiến trúc tổng thể](#2-kiến-trúc-tổng-thể)
3. [Xử lý tại trình duyệt](#3-xử-lý-tại-trình-duyệt-client-side)
4. [Luồng xử lý end-to-end](#4-luồng-xử-lý-end-to-end)
5. [Chia đoạn (Chunking) cho tài liệu siêu dài](#5-chia-đoạn-chunking-cho-tài-liệu-siêu-dài)
6. [Tối ưu Token & Chi phí AI](#6-tối-ưu-token--chi-phí-ai)
7. [Prompt gửi AI](#7-prompt-gửi-ai)
8. [Xử lý lỗi & trường hợp đặc biệt](#8-xử-lý-lỗi--trường-hợp-đặc-biệt)
9. [API, dữ liệu & thư viện](#9-api-dữ-liệu--thư-viện)

---

## 1. Bài toán & mục tiêu

| Vấn đề | Nếu xử lý đơn giản (upload file gốc lên server) |
|---|---|
| Slide/giáo trình có thể nặng hàng trăm MB – vài GB (chủ yếu do ảnh, video độ phân giải cao) | Upload lâu, server tràn RAM, request timeout |
| Phần chữ thực tế chỉ vài trăm KB, nhưng **tri thức quan trọng nằm trong sơ đồ, bảng, biểu đồ, ảnh code** | Nếu bỏ ảnh để giảm dung lượng → AI bị hổng kiến thức |
| Tài liệu dài vượt giới hạn ngữ cảnh của AI | AI bỏ sót nội dung hoặc lỗi |

**Mục tiêu:**
- **Không giới hạn dung lượng** file giảng viên tải lên.
- **Không bỏ sót tri thức** trong hình ảnh.
- Server **không nạp file gốc vào RAM**, không timeout; giao diện không bị đơ.

**Ý tưởng cốt lõi:** Xử lý nặng ngay tại trình duyệt (Web Worker): tách chữ, lọc và nén ảnh quan trọng → chỉ gửi **gói tri thức nhẹ (vài MB)** lên server → server xử lý **bất đồng bộ** bằng hàng đợi → AI đa phương thức sinh câu hỏi → báo kết quả realtime.

---

## 2. Kiến trúc tổng thể

```mermaid
flowchart LR
    subgraph BROWSER["Trình duyệt Giảng viên - Next.js"]
        UI["T06: Upload và cấu hình"]
        WK["Web Worker: pdf.js, mammoth, JSZip, OffscreenCanvas"]
        PKG["Gói tri thức: text theo trang + ảnh nén WebP"]
        UI --> WK --> PKG
    end

    subgraph BACKEND["Backend - NestJS"]
        API["AiController: POST /ai/jobs"]
        Q["Hàng đợi BullMQ"]
        WRK["AiWorker: chunking, gọi AI, validate"]
        GW["Socket.IO Gateway"]
        API --> Q --> WRK
        WRK --> GW
    end

    REDIS[("Redis")]
    DB[("PostgreSQL")]
    STORE[("Object Storage: ảnh đã nén")]
    AI["Multimodal AI"]

    PKG -- "HTTPS, vài MB" --> API
    Q -.-> REDIS
    API --> STORE
    WRK --> DB
    WRK -- "text + ảnh" --> AI
    GW -- "ai:progress, ai:done" --> UI
```

| Thành phần | Vai trò |
|---|---|
| **Web Worker (client)** | Đọc file cục bộ từng trang; file gốc không đi qua mạng; không làm đơ giao diện |
| **AiController** | Nhận gói tri thức, lưu ảnh, tạo `AI_JOB` (`queued`), trả `202 Accepted` ngay |
| **BullMQ + Redis** | Hàng đợi tác vụ nền, retry, giới hạn số job chạy đồng thời |
| **AiWorker** | Chia chunk, gọi AI song song, validate JSON, lưu câu hỏi `draft` |
| **Socket.IO Gateway** | Đẩy tiến độ và kết quả về giao diện giảng viên |
| **Object Storage** | Lưu ảnh sơ đồ đã nén để đính kèm vào câu hỏi |

---

## 3. Xử lý tại trình duyệt (Client-side)

```mermaid
flowchart TD
    A["Giảng viên chọn file: PDF, DOCX, PPTX - không giới hạn dung lượng"] --> B{"Loại file?"}
    B -- PDF --> C["pdf.js đọc LẦN LƯỢT từng trang, không nạp cả file vào RAM"]
    B -- DOCX --> D["mammoth: tách text + ảnh nhúng"]
    B -- PPTX --> E["JSZip: đọc XML từng slide + thư mục media"]

    C --> F["Với mỗi trang hoặc slide"]
    D --> F
    E --> F

    F --> G["Tách text theo trang, giữ số trang làm nguồn trích dẫn"]
    F --> H{"Trang có ảnh đáng kể?"}

    H -- "Không" --> K["Chỉ giữ text"]
    H -- "Có" --> I["Bộ lọc ảnh thông minh"]

    I --> I1{"Ảnh rác? icon, logo, nền, viền, trùng lặp"}
    I1 -- "Có" --> K
    I1 -- "Không: sơ đồ, bảng, biểu đồ, ảnh code" --> J["OffscreenCanvas: resize tối đa 1024px, nén WebP chất lượng 80"]

    G --> L{"Trang gần như không có text? - PDF scan"}
    L -- "Có" --> M["Render cả trang thành ảnh 1536px để AI tự OCR"]
    L -- "Không" --> K

    J --> N["Gói tri thức"]
    M --> N
    K --> N
    N --> O["Xem trước: số trang, số ảnh giữ lại, ước tính token, chọn chương hoặc trang"]
    O --> P["Upload multipart lên Backend"]
```

### 3.1. Quy tắc lọc ảnh rác (Smart Filter)

| Quy tắc | Điều kiện loại bỏ | Lý do |
|---|---|---|
| Kích thước nhỏ | Cạnh dài < 150px | Icon, bullet, logo |
| Tỷ lệ bất thường | Rộng/cao > 8 hoặc < 1/8 | Thanh kẻ, viền trang trí |
| Lặp lại nhiều trang | Cùng hash ảnh xuất hiện ≥ 3 trang | Logo trường, header/footer template |
| Ảnh nền | Phủ > 90% trang và trang vẫn có nhiều text | Background slide |
| Đơn sắc | Độ lệch màu rất thấp | Khối màu trang trí |

### 3.2. Cấu trúc gói tri thức gửi lên server

```json
{
  "fileName": "lec_7-web_api.pdf",
  "pageCount": 120,
  "pages": [
    { "page": 1, "text": "Web API ...", "images": [] },
    { "page": 14, "text": "Luồng xác thực JWT ...", "images": ["img_14_0"] },
    { "page": 37, "text": "", "images": ["page_37_scan"] }
  ],
  "selectedRange": { "fromPage": 10, "toPage": 60 },
  "config": { "count": 20, "difficulty": "mixed", "types": ["single", "multiple"], "language": "vi" }
}
```
Các ảnh (`img_14_0`, `page_37_scan`, …) được gửi kèm dạng file WebP trong cùng request `multipart/form-data`.

### 3.3. Hiệu quả (ví dụ minh họa)

| Đầu vào | Dữ liệu thực gửi lên server |
|---|---|
| Slide PDF 1,2 GB, 120 trang, 300 ảnh 4K | Text ~400 KB + 45 ảnh sơ đồ × ~80 KB ≈ **4 MB** |
| Giáo trình DOCX 300 MB | Text ~1 MB + 30 ảnh ≈ **3,5 MB** |

---

## 4. Luồng xử lý end-to-end

```mermaid
sequenceDiagram
    actor GV as Giảng viên
    participant FE as Next.js UI
    participant WW as Web Worker
    participant BE as NestJS API
    participant ST as Object Storage
    participant Q as BullMQ Redis
    participant WK as AiWorker
    participant AI as Multimodal AI
    participant DB as PostgreSQL
    participant WS as Socket.IO

    GV->>FE: Chọn file + cấu hình số câu, độ khó
    FE->>WW: postMessage(file)
    loop Từng trang
        WW->>WW: Tách text, lọc và nén ảnh
        WW-->>FE: progress trang i trên n
    end
    WW-->>FE: Gói tri thức text + ảnh WebP
    GV->>FE: Chọn phạm vi chương, trang rồi bấm Sinh câu hỏi
    FE->>BE: POST /api/ai/jobs (multipart, vài MB)
    BE->>BE: Kiểm tra JWT, role teacher, hạn mức AI
    BE->>ST: Lưu ảnh đã nén
    BE->>DB: Tạo AI_JOB status queued
    BE->>Q: add job
    BE-->>FE: 202 Accepted jobId
    FE->>WS: ai:join jobId

    Q->>WK: Lấy job
    WK->>WK: Chia chunk theo chương, ~3000 từ + ảnh liên quan
    WK->>WK: Phân bổ số câu theo độ dài từng chunk
    par Gọi AI song song, tối đa 3 chunk cùng lúc
        WK->>AI: Prompt + text chunk 1 + ảnh
        AI-->>WK: JSON câu hỏi
    and
        WK->>AI: Prompt + text chunk 2 + ảnh
        AI-->>WK: JSON câu hỏi
    end
    WK->>WK: Validate schema, loại trùng, retry tối đa 2 lần nếu lỗi
    WK->>DB: Lưu QUESTION status draft, gắn source_page, image_url
    WK->>WS: ai:progress
    WK->>DB: AI_JOB status done hoặc partial
    WK->>WS: ai:done jobId
    WS-->>FE: Thông báo hoàn thành
    FE->>BE: GET /api/ai/jobs/:jobId/questions
    BE-->>FE: Danh sách câu nháp
    GV->>FE: Sửa / bỏ chọn / sinh lại
    FE->>BE: POST /api/ai/jobs/:jobId/approve {questionIds}
    BE->>DB: Question.status = approved
    BE-->>FE: 200 OK
```

---

## 5. Chia đoạn (Chunking) cho tài liệu siêu dài

```mermaid
flowchart TD
    A["Gói tri thức đã nhận"] --> B["Nhận diện cấu trúc: mục lục, tiêu đề Chương, Bài, slide tiêu đề"]
    B --> C{"Nhận diện được chương?"}
    C -- "Có" --> D["Chia theo chương"]
    C -- "Không" --> E["Chia theo cửa sổ ~3000 từ, chồng lấn 200 từ"]
    D --> F{"Chương quá dài?"}
    F -- "Có" --> E
    F -- "Không" --> G["Chunk hoàn chỉnh"]
    E --> G
    G --> H["Gắn ảnh vào chunk theo số trang chứa ảnh"]
    H --> S{"Số chunk K > số câu yêu cầu N?"}
    S -- "Có: tài liệu quá dài so với số câu" --> S1["Chunk Sampling: lấy mẫu tối đa N chunk phân bố đều qua các chương"]
    S -- "Không" --> I["Phân bổ số câu theo số từ + số ảnh của chunk"]
    S1 --> I
    I --> J["Map: gọi AI từng chunk song song"]
    J --> K["Reduce: gộp, loại câu trùng nghĩa, cân bằng độ khó"]
    K --> L{"Đủ số câu yêu cầu?"}
    L -- "Thiếu" --> M["Gọi bổ sung trên chunk còn ít câu"]
    M --> K
    L -- "Đủ" --> N["Lưu câu hỏi draft"]
```

**Công thức phân bổ số câu cho chunk thứ i** (mỗi ảnh quy đổi tương đương ~150 từ):

$$
n_i = \text{round}\left(N \times \frac{w_i + 150 \cdot img_i}{\sum_j \left(w_j + 150 \cdot img_j\right)}\right)
$$

Trong đó `N` là tổng số câu yêu cầu, `w_i` là số từ, `img_i` là số ảnh của chunk i (sau bước lấy mẫu). Phần dư do làm tròn cộng vào chunk lớn nhất.

---

## 6. Tối ưu Token & Chi phí AI

> **Lưu ý quan trọng:** Việc nén file từ hàng GB xuống vài MB giúp bảo vệ băng thông mạng và RAM server, nhưng **mô hình AI không tính phí theo MB**. AI tính token dựa trên **độ dài văn bản** và **số ô (tile) pixel của hình ảnh** (ví dụ trên Gemini, ảnh $\le 768\text{px}$ chỉ tốn ~258 tokens, nhưng ảnh `1600px` bị cắt thành $2 \times 2 = 4$ tiles tốn ~1.032 tokens).

Để tránh lãng phí token khi giảng viên tải giáo trình dày hàng trăm trang, pipeline áp dụng **5 chốt chặn tối ưu token**:

| # | Cơ chế | Cách hoạt động | Mức tiết kiệm Token |
|---|---|---|---|
| 1 | **Smart Image Filter** | Loại bỏ ngay tại trình duyệt các icon, logo lặp lại ở header/footer, ảnh nền trang trí trước khi gửi lên server | Giảm **70% – 85%** số lượng ảnh gửi vào AI |
| 2 | **Adaptive Image Resolution** | Ảnh sơ đồ/bảng biểu chỉ resize về tối đa **`1024px`** (hoặc bật `mediaResolution: MEDIUM` trên API) thay vì `1600px`; chỉ giữ `1536px` riêng cho trang PDF scan chữ nhỏ | Giảm **50% – 75%** token trên mỗi bức ảnh |
| 3 | **Chunk Sampling (Khóa trần theo số câu `N`)** | Nếu giáo trình chia ra `K = 50` chunks nhưng GV chỉ yêu cầu `N = 10` câu, hệ thống chỉ lấy mẫu tối đa `N` chunks phân bố đều qua các chương đã chọn thay vì đọc cả 50 chunks | **Khóa trần token cố định theo `N`**, sách 50 trang hay 1.000 trang chi phí tương đương |
| 4 | **Cache gói tri thức & Sinh lẻ theo Chunk** | Băm nội dung (`SHA-256`) để tái sử dụng các chunk đã tách khi tạo đề ca thi thứ 2 trên cùng tài liệu; khi bấm `regenerate` 1 câu chỉ gửi lại đúng 1 chunk chứa `source_page` của câu đó | Giảm **80% – 90%** token ở các lần chỉnh sửa / tạo đề phụ |
| 5 | **Ước tính Token trực quan tại Màn T06** | Web Worker tính sẵn số từ & số ảnh, hiển thị ước lượng token ngay ở bước xem trước để khuyến khích GV khoanh đúng chương/trang kiểm tra (`selectedRange`) | Tránh gửi nhầm phần phụ lục, tài liệu tham khảo không thi |

### Bảng so sánh lượng Token ước tính (Minh họa với bài giảng 120 trang, 300 ảnh gốc, sinh 20 câu)

| Phương án | Token văn bản | Token hình ảnh | Output JSON | Tổng Token / lượt |
|---|---:|---:|---:|---:|
| Gửi thô toàn bộ (không lọc ảnh, để ảnh lớn) | ~25.000 | ~300.000 | ~3.500 | **~328.500** |
| Chỉ lọc ảnh rác (giữ 45 ảnh ở `1600px`) | ~25.000 | ~46.000 | ~3.500 | **~74.500** |
| **Áp dụng đủ 5 chốt chặn (`1024px` + chọn chương / sampling)** | **~15.000** | **~11.500** | **~3.500** | **~30.000** *(tiết kiệm > 90%)* |

> Với mức **~20.000 – 35.000 tokens / lượt**, gói miễn phí (Free Tier) của Gemini Flash hoàn toàn đáp ứng thoải mái nhu cầu demo và vận hành lớp học mà không phát sinh chi phí đáng kể.

---

## 7. Prompt gửi AI

```text
Bạn là chuyên gia ra đề thi đại học. Dựa CHỈ trên tài liệu dưới đây, tạo {n} câu hỏi trắc nghiệm
bằng {ngôn ngữ}, độ khó {difficulty}, loại {types}. Mỗi câu có 4 phương án, phương án nhiễu hợp lý,
không dùng "Tất cả đều đúng". Trả về DUY NHẤT JSON theo schema:
[{ "content": string, "type": "single"|"multiple", "options": [string x4],
   "correct": [index...], "explanation": string, "difficulty": "easy"|"medium"|"hard",
   "sourcePage": number|null, "imageRef": number|null }]
TÀI LIỆU:
"""{chunk}"""
HÌNH ẢNH ĐÍNH KÈM: {danh sách ảnh sơ đồ của chunk, kèm số trang}
Nếu câu hỏi dựa trên một hình, điền "imageRef" là chỉ số ảnh tương ứng.
```

- Bật chế độ trả JSON của AI (ví dụ `responseMimeType: application/json`) để giảm lỗi định dạng.
- Câu hỏi có `imageRef` sẽ được gắn `image_url` của ảnh tương ứng → sinh viên nhìn thấy sơ đồ khi làm bài.

---

## 8. Xử lý lỗi & trường hợp đặc biệt

| Tình huống | Cách xử lý |
|---|---|
| Máy GV yếu, file rất nặng | Worker xử lý từng trang rồi giải phóng bộ nhớ; hiển thị tiến độ; cho phép hủy |
| GV đóng tab khi đang xử lý ở trình duyệt | Chưa tạo job trên server → phải chọn lại file |
| GV đóng tab sau khi đã gửi lên server | Job vẫn chạy nền; mở lại T07 thấy trạng thái job |
| PDF scan, không có text | Render trang thành ảnh, AI tự OCR |
| AI trả JSON sai định dạng | Validate (`class-validator`/Zod), retry tối đa 2 lần mỗi chunk |
| AI lỗi một số chunk | Job `partial`, vẫn cho duyệt phần đã có |
| Vượt hạn mức gọi AI | Từ chối tạo job, báo số lượt còn lại |
| File có mật khẩu / hỏng | Báo lỗi ngay tại trình duyệt, không gửi lên server |

Vòng đời trạng thái của job (`queued → processing → done / partial / failed`): xem [Overview.md – mục 15.5](../Overview.md).

---

## 9. API, dữ liệu & thư viện

### 9.1. REST API

| Method | Endpoint | Mô tả |
|---|---|---|
| POST | `/api/ai/jobs` | Gửi gói tri thức (multipart) + cấu hình, trả `202 {jobId}` |
| GET | `/api/ai/jobs/:id` | Trạng thái, tiến độ (dự phòng khi mất socket) |
| GET | `/api/ai/jobs/:id/questions` | Danh sách câu nháp |
| POST | `/api/ai/jobs/:id/questions/:qid/regenerate` | Sinh lại 1 câu |
| POST | `/api/ai/jobs/:id/approve` | Duyệt các câu đã chọn |

### 9.2. Socket events

| Hướng | Event | Payload |
|---|---|---|
| Client → Server | `ai:join` | `{ jobId }` |
| Server → Client | `ai:progress` | `{ jobId, progress, doneChunks, totalChunks }` |
| Server → Client | `ai:done` | `{ jobId, status, generatedCount }` |

### 9.3. Dữ liệu (bổ sung vào ERD)

- `AI_JOB`: `status` ∈ {`queued`, `processing`, `done`, `partial`, `failed`}, `progress`, `page_count`, `image_count`, `total_chunks`, `done_chunks`, `generated_count`.
- `QUESTION`: `source_page`, `image_url`.

### 9.4. Thư viện

| Tầng | Thư viện |
|---|---|
| Frontend | `pdfjs-dist`, `mammoth`, `jszip`, Web Worker, `OffscreenCanvas` |
| Backend | `@nestjs/bullmq`, `bullmq`, `ioredis`, `multer`, `class-validator` |
| Hạ tầng | Redis (Upstash miễn phí), Object Storage (Cloudinary / Supabase Storage) |
