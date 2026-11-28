import type { MatchExplanation } from '../types';
import { useLanguage } from '../../../i18n/language';


interface MatchExplanationPanelProps {
  matchExplanation: MatchExplanation | null | undefined;
  title?: string;
}

/** Render only evidence supplied by the matching API; the current similarity percentage is not an explanation. */
export default function MatchExplanationPanel({ matchExplanation, title = 'Giải thích độ phù hợp' }: MatchExplanationPanelProps) {
  const { t } = useLanguage();
  if (!matchExplanation) return null;

  const { matchedSkills, missingSkills, explanation } = matchExplanation;
  if (!explanation && matchedSkills.length === 0 && missingSkills.length === 0) return null;

  return (
    <section className="rounded-xl border border-indigo-100 bg-white p-4">
      <h3 className="font-semibold text-slate-900">{title}</h3>
      {explanation && <p className="mt-2 text-sm text-slate-600">{explanation}</p>}
      {matchedSkills.length > 0 && <div className="mt-3 flex flex-wrap gap-2" aria-label={t("Kỹ năng đã ghi nhận trong hồ sơ hiện tại")}>
        {matchedSkills.map((skill) => <span key={skill} className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs text-emerald-800">{skill}</span>)}
      </div>}
      {missingSkills.length > 0 && <p className="mt-3 text-xs text-slate-500">{t("Chưa ghi nhận trong danh sách kỹ năng hồ sơ hiện tại:")}{' '}{missingSkills.join(', ')}</p>}
    </section>
  );
}
