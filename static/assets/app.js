"use strict";

const TOKEN_KEY = "aiGirlToken";
const $ = (id) => document.getElementById(id);

const INTEREST_NAMES = { ai: "AI & Data", design: "UI/UX & Product", pm: "IT Project / PM" };
const LANG_NAMES = { uz: "O‘zbekcha", en: "Inglizcha", ru: "Ruscha" };
const GREETINGS = {
  career: "Hello! I’m your AI Girl English Coach. Tell me about your dream tech or creative career in English!",
  daily: "Hi there! Let’s practise everyday English. Can you introduce yourself in two or three sentences?",
  ielts: "Welcome to IELTS practice! Here is a question: Do you think technology makes people’s lives better? Why?",
};

const ROADMAPS = {
  ai: [
    { title: "AI & Machine Learning Engineer", steps: ["Python asoslari va ma’lumotlar tuzilmasi", "Pandas, NumPy va ma’lumotlarni tozalash", "1 ta kichik AI/bot loyiha qilish"] },
    { title: "Data Analyst", steps: ["SQL va jadval tahlili", "Vizualizatsiya va hisobot tayyorlash", "Real ma’lumotlar asosida xulosa chiqarish"] },
  ],
  design: [
    { title: "UI/UX Designer", steps: ["Foydalanuvchi tajribasi (UX) asoslari", "Figma’da mobil va veb ekranlar chizish", "Portfolio uchun 2 ta real keys tayyorlash"] },
    { title: "AI Product Designer", steps: ["AI interfeyslar va prompt oqimlari", "Tezkor prototiplash va foydalanuvchi testi", "Dizayn tizimi (Design System) yaratish"] },
  ],
  pm: [
    { title: "IT Project / Product Manager", steps: ["Talablarni yig‘ish va vazifalarni taqsimlash", "Agile/Scrum asoslari va muddat nazorati", "Jamoa va foydalanuvchi bilan muloqot"] },
    { title: "EdTech / Startup Coordinator", steps: ["Muammoni aniqlash va yechim g‘oyasi", "MVP rejalashtirish va natijani o‘lchash", "Taqdimot va pitch tayyorlash"] },
  ],
};

let chatHistory = [];

/* ---------- Yordamchi funksiyalar ---------- */

// localStorage ba'zi brauzer rejimlarida xato beradi — xavfsiz o'rab olamiz
const store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* e'tiborsiz */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* e'tiborsiz */ } },
};
const session = {
  get(k) { try { return sessionStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, v); } catch { /* e'tiborsiz */ } },
};

function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") node.className = v;
    else if (k === "text") node.textContent = v;
    else node.setAttribute(k, v);
  }
  for (const c of children) node.append(c);
  return node;
}

async function api(path, { method = "GET", body, headers = {} } = {}) {
  const opts = { method, headers: { ...headers } };
  const token = store.get(TOKEN_KEY);
  if (token) opts.headers["X-User-Token"] = token;
  if (body !== undefined) {
    opts.headers["Content-Type"] = "application/json";
    opts.body = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(path, opts);
  } catch {
    throw new Error("Server bilan aloqa yo‘q. Internetni tekshiring.");
  }
  let data = null;
  try { data = await res.json(); } catch { /* JSON emas */ }
  if (res.status === 401) {
    store.del(TOKEN_KEY);
    showLogin();
  }
  if (!res.ok) {
    let msg = `Xatolik (${res.status})`;
    if (data && typeof data.detail === "string") msg = data.detail;
    else if (data && Array.isArray(data.detail)) msg = "Kiritilgan ma’lumot noto‘g‘ri.";
    throw new Error(msg);
  }
  return data;
}

let toastTimer;
function toast(text) {
  const t = $("toast");
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}

function rewardToast(xp) {
  if (xp > 0) toast(`+${xp} XP`);
}

/* ---------- Kirish ---------- */

function showLogin() {
  $("app").hidden = true;
  $("loginScreen").hidden = false;
  $("loginName").focus();
}

function showApp() {
  $("loginScreen").hidden = true;
  $("app").hidden = false;
}

$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("loginError").textContent = "";
  const name = $("loginName").value.trim();
  if (name.length < 2) {
    $("loginError").textContent = "Ism kamida 2 ta harfdan iborat bo‘lsin.";
    return;
  }
  try {
    const data = await api("/api/register", { method: "POST", body: { name } });
    store.set(TOKEN_KEY, data.token);
    renderState(data.state);
    showApp();
    resetChat();
  } catch (err) {
    $("loginError").textContent = err.message;
  }
});

