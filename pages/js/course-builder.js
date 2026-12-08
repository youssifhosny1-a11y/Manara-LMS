import { requireUser } from "./auth.js";
import { getCourse, blankCourse, saveCourse, CATEGORIES, uid, items, quizMarks } from "./store.js";
import { esc, u, $, $$, param, money, cover, avClass, initials, emptyState, toast, confirmBox, dateShort } from "./ui.js";

const user = await requireUser();
const view = $("#view");
let c = param("id") ? await getCourse(param("id")) : blankCourse(user);
let dirty = false;
let savedAt = c?.isNew ? null : c?.updatedAt;
const openLesson = new Set();

if (!c || (!c.isNew && c.instructorId !== user.id)) {
  view.innerHTML = `<div class="wrap" style="padding-top:40px">${emptyState({ title: "Course not found", text: "You can only edit your own courses.", action: '<a class="btn btn-sm" href="/teaching-dashboard.html">Teaching dashboard</a>' })}</div>`;
} else {
  skeleton();
  renderAll();
  if (location.hash) setTimeout(() => document.getElementById(location.hash.slice(1))?.scrollIntoView(), 50);
  window.addEventListener("beforeunload", (e) => {
    if (dirty) e.preventDefault();
  });
}

const mark = () => {
  dirty = true;
  $("#saved-at").textContent = "Unsaved changes";
};

async function persist(msg) {
  if (!c.title.trim()) {
    toast("Give your course a title first.", "err");
    $("#f-title").classList.add("err");
    $("#f-title").focus();
    return false;
  }
  c = { ...(await saveCourse(c)), isNew: false };
  dirty = false;
  savedAt = c.updatedAt;
  if (!param("id")) history.replaceState(null, "", `/course-builder.html?id=${c.id}`);
  $("#saved-at").textContent = "Saved just now";
  if (msg) toast(msg, "ok");
  return true;
}

