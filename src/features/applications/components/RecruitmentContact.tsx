import { useState } from 'react';
import { emailContactUrl, phoneContactUrl, zaloContactUrl } from '../../../utils/recruitmentContacts';
import { useLanguage } from '../../../i18n/language';


export default function RecruitmentContact({ title, email, phone, subject, showZalo = false }: {
  title: string; email?: string | null; phone?: string | null; subject: string; showZalo?: boolean;
}) {
  const { t } = useLanguage();
  const [notice, setNotice] = useState('');
  const emailUrl = emailContactUrl(email, subject);
  const phoneUrl = phoneContactUrl(phone);
  const zaloUrl = showZalo ? zaloContactUrl(phone) : null;
  const copyPhone = async () => {
    try {
      await navigator.clipboard.writeText(phone || '');
      setNotice('Đã sao chép số điện thoại.');
    } catch { setNotice('Chưa sao chép được. Bạn có thể chọn và sao chép số hiển thị bên dưới.'); }
  };
  return <section className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
    <h3 className="text-sm font-bold text-slate-900">{title}</h3>
    <div className="mt-2 space-y-2 break-words text-sm text-slate-700">
      {email && <p>Email: {emailUrl ? <a href={emailUrl} className="font-semibold text-blue-900 underline">{email}</a> : email}</p>}
      {phone && <div className="flex flex-wrap items-center gap-2"><p>{t("Điện thoại:")}{' '}{phoneUrl ? <a href={phoneUrl} className="font-semibold text-blue-900 underline">{phone}</a> : <span className="select-all">{phone}</span>}</p><button type="button" onClick={copyPhone} className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold hover:bg-slate-100">{t("Sao chép số")}</button></div>}
      {!email && !phone && <p>{t("Chưa có thông tin liên hệ được cung cấp.")}</p>}
    </div>
    {zaloUrl && <a href={zaloUrl} target="_blank" rel="noreferrer"
      className="mt-2 inline-flex rounded-lg border border-outline-variant bg-surface-container-lowest px-3 py-1.5 text-sm font-semibold text-primary hover:bg-surface-container">{t('Mở Zalo theo số điện thoại')}</a>}
    {phone && !zaloUrl && <p className="mt-2 text-xs text-slate-500">{t("Có thể dùng số này để tự liên hệ qua điện thoại hoặc tìm trên Zalo.")}</p>}
    {notice && <p role="status" className="mt-2 text-xs text-slate-600">{notice}</p>}
  </section>;
}
