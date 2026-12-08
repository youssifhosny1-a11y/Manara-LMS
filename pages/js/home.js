import { loadSession } from "./auth.js";
import { listCourses, platformStats, listEnrollments, listAttempts, progress, items, itemUrl } from "./store.js";
import { esc, u, cover, money, emptyState, debounce, avClass, initials, $ } from "./ui.js";

const user = await loadSession();
const state = { q: "", tag: new URLSearchParams(location.search).get("tag") || "" };
let courses = [];

const cardHtml = (c) => {
  const it = items(c);
  const l = it.filter((i) => i.kind === "lesson").length;
  const q = it.length - l;
  return `<article class="ccard" data-id="${esc(c.id)}">${cover(c)}<div class="body"><div class="metarow"><span class="chip soft" style="padding:4px 9px;font-size:11px">${esc(c.category)}</span><span>${l === 1 ? "1 lesson" : `${l} lessons`}</span><span>·</span><span>${q === 1 ? "1 quiz" : `${q} quizzes`}</span></div><h3><a href="/course.html?id=${esc(c.id)}">${u(c.title)}</a></h3><div class="inst"><span class="av sm ${avClass(c.instructorName)}" translate="no">${esc(initials(c.instructorName))}</span>${u(c.instructorName)}</div></div><div class="bottom"><span class="price">${c.price > 0 ? `${money(c.price)}<small>one-time</small>` : "Free"}</span><a class="btn btn-sm btn-ghost" href="/course.html?id=${esc(c.id)}">View course</a></div></article>`;
};

function matches(c) {
  const q = state.q.trim().toLowerCase();
  if (q && ![c.title, c.category, c.instructorName, c.description, ...(c.tags || []), ...(c.skills || [])].join(" ").toLowerCase().includes(q)) return false;
  if (state.tag) {
    const t = state.tag.toLowerCase();
    if (![...(c.tags || []), ...(c.skills || [])].some((x) => x.toLowerCase() === t)) return false;
  }
  return true;
}

function renderGrid() {
  const list = courses.filter(matches);
  const grid = $("#grid");
  const filtered = state.q.trim() || state.tag;
  $("#clear").hidden = !filtered;
  $("#grid-title").textContent = filtered ? (list.length === 1 ? "1 course found" : `${list.length} courses found`) : "All courses";
  if (!courses.length) {
    grid.style.display = "block";
    grid.innerHTML = emptyState({
      title: "No courses yet",
      text: "Courses appear here as soon as an instructor publishes one.",
      action: user?.role === "instructor" ? '<a class="btn btn-sm" href="/course-builder.html">Create a course</a>' : !user ? '<a class="btn btn-sm" href="/register.html?role=instructor">Become an instructor</a>' : "",
    });
    return;
  }
  if (!list.length) {
    grid.style.display = "block";
    grid.innerHTML = emptyState({ title: "No courses match your search", text: "Try another word or clear the filters.", action: '<button class="btn btn-sm btn-ghost" id="empty-clear">Clear filters</button>' });
    return;
  }
  grid.style.display = "";
  grid.innerHTML = list.map(cardHtml).join("");
}

function chipRow(el, list, withCount) {
  if (!list.length) {
    el.innerHTML = `<span class="small muted">${el.id === "popular" ? "Tags show up when courses are published." : "Skills show up when courses are published."}</span>`;
    return;
  }
  el.innerHTML =
    (el.id === "popular" ? '<span class="label">Popular</span>' : "") +
    list.map(([t, n]) => `<button type="button" class="chip ${state.tag.toLowerCase() === t.toLowerCase() ? "on" : ""}" data-tag="${esc(t)}"><span translate="no">${esc(t)}</span>${withCount ? ` <span class="muted" translate="no">${n}</span>` : ""}</button>`).join("");
}

function renderChips() {
  const tags = new Map();
  const skills = new Map();
  for (const c of courses) {
    for (const t of c.tags || []) tags.set(t, (tags.get(t) || 0) + 1);
    for (const s of c.skills || []) skills.set(s, (skills.get(s) || 0) + 1);
  }
  const top = (m, n) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
  chipRow($("#popular"), top(tags, 6), false);
  chipRow($("#skill-list"), top(skills, 24), true);
}

