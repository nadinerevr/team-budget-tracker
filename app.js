(() => {
  const STORAGE_KEY = "nr-team-budget-v1";
  const THEME_KEY = "nr-theme";

  const DIVISIONS = [
    { name: "Prototype Vehicle", budget: 18000000 },
    { name: "Electrical & Telemetry", budget: 12000000 },
    { name: "Competition Logistics", budget: 15000000 },
    { name: "Internal & Operations", budget: 5000000 }
  ];

  const SEED_EXPENSES = [
    { id: "e1", date: "2026-11-04", desc: "Carbon fiber composite resin & molds", division: "Prototype Vehicle", status: "Approved", amount: 6400000 },
    { id: "e2", date: "2026-11-12", desc: "Brushless motor controller & hall sensors", division: "Electrical & Telemetry", status: "Approved", amount: 4250000 },
    { id: "e3", date: "2026-11-19", desc: "Telemetry RF module & PCB fabrication", division: "Electrical & Telemetry", status: "Approved", amount: 2150000 },
    { id: "e4", date: "2026-12-02", desc: "Team freight crate & transport deposit", division: "Competition Logistics", status: "Pending", amount: 5800000 },
    { id: "e5", date: "2026-12-10", desc: "Workshop safety gear & documentation supplies", division: "Internal & Operations", status: "Approved", amount: 1450000 },
    { id: "e6", date: "2026-12-18", desc: "Precision wheel bearings & steering hardware", division: "Prototype Vehicle", status: "Approved", amount: 3100000 }
  ];

  const formatIDR = (val) => "Rp " + Math.round(val).toLocaleString("id-ID");

  const loadExpenses = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return [...SEED_EXPENSES];
  };

  let expenses = loadExpenses();

  const saveExpenses = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(expenses));
  };

  const els = {
    kpiBudget: document.getElementById("kpi-budget"),
    kpiSpent: document.getElementById("kpi-spent"),
    kpiCount: document.getElementById("kpi-count"),
    kpiRemaining: document.getElementById("kpi-remaining"),
    kpiUtil: document.getElementById("kpi-util"),
    kpiUtilBar: document.getElementById("kpi-util-bar"),
    divisionList: document.getElementById("division-list"),
    ledgerBody: document.getElementById("ledger-body"),
    emptyState: document.getElementById("empty-state"),
    form: document.getElementById("expense-form"),
    dateInput: document.getElementById("exp-date"),
    searchInput: document.getElementById("search-input"),
    filterDivision: document.getElementById("filter-division"),
    exportBtn: document.getElementById("export-csv-btn"),
    resetBtn: document.getElementById("reset-demo-btn"),
    themeToggle: document.getElementById("theme-toggle")
  };

  // Default date to today
  if (els.dateInput) {
    els.dateInput.value = new Date().toISOString().slice(0, 10);
  }

  // Theme handling
  const savedTheme = localStorage.getItem(THEME_KEY);
  if (savedTheme === "dark" || savedTheme === "light") {
    document.documentElement.setAttribute("data-theme", savedTheme);
  }
  els.themeToggle?.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem(THEME_KEY, next);
  });

  const escapeHtml = (str) =>
    String(str).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const render = () => {
    const totalBudget = DIVISIONS.reduce((sum, d) => sum + d.budget, 0);
    const totalSpent = expenses.reduce((sum, e) => sum + Number(e.amount), 0);
    const remaining = totalBudget - totalSpent;
    const utilPct = totalBudget > 0 ? Math.min(100, (totalSpent / totalBudget) * 100) : 0;

    els.kpiBudget.textContent = formatIDR(totalBudget);
    els.kpiSpent.textContent = formatIDR(totalSpent);
    els.kpiCount.textContent = `${expenses.length} recorded ${expenses.length === 1 ? "expense" : "expenses"}`;
    els.kpiRemaining.textContent = formatIDR(remaining);
    els.kpiUtil.textContent = `${utilPct.toFixed(1)}%`;
    els.kpiUtilBar.style.width = `${utilPct}%`;

    // Division breakdown
    els.divisionList.innerHTML = DIVISIONS.map((div) => {
      const spent = expenses
        .filter((e) => e.division === div.name)
        .reduce((sum, e) => sum + Number(e.amount), 0);
      const pct = div.budget > 0 ? (spent / div.budget) * 100 : 0;
      const isOver = spent > div.budget;
      return `
        <div class="div-row">
          <div class="div-row-top">
            <span class="div-name">${escapeHtml(div.name)}</span>
            <span class="div-amounts">${formatIDR(spent)} / ${formatIDR(div.budget)}</span>
          </div>
          <div class="div-bar">
            <div class="div-bar-fill ${isOver ? "is-over" : ""}" style="width: ${Math.min(100, pct)}%"></div>
          </div>
        </div>
      `;
    }).join("");

    // Filtered ledger
    const query = (els.searchInput.value || "").trim().toLowerCase();
    const divFilter = els.filterDivision.value;
    const filtered = expenses
      .filter((e) => (divFilter === "all" || e.division === divFilter))
      .filter((e) => !query || e.desc.toLowerCase().includes(query) || e.division.toLowerCase().includes(query))
      .sort((a, b) => b.date.localeCompare(a.date));

    els.emptyState.hidden = filtered.length > 0;
    els.ledgerBody.innerHTML = filtered.map((e) => `
      <tr>
        <td class="num" style="text-align:left">${escapeHtml(e.date)}</td>
        <td>${escapeHtml(e.desc)}</td>
        <td>${escapeHtml(e.division)}</td>
        <td><span class="badge ${e.status === "Approved" ? "badge-approved" : "badge-pending"}">${escapeHtml(e.status)}</span></td>
        <td class="num">${formatIDR(e.amount)}</td>
        <td class="num"><button type="button" class="delete-btn" data-id="${escapeHtml(e.id)}" aria-label="Delete expense">Remove</button></td>
      </tr>
    `).join("");
  };

  // Add expense
  els.form.addEventListener("submit", (event) => {
    event.preventDefault();
    const desc = document.getElementById("exp-desc").value.trim();
    const division = document.getElementById("exp-division").value;
    const status = document.getElementById("exp-status").value;
    const amount = Number(document.getElementById("exp-amount").value);
    const date = document.getElementById("exp-date").value;
    if (!desc || !amount || amount <= 0) return;

    expenses.unshift({
      id: "e" + Date.now(),
      date,
      desc,
      division,
      status,
      amount
    });
    saveExpenses();
    render();
    els.form.reset();
    els.dateInput.value = new Date().toISOString().slice(0, 10);
  });

  // Delete expense
  els.ledgerBody.addEventListener("click", (event) => {
    const btn = event.target.closest(".delete-btn");
    if (!btn) return;
    const id = btn.dataset.id;
    expenses = expenses.filter((e) => e.id !== id);
    saveExpenses();
    render();
  });

  // Search & Filter
  els.searchInput.addEventListener("input", render);
  els.filterDivision.addEventListener("change", render);

  // Reset demo data
  els.resetBtn.addEventListener("click", () => {
    expenses = [...SEED_EXPENSES];
    saveExpenses();
    render();
  });

  // Export CSV
  els.exportBtn.addEventListener("click", () => {
    const header = ["Date", "Description", "Division", "Status", "Amount (IDR)"];
    const rows = expenses.map((e) => [
      e.date,
      `"${String(e.desc).replace(/"/g, '""')}"`,
      `"${e.division}"`,
      e.status,
      e.amount
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "team-budget-ledger.csv";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });

  render();
})();
