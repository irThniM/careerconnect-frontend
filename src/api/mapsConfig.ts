const configuredKey = import.meta.env.VITE_GEOAPIFY_API_KEY;

// Browser map keys are public; restrict allowed website origins in Geoapify.
export const geoapifyApiKey = typeof configuredKey === 'string' ? configuredKey.trim() : '';
