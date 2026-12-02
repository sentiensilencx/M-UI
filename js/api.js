/**
 * Network helpers for OpenAI-compatible endpoints and web search.
 */

/**
 * Normalize a user-entered base URL into the chat completions endpoint.
 * @param {string} base
 */
export function chatCompletionsUrl(base) {
  const cleaned = (base || '')
    .trim()
    .replace(/\/chat\/completions\/?$/i, '')
    .replace(/\/+$/, '');
  return cleaned + '/chat/completions';
}

/**
 * Models list endpoint for the same base.
 * @param {string} base
 */
export function modelsUrl(base) {
  const cleaned = (base || '')
    .trim()
    .replace(/\/chat\/completions\/?$/i, '')
    .replace(/\/models\/?$/i, '')
    .replace(/\/+$/, '');
  return cleaned + '/models';
}

/**
 * Turn a fetch Failure or HTTP error into a short user-facing message.
 * @param {unknown} err
 * @param {Response|null} [res]
 */
export function formatApiError(err, res) {
  if (res && !res.ok) {
    const status = res.status;
    if (status === 401 || status === 403) {
      return 'Authentication failed. Check your API key in Settings.';
    }
    if (status === 429) {
      return 'Rate limited by the provider. Wait a moment and try again.';
    }
    if (status >= 500) {
      return 'Provider server error (' + status + '). Try again later.';
    }
    return 'Request failed with HTTP ' + status + '.';
  }
  if (err && typeof err === 'object' && 'message' in err && err.message) {
    const m = String(err.message);
    if (/failed to fetch|networkerror|load failed/i.test(m)) {
      return 'Network error. Check the API URL and your connection.';
    }
    return m;
  }
  return 'Something went wrong talking to the API.';
}

/**
 * Fetch available model ids from an OpenAI-compatible /models endpoint.
 * @param {string} base
 * @param {string} key
 * @returns {Promise<string[]>}
 */
export async function fetchModels(base, key) {
  const url = modelsUrl(base);
  const headers = {};
  if (key) headers['Authorization'] = 'Bearer ' + key;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(formatApiError(null, res));
  }
  const j = await res.json();
  const list = (j.data || j.models || [])
    .map((x) => (typeof x === 'string' ? x : x.id))
    .filter(Boolean);
  return list;
}

/**
 * Read a File as a data URL (for images).
 * @param {File} file
 * @returns {Promise<string>}
 */
export function readAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const rd = new FileReader();
    rd.onload = () => resolve(String(rd.result || ''));
    rd.onerror = () => reject(new Error('Could not read the file.'));
    rd.readAsDataURL(file);
  });
}

/**
 * Read a File as plain text.
 * @param {File} file
 * @returns {Promise<string>}
 */
export function readAsText(file) {
  return new Promise((resolve, reject) => {
    const rd = new FileReader();
    rd.onload = () => resolve(String(rd.result || ''));
    rd.onerror = () => reject(new Error('Could not read the file.'));
    rd.readAsText(file);
  });
}

/**
 * Whether a File looks like an image we can send as vision content.
 * @param {File} file
 */
export function isImageFile(file) {
  if (!file) return false;
  if (file.type && file.type.startsWith('image/')) return true;
  return /\.(png|jpe?g|gif|webp|bmp)$/i.test(file.name || '');
}

/**
 * Build the user message content for chat completions.
 * Text-only files stay as a single string (legacy behaviour).
 * Images become a multimodal content array.
 * @param {string} text
 * @param {File|null} file
 * @returns {Promise<string|Array>}
 */
export async function buildUserContent(text, file) {
  if (!file) return text || '';

  if (isImageFile(file)) {
    const dataUrl = await readAsDataURL(file);
    const parts = [];
    if (text && text.trim()) {
      parts.push({ type: 'text', text: text.trim() });
    } else {
      parts.push({ type: 'text', text: 'Describe this image or answer based on it.' });
    }
    parts.push({
      type: 'image_url',
      image_url: { url: dataUrl },
    });
    return parts;
  }

  // Text / other: keep the previous "File: name\nContent:\n...\n\nQuestion:" shape
  const body = await readAsText(file);
  return `File: ${file.name}\nContent:\n${body}\n\nQuestion: ${text || ''}`;
}
