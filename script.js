"use strict";
// Free static exchange-rate API. No key or registration required.
const API_URLS = [
  code => `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${code.toLowerCase()}.json`,
  code => `https://latest.currency-api.pages.dev/v1/currencies/${code.toLowerCase()}.json`
];
const $ = id => document.getElementById(id);
const names = {
 USD:"US Dollar",EUR:"Euro",GBP:"British Pound",JPY:"Japanese Yen",CNY:"Chinese Yuan",KGS:"Kyrgyzstani Som",
 RUB:"Russian Ruble",KZT:"Kazakhstani Tenge",UZS:"Uzbekistani Som",TJS:"Tajikistani Somoni",TRY:"Turkish Lira",
 AED:"UAE Dirham",AFN:"Afghan Afghani",ALL:"Albanian Lek",AMD:"Armenian Dram",ARS:"Argentine Peso",
 AUD:"Australian Dollar",AZN:"Azerbaijani Manat",BDT:"Bangladeshi Taka",BGN:"Bulgarian Lev",BHD:"Bahraini Dinar",
 BRL:"Brazilian Real",BYN:"Belarusian Ruble",CAD:"Canadian Dollar",CHF:"Swiss Franc",CLP:"Chilean Peso",
 COP:"Colombian Peso",CZK:"Czech Koruna",DKK:"Danish Krone",DZD:"Algerian Dinar",EGP:"Egyptian Pound",
 GEL:"Georgian Lari",HKD:"Hong Kong Dollar",HUF:"Hungarian Forint",IDR:"Indonesian Rupiah",ILS:"Israeli Shekel",
 INR:"Indian Rupee",IQD:"Iraqi Dinar",ISK:"Icelandic Krona",KRW:"South Korean Won",KWD:"Kuwaiti Dinar",
 LKR:"Sri Lankan Rupee",MAD:"Moroccan Dirham",MDL:"Moldovan Leu",MXN:"Mexican Peso",MYR:"Malaysian Ringgit",
 NOK:"Norwegian Krone",NPR:"Nepalese Rupee",NZD:"New Zealand Dollar",OMR:"Omani Rial",PHP:"Philippine Peso",
 PKR:"Pakistani Rupee",PLN:"Polish Zloty",QAR:"Qatari Riyal",RON:"Romanian Leu",RSD:"Serbian Dinar",
 SAR:"Saudi Riyal",SEK:"Swedish Krona",SGD:"Singapore Dollar",THB:"Thai Baht",TMT:"Turkmenistani Manat",
 TWD:"Taiwan Dollar",UAH:"Ukrainian Hryvnia",UYU:"Uruguayan Peso",VND:"Vietnamese Dong",ZAR:"South African Rand"
};
let codes = Object.keys(names).sort();
let favorites = read("cc_favorites",["USD","EUR","KGS"]);
let history = read("cc_history",[]);
const cache = {};
function read(key, fallback){try{const v=JSON.parse(localStorage.getItem(key));return v??fallback}catch{return fallback}}
function save(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch(e){console.warn("Storage unavailable",e)}}
function fmt(n){return new Intl.NumberFormat("en-US",{maximumFractionDigits:4}).format(n)}
function setStatus(message,error=false){$("status").textContent=message;$("status").classList.toggle("error",error)}
function populate(){
 for(const id of ["from","to"]){const select=$(id);select.innerHTML="";codes.forEach(code=>{const o=document.createElement("option");o.value=code;o.textContent=code+" - "+(names[code]||code);select.append(o)})}
 $("from").value="CNY";$("to").value="USD";updateStars();renderFavorites();
}
function updateStars(){
 for(const [id,code] of [["starFrom",$("from").value],["starTo",$("to").value]]){$(id).textContent=favorites.includes(code)?"★":"☆";$(id).classList.toggle("active",favorites.includes(code))}
}
function toggleFavorite(code){
 favorites=favorites.includes(code)?favorites.filter(x=>x!==code):[...favorites,code];
 save("cc_favorites",favorites);renderFavorites();updateStars();
}
function renderFavorites(){
 const host=$("favorites");host.innerHTML="";
 if(!favorites.length){host.innerHTML='<span class="empty">Your favorite currencies will appear here.</span>';return}
 favorites.forEach(code=>{
  if(!names[code])return;
  const chip=document.createElement("span");chip.className="chip";
  const choose=document.createElement("button");choose.type="button";choose.textContent=code+" · "+names[code];choose.onclick=()=>{$("from").value=code;updateStars()};
  const remove=document.createElement("button");remove.type="button";remove.className="remove";remove.textContent="×";remove.title="Remove "+code;remove.onclick=()=>{favorites=favorites.filter(x=>x!==code);save("cc_favorites",favorites);renderFavorites();updateStars()};
  chip.append(choose,remove);host.append(chip);
 });
}
async function getRates(base){
 if(cache[base])return cache[base];
 let lastError;
 for(const makeUrl of API_URLS){
  try{
   const response=await fetch(makeUrl(base), {cache:"no-store"});
   if(!response.ok)throw new Error("API response: "+response.status);
   const json=await response.json();
   const rates=json[base.toLowerCase()];
   if(!rates || typeof rates!=="object")throw new Error("Exchange rates were not found.");
   const normalized={rates:{},time_last_update_utc:json.date || json.time_last_update_utc || ""};
   for(const [code,value] of Object.entries(rates)){
    normalized.rates[code.toUpperCase()]=Number(value);
   }
   cache[base]=normalized;
   return normalized;
  }catch(error){lastError=error;}
 }
 throw new Error("Не удалось получить курсы валют. Проверь интернет-соединение и попробуй ещё раз. ("+(lastError?.message || "API error")+")");
}
async function convert(){
 const amount=Number($("amount").value),from=$("from").value,to=$("to").value;
 if(!$("amount").value.trim()||!Number.isFinite(amount)||amount<=0){setStatus("Enter an amount greater than zero.",true);$("amount").focus();return}
 const button=$("convert");button.disabled=true;button.textContent="Converting…";setStatus("Loading exchange rates…");
 try{
  const data=from===to?{rates:{[to]:1},time_last_update_utc:""}:await getRates(from);
  const rate=data.rates[to];if(typeof rate!=="number")throw new Error("This currency pair is not available. Try another currency.");
  const result=amount*rate;
  $("converted").textContent=fmt(result)+" "+to;
  $("rate").textContent="1 "+from+" = "+fmt(rate)+" "+to;
  $("updated").textContent=data.time_last_update_utc?"Rates date: "+data.time_last_update_utc:"Same currency.";
  setStatus("Conversion completed.");
  history.unshift({amount,from,to,result,rate,date:new Date().toISOString()});history=history.slice(0,15);save("cc_history",history);renderHistory();
 }catch(err){setStatus(err.message+" Check your internet connection and try again.",true)}
 finally{button.disabled=false;button.textContent="Convert"}
}
function renderHistory(){
 const host=$("historyList");host.innerHTML="";
 if(!history.length){host.innerHTML='<p class="empty">No conversions yet.</p>';return}
 history.forEach(item=>{
  const row=document.createElement("div");row.className="historyrow";
  const main=document.createElement("strong");main.textContent=fmt(item.amount)+" "+item.from+" → "+fmt(item.result)+" "+item.to;
  const meta=document.createElement("small");meta.textContent="Rate: 1 "+item.from+" = "+fmt(item.rate)+" "+item.to+" · "+new Date(item.date).toLocaleString();
  row.append(main,meta);host.append(row);
 });
}
function setTheme(theme){
 document.body.classList.toggle("dark",theme==="dark");
 $("themeBtn").textContent=theme==="dark"?"Light mode":"Dark mode";
 document.querySelector('meta[name="theme-color"]').content=theme==="dark"?"#171c29":"#f4f7ff";
}
$("themeBtn").onclick=()=>{const next=document.body.classList.contains("dark")?"light":"dark";save("cc_theme",next);setTheme(next)};
$("historyBtn").onclick=()=>{$("historyModal").hidden=false;renderHistory()};
$("closeHistory").onclick=()=>$("historyModal").hidden=true;
$("historyModal").onclick=e=>{if(e.target===$("historyModal"))$("historyModal").hidden=true};
$("clearHistory").onclick=()=>{history=[];save("cc_history",history);renderHistory()};
$("convert").onclick=convert;
$("amount").addEventListener("keydown",e=>{if(e.key==="Enter")convert()});
$("swap").onclick=()=>{const a=$("from").value;$("from").value=$("to").value;$("to").value=a;updateStars()};
$("starFrom").onclick=() => toggleFavorite($("from").value);
$("starTo").onclick=() => toggleFavorite($("to").value);
$("from").onchange=updateStars;$("to").onchange=updateStars;
document.addEventListener("keydown",e=>{if(e.key==="Escape")$("historyModal").hidden=true});
setTheme(read("cc_theme","light"));populate();renderHistory();
