// Every call to the backend goes through here. The login cookie is HttpOnly,
// so the page never sees the token; the browser sends it by itself.

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function api(path, { method = 'GET', body, form } = {}) {
  const options = { method, headers: {} };
  if (form) {
    options.body = form; // photo upload: the browser sets the multipart header
  } else if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let res;
  try {
    res = await fetch(`/api${path}`, options);
  } catch {
    throw new ApiError(0, 'No internet. Check your connection and try again.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, data.error || 'Something went wrong. Please try again.');
  return data;
}

// "pharmacist.name.hi: must be at least 2 characters" -> { path, message }
export function splitError(message) {
  const match = /^([\w.]+): (.+)$/.exec(message);
  return match ? { path: match[1], message: match[2] } : { path: null, message };
}
