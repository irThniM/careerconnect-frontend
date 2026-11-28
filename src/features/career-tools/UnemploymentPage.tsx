import { useState } from 'react';
import { estimateUnemployment, minimumWages2026 } from './unemployment';
import { useLanguage } from '../../i18n/language';


const money = new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' });
const inputClass = 'mt-1 block w-full rounded-lg border border-outline-variant bg-surface p-3 text-on-surface';

export default function UnemploymentPage() {
  const { t } = useLanguage();
  const [salary, setSalary] = useState('');
  const [months, setMonths] = useState('');
  const [region, setRegion] = useState<keyof typeof minimumWages2026>('I');
  const result = salary && months ? estimateUnemployment(Number(salary), Number(months), region) : null;
  return <div className="mx-auto w-full max-w-4xl px-4 py-10">
    <h1 className="text-3xl font-bold">{t("Tính trợ cấp thất nghiệp")}</h1>
    <p className="my-4 text-on-surface-variant">Ước tính cho người có tháng đóng bảo hiểm thất nghiệp cuối cùng trong năm 2026 và đáp ứng điều kiện hưởng.</p>
    <div className="grid gap-5 md:grid-cols-2">
      <div className="space-y-4 rounded-xl border border-outline-variant bg-surface p-5">
        <label className="block font-semibold">{t("Lương bình quân 6 tháng đóng gần nhất (đồng/tháng)")}
          <input type="number" min="1" step="1" placeholder={t("Ví dụ 12000000")} value={salary} onChange={e => setSalary(e.target.value)} className={inputClass} />
        </label>
        <p className="text-sm text-on-surface-variant">Cộng tiền lương làm căn cứ đóng bảo hiểm thất nghiệp của 6 tháng đó rồi chia 6.</p>
        <label className="block font-semibold">{t("Số tháng đóng chưa dùng để hưởng trợ cấp")}
          <input type="number" min="0" step="1" placeholder={t("Ví dụ 36")} value={months} onChange={e => setMonths(e.target.value)} className={inputClass} />
        </label>
        <label className="block font-semibold">{t("Vùng lương ở tháng đóng cuối")}
          <select className={inputClass} value={region} onChange={e => setRegion(e.target.value as keyof typeof minimumWages2026)}>
            {Object.entries(minimumWages2026).map(([key, wage]) => <option key={key} value={key}>{t("Vùng")}{' '}{key} · {money.format(wage)}{t("/tháng")}</option>)}
          </select>
        </label>
      </div>
      <section aria-live="polite" className="rounded-xl bg-surface-container-high p-6">
        <h2 className="text-lg font-bold">{t("Mức hưởng ước tính")}</h2>
        {result ? result.months ? <>
          <p className="my-3 text-2xl font-bold text-primary">{money.format(result.monthly)}{' '}{t("/ tháng")}</p>
          <p>{t("Thời gian hưởng dự kiến")}{' '}<strong>{result.months}{' '}{t("tháng")}</strong>.</p>
          <p>{t("Tổng nếu nhận đủ kỳ")}{' '}<strong>{money.format(result.total)}</strong>.</p>
          <p className="mt-4 text-sm">Mức hằng tháng bằng 60% lương bình quân, giới hạn {money.format(result.cap)} ở vùng {region}.</p>
        </> : <p className="mt-3">{t("Chưa đủ 12 tháng đóng để tính trợ cấp.")}</p> :
          <p className="mt-3">{salary && months ? t("Hãy nhập lương là số nguyên dương và số tháng là số nguyên từ 0 trở lên.") : t("Điền mức lương và số tháng đóng để xem kết quả.")}</p>}
      </section>
    </div>
    <p className="mt-6 text-sm leading-relaxed">Khi xét hồ sơ, cơ quan có thẩm quyền còn kiểm tra điều kiện nghỉ việc, khoảng thời gian đóng và hạn nộp hồ sơ. Xem <a className="text-primary underline" href="https://baochinhphu.vn/bon-dieu-kien-huong-tro-cap-that-nghiep-tu-2026-102260116155112955.htm">điều kiện và cách tính theo Luật Việc làm</a> và <a className="text-primary underline" href="https://vanban.chinhphu.vn/?classid=1&docid=215832&pageid=27160&typegroupid=4">bảng vùng lương theo Nghị định 293/2025/NĐ-CP</a>.</p>
  </div>;
}
