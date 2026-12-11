export function signedPaymentReturn(search: URLSearchParams, reference: string | null) {
  if (!reference || reference !== search.get('vnp_TxnRef') || !search.get('vnp_SecureHash')
    || search.get('vnp_ResponseCode') !== '00' || search.get('vnp_TransactionStatus') !== '00') return null;

  // The API verifies the signature and compares the signed fields with the stored order.
  const fields = new Map<string, string>();
  for (const [name, value] of search) {
    if (!name.startsWith('vnp_')) continue;
    if (fields.has(name)) return null;
    fields.set(name, value);
  }
  return Object.fromEntries(fields);
}
