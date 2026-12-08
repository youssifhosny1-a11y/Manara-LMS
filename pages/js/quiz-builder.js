import { requireUser } from "./auth.js";
import { getCourse, saveCourse, uid, quizMarks } from "./store.js";
import { esc, u, $, $$, param, emptyState, toast, confirmBox } from "./ui.js";

const user = await requireUser();
const view = $("#view");
const course = await getCourse(param("course"));
const quiz = course?.quizzes.find((q) => q.id === param("quiz"));
const L = "ABCD";
let open = 0;
let dirty = false;

if (!course || !quiz || course.instructorId !== user.id) {
  view.innerHTML = `<div class="wrap" style="padding-top:40px">${emptyState({ title: "Quiz not found", text: "Open a quiz from your course in the course builder.", action: '<a class="btn btn-sm" href="/teaching-dashboard.html">Teaching dashboard</a>' })}</div>`;
} else {
  window.addEventListener("beforeunload", (e) => dirty && e.preventDefault());
}

const missing = () => quiz.questions.filter((q) => q.correct === null || q.correct === undefined).length;
const mark = () => (dirty = true);

async function save(msg = true) {
  const bad = [];
  if (!quiz.title.trim()) bad.push("a title");
  quiz.questions.forEach((q, i) => {
    if (!q.text.trim()) bad.push(`text for question ${i + 1}`);
    else if (q.options.filter((o) => o.trim()).length < 2) bad.push(`two options for question ${i + 1}`);
  });
  if (bad.length) {
    toast(`Add ${bad.slice(0, 3).join(", ")}${bad.length > 3 ? " and more" : ""} before saving.`, "err");
    return false;
  }
  await saveCourse(course);
  dirty = false;
  if (msg) toast(missing() ? `Saved. ${missing() === 1 ? "1 question still needs" : `${missing()} questions still need`} a correct answer.` : "Quiz saved.", missing() ? "" : "ok");
  return true;
}

