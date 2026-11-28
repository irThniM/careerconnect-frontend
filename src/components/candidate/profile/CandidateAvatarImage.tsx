import { useState } from 'react';
import { getProfileInitials } from './profileTypes';

export default function CandidateAvatarImage({ url, name, className = '' }: { url?: string | null; name: string; className?: string }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const safeUrl = url && /^https?:\/\//i.test(url) ? url : null;
  return <span className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-gradient-to-br from-blue-900 to-indigo-600 font-bold text-white ${className}`}>
    {getProfileInitials(name)}
    {safeUrl && failedUrl !== safeUrl && <img src={safeUrl} alt={`Ảnh đại diện của ${name || 'ứng viên'}`} referrerPolicy="no-referrer" onError={() => setFailedUrl(safeUrl)} className="absolute inset-0 h-full w-full object-cover" />}
  </span>;
}
