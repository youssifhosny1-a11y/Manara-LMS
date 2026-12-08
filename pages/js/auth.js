// Auth helpers shared by every page.
// There is no mock account and nothing is kept in the browser: the session is the
// cookie your backend sets (HttpOnly, so JavaScript cannot read it), and every page
// asks the server who is signed in with GET /auth/me.
import { API_URL, api } from "./api.js";

let currentUser = null; // memory only, filled by loadSession() on each page load
let pending = null;

export const getUser = () => currentUser;

// Every page asks the server once who is signed in. The request is shared, so a page
// and layout.js waiting at the same time make one call between them.
export function loadSession() {
  if (!pending) {
    pending = api("/auth/me")
      .then((data) => (currentUser = data?.user ?? null))
      .catch(() => (currentUser = null)); // no session, or no backend yet
  }
  return pending;
}

// A page that needs a signed-in user starts with this. When nobody is signed in,
// layout.js is already sending the visitor to /login.html, so this page stops here
// instead of drawing itself for a user that does not exist.
export async function requireUser() {
  const user = await loadSession();
  if (!user) await new Promise(() => {});
  return user;
}

export async function login(email, password) {
  const data = await api("/auth/login", { method: "POST", body: { email, password } });
  currentUser = data?.user ?? null;
  return currentUser;
}

export async function register(input) {
  const data = await api("/auth/register", { method: "POST", body: input });
  currentUser = data?.user ?? null;
  return currentUser;
}

export async function forgotPassword(email) {
  await api("/auth/forgot", { method: "POST", body: { email } });
}

export async function logout() {
  try {
    await api("/auth/logout", { method: "POST" });
  } catch {
    // the page goes to /home.html either way
  }
  currentUser = null;
}

export const isEmail = (v) => /^\S+@\S+\.\S+$/.test(v);

// ?next=/page.html is where to go after signing in. Only same-site .html paths are allowed.
export function nextPage(fallback) {
  const next = new URLSearchParams(location.search).get("next");
  return next && /^\/[\w-]+\.html$/.test(next) ? next : fallback;
}

// "Continue with Google": the backend owns the OAuth flow.
export function googleSignIn() {
  location.href = `${API_URL}/auth/google`;
}
