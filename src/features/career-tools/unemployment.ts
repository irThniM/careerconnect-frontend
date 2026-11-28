export const minimumWages2026 = {
  I: 5_310_000,
  II: 4_730_000,
  III: 4_140_000,
  IV: 3_700_000,
};

export function estimateUnemployment(averageSalary: number, paidMonths: number, region: keyof typeof minimumWages2026) {
  if (!Number.isSafeInteger(averageSalary) || averageSalary <= 0 || !Number.isSafeInteger(paidMonths) || paidMonths < 0) return null;
  const cap = minimumWages2026[region] * 5;
  const months = paidMonths < 12 ? 0 : Math.min(12, Math.max(3, Math.floor(paidMonths / 12)));
  const monthly = months ? Math.min(cap, Math.round(averageSalary * 0.6)) : 0;
  return { months, monthly, total: monthly * months, cap };
}
