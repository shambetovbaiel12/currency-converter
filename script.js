const API = "https://open.er-api.com/v6/latest/";

const fromEl = document.getElementById("from");
const toEl = document.getElementById("to");
const amountEl = document.getElementById("amount");
const convertedEl = document.getElementById("converted");
const rateEl = document.getElementById("rate");
const themeBtn = document.getElementById("themeBtn");
const overlay = document.getElementById("overlay");
const historyList = document.getElementById("historyList");

const HISTORY_KEY = "cc_history";
const THEME_KEY = "cc_theme";

/* ---------- currencies ---------- */
async function loadCurrencies() {
  try {
    const res = await fetch(API + "USD");
    const data = await res.json();
    if (data.result !== "success") throw new Error("API error");
    const names = new Intl.DisplayNames(["en"], { type: "currency" });
    const codes = Object.keys(data.rates).sort();
    const options = codes
      .map((c) => {
        let name = c;
        try { name = names.of(c) || c; } catch (e) {}
        return `<option value="${c}">${c} - ${name}</option>`;
      })
      .join("");
    fromEl.innerHTML = options;
    toEl.innerHTML = options;
    fromEl.value = "CNY";
    toEl.value = "USD";
  } catch (e) {
    convertedEl.textContent = "Converted: could not load currencies";
  }
}

/* ---------- convert ---------- */
async function convert() {
  const amount = parseFloat(amountEl.value);
  const from = fromEl.value;
  const to = toEl.value;

  if (isNaN(amount) || amount < 0) {
    convertedEl.textContent = "Converted: enter a valid amount";
    rateEl.textContent = "Rate:";
    return;
  }

  convertedEl.textContent = "Converted: ...";
  try {
    const res = await fetch(API + from);
    const data = await res.json();
    if (data.result !== "success") throw new Error("API error");
    const rate = data.rates[to];
    const result = amount * rate;

    convertedEl.textContent = `Converted: ${result.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${to}`;
    rateEl.textContent = `Rate: 1 ${from} = ${rate.toFixed(4)} ${to}`;
    saveHistory({ amount, from, to, result, time: new Date().toLocaleString() });
  } catch (e) {
    convertedEl.textContent = "Converted: error, try again";
    rateEl.textContent = "Rate:";
  }
}

/* ---------- history ---------- */
function getHistory() {
  try { return JSON.parse(localStorage.getItem(HISTORY_KEY)) || []; }
  catch (e) { return []; }
}
function saveHistory(item) {
  const list = getHistory();
  list.unshift(item);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(list.slice(0, 30)));
}
function renderHistory() {
  const list = getHistory();
  if (!list.length) {
    historyList.innerHTML = '<li class="empty">No conversions yet</li>';
    return;
  }
  historyList.innerHTML = list
    .map(
      (h) => `<li>${h.amount} ${h.from} → ${h.result.toLocaleString("en-US", { maximumFractionDigits: 2 })} ${h.to}<small>${h.time}</small></li>`
    )
    .join("");
}

/* ---------- theme ---------- */
function applyTheme(dark) {
  document.body.classList.toggle("dark", dark);
  themeBtn.textContent = dark ? "Light mode" : "Dark mode";
}

/* ---------- events ---------- */
document.getElementById("convertBtn").addEventListener("click", convert);
amountEl.addEventListener("keydown", (e) => { if (e.key === "Enter") convert(); });

document.getElementById("historyBtn").addEventListener("click", () => {
  renderHistory();
  overlay.hidden = false;
});
document.getElementById("closeHistory").addEventListener("click", () => (overlay.hidden = true));
overlay.addEventListener("click", (e) => { if (e.target === overlay) overlay.hidden = true; });
document.getElementById("clearHistory").addEventListener("click", () => {
  localStorage.removeItem(HISTORY_KEY);
  renderHistory();
});

themeBtn.addEventListener("click", () => {
  const dark = !document.body.classList.contains("dark");
  localStorage.setItem(THEME_KEY, dark ? "dark" : "light");
  applyTheme(dark);
});

applyTheme(localStorage.getItem(THEME_KEY) === "dark");
loadCurrencies();
