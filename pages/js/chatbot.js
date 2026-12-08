// Floating assistant. Front end only: it answers from a fixed set of help topics
// (English and Arabic) and looks up courses in the local store. No network calls.
import { isAr } from "./i18n.js";
import { esc } from "./ui.js";
import { listCourses } from "./store.js";

const L = (en, ar) => (isAr ? ar : en);

const T = {
  title: L("Manara assistant", "مساعد منارة"),
  sub: L("Ask about courses, quizzes, payment and certificates", "اسأل عن الكورسات والاختبارات والدفع والشهادات"),
  ph: L("Type your question", "اكتب سؤالك"),
  send: L("Send", "إرسال"),
  open: L("Open assistant", "افتح المساعد"),
  close: L("Close", "إغلاق"),
  clear: L("Clear chat", "مسح المحادثة"),
};

const hello = () =>
  L(
    "Hi, I am the Manara assistant. I can help you find a course, enroll, pay, take quizzes and get your certificate. What do you need?",
    "أهلاً، أنا مساعد منارة. أقدر أساعدك تلاقي كورس، تشترك، تدفع، تحل الاختبارات وتاخد شهادتك. محتاج إيه؟",
  );

const chips = () => [
  L("How do I enroll?", "إزاي أشترك في كورس؟"),
  L("Payment methods", "طرق الدفع"),
  L("How do quizzes work?", "الاختبارات بتشتغل إزاي؟"),
  L("Certificates", "الشهادات"),
  L("Find a course", "ابحث عن كورس"),
  L("I want to teach", "عايز أدرّس"),
];

const link = (href, en, ar) => `<a href="${href}">${L(en, ar)}</a>`;

