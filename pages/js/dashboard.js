import { requireUser } from "./auth.js";
import { listCourses, listEnrollments, listAttempts, progress, items, deleteCourse, getPayout, setPayout } from "./store.js";
import { esc, u, $, cover, money, dateShort, avClass, initials, emptyState, confirmBox, modal, toast } from "./ui.js";

const user = await requireUser();
const view = $("#view");
const SHARE = 0.85;
let showAll = false;

async function draw() {
  const mine = await listCourses({ ownerId: user.id });
  const ids = mine.map((c) => c.id);
  const enrs = ids.length ? await listEnrollments({ courseIds: ids }) : [];
  const attempts = (await listAttempts()).filter((a) => ids.includes(a.courseId) && a.userId !== user.id);
  const earned = enrs.reduce((s, e) => s + (e.paid || 0), 0) * SHARE;
  const avg = attempts.length ? Math.round(attempts.reduce((s, a) => s + a.pct, 0) / attempts.length) : null;
  const pub = mine.filter((c) => c.status === "published").length;
  const week = Date.now() - 7 * 864e5;
  let certs = 0;
  for (const e of enrs) {
    const c = mine.find((x) => x.id === e.courseId);
    if (c && progress(c, e, attempts.filter((a) => a.userId === e.userId && a.courseId === c.id)).complete) certs++;
  }

  const attention = [];
  for (const c of mine) {
    for (const q of c.quizzes) {
      const bad = q.questions.filter((x) => x.correct === null || x.correct === undefined).length;
      if (bad) attention.push({ tag: "Quiz", cls: "amber", html: `Quiz <b>${u(q.title)}</b> has ${bad === 1 ? "1 question" : `${bad} questions`} without a correct answer marked.`, href: `/quiz-builder.html?course=${c.id}&quiz=${q.id}` });
      if (!q.questions.length) attention.push({ tag: "Quiz", cls: "amber", html: `Quiz <b>${u(q.title)}</b> has no questions yet.`, href: `/quiz-builder.html?course=${c.id}&quiz=${q.id}` });
    }
    for (const l of c.lessons.filter((l) => !l.videoUrl)) attention.push({ tag: "Lesson", cls: "grey", html: `Lesson <b>${u(l.title || "Untitled")}</b> in ${u(c.title || "Untitled course")} has no video yet.`, href: `/course-builder.html?id=${c.id}#s-curriculum` });
    if (c.status === "draft") attention.push({ tag: "Draft", cls: "grey", html: `<b>${u(c.title || "Untitled course")}</b> is a draft with ${c.lessons.length === 1 ? "1 lesson" : `${c.lessons.length} lessons`} and ${c.quizzes.length === 1 ? "1 quiz" : `${c.quizzes.length} quizzes`}.`, href: `/course-builder.html?id=${c.id}` });
  }
  const fixQuiz = attention.find((a) => a.tag === "Quiz");

  const rows = mine.length
    ? mine
        .map((c) => {
          const it = items(c);
          const l = it.filter((i) => i.kind === "lesson").length;
          const n = enrs.filter((e) => e.courseId === c.id).length;
          return `<div style="display:flex;align-items:center;gap:16px;padding:16px 20px;border-bottom:1px solid var(--line2)">${cover(c, 'style="width:86px;aspect-ratio:1;border-radius:10px;flex:none"')}<div class="grow" style="flex:1;min-width:0"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><a href="/course-builder.html?id=${esc(c.id)}" style="font-weight:600">${u(c.title || "Untitled course")}</a><span class="badge ${c.status === "published" ? "" : "grey"}">${c.status === "published" ? "Published" : "Draft"}</span></div><div class="small muted" style="margin-top:4px">${n === 1 ? "1 student" : `${n} students`} · ${l === 1 ? "1 lesson" : `${l} lessons`} · ${it.length - l === 1 ? "1 quiz" : `${it.length - l} quizzes`} · ${c.price > 0 ? money(c.price) : "Free"} · updated ${dateShort(c.updatedAt)}</div></div><div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end"><a class="btn btn-sm btn-ghost" href="/course.html?id=${esc(c.id)}">View</a><a class="btn btn-sm btn-ghost" href="/course-builder.html?id=${esc(c.id)}#s-quizzes">Quizzes</a><a class="btn btn-sm btn-ghost" href="/course-builder.html?id=${esc(c.id)}">Edit</a><button class="btn btn-sm btn-ghost" data-del="${esc(c.id)}" aria-label="Delete course">Delete</button></div></div>`;
        })
        .join("")
    : `<div class="panelbody">${emptyState({ title: "You have not created a course yet", text: "Create one, add lessons and a quiz, then publish it.", action: '<a class="btn btn-sm" href="/course-builder.html">+ Create a course</a>' }).replace("empty", "empty plain")}</div>`;

  const shown = showAll ? enrs : enrs.slice(0, 6);
  const enrRows = enrs.length
    ? shown
        .map((e) => {
          const c = mine.find((x) => x.id === e.courseId);
          return `<div class="row" style="padding:13px 20px"><span class="av sm ${avClass(e.name)}" translate="no">${esc(initials(e.name))}</span><div class="grow"><div style="font-size:13.5px;font-weight:500">${u(e.name)}</div><div class="small muted" translate="no">${esc(e.email)}</div></div><div style="font-size:13px;color:var(--ink2);width:210px">${u(c?.title || "")}</div><div class="small muted" style="width:90px;text-align:right">${dateShort(e.at)}</div><div class="small" style="width:76px;text-align:right;font-weight:500">${money(e.paid)}</div></div>`;
        })
        .join("")
    : `<div class="panelbody"><p class="small muted" style="text-align:center">No one has enrolled yet.</p></div>`;

  view.innerHTML = `<div class="sechead"><div><p class="eyebrow">Teaching</p><h1 class="h1" style="margin-top:10px">Your courses</h1></div><div style="display:flex;gap:10px"><button class="btn btn-ghost btn-sm" id="payouts">Payouts</button><a class="btn btn-sm" href="/course-builder.html">+ Create a course</a></div></div>
<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:16px;margin-bottom:32px" class="grid-2"><div class="kpi"><div class="n">${mine.length}</div><div class="small muted">Courses · ${pub} published, ${mine.length - pub} draft</div></div><div class="kpi"><div class="n">${enrs.length}</div><div class="small muted">Students enrolled</div></div><div class="kpi"><div class="n">${money(Math.round(earned))}</div><div class="small muted">Earned (85% of sales)</div></div><div class="kpi"><div class="n">${avg === null ? "—" : avg + "%"}</div><div class="small muted">Average quiz score</div></div></div>
<div class="card" style="overflow:hidden;margin-bottom:32px"><div class="panelhead"><div class="h3">Published and draft courses</div><span class="mono">${mine.length === 1 ? "1 course" : `${mine.length} courses`}</span></div>${rows}</div>
<div style="display:grid;grid-template-columns:1.6fr 1fr;gap:24px;align-items:start" class="two"><div class="card" style="overflow:hidden"><div class="panelhead"><div class="h3">Recent enrollments</div>${enrs.length > 6 ? `<button class="small" id="seeall" style="color:var(--brand);font-weight:600;border:0;background:none">${showAll ? "Show fewer" : `See all ${enrs.length} →`}</button>` : ""}</div>${enrRows}</div>
<aside style="display:flex;flex-direction:column;gap:16px"><div class="card" style="padding:20px"><div class="eyebrow">Needs attention</div>${attention.length ? `<div style="display:flex;flex-direction:column;gap:14px;margin-top:14px">${attention.slice(0, 6).map((a) => `<a href="${a.href}" style="display:flex;gap:10px"><span class="badge ${a.cls}" style="height:22px">${a.tag}</span><div class="small">${a.html}</div></a>`).join("")}</div>${attention.length > 6 ? `<p class="small muted" style="margin-top:12px">And ${attention.length - 6} more.</p>` : ""}${fixQuiz ? `<a class="btn btn-sm btn-block btn-ghost" style="margin-top:16px" href="${fixQuiz.href}">Fix quiz questions</a>` : ""}` : `<p class="small muted" style="margin-top:12px">Nothing needs attention.</p>`}</div>
<div class="card" style="padding:20px"><div class="eyebrow">This week</div><div class="srow" style="margin-top:12px"><span class="muted">New students</span><b>${enrs.filter((e) => e.at > week).length}</b></div><div class="srow"><span class="muted">Quizzes graded</span><b>${attempts.filter((a) => a.at > week).length}</b></div><div class="srow"><span class="muted">Certificates issued</span><b>${certs}</b></div></div></aside></div>`;

  $("#seeall")?.addEventListener("click", () => {
    showAll = !showAll;
    draw();
  });
  $("#payouts").addEventListener("click", payouts.bind(null, earned));
  view.querySelectorAll("[data-del]").forEach((b) =>
    b.addEventListener("click", async () => {
      const c = mine.find((x) => x.id === b.dataset.del);
      if (await confirmBox("Delete this course?", `“${esc(c.title || "Untitled course")}” and its enrollments and quiz results will be removed. This cannot be undone.`, "Delete course", true)) {
        await deleteCourse(c.id);
        toast("Course deleted.");
        draw();
      }
    }),
  );
}

