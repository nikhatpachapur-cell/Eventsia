const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim();

/**
 * Normalizes VITE_API_URL so all of these work seamlessly:
 * - "" (local dev via Vite proxy)         -> API_BASE = "/api"
 * - "https://eventsia.vercel.app"         -> API_BASE = "https://eventsia.vercel.app/api"
 * - "https://eventsia.vercel.app/"        -> API_BASE = "https://eventsia.vercel.app/api"
 * - "https://eventsia.vercel.app/api"     -> API_BASE = "https://eventsia.vercel.app/api"
 */
function resolveApiBase(url) {
  if (!url) return '/api';
  const trimmed = url.replace(/\/+$/, '');
  return trimmed.endsWith('/api') ? trimmed : `${trimmed}/api`;
}

export const API_BASE = resolveApiBase(rawApiUrl);
export const API_DISPLAY_HOST = rawApiUrl
  ? rawApiUrl.replace(/\/+$/, '').replace(/\/api$/, '')
  : 'localhost:5000 (Vite proxy)';
export const IS_REMOTE_BACKEND = Boolean(rawApiUrl);

async function fetchWithTimeout(url, options = {}, timeoutMs = 55000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    return response;
  } catch (error) {
    if (error.name === 'AbortError') {
      const timeoutErr = new Error('The request took too long and timed out. Please try again.');
      timeoutErr.code = 'TIMEOUT';
      throw timeoutErr;
    }
    const hint = IS_REMOTE_BACKEND
      ? `Could not connect to the Evencia backend at ${API_DISPLAY_HOST}. Check that the backend is deployed and allows this frontend origin via CORS.`
      : 'Could not connect to the Evencia backend server. Make sure the backend is running on port 5000.';
    const networkErr = new Error(hint);
    networkErr.code = 'NETWORK_ERROR';
    throw networkErr;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkBackendHealth() {
  try {
    const response = await fetchWithTimeout(`${API_BASE}/health`, { method: 'GET' }, 10000);
    if (!response.ok) {
      return { reachable: false, configured: false, error: 'Backend returned an error.' };
    }
    const data = await response.json();
    return {
      reachable: true,
      configured: Boolean(data.configured),
      hasApiKey: Boolean(data.hasApiKey),
      isDeprecatedModel: Boolean(data.isDeprecatedModel),
      model: data.model || 'gemini-3.8-flash',
      defaultModel: data.defaultModel || 'gemini-3.8-flash',
    };
  } catch (error) {
    return {
      reachable: false,
      configured: false,
      error: error.message || 'Backend unreachable.',
    };
  }
}

export async function sendChatMessage(payload) {
  const response = await fetchWithTimeout(`${API_BASE}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  let data = null;
  try {
    data = await response.json();
  } catch {
    throw new Error('Received an invalid response from the backend server.');
  }

  if (!response.ok) {
    const err = new Error(data?.error || 'Evencia could not process your request.');
    err.code = data?.code || 'API_ERROR';
    err.hint = data?.hint || '';
    err.status = response.status;
    throw err;
  }

  return data;
}
