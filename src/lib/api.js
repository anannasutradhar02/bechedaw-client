const RAW_API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

function normalizeApiBase(url) {
  const trimmed = String(url || "http://localhost:8000")
    .trim()
    .replace(/\/+$/, "");
  return trimmed.endsWith("/api") ? trimmed : `${trimmed}/api`;
}

const API_BASE_URL = normalizeApiBase(RAW_API_URL);

function normalizeEndpoint(endpoint) {
  const path = String(endpoint || "").trim();
  if (!path) return "/";
  const withSlash = path.startsWith("/") ? path : `/${path}`;
  return withSlash === "/api"
    ? "/"
    : withSlash.startsWith("/api/")
      ? withSlash.slice(4)
      : withSlash;
}

function getStoredToken() {
  if (typeof window === "undefined") return "";
  return (
    localStorage.getItem("bechedaw_token") ||
    localStorage.getItem("token") ||
    ""
  );
}

export async function apiRequest(endpoint, options = {}) {
  const { token, headers = {}, ...rest } = options;
  const normalizedPath = normalizeEndpoint(endpoint);
  const resolvedToken = token || getStoredToken();

  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    credentials: "include",
    ...rest,
    headers: {
      "Content-Type": "application/json",
      ...(resolvedToken ? { Authorization: `Bearer ${resolvedToken}` } : {}),
      ...headers,
    },
    cache: "no-store",
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.message || data.error || "Request failed");
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}