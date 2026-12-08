import { requireUser } from "./auth.js";
import { listCourses, listEnrollments, listAttempts, progress, itemUrl, items, listSaved, toggleSaved } from "./store.js";
import { esc, u, $, cover, money, mins, emptyState, avClass, initials, toast } from "./ui.js";

const user = await requireUser();
const view = $("#view");

async function draw() {
  const courses = await listCourses();
  const byId = Object.fromEntries(courses.map((c) => [c.id, c]));
  const enrs = (await listEnrollments({ userId: user.id })).filter((e) => byId[e.courseId]);
  const rows = [];
  for (const e of enrs) {
    const c = byId[e.courseId];
    rows.push({ c, e, p: progress(c, e, await listAttempts({ userId: user.id, courseId: c.id })) });
  }
  const active = rows.filter((r) => !r.p.complete);
  const done = rows.filter((r) => r.p.complete);
  const minutes = rows.reduce((s, r) => s + r.p.minutes, 0);
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning," : hour < 18 ? "Good afternoon," : "Good evening,";
  const savedIds = (await listSaved(user.id)).filter((id) => byId[id] && !rows.some((r) => r.c.id === id));
  const rec = courses.filter((c) => c.status === "published" && c.instructorId !== user.id && !rows.some((r) => r.c.id === c.id) && !savedIds.includes(c.id)).slice(0, 3);

  const mini = (c, extra = "") => {
    const it = items(c);
    const l = it.filter((i) => i.kind === "lesson").length;
    return `<article class="ccard" data-id="${esc(c.id)}">${cover(c)}<div class="body"><div class="metarow"><span class="chip soft" style="padding:4px 9px;font-size:11px">${esc(c.category)}</span><span>${l === 1 ? "1 lesson" : `${l} lessons`}</span><span>·</span><span>${it.length - l === 1 ? "1 quiz" : `${it.length - l} quizzes`}</span></div><h3><a href="/course.html?id=${esc(c.id)}">${u(c.title)}</a></h3><div class="inst"><span class="av sm ${avClass(c.instructorName)}" translate="no">${esc(initials(c.instructorName))}</span>${u(c.instructorName)}</div></div><div class="bottom"><span class="price">${c.price > 0 ? money(c.price) : "Free"}</span><span style="display:flex;gap:6px">${extra}<a class="btn btn-sm btn-ghost" href="/course.html?id=${esc(c.id)}">View course</a></span></div></article>`;
  };

  view.innerHTML = `<div class="sechead"><div><p class="eyebrow">My learning</p><h1 class="h1" style="margin-top:10px">${greet} <span translate="no">${esc(user.name.split(" ")[0])}</span></h1></div><a class="btn btn-ghost btn-sm" href="/home.html#courses">Find a new course</a></div>
<div class="grid-3" style="margin-bottom:34px"><div class="kpi"><div class="n">${active.length}</div><div class="small muted">Courses in progress</div></div><div class="kpi"><div class="n">${done.length}</div><div class="small muted">${done.length === 1 ? "Certificate earned" : "Certificates earned"}</div></div><div class="kpi"><div class="n">${minutes ? mins(minutes) : "0 min"}</div><div class="small muted">Lesson time completed</div></div></div>
<h2 class="h2" style="font-size:26px;margin-bottom:16px">Continue learning</h2>
<div style="display:flex;flex-direction:column;gap:14px" id="active">${
    active.length
      ? active
          .map(({ c, p }) => {
            const nxt = p.next;
            return `<div class="card" style="padding:16px;display:flex;gap:16px;align-items:center">${cover(c, 'style="width:104px;aspect-ratio:1;border-radius:12px;flex:none"')}<div class="grow" style="flex:1;min-width:0"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><a href="/course.html?id=${esc(c.id)}" style="font-weight:600">${u(c.title)}</a><span class="small muted">${u(c.instructorName)}</span></div><div class="small muted" style="margin:4px 0 10px">${nxt ? `Next: ${nxt.kind === "quiz" ? "Quiz · " : ""}${u(nxt.ref.title || "Untitled")}` : "No lessons added yet"}</div><div class="bar" style="max-width:420px"><i style="width:${p.pct}%"></i></div><div class="small muted" style="margin-top:6px">${p.pct}% complete · ${p.done} of ${p.total} done</div></div>${nxt ? `<a class="btn btn-sm" href="${itemUrl(c.id, nxt)}">${p.done ? "Resume" : "Start"}</a>` : `<a class="btn btn-sm btn-ghost" href="/course.html?id=${esc(c.id)}">Open</a>`}</div>`;
          })
          .join("")
      : emptyState({ title: "You are not enrolled in any course yet", text: "Pick a course and it will show up here with your progress.", action: '<a class="btn btn-sm" href="/home.html#courses">Browse courses</a>' })
  }</div>
<div class="sechead" style="margin:44px 0 16px" id="certificates"><h2 class="h2" style="font-size:26px">My certificates</h2><span class="small muted">${done.length} earned · ${active.length} in progress</span></div>
${
  rows.length
    ? `<div class="grid-2">${done
        .map(({ c }) => `<div class="card" style="padding:22px;display:flex;gap:18px;align-items:center;background:#FBFAF5"><div style="width:64px;height:64px;border-radius:14px;border:1px solid var(--line);background:#fff;display:grid;place-items:center;font-family:var(--serif);font-size:24px;color:var(--brand);flex:none">✦</div><div class="grow" style="flex:1;min-width:0"><div style="font-weight:600">${u(c.title)}</div><div class="small muted">Course completed</div></div><a class="btn btn-sm btn-ghost" href="/certificate.html?course=${esc(c.id)}">View</a></div>`)
        .join("")}${active
        .filter((r) => r.p.total)
        .map(({ c, p }) => `<div class="card" style="padding:22px;display:flex;gap:18px;align-items:center;border-style:dashed"><div style="width:64px;height:64px;border-radius:14px;background:var(--line2);display:grid;place-items:center;color:var(--muted);font-size:18px;flex:none">✦</div><div class="grow" style="flex:1;min-width:0"><div style="font-weight:600;color:var(--ink2)">${u(c.title)}</div><div class="small muted">${p.quizzesPassed} of ${p.quizzesTotal} quizzes passed · ${p.total - p.done} ${p.total - p.done === 1 ? "item" : "items"} left</div></div>${p.next ? `<a class="btn btn-sm btn-ghost" href="${itemUrl(c.id, p.next)}">Finish</a>` : ""}</div>`)
        .join("")}</div>`
    : emptyState({ title: "No certificates yet", text: "Finish every lesson and pass every quiz in a course to earn one." })
}
${savedIds.length ? `<div class="sechead" style="margin:44px 0 16px" id="saved"><h2 class="h2" style="font-size:26px">Saved for later</h2><span class="small muted">${savedIds.length === 1 ? "1 course" : `${savedIds.length} courses`}</span></div><div class="grid-3">${savedIds.map((id) => mini(byId[id], `<button class="btn btn-sm btn-ghost" data-unsave="${esc(id)}">Remove</button>`)).join("")}</div>` : ""}
${rec.length ? `<div class="sechead" style="margin:44px 0 16px"><h2 class="h2" style="font-size:26px">You might like</h2><a class="small" style="color:var(--brand);font-weight:600" href="/home.html#courses">See all →</a></div><div class="grid-3">${rec.map((c) => mini(c)).join("")}</div>` : ""}`;
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

document.addEventListener("click", async (e) => {
  const rm = e.target.closest("[data-unsave]");
  if (rm) {
    await toggleSaved(user.id, rm.dataset.unsave);
    toast("Removed from saved courses.");
    draw();
    return;
  }
  const card = e.target.closest(".ccard");
  if (card && !e.target.closest("a,button")) location.href = `/course.html?id=${card.dataset.id}`;
});
draw();
