// The design-system page is a reference. Its sample components respond so you can try them.
import { toast } from "./ui.js";
document.querySelectorAll(".chip").forEach((c) => {
  c.setAttribute("role", "button");
  c.tabIndex = 0;
  const flip = () => c.classList.toggle("on");
  c.addEventListener("click", flip);
  c.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), flip()));
});
document.querySelectorAll(".opt").forEach((o) => o.addEventListener("click", () => o.classList.toggle("sel")));
document.querySelectorAll(".btn").forEach((b) => b.addEventListener("click", () => toast(`Button: ${b.textContent.trim()}`)));
