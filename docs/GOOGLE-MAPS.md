# Google Maps cho địa điểm làm việc

> Hướng dẫn cũ: từ ngày 12/11/2026, bản đồ trong trang đã chuyển sang Geoapify để không phụ thuộc bước nạp tiền kích hoạt Google Cloud. Dùng [hướng dẫn bản đồ hiện tại](MAPS.md). Các bước bên dưới chỉ lưu lại để tham khảo, không dùng cho cấu hình hiện tại.

Trang chi tiết việc làm có mục **Địa điểm & đường đi**. Người xem nhập điểm xuất phát hoặc chủ động dùng vị trí hiện tại, chọn phương tiện rồi tìm đường. Khi cấu hình Maps Embed API, bản đồ và tuyến đường xuất hiện trong trang. Khi chưa có key, liên kết Google Maps vẫn dùng được.

## 1. Tạo key Google Maps

1. Mở [Google Cloud Console](https://console.cloud.google.com/), tạo/chọn project cho CareerConnect.
2. Vào **Billing**, liên kết tài khoản thanh toán. Google yêu cầu bật billing để cấu hình Embed; [Maps Embed API hiện miễn phí, không giới hạn lượt dùng](https://developers.google.com/maps/documentation/embed/usage-and-billing). Các API Google khác có chính sách riêng.
3. Vào **APIs & Services → Library**, tìm **Maps Embed API** rồi bấm **Enable**.
4. Vào **APIs & Services → Credentials** hoặc **Google Maps Platform → Keys & Credentials**, tạo **API key**.
5. Trong phần hạn chế key, chọn **Websites / HTTP referrers**, cho phép đúng các địa chỉ sử dụng bên dưới. Trong **API restrictions**, chỉ chọn **Maps Embed API**, rồi lưu.

Ví dụ website được phép:

```text
http://localhost:5173/*
http://127.0.0.1:5173/*
https://careerconnect-frontend-tri.vercel.app/*
```

Nếu Vite chạy cổng khác, thêm đúng cổng hiển thị trong terminal. Nếu tên miền triển khai thay đổi, cập nhật tên miền tương ứng. Không dùng quy tắc cho phép mọi website. Xem [hướng dẫn tạo và giới hạn key của Google](https://developers.google.com/maps/documentation/embed/get-api-key).

## 2. Điền cấu hình trong dự án

File đã chuẩn bị: `D:\Projects\Frontend\careerconnect-frontend\.env.local`.

Điền key sau dấu bằng:

```dotenv
VITE_GOOGLE_MAPS_EMBED_API_KEY=DIEN_KEY_CUA_EM_VAO_DAY
```

Không dùng nguyên chữ ví dụ trên làm key. File `.env.local` đã được Git bỏ qua. Không cần đặt key này trong User Secrets của backend. Key Embed được trình duyệt sử dụng và có thể nhìn thấy, nên việc giới hạn website/API ở Google Cloud là bắt buộc khi triển khai; biến môi trường không làm nó trở thành bí mật phía máy chủ.

Dừng rồi chạy lại frontend:

```powershell
cd D:\Projects\Frontend\careerconnect-frontend
npm run dev
```

Khi triển khai lên Vercel, thêm biến `VITE_GOOGLE_MAPS_EMBED_API_KEY` trong cấu hình môi trường của project frontend và triển khai lại để Vite đưa cấu hình vào bản build.

## 3. Thử nhanh

- Mở tin làm tại văn phòng hoặc hybrid có địa chỉ đủ số nhà/tên đường/phường/tỉnh thành. Bản đồ ban đầu phải hiển thị địa điểm đó.
- Nhập điểm xuất phát, chọn phương tiện, bấm tìm đường; tuyến đường hiển thị ngay trong bản đồ.
- Bấm dùng vị trí hiện tại và cho phép trình duyệt, rồi tìm đường. Nếu từ chối quyền, vẫn nhập địa chỉ bằng tay được.
- Chuyển sang tin khác: điểm xuất phát và tuyến đường cũ được xóa khỏi giao diện.
- Tin từ xa không có form chỉ đường đi làm; tin thiếu địa chỉ hiển thị thông báo phù hợp.

## Phạm vi và giới hạn

- Dùng địa điểm làm việc của **tin tuyển dụng**, không tự dùng địa chỉ pháp lý công ty làm điểm đến. Form đăng/sửa tin đã có gợi ý nhập địa chỉ đầy đủ. Không thêm cột hoặc migration.
- Vị trí hiện tại chỉ lấy khi bấm nút; không ghi vào database hay local storage. Khi người xem tìm đường, địa chỉ/tọa độ được gửi tới Google để tính tuyến đường.
- Định vị cần HTTPS hoặc localhost và quyền của trình duyệt/hệ điều hành. Độ chính xác phụ thuộc thiết bị; có thể nhập địa chỉ bằng tay.
- Chế độ nhúng hỗ trợ ô tô, đi bộ, xe đạp, phương tiện công cộng; khả năng tìm tuyến phụ thuộc khu vực. Không có chế độ xe máy trong phần nhúng này. Đây là xem tuyến đường và thời gian dự kiến, không phải dẫn đường giọng nói theo thời gian thực.
- Địa chỉ nhập rộng hoặc sai có thể đưa tới khu vực chung. Tính năng chưa thêm chọn ghim, gợi ý địa chỉ hay Places API.
- Google có thể hiện lỗi ngay trong iframe nếu key/billing/tên miền chưa đúng hoặc không tìm được tuyến. Website không thể đọc nội dung lỗi bên trong iframe khác tên miền; liên kết mở Google Maps luôn có để tiếp tục sử dụng.

Tham khảo: [Maps Embed directions](https://developers.google.com/maps/documentation/embed/embedding-map#directions), [Maps URLs không cần API key](https://developers.google.com/maps/documentation/urls/get-started).
