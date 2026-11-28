import PlannedFeaturePage from '../../../components/planned/PlannedFeaturePage';
import { useLanguage } from '../../../i18n/language';


export default function CompanyMembersPage() {
  const { t } = useLanguage();
  return <PlannedFeaturePage title={t("Thành viên doanh nghiệp")} summary="Quản lý OWNER và RECRUITER, lời mời thành viên và quyền thao tác." phase="Core" items={['Mời theo email', 'Phân quyền theo vai trò', 'Thu hồi lời mời hoặc gỡ thành viên']} />;
}
