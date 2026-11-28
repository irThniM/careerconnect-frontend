# So sánh việc làm

## Cách sử dụng

1. Mở danh sách việc làm, trang chi tiết hoặc trang việc làm gợi ý.
2. Bấm **So sánh** tại 2–3 tin. Thanh dưới cùng hiển thị các tin đã chọn.
3. Bấm **So sánh ngay** để mở `/jobs/compare`.
4. Đối chiếu mức lương, địa điểm, hình thức làm việc, loại công việc, vị trí, nhóm nghề, kinh nghiệm, học vấn, kỹ năng, hạn nộp, số lượng tuyển, quy mô/lĩnh vực công ty, quyền lợi, mô tả và yêu cầu chi tiết.
5. Bấm dấu **×** để bỏ một tin, **Bỏ chọn tất cả** để làm trống, hoặc **Xem tin tuyển dụng** để mở trang chi tiết và tiếp tục luồng ứng tuyển hiện có.

Trên điện thoại, vuốt ngang trong bảng để xem các cột; cột tiêu chí luôn ở bên trái. Các đoạn quyền lợi, mô tả và yêu cầu dài có thể mở/thu gọn.

## Dữ liệu và giới hạn

- Không sửa backend, schema, migration hoặc dữ liệu database. Không gọi AI, không tạo dữ liệu mẫu.
- Dùng API công khai hiện có `GET /api/jobs/{id}` để tải thông tin mới khi mở bảng. Dữ liệu thiếu hiển thị **Chưa cập nhật**, không tự suy đoán yêu cầu.
- Chỉ lưu ID, tiêu đề và tên công ty trong `sessionStorage`, khóa `careerconnect.job-comparison.v1`. Không lưu nội dung đầy đủ của tin hay thông tin ứng viên.
- Tải lại trang trong cùng tab vẫn giữ lựa chọn nếu trình duyệt cho phép lưu trữ. Danh sách không đồng bộ lên tài khoản hoặc thiết bị khác; đóng tab thường kết thúc phiên lưu trữ này.
- Khi trình duyệt chặn lưu trữ, vẫn có thể so sánh trong lần mở trang hiện tại bằng bộ nhớ tạm.
- Tối đa 3 tin khác nhau. Nút mở bảng trên thanh chọn chỉ bật từ 2 tin; nếu bỏ bớt còn 1 tin khi đang xem bảng, trang giữ cột đó và nhắc chọn thêm.
- Tin hết hạn, đóng, bị gỡ hoặc không còn công khai có thể được API trả về 404; cột đó báo không còn khả dụng. Lỗi kết nối khác có nút **Thử tải lại** riêng. Các cột tải thành công vẫn hiển thị.
- Bảng chỉ giúp đối chiếu thông tin, không chấm điểm hay tự kết luận tin nào tốt nhất.

## Kiểm tra thủ công

1. Chọn một tin: thanh chọn hiển thị 1/3 và chưa cho mở bảng. Chọn thêm một tin: **So sánh ngay** được bật.
2. Chọn đủ 3 tin rồi thử thêm tin thứ tư: nhận thông báo giới hạn và vẫn giữ 3 tin ban đầu.
3. Chuyển giữa danh sách, chi tiết và gợi ý: trạng thái đã chọn thống nhất. Bấm lại nút đã chọn để bỏ tin.
4. Mở bảng, đối chiếu với trang chi tiết từng tin; thử mở quyền lợi/mô tả/yêu cầu dài và tin thiếu một số thông tin.
5. Tải lại trang, bỏ từng tin, bỏ tất cả; kiểm tra trạng thái một tin và trạng thái trống.
6. Thu nhỏ cửa sổ hoặc mở trên điện thoại: bảng cuộn ngang, nút thao tác vẫn sử dụng được.
7. Nếu có tin đã hết hạn/đóng hoặc mạng gián đoạn, kiểm tra thông báo theo từng cột; không cần tạo hay thay đổi dữ liệu để kiểm tra các bước thông thường.

## Kiểm tra đã thực hiện — 14/11/2026

- 6 kiểm tra tự động tập trung cho giới hạn/trùng tin, lưu và khôi phục lựa chọn, dữ liệu lưu hỏng, lưu trữ bị chặn, thông báo thay đổi, và API đọc chi tiết/hủy yêu cầu/phân biệt lỗi.
- `npm run build` thành công; kiểm tra lint các file liên quan không báo lỗi.
- Kiểm tra giao diện bằng dữ liệu giả trong bộ nhớ: chọn 1–3 tin, chặn tin thứ tư, mở bảng, một cột trả 404, bỏ cột và cuộn ngang ở chiều rộng 390 px. Trang kiểm tra tạm đã được xóa; không ghi dữ liệu mẫu vào database.
- Cần người dùng kiểm tra thêm với backend và tin tuyển dụng thực tế đang chạy.

Lệnh kiểm tra riêng:

```bash
node --test scripts/test-job-comparison.mjs
npm run build
```