async function renderContinue() {
  const box = $("#continue");
  if (!user) {
    box.innerHTML = `<p class="eyebrow">Continue learning</p>${emptyState({ title: "Sign in to see your progress", action: '<a class="btn btn-sm" href="/login.html">Sign in</a>' }).replace("empty", "empty plain")}`;
    return;
  }
  const enrs = await listEnrollments({ userId: user.id, includePreview: true });
  const all = await listCourses();
  let best = null;
  for (const e of enrs) {
    const c = all.find((x) => x.id === e.courseId);
    if (!c) continue;
    const p = progress(c, e, await listAttempts({ userId: user.id, courseId: c.id }));
    if (!p.complete && p.total && (!best || e.at > best.e.at)) best = { c, e, p };
  }
  if (!best) {
    box.innerHTML = `<p class="eyebrow">Continue learning</p>${emptyState({ title: "Nothing in progress", text: "Enroll in a course and it will show up here." }).replace("empty", "empty plain")}`;
    return;
  }
  const { c, p } = best;
  const nextQuiz = items(c).find((i) => i.kind === "quiz" && !p.isDone(i.id));
  box.innerHTML = `<p class="eyebrow">Continue learning</p><div style="display:flex;gap:12px;margin-top:14px;align-items:center">${cover(c, 'style="width:64px;aspect-ratio:1;border-radius:12px;flex:none"')}<div style="min-width:0"><div class="h3" style="font-size:15px">${u(c.title)}</div><div class="small muted">Lesson ${p.next ? p.next.n : p.total} of ${p.total}</div></div></div><div class="bar" style="margin:16px 0 7px"><i style="width:${p.pct}%"></i></div><div class="small muted">${p.pct}% complete</div><a class="btn btn-sm btn-block" style="margin-top:14px" href="${itemUrl(c.id, p.next)}">Resume lesson</a>${nextQuiz ? `<div style="border-top:1px solid var(--line2);margin:16px 0 12px"></div><div class="small muted">Next quiz</div><div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;gap:8px"><span style="font-weight:500;font-size:14px">${u(nextQuiz.ref.title)}</span><span class="badge amber">${nextQuiz.ref.questions.reduce((s, q) => s + (+q.marks || 0), 0)} marks</span></div>` : ""}`;
}

async function init() {
  courses = await listCourses({ status: "published" });
  const st = await platformStats();
  $("#stats").innerHTML = `<span><b>${st.courses}</b> ${st.courses === 1 ? "course" : "courses"}</span><span><b>${st.instructors}</b> ${st.instructors === 1 ? "instructor" : "instructors"}</span><span><b>${st.students}</b> ${st.students === 1 ? "student" : "students"}</span><span><b>${st.certificates}</b> ${st.certificates === 1 ? "certificate issued" : "certificates issued"}</span>`;
  const cta = $("#teach-cta");
  if (!user) cta.href = "/register.html?role=instructor";
  else if (user.role !== "instructor") {
    cta.href = "/register.html?role=instructor";
    cta.textContent = "Become an instructor";
  }
  renderChips();
  renderGrid();
  renderContinue();
}

const refresh = () => {
  renderChips();
  renderGrid();
};
$("#search-form").addEventListener("submit", (e) => {
  e.preventDefault();
  state.q = $("#q").value;
  refresh();
  location.hash = "#courses";
});
$("#q").addEventListener("input", debounce(() => {
  state.q = $("#q").value;
  refresh();
}, 200));
document.addEventListener("click", (e) => {
  const chip = e.target.closest("[data-tag]");
  if (chip) {
    state.tag = state.tag.toLowerCase() === chip.dataset.tag.toLowerCase() ? "" : chip.dataset.tag;
    refresh();
    if (state.tag) $("#courses").scrollIntoView({ behavior: "smooth" });
    return;
  }
  if (e.target.closest("#clear") || e.target.closest("#empty-clear")) {
    state.q = "";
    state.tag = "";
    $("#q").value = "";
    refresh();
    return;
  }
  const card = e.target.closest(".ccard");
  if (card && !e.target.closest("a")) location.href = `/course.html?id=${card.dataset.id}`;
});
init();
