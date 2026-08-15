/* =========================================================
   MoneyFlow — app.js
   Local-first personal finance manager. No backend, no network calls.
   ========================================================= */
(function(){
"use strict";

/* ---------------- CONSTANTS ---------------- */
const STORAGE_KEY = "moneyFlowData_v1";

const INCOME_CATEGORIES = [
  ["Salary","💼"],["Part-time Job","🧑‍💻"],["Bonus","🎁"],["Freelance","💻"],
  ["Gift","🎀"],["Investment","📈"],["Refund","🔁"],["Other","➕"]
];
const EXPENSE_CATEGORIES = [
  ["Food","🍔"],["Rent","🏠"],["Utilities","💡"],["Transportation","🚌"],
  ["Shopping","🛍️"],["Entertainment","🎮"],["Education","📚"],["Healthcare","🏥"],
  ["Phone","📱"],["Internet","🌐"],["Subscriptions","🔔"],["Travel","✈️"],
  ["Insurance","🛡️"],["Family","👨‍👩‍👧"],["Other","➕"]
];
const PAYMENT_METHODS = ["Cash","Bank","Credit Card","Debit Card","PayPay","Other"];
const ACCOUNT_TYPES = ["Cash","Bank","E-wallet","Credit Card","Other"];
const ACCOUNT_COLORS = ["#2D5C8A","#B34438","#3F7D58","#C98A2D","#7C5CBF","#3C8DA3"];
const FREQUENCIES = ["Daily","Weekly","Monthly","Yearly"];

function catIcon(list, name){
  const f = list.find(c=>c[0]===name);
  return f ? f[1] : "➕";
}
function iconFor(tx){
  return tx.type==="income" ? catIcon(INCOME_CATEGORIES, tx.category) : catIcon(EXPENSE_CATEGORIES, tx.category);
}

/* ---------------- STATE ---------------- */
let state = null;

function defaultState(){
  return {
    transactions: [],
    accounts: [],
    budgets: [],
    goals: [],   // { id, kind:'savings'|'goal', name, target, current, targetDate, notes }
    bills: [],
    transfers: [],
    settings: {
      currency:"JPY", language:"en", theme:"light",
      startingBalance:0, defaultAccount:null, monthlyBudget:0,
      notifyBills:true, notifyBudget:true, notifyGoals:true
    }
  };
}

function uid(){ return Math.random().toString(36).slice(2,10) + Date.now().toString(36).slice(-4); }

function todayISO(){ return new Date().toISOString().slice(0,10); }

function loadData(){
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if(!raw){
      state = defaultState();
      seedDemoData();
      saveData();
      return;
    }
    const parsed = JSON.parse(raw);
    state = Object.assign(defaultState(), parsed);
    state.settings = Object.assign(defaultState().settings, parsed.settings || {});
  }catch(e){
    console.error("MoneyFlow: corrupted data, resetting.", e);
    state = defaultState();
    seedDemoData();
  }
}

function saveData(){
  try{
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }catch(e){
    console.error("MoneyFlow: could not save data", e);
    toast("Could not save — storage may be full.");
  }
}

/* ---------------- DEMO DATA ---------------- */
function seedDemoData(){
  const bank = {id:uid(), name:"Bank Account", type:"Bank", balance:0, color:ACCOUNT_COLORS[0]};
  const cash = {id:uid(), name:"Cash", type:"Cash", balance:0, color:ACCOUNT_COLORS[1]};
  const paypay = {id:uid(), name:"PayPay", type:"E-wallet", balance:0, color:ACCOUNT_COLORS[2]};
  const card = {id:uid(), name:"Credit Card", type:"Credit Card", balance:0, color:ACCOUNT_COLORS[3]};
  state.accounts = [bank, cash, paypay, card];

  const m = new Date(); const y = m.getFullYear(), mo = m.getMonth();
  const d = (day)=> new Date(y, mo, day).toISOString().slice(0,10);

  const demoTx = [
    {type:"income", name:"Part-time Job", amount:120000, date:d(5), category:"Part-time Job", account:bank.id, notes:""},
    {type:"income", name:"Freelance Design", amount:35000, date:d(12), category:"Freelance", account:bank.id, notes:""},
    {type:"expense", name:"Rent", amount:40000, date:d(1), category:"Rent", account:bank.id, paymentMethod:"Bank", notes:""},
    {type:"expense", name:"Groceries", amount:8500, date:d(3), category:"Food", account:cash.id, paymentMethod:"Cash", notes:""},
    {type:"expense", name:"Ramen with friends", amount:1800, date:d(6), category:"Food", account:paypay.id, paymentMethod:"PayPay", notes:""},
    {type:"expense", name:"Phone Bill", amount:3900, date:d(15), category:"Phone", account:bank.id, paymentMethod:"Bank", notes:""},
    {type:"expense", name:"Internet", amount:5000, date:d(10), category:"Internet", account:bank.id, paymentMethod:"Bank", notes:""},
    {type:"expense", name:"Train Pass", amount:8000, date:d(2), category:"Transportation", account:cash.id, paymentMethod:"Cash", notes:""},
    {type:"expense", name:"New Sneakers", amount:12000, date:d(18), category:"Shopping", account:card.id, paymentMethod:"Credit Card", notes:""},
    {type:"expense", name:"Movie Night", amount:3200, date:d(20), category:"Entertainment", account:paypay.id, paymentMethod:"PayPay", notes:""},
  ];
  demoTx.forEach(t=>{
    t.id = uid(); t.recurring=false; t.frequency=null;
    state.transactions.push(t);
  });

  state.budgets = [
    {id:uid(), category:"Food", amount:30000},
    {id:uid(), category:"Shopping", amount:15000},
    {id:uid(), category:"Entertainment", amount:8000},
    {id:uid(), category:"Transportation", amount:10000},
  ];

  state.goals = [
    {id:uid(), kind:"savings", name:"Emergency Fund", target:500000, current:150000, targetDate:d(28), notes:"3 months of expenses"},
    {id:uid(), kind:"savings", name:"Travel", target:200000, current:40000, targetDate:d(28), notes:""},
    {id:uid(), kind:"goal", name:"New MacBook", target:250000, current:80000, targetDate:new Date(y, mo+7, 1).toISOString().slice(0,10), notes:""},
  ];

  state.bills = [
    {id:uid(), name:"Rent", amount:40000, dueDay:25, category:"Rent", account:bank.id, recurring:true, frequency:"Monthly", status:"Pending"},
    {id:uid(), name:"Phone", amount:3900, dueDay:15, category:"Phone", account:bank.id, recurring:true, frequency:"Monthly", status:"Paid"},
    {id:uid(), name:"Internet", amount:5000, dueDay:10, category:"Internet", account:bank.id, recurring:true, frequency:"Monthly", status:"Paid"},
    {id:uid(), name:"Subscription (Streaming)", amount:1490, dueDay:8, category:"Subscriptions", account:card.id, recurring:true, frequency:"Monthly", status:"Overdue"},
  ];

  state.settings.startingBalance = 200000;
  state.settings.defaultAccount = bank.id;
  state.settings.monthlyBudget = 150000;

  recomputeAccountBalances();
}

/* ---------------- CALCULATIONS ---------------- */
function fmt(amount){
  const n = Math.round(Number(amount)||0);
  try{
    return new Intl.NumberFormat("ja-JP",{style:"currency",currency:"JPY",maximumFractionDigits:0}).format(n);
  }catch(e){
    return "¥" + n.toLocaleString("en-US");
  }
}
function fmtSigned(amount, type){
  const s = fmt(Math.abs(amount));
  return (type==="income" ? "+" : "−") + s;
}
function fmtDate(iso){
  if(!iso) return "";
  const dt = new Date(iso + "T00:00:00");
  if(isNaN(dt)) return iso;
  return dt.toLocaleDateString("en-US",{month:"short", day:"numeric", year:"numeric"});
}
function fmtDateShort(iso){
  const dt = new Date(iso + "T00:00:00");
  if(isNaN(dt)) return iso;
  const today = new Date(); today.setHours(0,0,0,0);
  const y = new Date(today); y.setDate(y.getDate()-1);
  if(dt.getTime()===today.getTime()) return "Today";
  if(dt.getTime()===y.getTime()) return "Yesterday";
  return dt.toLocaleDateString("en-US",{month:"short", day:"numeric"});
}

function totalIncome(list){ return list.filter(t=>t.type==="income").reduce((s,t)=>s+Number(t.amount),0); }
function totalExpenses(list){ return list.filter(t=>t.type==="expense").reduce((s,t)=>s+Number(t.amount),0); }

function currentBalance(){
  return Number(state.settings.startingBalance||0) + totalIncome(state.transactions) - totalExpenses(state.transactions);
}
function reservedMoney(){
  return state.goals.reduce((s,g)=>s+Number(g.current||0),0);
}
function availableMoney(){
  return currentBalance() - reservedMoney();
}
function monthTx(monthOffset=0){
  const now = new Date();
  const target = new Date(now.getFullYear(), now.getMonth()+monthOffset, 1);
  return state.transactions.filter(t=>{
    const d = new Date(t.date+"T00:00:00");
    return d.getFullYear()===target.getFullYear() && d.getMonth()===target.getMonth();
  });
}
function accountBalance(accId){
  const acc = state.accounts.find(a=>a.id===accId);
  if(!acc) return 0;
  let bal = 0;
  state.transactions.forEach(t=>{
    if(t.account===accId) bal += (t.type==="income" ? Number(t.amount) : -Number(t.amount));
  });
  state.transfers.forEach(tr=>{
    if(tr.from===accId) bal -= Number(tr.amount);
    if(tr.to===accId) bal += Number(tr.amount);
  });
  return bal;
}
function recomputeAccountBalances(){
  state.accounts.forEach(a=>{ a.balance = accountBalance(a.id); });
}
function categorySpent(category, list){
  return list.filter(t=>t.type==="expense" && t.category===category).reduce((s,t)=>s+Number(t.amount),0);
}
function financialHealth(){
  const mt = monthTx(0);
  const inc = totalIncome(mt), exp = totalExpenses(mt);
  const savingsRate = inc>0 ? Math.max(0,(inc-exp)/inc) : 0;
  const budgetTotal = state.budgets.reduce((s,b)=>s+Number(b.amount),0);
  const budgetSpent = state.budgets.reduce((s,b)=>s+categorySpent(b.category, mt),0);
  const budgetUsage = budgetTotal>0 ? Math.min(1, budgetSpent/budgetTotal) : 0.5;
  const expenseRatio = inc>0 ? Math.min(1, exp/inc) : 1;
  const emergencyGoal = state.goals.find(g=>/emergency/i.test(g.name));
  const emergencyScore = emergencyGoal ? Math.min(1, emergencyGoal.current/Math.max(1,emergencyGoal.target)) : 0.4;
  const overdueBills = state.bills.filter(b=>b.status==="Overdue").length;
  const billsScore = Math.max(0, 1 - overdueBills*0.25);

  const score = Math.round(
    savingsRate*35 + (1-budgetUsage)*20 + (1-expenseRatio)*20 + emergencyScore*15 + billsScore*10
  );
  const clamped = Math.max(0, Math.min(100, score));
  let label = "Needs attention";
  if(clamped>=85) label="Excellent"; else if(clamped>=70) label="Good"; else if(clamped>=50) label="Fair";
  return {score:clamped, label, savingsRate, budgetUsage, expenseRatio};
}

function generateInsights(){
  const insights = [];
  const mt = monthTx(0), lastMt = monthTx(-1);
  const inc = totalIncome(mt), exp = totalExpenses(mt);
  const lastExp = totalExpenses(lastMt);

  if(lastExp>0){
    const diff = ((exp-lastExp)/lastExp)*100;
    if(Math.abs(diff)>=1){
      insights.push({emoji: diff<0?"📉":"📈", text:`Your expenses ${diff<0?"decreased":"increased"} by ${Math.abs(diff).toFixed(0)}% compared with last month.`});
    }
  }
  const byCat = {};
  mt.filter(t=>t.type==="expense").forEach(t=>{ byCat[t.category]=(byCat[t.category]||0)+Number(t.amount); });
  const topCat = Object.entries(byCat).sort((a,b)=>b[1]-a[1])[0];
  if(topCat) insights.push({emoji:"🏷️", text:`You spent the most on ${topCat[0]} this month (${fmt(topCat[1])}).`});

  if(inc>0){
    const rate = ((inc-exp)/inc*100);
    insights.push({emoji:"💰", text:`You are saving ${Math.max(0,rate).toFixed(0)}% of your income this month.`});
  }
  const rentTx = mt.filter(t=>t.category==="Rent").reduce((s,t)=>s+Number(t.amount),0);
  if(rentTx>0 && inc>0){
    insights.push({emoji:"🏠", text:`Your rent represents ${((rentTx/inc)*100).toFixed(0)}% of your monthly income.`});
  }
  const activeGoal = state.goals.find(g=>g.kind==="goal" && g.current<g.target);
  if(activeGoal){
    const monthsLeft = requiredMonths(activeGoal);
    if(monthsLeft) insights.push({emoji:"🎯", text:`At your current pace, you can reach "${activeGoal.name}" in about ${monthsLeft} month${monthsLeft===1?"":"s"}.`});
  }
  if(insights.length===0){
    insights.push({emoji:"✨", text:"Add a few transactions to unlock personalized insights."});
  }
  return insights;
}

function requiredMonths(goal){
  const now = new Date(), target = new Date(goal.targetDate+"T00:00:00");
  let months = (target.getFullYear()-now.getFullYear())*12 + (target.getMonth()-now.getMonth());
  months = Math.max(1, months);
  return months;
}
function requiredMonthlySaving(goal){
  const months = requiredMonths(goal);
  const remaining = Math.max(0, goal.target - goal.current);
  return remaining / months;
}

function generateNotifications(){
  const list = [];
  const mt = monthTx(0);
  state.budgets.forEach(b=>{
    const spent = categorySpent(b.category, mt);
    const pct = b.amount>0 ? spent/b.amount : 0;
    if(pct>=1) list.push({emoji:"🚨", text:`${b.category} budget exceeded — ${fmt(spent)} of ${fmt(b.amount)}.`});
    else if(pct>=0.85) list.push({emoji:"⚠️", text:`${b.category} budget is ${Math.round(pct*100)}% used.`});
  });
  state.bills.forEach(b=>{
    if(b.status==="Overdue") list.push({emoji:"🔔", text:`${b.name} is overdue (${fmt(b.amount)}).`});
    else if(b.status==="Pending"){
      const today = new Date().getDate();
      const daysUntil = b.dueDay - today;
      if(daysUntil>=0 && daysUntil<=3) list.push({emoji:"🔔", text:`${b.name} is due in ${daysUntil} day${daysUntil===1?"":"s"}.`});
    }
  });
  state.goals.filter(g=>g.kind==="goal").forEach(g=>{
    const pct = g.target>0 ? g.current/g.target : 0;
    if(pct>=0.7 && pct<1) list.push({emoji:"🎯", text:`You are ${Math.round(pct*100)}% toward your ${g.name} goal.`});
  });
  const savings = totalIncome(mt)-totalExpenses(mt);
  if(savings>0) list.push({emoji:"💰", text:`You saved ${fmt(savings)} so far this month.`});
  return list;
}

/* ---------------- DOM HELPERS ---------------- */
const $ = (sel,root=document)=>root.querySelector(sel);
const $$ = (sel,root=document)=>Array.from(root.querySelectorAll(sel));
function icons(){ if(window.lucide) lucide.createIcons(); }

function toast(msg){
  const stack = $("#toastStack");
  const t = document.createElement("div");
  t.className="toast";
  t.textContent = msg;
  stack.appendChild(t);
  setTimeout(()=>{ t.style.opacity="0"; t.style.transition="opacity .3s"; setTimeout(()=>t.remove(),300); }, 2400);
}

function openModal(title, bodyHTML, onMount){
  $("#modalTitle").textContent = title;
  $("#modalBody").innerHTML = bodyHTML;
  $("#modalOverlay").classList.add("open");
  if(onMount) onMount($("#modalBody"));
  icons();
}
function closeModal(){ $("#modalOverlay").classList.remove("open"); }

function confirmDialog(text, onOk){
  $("#confirmText").textContent = text;
  $("#confirmOverlay").classList.add("open");
  const okBtn = $("#confirmOk");
  const cancelBtn = $("#confirmCancel");
  function cleanup(){
    $("#confirmOverlay").classList.remove("open");
    okBtn.removeEventListener("click", okHandler);
    cancelBtn.removeEventListener("click", cancelHandler);
  }
  function okHandler(){ cleanup(); onOk(); }
  function cancelHandler(){ cleanup(); }
  okBtn.addEventListener("click", okHandler);
  cancelBtn.addEventListener("click", cancelHandler);
}

function optionsHTML(arr, selected){
  return arr.map(v=>`<option value="${v}" ${v===selected?"selected":""}>${v}</option>`).join("");
}
function accountOptionsHTML(selected){
  return state.accounts.map(a=>`<option value="${a.id}" ${a.id===selected?"selected":""}>${a.name}</option>`).join("");
}
function categoryOptionsHTML(type, selected){
  const list = type==="income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  return list.map(([name,emo])=>`<option value="${name}" ${name===selected?"selected":""}>${emo} ${name}</option>`).join("");
}

/* ---------------- ROUTER ---------------- */
let currentPage = "dashboard";
const PAGE_TITLES = {
  dashboard:"Dashboard", transactions:"Transactions", budget:"Budget", savings:"Savings",
  bills:"Bills", goals:"Goals", reports:"Reports", calendar:"Calendar", settings:"Settings"
};
const renderers = {}; // filled below

function goPage(page){
  currentPage = page;
  $("#pageTitle").textContent = PAGE_TITLES[page] || "MoneyFlow";
  $$(".nav-item").forEach(b=> b.classList.toggle("active", b.dataset.page===page));
  $$(".bn-item[data-page]").forEach(b=> b.classList.toggle("active", b.dataset.page===page));
  closeSheets();
  (renderers[page] || renderers.dashboard)();
  window.scrollTo({top:0});
  icons();
}

function closeSheets(){
  $("#moreOverlay").classList.remove("open");
  $("#quickAddOverlay").classList.remove("open");
  $("#notifOverlay").classList.remove("open");
}

/* ---------------- RENDER: DASHBOARD ---------------- */
renderers.dashboard = function(){
  const body = $("#pageBody");
  const mt = monthTx(0);
  const inc = totalIncome(mt), exp = totalExpenses(mt), sav = inc-exp;
  const rate = inc>0 ? Math.max(0,(sav/inc)*100) : 0;
  const health = financialHealth();
  const hour = new Date().getHours();
  const greet = hour<12 ? "Good morning" : hour<18 ? "Good afternoon" : "Good evening";

  const recent = [...state.transactions].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,6);
  const upcomingBills = state.bills.filter(b=>b.status!=="Paid").sort((a,b)=>a.dueDay-b.dueDay).slice(0,4);
  const activeGoals = state.goals.slice(0,3);

  body.innerHTML = `
    <div class="section-head" style="margin-top:0;">
      <div><h2>${greet} 👋</h2><div class="card-sub">${new Date().toLocaleDateString("en-US",{weekday:"long", month:"long", day:"numeric", year:"numeric"})}</div></div>
    </div>

    <div class="grid grid-4">
      <div class="card"><div class="card-title"><span class="stat-icon" style="background:var(--indigo-dim)"><i data-lucide="wallet" style="color:var(--indigo)"></i></span>Total Balance</div><div class="card-value">${fmt(currentBalance())}</div><div class="card-sub">Across ${state.accounts.length} accounts</div></div>
      <div class="card"><div class="card-title"><span class="stat-icon" style="background:var(--success-dim)"><i data-lucide="trending-up" style="color:var(--success)"></i></span>Total Income</div><div class="card-value up">${fmt(totalIncome(state.transactions))}</div><div class="card-sub">All time</div></div>
      <div class="card"><div class="card-title"><span class="stat-icon" style="background:var(--hanko-dim)"><i data-lucide="trending-down" style="color:var(--hanko)"></i></span>Total Expenses</div><div class="card-value down">${fmt(totalExpenses(state.transactions))}</div><div class="card-sub">All time</div></div>
      <div class="card"><div class="card-title"><span class="stat-icon" style="background:var(--warning-dim)"><i data-lucide="banknote" style="color:var(--warning)"></i></span>Available Money</div><div class="card-value">${fmt(availableMoney())}</div><div class="card-sub">After reserved savings</div></div>
    </div>

    <div class="section-head"><h2>This Month</h2></div>
    <div class="grid grid-4">
      <div class="card"><div class="card-title">Income</div><div class="card-value up">${fmt(inc)}</div></div>
      <div class="card"><div class="card-title">Expenses</div><div class="card-value down">${fmt(exp)}</div></div>
      <div class="card"><div class="card-title">Savings</div><div class="card-value">${fmt(sav)}</div></div>
      <div class="card">
        <div class="card-title">Savings Rate</div>
        <div class="card-value">${rate.toFixed(0)}%</div>
        <div class="progress-track" style="margin-top:8px;"><div class="progress-fill success" style="width:${Math.min(100,rate)}%"></div></div>
      </div>
    </div>

    <div class="two-col" style="margin-top:26px;">
      <div>
        <div class="section-head" style="margin-top:0;"><h2>Recent Transactions</h2><button class="link-btn" id="viewAllTx">View All →</button></div>
        <div class="card">
          ${recent.length? `<div class="tx-list">${recent.map(txRowHTML).join("")}</div>` : emptyStateHTML("No transactions yet.","Start tracking your money by adding your first income or expense.","addFirstTxBtn")}
        </div>
      </div>
      <div>
        <div class="section-head" style="margin-top:0;"><h2>Financial Health</h2></div>
        <div class="card" style="text-align:center;">
          <svg class="health-ring" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="52" fill="none" stroke="var(--paper)" stroke-width="12"/>
            <circle cx="60" cy="60" r="52" fill="none" stroke="var(--indigo)" stroke-width="12"
              stroke-dasharray="${2*Math.PI*52}" stroke-dashoffset="${2*Math.PI*52*(1-health.score/100)}"
              stroke-linecap="round" transform="rotate(-90 60 60)"/>
            <text x="60" y="66" text-anchor="middle" font-size="26" font-weight="700" fill="var(--ink)" font-family="JetBrains Mono">${health.score}</text>
          </svg>
          <div style="font-weight:700; margin-top:6px;">${health.label}</div>
          <div class="card-sub">out of 100</div>
        </div>
        <div class="section-head"><h2>Upcoming Bills</h2></div>
        <div class="card">
          ${upcomingBills.length ? upcomingBills.map(billRowHTML).join("") : `<div class="card-sub">No upcoming bills. 🎉</div>`}
        </div>
      </div>
    </div>

    <div class="section-head"><h2>Smart Insights</h2></div>
    <div class="card">
      ${generateInsights().map(i=>`<div class="insight-item"><span class="emo">${i.emoji}</span><span>${i.text}</span></div>`).join("")}
    </div>

    <div class="section-head"><h2>Savings Goals</h2><button class="link-btn" data-page="goals">View All →</button></div>
    <div class="grid grid-4">
      ${activeGoals.length ? activeGoals.map(goalCardHTML).join("") : `<div class="card card-sub">No goals yet. Create one from the Goals page.</div>`}
    </div>
  `;
  $("#viewAllTx")?.addEventListener("click", ()=>goPage("transactions"));
  $("#addFirstTxBtn")?.addEventListener("click", ()=>openTxModal("expense"));
  $$('[data-page="goals"]').forEach(b=>b.addEventListener("click",()=>goPage("goals")));
  wireTxRowClicks(body);
  icons();
};

