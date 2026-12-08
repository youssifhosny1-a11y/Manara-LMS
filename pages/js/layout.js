// Runs on every page: guards protected pages, draws the header and footer,
// adds the language switch and the chatbot.
import { loadSession, logout } from "./auth.js";
import { startI18n, setLang, isAr } from "./i18n.js";
import { esc, initials, modal, showFlash } from "./ui.js";
import { initChatbot } from "./chatbot.js";

// Who is signed in comes from the server (GET /auth/me over the session cookie), once
// per page load. No session, no inner page: every page that needs a user sends you to
// the login screen. Nothing about the session is kept in the browser.
const user = await loadSession();
const access = document.body.dataset.access;
const here = location.pathname;

if ((access === "user" || access === "instructor") && !user) {
  location.replace(`/login.html?next=${encodeURIComponent(here + location.search)}`);
} else if (access === "instructor" && user.role !== "instructor") {
  location.replace("/home.html");
}

const navLinks = [["/home.html", "Explore"]];
if (user) navLinks.push(["/my-learning.html", "My learning"]);
if (user?.role === "instructor") navLinks.push(["/teaching-dashboard.html", "Teaching"]);
const on = document.body.dataset.nav || here;

const header = document.getElementById("site-header");
if (header) {
  header.className = "nav";
  header.innerHTML = `<div class="wrap"><a class="brand" href="/home.html"><span class="mark">م</span>manara</a><nav class="navlinks">${navLinks
    .map(([h, l]) => `<a href="${h}" class="${on === h ? "on" : ""}">${l}</a>`)
    .join("")}</nav><div class="navright" id="navright"></div></div>`;
  const right = document.getElementById("navright");
  right.insertAdjacentHTML("beforeend", `<button class="langbtn" id="lang-btn" type="button" translate="no" aria-label="Language">${isAr ? "English" : "العربية"}</button>`);
  if (!user) {
    right.insertAdjacentHTML("beforeend", `<a class="btn btn-ghost btn-sm" href="/login.html">Sign in</a><a class="btn btn-sm" href="/register.html">Create account</a>`);
  } else {
    if (user.role === "instructor")
      right.insertAdjacentHTML("beforeend", `<a class="btn btn-ghost btn-sm hide-m" href="/course-builder.html">Create a course</a>`);
    right.insertAdjacentHTML(
      "beforeend",
      `<div class="usermenu"><button class="av av-c avbtn" id="av-btn" aria-label="Account menu" translate="no">${esc(initials(user.name))}</button><div class="menu" id="user-menu" hidden><div class="who"><strong translate="no">${esc(user.name)}</strong><span translate="no">${esc(user.email)}</span><em>${user.role}</em></div><a href="/my-learning.html">My learning</a>${user.role === "instructor" ? '<a href="/teaching-dashboard.html">Teaching dashboard</a>' : ""}<button id="signout">Sign out</button></div></div>`,
    );
    const menu = document.getElementById("user-menu");
    document.getElementById("av-btn").addEventListener("click", () => (menu.hidden = !menu.hidden));
    document.addEventListener("mousedown", (e) => {
      if (!menu.parentNode.contains(e.target)) menu.hidden = true;
    });
    document.getElementById("signout").addEventListener("click", async () => {
      await logout(); // POST /auth/logout clears the server session, then leave
      location.href = "/home.html";
    });
  }
} else if (document.querySelector(".auth")) {
  document.body.insertAdjacentHTML("beforeend", `<button class="langbtn lang-float" id="lang-btn" type="button" translate="no" aria-label="Language">${isAr ? "English" : "العربية"}</button>`);
}
const langBtn = document.getElementById("lang-btn");
langBtn?.addEventListener("click", () => {
  setLang(isAr ? "en" : "ar");
  langBtn.textContent = isAr ? "English" : "العربية";
});

const footer = document.getElementById("site-footer");
if (footer) {
  footer.className = "foot";
  footer.innerHTML = `<div class="wrap"><div class="cols"><div><div class="brand" style="margin-bottom:12px"><span class="mark">م</span>manara</div><p style="font-size:13.5px;max-width:30ch;color:#98A398">Practical courses, graded quizzes and certificates, built for people who learn by doing.</p></div>
<div><h5>Learn</h5><a href="/home.html#courses">All courses</a><a href="/home.html#skills">Skills</a><a href="/my-learning.html#certificates">Certificates</a><a href="#" data-info="teams">For teams</a></div>
<div><h5>Teach</h5><a href="/register.html?role=instructor">Become an instructor</a><a href="#" data-info="guidelines">Course guidelines</a><a href="/teaching-dashboard.html">Payouts</a></div>
<div><h5>Company</h5><a href="#" data-info="about">About</a><a href="#" data-info="contact">Contact</a><a href="#" data-info="privacy">Privacy</a><a href="#" data-info="terms">Terms</a></div></div>
<div class="base"><span>© 2026 Manara Learning. Cairo, Egypt.</span><span><a href="/design-system.html" style="display:inline">Design system</a></span></div></div>`;
  const INFO = {
    teams: ["For teams", "Training a group? Create one account per learner and enroll them in the same courses. Team plans with shared billing are not part of this version."],
    guidelines: ["Course guidelines", "Give every course a clear title and a short description. Add lessons in the order students should take them. Link a quiz to the lesson it tests. Mark one correct answer for every question. Publish when the checklist in the course builder is green."],
    about: ["About Manara", "Manara is a learning platform for practical courses, graded quizzes and certificates. This is the front end only, built to talk to the REST API described in ROUTES.md."],
    contact: ["Contact", "Questions about a course or your account? Ask the assistant at the bottom corner of any page. For anything else, write to support@manara.app."],
    privacy: ["Privacy", "This is the front end only. It keeps nothing in your browser: no cookies of its own, no local storage. Your backend holds the session and the data, and defines what is stored on the server."],
    terms: ["Terms", "Courses are for personal learning. Certificates are issued only when every lesson is completed and every quiz is passed. Refunds follow the policy shown at checkout."],
  };
  footer.addEventListener("click", (e) => {
    const a = e.target.closest("[data-info]");
    if (!a) return;
    e.preventDefault();
    const [title, text] = INFO[a.dataset.info];
    modal({ title, body: `<p style="font-size:14px;color:var(--ink2);line-height:1.6">${text}</p>`, actions: [{ label: "Close", ghost: true }] });
  });
}

initChatbot(user);
startI18n();
showFlash();
