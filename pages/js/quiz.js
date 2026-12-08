import { requireUser } from "./auth.js";
import { getCourse, items, getEnrollment, enroll, listAttempts, saveAttempt, quizMarks, itemUrl } from "./store.js";
import { esc, u, $, $$, param, emptyState, toast, flash, confirmBox } from "./ui.js";

const user = await requireUser();
const view = $("#view");
const course = await getCourse(param("course"));
const owner = course && course.instructorId === user.id;
const quiz = course?.quizzes.find((q) => q.id === param("quiz"));

if (!course || !quiz || (course.status !== "published" && !owner)) {
  view.innerHTML = emptyState({ title: "Quiz not found", action: '<a class="btn btn-sm" href="/my-learning.html">My learning</a>' });
} else if (!(await getEnrollment(user.id, course.id)) && !owner) {
  flash("Enroll in this course to take its quizzes.");
  location.replace(`/course.html?id=${course.id}`);
} else {
  if (owner && !(await getEnrollment(user.id, course.id))) await enroll(user, course, 0, true);
  const qs = quiz.questions.filter((q) => q.text.trim());
  const attempts = await listAttempts({ userId: user.id, courseId: course.id, quizId: quiz.id });
  const max = Number(quiz.attempts) || 0;
  let run = null; // the attempt in progress lives in memory for this page only
  const crumb = `<a href="/course.html?id=${esc(course.id)}">${u(course.title)}</a> <span style="opacity:.5">/</span> <span style="color:var(--ink2)">${u(quiz.title)}</span>`;

  if (!qs.length) {
    view.innerHTML = `<div class="small muted" style="margin-bottom:8px">${crumb}</div>${emptyState({ title: "This quiz has no questions yet", text: "The instructor has not added questions.", action: `<a class="btn btn-sm" href="/course.html?id=${esc(course.id)}">Back to course</a>` })}`;
  } else if (max && attempts.length >= max && !run && !owner) {
    const best = attempts.reduce((a, b) => (b.score > a.score ? b : a));
    view.innerHTML = `<div class="small muted" style="margin-bottom:8px">${crumb}</div>${emptyState({ title: "No attempts left", text: `You used all ${max} attempts. Your best score is ${best.score} of ${best.total}.`, action: `<a class="btn btn-sm" href="/quiz-result.html?attempt=${esc(attempts[attempts.length - 1].id)}">See last result</a>` })}`;
  } else {
    if (!run) run = { start: Date.now(), answers: {}, flagged: [], idx: 0 };
    const limit = (Number(quiz.timeLimit) || 0) * 60;
    const saveRun = () => {};
    const letters = "ABCD";
    let submitting = false;

    const answered = () => qs.filter((q) => run.answers[q.id] !== undefined).length;
    const left = () => Math.max(0, limit - Math.floor((Date.now() - run.start) / 1000));
    const clock = () => `${String(Math.floor(left() / 60)).padStart(2, "0")}:${String(left() % 60).padStart(2, "0")}`;

    function draw() {
      const q = qs[run.idx];
      const opts = q.options.map((t, i) => ({ t, i })).filter((o) => o.t.trim());
      const total = quizMarks({ questions: qs });
      const pass = Math.ceil((total * (Number(quiz.passPct) || 0)) / 100);
      view.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between;gap:20px;flex-wrap:wrap"><div><div class="small muted" style="margin-bottom:8px">${crumb}</div><h1 class="h2">${u(quiz.title)}</h1></div><div style="display:flex;align-items:center;gap:10px"><span class="chip mono">${total} marks</span><span class="chip mono">${qs.length === 1 ? "1 question" : `${qs.length} questions`}</span>${limit ? `<span class="chip" id="clock" style="background:var(--accent-tint);border-color:transparent;color:#7A5210">◷ ${clock()} left</span>` : ""}</div></div>
<div class="bar" style="margin:20px 0 8px"><i style="width:${Math.round(((run.idx + 1) / qs.length) * 100)}%"></i></div><div class="small muted" style="margin-bottom:26px">Question ${run.idx + 1} of ${qs.length} · answered ${answered()} so far</div>
<div class="two" style="grid-template-columns:1fr 300px;gap:34px"><div><div class="card" style="padding:28px"><div class="eyebrow" style="margin-bottom:12px">Question ${String(run.idx + 1).padStart(2, "0")} · ${q.marks} marks</div>
<p class="lesson-text" style="font-size:19px;line-height:1.5;margin-bottom:22px;max-width:none">${u(q.text)}</p>
<div id="opts">${opts.map((o) => `<div class="opt ${run.answers[q.id] === o.i ? "sel" : ""}" data-i="${o.i}" tabindex="0" role="radio" aria-checked="${run.answers[q.id] === o.i}"><span class="k">${letters[o.i]}</span><span>${u(o.t)}</span>${run.answers[q.id] === o.i ? '<span style="margin-inline-start:auto;color:var(--brand)">●</span>' : ""}</div>`).join("")}</div>
<div style="display:flex;align-items:center;gap:10px;margin-top:22px;padding-top:20px;border-top:1px solid var(--line2)"><button class="btn btn-ghost btn-sm" id="prev" ${run.idx === 0 ? "disabled" : ""}>← Previous</button><button class="btn btn-ghost btn-sm ${run.flagged.includes(q.id) ? "on" : ""}" id="flag">${run.flagged.includes(q.id) ? "Flagged ⚑" : "Flag for review"}</button>${run.idx < qs.length - 1 ? '<button class="btn btn-sm" style="margin-inline-start:auto" id="next">Next question →</button>' : '<button class="btn btn-sm" style="margin-inline-start:auto" id="finish">Finish and submit</button>'}</div></div>
<div class="callout" style="margin-top:16px">You can change any answer until you submit.${limit ? " The quiz submits itself when the time runs out." : ""}</div></div>
<aside class="card" style="overflow:hidden"><div class="panelhead"><span class="eyebrow">Questions</span><span class="mono">${run.idx + 1} / ${qs.length}</span></div><div class="panelbody"><div class="qgrid">${qs.map((x, i) => `<button class="qcell ${run.answers[x.id] !== undefined ? "ans" : ""} ${i === run.idx ? "cur" : ""} ${run.flagged.includes(x.id) ? "flag" : ""}" data-go="${i}" aria-label="Question ${i + 1}">${i + 1}</button>`).join("")}</div>
<div style="display:flex;justify-content:space-between;font-size:12px;color:var(--muted);margin-bottom:18px;gap:8px;flex-wrap:wrap"><span><span class="dot" style="background:var(--brand)"></span> Answered</span><span><span class="dot" style="background:var(--accent)"></span> Current</span><span><span class="dot" style="background:var(--danger)"></span> Flagged</span></div>
<button class="btn btn-block" id="submit">Submit quiz</button><div class="small muted" style="margin-top:10px;text-align:center">${qs.length - answered() === 0 ? "All questions answered" : qs.length - answered() === 1 ? "1 question unanswered" : `${qs.length - answered()} questions unanswered`}</div></div>
<div class="panelbody" style="border-top:1px solid var(--line2)"><div class="small muted">Pass mark</div><div style="font-weight:600">${pass} of ${total} marks</div><div class="small muted" style="margin-top:8px">${max ? `Attempt ${attempts.length + 1} of ${max}` : `Attempt ${attempts.length + 1}`}</div></div></aside></div>`;

      const go = (i) => {
        run.idx = Math.max(0, Math.min(qs.length - 1, i));
        saveRun();
        draw();
      };
      const choose = (el) => {
        const o = el.closest(".opt");
        if (!o) return;
        run.answers[q.id] = Number(o.dataset.i);
        saveRun();
        draw();
      };
      $("#opts").addEventListener("click", (e) => choose(e.target));
      $("#opts").addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), choose(e.target)));
      $("#prev").addEventListener("click", () => go(run.idx - 1));
      $("#next")?.addEventListener("click", () => go(run.idx + 1));
      $("#finish")?.addEventListener("click", () => submit(false));
      $("#flag").addEventListener("click", () => {
        run.flagged = run.flagged.includes(q.id) ? run.flagged.filter((x) => x !== q.id) : [...run.flagged, q.id];
        saveRun();
        draw();
      });
      $$("[data-go]").forEach((b) => b.addEventListener("click", () => go(Number(b.dataset.go))));
      $("#submit").addEventListener("click", () => submit(false));
    }

    async function submit(auto) {
      if (submitting) return;
      const un = qs.length - answered();
      if (!auto && un > 0) {
        const ok = await confirmBox("Submit quiz?", un === 1 ? "You have 1 unanswered question. It will count as zero." : `You have ${un} unanswered questions. They will count as zero.`, "Submit");
        if (!ok) return;
      }
      submitting = true;
      clearInterval(tick);
      const total = quizMarks({ questions: qs });
      let score = 0;
      const rows = qs.map((q) => {
        const chosen = run.answers[q.id] ?? null;
        const ok = chosen !== null && q.correct === chosen;
        if (ok) score += Number(q.marks) || 0;
        return { qid: q.id, text: q.text, options: q.options, chosen, correct: q.correct, ok, marks: Number(q.marks) || 0 };
      });
      const pct = total ? Math.round((score / total) * 100) : 0;
      const a = await saveAttempt({
        userId: user.id,
        courseId: course.id,
        quizId: quiz.id,
        quizTitle: quiz.title,
        no: attempts.length + 1,
        score,
        total,
        pct,
        passed: total > 0 && pct >= (Number(quiz.passPct) || 0),
        correctCount: rows.filter((r) => r.ok).length,
        seconds: Math.round((Date.now() - run.start) / 1000),
        rows,
      });
      location.href = `/quiz-result.html?attempt=${a.id}`;
    }

    draw();
    var tick = limit
      ? setInterval(() => {
          const c = $("#clock");
          if (c) c.textContent = `◷ ${clock()} left`;
          if (left() <= 0) {
            toast("Time is up. Submitting your quiz.");
            submit(true);
          }
        }, 1000)
      : null;
    if (limit && left() <= 0) submit(true);
  }
}
