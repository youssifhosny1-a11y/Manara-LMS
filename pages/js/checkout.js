import { requireUser } from "./auth.js";
import { getCourse, getEnrollment, enroll, items, itemUrl } from "./store.js";
import { esc, u, $, $$, param, money, cover, emptyState, toast, flash } from "./ui.js";

const user = await requireUser();
const view = $("#view");
const c = await getCourse(param("course"));

if (!c || c.status !== "published") {
  view.innerHTML = emptyState({ title: "Course not found", text: "This course is not available for enrollment.", action: '<a class="btn btn-sm" href="/home.html">Back to courses</a>' });
} else if (c.instructorId === user.id) {
  flash("This is your own course. You can preview it as a student.");
  location.replace(`/course.html?id=${c.id}`);
} else if (await getEnrollment(user.id, c.id)) {
  flash("You are already enrolled in this course.");
  location.replace(`/course.html?id=${c.id}`);
} else {
  draw();
}

function draw() {
  const free = !(c.price > 0);
  let discount = 0;
  let method = "card";
  let applied = "";
  const total = () => Math.max(0, Math.round(c.price - discount));
  const lessons = items(c).filter((i) => i.kind === "lesson").length;
  const quizzes = items(c).length - lessons;

  view.innerHTML = `<div class="small muted" style="margin-bottom:20px"><a href="/course.html?id=${esc(c.id)}">${u(c.title)}</a> <span style="opacity:.5">/</span> <span style="color:var(--ink2)">Enroll</span></div>
<h1 class="h2" style="margin-bottom:6px">Complete your enrollment</h1><p class="small muted" style="margin-bottom:26px">${free ? "Free course · no payment needed" : "Step 2 of 3 · payment"}</p>
<form id="pay-form" novalidate><div class="two" style="grid-template-columns:1fr 340px;gap:32px"><div>
<div class="card" style="padding:24px;margin-bottom:18px"><div class="h3" style="margin-bottom:16px">Your details</div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px"><div class="field"><label for="f-name">Full name</label><input class="input" id="f-name" value="${esc(user.name)}" autocomplete="name"/><div class="field-err" data-e="name" hidden></div></div><div class="field"><label for="f-phone">Phone</label><input class="input" id="f-phone" type="tel" value="${esc(user.phone || "")}" placeholder="+20 100 000 0000" autocomplete="tel"/><div class="field-err" data-e="phone" hidden></div></div></div>
<div class="field" style="margin-bottom:0"><label for="f-email">Email (certificate goes here)</label><input class="input" id="f-email" type="email" value="${esc(user.email)}" autocomplete="email"/><div class="field-err" data-e="email" hidden></div></div></div>
${free ? "" : `<div class="card" style="padding:24px"><div class="h3" style="margin-bottom:16px">Payment method</div>
<div id="methods"><div class="opt sel" data-m="card" tabindex="0" role="radio" aria-checked="true" style="justify-content:space-between"><span style="display:flex;align-items:center;gap:12px"><span class="k">1</span>Card (Visa, Mastercard, Meeza)</span></div>
<div class="opt" data-m="vodafone" tabindex="0" role="radio" aria-checked="false" style="justify-content:space-between"><span style="display:flex;align-items:center;gap:12px"><span class="k">2</span>Vodafone Cash</span><span class="mono">wallet</span></div>
<div class="opt" data-m="instapay" tabindex="0" role="radio" aria-checked="false" style="justify-content:space-between"><span style="display:flex;align-items:center;gap:12px"><span class="k">3</span>InstaPay</span><span class="mono">bank transfer</span></div></div>
<div id="m-card"><div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:16px"><div class="field"><label for="f-card">Card number</label><input class="input" id="f-card" inputmode="numeric" placeholder="0000 0000 0000 0000" autocomplete="cc-number" style="direction:ltr"/><div class="field-err" data-e="card" hidden></div></div><div class="field"><label for="f-cname">Name on card</label><input class="input" id="f-cname" autocomplete="cc-name"/><div class="field-err" data-e="cname" hidden></div></div></div>
<div style="display:grid;grid-template-columns:1fr 1fr;gap:14px"><div class="field" style="margin:0"><label for="f-exp">Expiry</label><input class="input" id="f-exp" placeholder="MM / YY" inputmode="numeric" autocomplete="cc-exp" style="direction:ltr"/><div class="field-err" data-e="exp" hidden></div></div><div class="field" style="margin:0"><label for="f-cvc">CVC</label><input class="input" id="f-cvc" placeholder="123" inputmode="numeric" maxlength="4" autocomplete="cc-csc" style="direction:ltr"/><div class="field-err" data-e="cvc" hidden></div></div></div></div>
<div id="m-wallet" hidden><div class="field" style="margin:16px 0 0"><label for="f-wallet" id="wallet-label">Vodafone Cash number</label><input class="input" id="f-wallet" inputmode="tel" placeholder="010 0000 0000" style="direction:ltr"/><div class="field-err" data-e="wallet" hidden></div></div><p class="small muted" id="wallet-help" style="margin-top:10px">We will send a payment request to this wallet. Approve it in the Vodafone Cash app.</p></div>
</div>`}
</div>
<aside class="sticky" style="position:sticky;top:96px"><div class="card" style="overflow:hidden"><div style="display:flex;gap:12px;padding:18px;border-bottom:1px solid var(--line2);align-items:center">${cover(c, 'style="width:64px;aspect-ratio:1;border-radius:10px;flex:none"')}<div style="min-width:0"><div style="font-weight:600;font-size:14px">${u(c.title)}</div><div class="small muted">${u(c.instructorName)} · ${lessons === 1 ? "1 lesson" : `${lessons} lessons`}</div></div></div>
<div style="padding:18px"><div class="srow"><span class="muted">Course price</span><span>${c.price > 0 ? money(c.price) : "Free"}</span></div>
<div class="srow"><span class="muted">Discount</span><span id="disc">—</span></div>
${free ? "" : `<div style="display:flex;gap:8px;margin-bottom:12px"><input class="input" id="f-promo" placeholder="Promo code" style="padding:9px 12px;font-size:13px"/><button class="btn btn-sm btn-ghost" type="button" id="apply">Apply</button></div><div class="field-err" id="promo-msg" style="margin:-6px 0 10px" hidden></div><div class="srow" style="margin-bottom:14px"><span class="muted">VAT</span><span>Included</span></div>`}
<div style="display:flex;justify-content:space-between;padding-top:14px;border-top:1px solid var(--line2)"><span style="font-weight:600">Total</span><span style="font-family:var(--serif);font-size:24px" id="total">${money(total())}</span></div>
<button class="btn btn-block btn-lg" style="margin-top:16px" id="pay" type="submit">${free ? "Enroll for free" : `Pay ${money(total())}`}</button>
<p class="small muted" style="margin-top:12px;text-align:center">Access starts immediately${free ? "" : " after payment"}.</p>
<div style="border-top:1px solid var(--line2);margin:14px 0"></div><div class="small muted" style="display:flex;flex-direction:column;gap:8px"><span>✓ Lifetime access to all ${lessons === 1 ? "1 lesson" : `${lessons} lessons`}</span><span>✓ ${quizzes === 1 ? "1 graded quiz" : `${quizzes} graded quizzes`}</span><span>✓ Certificate on completion</span><span>✓ 14-day refund if you have watched under 20%</span></div></div></div></aside></div></form>`;

  const form = $("#pay-form");
  const err = (k, msg) => {
    const b = form.querySelector(`[data-e="${k}"]`);
    if (!b) return;
    b.textContent = msg || "";
    b.hidden = !msg;
    b.previousElementSibling?.classList.toggle("err", !!msg);
  };
  const refresh = () => {
    $("#total").textContent = money(total());
    $("#pay").textContent = free ? "Enroll for free" : total() === 0 ? "Enroll for free" : `Pay ${money(total())}`;
    $("#disc").textContent = discount ? `− ${money(discount)}` : "—";
  };

  $("#methods")?.addEventListener("click", pick);
  $("#methods")?.addEventListener("keydown", (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), pick(e)));
  function pick(e) {
    const o = e.target.closest(".opt");
    if (!o) return;
    method = o.dataset.m;
    $$("#methods .opt").forEach((x) => {
      x.classList.toggle("sel", x === o);
      x.setAttribute("aria-checked", x === o);
    });
    $("#m-card").hidden = method !== "card";
    $("#m-wallet").hidden = method === "card";
    $("#wallet-label").textContent = method === "vodafone" ? "Vodafone Cash number" : "InstaPay address or phone";
    $("#wallet-help").textContent = method === "vodafone" ? "We will send a payment request to this wallet. Approve it in the Vodafone Cash app." : "Send the amount to the InstaPay address shown after you confirm, then your access opens.";
    $("#f-wallet").placeholder = method === "vodafone" ? "010 0000 0000" : "name@instapay or 010 0000 0000";
  }

  $("#f-card")?.addEventListener("input", (e) => (e.target.value = e.target.value.replace(/\D/g, "").slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 ")));
  $("#f-exp")?.addEventListener("input", (e) => {
    let v = e.target.value.replace(/\D/g, "").slice(0, 4);
    if (v.length > 2) v = `${v.slice(0, 2)} / ${v.slice(2)}`;
    e.target.value = v;
  });
  $("#f-cvc")?.addEventListener("input", (e) => (e.target.value = e.target.value.replace(/\D/g, "")));

  $("#apply")?.addEventListener("click", () => {
    const code = $("#f-promo").value.trim().toLowerCase();
    const msg = $("#promo-msg");
    msg.hidden = false;
    if (code && c.coupon?.code && code === c.coupon.code.toLowerCase() && c.coupon.percent > 0) {
      discount = Math.round((c.price * c.coupon.percent) / 100);
      applied = c.coupon.code;
      msg.style.color = "var(--brand)";
      msg.textContent = `Promo code applied: ${c.coupon.percent}% off.`;
    } else {
      discount = 0;
      applied = "";
      msg.style.color = "var(--danger)";
      msg.textContent = code ? "This promo code is not valid for this course." : "Enter a promo code first.";
    }
    refresh();
  });
  $("#f-promo")?.addEventListener("keydown", (e) => e.key === "Enter" && (e.preventDefault(), $("#apply").click()));

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    let ok = true;
    const bad = (k, m) => (err(k, m), (ok = false));
    ["name", "phone", "email", "card", "cname", "exp", "cvc", "wallet"].forEach((k) => err(k, ""));
    if ($("#f-name").value.trim().length < 2) bad("name", "Enter your full name.");
    if ($("#f-phone").value && !/^[+\d][\d\s-]{7,}$/.test($("#f-phone").value)) bad("phone", "Enter a valid phone number.");
    if (!/^\S+@\S+\.\S+$/.test($("#f-email").value)) bad("email", "Enter a valid email address.");
    if (total() > 0) {
      if (method === "card") {
        if (!/^\d{13,19}$/.test($("#f-card").value.replace(/\s/g, ""))) bad("card", "Enter a valid card number.");
        if ($("#f-cname").value.trim().length < 2) bad("cname", "Enter the name on the card.");
        const m = $("#f-exp").value.match(/^(\d{2}) \/ (\d{2})$/);
        const now = new Date();
        if (!m || +m[1] < 1 || +m[1] > 12 || 2000 + +m[2] < now.getFullYear() || (2000 + +m[2] === now.getFullYear() && +m[1] < now.getMonth() + 1)) bad("exp", "Enter a valid expiry date.");
        if (!/^\d{3,4}$/.test($("#f-cvc").value)) bad("cvc", "Enter the 3 or 4 digit code.");
      } else if (!/^[\w.@+\- ]{6,}$/.test($("#f-wallet").value.trim())) bad("wallet", method === "vodafone" ? "Enter your Vodafone Cash number." : "Enter your InstaPay address or phone.");
    }
    if (!ok) {
      toast("Check the highlighted fields.", "err");
      form.querySelector(".input.err")?.focus();
      return;
    }
    const btn = $("#pay");
    btn.disabled = true;
    btn.textContent = "Processing…";
    await new Promise((r) => setTimeout(r, 900));
    await enroll({ ...user, name: $("#f-name").value.trim(), email: $("#f-email").value.trim() }, c, total());
    flash("You are enrolled. Happy learning!");
    const first = items(c)[0];
    location.href = first ? itemUrl(c.id, first) : `/course.html?id=${c.id}`;
  });
}
