# Phiên đăng nhập theo khu vực

Cập nhật ngày 13/11/2026. Không cần migration hoặc tạo dữ liệu trong database.

## Hành vi sau khi sửa

Trước đây cả ba khu vực dùng chung `accessToken`, `accountType`, tên và email trong localStorage. Thanh đầu trang ứng viên chỉ kiểm tra có token, nên đăng nhập doanh nghiệp/admin cũng hiện như tài khoản ứng viên.

Hiện mỗi khu vực nhớ riêng một tài khoản trên cùng trình duyệt:

| Khu vực | Đường dẫn | Nơi lưu phiên |
| --- | --- | --- |
| Ứng viên | `/`, `/login`, `/jobs`, `/profile`, `/applications` | `careerconnect.auth.candidate` |
| Doanh nghiệp | `/employer/...` | `careerconnect.auth.employer` |
| Admin | `/admin/...`, `/admin-secure-login` | `careerconnect.auth.admin` |

- Đăng nhập doanh nghiệp/admin không thay thế tài khoản ứng viên đã lưu. Nếu chưa đăng nhập ứng viên, trang ứng viên hiển thị khách và nút đăng nhập.
- Đăng xuất chỉ xóa phiên của khu vực đang thao tác. Có nút đăng xuất ở trang doanh nghiệp và dashboard.
- Trang riêng tư kiểm tra đúng vai trò trước khi tải nội dung. Khi thay tài khoản hoặc đăng xuất ở tab khác, nội dung cũ được gỡ và cập nhật theo phiên mới.
- API tự lấy token của khu vực hiện tại; yêu cầu đăng nhập/đăng ký/xác minh không tự đính kèm token đang lưu. Làm mới phiên và xử lý hết phiên được tách theo khu vực.
- Phiên cũ dùng chung được chuyển vào đúng khu vực của tài khoản đó. Thông tin của những tài khoản đã bị ghi đè trước đây không thể khôi phục; đăng nhập lại tài khoản đó một lần.
- Chỉ thay cách quản lý phiên ở frontend. Backend vẫn là nơi xác thực token và kiểm tra quyền; kiểm tra giao diện không thay thế phân quyền của API.

Việc nhớ đăng nhập vẫn được giữ. Các tab cùng khu vực chia sẻ cùng một tài khoản. Các tên miền/cổng khác nhau có localStorage riêng; tính năng này tách thêm các khu vực theo đường dẫn trong cùng website.

## Kiểm tra thủ công

Khởi động lại frontend và tải lại các tab đang mở để tất cả dùng mã mới. Với bản đã triển khai, cần build/triển khai frontend mới trước.

1. Đăng nhập doanh nghiệp tại `/employer/login`, mở `/` ở tab khác. Nếu chưa có phiên ứng viên, phải thấy **Đăng nhập**, không thấy tên doanh nghiệp.
2. Đăng nhập admin tại `/admin-secure-login`, quay lại `/`. Không được hiện tên admin trên trang ứng viên.
3. Đăng nhập ứng viên tại `/login`. Chuyển lần lượt giữa ba khu vực và tải lại: tên, email, avatar, dữ liệu phải đúng tài khoản tương ứng.
4. Đăng xuất doanh nghiệp. Ứng viên và admin vẫn giữ phiên. Vào lại `/employer/dashboard` phải chuyển về đăng nhập doanh nghiệp.
5. Đăng xuất ứng viên. Trang `/` vẫn xem được; `/profile`, `/applications`, `/jobs/recommended` phải chuyển về `/login` dù còn phiên admin/doanh nghiệp.
6. Mở hai tab cùng khu vực. Đăng xuất hoặc đổi tài khoản ở một tab: tab còn lại phải cập nhật, không giữ hồ sơ/ảnh của tài khoản trước.
7. Dùng tài khoản ứng viên đăng nhập cổng doanh nghiệp hoặc admin: phải báo sai cổng; các phiên khác không bị thay thế.
8. Đóng rồi mở lại trình duyệt: mỗi khu vực chỉ nhớ tài khoản riêng của nó. Phiên thật hết hạn sẽ yêu cầu đăng nhập lại khi API xác thực.

## Kiểm tra tự động

Đã chạy 43 kiểm tra ngoại tuyến cho phiên đăng nhập và hồ sơ/ảnh đại diện liên quan; tất cả đạt. Bao gồm tách vai trò, chuyển phiên cũ, đăng xuất riêng, đổi tài khoản, phản hồi trễ và làm mới token đồng thời. Không tạo dữ liệu hoặc gọi API thật.

Frontend TypeScript + Vite build thành công sau các chỉnh sửa cuối. Kiểm tra lint các file liên quan không có lỗi; còn hai cảnh báo về cập nhật state trong effect ở Dashboard và AdminSidebar.

```bash
node --test scripts/test-auth-session.mjs scripts/test-candidate-avatar.mjs
npm run build
```

Chưa thực hiện đăng nhập bằng tài khoản thật trong trình duyệt cho thay đổi này; dùng danh sách trên để kiểm tra cùng backend.
