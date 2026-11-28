# Bản đồ Geoapify cho CareerConnect

## Cấu hình đang dùng

Mục **Địa điểm công ty** trên trang chi tiết việc làm sử dụng Leaflet và Geoapify. Liên kết **Mở trong Google Maps** tìm theo địa chỉ công ty và mở một tab mới.

Key được cấu hình trong `.env.local` ở thư mục frontend:

```dotenv
VITE_GEOAPIFY_API_KEY=KEY_CUA_BAN
```

Key local đã được điền trong lần chuyển đổi ngày 12/11/2026; không ghi giá trị thật vào tài liệu. `.env.local` đã được Git bỏ qua. Nếu frontend đang chạy, dừng và chạy lại `npm run dev` để nhận cấu hình mới.

Khi đưa lên Vercel, thêm biến `VITE_GEOAPIFY_API_KEY` trong Environment Variables của project frontend rồi triển khai lại. Vite đọc biến lúc build. Đây là key cho trình duyệt, có thể nhìn thấy trong các yêu cầu bản đồ; biến môi trường không biến nó thành bí mật phía máy chủ.

Trong [Geoapify MyProjects](https://myprojects.geoapify.com/), chọn project → API Keys và giới hạn **allowed origins** cho đúng website đang dùng, ví dụ:

```text
http://localhost:5173
http://127.0.0.1:5173
https://careerconnect-frontend-tri.vercel.app
```

Điều chỉnh cổng hoặc tên miền theo môi trường thực tế. Geoapify cũng có thể giới hạn theo HTTP referrer; cấu hình phải phù hợp với website. Nếu bị lỗi quyền sau khi giới hạn key, kiểm tra origin/cổng của trang đang mở.

## Hiển thị trên trang chi tiết

- Bản đồ lấy địa chỉ từ hồ sơ công ty. Địa điểm làm việc đã ghi trong tin tuyển dụng vẫn nằm trong phần tóm tắt tin.
- Ghim xuất hiện khi Geoapify trả về kết quả cấp địa chỉ với độ tin cậy phù hợp. Khi dữ liệu chỉ xác định được đường hoặc khu vực, bản đồ hiển thị khu vực và giải thích độ chính xác.
- Khi thiếu cấu hình Geoapify hoặc bản đồ gặp lỗi, địa chỉ và liên kết Google Maps vẫn sử dụng được nếu công ty đã cung cấp địa chỉ.
- Mục chia sẻ sao chép liên kết công khai của tin tuyển dụng. Trình duyệt hỗ trợ chia sẻ hệ thống sẽ có thêm nút **Chia sẻ**.

Tài liệu kỹ thuật: [Geoapify Geocoding](https://apidocs.geoapify.com/docs/geocoding/), [Geoapify Map Tiles](https://apidocs.geoapify.com/docs/maps/), [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started).

## Kiểm tra

Chạy `node --test scripts/test-geoapify.mjs` để kiểm tra phân biệt địa chỉ chính xác, kết quả theo khu vực và lỗi kết nối. Mở một tin có địa chỉ công ty để kiểm tra bản đồ, liên kết Google Maps và thao tác sao chép.
