const API_BASE = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000";

export function getToken() {
  return localStorage.getItem("findrift_token");
}

export function setSession(token, user) {
  localStorage.setItem("findrift_token", token);
  localStorage.setItem("findrift_user", JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem("findrift_token");
  localStorage.removeItem("findrift_user");
}

export function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem("findrift_user") || "null");
  } catch {
    return null;
  }
}

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}
