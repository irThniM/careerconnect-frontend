import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../../i18n/language';
import './candidate-auth.css';

type Props = {
  children: ReactNode;
  image: string;
  link: string;
  label: string;
};

export default function CandidateAuthLayout({ children, image, link, label }: Props) {
  const { t } = useLanguage();
  return <main className="flex flex-1 items-center bg-surface py-8 text-on-surface md:py-12">
    <div className="mx-auto grid w-full max-w-[70rem] items-center gap-12 px-5 md:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)] md:px-8 lg:gap-20">
      <div className="mx-auto w-full max-w-md">{children}</div>
      <aside className="hidden min-w-0 md:block">
        <img src={import.meta.env.BASE_URL + image} className="h-[clamp(20rem,52vh,32rem)] w-full object-cover" alt="" />
        <Link to={link} className="flex items-center justify-between border-b border-outline-variant py-3 text-sm font-semibold text-primary underline-offset-4 hover:underline">
          {t(label)} <span aria-hidden="true">↗</span>
        </Link>
      </aside>
    </div>
  </main>;
}
