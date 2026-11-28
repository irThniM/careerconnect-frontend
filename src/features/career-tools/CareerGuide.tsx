import { Link, useParams } from 'react-router-dom';
import { useLanguage } from '../../i18n/language';


const articles = [
  {
    slug: 'viet-cv', topic: 'Hồ sơ', title: 'Biến một đồ án thành kinh nghiệm trong CV',
    intro: 'Một nhà tuyển dụng đọc mục dự án để hiểu em đã tự làm phần nào. Hãy bắt đầu từ một việc cụ thể mà em có thể trình diễn.',
    sections: [
      ['Chọn phần liên quan đến vị trí', 'Với vị trí frontend, hãy chọn một màn hình có xử lý trạng thái tải, lỗi và dữ liệu rỗng. Với vị trí backend, có thể chọn luồng phân quyền hoặc quy trình thanh toán em đã triển khai.'],
      ['Viết một dòng có bằng chứng', 'Ví dụ cho vị trí QA: “Thiết kế 12 ca kiểm thử cho luồng ứng tuyển, ghi nhận 3 lỗi và kiểm tra lại sau khi sửa”. Thay các con số ví dụ bằng kết quả thực tế của em.'],
      ['Cho người đọc xem kết quả', 'Đặt liên kết bản demo hoặc kho mã cạnh tên dự án. Mở thử liên kết trong cửa sổ ẩn danh và kiểm tra bản PDF sau khi xuất, nhất là dấu tiếng Việt và ảnh đại diện.'],
    ],
    action: 'Mở trình tạo CV', to: '/profile/cv-builder',
  },
  {
    slug: 'phong-van', topic: 'Phỏng vấn', title: 'Chuẩn bị câu trả lời từ một tình huống thật',
    intro: 'Chọn một lần em phải đưa ra quyết định khó trong dự án. Tập kể câu chuyện trong hai phút để dành thời gian cho câu hỏi tiếp theo.',
    sections: [
      ['Đọc lại yêu cầu tuyển dụng', 'Gạch dưới hai yêu cầu quan trọng nhất. Với từng yêu cầu, ghi tên một tính năng, tài liệu hoặc sản phẩm mà em có thể dùng để minh họa.'],
      ['Kể phần việc của chính mình', 'Nếu được hỏi về lỗi khó nhất, hãy mô tả người dùng gặp gì, em đã thử cách nào, nguyên nhân cuối cùng là gì và em xác nhận bản sửa bằng cách nào.'],
      ['Chuẩn bị một câu hỏi ngược', 'Thử hỏi “Trong tháng đầu, một bạn mới ở vị trí này thường bàn giao sản phẩm gì?”. Câu trả lời giúp em hình dung kỳ vọng thực tế và cách nhóm đánh giá công việc.'],
    ],
    action: 'Xem yêu cầu trong tin tuyển dụng', to: '/jobs',
  },
  {
    slug: 'doc-offer', topic: 'Lương & phúc lợi', title: 'Đối chiếu hai thư mời nhận việc',
    intro: 'Ghi các điều kiện của hai vị trí vào hai cột. Một mức lương ghi theo tháng chỉ có ý nghĩa khi em biết khoản nào chắc chắn nhận được.',
    sections: [
      ['Tách các khoản thu nhập', 'Ghi riêng lương cố định, phụ cấp, thưởng theo kết quả và lương thử việc. Hỏi rõ con số được trao đổi là trước hay sau các khoản khấu trừ.'],
      ['Tính chi phí của một ngày đi làm', 'So sánh thời gian di chuyển vào giờ cao điểm, chi phí gửi xe và số ngày phải tới văn phòng. Hai việc có cùng lương tháng vẫn có thể có chi phí rất khác nhau.'],
      ['Xác nhận bằng văn bản', 'Nếu thư mời chưa ghi lịch làm việc hoặc ngày đánh giá sau thử việc, gửi lại một email ngắn để xác nhận trước khi phản hồi. Lưu bản cuối cùng để đối chiếu khi nhận việc.'],
    ],
    action: 'Tra cứu mức lương đang tuyển', to: '/cong-cu/tra-cuu-luong',
  },
];

export default function CareerGuide() {
  const { t } = useLanguage();
  const { slug } = useParams();
  const article = articles.find(item => item.slug === slug);
  return <div className="mx-auto w-full max-w-5xl px-4 py-10 text-on-surface">
    {slug ? <>
      <Link className="font-semibold text-primary hover:underline" to="/cam-nang">{t("← Cẩm nang nghề nghiệp")}</Link>
      {article ? <article className="mt-5 max-w-3xl rounded-2xl border border-outline-variant bg-surface p-6 sm:p-10">
        <p className="text-sm font-semibold text-primary">{t(article.topic)}</p>
        <h1 className="my-3 text-3xl font-bold">{t(article.title)}</h1>
        <p className="leading-relaxed text-on-surface-variant">{t(article.intro)}</p>
        {article.sections.map(([heading, body]) => <section key={t(heading)} className="mt-6">
          <h2 className="mb-2 text-lg font-bold">{t(heading)}</h2><p className="leading-relaxed">{t(body)}</p>
        </section>)}
        <Link to={article.to} className="mt-8 inline-block font-bold text-primary hover:underline">{t(article.action)} →</Link>
      </article> : <h1 className="mt-4 text-xl">{t("Không tìm thấy bài hướng dẫn này.")}</h1>}
    </> : <>
      <h1 className="mb-6 text-3xl font-bold">{t("Cẩm nang nghề nghiệp")}</h1>
      <div className="grid gap-4 md:grid-cols-3">{articles.map(item =>
        <Link key={item.slug} to={'/cam-nang/' + item.slug} className="group rounded-xl border border-outline-variant bg-surface p-5 hover:border-primary">
          <p className="text-sm font-bold text-primary">{t(item.topic)}</p>
          <h2 className="my-3 text-xl font-bold group-hover:underline">{t(item.title)}</h2>
          <p className="text-sm leading-relaxed text-on-surface-variant">{t(item.intro)}</p>
        </Link>)}</div>
    </>}
  </div>;
}
