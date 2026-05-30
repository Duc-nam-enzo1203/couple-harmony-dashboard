# Couple Harmony Dashboard

Dashboard dùng chung cho các cặp đôi — quản lý tài chính, công việc và mối quan hệ trên một nền tảng, đồng bộ realtime qua Firebase.

## Tính năng

### Tài chính
- **Dashboard** — Tổng quan thu/chi tháng hiện tại, biểu đồ phân loại chi tiêu, tiến độ mục tiêu và nhập giao dịch nhanh bằng ngôn ngữ tự nhiên
- **Giao dịch** — Ghi nhận thu nhập và chi tiêu theo danh mục (ăn uống, di chuyển, nhà cửa, giải trí, sức khỏe, lương...)
- **Tài sản** — Theo dõi tài sản chung của cặp đôi
- **Nợ & công nợ** — Quản lý các khoản nợ và ai đang nợ ai
- **Mục tiêu** — Đặt và theo dõi mục tiêu tài chính dài hạn

### Cuộc sống chung
- **Công việc** — Danh sách việc cần làm, phân công và theo dõi tiến độ
- **Wishlist** — Danh sách mong muốn chung (quà, đồ dùng, trải nghiệm...)
- **Thử thách** — Thử thách tiết kiệm, không chi tiêu, công việc hoặc sức khỏe trong khoảng thời gian nhất định

### Mối quan hệ
- **Cảm xúc** — Check-in tâm trạng hàng ngày, xem cảm xúc của đối phương
- **Nuôi dưỡng** — Gửi lời yêu thương, lời biết ơn; gợi ý ý tưởng hẹn hò
- **Hồ sơ** — Liên kết tài khoản với người yêu, cập nhật lương, lưu các cột mốc quan trọng (kỷ niệm, tài chính, cá nhân)

### AI hỗ trợ (tùy chọn)
Một số tính năng dùng Gemini API để phân tích tài chính, phân loại giao dịch nhanh và gợi ý ý tưởng hẹn hò. Cần cấu hình `GEMINI_API_KEY` trong file `.env`.

## Công nghệ

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS
- **Backend & Auth:** Firebase (Firestore, Google Sign-In)
- **Biểu đồ:** Recharts
- **AI:** Google Gemini API

## Cài đặt & chạy local

**Yêu cầu:** Node.js 18+

1. Cài dependencies:

```bash
npm install
```

2. Cấu hình Firebase — chỉnh sửa `firebase-applet-config.json` với thông tin project Firebase của bạn.

3. Tạo file `.env` từ mẫu:

```bash
cp .env.example .env
```

Điền `GEMINI_API_KEY` nếu muốn dùng các tính năng AI.

4. Chạy ứng dụng:

```bash
npm run dev
```

Ứng dụng mở tại `http://localhost:3000`.

## Scripts

| Lệnh | Mô tả |
|------|--------|
| `npm run dev` | Chạy dev server |
| `npm run build` | Build production |
| `npm run preview` | Xem bản build |
| `npm run lint` | Kiểm tra TypeScript |

## Cấu trúc thư mục

```
src/
├── components/     # Các module UI (Dashboard, Transactions, Tasks...)
├── firebase.ts     # Cấu hình Firebase & helpers
├── types.ts        # TypeScript types
└── App.tsx         # Entry point & routing
```