function skeleton() {
  view.innerHTML = `<div style="border-bottom:1px solid var(--line);background:#FBFAF5"><div class="wrap" style="display:flex;align-items:center;gap:16px;height:64px"><div class="small muted"><a href="/teaching-dashboard.html">Teaching</a> <span style="opacity:.5">/</span> <span style="color:var(--ink2)" id="crumb"></span></div><span class="badge" id="status"></span><div style="margin-inline-start:auto;display:flex;gap:8px"><button class="btn btn-sm btn-ghost" id="preview">Preview</button><button class="btn btn-sm btn-ghost" id="save">Save draft</button><button class="btn btn-sm" id="publish">Publish</button></div></div></div>
<div class="wrap wide" style="padding-top:28px"><div style="display:grid;grid-template-columns:216px 1fr 300px;gap:32px;align-items:start" class="two"><aside style="position:sticky;top:90px"><div class="eyebrow" style="margin-bottom:14px">Course setup</div><div id="steps"></div><div style="border-top:1px solid var(--line);margin:16px 0"></div><div class="small muted" id="saved-at"></div></aside>
<div><div class="card" style="padding:26px" id="s-details"><div class="h3" style="margin-bottom:4px">Course details</div><div class="small muted" style="margin-bottom:20px">This is what students see in the catalogue and on the course page.</div>
<div class="field"><label for="f-title">Course title <span class="req">*</span></label><input class="input" id="f-title" placeholder="For example: Python for beginners"/></div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:16px"><div class="field"><label for="f-cat">Category</label><select class="select" id="f-cat">${CATEGORIES.map((x) => `<option>${x}</option>`).join("")}</select></div><div class="field"><label for="f-price">Price (EGP, 0 for free)</label><input class="input" id="f-price" inputmode="numeric" style="direction:ltr"/></div></div>
<div class="field"><label for="f-desc">Description</label><textarea class="input" id="f-desc" placeholder="What is this course about and who is it for?"></textarea></div>
<div class="field"><label for="f-skill">Skills students will gain</label><div class="tagrow" id="skills" style="margin-bottom:8px"></div><input class="input" id="f-skill" placeholder="Type a skill and press Enter"/></div>
<div class="field" style="margin-bottom:0"><label for="f-tag">Tags</label><div class="tagrow" id="tags" style="margin-bottom:8px"></div><input class="input" id="f-tag" placeholder="Type a tag and press Enter"/></div></div>
<div class="card" style="padding:26px;margin-top:20px" id="s-syllabus"><div class="h3" style="margin-bottom:4px">Syllabus</div><div class="small muted" style="margin-bottom:14px">An overview of the weeks or modules, shown on the course page.</div><textarea class="input tall" id="f-syl" placeholder="Week 1: ..."></textarea></div>
<div class="card" style="margin-top:20px;overflow:hidden" id="s-curriculum"><div class="panelhead"><div class="h3">Curriculum</div><button class="btn btn-sm btn-ghost" data-add-lesson>+ Add lesson</button></div><div id="lessons"></div><div style="padding:14px 20px;background:#FBFAF5"><button class="btn btn-sm btn-ghost" data-add-lesson>+ Add lesson</button><span class="small muted" style="margin-inline-start:12px">Drag a lesson by its handle, or use the arrows, to reorder</span></div></div>
<div class="card" style="margin-top:20px;overflow:hidden" id="s-quizzes"><div class="panelhead"><div class="h3">Quizzes</div><button class="btn btn-sm btn-ghost" id="add-quiz">+ Add quiz</button></div><div id="quizzes"></div></div>
<div class="card" style="padding:26px;margin-top:20px" id="s-pricing"><div class="h3" style="margin-bottom:4px">Pricing and publish</div><div class="small muted" style="margin-bottom:18px">Optionally give students a promo code. They enter it at checkout.</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:16px"><div class="field"><label for="f-code">Promo code</label><input class="input" id="f-code" placeholder="Optional" style="direction:ltr;text-transform:uppercase"/></div><div class="field"><label for="f-pct">Discount (%)</label><input class="input" id="f-pct" inputmode="numeric" placeholder="0" style="direction:ltr"/></div></div><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><button class="btn" id="publish2">Publish course</button><span class="small muted" id="pub-note"></span></div></div></div>
<aside style="display:flex;flex-direction:column;gap:16px"><div class="card" style="padding:18px"><div class="eyebrow" style="margin-bottom:12px">Checklist</div><div id="checklist"></div></div><div class="card" style="padding:16px"><div class="eyebrow" style="margin-bottom:12px">Card preview</div><div id="cardprev"></div></div></aside></div></div>`;

  $("#f-title").value = c.title;
  $("#f-cat").value = c.category;
  $("#f-price").value = c.price || "";
  $("#f-desc").value = c.description;
  $("#f-syl").value = c.syllabus;
  $("#f-code").value = c.coupon?.code || "";
  $("#f-pct").value = c.coupon?.percent || "";

  const bind = (sel, fn) => $(sel).addEventListener("input", (e) => { fn(e.target.value); e.target.classList.remove("err"); mark(); renderSide(); });
  bind("#f-title", (v) => (c.title = v));
  bind("#f-cat", (v) => (c.category = v));
  bind("#f-price", (v) => (c.price = Math.max(0, Number(v.replace(/[^\d.]/g, "")) || 0)));
  bind("#f-desc", (v) => (c.description = v));
  bind("#f-syl", (v) => (c.syllabus = v));
  bind("#f-code", (v) => (c.coupon = { ...c.coupon, code: v.trim() }));
  bind("#f-pct", (v) => (c.coupon = { ...c.coupon, percent: Math.min(100, Math.max(0, Number(v) || 0)) }));
  $("#f-cat").addEventListener("change", (e) => (c.category = e.target.value, mark(), renderSide()));

  for (const [key, input, box] of [["skills", "#f-skill", "#skills"], ["tags", "#f-tag", "#tags"]]) {
    $(input).addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      const v = e.target.value.trim();
      if (v && !c[key].some((x) => x.toLowerCase() === v.toLowerCase())) {
        c[key].push(v);
        mark();
        renderChips();
        renderSide();
      }
      e.target.value = "";
    });
    $(box).addEventListener("click", (e) => {
      const x = e.target.closest("[data-rm]");
      if (x) {
        c[key].splice(Number(x.dataset.rm), 1);
        mark();
        renderChips();
        renderSide();
      } else if (e.target.closest("[data-focus]")) $(input).focus();
    });
  }

  $("#steps").addEventListener("click", (e) => {
    const b = e.target.closest("[data-go]");
    if (b) document.getElementById(b.dataset.go).scrollIntoView({ behavior: "smooth", block: "start" });
  });
  $$("[data-add-lesson]").forEach((b) => b.addEventListener("click", () => {
    const l = { id: uid("les"), title: "", minutes: 0, videoUrl: "", content: "", transcript: "" };
    c.lessons.push(l);
    openLesson.add(l.id);
    mark();
    renderAll();
    $(`[data-lid="${l.id}"] [data-f=title]`)?.focus();
  }));
  $("#add-quiz").addEventListener("click", async () => {
    if (!c.title.trim()) return toast("Give your course a title first.", "err");
    const q = { id: uid("qz"), title: `Quiz ${c.quizzes.length + 1}`, lessonId: c.lessons.at(-1)?.id || null, passPct: 60, timeLimit: 0, attempts: 2, questions: [] };
    c.quizzes.push(q);
    if (await persist()) location.href = `/quiz-builder.html?course=${c.id}&quiz=${q.id}`;
  });
  $("#save").addEventListener("click", () => persist("Draft saved."));
  $("#preview").addEventListener("click", async () => {
    const w = window.open("", "_blank");
    if (await persist()) {
      const first = items(c)[0];
      const url = `/course.html?id=${c.id}`;
      w ? (w.location.href = url) : (location.href = url);
    } else w?.close();
  });
  const publish = async () => {
    if (c.status === "published") {
      c.status = "draft";
      if (await persist("Course unpublished. It is hidden from the catalogue.")) renderAll();
      else c.status = "published";
      return;
    }
    const missing = [];
    if (!c.title.trim()) missing.push("a title");
    if (!c.lessons.length) missing.push("at least one lesson");
    if (c.lessons.some((l) => !l.title.trim())) missing.push("a title for every lesson");
    if (missing.length) return toast(`Before publishing, add ${missing.join(", ")}.`, "err");
    c.status = "published";
    if (await persist("Published. Students can find your course now.")) renderAll();
    else c.status = "draft";
  };
  $("#publish").addEventListener("click", publish);
  $("#publish2").addEventListener("click", publish);

  $("#lessons").addEventListener("click", async (e) => {
    const row = e.target.closest("[data-lid]");
    if (!row) return;
    const id = row.dataset.lid;
    const i = c.lessons.findIndex((l) => l.id === id);
    if (e.target.closest("[data-edit]")) {
      openLesson.has(id) ? openLesson.delete(id) : openLesson.add(id);
      renderLessons();
    } else if (e.target.closest("[data-up]") && i > 0) {
      [c.lessons[i - 1], c.lessons[i]] = [c.lessons[i], c.lessons[i - 1]];
      mark(); renderAll();
    } else if (e.target.closest("[data-down]") && i < c.lessons.length - 1) {
      [c.lessons[i + 1], c.lessons[i]] = [c.lessons[i], c.lessons[i + 1]];
      mark(); renderAll();
    } else if (e.target.closest("[data-del]")) {
      if (await confirmBox("Delete this lesson?", `“${esc(c.lessons[i].title || "Untitled")}” will be removed from the course.`, "Delete lesson", true)) {
        c.quizzes.forEach((q) => q.lessonId === id && (q.lessonId = null));
        c.lessons.splice(i, 1);
        mark(); renderAll();
      }
    }
  });
  $("#lessons").addEventListener("input", (e) => {
    const f = e.target.dataset.f;
    const row = e.target.closest("[data-lid]");
    if (!f || !row) return;
    const l = c.lessons.find((x) => x.id === row.dataset.lid);
    l[f] = f === "minutes" ? Math.max(0, Number(e.target.value) || 0) : e.target.value;
    mark();
    if (f === "title") row.querySelector(".ltitle").textContent = l.title || "Untitled lesson";
    renderSide();
  });
  // drag to reorder
  let dragId = null;
  $("#lessons").addEventListener("dragstart", (e) => {
    const row = e.target.closest("[data-lid]");
    if (!row) return;
    dragId = row.dataset.lid;
    row.classList.add("dragging");
    e.dataTransfer?.setData("text/plain", dragId);
  });
  $("#lessons").addEventListener("dragover", (e) => {
    if (!dragId) return;
    e.preventDefault();
    $$("#lessons .dropline").forEach((x) => x.classList.remove("dropline"));
    e.target.closest("[data-lid]")?.classList.add("dropline");
  });
  $("#lessons").addEventListener("drop", (e) => {
    const row = e.target.closest("[data-lid]");
    e.preventDefault();
    if (!row || !dragId || row.dataset.lid === dragId) return renderLessons();
    const from = c.lessons.findIndex((l) => l.id === dragId);
    const [m] = c.lessons.splice(from, 1);
    c.lessons.splice(c.lessons.findIndex((l) => l.id === row.dataset.lid), 0, m);
    dragId = null;
    mark(); renderAll();
  });
  $("#lessons").addEventListener("dragend", () => { dragId = null; renderLessons(); });

  $("#quizzes").addEventListener("click", async (e) => {
    const row = e.target.closest("[data-qid]");
    if (!row) return;
    const q = c.quizzes.find((x) => x.id === row.dataset.qid);
    if (e.target.closest("[data-qdel]")) {
      if (await confirmBox("Delete this quiz?", `“${esc(q.title)}” and its questions will be removed.`, "Delete quiz", true)) {
        c.quizzes = c.quizzes.filter((x) => x !== q);
        mark(); renderAll();
      }
    } else if (e.target.closest("[data-qedit]")) {
      if (await persist()) location.href = `/quiz-builder.html?course=${c.id}&quiz=${q.id}`;
    }
  });
}