async function courseReply(text) {
  const all = await listCourses({ status: "published" });
  const words = text.toLowerCase().split(/[^\p{L}\p{N}+#.]+/u).filter((w) => w.length > 2);
  const stop = new Set(["course", "courses", "find", "search", "want", "learn", "show", "recommend", "the", "for", "any", "كورس", "كورسات", "دورة", "دورات", "عايز", "ابحث", "اتعلم", "تعلم"]);
  const keys = words.filter((w) => !stop.has(w));
  let hits = keys.length
    ? all.filter((c) => keys.some((k) => [c.title, c.category, c.instructorName, ...(c.tags || []), ...(c.skills || [])].join(" ").toLowerCase().includes(k)))
    : all;
  if (!all.length)
    return L(
      "There are no published courses yet. Courses show up here as soon as an instructor publishes one.",
      "لسه مفيش كورسات منشورة. الكورسات هتظهر هنا أول ما مدرّس ينشر كورس.",
    );
  if (!hits.length)
    return L(
      `I could not find a course for that. Try another word, or ${link("/home.html#courses", "browse all courses", "شوف كل الكورسات")}.`,
      `ملقتش كورس بالاسم ده. جرّب كلمة تانية أو ${link("/home.html#courses", "شوف كل الكورسات", "شوف كل الكورسات")}.`,
    );
  const list = hits.slice(0, 5).map((c) => `<li><a href="/course.html?id=${esc(c.id)}" translate="no">${esc(c.title)}</a> · EGP ${Number(c.price).toLocaleString("en-US")}</li>`).join("");
  return `${L("Here is what I found:", "ده اللي لقيته:")}<ul>${list}</ul>`;
}

const topics = [
  { re: /^(hi|hello|hey|good (morning|evening)|salam)\b|السلام|مرحبا|اهلا|أهلا|هاي|صباح|مساء/i,
    r: () => L("Hello! How can I help you today?", "أهلاً بيك! أقدر أساعدك إزاي النهاردة؟") },
  { re: /thank|thx|شكرا|شكراً|متشكر|تسلم/i,
    r: () => L("You are welcome. Anything else?", "العفو. في حاجة تانية؟") },
  { re: /refund|money back|استرداد|استرجاع|فلوسي/i,
    r: () => L("You can ask for a refund within 14 days of paying, as long as you watched less than 20% of the course. Contact support@manara.app with your order details.",
      "تقدر تطلب استرداد خلال 14 يوم من الدفع بشرط إنك شفت أقل من 20% من الكورس. كلّم support@manara.app ومعاك بيانات الطلب.") },
  { re: /pay|price|cost|fee|vodafone|instapay|card|visa|promo|coupon|discount|سعر|كام|دفع|فودافون|انستا|بطاقة|فيزا|كوبون|خصم|تكلف/i,
    r: () => L("Each course has a one-time price with lifetime access. At checkout you can pay by card, Vodafone Cash or InstaPay, and add a promo code if the instructor gave you one.",
      "كل كورس له سعر واحد وبتفضل واصل له مدى الحياة. في صفحة الدفع تقدر تدفع بالكارت أو فودافون كاش أو إنستا باي، وتضيف كود خصم لو المدرّس إدّاك واحد.") },
  { re: /enrol|enroll|join|buy|sign up for|start a course|اشترك|اشتراك|سجل في|التحاق|ازاي ادخل|إزاي أشترك|أشترك/i,
    r: () => L(`Open a course from ${link("/home.html#courses", "the course list", "قائمة الكورسات")}, press Enroll now, check your details and pay. Access starts right after payment. You need to be signed in.`,
      `افتح الكورس من ${link("/home.html#courses", "قائمة الكورسات", "قائمة الكورسات")} واضغط "سجّل الآن" وراجع بياناتك وادفع. الوصول بيبدأ فور الدفع. لازم تكون مسجّل دخول.`) },
  { re: /quiz|exam|test|pass mark|attempt|marks|score|اختبار|امتحان|كويز|نجاح|محاولة|درجة|درجات/i,
    r: () => L("Each quiz has a pass mark and may have a time limit and a limit on attempts, all set by the instructor. You can change answers and flag questions until you submit. Passing every quiz and finishing every lesson earns the certificate.",
      "كل اختبار له درجة نجاح، وممكن يكون له وقت محدد وعدد محاولات يحدده المدرّس. تقدر تغيّر إجاباتك وتعلّم على الأسئلة لحد ما تسلّم. إنهاء كل الدروس والنجاح في كل الاختبارات بيجيب لك الشهادة.") },
  { re: /certif|شهاد/i,
    r: () => L(`A certificate is issued when you finish every lesson and pass every quiz in a course. Find it under ${link("/my-learning.html#certificates", "My learning", "كورساتي")}, where you can share it, copy its link or save it as PDF.`,
      `الشهادة بتتصدر لما تخلّص كل الدروس وتنجح في كل الاختبارات. هتلاقيها في ${link("/my-learning.html#certificates", "كورساتي", "كورساتي")} وتقدر تشاركها أو تنسخ رابطها أو تحفظها PDF.`) },
  { re: /progress|continue|resume|my courses|my learning|تقدم|تقدّم|اكمل|أكمل|كورساتي|دوراتي|كملت/i,
    r: () => L(`Your enrolled courses, progress and certificates are on ${link("/my-learning.html", "My learning", "كورساتي")}. Press Resume on a course to continue where you stopped.`,
      `كورساتك المشترك فيها وتقدمك وشهاداتك في ${link("/my-learning.html", "كورساتي", "كورساتي")}. اضغط "كمّل" على أي كورس عشان تكمل من حيث وقفت.`) },
  { re: /save|bookmark|later|wishlist|احفظ|حفظ|بعدين|المفضلة/i,
    r: () => L("Press Save for later on a course page to keep it. Saved courses are listed on My learning.", "اضغط \"احفظ لوقت لاحق\" في صفحة الكورس. الكورسات المحفوظة بتظهر في كورساتي.") },
  { re: /teach|instructor|create a course|publish|payout|earn|مدرس|مدرّس|معلم|ادرس|أدرّس|ادرّس|انشر|أرباح|ارباح|انشاء كورس|إنشاء كورس/i,
    r: () => L(`To teach, ${link("/register.html?role=instructor", "create an instructor account", "اعمل حساب مدرّس")}. Then use ${link("/course-builder.html", "Create a course", "إنشاء كورس")} to add details, lessons and quizzes, and publish when the checklist is complete. Instructors keep 85% of each sale.`,
      `عشان تدرّس، ${link("/register.html?role=instructor", "اعمل حساب مدرّس", "اعمل حساب مدرّس")}. بعدها من ${link("/course-builder.html", "إنشاء كورس", "إنشاء كورس")} ضيف التفاصيل والدروس والاختبارات وانشر لما القائمة تكتمل. المدرّس بياخد 85% من كل عملية بيع.`) },
  { re: /password|log ?in|sign ?in|forgot|account|sign ?up|register|باسورد|كلمة السر|كلمة المرور|تسجيل الدخول|حساب|نسيت|دخول/i,
    r: () => L(`You can ${link("/login.html", "sign in", "سجّل الدخول")}, ${link("/register.html", "create an account", "اعمل حساب")} or ${link("/forgot-password.html", "reset your password", "استرجع كلمة المرور")}.`,
      `تقدر ${link("/login.html", "تسجّل الدخول", "تسجّل الدخول")} أو ${link("/register.html", "تعمل حساب", "تعمل حساب")} أو ${link("/forgot-password.html", "تسترجع كلمة المرور", "تسترجع كلمة المرور")}.`) },
  { re: /language|arabic|english|لغة|عربي|انجليزي|إنجليزي|اللغة/i,
    r: () => L("Use the language button in the top bar to switch between English and Arabic. The page turns right to left in Arabic and your choice is remembered.",
      "استخدم زرار اللغة في الشريط العلوي للتبديل بين العربية والإنجليزية. الصفحة بتتحول من اليمين لليسار بالعربي واختيارك بيتحفظ.") },
  { re: /human|support|contact|agent|help me|موظف|دعم|تواصل|مساعدة بشرية|اكلم/i,
    r: () => L("I am an automatic assistant. For a person, write to support@manara.app.", "أنا مساعد آلي. لو عايز تكلم حد، ابعت على support@manara.app.") },
  { re: /course|learn|recommend|find|search|show|looking|كورس|دورة|دورات|تعلم|اتعلم|ابحث|ترشيح|رشح|عايز/i, r: null },
];

export function initChatbot(user) {
  const root = document.createElement("div");
  root.id = "chat";
  root.innerHTML = `<button class="chat-fab" id="chat-fab" aria-label="${T.open}" translate="no"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.4A8 8 0 1 1 21 12z"/><circle cx="9" cy="12" r=".6" fill="currentColor"/><circle cx="12.5" cy="12" r=".6" fill="currentColor"/><circle cx="16" cy="12" r=".6" fill="currentColor"/></svg></button>
<section class="chat-panel" id="chat-panel" hidden aria-label="${T.title}"><header><span class="mark">م</span><div class="grow"><b>${T.title}</b><small>${T.sub}</small></div><button class="chat-ic" id="chat-clear" title="${T.clear}" aria-label="${T.clear}">↺</button><button class="chat-ic" id="chat-close" aria-label="${T.close}">×</button></header>
<div class="chat-log" id="chat-log" aria-live="polite"></div><div class="chat-chips" id="chat-chips"></div>
<form class="chat-form" id="chat-form"><input id="chat-input" autocomplete="off" placeholder="${T.ph}" /><button class="btn btn-sm" type="submit">${T.send}</button></form></section>`;
  document.body.append(root);

  const fab = root.querySelector("#chat-fab");
  const panel = root.querySelector("#chat-panel");
  const log = root.querySelector("#chat-log");
  const input = root.querySelector("#chat-input");
  const chipBox = root.querySelector("#chat-chips");
  // The conversation lives in memory for this page load only.
  let history = [];
  const save = () => {};
  const add = (who, html, persist = true) => {
    const m = document.createElement("div");
    m.className = `chat-msg ${who}`;
    m.innerHTML = html;
    log.append(m);
    log.scrollTop = log.scrollHeight;
    if (persist) {
      history.push({ who, html });
      save();
    }
    return m;
  };
  const renderChips = () => {
    chipBox.innerHTML = chips().map((c) => `<button type="button" class="chip">${esc(c)}</button>`).join("");
  };
  const reset = () => {
    log.innerHTML = "";
    history = [];
    add("bot", esc(hello()));
    renderChips();
  };

  if (history.length) history.forEach((h) => add(h.who, h.html, false));
  else add("bot", esc(hello()));
  renderChips();

  const open = (v) => {
    panel.hidden = !v;
    fab.classList.toggle("open", v);
    if (v) {
      log.scrollTop = log.scrollHeight;
      input.focus();
    }
  };
  fab.addEventListener("click", () => open(panel.hidden));
  root.querySelector("#chat-close").addEventListener("click", () => open(false));
  root.querySelector("#chat-clear").addEventListener("click", reset);

  async function answer(text) {
    for (const tp of topics) {
      if (tp.re.test(text)) return tp.r ? tp.r() : courseReply(text);
    }
    const guess = await courseReply(text);
    if (guess && /<ul>/.test(guess)) return guess;
    return L("I am not sure about that. I can help with finding a course, enrolling, payment, quizzes, certificates and teaching. Try one of the buttons below.",
      "مش متأكد من ده. أقدر أساعدك في البحث عن كورس والاشتراك والدفع والاختبارات والشهادات والتدريس. جرّب واحد من الأزرار تحت.");
  }

  async function ask(text) {
    text = text.trim();
    if (!text) return;
    add("user", esc(text));
    const typing = add("bot typing", "<i></i><i></i><i></i>", false);
    const reply = await answer(text);
    await new Promise((r) => setTimeout(r, 450));
    typing.remove();
    add("bot", reply);
  }

  root.querySelector("#chat-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const v = input.value;
    input.value = "";
    ask(v);
  });
  chipBox.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (b) ask(b.textContent);
  });
}
