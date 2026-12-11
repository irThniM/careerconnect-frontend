export default function PaymentStatusIcon({ status }: { status: 'checking' | 'success' }) {
  if (status === 'checking') {
    return <span aria-hidden="true" className="mt-0.5 size-6 shrink-0 rounded-full border-2 border-current border-r-transparent text-primary motion-safe:animate-spin" />;
  }

  return <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-secondary-container text-on-secondary-container motion-safe:animate-[payment-confirmed_240ms_ease-out]">
    <span className="material-symbols-outlined text-xl">check</span>
  </span>;
}