$("logoutBtn").addEventListener("click", () => {
  if (!window.confirm("Chiqsangiz, bu qurilmada progressingizga qayta kira olmaysiz (yangi profil ochiladi). Davom etasizmi?")) return;
  store.del(TOKEN_KEY);
  chatHistory = [];
  showLogin();
});

/* ---------- Holat ---------- */

function renderState(s) {
  if (!s) return;
  $("nameVal").textContent = s.name;
  $("xpVal").textContent = `${s.xp} XP`;
  $("streakVal").textContent = `${s.streak} kun`;
  $("levelVal").textContent = s.level_name;

  const badge = $("modeBadge");
  badge.hidden = false;
  badge.textContent = s.ai_enabled ? "AI" : "Oflayn rejim";
  badge.className = s.ai_enabled ? "badge badge-ai" : "badge";
  badge.title = s.ai_enabled ? "Claude AI ulangan" : "AI kaliti sozlanmagan: oddiy qoidalar asosida javob beriladi";

  $("chatLimitInfo").textContent = `Bugun XP beradigan xabarlar qoldi: ${s.limits.chat_xp_left}.`;
  $("startTestBtn").disabled = s.placement_taken_today;
  $("startTestBtn").textContent = s.placement_taken_today
    ? "Bugun test topshirildi — ertaga qayta urinish mumkin"
    : s.level ? "Testni qayta topshirish" : "Testni boshlash";

  renderTasks(s.tasks);
}

/* ---------- Tablar ---------- */

const tabs = Array.from(document.querySelectorAll(".nav-btn"));
function activateTab(btn) {
  tabs.forEach((b) => {
    const on = b === btn;
    b.classList.toggle("active", on);
    b.setAttribute("aria-selected", String(on));
    b.tabIndex = on ? 0 : -1;
    $(b.dataset.tab).classList.toggle("active", on);
  });
}
tabs.forEach((btn, i) => {
  btn.addEventListener("click", () => activateTab(btn));
  btn.addEventListener("keydown", (e) => {
    const dir = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    const next = tabs[(i + dir + tabs.length) % tabs.length];
    next.focus();
    activateTab(next);
  });
});

/* ---------- 1. AI ingliz tili ---------- */

const chatBox = $("chatBox");
const chatInput = $("chatInput");

function appendMsg(text, cls) {
  const div = el("div", { class: `msg ${cls}`, text });
  chatBox.append(div);
  chatBox.scrollTop = chatBox.scrollHeight;
  return div;
}

