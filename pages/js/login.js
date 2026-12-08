import { loadSession, login, isEmail, nextPage, googleSignIn } from "./auth.js";

if (await loadSession()) location.replace(nextPage("/my-learning.html"));

const form = document.getElementById("login-form");
const email = document.getElementById("email");
const password = document.getElementById("password");
const error = document.getElementById("form-error");
const submit = document.getElementById("submit");

const showError = (msg) => {
  error.textContent = msg;
  error.hidden = false;
};

document.getElementById("pw-toggle").addEventListener("click", (e) => {
  const show = password.type === "password";
  password.type = show ? "text" : "password";
  e.target.textContent = show ? "Hide" : "Show";
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  error.hidden = true;
  if (!isEmail(email.value)) return showError("Enter a valid email address.");
  if (!password.value) return showError("Enter your password.");
  submit.disabled = true;
  submit.textContent = "Signing in\u2026";
  try {
    await login(email.value, password.value);
    location.href = nextPage("/my-learning.html");
  } catch (err) {
    showError(err.message || "Could not sign in.");
    submit.disabled = false;
    submit.textContent = "Sign in";
  }
});

document.getElementById("google").addEventListener("click", () => googleSignIn());
