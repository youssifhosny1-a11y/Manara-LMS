// One place for every request to the backend.
// Nothing here touches browser storage. The session is an HttpOnly cookie that the
// server sets, so fetch sends it with credentials: "include" and JavaScript never
// reads or writes it. Until the backend exists these calls fail, which is why the
// inner pages stay behind the login screen.
export const API_URL = ""; // same origin as the pages, like the backend that serves them

export async function api(path, { method = "GET", body } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    credentials: "include",
    headers: body === undefined ? undefined : { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    const err = new Error(data.message || data.error || `Request failed (${res.status}).`);
    err.status = res.status;
    throw err;
  }
  return res.status === 204 ? undefined : res.json();
}
