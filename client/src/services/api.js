const API_BASE = '/api';

async function fetchWithTimeout(url, options = {}, timeoutMs = 50000) {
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
    const networkErr = new Error(
      'Could not connect to the Evencia backend server. Make sure the backend is running on port 5000.'
    );
    networkErr.code = 'NETWORK_ERROR';
    throw networkErr;
  } finally {
    clearTimeout(timer);
  }
}

export async function checkBackendHealth() {
  try {
    const response = await fetchWithTimeout(`${API_BASE}/health`, { method: 'GET' }, 8000);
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