async function payouts(earned) {
  const p = await getPayout(user.id);
  modal({
    title: "Payouts",
    body: `<div class="srow"><span class="muted">Total sales</span><b>${money(Math.round(earned / SHARE))}</b></div><div class="srow"><span class="muted">Your share (85%)</span><b>${money(Math.round(earned))}</b></div><div class="srow" style="margin-bottom:18px"><span class="muted">Paid out so far</span><b>${money(0)}</b></div><div class="field"><label for="po-method">Payout method</label><select class="select" id="po-method"><option value="vodafone">Vodafone Cash</option><option value="instapay">InstaPay</option><option value="bank">Bank account (IBAN)</option></select></div><div class="field" style="margin-bottom:0"><label for="po-value">Wallet number, InstaPay address or IBAN</label><input class="input" id="po-value" value="${esc(p.value)}" style="direction:ltr"/><div class="field-err" id="po-err" hidden></div></div>`,
    actions: [
      { label: "Close", ghost: true },
      {
        label: "Save payout method",
        onClick: async (box) => {
          const v = box.querySelector("#po-value").value.trim();
          if (v.length < 6) {
            const e = box.querySelector("#po-err");
            e.textContent = "Enter a valid number, address or IBAN.";
            e.hidden = false;
            return false;
          }
          await setPayout(user.id, { method: box.querySelector("#po-method").value, value: v });
          toast("Payout method saved.", "ok");
        },
      },
    ],
  }).el.querySelector("#po-method").value = p.method;
}
draw();
