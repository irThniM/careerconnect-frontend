import { getProfileInitials } from '../../components/candidate/profile/profileTypes';
import { cvSections, getCvPortfolioUrl, hasCvEntry, readCvList, type CvDraft, type CvSectionKey, type CvTemplate } from './cvDocument';
import { useLanguage } from '../../i18n/language';


type Props = {
  draft: CvDraft;
  template: CvTemplate;
  photo: string | null;
  showPortrait: boolean;
  onPhotoError: () => void;
};

function EntrySection({ draft, sectionKey }: { draft: CvDraft; sectionKey: CvSectionKey }) {
  const section = cvSections.find(item => item.key === sectionKey)!;
  const entries = draft.sections[sectionKey].filter(hasCvEntry);
  if (!entries.length) return null;
  return <section className="cv-section">
    <h3>{section.title}</h3>
    {entries.map(entry => {
      const organization = entry.organization.trim();
      const title = entry.title.trim();
      return <div className="cv-entry" key={entry.id}>
        <div className="cv-entry-head">
          <div className="cv-entry-title">
            {(organization || title) && <h4>{organization || title}</h4>}
            {organization && title && <p>{title}</p>}
          </div>
          {entry.period.trim() && <span className="cv-period">{entry.period.trim()}</span>}
        </div>
        {entry.description.trim() && <p className="cv-prose">{entry.description.trim()}</p>}
      </div>;
    })}
  </section>;
}

function ListSection({ title, value }: { title: string; value: string }) {
  const items = readCvList(value);
  return items.length ? <section className="cv-section">
    <h3>{title}</h3>
    <ul className="cv-list">{items.map(item => <li key={item}>{item}</li>)}</ul>
  </section> : null;
}

export default function CvPreview({ draft, template, photo, showPortrait, onPhotoError }: Props) {
  const { t } = useLanguage();
  const editorial = template === 'minimal';
  const blue = template === 'modern';
  const portfolio = getCvPortfolioUrl(draft.portfolio);
  const contactFields = [
    { label: 'Email', value: draft.email.trim() },
    { label: 'Điện thoại', value: draft.phone.trim() },
    { label: 'Địa chỉ', value: draft.address.trim() },
    { label: 'Portfolio', value: draft.portfolio.trim(), href: portfolio },
  ].filter(item => item.value);
  const contacts = contactFields.length > 0 && <ul className="cv-contacts">
    {contactFields.map(item => <li key={item.label}>
      <span className="cv-contact-label">{item.label}</span>
      {item.href ? <a href={item.href} target="_blank" rel="noreferrer">{item.value}</a> : <span>{item.value}</span>}
    </li>)}
  </ul>;
  const portrait = showPortrait && <div className="cv-portrait">
    {photo ? <img src={photo} alt={t("Ảnh chân dung trong CV")} onError={onPhotoError} referrerPolicy="no-referrer" />
      : <span aria-hidden="true">{getProfileInitials(draft.name)}</span>}
  </div>;
  const identity = <div className="cv-identity">
    <h2>{draft.name.trim() || t("Họ và tên")}</h2>
    {draft.position.trim() && <p>{draft.position.trim()}</p>}
  </div>;
  const summary = draft.summary.trim() && <section className="cv-section cv-summary">
    <h3>{t("Giới thiệu")}</h3><p className="cv-prose">{draft.summary.trim()}</p>
  </section>;
  const lists = <>
    <ListSection title={t("Kỹ năng")} value={draft.skills} />
    <ListSection title={t("Ngoại ngữ")} value={draft.languages} />
  </>;
  let order: CvSectionKey[] = ['education', 'workExperiences', 'projects', 'certifications'];
  if (blue) order = ['workExperiences', 'education', 'projects', 'certifications'];
  if (template === 'business') order = ['workExperiences', 'projects', 'certifications', 'education'];
  if (template === 'studio') order = ['projects', 'workExperiences', 'education', 'certifications'];
  const history = order.map(key => <EntrySection key={key} draft={draft} sectionKey={key} />);

  if (template === 'academic' || template === 'business' || template === 'studio') {
    return <article className={`cv-document cv-document--${template}`} lang="vi" aria-label={t("Bản xem trước CV")}>
      <header className="cv-masthead">{identity}{portrait}</header>
      {template === 'academic' ? <div className="cv-history">
        {contacts}{summary}{history}{lists}
      </div> : <div className="cv-columns">
        <div className="cv-history">{summary}{history}</div>
        <div className="cv-rail">
          {contacts && <section className="cv-section"><h3>{t("Liên hệ")}</h3>{contacts}</section>}
          {lists}
        </div>
      </div>}
    </article>;
  }

  return <article className={`cv-document cv-document--${template}`} lang="vi" aria-label={t("Bản xem trước CV")}>
    {blue ? <div className="cv-columns">
      <div className="cv-rail">
        <header>{portrait}{identity}{contacts}</header>
        {lists}{summary}
      </div>
      <div className="cv-history">{history}</div>
    </div> : editorial ? <>
      <header className="cv-masthead">{identity}{portrait}</header>
      <div className="cv-columns">
        <div className="cv-rail">
          {contacts && <section className="cv-section"><h3>{t("Liên hệ")}</h3>{contacts}</section>}
          {lists}
        </div>
        <div className="cv-history">{summary}{history}</div>
      </div>
    </> : <>
      <header className="cv-masthead">{portrait}<div>{identity}{contacts}</div></header>
      <div className="cv-history">{summary}{history}{lists}</div>
    </>}
  </article>;
}