function renderChips() {
  $("#skills").innerHTML = c.skills.map((s, i) => `<span class="chip"><span translate="no">${esc(s)}</span><button class="x" data-rm="${i}" aria-label="Remove">×</button></span>`).join("") + `<button class="chip soft" data-focus type="button">+ Add skill</button>`;
  $("#tags").innerHTML = c.tags.map((s, i) => `<span class="chip on"><span translate="no">${esc(s)}</span><button class="x" data-rm="${i}" aria-label="Remove">×</button></span>`).join("") + `<button class="chip soft" data-focus type="button">+ New tag</button>`;
}

function renderLessons() {
  $("#lessons").innerHTML = c.lessons.length
    ? c.lessons.map((l, i) => {
        const nq = c.quizzes.filter((q) => q.lessonId === l.id).length;
        const open = openLesson.has(l.id);
        return `<div data-lid="${l.id}" draggable="true" style="border-bottom:1px solid var(--line2)"><div style="display:flex;align-items:center;gap:14px;padding:13px 20px"><span class="drag" title="Drag to reorder">⋮⋮</span><span class="mono" style="width:20px">${String(i + 1).padStart(2, "0")}</span><div class="grow" style="flex:1;min-width:0"><div style="font-size:13.5px;font-weight:500" class="ltitle" translate="no">${esc(l.title || "Untitled lesson")}</div><div class="small muted">${l.minutes ? `${l.minutes} min · ` : ""}${nq === 1 ? "1 quiz" : `${nq} quizzes`}</div></div><span class="badge ${l.videoUrl ? "" : "grey"}">${l.videoUrl ? "Video added" : "No video"}</span><button class="btn btn-sm btn-ghost" data-up aria-label="Move up">↑</button><button class="btn btn-sm btn-ghost" data-down aria-label="Move down">↓</button><button class="btn btn-sm btn-ghost" data-edit>${open ? "Done" : "Edit"}</button><button class="btn btn-sm btn-ghost" data-del>Delete</button></div>
${open ? `<div class="inline-form"><div style="display:grid;grid-template-columns:1fr 140px;gap:14px"><div class="field"><label>Lesson title</label><input class="input" data-f="title" value="${esc(l.title)}"/></div><div class="field"><label>Minutes</label><input class="input" data-f="minutes" inputmode="numeric" value="${l.minutes || ""}" style="direction:ltr"/></div></div><div class="field"><label>Video link (YouTube, Vimeo or an .mp4 file)</label><input class="input" data-f="videoUrl" value="${esc(l.videoUrl)}" placeholder="https://" style="direction:ltr"/></div><div class="field"><label>Description</label><textarea class="input" data-f="content">${esc(l.content)}</textarea></div><div class="field" style="margin-bottom:0"><label>Transcript</label><textarea class="input" data-f="transcript">${esc(l.transcript)}</textarea></div></div>` : ""}</div>`;
      }).join("")
    : `<div class="panelbody">${emptyState({ title: "No lessons yet", text: "Add the first lesson to start building the curriculum." }).replace("empty", "empty plain")}</div>`;
}

