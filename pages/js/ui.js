// Small UI helpers shared by every page: escaping, toast, dialogs, formatting.
export const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

// User-written text (course titles, names, answers). translate="no" keeps it out of the AR/EN switch.
export const u = (s) => `<span translate="no">${esc(s)}</span>`;

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const param = (name) => new URLSearchParams(location.search).get(name);
export const money = (n) => `EGP ${Number(n || 0).toLocaleString("en-US")}`;
export const initials = (name = "") =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0].toUpperCase()).join("") || "?";
export const avClass = (s = "") => ["", "av-b", "av-c", "av-d", "av-e", "av-f"][[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % 6];
export const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
export const mins = (m) => (m >= 60 ? `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m` : `${m} min`);
export const dateShort = (ts) => new Date(ts).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export const cover = (c, extra = "") =>
  `<div class="cover cv${c.cover || 1}" ${extra}><span class="code">${esc(c.code)}</span><span class="glyph">${esc((c.title || "?").trim()[0] || "?")}</span></div>`;

// ----- toast -----
let toastTimer;
export function toast(msg, kind = "") {
  let box = document.getElementById("toast");
  if (!box) {
    box = document.createElement("div");
    box.id = "toast";
    box.setAttribute("role", "status");
    document.body.append(box);
  }
  box.className = `toast ${kind}`;
  box.textContent = msg;
  box.hidden = false;
  requestAnimationFrame(() => box.classList.add("show"));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    box.classList.remove("show");
    setTimeout(() => (box.hidden = true), 250);
  }, 3200);
}

// Message to show on this page. In memory only, so it does not survive a redirect;
// pass it in the URL or read it from the API if you need it across pages.
let pending = null;
export const flash = (msg) => {
  pending = msg;
};
export function showFlash() {
  const m = pending;
  if (m) {
    pending = null;
    setTimeout(() => toast(m), 150);
  }
}

// ----- modal -----
export function modal({ title, body, actions = [], wide = false }) {
  const back = document.createElement("div");
  back.className = "modal-back";
  back.innerHTML = `<div class="modal ${wide ? "wide" : ""}" role="dialog" aria-modal="true"><div class="modal-head"><div class="h3">${title}</div><button class="modal-x" aria-label="Close">×</button></div><div class="modal-body"></div><div class="modal-foot"></div></div>`;
  const box = back.querySelector(".modal");
  const bodyEl = back.querySelector(".modal-body");
  if (typeof body === "string") bodyEl.innerHTML = body;
  else if (body) bodyEl.append(body);
  const close = () => {
    back.remove();
    document.removeEventListener("keydown", onKey);
  };
  const onKey = (e) => e.key === "Escape" && close();
  document.addEventListener("keydown", onKey);
  back.addEventListener("mousedown", (e) => e.target === back && close());
  back.querySelector(".modal-x").addEventListener("click", close);
  const foot = back.querySelector(".modal-foot");
  if (!actions.length) foot.remove();
  for (const a of actions) {
    const b = document.createElement("button");
    b.className = `btn btn-sm ${a.ghost ? "btn-ghost" : ""} ${a.danger ? "btn-danger" : ""}`;
    b.textContent = a.label;
    b.addEventListener("click", async () => {
      const keep = a.onClick ? await a.onClick(box) : undefined;
      if (keep !== false) close();
    });
    foot.append(b);
  }
  document.body.append(back);
  (back.querySelector("input,textarea,select,.modal-foot .btn:last-child") || box).focus?.();
  return { close, el: box };
}

export const confirmBox = (title, text, okLabel = "Confirm", danger = false) =>
  new Promise((resolve) => {
    let settled = false;
    const done = (v) => {
      if (!settled) {
        settled = true;
        resolve(v);
      }
    };
    const m = modal({
      title,
      body: `<p style="font-size:14px;color:var(--ink2)">${text}</p>`,
      actions: [
        { label: "Cancel", ghost: true, onClick: () => done(false) },
        { label: okLabel, danger, onClick: () => done(true) },
      ],
    });
    m.el.closest(".modal-back").addEventListener("remove", () => done(false));
    new MutationObserver((_, o) => {
      if (!document.body.contains(m.el)) {
        done(false);
        o.disconnect();
      }
    }).observe(document.body, { childList: true });
  });

export function emptyState({ title, text = "", action = "" }) {
  return `<div class="empty"><div class="empty-ic">✦</div><div class="h3">${title}</div>${text ? `<p class="small muted" style="max-width:46ch;margin:6px auto 0">${text}</p>` : ""}${action ? `<div style="margin-top:16px">${action}</div>` : ""}</div>`;
}

export const debounce = (fn, ms = 250) => {
  let t;
  return (...a) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...a), ms);
  };
};
