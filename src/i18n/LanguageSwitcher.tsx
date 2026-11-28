import { useEffect, useId, useRef } from 'react';
import { useLanguage } from './language';

// Flag artwork: https://flagpedia.net/download/api
const languages = [
  { code: 'vi', name: 'Tiếng Việt', flag: 'vn' },
  { code: 'en', name: 'English', flag: 'gb' },
  { code: 'ja', name: '日本語', flag: 'jp' },
  { code: 'ko', name: '한국어', flag: 'kr' },
  { code: 'zh-Hans', name: '简体中文', flag: 'cn' },
  { code: 'zh-Hant', name: '繁體中文', flag: 'tw' },
  { code: 'th', name: 'ไทย', flag: 'th' },
  { code: 'id', name: 'Bahasa Indonesia', flag: 'id' },
  { code: 'ms', name: 'Bahasa Melayu', flag: 'my' },
  { code: 'fil', name: 'Filipino', flag: 'ph' },
  { code: 'hi', name: 'हिन्दी', flag: 'in' },
  { code: 'ar', name: 'العربية', flag: 'sa' },
  { code: 'fr', name: 'Français', flag: 'fr' },
  { code: 'de', name: 'Deutsch', flag: 'de' },
  { code: 'es', name: 'Español', flag: 'es' },
  { code: 'it', name: 'Italiano', flag: 'it' },
  { code: 'pt', name: 'Português', flag: 'pt' },
  { code: 'ru', name: 'Русский', flag: 'ru' },
  { code: 'tr', name: 'Türkçe', flag: 'tr' },
  { code: 'nl', name: 'Nederlands', flag: 'nl' },
] as const;

function Flag({ country }: { country: string }) {
  const url = new URL(`./flags/${country}.png`, import.meta.url).href;
  return <img src={url} alt="" width={24} height={18} className="h-[18px] w-6 shrink-0 rounded-sm object-cover ring-1 ring-outline-variant/50" />;
}

export default function LanguageSwitcher() {
  const { language, changeLanguage, t } = useLanguage();
  const current = language === 'en' ? languages[1] : languages[0];
  const details = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const optionsId = useId();
  const label = t('Ngôn ngữ giao diện');

  useEffect(() => {
    function dismiss(event: PointerEvent) {
      if (details.current?.open && event.target instanceof Node && !details.current.contains(event.target)) {
        details.current.open = false;
      }
    }

    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, []);

  function closeAndFocus() {
    if (details.current) details.current.open = false;
    trigger.current?.focus();
  }

  return <details ref={details} className="group relative shrink-0"
    onBlur={event => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
    }}
    onKeyDown={event => {
      if (event.key !== 'Escape' || !event.currentTarget.open) return;
      event.preventDefault();
      event.stopPropagation();
      closeAndFocus();
    }}>
    <summary ref={trigger} aria-label={`${label}: ${current.name}`} aria-controls={optionsId} title={label}
      className="flex h-9 min-w-9 list-none items-center justify-center gap-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-1.5 text-xs font-bold text-on-surface transition-colors hover:border-primary hover:bg-primary-fixed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary group-open:border-primary sm:px-2 [&::-webkit-details-marker]:hidden">
      <Flag country={current.flag} />
      <span className="hidden sm:inline" aria-hidden="true">{language.toUpperCase()}</span>
      <span className="material-symbols-outlined hidden text-base group-open:rotate-180 sm:inline" aria-hidden="true">expand_more</span>
    </summary>

    <ul id={optionsId} aria-label={label}
      className="absolute right-0 top-full z-50 mt-2 max-h-[min(22rem,45dvh)] w-48 max-w-[calc(100vw-1rem)] overflow-y-auto overscroll-contain rounded-xl border border-outline-variant bg-surface-container-lowest p-1.5 shadow-lg">
      {languages.map(({ code, name, flag }) => {
        const available = code === 'vi' || code === 'en';
        const selected = code === language;

        return <li key={code}>
          <button type="button" disabled={!available} aria-pressed={selected}
            onClick={() => {
              if (!available) return;
              changeLanguage(code);
              closeAndFocus();
            }}
            className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-start text-sm text-on-surface enabled:hover:bg-surface-container-high enabled:focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-55 aria-pressed:bg-primary-fixed aria-pressed:font-semibold aria-pressed:text-on-primary-fixed">
            <Flag country={flag} />
            <span lang={code} dir="auto" className="min-w-0 flex-1">{name}</span>
            {selected && <span className="material-symbols-outlined text-base" aria-hidden="true">check</span>}
          </button>
        </li>;
      })}
    </ul>
  </details>;
}
