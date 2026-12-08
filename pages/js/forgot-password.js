import { forgotPassword, isEmail } from "./auth.js";

const form = document.getElementById("forgot-form");
const email = document.getElementById("email");
const error = document.getElementById("form-error");
const submit = document.getElementById("submit");

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  error.hidden = true;
  if (!isEmail(email.value)) {
    error.textContent = "Enter a valid email address.";
    error.hidden = false;
    return;
  }
  submit.disabled = true;
  submit.textContent = "Sending\u2026";
  try {
    await forgotPassword(email.value);
    document.getElementById("sent-email").textContent = email.value;
    document.getElementById("forgot-start").hidden = true;
    document.getElementById("forgot-done").hidden = false;
  } catch (err) {
    error.textContent = err.message || "Could not send the link.";
    error.hidden = false;
    submit.disabled = false;
    submit.textContent = "Send reset link";
  }
});
