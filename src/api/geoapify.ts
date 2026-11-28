export type CompanyMapPoint = {
  lat: number;
  lon: number;
  label: string;
  precision: 'address' | 'street' | 'area';
};

class MapRequestError extends Error {}

const invalidResponse = () => new MapRequestError('Dữ liệu bản đồ chưa hợp lệ. Vui lòng thử lại sau.');
const cancelled = () => new DOMException('Yêu cầu đã được hủy.', 'AbortError');
const objectOf = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : null;
const validPoint = (lat: unknown, lon: unknown): boolean =>
  typeof lat === 'number' && Number.isFinite(lat) && Math.abs(lat) <= 90
  && typeof lon === 'number' && Number.isFinite(lon) && Math.abs(lon) <= 180;

async function requestJson(query: Record<string, string>, apiKey: string, signal?: AbortSignal): Promise<unknown> {
  if (signal?.aborted) throw cancelled();
  if (!apiKey.trim()) throw new MapRequestError('Bản đồ trong web chưa được cấu hình.');

  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  let timedOut = false;
  const timer = setTimeout(() => { timedOut = true; controller.abort(); }, 15000);
  try {
    const params = new URLSearchParams({ ...query, apiKey: apiKey.trim() });
    const response = await fetch(`https://api.geoapify.com/v1/geocode/search?${params}`, {
      signal: controller.signal, credentials: 'omit', referrerPolicy: 'strict-origin-when-cross-origin',
    });
    if (response.status === 401 || response.status === 403)
      throw new MapRequestError('Dịch vụ bản đồ chưa được cấp quyền cho website này.');
    if (response.status === 429)
      throw new MapRequestError('Bản đồ đang nhận quá nhiều yêu cầu hoặc đã hết hạn mức. Vui lòng thử lại sau.');
    if (!response.ok) throw new MapRequestError('Dịch vụ bản đồ đang gián đoạn. Vui lòng thử lại sau.');
    const data: unknown = await response.json();
    if (signal?.aborted) throw cancelled();
    return data;
  } catch (error) {
    if (signal?.aborted) throw cancelled();
    if (timedOut) throw new MapRequestError('Tìm bản đồ mất quá nhiều thời gian. Vui lòng thử lại.');
    if (error instanceof MapRequestError) throw error;
    // Never expose provider response bodies or fetch URLs, which can contain the key.
    throw new MapRequestError('Chưa kết nối được bản đồ. Hãy kiểm tra mạng rồi thử lại.');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

function houseNumber(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, '').toUpperCase() : '';
}

export async function findCompanyMapPoint(
  companyAddress: string, apiKey: string, signal?: AbortSignal,
): Promise<CompanyMapPoint | null> {
  const address = companyAddress.trim().replace(/^số(?:\s+nhà)?\s+(?=\d)/iu, '');
  if (address.length < 2 || address.length > 500)
    throw new MapRequestError('Địa chỉ công ty chưa hợp lệ.');

  const data = objectOf(await requestJson({
    text: address, format: 'json', limit: '5', lang: 'vi', filter: 'countrycode:vn',
  }, apiKey, signal));
  if (!data || !Array.isArray(data.results)) throw invalidResponse();

  const parsed = objectOf(objectOf(data.query)?.parsed);
  const expectedNumber = houseNumber(address.match(/^(\d+[A-Z]?(?:[/-]\d+[A-Z]?)*)(?=\s|,|$)/i)?.[1])
    || houseNumber(parsed?.housenumber);
  let exact: CompanyMapPoint | null = null;
  let conflictingAddresses = false;
  let nearby: CompanyMapPoint | null = null;

  for (const raw of data.results.slice(0, 5)) {
    const result = objectOf(raw);
    if (!result || typeof result.lat !== 'number' || typeof result.lon !== 'number'
      || !validPoint(result.lat, result.lon)
      || typeof result.country_code !== 'string' || result.country_code.toLowerCase() !== 'vn') continue;
    const label = typeof result.formatted === 'string' ? result.formatted.trim() : '';
    const rank = objectOf(result.rank);
    const confidence = rank?.confidence;
    if (!label || typeof confidence !== 'number' || !Number.isFinite(confidence)) continue;

    const point = { lat: result.lat, lon: result.lon, label };
    if ((result.result_type === 'building' || result.result_type === 'amenity')
      && confidence >= 0.8 && rank?.match_type === 'full_match'
      && (!expectedNumber || houseNumber(result.housenumber) === expectedNumber)
      && (typeof rank.confidence_building_level !== 'number' || rank.confidence_building_level >= 0.8)) {
      if (exact && (Math.abs(exact.lat - point.lat) > 0.0005 || Math.abs(exact.lon - point.lon) > 0.0005))
        conflictingAddresses = true;
      exact ??= { ...point, precision: 'address' };
      continue;
    }

    const streetConfidence = rank?.confidence_street_level;
    if (result.result_type === 'street' && (confidence >= 0.8
      || (typeof streetConfidence === 'number' && streetConfidence >= 0.9))) {
      if (nearby?.precision !== 'street') nearby = { ...point, precision: 'street' };
    } else if (confidence >= 0.8 && (result.result_type === 'suburb' || result.result_type === 'district'
      || result.result_type === 'city' || result.result_type === 'county')) {
      nearby ??= { ...point, precision: 'area' };
    }
  }
  return conflictingAddresses ? nearby : (exact ?? nearby);
}
