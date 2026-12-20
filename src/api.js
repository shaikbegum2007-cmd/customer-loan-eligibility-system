const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:5000/api";

function csrfToken() {
  const cookie = document.cookie.split("; ").find((item) => item.startsWith("csrf_access_token="));
  return cookie ? decodeURIComponent(cookie.slice("csrf_access_token=".length)) : "";
}

export async function api(path, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const csrf = csrfToken();
  let response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      credentials: "include",
      headers: {
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...(csrf && !["GET", "HEAD", "OPTIONS"].includes(method) ? { "X-CSRF-TOKEN": csrf } : {}),
        ...options.headers,
      },
    });
  } catch (cause) {
    if (cause instanceof TypeError) {
      throw new Error(`Cannot reach the API at ${API_URL}. Start the Flask server and check its CORS origin.`);
    }
    throw cause;
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401 && !["/auth/login", "/auth/admin/login", "/auth/register"].includes(path)) {
      window.dispatchEvent(new Event("auth:unauthorized"));
    }
    throw new Error(data.error || "Something went wrong. Please try again.");
  }
  return data;
}

export function currency(value, compact = false) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
    notation: compact ? "compact" : "standard",
  }).format(Number(value) || 0);
}

export function dateLabel(value) {
  return value
    ? new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value))
    : "—";
}
