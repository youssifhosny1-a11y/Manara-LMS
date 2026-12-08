import { requireUser } from "./auth.js";
import { getCourse, getEnrollment, listAttempts, progress, items, certId, markCertificate } from "./store.js";
import { esc, u, $, param, emptyState, toast, modal, dateShort } from "./ui.js";

const user = await requireUser();
const view = $("#view");
const c = await getCourse(param("course"));
const enr = c ? await getEnrollment(user.id, c.id) : null;

if (!c || !enr) {
  view.innerHTML = emptyState({ title: "Certificate not found", text: "You are not enrolled in this course.", action: '<a class="btn btn-sm" href="/my-learning.html">My learning</a>' });
} else {
  const p = progress(c, enr, await listAttempts({ userId: user.id, courseId: c.id }));
  if (!p.complete) {
    view.innerHTML = `<div class="small muted" style="margin-bottom:20px"><a href="/my-learning.html">My learning</a> <span style="opacity:.5">/</span> <span style="color:var(--ink2)">Certificate</span></div>${emptyState({
      title: "Certificate not earned yet",
      text: `A certificate is issued when every lesson is completed and every quiz is passed. You are at ${p.pct}% (${p.done} of ${p.total} done).`,
      action: p.next ? `<a class="btn btn-sm" href="/my-learning.html">Continue learning</a>` : `<a class="btn btn-sm" href="/course.html?id=${esc(c.id)}">Back to course</a>`,
    })}`;
  } else {
    const when = await markCertificate(user.id, c.id);
    const id = certId(user.id, c.id);
    const all = items(c);
    const lessons = all.filter((i) => i.kind === "lesson").length;
    const quizzes = all.length - lessons;
    const hours = Math.round((p.minutes / 60) * 10) / 10;
    view.innerHTML = `<div class="no-print" style="display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:20px;flex-wrap:wrap"><div class="small muted"><a href="/my-learning.html">My learning</a> <span style="opacity:.5">/</span> <span style="color:var(--ink2)">Certificate</span></div><div style="display:flex;gap:10px"><button class="btn btn-ghost btn-sm" id="share">Share</button><button class="btn btn-ghost btn-sm" id="copy">Copy link</button><button class="btn btn-sm" id="pdf">Download PDF</button></div></div>
<div style="background:#FBF7EA;border:1px solid #E6DFC8;border-radius:6px;padding:10px"><div style="border:1px solid #D9CFAF;padding:46px 54px;position:relative"><div style="position:absolute;inset:10px;border:1px solid rgba(185,170,131,.45);pointer-events:none"></div>
<div style="display:flex;align-items:center;justify-content:space-between;position:relative"><div class="brand" style="color:#0E4B39;font-size:22px"><span class="mark" style="width:26px;height:26px;border-radius:8px;font-size:12px">م</span>manara</div><div class="mono" style="color:#8A7B52">${id}</div></div>
<div style="text-align:center;margin:44px 0 0"><div class="mono" style="letter-spacing:.28em;color:#8A7B52">CERTIFICATE OF COMPLETION</div><div style="font-family:var(--serif);font-size:15px;color:#5E5A48;margin-top:26px;font-style:italic">This is to certify that</div><div style="font-family:var(--serif);font-size:56px;line-height:1.15;color:#14211B;margin:8px 0 4px">${u(enr.name || user.name)}</div><div style="width:120px;height:1px;background:#C9BC94;margin:14px auto 18px"></div><div style="font-family:var(--serif);font-size:15px;color:#5E5A48;font-style:italic">has successfully completed the course</div><div style="font-family:var(--serif);font-size:30px;color:#0E4B39;margin-top:8px;line-height:1.3">${u(c.title)}</div><div class="small" style="color:#6E6552;margin-top:12px">${lessons === 1 ? "1 lesson" : `${lessons} lessons`} · ${quizzes === 1 ? "1 quiz passed" : `${quizzes} quizzes passed`}${hours ? ` · ${hours} ${hours === 1 ? "hour" : "hours"} of study` : ""}</div></div>
<div style="display:flex;align-items:flex-end;justify-content:space-between;margin-top:58px"><div style="text-align:start"><div style="font-family:var(--serif);font-size:22px;color:#14211B">${u(c.instructorName)}</div><div style="width:170px;height:1px;background:#C9BC94;margin:6px 0 6px"></div><div class="mono" style="color:#8A7B52">Instructor</div></div><div style="width:64px;height:64px;border-radius:50%;border:1px solid #C9BC94;display:grid;place-items:center;color:#8A7B52;font-family:var(--serif);font-size:20px">✦</div><div style="text-align:end"><div style="font-family:var(--serif);font-size:22px;color:#14211B">${dateShort(when)}</div><div style="width:170px;height:1px;background:#C9BC94;margin:6px 0 6px;margin-inline-start:auto"></div><div class="mono" style="color:#8A7B52">Issue date</div></div></div>
<div style="text-align:center;margin-top:34px" class="mono">Certificate ID ${id}</div></div></div>
<div class="grid-3 no-print" style="margin-top:22px"><div class="card" style="padding:18px"><div class="eyebrow">Certificate ID</div><p class="small muted" style="margin-top:8px">Use ${id} when someone asks you to prove this certificate.</p></div><div class="card" style="padding:18px"><div class="eyebrow">Add to your profile</div><p class="small muted" style="margin-top:8px">Add it to LinkedIn as a credential with the course and certificate ID.</p><a class="btn btn-sm btn-ghost" style="margin-top:12px" id="linkedin" target="_blank" rel="noopener" href="#">Add to LinkedIn</a></div><div class="card" style="padding:18px"><div class="eyebrow">Issued after completion</div><p class="small muted" style="margin-top:8px">A certificate is issued only when every lesson is completed and every quiz is passed.</p></div></div>`;

    const d = new Date(when);
    $("#linkedin").href = `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&name=${encodeURIComponent(c.title)}&organizationName=Manara&issueYear=${d.getFullYear()}&issueMonth=${d.getMonth() + 1}&certId=${encodeURIComponent(id)}`;
    const url = location.href;
    const copy = async () => {
      try {
        await navigator.clipboard.writeText(url);
      } catch {
        const t = document.createElement("textarea");
        t.value = url;
        document.body.append(t);
        t.select();
        document.execCommand("copy");
        t.remove();
      }
      toast("Link copied.", "ok");
    };
    $("#copy").addEventListener("click", copy);
    $("#share").addEventListener("click", async () => {
      if (navigator.share) {
        try {
          await navigator.share({ title: `${c.title} · Manara`, text: `I completed ${c.title} on Manara.`, url });
          return;
        } catch (e) {
          if (e.name === "AbortError") return;
        }
      }
      const text = encodeURIComponent(`I completed ${c.title} on Manara.`);
      modal({
        title: "Share your certificate",
        body: `<div style="display:flex;flex-direction:column;gap:10px"><a class="btn btn-ghost" target="_blank" rel="noopener" href="https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}">Share on LinkedIn</a><a class="btn btn-ghost" target="_blank" rel="noopener" href="https://wa.me/?text=${text}%20${encodeURIComponent(url)}">Share on WhatsApp</a><a class="btn btn-ghost" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?text=${text}&url=${encodeURIComponent(url)}">Share on X</a></div>`,
        actions: [{ label: "Copy link", onClick: async () => (await copy(), false) }, { label: "Close", ghost: true }],
      });
    });
    $("#pdf").addEventListener("click", () => {
      const old = document.title;
      document.title = `Certificate ${id}`;
      document.body.classList.add("print-cert");
      window.print();
      document.body.classList.remove("print-cert");
      document.title = old;
    });
  }
}
