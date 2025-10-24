(function () {
  "use strict";

  const form = document.getElementById("registrationForm");
  const errorSummary = document.getElementById("errorSummary");
  const errorList = document.getElementById("errorList");
  const submitBtn = document.getElementById("submitBtn");
  const saveDraftBtn = document.getElementById("saveDraftBtn");
  const clearFormBtn = document.getElementById("clearFormBtn");
  const successSection = document.getElementById("successSection");
  const trackingCodeEl = document.getElementById("trackingCode");
  const summaryEl = document.getElementById("summary");
  const editInfoBtn = document.getElementById("editInfoBtn");
  const printBtn = document.getElementById("printBtn");

  if (!form) return;

  const fieldIds = [
    "fullName",
    "mobile",
    "email",
    "city",
    "experience",
    "preferredTime",
    "preferredDate",
    "referrer",
    "notes",
  ];

  function getField(id) { return document.getElementById(id); }
  function getErrorEl(id) { return document.getElementById(`error-${id}`); }

  function setBusy(button, busy) {
    button.setAttribute("aria-busy", String(busy));
    button.disabled = !!busy;
  }

  function validate() {
    const errors = [];

    function setError(id, message) {
      const el = getErrorEl(id);
      if (el) {
        el.textContent = message;
        el.hidden = !message;
      }
      if (message) errors.push({ id, message });
    }

    // Reset
    ["fullName","mobile","email","city","experience","preferredTime","preferredDate","package","referrer","notes","agree"].forEach(id => setError(id, ""));

    const fullName = getField("fullName").value.trim();
    if (fullName.length < 3) setError("fullName", "نام کامل را وارد کنید.");

    const mobile = getField("mobile").value.trim();
    const irMobile = /^(\+98|0)?9\d{9}$/;
    if (!irMobile.test(mobile)) setError("mobile", "شماره موبایل معتبر نیست.");

    const email = getField("email").value.trim();
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) setError("email", "ایمیل معتبر نیست.");

    const city = getField("city").value.trim();
    if (city.length < 2) setError("city", "شهر را وارد کنید.");

    const experience = getField("experience").value;
    if (!experience) setError("experience", "سطح تجربه را انتخاب کنید.");

    const preferredTime = getField("preferredTime").value;
    if (!preferredTime) setError("preferredTime", "زمان ترجیحی را انتخاب کنید.");

    const agree = document.getElementById("agree");
    if (!agree.checked) setError("agree", "پذیرفتن قوانین الزامی است.");

    const packageValue = (document.querySelector('input[name="package"]:checked')?.value) || "";
    if (!packageValue) setError("package", "بسته دوره را انتخاب کنید.");

    // Error summary
    if (errors.length) {
      errorList.innerHTML = "";
      errors.forEach(({ id, message }) => {
        const li = document.createElement("li");
        const a = document.createElement("a");
        a.href = `#${id === "package" ? "registrationForm" : id}`;
        a.textContent = message;
        a.addEventListener("click", (e) => {
          e.preventDefault();
          if (id === "package") {
            const group = document.querySelector(".package-grid");
            group?.scrollIntoView({ behavior: "smooth", block: "center" });
          } else {
            getField(id)?.focus();
          }
        });
        li.appendChild(a);
        errorList.appendChild(li);
      });
      errorSummary.hidden = false;
      errorSummary.focus();
    } else {
      errorSummary.hidden = true;
      errorList.innerHTML = "";
    }

    return { valid: errors.length === 0, packageValue };
  }

  function toRials(n) {
    return Number(n || 0).toLocaleString("fa-IR");
  }

  function collectData() {
    const data = {};
    fieldIds.forEach((id) => { data[id] = getField(id)?.value || ""; });
    const pkg = document.querySelector('input[name="package"]:checked');
    data.package = pkg?.value || "";
    data.price = pkg?.getAttribute("data-price") || "";
    data.agree = document.getElementById("agree").checked;
    return data;
  }

  function fillForm(data) {
    fieldIds.forEach((id) => { if (data[id] !== undefined) getField(id).value = data[id]; });
    if (data.package) {
      const radio = document.querySelector(`input[name="package"][value="${data.package}"]`);
      if (radio) radio.checked = true;
    }
    const agree = document.getElementById("agree");
    agree.checked = !!data.agree;
  }

  const STORAGE_KEY = "espresso_course_draft_v1";

  function saveDraft() {
    const data = collectData();
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...data, savedAt: new Date().toISOString() }));
  }

  function loadDraft() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const data = JSON.parse(raw);
      fillForm(data);
    } catch { /* ignore */ }
  }

  function clearForm() {
    form.reset();
    ["fullName","mobile","email","city","experience","preferredTime","preferredDate","package","referrer","notes","agree"].forEach(id => {
      const el = getErrorEl(id); if (el) { el.textContent = ""; el.hidden = true; }
    });
    errorSummary.hidden = true;
    errorList.innerHTML = "";
  }

  function showSuccess(trackingCode, data) {
    trackingCodeEl.textContent = trackingCode;
    const items = [
      ["نام", data.fullName],
      ["موبایل", data.mobile],
      ["ایمیل", data.email || "—"],
      ["شهر", data.city],
      ["تجربه", { beginner: "مبتدی", intermediate: "نیمه‌حرفه‌ای", advanced: "حرفه‌ای" }[data.experience] || ""],
      ["زمان", { morning: "صبح", afternoon: "عصر", weekend: "آخر هفته" }[data.preferredTime] || ""],
      ["بسته", { basic: "پایه", pro: "حرفه‌ای", master: "مستر" }[data.package] || ""],
      ["مبلغ", data.price ? toRials(data.price) + " تومان" : ""],
    ];
    summaryEl.innerHTML = items.map(([k,v]) => `<div><strong>${k}:</strong> ${v}</div>`).join("");
    successSection.hidden = false;
    form.parentElement.parentElement.hidden = true; // hide main form card
  }

  function generateTracking() {
    const now = new Date();
    const y = String(now.getFullYear()).slice(-2);
    const m = String(now.getMonth()+1).padStart(2,"0");
    const d = String(now.getDate()).padStart(2,"0");
    const rand = Math.random().toString(36).slice(2,6).toUpperCase();
    return `ER${y}${m}${d}-${rand}`;
  }

  // Events
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const { valid } = validate();
    if (!valid) return;

    setBusy(submitBtn, true);
    try {
      const data = collectData();
      // Fake network call
      await new Promise((res) => setTimeout(res, 900));
      const trackingCode = generateTracking();
      showSuccess(trackingCode, data);
      localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      alert("مشکلی پیش آمد. لطفاً دوباره تلاش کنید.");
    } finally {
      setBusy(submitBtn, false);
    }
  });

  saveDraftBtn?.addEventListener("click", () => {
    saveDraft();
    saveDraftBtn.textContent = "ذخیره شد";
    setTimeout(() => (saveDraftBtn.textContent = "ذخیره پیش‌نویس"), 1500);
  });

  clearFormBtn?.addEventListener("click", () => {
    if (confirm("از پاک کردن فرم مطمئن هستید؟")) clearForm();
  });

  editInfoBtn?.addEventListener("click", () => {
    successSection.hidden = true;
    form.parentElement.parentElement.hidden = false;
  });

  printBtn?.addEventListener("click", () => { window.print(); });

  // Price live update
  document.querySelectorAll('[name="package"]').forEach((radio) => {
    radio.addEventListener("change", () => {
      const price = radio.getAttribute("data-price");
      const label = radio.closest("label").querySelector("[data-price-label]");
      if (price && label) label.textContent = `${toRials(price)} تومان`;
    });
  });

  // Auto-save on change (throttled)
  let saveTimer;
  form.addEventListener("input", () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveDraft, 500);
  });

  // Init
  loadDraft();
})();