function draw() {
  const q0 = quiz.questions[open];
  view.innerHTML = `<div style="border-bottom:1px solid var(--line);background:#FBFAF5"><div class="wrap" style="display:flex;align-items:center;gap:16px;height:64px"><div class="small muted"><a href="/teaching-dashboard.html">Teaching</a> <span style="opacity:.5">/</span> <a href="/course-builder.html?id=${esc(course.id)}#s-quizzes">${u(course.title)}</a> <span style="opacity:.5">/</span> <span style="color:var(--ink2)">Quiz</span></div><div style="margin-inline-start:auto;display:flex;gap:8px"><button class="btn btn-sm btn-ghost" id="preview">Preview as student</button><button class="btn btn-sm" id="save">Save quiz</button></div></div></div>
<div class="wrap wide" style="padding-top:28px"><div style="display:grid;grid-template-columns:1fr 340px;gap:32px;align-items:start" class="two"><div>
<div class="card" style="padding:24px;margin-bottom:18px"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px"><div class="h3">Quiz settings</div><span class="mono">${quiz.questions.length} · ${quizMarks(quiz)} marks</span></div>
<div style="display:grid;grid-template-columns:1.6fr 1fr 1fr 1fr;gap:14px"><div class="field" style="margin:0"><label for="s-title">Title</label><input class="input" id="s-title" value="${esc(quiz.title)}"/></div><div class="field" style="margin:0"><label for="s-pass">Pass mark (%)</label><input class="input" id="s-pass" inputmode="numeric" value="${quiz.passPct}" style="direction:ltr"/></div><div class="field" style="margin:0"><label for="s-time">Time limit (min, 0 = none)</label><input class="input" id="s-time" inputmode="numeric" value="${quiz.timeLimit}" style="direction:ltr"/></div><div class="field" style="margin:0"><label for="s-att">Attempts (0 = unlimited)</label><input class="input" id="s-att" inputmode="numeric" value="${quiz.attempts}" style="direction:ltr"/></div></div>
<div class="field" style="margin:14px 0 0"><label for="s-les">Shown after this lesson</label><select class="select" id="s-les"><option value="">At the end of the course</option>${course.lessons.map((l) => `<option value="${esc(l.id)}" ${l.id === quiz.lessonId ? "selected" : ""}>${esc(l.title || "Untitled lesson")}</option>`).join("")}</select></div></div>
<div id="qs">${quiz.questions
    .map((q, i) => {
      if (i !== open)
        return `<div class="card qcard-head" data-open="${i}" style="padding:16px 22px;margin-bottom:10px;display:flex;align-items:center;gap:14px"><span class="badge grey">Question ${i + 1}</span><div class="grow" style="flex:1;font-size:13.5px;min-width:0" translate="no">${esc(q.text || "Untitled question")}</div>${q.correct === null || q.correct === undefined ? '<span class="badge red">No answer set</span>' : ""}<span class="small muted">${q.marks} marks</span><span style="color:var(--muted)">⌄</span></div>`;
      return `<div class="card" style="padding:22px;margin-bottom:16px" data-q="${i}"><div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px"><span class="badge">Question ${i + 1}</span><div style="display:flex;gap:8px;align-items:center"><label class="small muted" for="q-marks">Marks</label><input class="input" id="q-marks" data-f="marks" value="${q.marks}" inputmode="numeric" style="width:64px;padding:7px 10px;direction:ltr"/><button class="btn btn-sm btn-ghost" data-del>Delete</button></div></div>
<div class="field"><label for="q-text">Question text</label><textarea class="input" id="q-text" data-f="text" style="min-height:70px">${esc(q.text)}</textarea></div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px">${[0, 1, 2, 3].map((j) => `<div class="field"><label>Option ${L[j]}${j > 1 ? " (optional)" : ""}</label><input class="input" data-o="${j}" value="${esc(q.options[j] || "")}"/></div>`).join("")}</div>
<div class="field" style="max-width:280px"><label for="q-correct">Correct answer</label><select class="select" id="q-correct" data-f="correct"><option value="">Choose the correct option</option>${[0, 1, 2, 3].map((j) => `<option value="${j}" ${q.correct === j ? "selected" : ""}>Option ${L[j]}</option>`).join("")}</select></div>
<div class="callout" style="font-size:12.5px">Only one answer can be correct. Students see the options in the order you enter them.</div></div>`;
    })
    .join("")}</div>
${quiz.questions.length ? "" : emptyState({ title: "No questions yet", text: "Add the first question to this quiz." })}
<button class="btn btn-block btn-ghost" style="margin-top:6px" id="add-q">+ Add question</button>
<div class="small muted" id="foot" style="text-align:center;margin-top:10px"></div></div>
<aside style="display:flex;flex-direction:column;gap:16px"><div class="card" style="padding:18px"><div class="eyebrow" style="margin-bottom:12px">Student preview</div><div id="prev"></div></div>
<div class="card" style="padding:18px"><div class="eyebrow" style="margin-bottom:10px">Course</div><div style="font-size:13.5px;font-weight:500" translate="no">${esc(course.title)}</div><div class="small muted" style="margin-top:12px">A quiz belongs to one lesson. Moving the lesson moves the quiz with it.</div></div></aside></div></div>`;
  renderFoot();
  renderPrev();

  const setF = (sel, fn) => $(sel).addEventListener("input", (e) => (fn(e.target.value), mark(), renderFoot()));
  setF("#s-title", (v) => (quiz.title = v));
  setF("#s-pass", (v) => (quiz.passPct = Math.min(100, Math.max(0, Number(v) || 0))));
  setF("#s-time", (v) => (quiz.timeLimit = Math.max(0, Number(v) || 0)));
  setF("#s-att", (v) => (quiz.attempts = Math.max(0, Number(v) || 0)));
  $("#s-les").addEventListener("change", (e) => ((quiz.lessonId = e.target.value || null), mark()));
  $("#qs").addEventListener("click", async (e) => {
    const o = e.target.closest("[data-open]");
    if (o) return (open = Number(o.dataset.open)), draw();
    if (e.target.closest("[data-del]")) {
      if (await confirmBox("Delete this question?", "It will be removed from the quiz.", "Delete question", true)) {
        quiz.questions.splice(open, 1);
        open = Math.min(open, quiz.questions.length - 1);
        mark();
        draw();
      }
    }
  });
  const card = $("[data-q]");
  if (card) {
    const q = quiz.questions[open];
    card.addEventListener("input", (e) => {
      const f = e.target.dataset.f;
      if (f === "text") q.text = e.target.value;
      else if (f === "marks") q.marks = Math.max(0, Number(e.target.value) || 0);
      else if (e.target.dataset.o !== undefined) q.options[Number(e.target.dataset.o)] = e.target.value;
      mark();
      renderPrev();
      renderFoot();
    });
    $("#q-correct").addEventListener("change", (e) => {
      q.correct = e.target.value === "" ? null : Number(e.target.value);
      mark();
      renderFoot();
    });
  }
  $("#add-q").addEventListener("click", () => {
    quiz.questions.push({ id: uid("q"), text: "", options: ["", "", "", ""], correct: null, marks: 2 });
    open = quiz.questions.length - 1;
    mark();
    draw();
    $("#q-text").focus();
  });
  $("#save").addEventListener("click", () => save());
  $("#preview").addEventListener("click", async () => {
    const w = window.open("", "_blank");
    if (await save(false)) {
      const url = `/quiz.html?course=${course.id}&quiz=${quiz.id}`;
      w ? (w.location.href = url) : (location.href = url);
    } else w?.close();
  });
}

function renderFoot() {
  const m = missing();
  $("#foot").textContent = `${quiz.questions.length === 1 ? "1 question" : `${quiz.questions.length} questions`} · ${quizMarks(quiz)} marks total${m ? ` · ${m === 1 ? "1 question" : `${m} questions`} still missing a correct answer` : ""}`;
}

function renderPrev() {
  const q = quiz.questions[open];
  $("#prev").innerHTML = q
    ? `<div style="border:1px solid var(--line);border-radius:14px;padding:16px;background:#FBFAF5"><div class="mono" style="margin-bottom:10px">QUESTION ${open + 1} OF ${quiz.questions.length}</div><div style="font-size:14px;line-height:1.45;margin-bottom:14px" translate="no">${esc(q.text || "Your question appears here")}</div>${q.options.map((t, j) => (t.trim() ? `<div class="opt ${q.correct === j ? "sel" : ""}" style="padding:11px 12px;font-size:12.5px;margin-bottom:7px;cursor:default"><span class="k" style="width:22px;height:22px;font-size:10px">${L[j]}</span><span translate="no">${esc(t)}</span></div>` : "")).join("")}</div>`
    : '<p class="small muted">Add a question to see how students will see it.</p>';
}

if (course && quiz && course.instructorId === user.id) draw();
