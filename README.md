# CCNA 2 v7 (SRWE) Full Quiz App

Ứng dụng web luyện thi trắc nghiệm **CCNA 2 v7.0 — Switching, Routing, and Wireless Essentials (SRWE)** tổng hợp trọn bộ **24 bộ đề (955 câu hỏi, 165 hình ảnh sơ đồ)** từ `itexamanswers.net`:

- **5 bài Checkpoint Exams** (`Modules 1–4`, `5–6`, `7–9`, `10–13`, `14–16` — `345` câu)
- **2 bài Final Exams** (*SRWEv7 Practice Final Exam* & *Course FINAL Exam Full* — `227` câu)
- **17 bài Module Quizzes lẻ** (`Module 1` đến `Module 17` — `383` câu)

## Tính năng chính
- **Phản hồi tức thì (Instant Feedback):**
  - Câu hỏi 1 đáp án (`Single Choice`): tự động khoá và tô màu đúng (xanh) / sai (đỏ) ngay khi bấm chọn.
  - Câu hỏi nhiều đáp án (`Multi Choice`): tích chọn phương án rồi bấm **"Kiểm tra"**, phân biệt rõ phương án chọn đúng, chọn sai và đáp án đúng bị bỏ sót.
  - Câu hỏi ghép nối / thực hành (`Matching / PT`): bấm **"Xem đáp án & Đối chiếu"** rồi tự đánh dấu kết quả.
  - Tự động mở khung **Giải thích (Explanation)** kèm khối lệnh Cisco IOS CLI và hình ảnh minh hoạ.
- **Đa dạng chế độ luyện tập:** Phân nhóm 3 tab (*Checkpoint Exams*, *Final Exams*, *Module Quizzes 1–17*), **Trộn 5 Checkpoint**, **Trộn tất cả 24 bộ đề**, bật/tắt **Xáo trộn câu hỏi** & **Xáo trộn thứ tự đáp án**, và chế độ **Làm lại các câu sai**.
- **Lưu tiến độ tự động (`localStorage`):** Giữ nguyên tiến độ làm bài, thứ tự xáo trộn, danh sách câu sai và giao diện **Dark Mode / Light Mode** khi tải lại trang.
- **Phóng to sơ đồ mạng (Lightbox):** Bấm vào bất kỳ sơ đồ mạng / Exhibit nào để phóng to (`Zoom +/-`, cuộn chuột).

## Khởi chạy dự án

```bash
npm install
npm run dev
```

## Thu thập & Kiểm định dữ liệu

### Tự động tải và chuẩn hoá dữ liệu từ trang nguồn
```bash
npm run scrape
npm run validate:data
```

### Dự phòng: Nạp dữ liệu từ file HTML lưu thủ công
Nếu trang nguồn chặn request tự động, lưu các file `.html` vào thư mục `raw_html/` rồi chạy:
```bash
npm run parse:local
npm run validate:data
```
