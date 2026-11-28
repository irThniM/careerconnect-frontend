import { Link, useLocation } from 'react-router-dom';
import { useLanguage } from '../../../i18n/language';

type Stage = 'setup' | 'pending' | 'company' | 'member' | 'restricted';

const stages = {
  setup: { status: 'Chưa thiết lập', detail: 'Tạo doanh nghiệp và đối chiếu giấy phép, hoặc xin gia nhập một doanh nghiệp đã xác minh.' },
  pending: { status: 'Đang chờ chủ doanh nghiệp duyệt', detail: 'Công ty đã xác minh giấy phép. Sau khi chủ doanh nghiệp duyệt yêu cầu, hãy đăng nhập lại để mở các chức năng.' },
  company: { status: 'Chưa xác minh giấy phép', detail: 'Chủ doanh nghiệp tải bản PDF giấy phép kinh doanh để hệ thống đối chiếu mã số thuế và thông tin doanh nghiệp.' },
  member: { status: 'Chưa xác minh giấy phép', detail: 'Hãy liên hệ chủ doanh nghiệp để hoàn tất đối chiếu giấy phép kinh doanh.' },
  restricted: { status: 'Doanh nghiệp đang bị hạn chế', detail: 'Hãy liên hệ người quản lý doanh nghiệp hoặc quản trị viên để kiểm tra trạng thái hồ sơ.' },
} satisfies Record<Stage, { status: string; detail: string }>;

export default function EmployerVerificationPanel({ stage, companyName, showAction = true }: {
  stage: Stage;
  companyName?: string;
  showAction?: boolean;
}) {
  const { t } = useLanguage();
  const location = useLocation();
  const { status, detail } = stages[stage];
  return <section className="max-w-4xl rounded-2xl border border-outline-variant bg-surface-container-lowest p-5 text-on-surface shadow-sm sm:p-6">
    <div className="flex items-start gap-3">
      <span className="material-symbols-outlined rounded-xl bg-primary-fixed p-2 text-on-primary-fixed" aria-hidden="true">verified_user</span>
      <div>
        <h2 className="text-xl font-bold">{t('Hoàn tất xác thực nhà tuyển dụng')}</h2>
        <p className="mt-1 text-sm text-on-surface-variant">{t('Xác thực email và doanh nghiệp để mở các chức năng tuyển dụng.')}</p>
      </div>
    </div>
    <dl className="mt-4 grid gap-3 sm:grid-cols-2">
      <div className="rounded-xl border border-outline-variant/70 p-3">
        <dt className="text-sm font-semibold">{t('Xác thực email')}</dt>
        <dd className="mt-1 inline-flex items-center gap-1.5 text-sm text-on-surface-variant">
          <span className="material-symbols-outlined text-lg text-primary" aria-hidden="true">check_circle</span>{t('Email đã xác thực')}
        </dd>
      </div>
      <div className="rounded-xl border border-outline-variant/70 p-3">
        <dt className="text-sm font-semibold">{t('Xác thực doanh nghiệp')}</dt>
        <dd className="mt-1 text-sm font-semibold text-primary">{t(status)}</dd>
        {companyName && <dd className="mt-1 break-words text-sm font-semibold">{companyName}</dd>}
        <dd className="mt-1 text-sm leading-5 text-on-surface-variant">{t(detail)}</dd>
      </div>
    </dl>
    {showAction && stage !== 'restricted' && stage !== 'member' && <Link
      to={stage === 'company' ? '/employer/profile#legal-info' : stage === 'setup' ? '/employer/dashboard' : '/employer/login'}
      state={stage === 'setup' ? location.state : undefined}
      className="mt-4 inline-flex rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:underline focus-visible:outline-primary">
      {t(stage === 'company' ? 'Xác minh giấy phép kinh doanh' : stage === 'setup' ? 'Thiết lập doanh nghiệp' : 'Đăng nhập lại')}
    </Link>}
  </section>;
}