function appendAiMsg(reply, feedback) {
  const div = el("div", { class: "msg ai" });
  div.append(el("p", { text: reply }));
  if (feedback) div.append(el("p", { class: "feedback", text: `💡 ${feedback}` }));

  const trBtn = el("button", { class: "link-btn", type: "button", text: "O‘zbekchaga tarjima" });
  const trOut = el("p", { class: "inline-translation", hidden: "" });
  trBtn.addEventListener("click", async () => {
    trBtn.disabled = true;
    trBtn.textContent = "Tarjima qilinmoqda…";
    try {
      const data = await api("/api/translate", { method: "POST", body: { text: reply, source: "en", target: "uz" } });
      trOut.textContent = data.translation;
      trOut.hidden = false;
      trBtn.remove();
      renderState(data.state);
      rewardToast(data.xp_awarded);
    } catch (err) {
      trBtn.disabled = false;
      trBtn.textContent = "O‘zbekchaga tarjima";
      toast(err.message);
    }
  });
  div.append(trBtn, trOut);
  chatBox.append(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function resetChat() {
  chatBox.textContent = "";
  chatHistory = [];
  const greeting = GREETINGS[$("topicSelect").value];
  appendAiMsg(greeting, "");
  chatHistory.push({ role: "assistant", content: greeting });
}

$("topicSelect").addEventListener("change", resetChat);

$("chatForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;
  const sendBtn = $("sendChatBtn");
  appendMsg(text, "user");
  chatInput.value = "";
  sendBtn.disabled = true;
  const typing = appendMsg("Yozmoqda…", "ai typing");
  try {
    const data = await api("/api/chat", {
      method: "POST",
      body: { message: text, topic: $("topicSelect").value, history: chatHistory.slice(-10) },
    });
    typing.remove();
    appendAiMsg(data.reply, data.feedback);
    chatHistory.push({ role: "user", content: text }, { role: "assistant", content: data.reply });
    renderState(data.state);
    rewardToast(data.xp_awarded);
  } catch (err) {
    typing.remove();
    appendMsg(err.message, "error");
  } finally {
    sendBtn.disabled = false;
    chatInput.focus();
  }
});

/* ---------- 2. Tarjimon ---------- */

const translateInput = $("translateInput");
translateInput.addEventListener("input", () => {
  $("charCount").textContent = `${translateInput.value.length} / 500`;
});

function keepLangsDistinct(changed) {
  const src = $("srcLang");
  const tgt = $("tgtLang");
  if (src.value !== tgt.value) return;
  const other = changed === src ? tgt : src;
  other.value = ["uz", "en", "ru"].find((l) => l !== changed.value);
}
$("srcLang").addEventListener("change", (e) => keepLangsDistinct(e.target));
$("tgtLang").addEventListener("change", (e) => keepLangsDistinct(e.target));

$("swapLangBtn").addEventListener("click", () => {
  const src = $("srcLang");
  const tgt = $("tgtLang");
  [src.value, tgt.value] = [tgt.value, src.value];
  const out = $("translateText").textContent;
  if (!$("translateOut").hidden && out) {
    translateInput.value = out;
    translateInput.dispatchEvent(new Event("input"));
  }
});

$("translateForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const text = translateInput.value.trim();
  if (!text) return;
  const btn = $("translateBtn");
  btn.disabled = true;
  btn.textContent = "Tarjima qilinmoqda…";
  try {
    const source = $("srcLang").value;
    const target = $("tgtLang").value;
    const data = await api("/api/translate", { method: "POST", body: { text, source, target } });
    $("translateText").textContent = data.translation;
    $("translateProvider").textContent =
      `${LANG_NAMES[source]} → ${LANG_NAMES[target]} · ${data.provider === "ai" ? "Claude AI" : "MyMemory"}`;
    $("translateOut").hidden = false;
    renderState(data.state);
    rewardToast(data.xp_awarded);
  } catch (err) {
    $("translateText").textContent = err.message;
    $("translateProvider").textContent = "";
    $("translateOut").hidden = false;
  } finally {
    btn.disabled = false;
    btn.textContent = "Tarjima qilish";
  }
});

$("copyBtn").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("translateText").textContent);
    toast("Nusxa olindi");
  } catch {
    toast("Nusxa olib bo‘lmadi");
  }
});

/* ---------- 3. Kelajak kasblari ---------- */

function renderRoadmap(key) {
  const grid = $("roadmapGrid");
  grid.textContent = "";
  ROADMAPS[key].forEach((item) => {
    const ul = el("ul");
    item.steps.forEach((s) => ul.append(el("li", { text: s })));
    grid.append(el("div", { class: "career-box" }, el("h3", { text: item.title }), ul));
  });
}

$("interestSelect").addEventListener("change", (e) => renderRoadmap(e.target.value));

$("generateRoadmapBtn").addEventListener("click", async () => {
  const key = $("interestSelect").value;
  renderRoadmap(key);
  try {
    const data = await api("/api/roadmap", { method: "POST", body: { path: key } });
    renderState(data.state);
    rewardToast(data.xp_awarded);
  } catch (err) {
    toast(err.message);
  }
});

/* ---------- 4. Vazifalar ---------- */

function renderTasks(tasks) {
  const list = $("taskList");
  list.textContent = "";
  tasks.forEach((t) => {
    const label = el("span", { class: t.done ? "done" : "" }, `${t.title} `, el("strong", { text: `(+${t.xp} XP)` }));
    let action;
    if (t.done) {
      action = el("span", { class: "badge-ok", text: "Bajarildi ✓" });
    } else if (t.auto) {
      action = el("span", { class: "muted small", text: "Avtomatik belgilanadi" });
    } else {
      action = el("button", { class: "secondary", type: "button", text: "Bajarildi deb belgilash" });
      action.addEventListener("click", async () => {
        action.disabled = true;
        try {
          const data = await api(`/api/tasks/${encodeURIComponent(t.id)}/complete`, { method: "POST" });
          renderState(data.state);
          rewardToast(data.xp_awarded);
        } catch (err) {
          action.disabled = false;
          toast(err.message);
        }
      });
    }
    list.append(el("div", { class: "task-item" }, label, action));
  });
}

/* ---------- 5. Daraja testi ---------- */