function emptyStateHTML(title, sub, btnId, btnLabel){
  return `<div class="empty">
    <div class="hanko">流</div>
    <h3>${title}</h3><p>${sub}</p>
    <button class="btn btn-primary" id="${btnId}"><i data-lucide="plus"></i> ${btnLabel||"Add Transaction"}</button>
  </div>`;
}

function txRowHTML(t){
  const acc = state.accounts.find(a=>a.id===t.account);
  return `<div class="tx-row" data-id="${t.id}" data-kind="tx">
    <div class="tx-icon">${iconFor(t)}</div>
    <div class="tx-main">
      <div class="tx-name">${escapeHTML(t.name)}</div>
      <div class="tx-meta">${t.category} · ${acc?acc.name:"—"}</div>
    </div>
    <div>
      <div class="tx-amt ${t.type==='income'?'up':'down'}">${fmtSigned(t.amount,t.type)}</div>
      <div class="tx-date">${fmtDateShort(t.date)}</div>
    </div>
  </div>`;
}
function billRowHTML(b){
  return `<div class="tx-row" data-id="${b.id}" data-kind="bill">
    <div class="tx-icon">${catIcon(EXPENSE_CATEGORIES,b.category)}</div>
    <div class="tx-main"><div class="tx-name">${escapeHTML(b.name)}</div><div class="tx-meta">Due on ${b.dueDay}${ordinal(b.dueDay)}</div></div>
    <div style="text-align:right;">
      <div class="tx-amt">${fmt(b.amount)}</div>
      <span class="status ${b.status.toLowerCase()}">${b.status}</span>
    </div>
  </div>`;
}
function ordinal(n){
  const s=["th","st","nd","rd"], v=n%100;
  return s[(v-20)%10]||s[v]||s[0];
}
function escapeHTML(s){ return String(s??"").replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

function wireTxRowClicks(root){
  $$('.tx-row[data-kind="tx"]', root).forEach(row=>{
    row.addEventListener("click", ()=>{
      const t = state.transactions.find(x=>x.id===row.dataset.id);
      if(t) openTxModal(t.type, t);
    });
  });
  $$('.tx-row[data-kind="bill"]', root).forEach(row=>{
    row.addEventListener("click", ()=>{
      const b = state.bills.find(x=>x.id===row.dataset.id);
      if(b) openBillModal(b);
    });
  });
}

function goalCardHTML(g){
  const pct = g.target>0 ? Math.min(100, Math.round((g.current/g.target)*100)) : 0;
  return `<div class="card" data-id="${g.id}" data-kind="goal" style="cursor:pointer;">
    <div class="card-title">${g.kind==='goal'?'🎯':'🐷'} ${escapeHTML(g.name)}</div>
    <div class="card-value" style="font-size:18px;">${fmt(g.current)} <span style="color:var(--muted-2); font-weight:500; font-size:13px;">/ ${fmt(g.target)}</span></div>
    <div class="progress-track" style="margin-top:8px;"><div class="progress-fill" style="width:${pct}%"></div></div>
    <div class="card-sub">${pct}% complete</div>
  </div>`;
}

/* ---------------- RENDER: TRANSACTIONS ---------------- */
let txFilters = {q:"", type:"all", category:"all", account:"all", sort:"date-desc"};

renderers.transactions = function(){
  const body = $("#pageBody");
  body.innerHTML = `
    <div class="toolbar">
      <div class="search-box"><i data-lucide="search"></i><input id="txSearch" placeholder="Search transactions..." value="${escapeHTML(txFilters.q)}"></div>
      <select id="txType" class="select-sm"><option value="all">All</option><option value="income">Income</option><option value="expense">Expense</option></select>
      <select id="txCategory" class="select-sm"><option value="all">All Categories</option>${optionsHTML([...new Set([...INCOME_CATEGORIES,...EXPENSE_CATEGORIES].map(c=>c[0])),],"")}</select>
      <select id="txAccount" class="select-sm"><option value="all">All Accounts</option>${accountOptionsHTML("")}</select>
      <select id="txSort" class="select-sm">
        <option value="date-desc">Newest first</option>
        <option value="date-asc">Oldest first</option>
        <option value="amount-desc">Amount: high to low</option>
        <option value="amount-asc">Amount: low to high</option>
      </select>
      <button class="btn btn-primary" id="txAddBtn"><i data-lucide="plus"></i> Add</button>
    </div>
    <div class="card"><div id="txListWrap"></div></div>
  `;
  $("#txType").value = txFilters.type;
  $("#txAccount").value = txFilters.account;
  $("#txSort").value = txFilters.sort;

  function renderList(){
    let list = state.transactions.slice();
    if(txFilters.q){
      const q = txFilters.q.toLowerCase();
      list = list.filter(t=> (t.name||"").toLowerCase().includes(q) || (t.category||"").toLowerCase().includes(q) || (t.notes||"").toLowerCase().includes(q) || String(t.amount).includes(q));
    }
    if(txFilters.type!=="all") list = list.filter(t=>t.type===txFilters.type);
    if(txFilters.category!=="all") list = list.filter(t=>t.category===txFilters.category);
    if(txFilters.account!=="all") list = list.filter(t=>t.account===txFilters.account);
    switch(txFilters.sort){
      case "date-asc": list.sort((a,b)=>a.date.localeCompare(b.date)); break;
      case "amount-desc": list.sort((a,b)=>b.amount-a.amount); break;
      case "amount-asc": list.sort((a,b)=>a.amount-b.amount); break;
      default: list.sort((a,b)=>b.date.localeCompare(a.date));
    }
    const wrap = $("#txListWrap");
    wrap.innerHTML = list.length ? `<div class="tx-list">${list.map(txRowHTML).join("")}</div>` : emptyStateHTML("No transactions found.","Try adjusting your filters, or add a new transaction.","txEmptyAdd");
    $("#txEmptyAdd")?.addEventListener("click",()=>openTxModal("expense"));
    wireTxRowClicks(wrap);
    icons();
  }

  $("#txSearch").addEventListener("input", e=>{ txFilters.q = e.target.value; renderList(); });
  $("#txType").addEventListener("change", e=>{ txFilters.type = e.target.value; renderList(); });
  $("#txCategory").addEventListener("change", e=>{ txFilters.category = e.target.value; renderList(); });
  $("#txAccount").addEventListener("change", e=>{ txFilters.account = e.target.value; renderList(); });
  $("#txSort").addEventListener("change", e=>{ txFilters.sort = e.target.value; renderList(); });
  $("#txAddBtn").addEventListener("click", ()=>openTxModal("expense"));

  renderList();
  icons();
};

/* ---------------- TRANSACTION MODAL ---------------- */
function openTxModal(type, existing){
  const isEdit = !!existing;
  const t = existing || {type, name:"", amount:"", date:todayISO(), category:"", account: state.settings.defaultAccount || (state.accounts[0]?.id||""), paymentMethod:"Cash", notes:"", recurring:false, frequency:"Monthly"};
  openModal(isEdit ? "Edit "+(t.type==="income"?"Income":"Expense") : (t.type==="income"?"Add Income":"Add Expense"), `
    <div class="chip-group" style="margin-bottom:16px;" id="typeChips">
      <button type="button" class="chip ${t.type==='income'?'active':''}" data-type="income">Income</button>
      <button type="button" class="chip ${t.type==='expense'?'active':''}" data-type="expense">Expense</button>
    </div>
    <div class="form-row" id="fName"><label>Name</label><input id="fNameInput" placeholder="e.g. Groceries" value="${escapeHTML(t.name)}"><div class="error-text">Please enter a name.</div></div>
    <div class="form-grid">
      <div class="form-row" id="fAmount"><label>Amount (¥)</label><input id="fAmountInput" type="number" min="1" placeholder="0" value="${t.amount||""}"><div class="error-text">Enter an amount greater than 0.</div></div>
      <div class="form-row" id="fDate"><label>Date</label><input id="fDateInput" type="date" value="${t.date}"><div class="error-text">Enter a valid date.</div></div>
    </div>
    <div class="form-grid">
      <div class="form-row" id="fCategory"><label>Category</label><select id="fCategoryInput">${categoryOptionsHTML(t.type, t.category)}</select><div class="error-text">Select a category.</div></div>
      <div class="form-row"><label>Account</label><select id="fAccountInput">${accountOptionsHTML(t.account)}</select></div>
    </div>
    <div class="form-row" id="paymentMethodRow" style="${t.type==='expense'?'':'display:none'}"><label>Payment Method</label><select id="fPaymentInput">${optionsHTML(PAYMENT_METHODS, t.paymentMethod)}</select></div>
    <div class="form-row"><label>Notes</label><textarea id="fNotesInput" placeholder="Optional notes">${escapeHTML(t.notes||"")}</textarea></div>
    <div class="form-row">
      <label style="display:flex; align-items:center; gap:8px; font-weight:500; color:var(--ink);">
        <input type="checkbox" id="fRecurringInput" style="width:auto;" ${t.recurring?"checked":""}> Recurring transaction
      </label>
    </div>
    <div class="form-row" id="freqRow" style="${t.recurring?"":"display:none"}"><label>Frequency</label><select id="fFrequencyInput">${optionsHTML(FREQUENCIES, t.frequency||"Monthly")}</select></div>
    <div class="modal-actions">
      ${isEdit ? `<button class="btn btn-danger" id="fDelete" style="margin-right:auto;"><i data-lucide="trash-2"></i> Delete</button>`:""}
      <button class="btn btn-ghost" id="fCancel">Cancel</button>
      <button class="btn btn-primary" id="fSave">${isEdit?"Save Changes":"Add"}</button>
    </div>
  `, (root)=>{
    let curType = t.type;
    $$("#typeChips .chip", root).forEach(chip=>{
      chip.addEventListener("click", ()=>{
        curType = chip.dataset.type;
        $$("#typeChips .chip", root).forEach(c=>c.classList.toggle("active", c===chip));
        $("#fCategoryInput", root).innerHTML = categoryOptionsHTML(curType, "");
        $("#paymentMethodRow", root).style.display = curType==="expense" ? "" : "none";
      });
    });
    $("#fRecurringInput", root).addEventListener("change", e=>{
      $("#freqRow", root).style.display = e.target.checked ? "" : "none";
    });
    $("#fCancel", root).addEventListener("click", closeModal);
    $("#fDelete", root)?.addEventListener("click", ()=>{
      confirmDialog("Are you sure you want to delete this transaction?", ()=>{
        state.transactions = state.transactions.filter(x=>x.id!==t.id);
        saveData(); closeModal(); toast("Transaction deleted."); refreshCurrentPage();
      });
    });
    $("#fSave", root).addEventListener("click", ()=>{
      const name = $("#fNameInput", root).value.trim();
      const amount = parseFloat($("#fAmountInput", root).value);
      const date = $("#fDateInput", root).value;
      const category = $("#fCategoryInput", root).value;
      let ok = true;
      toggleFieldError($("#fName",root), !name); if(!name) ok=false;
      toggleFieldError($("#fAmount",root), !(amount>0)); if(!(amount>0)) ok=false;
      toggleFieldError($("#fDate",root), !date); if(!date) ok=false;
      toggleFieldError($("#fCategory",root), !category); if(!category) ok=false;
      if(!ok) return;

      const record = {
        id: t.id || uid(),
        type: curType, name, amount, date, category,
        account: $("#fAccountInput", root).value,
        paymentMethod: $("#fPaymentInput", root)?.value || "Cash",
        notes: $("#fNotesInput", root).value.trim(),
        recurring: $("#fRecurringInput", root).checked,
        frequency: $("#fRecurringInput", root).checked ? $("#fFrequencyInput", root).value : null
      };
      if(isEdit){
        const idx = state.transactions.findIndex(x=>x.id===t.id);
        state.transactions[idx] = record;
        toast("Transaction updated.");
      } else {
        state.transactions.push(record);
        toast(curType==="income" ? "Income added successfully." : "Expense added successfully.");
      }
      saveData();
      closeModal();
      refreshCurrentPage();
    });
  });
}
function toggleFieldError(rowEl, hasError){
  if(!rowEl) return;
  rowEl.classList.toggle("field-error", !!hasError);
}

/* ---------------- RENDER: BUDGET ---------------- */
renderers.budget = function(){
  const body = $("#pageBody");
  const mt = monthTx(0);
  const totalBudget = state.budgets.reduce((s,b)=>s+Number(b.amount),0);
  const totalSpent = state.budgets.reduce((s,b)=>s+categorySpent(b.category, mt),0);

  body.innerHTML = `
    <div class="grid grid-4">
      <div class="card"><div class="card-title">Total Budget</div><div class="card-value">${fmt(totalBudget)}</div></div>
      <div class="card"><div class="card-title">Spent So Far</div><div class="card-value down">${fmt(totalSpent)}</div></div>
      <div class="card"><div class="card-title">Remaining</div><div class="card-value up">${fmt(Math.max(0,totalBudget-totalSpent))}</div></div>
      <div class="card"><div class="card-title">Categories</div><div class="card-value">${state.budgets.length}</div></div>
    </div>
    <div class="section-head"><h2>Monthly Budgets</h2><button class="btn btn-primary btn-sm" id="addBudgetBtn"><i data-lucide="plus"></i> Add Budget</button></div>
    <div class="grid grid-4" id="budgetGrid"></div>
  `;
  const grid = $("#budgetGrid");
  if(!state.budgets.length){
    grid.innerHTML = `<div class="card" style="grid-column:1/-1;">${emptyStateHTML("No budgets yet.","Set a monthly budget for a category to start tracking.","budgetEmptyAdd","Add Budget")}</div>`;
    $("#budgetEmptyAdd").addEventListener("click", openBudgetModal);
  } else {
    grid.innerHTML = state.budgets.map(b=>{
      const spent = categorySpent(b.category, mt);
      const pct = b.amount>0 ? Math.round((spent/b.amount)*100) : 0;
      const status = pct>=100 ? "exceeded" : pct>=85 ? "warning" : "safe";
      const fillClass = pct>=100 ? "danger" : pct>=85 ? "warn" : "success";
      return `<div class="card" data-id="${b.id}" style="cursor:pointer;">
        <div class="card-title">${catIcon(EXPENSE_CATEGORIES,b.category)} ${b.category} <span class="status ${status}" style="margin-left:auto;">${status}</span></div>
        <div class="card-value" style="font-size:18px;">${fmt(spent)} <span style="color:var(--muted-2); font-weight:500; font-size:13px;">/ ${fmt(b.amount)}</span></div>
        <div class="progress-track" style="margin-top:8px;"><div class="progress-fill ${fillClass}" style="width:${Math.min(100,pct)}%"></div></div>
        <div class="card-sub">${pct}%${pct>=100?" — ⚠ Budget exceeded":""}</div>
      </div>`;
    }).join("");
    $$("#budgetGrid .card").forEach(card=>{
      card.addEventListener("click", ()=>{
        const b = state.budgets.find(x=>x.id===card.dataset.id);
        openBudgetModal(b);
      });
    });
  }
  $("#addBudgetBtn").addEventListener("click", ()=>openBudgetModal());
  icons();
};

function openBudgetModal(existing){
  const isEdit = !!existing;
  const usedCats = state.budgets.filter(b=>!existing || b.id!==existing.id).map(b=>b.category);
  const available = EXPENSE_CATEGORIES.filter(c=>!usedCats.includes(c[0]));
  openModal(isEdit?"Edit Budget":"Add Budget", `
    <div class="form-row" id="bCategory"><label>Category</label><select id="bCategoryInput">${available.map(([n,e])=>`<option value="${n}" ${existing&&existing.category===n?"selected":""}>${e} ${n}</option>`).join("")}</select></div>
    <div class="form-row" id="bAmount"><label>Monthly Budget (¥)</label><input id="bAmountInput" type="number" min="1" value="${existing?existing.amount:""}" placeholder="30000"><div class="error-text">Enter an amount greater than 0.</div></div>
    <div class="modal-actions">
      ${isEdit?`<button class="btn btn-danger" id="bDelete" style="margin-right:auto;"><i data-lucide="trash-2"></i> Delete</button>`:""}
      <button class="btn btn-ghost" id="bCancel">Cancel</button>
      <button class="btn btn-primary" id="bSave">${isEdit?"Save Changes":"Add Budget"}</button>
    </div>
  `, root=>{
    $("#bCancel",root).addEventListener("click", closeModal);
    $("#bDelete",root)?.addEventListener("click", ()=>{
      confirmDialog("Delete this budget?", ()=>{
        state.budgets = state.budgets.filter(x=>x.id!==existing.id);
        saveData(); closeModal(); toast("Budget deleted."); refreshCurrentPage();
      });
    });
    $("#bSave",root).addEventListener("click", ()=>{
      const amount = parseFloat($("#bAmountInput",root).value);
      const category = $("#bCategoryInput",root).value;
      if(!(amount>0)){ toggleFieldError($("#bAmount",root), true); return; }
      if(isEdit){
        existing.amount = amount; existing.category = category;
        toast("Budget saved.");
      } else {
        state.budgets.push({id:uid(), category, amount});
        toast("Budget saved.");
      }
      saveData(); closeModal(); refreshCurrentPage();
    });
  });
}

/* ---------------- RENDER: SAVINGS & GOALS (shared) ---------------- */
function renderGoalsPage(kind){
  const body = $("#pageBody");
  const items = state.goals.filter(g=>g.kind===kind);
  const totalSaved = items.reduce((s,g)=>s+Number(g.current),0);
  const totalTarget = items.reduce((s,g)=>s+Number(g.target),0);
  const mt = monthTx(0);
  const monthlySavings = totalIncome(mt)-totalExpenses(mt);
  const overallRate = totalIncome(mt)>0 ? Math.max(0,(monthlySavings/totalIncome(mt))*100) : 0;

  body.innerHTML = `
    <div class="grid grid-4">
      <div class="card"><div class="card-title">Total ${kind==='savings'?'Savings':'Goals Progress'}</div><div class="card-value">${fmt(totalSaved)}</div></div>
      <div class="card"><div class="card-title">Target</div><div class="card-value">${fmt(totalTarget)}</div></div>
      <div class="card"><div class="card-title">Monthly Savings</div><div class="card-value ${monthlySavings>=0?'up':'down'}">${fmt(monthlySavings)}</div></div>
      <div class="card"><div class="card-title">Savings Rate</div><div class="card-value">${overallRate.toFixed(0)}%</div></div>
    </div>
    <div class="section-head"><h2>${kind==='savings'?'Savings Buckets':'Financial Goals'}</h2><button class="btn btn-primary btn-sm" id="addGoalBtn"><i data-lucide="plus"></i> ${kind==='savings'?'New Bucket':'New Goal'}</button></div>
    <div class="grid grid-4" id="goalsGrid"></div>
  `;
  const grid = $("#goalsGrid");
  if(!items.length){
    grid.innerHTML = `<div class="card" style="grid-column:1/-1;">${emptyStateHTML(`No ${kind==='savings'?'savings buckets':'goals'} yet.`, "Create one to start tracking your progress.", "goalsEmptyAdd", kind==='savings'?'New Bucket':'New Goal')}</div>`;
    $("#goalsEmptyAdd").addEventListener("click", ()=>openGoalModal(kind));
  } else {
    grid.innerHTML = items.map(g=>{
      const pct = g.target>0 ? Math.min(100, Math.round((g.current/g.target)*100)) : 0;
      const extra = kind==="goal" ? `<div class="card-sub">Need ${fmt(requiredMonthlySaving(g))}/mo by ${fmtDate(g.targetDate)}</div>` : `<div class="card-sub">Target date: ${fmtDate(g.targetDate)}</div>`;
      return `<div class="card" data-id="${g.id}" style="cursor:pointer;">
        <div class="card-title">${kind==='goal'?'🎯':'🐷'} ${escapeHTML(g.name)}</div>
        <div class="card-value" style="font-size:18px;">${fmt(g.current)} <span style="color:var(--muted-2); font-weight:500; font-size:13px;">/ ${fmt(g.target)}</span></div>
        <div class="progress-track" style="margin-top:8px;"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div class="card-sub">${pct}% complete</div>
        ${extra}
      </div>`;
    }).join("");
    $$("#goalsGrid .card").forEach(card=>{
      card.addEventListener("click", ()=>{
        const g = state.goals.find(x=>x.id===card.dataset.id);
        openGoalModal(kind, g);
      });
    });
  }
  $("#addGoalBtn").addEventListener("click", ()=>openGoalModal(kind));
  icons();
}
renderers.savings = ()=>renderGoalsPage("savings");
renderers.goals = ()=>renderGoalsPage("goal");

function openGoalModal(kind, existing){
  const isEdit = !!existing;
  const g = existing || {name:"", target:"", current:0, targetDate:"", notes:""};
  openModal(isEdit?`Edit ${kind==='savings'?'Bucket':'Goal'}`:`New ${kind==='savings'?'Bucket':'Goal'}`, `
    <div class="form-row" id="gName"><label>${kind==='savings'?'Bucket':'Goal'} Name</label><input id="gNameInput" placeholder="e.g. ${kind==='savings'?'Emergency Fund':'New MacBook'}" value="${escapeHTML(g.name)}"><div class="error-text">Please enter a name.</div></div>
    <div class="form-grid">
      <div class="form-row" id="gTarget"><label>Target Amount (¥)</label><input id="gTargetInput" type="number" min="1" value="${g.target||""}"><div class="error-text">Enter an amount greater than 0.</div></div>
      <div class="form-row"><label>Current Amount (¥)</label><input id="gCurrentInput" type="number" min="0" value="${g.current||0}"></div>
    </div>
    <div class="form-row" id="gDate"><label>Target Date</label><input id="gDateInput" type="date" value="${g.targetDate||""}"><div class="error-text">Enter a valid date.</div></div>
    <div class="form-row"><label>Notes</label><textarea id="gNotesInput">${escapeHTML(g.notes||"")}</textarea></div>
    ${isEdit ? `
    <div class="form-row">
      <label>Adjust Balance</label>
      <div style="display:flex; gap:8px;">
        <input id="gAdjustInput" type="number" min="1" placeholder="Amount">
        <button class="btn btn-ghost btn-sm" id="gAddMoney" type="button">+ Add</button>
        <button class="btn btn-ghost btn-sm" id="gWithdraw" type="button">− Withdraw</button>
      </div>
    </div>` : ""}
    <div class="modal-actions">
      ${isEdit?`<button class="btn btn-danger" id="gDelete" style="margin-right:auto;"><i data-lucide="trash-2"></i> Delete</button>`:""}
      <button class="btn btn-ghost" id="gCancel">Cancel</button>
      <button class="btn btn-primary" id="gSave">${isEdit?"Save Changes":"Create"}</button>
    </div>
  `, root=>{
    $("#gCancel",root).addEventListener("click", closeModal);
    $("#gDelete",root)?.addEventListener("click", ()=>{
      confirmDialog(`Delete this ${kind==='savings'?'bucket':'goal'}?`, ()=>{
        state.goals = state.goals.filter(x=>x.id!==g.id);
        saveData(); closeModal(); toast("Deleted."); refreshCurrentPage();
      });
    });
    $("#gAddMoney",root)?.addEventListener("click", ()=>{
      const amt = parseFloat($("#gAdjustInput",root).value);
      if(amt>0){ g.current = Number(g.current)+amt; $("#gCurrentInput",root).value = g.current; saveData(); toast("Balance updated."); }
    });
    $("#gWithdraw",root)?.addEventListener("click", ()=>{
      const amt = parseFloat($("#gAdjustInput",root).value);
      if(amt>0){ g.current = Math.max(0, Number(g.current)-amt); $("#gCurrentInput",root).value = g.current; saveData(); toast("Balance updated."); }
    });
    $("#gSave",root).addEventListener("click", ()=>{
      const name = $("#gNameInput",root).value.trim();
      const target = parseFloat($("#gTargetInput",root).value);
      const current = parseFloat($("#gCurrentInput",root).value)||0;
      const targetDate = $("#gDateInput",root).value;
      let ok = true;
      toggleFieldError($("#gName",root), !name); if(!name) ok=false;
      toggleFieldError($("#gTarget",root), !(target>0)); if(!(target>0)) ok=false;
      toggleFieldError($("#gDate",root), !targetDate); if(!targetDate) ok=false;
      if(!ok) return;
      const notes = $("#gNotesInput",root).value.trim();
      if(isEdit){
        Object.assign(g, {name, target, current, targetDate, notes});
        toast("Saved.");
      } else {
        state.goals.push({id:uid(), kind, name, target, current, targetDate, notes});
        toast("Created.");
      }
      saveData(); closeModal(); refreshCurrentPage();
    });
  });
}

/* ---------------- RENDER: BILLS ---------------- */
renderers.bills = function(){
  const body = $("#pageBody");
  const totalDue = state.bills.filter(b=>b.status!=="Paid").reduce((s,b)=>s+Number(b.amount),0);
  const overdue = state.bills.filter(b=>b.status==="Overdue").length;

  body.innerHTML = `
    <div class="grid grid-4">
      <div class="card"><div class="card-title">Total Bills</div><div class="card-value">${state.bills.length}</div></div>
      <div class="card"><div class="card-title">Due (Unpaid)</div><div class="card-value down">${fmt(totalDue)}</div></div>
      <div class="card"><div class="card-title">Overdue</div><div class="card-value" style="color:var(--hanko)">${overdue}</div></div>
      <div class="card"><div class="card-title">Paid</div><div class="card-value up">${state.bills.filter(b=>b.status==="Paid").length}</div></div>
    </div>
    <div class="section-head"><h2>Bills</h2><button class="btn btn-primary btn-sm" id="addBillBtn"><i data-lucide="plus"></i> Add Bill</button></div>
    <div class="card"><div id="billsList"></div></div>
  `;
  const list = $("#billsList");
  const sorted = [...state.bills].sort((a,b)=>a.dueDay-b.dueDay);
  list.innerHTML = sorted.length ? `<div class="tx-list">${sorted.map(b=>`
    <div class="tx-row" data-id="${b.id}">
      <div class="tx-icon">${catIcon(EXPENSE_CATEGORIES,b.category)}</div>
      <div class="tx-main"><div class="tx-name">${escapeHTML(b.name)}</div><div class="tx-meta">${b.frequency||"One-time"} · Due ${b.dueDay}${ordinal(b.dueDay)}</div></div>
      <div style="text-align:right; display:flex; align-items:center; gap:10px;">
        <div><div class="tx-amt">${fmt(b.amount)}</div><span class="status ${b.status.toLowerCase()}">${b.status}</span></div>
      </div>
    </div>`).join("")}</div>` : emptyStateHTML("No bills yet.","Track rent, subscriptions and other recurring bills here.","billsEmptyAdd","Add Bill");
  $("#billsEmptyAdd")?.addEventListener("click", ()=>openBillModal());
  $$("#billsList .tx-row").forEach(row=>{
    row.addEventListener("click", ()=>{
      const b = state.bills.find(x=>x.id===row.dataset.id);
      openBillModal(b);
    });
  });
  $("#addBillBtn").addEventListener("click", ()=>openBillModal());
  icons();
};

function openBillModal(existing){
  const isEdit = !!existing;
  const b = existing || {name:"", amount:"", dueDay:1, category:"Rent", account:state.settings.defaultAccount||state.accounts[0]?.id, recurring:true, frequency:"Monthly", status:"Pending"};
  openModal(isEdit?"Edit Bill":"Add Bill", `
    <div class="form-row" id="biName"><label>Bill Name</label><input id="biNameInput" value="${escapeHTML(b.name)}" placeholder="e.g. Rent"><div class="error-text">Please enter a name.</div></div>
    <div class="form-grid">
      <div class="form-row" id="biAmount"><label>Amount (¥)</label><input id="biAmountInput" type="number" min="1" value="${b.amount||""}"><div class="error-text">Enter an amount greater than 0.</div></div>
      <div class="form-row" id="biDue"><label>Due Day (1–31)</label><input id="biDueInput" type="number" min="1" max="31" value="${b.dueDay}"><div class="error-text">Enter a day between 1 and 31.</div></div>
    </div>
    <div class="form-grid">
      <div class="form-row"><label>Category</label><select id="biCategoryInput">${categoryOptionsHTML("expense", b.category)}</select></div>
      <div class="form-row"><label>Account</label><select id="biAccountInput">${accountOptionsHTML(b.account)}</select></div>
    </div>
    <div class="form-grid">
      <div class="form-row"><label>Frequency</label><select id="biFrequencyInput">${optionsHTML(FREQUENCIES, b.frequency)}</select></div>
      <div class="form-row"><label>Status</label><select id="biStatusInput">${optionsHTML(["Pending","Paid","Overdue"], b.status)}</select></div>
    </div>
    <div class="modal-actions">
      ${isEdit?`<button class="btn btn-danger" id="biDelete" style="margin-right:auto;"><i data-lucide="trash-2"></i> Delete</button>`:""}
      <button class="btn btn-ghost" id="biCancel">Cancel</button>
      ${isEdit?`<button class="btn btn-ghost" id="biMarkPaid">Mark Paid</button>`:""}
      <button class="btn btn-primary" id="biSave">${isEdit?"Save Changes":"Add Bill"}</button>
    </div>
  `, root=>{
    $("#biCancel",root).addEventListener("click", closeModal);
    $("#biDelete",root)?.addEventListener("click", ()=>{
      confirmDialog("Delete this bill?", ()=>{
        state.bills = state.bills.filter(x=>x.id!==b.id);
        saveData(); closeModal(); toast("Bill deleted."); refreshCurrentPage();
      });
    });
    $("#biMarkPaid",root)?.addEventListener("click", ()=>{
      b.status = "Paid";
      state.transactions.push({
        id:uid(), type:"expense", name:b.name, amount:Number($("#biAmountInput",root).value)||b.amount,
        date:todayISO(), category:b.category, account:$("#biAccountInput",root).value, paymentMethod:"Bank", notes:"Bill payment", recurring:false, frequency:null
      });
      saveData(); closeModal(); toast("Bill marked as paid."); refreshCurrentPage();
    });
    $("#biSave",root).addEventListener("click", ()=>{
      const name = $("#biNameInput",root).value.trim();
      const amount = parseFloat($("#biAmountInput",root).value);
      const dueDay = parseInt($("#biDueInput",root).value,10);
      let ok = true;
      toggleFieldError($("#biName",root), !name); if(!name) ok=false;
      toggleFieldError($("#biAmount",root), !(amount>0)); if(!(amount>0)) ok=false;
      toggleFieldError($("#biDue",root), !(dueDay>=1 && dueDay<=31)); if(!(dueDay>=1&&dueDay<=31)) ok=false;
      if(!ok) return;
      const record = {
        id: b.id || uid(), name, amount, dueDay,
        category: $("#biCategoryInput",root).value,
        account: $("#biAccountInput",root).value,
        recurring: true,
        frequency: $("#biFrequencyInput",root).value,
        status: $("#biStatusInput",root).value
      };
      if(isEdit){
        const idx = state.bills.findIndex(x=>x.id===b.id);
        state.bills[idx] = record;
      } else {
        state.bills.push(record);
      }
      saveData(); closeModal(); toast("Bill saved."); refreshCurrentPage();
    });
  });
}

/* ---------------- RENDER: ACCOUNTS embedded in Settings & used for transfer ---------------- */
function openTransferModal(){
  if(state.accounts.length<2){ toast("Add at least two accounts to transfer money."); return; }
  openModal("Transfer Money", `
    <div class="form-grid">
      <div class="form-row"><label>From Account</label><select id="trFrom">${accountOptionsHTML(state.accounts[0].id)}</select></div>
      <div class="form-row"><label>To Account</label><select id="trTo">${accountOptionsHTML(state.accounts[1].id)}</select></div>
    </div>
    <div class="form-row" id="trAmount"><label>Amount (¥)</label><input id="trAmountInput" type="number" min="1" placeholder="0"><div class="error-text">Enter an amount greater than 0.</div></div>
    <div class="form-row" id="trFromTo"><div class="error-text">From and To accounts must be different.</div></div>
    <div class="form-row"><label>Notes</label><textarea id="trNotesInput" placeholder="Optional"></textarea></div>
    <div class="modal-actions">
      <button class="btn btn-ghost" id="trCancel">Cancel</button>
      <button class="btn btn-primary" id="trSave">Transfer</button>
    </div>
  `, root=>{
    $("#trCancel",root).addEventListener("click", closeModal);
    $("#trSave",root).addEventListener("click", ()=>{
      const from = $("#trFrom",root).value, to = $("#trTo",root).value;
      const amount = parseFloat($("#trAmountInput",root).value);
      let ok = true;
      toggleFieldError($("#trAmount",root), !(amount>0)); if(!(amount>0)) ok=false;
      toggleFieldError($("#trFromTo",root), from===to); if(from===to) ok=false;
      if(!ok) return;
      state.transfers.push({id:uid(), from, to, amount, date:todayISO(), notes:$("#trNotesInput",root).value.trim()});
      recomputeAccountBalances();
      saveData(); closeModal(); toast("Transfer completed."); refreshCurrentPage();
    });
  });
}

/* ---------------- RENDER: REPORTS ---------------- */
let reportRange = "this-month";
let charts = {};
function destroyCharts(){ Object.values(charts).forEach(c=>c && c.destroy()); charts = {}; }

function rangeTransactions(range){
  const now = new Date();
  let start, end;
  switch(range){
    case "last-month": start = new Date(now.getFullYear(), now.getMonth()-1, 1); end = new Date(now.getFullYear(), now.getMonth(), 0); break;
    case "last-3": start = new Date(now.getFullYear(), now.getMonth()-2, 1); end = new Date(now.getFullYear(), now.getMonth()+1, 0); break;
    case "last-6": start = new Date(now.getFullYear(), now.getMonth()-5, 1); end = new Date(now.getFullYear(), now.getMonth()+1, 0); break;
    case "this-year": start = new Date(now.getFullYear(),0,1); end = new Date(now.getFullYear(),11,31); break;
    default: start = new Date(now.getFullYear(), now.getMonth(), 1); end = new Date(now.getFullYear(), now.getMonth()+1, 0);
  }
  return state.transactions.filter(t=>{
    const d = new Date(t.date+"T00:00:00");
    return d>=start && d<=end;
  });
}

renderers.reports = function(){
  const body = $("#pageBody");
  body.innerHTML = `
    <div class="pill-row" id="rangeRow">
      ${[["this-month","This Month"],["last-month","Last Month"],["last-3","Last 3 Months"],["last-6","Last 6 Months"],["this-year","This Year"]]
        .map(([v,l])=>`<button class="pill ${reportRange===v?'active':''}" data-range="${v}">${l}</button>`).join("")}
    </div>

    <div class="grid grid-4">
      <div class="card"><div class="card-title">Top Category</div><div id="topCat" class="card-value" style="font-size:18px;">—</div></div>
      <div class="card"><div class="card-title">Avg Daily Spending</div><div id="avgDaily" class="card-value" style="font-size:18px;">—</div></div>
      <div class="card"><div class="card-title">Highest Expense</div><div id="highExp" class="card-value" style="font-size:18px;">—</div></div>
      <div class="card"><div class="card-title">Lowest Expense</div><div id="lowExp" class="card-value" style="font-size:18px;">—</div></div>
    </div>

    <div class="two-col" style="margin-top:20px;">
      <div class="card"><div class="card-title">Income vs Expenses</div><div class="chart-box"><canvas id="chartIncomeExpense"></canvas></div></div>
      <div class="card"><div class="card-title">Expense Breakdown</div><div class="chart-box"><canvas id="chartBreakdown"></canvas></div></div>
    </div>
    <div class="two-col" style="margin-top:16px;">
      <div class="card"><div class="card-title">Monthly Spending Trend</div><div class="chart-box"><canvas id="chartTrend"></canvas></div></div>
      <div class="card"><div class="card-title">Savings Growth</div><div class="chart-box"><canvas id="chartSavings"></canvas></div></div>
    </div>
    <div class="card" style="margin-top:16px;"><div class="card-title">Category Spending</div><div class="chart-box"><canvas id="chartCategory"></canvas></div></div>
  `;
  $$("#rangeRow .pill").forEach(p=>p.addEventListener("click", ()=>{ reportRange = p.dataset.range; renderers.reports(); }));
  buildReportCharts();
  icons();
};

function chartColors(){
  const style = getComputedStyle(document.body);
  return {
    ink: style.getPropertyValue("--ink").trim(),
    muted: style.getPropertyValue("--muted").trim(),
    border: style.getPropertyValue("--border").trim(),
    indigo: style.getPropertyValue("--indigo").trim(),
    hanko: style.getPropertyValue("--hanko").trim(),
    success: style.getPropertyValue("--success").trim(),
    warning: style.getPropertyValue("--warning").trim(),
  };
}

function buildReportCharts(){
  destroyCharts();
  if(typeof Chart === "undefined") return; // offline fallback: skip charts gracefully
  const c = chartColors();
  const list = rangeTransactions(reportRange);
  const inc = totalIncome(list), exp = totalExpenses(list);

  const expByCat = {};
  list.filter(t=>t.type==="expense").forEach(t=>{ expByCat[t.category]=(expByCat[t.category]||0)+Number(t.amount); });
  const sortedCats = Object.entries(expByCat).sort((a,b)=>b[1]-a[1]);

  $("#topCat").textContent = sortedCats[0] ? `${sortedCats[0][0]} (${fmt(sortedCats[0][1])})` : "—";
  const expenseList = list.filter(t=>t.type==="expense");
  const days = new Set(list.map(t=>t.date)).size || 1;
  $("#avgDaily").textContent = fmt(exp/days);
  $("#highExp").textContent = expenseList.length ? fmt(Math.max(...expenseList.map(t=>t.amount))) : "—";
  $("#lowExp").textContent = expenseList.length ? fmt(Math.min(...expenseList.map(t=>t.amount))) : "—";

  Chart.defaults.color = c.muted;
  Chart.defaults.borderColor = c.border;
  Chart.defaults.font.family = "Inter";

  charts.ie = new Chart($("#chartIncomeExpense"), {
    type:"bar",
    data:{ labels:["Income","Expenses"], datasets:[{ data:[inc,exp], backgroundColor:[c.success, c.hanko], borderRadius:6 }]},
    options:{ plugins:{legend:{display:false}}, scales:{y:{beginAtZero:true}}, responsive:true, maintainAspectRatio:false }
  });

  charts.breakdown = new Chart($("#chartBreakdown"), {
    type:"doughnut",
    data:{ labels:sortedCats.map(x=>x[0]), datasets:[{ data:sortedCats.map(x=>x[1]), backgroundColor:sortedCats.map((_,i)=>palette(i)) }]},
    options:{ plugins:{legend:{position:"bottom", labels:{boxWidth:10,font:{size:10}}}}, responsive:true, maintainAspectRatio:false }
  });

  const trendMonths = [];
  for(let i=5;i>=0;i--){
    const now = new Date(); const d = new Date(now.getFullYear(), now.getMonth()-i, 1);
    const label = d.toLocaleDateString("en-US",{month:"short"});
    const mtx = state.transactions.filter(t=>{
      const td = new Date(t.date+"T00:00:00");
      return td.getFullYear()===d.getFullYear() && td.getMonth()===d.getMonth() && t.type==="expense";
    });
    trendMonths.push({label, value: totalExpenses(mtx)});
  }
  charts.trend = new Chart($("#chartTrend"), {
    type:"line",
    data:{ labels:trendMonths.map(m=>m.label), datasets:[{ data:trendMonths.map(m=>m.value), borderColor:c.hanko, backgroundColor:c.hanko+"22", fill:true, tension:.35 }]},
    options:{ plugins:{legend:{display:false}}, responsive:true, maintainAspectRatio:false }
  });

  let running = Number(state.settings.startingBalance||0);
  const savingsTrend = [];
  for(let i=5;i>=0;i--){
    const now = new Date(); const d = new Date(now.getFullYear(), now.getMonth()-i, 1);
    const label = d.toLocaleDateString("en-US",{month:"short"});
    const mtx = state.transactions.filter(t=>{
      const td = new Date(t.date+"T00:00:00");
      return td.getFullYear()===d.getFullYear() && td.getMonth()===d.getMonth();
    });
    running += totalIncome(mtx)-totalExpenses(mtx);
    savingsTrend.push({label, value: running});
  }
  charts.savings = new Chart($("#chartSavings"), {
    type:"line",
    data:{ labels:savingsTrend.map(m=>m.label), datasets:[{ data:savingsTrend.map(m=>m.value), borderColor:c.indigo, backgroundColor:c.indigo+"22", fill:true, tension:.35 }]},
    options:{ plugins:{legend:{display:false}}, responsive:true, maintainAspectRatio:false }
  });

  charts.category = new Chart($("#chartCategory"), {
    type:"bar",
    data:{ labels:sortedCats.map(x=>x[0]), datasets:[{ data:sortedCats.map(x=>x[1]), backgroundColor:c.indigo, borderRadius:6 }]},
    options:{ indexAxis:"y", plugins:{legend:{display:false}}, responsive:true, maintainAspectRatio:false }
  });
}
function palette(i){
  const colors = ["#2D5C8A","#B34438","#3F7D58","#C98A2D","#7C5CBF","#3C8DA3","#A0616A","#5C7C4A"];
  return colors[i % colors.length];
}

/* ---------------- RENDER: CALENDAR ---------------- */
let calCursor = new Date();
renderers.calendar = function(){
  const body = $("#pageBody");
  const y = calCursor.getFullYear(), m = calCursor.getMonth();
  const first = new Date(y,m,1);
  const startDow = first.getDay();
  const daysInMonth = new Date(y,m+1,0).getDate();
  const prevDays = new Date(y,m,0).getDate();

  const cells = [];
  for(let i=startDow-1;i>=0;i--) cells.push({day:prevDays-i, muted:true});
  for(let d=1;d<=daysInMonth;d++) cells.push({day:d, muted:false, date:new Date(y,m,d)});
  while(cells.length % 7 !== 0) cells.push({day:cells.length, muted:true});

  const todayStr = todayISO();

  body.innerHTML = `
    <div class="toolbar">
      <button class="icon-btn" id="calPrev"><i data-lucide="chevron-left"></i></button>
      <h2 style="min-width:160px; text-align:center;">${first.toLocaleDateString("en-US",{month:"long", year:"numeric"})}</h2>
      <button class="icon-btn" id="calNext"><i data-lucide="chevron-right"></i></button>
      <button class="btn btn-ghost btn-sm" id="calToday" style="margin-left:auto;">Today</button>
    </div>
    <div class="card">
      <div class="cal-grid">
        ${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=>`<div class="cal-dow">${d}</div>`).join("")}
        ${cells.map(c=>{
          if(c.muted) return `<div class="cal-cell muted"><div class="d">${c.day}</div></div>`;
          const iso = c.date.toISOString().slice(0,10);
          const dayTx = state.transactions.filter(t=>t.date===iso);
          const dayBills = state.bills.filter(b=>b.dueDay===c.day);
          const isToday = iso===todayStr;
          const dots = [];
          if(dayTx.some(t=>t.type==="income")) dots.push("var(--success)");
          if(dayTx.some(t=>t.type==="expense")) dots.push("var(--hanko)");
          if(dayBills.length) dots.push("var(--warning)");
          return `<div class="cal-cell ${isToday?'today':''}" data-date="${iso}">
            <div class="d">${c.day}</div>
            <div class="cal-dots">${dots.slice(0,3).map(color=>`<span class="cal-dot" style="background:${color}"></span>`).join("")}</div>
          </div>`;
        }).join("")}
      </div>
    </div>
    <div class="section-head"><h2 id="calSelTitle">Select a date</h2></div>
    <div class="card" id="calDayList"><div class="card-sub">Tap a date to see its activity.</div></div>
  `;
  $("#calPrev").addEventListener("click", ()=>{ calCursor = new Date(y,m-1,1); renderers.calendar(); });
  $("#calNext").addEventListener("click", ()=>{ calCursor = new Date(y,m+1,1); renderers.calendar(); });
  $("#calToday").addEventListener("click", ()=>{ calCursor = new Date(); renderers.calendar(); });
  $$(".cal-cell[data-date]").forEach(cell=>{
    cell.addEventListener("click", ()=>{
      const iso = cell.dataset.date;
      $("#calSelTitle").textContent = fmtDate(iso);
      const dayTx = state.transactions.filter(t=>t.date===iso);
      const dayBills = state.bills.filter(b=>b.dueDay===new Date(iso+"T00:00:00").getDate());
      const rows = [...dayTx.map(txRowHTML), ...dayBills.map(billRowHTML)];
      const wrap = $("#calDayList");
      wrap.innerHTML = rows.length ? `<div class="tx-list">${rows.join("")}</div>` : `<div class="card-sub">Nothing on this day.</div>`;
      wireTxRowClicks(wrap);
      icons();
    });
  });
  icons();
};

/* ---------------- RENDER: SETTINGS ---------------- */
renderers.settings = function(){
  const body = $("#pageBody");
  const s = state.settings;
  body.innerHTML = `
    <div class="two-col">
      <div>
        <div class="section-head" style="margin-top:0;"><h2>General</h2></div>
        <div class="card">
          <div class="form-row"><label>Currency</label><input value="Japanese Yen (¥ JPY)" disabled></div>
          <div class="form-row"><label>Language</label><input value="English" disabled></div>
          <div class="form-row"><label>Theme</label>
            <select id="stThemeInput">
              <option value="light" ${s.theme==="light"?"selected":""}>Light</option>
              <option value="dark" ${s.theme==="dark"?"selected":""}>Dark</option>
            </select>
          </div>
        </div>

        <div class="section-head"><h2>Financial</h2></div>
        <div class="card">
          <div class="form-row"><label>Starting Balance (¥)</label><input id="stStartBalance" type="number" value="${s.startingBalance}"></div>
          <div class="form-row"><label>Default Account</label><select id="stDefaultAccount">${accountOptionsHTML(s.defaultAccount)}</select></div>
          <div class="form-row"><label>Overall Monthly Budget (¥)</label><input id="stMonthlyBudget" type="number" value="${s.monthlyBudget}"></div>
          <button class="btn btn-primary" id="stSaveFinancial">Save Settings</button>
        </div>

        <div class="section-head"><h2>Notifications</h2></div>
        <div class="card">
          <div class="form-row"><label style="display:flex;align-items:center;gap:8px;color:var(--ink);font-weight:500;"><input type="checkbox" id="notifBills" style="width:auto;" ${s.notifyBills?"checked":""}> Bill reminders</label></div>
          <div class="form-row"><label style="display:flex;align-items:center;gap:8px;color:var(--ink);font-weight:500;"><input type="checkbox" id="notifBudget" style="width:auto;" ${s.notifyBudget?"checked":""}> Budget warnings</label></div>
          <div class="form-row"><label style="display:flex;align-items:center;gap:8px;color:var(--ink);font-weight:500;"><input type="checkbox" id="notifGoals" style="width:auto;" ${s.notifyGoals?"checked":""}> Goal reminders</label></div>
        </div>
      </div>

      <div>
        <div class="section-head" style="margin-top:0;"><h2>Accounts</h2><button class="btn btn-primary btn-sm" id="addAccBtn"><i data-lucide="plus"></i> Add</button></div>
        <div id="accList" style="display:flex; flex-direction:column; gap:10px;"></div>

        <div class="section-head"><h2>Data</h2></div>
        <div class="card" style="display:flex; flex-direction:column; gap:10px;">
          <button class="btn btn-ghost btn-block" id="expCsvBtn"><i data-lucide="file-down"></i> Export CSV</button>
          <button class="btn btn-ghost btn-block" id="expJsonBtn"><i data-lucide="file-json"></i> Export JSON</button>
          <label class="btn btn-ghost btn-block" style="cursor:pointer;"><i data-lucide="upload"></i> Import JSON Backup<input type="file" id="importFile" accept="application/json" style="display:none;"></label>
          <button class="btn btn-ghost btn-block" id="clearDemoBtn"><i data-lucide="eraser"></i> Clear Demo Data</button>
          <button class="btn btn-danger btn-block" id="clearAllBtn"><i data-lucide="trash-2"></i> Clear All Data</button>
        </div>

        <div class="section-head"><h2>About</h2></div>
        <div class="card">
          <div class="card-title">MoneyFlow</div>
          <div class="card-sub">Version 1.0 · Local-only, private by design.</div>
        </div>
      </div>
    </div>
  `;
  renderAccList();

  $("#stThemeInput").addEventListener("change", e=>{ setTheme(e.target.value); });
  $("#stSaveFinancial").addEventListener("click", ()=>{
    s.startingBalance = parseFloat($("#stStartBalance").value)||0;
    s.defaultAccount = $("#stDefaultAccount").value;
    s.monthlyBudget = parseFloat($("#stMonthlyBudget").value)||0;
    s.notifyBills = $("#notifBills").checked;
    s.notifyBudget = $("#notifBudget").checked;
    s.notifyGoals = $("#notifGoals").checked;
    saveData(); toast("Settings saved."); refreshCurrentPage();
  });
  $("#addAccBtn").addEventListener("click", ()=>openAccountModal());
  $("#expCsvBtn").addEventListener("click", exportCSV);
  $("#expJsonBtn").addEventListener("click", exportJSON);
  $("#importFile").addEventListener("change", handleImportFile);
  $("#clearDemoBtn").addEventListener("click", ()=>{
    confirmDialog("Clear all demo/sample data? This cannot be undone.", ()=>{
      state = defaultState();
      saveData(); toast("Demo data cleared."); refreshCurrentPage();
    });
  });
  $("#clearAllBtn").addEventListener("click", ()=>{
    confirmDialog("Clear ALL data including your own entries? This cannot be undone.", ()=>{
      localStorage.removeItem(STORAGE_KEY);
      state = defaultState();
      saveData(); toast("All data cleared."); refreshCurrentPage();
    });
  });
  icons();
};

function renderAccList(){
  const wrap = $("#accList");
  recomputeAccountBalances();
  wrap.innerHTML = state.accounts.map(a=>`
    <div class="account-card" data-id="${a.id}">
      <div class="account-dot" style="background:${a.color}">${a.type[0]}</div>
      <div style="flex:1;">
        <div style="font-weight:700; font-size:14px;">${escapeHTML(a.name)}</div>
        <div class="card-sub">${a.type}</div>
      </div>
      <div class="tx-amt">${fmt(a.balance)}</div>
    </div>
  `).join("") + `<button class="btn btn-ghost btn-block" id="transferBtnSettings" style="margin-top:4px;"><i data-lucide="repeat"></i> Transfer Between Accounts</button>`;
  $$(".account-card", wrap).forEach(card=>{
    card.addEventListener("click", ()=>{
      const a = state.accounts.find(x=>x.id===card.dataset.id);
      openAccountModal(a);
    });
  });
  $("#transferBtnSettings").addEventListener("click", openTransferModal);
}

function openAccountModal(existing){
  const isEdit = !!existing;
  const a = existing || {name:"", type:"Bank", color:ACCOUNT_COLORS[state.accounts.length % ACCOUNT_COLORS.length]};
  openModal(isEdit?"Edit Account":"Add Account", `
    <div class="form-row" id="acName"><label>Account Name</label><input id="acNameInput" value="${escapeHTML(a.name)}" placeholder="e.g. Bank Account"><div class="error-text">Please enter a name.</div></div>
    <div class="form-row"><label>Account Type</label><select id="acTypeInput">${optionsHTML(ACCOUNT_TYPES, a.type)}</select></div>
    <div class="form-row"><label>Color</label>
      <div class="chip-group">${ACCOUNT_COLORS.map(c=>`<button type="button" class="chip color-chip" data-color="${c}" style="background:${c}; width:30px; height:30px; border-radius:50%; padding:0; border:2px solid ${c===a.color?'var(--ink)':'transparent'};"></button>`).join("")}</div>
    </div>
    ${!isEdit ? `<div class="form-row"><label>Starting Balance (¥)</label><input id="acBalanceInput" type="number" value="0"></div>` : ""}
    <div class="modal-actions">
      ${isEdit?`<button class="btn btn-danger" id="acDelete" style="margin-right:auto;"><i data-lucide="trash-2"></i> Delete</button>`:""}
      <button class="btn btn-ghost" id="acCancel">Cancel</button>
      <button class="btn btn-primary" id="acSave">${isEdit?"Save Changes":"Add Account"}</button>
    </div>
  `, root=>{
    let color = a.color;
    $$(".color-chip", root).forEach(ch=>{
      ch.addEventListener("click", ()=>{
        color = ch.dataset.color;
        $$(".color-chip", root).forEach(c=>c.style.border = "2px solid transparent");
        ch.style.border = "2px solid var(--ink)";
      });
    });
    $("#acCancel",root).addEventListener("click", closeModal);
    $("#acDelete",root)?.addEventListener("click", ()=>{
      if(state.transactions.some(t=>t.account===a.id)){
        toast("Can't delete an account with existing transactions.");
        return;
      }
      confirmDialog("Delete this account?", ()=>{
        state.accounts = state.accounts.filter(x=>x.id!==a.id);
        saveData(); closeModal(); toast("Account deleted."); refreshCurrentPage();
      });
    });
    $("#acSave",root).addEventListener("click", ()=>{
      const name = $("#acNameInput",root).value.trim();
      toggleFieldError($("#acName",root), !name);
      if(!name) return;
      if(isEdit){
        a.name = name; a.type = $("#acTypeInput",root).value; a.color = color;
        toast("Account updated.");
      } else {
        const newAcc = {id:uid(), name, type:$("#acTypeInput",root).value, color, balance:0};
        state.accounts.push(newAcc);
        const startBal = parseFloat($("#acBalanceInput",root).value)||0;
        if(startBal!==0){
          state.transactions.push({id:uid(), type:"income", name:"Opening Balance", amount:Math.abs(startBal), date:todayISO(), category:"Other", account:newAcc.id, notes:"Initial account balance", recurring:false, frequency:null});
        }
        toast("Account added.");
      }
      saveData(); closeModal(); refreshCurrentPage();
    });
  });
}

/* ---------------- EXPORT / IMPORT ---------------- */
function exportCSV(){
  const header = ["Date","Type","Description","Category","Account","Payment Method","Amount","Notes"];
  const rows = state.transactions.map(t=>{
    const acc = state.accounts.find(a=>a.id===t.account);
    return [t.date, t.type, t.name, t.category, acc?acc.name:"", t.paymentMethod||"", t.amount, (t.notes||"").replace(/[\r\n,]/g," ")];
  });
  const csv = [header, ...rows].map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");
  downloadFile(csv, "moneyflow-transactions.csv", "text/csv");
  toast("Backup exported.");
}
function exportJSON(){
  downloadFile(JSON.stringify(state, null, 2), "moneyflow-backup.json", "application/json");
  toast("Backup exported.");
}
function downloadFile(content, filename, mime){
  const blob = new Blob([content], {type:mime});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url; link.download = filename;
  document.body.appendChild(link); link.click(); link.remove();
  URL.revokeObjectURL(url);
}
function handleImportFile(e){
  const file = e.target.files[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = ()=>{
    try{
      const parsed = JSON.parse(reader.result);
      if(!parsed || typeof parsed !== "object") throw new Error("Invalid file");
      confirmDialog("Restoring will overwrite your current data. Continue?", ()=>{
        state = Object.assign(defaultState(), parsed);
        state.settings = Object.assign(defaultState().settings, parsed.settings||{});
        saveData();
        toast("Backup restored successfully.");
        refreshCurrentPage();
      });
    }catch(err){
      toast("That file doesn't look like a valid MoneyFlow backup.");
    }
  };
  reader.readAsText(file);
  e.target.value = "";
}

/* ---------------- THEME ---------------- */
function setTheme(mode){
  state.settings.theme = mode;
  document.body.classList.toggle("dark", mode==="dark");
  $$("#themeToggle span, #themeToggleMobile span").forEach(s=> s.textContent = mode==="dark" ? "Light mode" : "Dark mode");
  $$("#themeToggle i, #themeToggleMobile i").forEach(i=>{
    i.setAttribute("data-lucide", mode==="dark" ? "sun" : "moon");
  });
  icons();
  saveData();
  if(currentPage==="reports") renderers.reports();
}

/* ---------------- NOTIFICATIONS UI ---------------- */
function refreshNotifBadge(){
  const list = generateNotifications();
  const badge = $("#notifBadge");
  if(list.length){ badge.hidden=false; badge.textContent = list.length>9?"9+":list.length; }
  else badge.hidden = true;
}
function openNotifSheet(){
  const list = generateNotifications();
  $("#notifList").innerHTML = list.length ? list.map(n=>`<div class="notif-item"><span class="emo">${n.emoji}</span><span>${n.text}</span></div>`).join("") : `<div class="card-sub">You're all caught up. 🎉</div>`;
  $("#notifOverlay").classList.add("open");
}

/* ---------------- REFRESH HELPERS ---------------- */
function refreshCurrentPage(){
  recomputeAccountBalances();
  refreshNotifBadge();
  (renderers[currentPage] || renderers.dashboard)();
  icons();
}

/* ---------------- WIRING ---------------- */
function wireNav(){
  $$(".nav-item, .bn-item[data-page]").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      if(btn.dataset.page === "more"){ $("#moreOverlay").classList.add("open"); icons(); return; }
      goPage(btn.dataset.page);
    });
  });
  $$(".sheet-item[data-page]").forEach(btn=>{
    btn.addEventListener("click", ()=> goPage(btn.dataset.page));
  });
}
function wireQuickAdd(){
  $("#fabBtn").addEventListener("click", ()=>{ $("#quickAddOverlay").classList.add("open"); icons(); });
  $("#fabDesktop").addEventListener("click", ()=>{ $("#quickAddOverlay").classList.add("open"); icons(); });
  $$(".sheet-item[data-quick]").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      closeSheets();
      const kind = btn.dataset.quick;
      if(kind==="income") openTxModal("income");
      else if(kind==="expense") openTxModal("expense");
      else if(kind==="transfer") openTransferModal();
      else if(kind==="bill") openBillModal();
      else if(kind==="goal") openGoalModal("goal");
    });
  });
}
function wireOverlaysClose(){
  [["#moreOverlay"], ["#quickAddOverlay"], ["#notifOverlay"]].forEach(([sel])=>{
    const ov = $(sel);
    ov.addEventListener("click", e=>{ if(e.target===ov) ov.classList.remove("open"); });
  });
  $("#modalOverlay").addEventListener("click", e=>{ if(e.target.id==="modalOverlay") closeModal(); });
  $("#modalClose").addEventListener("click", closeModal);
  $("#confirmOverlay").addEventListener("click", e=>{ if(e.target.id==="confirmOverlay") $("#confirmOverlay").classList.remove("open"); });
  document.addEventListener("keydown", e=>{
    if(e.key==="Escape"){ closeModal(); closeSheets(); $("#confirmOverlay").classList.remove("open"); }
  });
}
function wireNotif(){
  $("#notifBtn").addEventListener("click", openNotifSheet);
}
function wireTheme(){
  $("#themeToggle").addEventListener("click", ()=> setTheme(state.settings.theme==="dark"?"light":"dark"));
  $("#themeToggleMobile").addEventListener("click", ()=> setTheme(state.settings.theme==="dark"?"light":"dark"));
}

/* ---------------- INIT ---------------- */
function init(){
  loadData();
  document.body.classList.toggle("dark", state.settings.theme==="dark");
  wireNav();
  wireQuickAdd();
  wireOverlaysClose();
  wireNotif();
  wireTheme();
  setTheme(state.settings.theme); // sync icon/label
  goPage("dashboard");
  refreshNotifBadge();
  icons();
}

if(document.readyState==="loading"){
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}

})();
