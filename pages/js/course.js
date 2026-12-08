import { loadSession } from "./auth.js";
import { getCourse, items, getEnrollment, listEnrollments, listAttempts, progress, listSaved, toggleSaved, itemUrl, quizMarks } from "./store.js";
import { esc, u, $, param, money, mins, dateShort, avClass, initials, emptyState, toast } from "./ui.js";

const user = await loadSession();
const view = $("#view");
const id = param("id");

async function load() {
  const c = id ? await getCourse(id) : null;
  const owner = c && user && c.instructorId === user.id;
  if (!c || (c.status !== "published" && !owner)) {
    view.innerHTML = emptyState({ title: "Course not found", text: "This course does not exist or is not published yet.", action: '<a class="btn btn-sm" href="/home.html">Back to courses</a>' });
    return;
  }
  document.title = `${c.title} · Manara`;
  const enr = user ? await getEnrollment(user.id, c.id) : null;
  const attempts = user ? await listAttempts({ userId: user.id, courseId: c.id }) : [];
  const p = progress(c, enr, attempts);
  const saved = user ? (await listSaved(user.id)).includes(c.id) : false;
  const students = (await listEnrollments({ courseIds: [c.id] })).length;
  const all = items(c);
  const lessons = all.filter((i) => i.kind === "lesson");
  const quizzes = all.filter((i) => i.kind === "quiz");
  const totalMin = lessons.reduce((s, i) => s + (+i.ref.minutes || 0), 0);
  const canOpen = !!enr || owner;
  const learn = c.skills?.length ? `<h3 class="h3" style="margin:32px 0 14px">What you will learn</h3><div class="grid-2" style="gap:10px 26px;font-size:14px;color:var(--ink2)">${c.skills.map((s) => `<div>✓ ${u(s)}</div>`).join("")}</div>` : "";
  const syllabus = c.syllabus ? `<div class="card" style="padding:22px;margin:28px 0"><div class="h3">Syllabus</div><p class="lesson-text" style="margin-top:10px;font-size:14px">${u(c.syllabus)}</p></div>` : "";
  const rows = all.length
    ? all.map((it) => {
        const r = it.ref;
        const sub = it.kind === "lesson" ? (r.minutes ? `<span class="small muted">${r.minutes} min</span>` : "") : `<span class="small muted">${r.questions.length} questions · ${quizMarks(r)} marks</span>`;
        const done = enr && p.isDone(it.id);
        const inner = `<span class="idx">${done ? "✓" : String(it.n).padStart(2, "0")}</span><div class="grow">${it.kind === "quiz" ? '<span style="color:var(--accent)">Quiz · </span>' : ""}${u(r.title || "Untitled")}</div>${sub}`;
        return canOpen
          ? `<a class="lesson ${done ? "done" : ""}" href="${itemUrl(c.id, it)}">${inner}</a>`
          : `<div class="lesson ${done ? "done" : ""}" style="cursor:default">${inner}</div>`;
      }).join("")
    : `<div class="panelbody small muted" style="text-align:center">The instructor has not added lessons yet.</div>`;
  const cta = owner
    ? `<a class="btn btn-lg btn-block" style="margin-top:18px" href="/course-builder.html?id=${esc(c.id)}">Edit course</a>${all.length ? `<a class="btn btn-block btn-ghost btn-sm" style="margin-top:8px" href="${itemUrl(c.id, all[0])}">Preview as student</a>` : ""}`
    : enr
      ? `<div class="bar" style="margin:16px 0 6px"><i style="width:${p.pct}%"></i></div><div class="small muted">${p.pct}% complete</div><a class="btn btn-lg btn-block" style="margin-top:14px" href="${p.next ? itemUrl(c.id, p.next) : all[0] ? itemUrl(c.id, all[0]) : "/my-learning.html"}">${p.pct ? "Continue learning" : "Start learning"}</a>`
      : `<a class="btn btn-lg btn-block" style="margin-top:18px" id="enroll" href="/checkout.html?course=${esc(c.id)}">Enroll now</a><button class="btn btn-block btn-ghost btn-sm ${saved ? "on" : ""}" style="margin-top:8px" id="save">${saved ? "Saved ✓" : "Save for later"}</button>`;
  view.innerHTML = `<div class="small muted" style="margin-bottom:20px"><a href="/home.html">Explore</a> <span style="opacity:.5">/</span> <a href="/home.html#courses">${esc(c.category)}</a> <span style="opacity:.5">/</span> <span style="color:var(--ink2)">${u(c.title)}</span></div>
<div class="two"><div>
<div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><span class="badge">${esc(c.category)}</span>${c.status !== "published" ? '<span class="badge grey">Draft</span>' : ""}<span class="mono">${esc(c.code)}</span><span class="mono">·</span><span class="mono">Updated ${dateShort(c.updatedAt)}</span></div>
<h1 class="h1" style="margin:14px 0 12px">${u(c.title)}</h1>
${c.description ? `<p class="lede lesson-text">${u(c.description)}</p>` : ""}
<div style="display:flex;align-items:center;gap:12px;margin:22px 0"><span class="av lg ${avClass(c.instructorName)}" translate="no">${esc(initials(c.instructorName))}</span><div><div style="font-weight:600;font-size:14.5px">${u(c.instructorName)}</div><div class="small muted">Instructor</div></div><span class="badge grey" style="margin-inline-start:auto">${students === 1 ? "1 student" : `${students} students`}</span></div>
<div class="card" style="display:grid;grid-template-columns:repeat(4,1fr);padding:16px 4px;text-align:center"><div><div style="font-weight:600">${lessons.length}</div><div class="small muted">Lessons</div></div><div style="border-inline-start:1px solid var(--line2)"><div style="font-weight:600">${quizzes.length}</div><div class="small muted">Graded quizzes</div></div><div style="border-inline-start:1px solid var(--line2)"><div style="font-weight:600">${totalMin ? mins(totalMin) : "0 min"}</div><div class="small muted">Video</div></div><div style="border-inline-start:1px solid var(--line2)"><div style="font-weight:600">Yes</div><div class="small muted">Certificate</div></div></div>
${learn}${syllabus}
<div class="sechead" style="margin:28px 0 14px"><h3 class="h3">Curriculum</h3><span class="small muted">${lessons.length} lessons · ${quizzes.length} quizzes</span></div>
<div class="card" style="overflow:hidden">${rows}</div>
</div>
<aside class="sticky" style="position:sticky;top:96px"><div class="card" style="padding:22px">
<div style="font-family:var(--serif);font-size:34px;line-height:1">${c.price > 0 ? money(c.price) : "Free"}</div><div class="small muted" style="margin-top:4px">One-time payment · lifetime access</div>
${cta}
<div class="small muted" style="margin:18px 0 10px">This course includes</div><div style="display:flex;flex-direction:column;gap:9px;font-size:13.5px;color:var(--ink2)"><div>✓ ${lessons.length === 1 ? "1 lesson" : `${lessons.length} lessons`}${totalMin ? `, ${mins(totalMin)}` : ""}</div><div>✓ ${quizzes.length === 1 ? "1 graded quiz" : `${quizzes.length} graded quizzes`} with instant feedback</div><div>✓ Certificate when you finish</div><div>✓ Access on desktop and mobile</div></div>
${c.tags?.length ? `<hr class="rule" style="margin:18px 0 14px"/><div class="small muted" style="margin-bottom:9px">Tags</div><div class="tagrow">${c.tags.map((t) => `<a class="chip" href="/home.html?tag=${encodeURIComponent(t)}" translate="no">${esc(t)}</a>`).join("")}</div>` : ""}
</div></aside></div>`;

  $("#save")?.addEventListener("click", async (e) => {
    if (!user) {
      toast("Sign in to save courses for later.");
      setTimeout(() => (location.href = `/login.html?next=${encodeURIComponent(location.pathname + location.search)}`), 900);
      return;
    }
    const on = await toggleSaved(user.id, c.id);
    e.target.textContent = on ? "Saved ✓" : "Save for later";
    e.target.classList.toggle("on", on);
    toast(on ? "Saved. Find it under My learning." : "Removed from saved courses.");
  });
}
load();
