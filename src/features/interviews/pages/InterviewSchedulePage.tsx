import PlannedFeaturePage from '../../../components/planned/PlannedFeaturePage';
import { useLanguage } from '../../../i18n/language';


export default function InterviewSchedulePage() {
  const { t } = useLanguage();
  return <PlannedFeaturePage title={t("Lịch phỏng vấn")} summary="Đề xuất lịch gắn với hồ sơ ứng tuyển để hai bên xác nhận, đổi hoặc hủy." phase="Core" items={['Đề xuất thời gian và ghi chú', 'Ứng viên xác nhận, từ chối hoặc đề nghị đổi lịch', 'Theo dõi lịch sử và trạng thái cuộc hẹn']} />;
}
