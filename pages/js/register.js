import { loadSession, register, isEmail, googleSignIn } from "./auth.js";

if (await loadSession()) location.replace("/my-learning.html");

const form = document.getElementById("register-form");
const submit = document.getElementById("submit");
const error = document.getElementById("form-error");
const field = (id) => document.getElementById(id);
let role = new URLSearchParams(location.search).get("role") === "instructor" ? "instructor" : "student";

const paintRole = () => document.querySelectorAll("[data-role]").forEach((x) => x.classList.toggle("on", x.dataset.role === role));
paintRole();
document.querySelectorAll("[data-role]").forEach((b) =>
  b.addEventListener("click", () => {
    role = b.dataset.role;
    document.querySelectorAll("[data-role]").forEach((x) => x.classList.toggle("on", x === b));
  }),
);

function setError(name, msg) {
  const box = form.querySelector(`[data-error="${name}"]`);
  box.textContent = msg || "";
  box.hidden = !msg;
  if (name === "password") field("pw-hint").hidden = !!msg;
}

function validate(v) {
  const e = {};
  if (v.name.length < 2) e.name = "Enter your full name.";
  if (!isEmail(v.email)) e.email = "Enter a valid email address.";
  if (v.phone && !/^[+\d][\d\s-]{7,}$/.test(v.phone)) e.phone = "Enter a valid phone number.";
  if (v.password.length < 8 || !/\d/.test(v.password)) e.password = "At least 8 characters, one number.";
  return e;
}

form.addEventListener("submit", async (ev) => {
  ev.preventDefault();
  error.hidden = true;
  const v = {
    role,
    name: field("name").value.trim(),
    email: field("email").value.trim(),
    phone: field("phone").value.trim(),
    password: field("password").value,
  };
  const errors = validate(v);
  for (const n of ["name", "email", "phone", "password"]) setError(n, errors[n]);
  if (Object.keys(errors).length) return;
  submit.disabled = true;
  submit.textContent = "Creating account\u2026";
  try {
    await register(v);
    location.href = role === "instructor" ? "/teaching-dashboard.html" : "/home.html";
  } catch (err) {
    error.textContent = err.message || "Could not create the account.";
    error.hidden = false;
    submit.disabled = false;
    submit.textContent = "Create account";
  }
});

document.getElementById("google").addEventListener("click", () => googleSignIn());
