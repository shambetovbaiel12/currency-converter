const fromSelect = document.getElementById("fromCurrency");
const toSelect = document.getElementById("toCurrency");
const amountInput = document.getElementById("amount");
const resultInput = document.getElementById("resultAmount");
const convertButton = document.getElementById("convertButton");
const swapButton = document.getElementById("swapButton");
const statusText = document.getElementById("statusText");
const resultLine = document.getElementById("resultLine");
const rateLine = document.getElementById("rateLine");
const themeButton = document.getElementById("themeButton");

const fallbackCurrencies = {
  USD: "US Dollar", EUR: "Euro", GBP: "British Pound",
  KGS: "Kyrgyz Som", RUB: "Russian Ruble", JPY: "Japanese Yen",
  CNY: "Chinese Yuan", TRY: "Turkish Lira", CHF: "Swiss Franc",
  CAD: "Canadian Dollar", AUD: "Australian Dollar", INR: "Indian Rupee",
  KRW: "South Korean Won", AED: "UAE Dirham", KZT: "Kazakhstani Tenge"
};

function setStatus(message, isError = false) {
  statusText.textContent = message;
  statusText.classList.toggle("error", isError);
}

function addCurrencyOptions(currencies) {
  const entries = Object.entries(currencies).sort((a, b) => a[0].localeCompare(b[0]));
  entries.forEach(([code, name]) => {
    const optionFrom = document.createElement("option");
    const optionTo = document.createElement("option");
    optionFrom.value = code;
    optionTo.value = code;
    optionFrom.textContent = `${code} - ${name}`;
    optionTo.textContent = `${code} - ${name}`;
    fromSelect.appendChild(optionFrom);
    toSelect.appendChild(optionTo);
  });
  fromSelect.value = "USD";
  toSelect.value = "EUR";
}

async function loadCurrencies() {
  try {
    setStatus("Loading currencies...");
    const response = await fetch("https://api.frankfurter.app/currencies");
    if (!response.ok) throw new Error("Could not load currency list");
    const currencies = await response.json();
    addCurrencyOptions(currencies);
    setStatus("Exchange rates are ready");
  } catch (error) {
    addCurrencyOptions(fallbackCurrencies);
    setStatus("Currency list loaded in offline mode", true);
  }
}

async function convertCurrency() {
  const amount = Number(amountInput.value);
  const from = fromSelect.value;
  const to = toSelect.value;

  if (!Number.isFinite(amount) || amount <= 0) {
    setStatus("Enter an amount greater than zero", true);
    amountInput.focus();
    return;
  }

  if (from === to) {
    resultInput.value = amount.toLocaleString("en-US", { maximumFractionDigits: 2 });
    resultLine.textContent = `${amount} ${from} = ${amount} ${to}`;
    rateLine.textContent = "Both currencies are the same.";
    setStatus("Conversion completed");
    return;
  }

  convertButton.disabled = true;
  convertButton.textContent = "Converting...";
  setStatus("Getting the latest available rate...");

  try {
    const url = `https://api.frankfurter.app/latest?amount=${encodeURIComponent(amount)}&from=${from}&to=${to}`;
    const response = await fetch(url);
    if (!response.ok) throw new Error("The exchange rate is not available right now");
    const data = await response.json();
    const converted = data.rates[to];
    if (typeof converted !== "number") throw new Error("No exchange rate was returned");

    const formatted = converted.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4
    });
    const rate = (converted / amount).toLocaleString("en-US", {
      minimumFractionDigits: 4,
      maximumFractionDigits: 6
    });

    resultInput.value = formatted;
    resultLine.textContent = `${amount.toLocaleString("en-US")} ${from} = ${formatted} ${to}`;
    rateLine.textContent = `1 ${from} = ${rate} ${to} · Rate date: ${data.date}`;
    setStatus("Conversion completed successfully");
  } catch (error) {
    resultInput.value = "";
    setStatus("Could not get the rate. Check your internet connection and try again.", true);
    rateLine.textContent = "Exchange rate is temporarily unavailable.";
  } finally {
    convertButton.disabled = false;
    convertButton.textContent = "Convert";
  }
}

convertButton.addEventListener("click", convertCurrency);

amountInput.addEventListener("keydown", event => {
  if (event.key === "Enter") convertCurrency();
});

swapButton.addEventListener("click", () => {
  const oldFrom = fromSelect.value;
  fromSelect.value = toSelect.value;
  toSelect.value = oldFrom;
  if (amountInput.value) convertCurrency();
});

document.querySelectorAll(".favorite").forEach(button => {
  button.addEventListener("click", () => {
    const currency = button.dataset.currency;
    if (fromSelect.value === currency) {
      toSelect.value = currency;
    } else {
      fromSelect.value = currency;
    }
    convertCurrency();
  });
});

function applyTheme(isDark) {
  document.body.classList.toggle("dark", isDark);
  document.getElementById("themeIcon").textContent = isDark ? "☀" : "☾";
  document.getElementById("themeLabel").textContent = isDark ? "Light mode" : "Dark mode";
}

themeButton.addEventListener("click", () => {
  const isDark = !document.body.classList.contains("dark");
  localStorage.setItem("currencyTheme", isDark ? "dark" : "light");
  applyTheme(isDark);
});

applyTheme(localStorage.getItem("currencyTheme") === "dark");
loadCurrencies();
