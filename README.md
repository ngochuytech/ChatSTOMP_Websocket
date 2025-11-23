# Chat Frontend Test

Giao diện React đơn giản để test chức năng chat của backend E-Commerce TechShop.

## Cài đặt

```bash
cd frontend
npm install
```

## Chạy ứng dụng

```bash
npm run dev
```

Ứng dụng sẽ chạy tại: http://localhost:3000

## Cấu trúc

```
frontend/
├── src/
│   ├── components/
│   │   ├── Login.jsx          # Component đăng nhập
│   │   ├── Login.css
│   │   ├── ChatBox.jsx        # Component chat chính
│   │   └── ChatBox.css
│   ├── App.jsx                # Main app component
│   ├── App.css
│   └── main.jsx               # Entry point
├── index.html
├── vite.config.js             # Cấu hình Vite + proxy
└── package.json
```

## Hướng dẫn sử dụng

1. **Khởi động Backend**: Đảm bảo backend đang chạy tại `http://localhost:8080`

2. **Đăng nhập**: 
   - Nhập số điện thoại và mật khẩu của tài khoản trong hệ thống
   - Ví dụ: `0123456789` / `password123`

3. **Chọn Conversation**:
   - **Cách 1**: Nhập trực tiếp Conversation ID nếu đã biết
   - **Cách 2**: Chọn từ danh sách conversations có sẵn
   - **Cách 3**: Tạo conversation mới bằng REST API (xem phần dưới)

4. **Chat**: 
   - Gửi và nhận tin nhắn real-time qua WebSocket
   - Xem typing indicator khi người khác đang nhập
   - Tin nhắn được đồng bộ tự động

## Tạo Conversation mới (Test bằng curl/Postman)

```bash
# Tạo conversation giữa buyer và seller
curl -X POST http://localhost:8080/api/chat/conversations \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "recipientId": "seller_user_id",
    "type": "BUYER_SELLER",
    "storeId": "store_id",
    "initialMessage": "Hello, tôi muốn hỏi về sản phẩm"
  }'
```

Response sẽ trả về conversation ID để sử dụng trong ứng dụng.

## Tính năng

- ✅ Đăng nhập với JWT authentication
- ✅ Kết nối WebSocket với STOMP
- ✅ Gửi và nhận tin nhắn real-time
- ✅ Typing indicator
- ✅ Hiển thị trạng thái kết nối
- ✅ Danh sách conversations
- ✅ Tự động scroll đến tin nhắn mới
- ✅ UI responsive và đẹp mắt

## Lưu ý

- Backend phải chạy trước khi test frontend
- Vite proxy sẽ tự động chuyển hướng `/api` và `/ws` đến backend
- Token được lưu trong state (chưa persist), refresh sẽ mất session
- WebSocket endpoint: `ws://localhost:8080/ws/chat`
- STOMP message destinations:
  - Send: `/app/chat.sendMessage`
  - Receive: `/user/queue/messages`
  - Typing: `/app/chat.typing`

## Troubleshooting

### Không kết nối được WebSocket
- Kiểm tra backend có đang chạy
- Kiểm tra token có hợp lệ
- Xem console log để debug

### Không nhận được tin nhắn
- Kiểm tra conversationId có đúng không
- Kiểm tra subscription path
- Xem Network tab trong DevTools

### CORS error
- Backend đã cấu hình allow `http://localhost:3000`
- Nếu dùng port khác, cần update WebSocketConfig.java