function renderQuizzes() {
  $("#quizzes").innerHTML = c.quizzes.length
    ? c.quizzes.map((q) => {
        const les = c.lessons.find((l) => l.id === q.lessonId);
        return `<div data-qid="${q.id}" style="display:flex;align-items:center;gap:14px;padding:13px 20px;border-bottom:1px solid var(--line2)"><span class="badge amber">Quiz</span><div class="grow" style="flex:1;min-width:0"><div style="font-size:13.5px;font-weight:500" translate="no">${esc(q.title)}</div><div class="small muted">${q.questions.length === 1 ? "1 question" : `${q.questions.length} questions`} · ${quizMarks(q)} marks${les ? ` · after lesson: ${u(les.title || "Untitled")}` : ""}</div></div><button class="btn btn-sm btn-ghost" data-qedit>Edit</button><button class="btn btn-sm btn-ghost" data-qdel>Delete</button></div>`;
      }).join("")
    : `<div class="panelbody">${emptyState({ title: "No quizzes yet", text: "Add a quiz to test what students learned." }).replace("empty", "empty plain")}</div>`;
}

function renderSide() {
  const lessons = c.lessons.length;
  const ready = [
    [!!c.title.trim() && !!c.category, "Course details"],
    [!!c.description.trim(), "Description written"],
    [!!c.syllabus.trim(), "Syllabus written"],
    [lessons > 0, lessons === 1 ? "1 lesson added" : `${lessons} lessons added`],
    [c.quizzes.length > 0 && c.quizzes.every((q) => q.questions.length && q.questions.every((x) => x.correct !== null && x.correct !== undefined)), c.quizzes.length ? "Quizzes ready" : "No quiz added"],
    [true, `Price set: ${c.price > 0 ? money(c.price) : "Free"}`],
  ];
  $("#checklist").innerHTML = ready.map(([ok, t]) => `<div class="chk ${ok ? "ok" : ""}"><i>${ok ? "✓" : "!"}</i>${t}</div>`).join("");
  const its = items(c);
  const l = its.filter((i) => i.kind === "lesson").length;
  $("#cardprev").innerHTML = `<div class="ccard" style="padding:10px;border-radius:14px;cursor:default">${cover(c)}<div class="body"><div class="metarow"><span class="chip soft" style="padding:3px 8px;font-size:10px">${esc(c.category)}</span><span>${l === 1 ? "1 lesson" : `${l} lessons`}</span></div><h3 style="font-size:14px">${u(c.title || "Course title")}</h3><div class="inst"><span class="av sm ${avClass(c.instructorName)}" translate="no">${esc(initials(c.instructorName))}</span>${u(c.instructorName)}</div></div><div class="bottom"><span class="price" style="font-size:13.5px">${c.price > 0 ? money(c.price) : "Free"}</span></div></div>`;
  $("#steps").innerHTML = [
    ["s-details", "Course details", !!c.title.trim()],
    ["s-syllabus", "Syllabus", !!c.syllabus.trim()],
    ["s-curriculum", "Curriculum", lessons > 0],
    ["s-quizzes", "Quizzes", c.quizzes.length > 0],
    ["s-pricing", "Pricing and publish", c.status === "published"],
  ].map(([id, t, ok], i) => `<button class="stepitem ${ok ? "ok" : ""}" data-go="${id}"><span class="n">${ok ? "✓" : i + 1}</span>${t}</button>`).join("");
}

function renderAll() {
  const pub = c.status === "published";
  $("#crumb").textContent = c.title || "New course";
  $("#crumb").setAttribute("translate", c.title ? "no" : "yes");
  $("#status").className = `badge ${pub ? "" : "grey"}`;
  $("#status").textContent = pub ? "Published" : "Draft";
  $("#publish").textContent = pub ? "Unpublish" : "Publish";
  $("#publish2").textContent = pub ? "Unpublish course" : "Publish course";
  $("#pub-note").textContent = pub ? "Students can see this course now." : "Needs a title and at least one lesson.";
  $("#saved-at").textContent = dirty ? "Unsaved changes" : savedAt ? `Last saved ${dateShort(savedAt)}` : "Not saved yet";
  renderChips();
  renderLessons();
  renderQuizzes();
  renderSide();
}