$("startTestBtn").addEventListener("click", async () => {
  const form = $("placementForm");
  $("placementResult").hidden = true;
  try {
    const data = await api("/api/placement");
    form.textContent = "";
    data.questions.forEach((q, i) => {
      const fs = el("fieldset", { class: "question" }, el("legend", { text: `${i + 1}. ${q.q}` }));
      q.options.forEach((opt, j) => {
        const id = `q${i}_${j}`;
        const input = el("input", { type: "radio", name: `q${i}`, id, value: String(j), required: "" });
        fs.append(el("label", { for: id, class: "option" }, input, ` ${opt}`));
      });
      form.append(fs);
    });
    form.append(el("button", { class: "primary", type: "submit", text: "Natijani ko‘rish" }));
    form.hidden = false;
    $("startTestBtn").hidden = true;
    form.querySelector("input").focus();
  } catch (err) {
    toast(err.message);
  }
});

$("placementForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target;
  const count = form.querySelectorAll("fieldset").length;
  const answers = [];
  for (let i = 0; i < count; i++) {
    const checked = form.querySelector(`input[name="q${i}"]:checked`);
    answers.push(checked ? Number(checked.value) : -1);
  }
  const submitBtn = form.querySelector("button[type=submit]");
  submitBtn.disabled = true;
  try {
    const data = await api("/api/placement", { method: "POST", body: { answers } });
    // To'g'ri va noto'g'ri javoblarni belgilash
    data.correct.forEach((c, i) => {
      form.querySelectorAll(`input[name="q${i}"]`).forEach((inp) => {
        inp.disabled = true;
        const v = Number(inp.value);
        if (v === c) inp.parentElement.classList.add("correct");
        else if (inp.checked) inp.parentElement.classList.add("wrong");
      });
    });
    submitBtn.remove();
    const res = $("placementResult");
    res.textContent = `Natija: ${data.score} / ${data.total}. Darajangiz: ${data.level_name}.`;
    if (data.xp_awarded) res.textContent += ` +${data.xp_awarded} XP!`;
    res.hidden = false;
    $("startTestBtn").hidden = false;
    renderState(data.state);
    rewardToast(data.xp_awarded);
  } catch (err) {
    submitBtn.disabled = false;
    toast(err.message);
  }
});

/* ---------- 6. Mentor ---------- */

async function loadMentor(key) {
  $("mentorError").textContent = "";
  try {
    const data = await api("/api/mentor", { headers: { "X-Mentor-Key": key } });
    session.set("mentorKey", key);
    const body = $("mentorBody");
    body.textContent = "";
    if (!data.participants.length) {
      body.append(el("tr", {}, el("td", { colspan: "7", text: "Hali ishtirokchilar yo‘q." })));
    }
    data.participants.forEach((p) => {
      body.append(
        el("tr", {},
          el("td", { text: p.name }),
          el("td", { text: INTEREST_NAMES[p.interest] || "—" }),
          el("td", { text: p.level || "Test topshirilmagan" }),
          el("td", { text: `${p.xp} XP` }),
          el("td", { text: `${p.streak} kun` }),
          el("td", { text: `${p.chat_today} / ${p.translate_today}` }),
          el("td", { text: p.last_active || "—" }),
        ),
      );
    });
    $("mentorTable").hidden = false;
  } catch (err) {
    $("mentorTable").hidden = true;
    $("mentorError").textContent = err.message;
  }
}

$("mentorForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const key = $("mentorKey").value.trim();
  if (key) loadMentor(key);
});

/* ---------- Ishga tushirish ---------- */

(async function init() {
  renderRoadmap($("interestSelect").value);
  if (!store.get(TOKEN_KEY)) {
    showLogin();
    return;
  }
  try {
    const state = await api("/api/me");
    renderState(state);
    showApp();
    resetChat();
    const mk = session.get("mentorKey");
    if (mk) { $("mentorKey").value = mk; loadMentor(mk); }
  } catch (err) {
    // 401 bo'lsa api() o'zi kirish oynasini ochadi. Aks holda server javob bermadi —
    // yangi profil ochib yubormaslik uchun faqat xabar ko'rsatamiz.
    if (store.get(TOKEN_KEY)) {
      document.body.prepend(el("p", {
        class: "error-text",
        style: "padding:16px;text-align:center",
        text: `${err.message} Sahifani yangilab ko‘ring.`,
      }));
    }
  }
})();
