// Data layer for every page: one function per call to the backend.
// Nothing is stored in the browser. Every function is async and returns the shapes the
// pages already use, so the only work left is the server: ROUTES.md lists every
// endpoint, its request body and its response.
import { api } from "./api.js";
import { getUser } from "./auth.js";

const enc = encodeURIComponent;
const query = (params) => {
  const qs = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== "") qs.set(k, v);
  const s = qs.toString();
  return s ? `?${s}` : "";
};
const orNull = async (promise) => {
  try {
    return await promise;
  } catch (err) {
    if (err.status === 404) return null;
    throw err;
  }
};

export const uid = (p = "id") => `${p}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;

export const CATEGORIES = ["Development", "Design", "Data", "Marketing", "Business", "Arts", "Other"];

// ---------- courses ----------
export async function listCourses({ status, ownerId, q } = {}) {
  return api(`/api/courses${query({ status, ownerId, q })}`);
}

export async function getCourse(id) {
  return orNull(api(`/api/courses/${enc(id)}`));
}

// A new course for the builder. Nothing is sent until the instructor saves.
export function blankCourse(user) {
  const n = 1;
  return {
    id: uid("crs"),
    code: `CRS-${String(100 + n).padStart(3, "0")}`,
    title: "",
    category: CATEGORIES[0],
    price: 0,
    description: "",
    syllabus: "",
    skills: [],
    tags: [],
    coupon: { code: "", percent: 0 },
    status: "draft",
    instructorId: user.id,
    instructorName: user.name,
    lessons: [],
    quizzes: [],
    cover: 1,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    isNew: true,
  };
}

export async function saveCourse(course) {
  const body = { ...course };
  const isNew = !!body.isNew;
  delete body.isNew;
  body.updatedAt = Date.now();
  return isNew
    ? api("/api/courses", { method: "POST", body })
    : api(`/api/courses/${enc(course.id)}`, { method: "PUT", body });
}

export async function deleteCourse(id) {
  await api(`/api/courses/${enc(id)}`, { method: "DELETE" });
}

// Lessons and quizzes in learning order. A quiz sits after the lesson it is linked to.
export function items(course) {
  const out = [];
  const used = new Set();
  for (const l of course.lessons || []) {
    out.push({ kind: "lesson", id: l.id, ref: l });
    for (const q of (course.quizzes || []).filter((q) => q.lessonId === l.id)) {
      out.push({ kind: "quiz", id: q.id, ref: q });
      used.add(q.id);
    }
  }
  for (const q of course.quizzes || []) if (!used.has(q.id)) out.push({ kind: "quiz", id: q.id, ref: q });
  return out.map((it, i) => ({ ...it, n: i + 1 }));
}

export const quizMarks = (q) => (q.questions || []).reduce((s, x) => s + (Number(x.marks) || 0), 0);

// ---------- enrollments ----------
export async function getEnrollment(userId, courseId) {
  return orNull(api(`/api/enrollments/${enc(userId)}/${enc(courseId)}`));
}

export async function listEnrollments({ userId, courseIds, includePreview = false } = {}) {
  return api(`/api/enrollments${query({ userId, courseIds: courseIds?.length ? courseIds.join(",") : undefined, includePreview: includePreview ? "true" : undefined })}`);
}

export async function enroll(user, course, paid = 0, preview = false) {
  return api("/api/enrollments", { method: "POST", body: { courseId: course.id, paid, preview } });
}

export async function setLessonDone(userId, courseId, lessonId, done) {
  return api(`/api/enrollments/${enc(userId)}/${enc(courseId)}`, { method: "PATCH", body: { lessonId, done } });
}

export async function setLastItem(userId, courseId, itemId) {
  return api(`/api/enrollments/${enc(userId)}/${enc(courseId)}`, { method: "PATCH", body: { lastItem: itemId } });
}

export async function markCertificate(userId, courseId) {
  const data = await api(`/api/enrollments/${enc(userId)}/${enc(courseId)}`, { method: "PATCH", body: { certAt: true } });
  return data?.certAt ?? Date.now();
}

// ---------- attempts ----------
export async function listAttempts({ userId, courseId, quizId } = {}) {
  return api(`/api/attempts${query({ userId, courseId, quizId })}`);
}

export async function saveAttempt(a) {
  return api("/api/attempts", { method: "POST", body: a });
}

export async function getAttempt(id) {
  return orNull(api(`/api/attempts/${enc(id)}`));
}

// ---------- progress ----------
export function progress(course, enr, attempts = []) {
  const all = items(course);
  const passed = new Set(attempts.filter((a) => a.passed).map((a) => a.quizId));
  const doneIds = new Set([...(enr?.doneLessons || []), ...[...passed]]);
  const done = all.filter((it) => doneIds.has(it.id));
  const next = all.find((it) => !doneIds.has(it.id)) || null;
  const quizzes = all.filter((i) => i.kind === "quiz");
  return {
    total: all.length,
    done: done.length,
    pct: all.length ? Math.round((done.length / all.length) * 100) : 0,
    isDone: (id) => doneIds.has(id),
    next,
    quizzesTotal: quizzes.length,
    quizzesPassed: quizzes.filter((q) => passed.has(q.id)).length,
    complete: all.length > 0 && done.length === all.length,
    minutes: all.filter((i) => i.kind === "lesson" && doneIds.has(i.id)).reduce((s, i) => s + (Number(i.ref.minutes) || 0), 0),
  };
}

export function certId(userId, courseId) {
  let h = 0;
  for (const ch of userId + courseId) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return `CERT-${new Date().getFullYear()}-${String(h % 10000).padStart(4, "0")}`;
}

// ---------- saved for later, notes, payouts ----------
export async function listSaved(userId) {
  return api(`/api/saved/${enc(userId)}`);
}

export async function toggleSaved(userId, courseId) {
  const list = await listSaved(userId);
  const on = !list.includes(courseId);
  if (on) await api(`/api/saved/${enc(userId)}/${enc(courseId)}`, { method: "PUT" });
  else await api(`/api/saved/${enc(userId)}/${enc(courseId)}`, { method: "DELETE" });
  return on;
}

export async function removeSaved(userId, courseId) {
  await api(`/api/saved/${enc(userId)}/${enc(courseId)}`, { method: "DELETE" });
}

export async function getNote(userId, lessonId) {
  const data = await api(`/api/notes/${enc(userId)}/${enc(lessonId)}`);
  return data?.text ?? "";
}

export async function setNote(userId, lessonId, text) {
  await api(`/api/notes/${enc(userId)}/${enc(lessonId)}`, { method: "PUT", body: { text } });
}

export async function getPayout(userId) {
  return api(`/api/payouts/${enc(userId)}`);
}

export async function setPayout(userId, payout) {
  await api(`/api/payouts/${enc(userId)}`, { method: "PUT", body: payout });
}

// ---------- platform numbers for the home page ----------
export async function platformStats() {
  return api("/api/stats");
}

export const currentUser = () => getUser();

export const itemUrl = (courseId, it) =>
  it.kind === "lesson" ? `/lesson.html?course=${courseId}&item=${it.id}` : `/quiz.html?course=${courseId}&quiz=${it.id}`;
