export function emailContactUrl(email: string | null | undefined, subject: string): string | null {
  const value = email?.trim();
  if (!value || !/^[^\s@<>?&#]+@[^\s@<>?&#]+\.[^\s@<>?&#]+$/.test(value)) return null;
  return `mailto:${encodeURIComponent(value)}?subject=${encodeURIComponent(subject)}`;
}

export function phoneContactUrl(phone: string | null | undefined): string | null {
  const value = phone?.trim().replace(/[\s().-]/g, '');
  return value && /^\+?\d{9,15}$/.test(value) ? `tel:${value}` : null;
}

export function zaloContactUrl(phone: string | null | undefined): string | null {
  const number = phoneContactUrl(phone)?.replace(/^tel:\+?/, '');
  return number ? `https://zalo.me/${number}` : null;
}

export function applicationJobLabel(status: string | undefined): string {
  switch (status) {
    case 'OPEN': return 'Đang nhận hồ sơ';
    case 'EXPIRED': return 'Tin đã hết hạn';
    case 'CLOSED': return 'Đã ngừng nhận hồ sơ';
    default: return 'Hồ sơ đã gửi';
  }
}
