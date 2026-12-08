import { requireUser } from "./auth.js";
import { getCourse, items, getEnrollment, enroll, setLessonDone, setLastItem, listAttempts, progress, itemUrl, getNote, setNote, certId } from "./store.js";
import { esc, u, $, $$, param, emptyState, toast, flash, debounce, mins } from "./ui.js";

const user = await requireUser();
const view = $("#view");
const course = await getCourse(param("course"));
const owner = course && course.instructorId === user.id;

if (!course || (course.status !== "published" && !owner)) {
  view.innerHTML = emptyState({ title: "Lesson not found", text: "This course does not exist or is not published.", action: '<a class="btn btn-sm" href="/my-learning.html">My learning</a>' });
} else {
  let enr = await getEnrollment(user.id, course.id);
  if (!enr && owner) enr = await enroll(user, course, 0, true);
  if (!enr) {
    flash("Enroll in this course to open its lessons.");
    location.replace(`/course.html?id=${course.id}`);
  } else {
    const all = items(course);
    let cur = all.find((i) => i.id === param("item"));
    if (!all.length) view.innerHTML = emptyState({ title: "No lessons yet", text: "The instructor has not added lessons to this course.", action: `<a class="btn btn-sm" href="/course.html?id=${esc(course.id)}">Back to course</a>` });
    else {
      if (!cur) {
        const p0 = progress(course, enr, await listAttempts({ userId: user.id, courseId: course.id }));
        cur = p0.next || all[0];
      }
      if (cur.kind === "quiz") location.replace(itemUrl(course.id, cur));
      else {
        await setLastItem(user.id, course.id, cur.id);
        let tab = "overview";
        await render();

        async function render() {
          enr = await getEnrollment(user.id, course.id);
          const attempts = await listAttempts({ userId: user.id, courseId: course.id });
          const p = progress(course, enr, attempts);
          const L = cur.ref;
          const idx = all.findIndex((i) => i.id === cur.id);
          const prev = all[idx - 1];
          const next = all[idx + 1];
          const done = p.isDone(cur.id);
          const quizAfter = all.find((i) => i.kind === "quiz" && i.ref.lessonId === cur.id);
          const note = await getNote(user.id, cur.id);
          const video = videoHtml(L.videoUrl);
          const side = all
            .map((it) => {
              const d = p.isDone(it.id);
              const isCur = it.id === cur.id;
              return `<a class="lesson ${isCur ? "now" : ""} ${d ? "done" : ""}" style="padding:11px 16px;font-size:13px" href="${itemUrl(course.id, it)}"><span class="idx">${d ? "✓" : String(it.n).padStart(2, "0")}</span><div class="grow" ${it.kind === "quiz" ? 'style="color:var(--accent)"' : ""}>${it.kind === "quiz" ? "Quiz · " : ""}${u(it.ref.title || "Untitled")}</div>${isCur ? '<span class="badge" style="font-size:10px">Now</span>' : ""}</a>`;
            })
            .join("");
          document.title = `${L.title} · Manara`;
          view.innerHTML = `<div class="small muted" style="margin-bottom:14px"><a href="/course.html?id=${esc(course.id)}">${u(course.title)}</a> <span style="opacity:.5">/</span> <span style="color:var(--ink2)">Lesson ${String(cur.n).padStart(2, "0")}</span></div>
<div style="display:grid;grid-template-columns:1fr 330px;gap:34px;align-items:start" class="two"><div>${video}
<div style="display:flex;align-items:center;justify-content:space-between;margin:20px 0 6px;gap:12px;flex-wrap:wrap"><h1 class="h2" style="font-size:28px">${u(L.title)}</h1><div class="pillnav" id="tabs"><button class="${tab === "overview" ? "on" : ""}" data-tab="overview">Overview</button><button class="${tab === "transcript" ? "on" : ""}" data-tab="transcript">Transcript</button><button class="${tab === "notes" ? "on" : ""}" data-tab="notes">Notes</button></div></div>
<div class="metarow" style="margin-bottom:16px"><span>Lesson ${cur.n}</span>${L.minutes ? `<span>·</span><span>${L.minutes} min</span>` : ""}<span>·</span><span>Instructor: ${u(course.instructorName)}</span></div>
<div id="pane">${pane(L, note)}</div>
<div style="display:flex;align-items:center;gap:10px;margin-top:26px;flex-wrap:wrap">
${prev ? `<a class="btn btn-ghost btn-sm" href="${itemUrl(course.id, prev)}">← Previous</a>` : ""}
<button class="btn ${done ? "btn-ghost" : ""}" id="complete">${done ? "Completed ✓ (undo)" : "Mark as complete"}</button>
${quizAfter ? `<a class="btn btn-ghost" href="${itemUrl(course.id, quizAfter)}">Take the quiz →</a>` : ""}
${next ? `<a class="btn btn-ghost btn-sm" href="${itemUrl(course.id, next)}">Next →</a>` : ""}
<span class="small muted" style="margin-inline-start:auto">Lesson ${cur.n} of ${all.length}</span></div></div>
<aside class="card sticky" style="overflow:hidden;position:sticky;top:96px"><div class="panelbody" style="display:flex;align-items:center;gap:16px;border-bottom:1px solid var(--line2)"><div class="ring" style="width:64px;height:64px;font-size:14px;background:conic-gradient(var(--brand) 0 ${p.pct}%,var(--line2) ${p.pct}% 100%)"><span>${p.pct}%</span></div><div><div style="font-weight:600;font-size:14px">Course progress</div><div class="small muted">${p.done} of ${p.total} items done</div><div class="small muted">${p.quizzesPassed} of ${p.quizzesTotal} quizzes passed</div></div></div>
<div class="panelhead" style="padding:12px 18px"><span class="eyebrow">Curriculum</span></div><div style="max-height:380px;overflow:auto">${side}</div>
${next ? `<div class="panelbody" style="border-top:1px solid var(--line2)"><div class="small muted" style="margin-bottom:8px">Next up</div><div style="font-weight:600;font-size:13.5px;margin-bottom:12px">${next.kind === "quiz" ? "Quiz · " : ""}${u(next.ref.title || "Untitled")}</div><a class="btn btn-sm btn-block btn-ghost" href="${itemUrl(course.id, next)}">${next.kind === "quiz" ? "Open quiz" : "Open lesson"}</a></div>` : p.complete ? `<div class="panelbody" style="border-top:1px solid var(--line2)"><div class="small muted" style="margin-bottom:10px">You finished this course.</div><a class="btn btn-sm btn-block" href="/certificate.html?course=${esc(course.id)}">View certificate</a></div>` : ""}
</aside></div>`;

          $("#tabs").addEventListener("click", (e) => {
            const b = e.target.closest("[data-tab]");
            if (!b) return;
            tab = b.dataset.tab;
            $$("#tabs button").forEach((x) => x.classList.toggle("on", x === b));
            $("#pane").innerHTML = pane(L, note);
            bindNote();
          });
          bindNote();
          $("#complete").addEventListener("click", async () => {
            const now = !p.isDone(cur.id);
            await setLessonDone(user.id, course.id, cur.id, now);
            const p2 = progress(course, await getEnrollment(user.id, course.id), await listAttempts({ userId: user.id, courseId: course.id }));
            toast(now ? (p2.complete ? "Course complete! Your certificate is ready." : "Lesson marked as complete.") : "Marked as not complete.", now ? "ok" : "");
            await render();
          });
          function bindNote() {
            const ta = $("#note");
            if (ta)
              ta.addEventListener("input", debounce(async () => {
                await setNote(user.id, cur.id, ta.value);
                $("#note-state").textContent = "Saved";
              }, 400));
          }
        }

        function pane(L, note) {
          if (tab === "transcript") return L.transcript ? `<div class="lesson-text">${u(L.transcript)}</div>` : '<p class="small muted">No transcript for this lesson yet.</p>';
          if (tab === "notes") return `<textarea class="input tall" id="note" placeholder="Write your notes for this lesson. They save automatically.">${esc(note)}</textarea><div class="small muted" id="note-state" style="margin-top:6px">Only you can see your notes.</div>`;
          return L.content ? `<div class="lesson-text">${u(L.content)}</div>` : '<p class="small muted">The instructor has not added a description to this lesson yet.</p>';
        }

        function videoHtml(url) {
          url = (url || "").trim();
          if (!url) return `<div class="video"><div class="ph"><b>No video yet</b>The instructor has not added a video to this lesson.</div></div>`;
          const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
          if (yt) return `<div class="video"><iframe src="https://www.youtube.com/embed/${yt[1]}" allowfullscreen title="Lesson video"></iframe></div>`;
          const vm = url.match(/vimeo\.com\/(\d+)/);
          if (vm) return `<div class="video"><iframe src="https://player.vimeo.com/video/${vm[1]}" allowfullscreen title="Lesson video"></iframe></div>`;
          if (/\.(mp4|webm|ogg)(\?|$)/i.test(url)) return `<div class="video"><video src="${esc(url)}" controls preload="metadata"></video></div>`;
          return `<div class="video"><div class="ph"><b>Video</b><a class="btn btn-sm" href="${esc(url)}" target="_blank" rel="noopener">Open the video</a></div></div>`;
        }
      }
    }
  }
}
