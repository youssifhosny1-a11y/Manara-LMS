import { requireUser } from "./auth.js";
import { getAttempt, getCourse, items, getEnrollment, listAttempts, progress, itemUrl } from "./store.js";
import { esc, u, $, param, emptyState, dateShort } from "./ui.js";

const user = await requireUser();
const view = $("#view");
const a = await getAttempt(param("attempt"));
const course = a && a.userId === user.id ? await getCourse(a.courseId) : null;

if (!a || !course) {
  view.innerHTML = emptyState({ title: "Result not found", action: '<a class="btn btn-sm" href="/my-learning.html">My learning</a>' });
} else {
  const quiz = course.quizzes.find((q) => q.id === a.quizId);
  const enr = await getEnrollment(user.id, course.id);
  const all = await listAttempts({ userId: user.id, courseId: course.id });
  const p = progress(course, enr, all);
  const list = items(course);
  const me = list.find((i) => i.id === a.quizId);
  const after = me ? list[list.indexOf(me) + 1] : null;
  const used = all.filter((x) => x.quizId === a.quizId).length;
  const max = Number(quiz?.attempts) || 0;
  const canRetake = quiz && (!max || used < max);
  let review = false;

  const draw = () => {
    const letters = "ABCD";
    view.innerHTML = `<div class="card" style="padding:34px;display:flex;align-items:center;gap:30px;background:#FBFAF5;flex-wrap:wrap"><div class="ring" style="width:120px;height:120px;font-size:26px;background:conic-gradient(${a.passed ? "var(--brand)" : "var(--danger)"} 0 ${a.pct}%,var(--line2) ${a.pct}% 100%)"><span>${a.score}<small style="font-size:13px;color:var(--muted)">/${a.total}</small></span></div>
<div><span class="badge ${a.passed ? "" : "red"}">${a.passed ? "Passed" : "Not passed"}</span><h1 class="h2" style="margin:10px 0 6px">${u(a.quizTitle)}</h1><p class="small muted">${u(course.title)} · Attempt ${a.no} · submitted ${dateShort(a.at)} · ${a.correctCount} of ${a.rows.length} correct</p>
<div style="display:flex;gap:10px;margin-top:14px;flex-wrap:wrap">${a.passed && after ? `<a class="btn btn-sm" href="${itemUrl(course.id, after)}">Continue →</a>` : a.passed && p.complete ? `<a class="btn btn-sm" href="/certificate.html?course=${esc(course.id)}">View certificate</a>` : `<a class="btn btn-sm" href="/course.html?id=${esc(course.id)}">Back to course</a>`}<button class="btn btn-sm btn-ghost ${review ? "on" : ""}" id="review">${review ? "Hide answers" : "Review answers"}</button>${canRetake ? `<a class="btn btn-sm btn-ghost" href="/quiz.html?course=${esc(course.id)}&quiz=${esc(a.quizId)}">Retake quiz</a>` : ""}</div></div></div>
<div class="two" style="grid-template-columns:1fr 300px;gap:24px;margin-top:24px"><div class="card" style="overflow:hidden"><div class="panelhead"><span class="h3" style="font-size:15px">Question breakdown</span><span class="mono">${a.rows.length === 1 ? "1 question" : `${a.rows.length} questions`}</span></div><div class="panelbody" style="padding:6px 20px">${a.rows
      .map((r, i) => {
        const skipped = r.chosen === null;
        const opts = review
          ? `<div style="margin:2px 0 6px;font-size:12.5px;display:flex;flex-direction:column;gap:5px">${r.options.map((t, j) => (t.trim() ? `<div class="opt ${j === r.correct ? "right" : j === r.chosen ? "wrong" : ""}" style="padding:8px 12px;margin:0;font-size:12.5px;cursor:default"><span class="k" style="width:22px;height:22px;font-size:10px">${letters[j]}</span><span>${u(t)}</span>${j === r.chosen ? '<span class="small muted" style="margin-inline-start:auto">Your answer</span>' : ""}${j === r.correct ? '<span class="small" style="margin-inline-start:auto;color:var(--brand)">Correct answer</span>' : ""}</div>` : "")).join("")}</div>`
          : "";
        return `<div style="border-bottom:1px solid var(--line2);padding:12px 0"><div style="display:flex;align-items:center;gap:14px"><span class="mono" style="width:22px">${String(i + 1).padStart(2, "0")}</span><div class="grow" style="flex:1;font-size:13.5px;min-width:0">${u(r.text)}</div><span class="badge ${r.ok ? "" : skipped ? "grey" : "red"}">${r.ok ? "Correct" : skipped ? "Skipped" : "Review"}</span><span class="small muted" style="width:48px;text-align:end">${r.ok ? r.marks : 0} / ${r.marks}</span></div>${opts ? `<div style="margin-top:10px">${opts}</div>` : ""}</div>`;
      })
      .join("")}</div></div>
<aside style="display:flex;flex-direction:column;gap:16px"><div class="card" style="padding:20px"><div class="eyebrow">Course progress</div><div style="display:flex;align-items:baseline;gap:6px;margin:8px 0 4px"><span style="font-family:var(--serif);font-size:30px">${p.quizzesPassed}</span><span class="small muted">of ${p.quizzesTotal} quizzes passed</span></div><div class="bar"><i style="width:${p.pct}%"></i></div><p class="small muted" style="margin-top:12px">${p.complete ? "Everything is done. Your certificate is ready." : `${p.total - p.done} ${p.total - p.done === 1 ? "item" : "items"} left. Finish every lesson and pass every quiz to unlock your certificate.`}</p></div>
${p.complete ? `<a class="card" href="/certificate.html?course=${esc(course.id)}" style="padding:18px;display:flex;gap:12px;align-items:center;background:var(--accent-tint);border-color:#EBD9B6"><div style="width:44px;height:44px;border-radius:10px;background:#fff;display:grid;place-items:center;font-family:var(--serif);font-size:20px;color:#7A5210">✦</div><div><div style="font-weight:600;font-size:13.5px">Certificate ready</div><div class="small" style="color:#8A6A2E">Open and download</div></div></a>` : ""}</aside></div>`;
    $("#review").addEventListener("click", () => {
      review = !review;
      draw();
    });
  };
  draw();
}
