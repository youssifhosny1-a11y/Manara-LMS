// Arabic / English switch. English is the source text in the HTML and JS.
// The language lives in memory for the open page: nothing is stored, every page starts
// in English, and the switch redraws the page in place (no reload) so the page keeps
// whatever it was doing.
import { AR } from "./i18n-ar.js";

export let lang = "en";
export let isAr = false;
export const missing = new Set();

const NUM = /\d[\d,]*(?:\.\d+)?/g;
const SKIP = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "NOSCRIPT"]);
const ATTRS = ["placeholder", "title", "aria-label", "alt"];

// The English text of everything we translated, so switching back restores it exactly.
const textOrig = new WeakMap();
const attrOrig = new WeakMap();
let titleOrig = null;
let observer = null;

export function t(s) {
  if (!isAr || !s) return s;
  const key = s.replace(/\s+/g, " ").trim();
  if (!key) return s;
  if (AR[key] !== undefined) return AR[key];
  const nums = key.match(NUM);
  if (nums) {
    const v = AR[key.replace(NUM, "{n}")];
    if (v !== undefined) {
      let i = 0;
      return v.replace(/\{n\}/g, () => nums[i++] ?? "").replace(/\{(\d)\}/g, (_, d) => nums[d - 1] ?? "");
    }
  }
  if (/[A-Za-z]{2,}/.test(key)) missing.add(key);
  return s;
}

export function setLang(next) {
  const want = next === "ar" ? "ar" : "en";
  if (want === lang) return;
  lang = want;
  isAr = want === "ar";
  const d = document.documentElement;
  d.lang = lang;
  d.dir = isAr ? "rtl" : "ltr";
  if (isAr) {
    if (titleOrig === null) titleOrig = document.title;
    document.title = t(titleOrig);
    translateTree(document.body);
    observer = new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === "childList") m.addedNodes.forEach((n) => translateTree(n));
        else if (m.type === "characterData") translateText(m.target);
        else if (m.type === "attributes") translateEl(m.target);
      }
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  } else {
    observer?.disconnect();
    observer = null;
    restoreTree(document.body);
    if (titleOrig !== null) document.title = titleOrig;
  }
}

export const toggleLang = () => setLang(isAr ? "en" : "ar");

function translateText(n) {
  const p = n.parentElement;
  if (!p || SKIP.has(p.tagName) || p.closest('[translate="no"]')) return;
  const v = n.nodeValue;
  if (!v.trim()) return;
  const out = t(v);
  if (out === v) return;
  if (!textOrig.has(n)) textOrig.set(n, v);
  const lead = v.match(/^\s*/)[0];
  const trail = v.match(/\s*$/)[0];
  n.nodeValue = lead + out + trail;
}

function translateEl(e) {
  if (e.closest?.('[translate="no"]')) return;
  for (const a of ATTRS) {
    if (!e.hasAttribute?.(a)) continue;
    const v = e.getAttribute(a);
    const out = t(v);
    if (out === v) continue;
    let rec = attrOrig.get(e);
    if (!rec) attrOrig.set(e, (rec = {}));
    if (!(a in rec)) rec[a] = v;
    e.setAttribute(a, out);
  }
}

export function translateTree(root) {
  if (!isAr || !root) return;
  if (root.nodeType === 3) return translateText(root);
  if (root.nodeType !== 1) return;
  translateEl(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) n.nodeType === 3 ? translateText(n) : translateEl(n);
}

export function restoreTree(root) {
  if (!root) return;
  if (root.nodeType === 3) {
    if (textOrig.has(root)) root.nodeValue = textOrig.get(root);
    return;
  }
  if (root.nodeType !== 1) return;
  if (attrOrig.has(root)) for (const [a, v] of Object.entries(attrOrig.get(root))) root.setAttribute(a, v);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
  let n;
  while ((n = w.nextNode())) {
    if (n.nodeType === 3) {
      if (textOrig.has(n)) n.nodeValue = textOrig.get(n);
    } else if (attrOrig.has(n)) for (const [a, v] of Object.entries(attrOrig.get(n))) n.setAttribute(a, v);
  }
}

// Called on every page: the page starts in English, left to right.
export function startI18n() {
  const d = document.documentElement;
  d.lang = lang;
  d.dir = isAr ? "rtl" : "ltr";
  window.__missing = missing;
}
