export default function HomeIcon({ name, className = '' }: { name: string; className?: string }) {
  return <span className={`inline-flex shrink-0 items-center justify-center leading-none ${className}`} aria-hidden="true">
    <span className="material-symbols-outlined block !text-[1em] !leading-none">{name}</span>
  </span>;
}
