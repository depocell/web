// transaksi.js — Controller untuk Pivot Transaksi Digital

let pivotBrand = "ASTAGA";
let pivotSubPage = "product";
let lastPivotData = null;
let pivotTab = "transaksi";
let lastTopVarianData = null;

function formatMoney(num) {
  if (num === null || num === undefined || isNaN(num)) return "Rp 0";
  return "Rp " + Number(num).toLocaleString("id-ID", { maximumFractionDigits: 0 });
}

function formatInt(num) {
  if (num === null || num === undefined || isNaN(num)) return "0";
  return Number(num).toLocaleString("id-ID", { maximumFractionDigits: 0 });
}

function onPivotYearChange() {
  loadPivotOptions();
}

function switchPivotSubPage(sub) {
  pivotSubPage = sub || "product";
  loadPivotOptions();
}

// ─── TAB NAVIGATION: PIVOT TRANSAKSI vs TOP VARIAN PRODUK ──────────────────

function switchPivotTab(tab) {
  pivotTab = tab === "varian" ? "varian" : "transaksi";

  const btnTrx = document.getElementById("piv-tab-btn-transaksi");
  const btnVar = document.getElementById("piv-tab-btn-varian");
  const viewTrx = document.getElementById("piv-view-transaksi");
  const viewVar = document.getElementById("piv-view-varian");

  if (btnTrx) btnTrx.classList.toggle("active", pivotTab === "transaksi");
  if (btnVar) btnVar.classList.toggle("active", pivotTab === "varian");
  if (viewTrx) viewTrx.style.display = pivotTab === "transaksi" ? "block" : "none";
  if (viewVar) viewVar.style.display = pivotTab === "varian" ? "block" : "none";

  if (pivotTab === "varian") {
    runTopVarian();
  }
}

function onTopVarianYearChange() {
  loadTopVarianOptions().then(runTopVarian);
}

async function loadTopVarianOptions() {
  const yearSel = document.getElementById("pivt-filter-year");
  const yearVal = yearSel ? yearSel.value : "2026";
  try {
    const res = await fetch(`/api/pivot/options?brand=${pivotBrand}&year=${yearVal}&type=product&mode=operational`);
    const json = await res.json();
    if (json.ok && json.data) populateTopVarianFilters(json.data, yearVal);
  } catch (err) {
    console.error("Gagal load opsi Top Varian:", err);
  }
}

function populateTopVarianFilters(d, dataYear) {
  const yearSel = document.getElementById("pivt-filter-year");
  if (yearSel && d.years && d.years.length) {
    const prev = yearSel.value || dataYear;
    yearSel.innerHTML = "";
    d.years.forEach(y => {
      const opt = document.createElement("option");
      opt.value = y;
      opt.textContent = y;
      yearSel.appendChild(opt);
    });
    yearSel.value = d.years.includes(prev) ? prev : (d.years.includes(dataYear) ? dataYear : d.years[0]);
  }

  // Bulan hanya diganti jika data yang diambil memang untuk tahun yang sedang dipilih
  if (!dataYear || !yearSel || yearSel.value === dataYear) {
    populateFilterSelect(document.getElementById("pivt-filter-month"), d.months, "Semua Bulan", m => `Bulan ${m}`);
  }
  populateFilterSelect(document.getElementById("pivt-filter-kategori"), d.kategoris, "Semua Kategori");
  populateFilterSelect(document.getElementById("pivt-filter-operator"), d.operators, "Semua Operator");
}

function populateFilterSelect(sel, items, allLabel, labelFn) {
  if (!sel) return;
  const prev = sel.value;
  sel.innerHTML = `<option value="ALL">${allLabel}</option>`;
  (items || []).forEach(item => {
    const opt = document.createElement("option");
    opt.value = item;
    opt.textContent = labelFn ? labelFn(item) : item;
    sel.appendChild(opt);
  });
  if (prev && (prev === "ALL" || (items || []).includes(prev))) sel.value = prev;
}

async function runTopVarian() {
  const btn = document.getElementById("btn-run-top-varian");
  const tbody = document.getElementById("pivt-tbody");
  const tfoot = document.getElementById("pivt-tfoot");
  const execEl = document.getElementById("pivt-exec-time");
  if (!tbody) return;

  if (btn) {
    btn.disabled = true;
    btn.style.opacity = "0.7";
    if (!btn.hasAttribute("data-orig-text")) btn.setAttribute("data-orig-text", btn.innerHTML);
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin-anim"><circle cx="12" cy="12" r="10"></circle><path d="M12 2a10 10 0 0 1 10 10"></path></svg> Memuat...`;
  }

  tbody.innerHTML = `<tr><td class="loader" colspan="3">Menghitung Top Varian Produk...</td></tr>`;
  if (tfoot) tfoot.innerHTML = "";

  const params = new URLSearchParams({
    brand: pivotBrand,
    year: document.getElementById("pivt-filter-year")?.value || "2026",
    month: document.getElementById("pivt-filter-month")?.value || "ALL",
    kategori: document.getElementById("pivt-filter-kategori")?.value || "ALL",
    operator: document.getElementById("pivt-filter-operator")?.value || "ALL"
  });

  try {
    const res = await fetch(`/api/pivot/top-varian?${params.toString()}`);
    const json = await res.json();
    if (!json.ok || !json.data) throw new Error(json.error || "Gagal memuat Top Varian Produk");

    lastTopVarianData = json.data;
    renderTopVarian(json.data);
    if (execEl) execEl.textContent = `Selesai dalam ${json.data.elapsed_ms} ms`;
  } catch (err) {
    console.error(err);
    tbody.innerHTML = `<tr><td class="loader text-negative" colspan="3">Error: ${err.message}</td></tr>`;
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.style.opacity = "1";
      if (btn.hasAttribute("data-orig-text")) btn.innerHTML = btn.getAttribute("data-orig-text");
    }
  }
}

function renderTopVarian(data) {
  const tbody = document.getElementById("pivt-tbody");
  const tfoot = document.getElementById("pivt-tfoot");
  const rows = (data && data.rows) || [];
  if (!tbody) return;

  if (rows.length === 0) {
    tbody.innerHTML = `<tr><td class="loader" colspan="3">Tidak ada transaksi sukses untuk filter ini.</td></tr>`;
    if (tfoot) tfoot.innerHTML = "";
    return;
  }

  tbody.innerHTML = rows.map((r, i) => `
    <tr>
      <td style="text-align: left;">${i + 1}. ${r.varian}</td>
      <td style="text-align: right;">${formatInt(r.sukses)}</td>
      <td style="text-align: right; font-weight: 600;">${formatInt(r.qty)}</td>
    </tr>
  `).join("");

  const t = data.total || {};
  if (tfoot) {
    tfoot.innerHTML = `
      <tr>
        <td style="text-align: left;">TOTAL (${formatInt(rows.length)} varian)</td>
        <td style="text-align: right;">${formatInt(t.sukses || 0)}</td>
        <td style="text-align: right;">${formatInt(t.qty || 0)}</td>
      </tr>
    `;
  }
}

async function loadPivotOptions() {
  try {
    const yearSel = document.getElementById("piv-filter-year");
    const yearVal = yearSel ? yearSel.value : "2026";
    const res = await fetch(`/api/pivot/options?brand=${pivotBrand}&year=${yearVal}&type=${pivotSubPage}&mode=operational`);
    const json = await res.json();
    if (!json.ok || !json.data) return;

    const d = json.data;

    // 0. Populate Years
    if (yearSel && d.years && d.years.length > 0) {
      const prevYear = yearSel.value || "2026";
      yearSel.innerHTML = "";
      d.years.forEach(y => {
        const opt = document.createElement("option");
        opt.value = y;
        opt.textContent = y;
        yearSel.appendChild(opt);
      });
      if (d.years.includes(prevYear)) {
        yearSel.value = prevYear;
      }
    }

    // 1. Populate Row Dimension
    const rowSel = document.getElementById("piv-row-dim");
    if (rowSel && d.dimensions) {
      const prevRow = rowSel.value;
      rowSel.innerHTML = "";
      d.dimensions.forEach(dim => {
        const opt = document.createElement("option");
        opt.value = dim.id;
        opt.textContent = dim.label;
        rowSel.appendChild(opt);
      });
      if (prevRow && d.dimensions.some(dim => dim.id === prevRow)) {
        rowSel.value = prevRow;
      }
    }

    // 2. Populate Column Dimension
    const colSel = document.getElementById("piv-col-dim");
    const colDimensions = (d.column_dimensions && d.column_dimensions.length > 0)
      ? d.column_dimensions
      : [{ id: "none", label: "-- Tanpa Kolom (1 Dimensi) --" }, ...(d.dimensions || [])];
    if (colSel) {
      const prevCol = colSel.value;
      colSel.innerHTML = "";
      colDimensions.forEach(dim => {
        const opt = document.createElement("option");
        opt.value = dim.id;
        opt.textContent = dim.label;
        colSel.appendChild(opt);
      });
      if (prevCol && colDimensions.some(dim => dim.id === prevCol)) {
        colSel.value = prevCol;
      } else {
        colSel.value = "none";
      }
    }

    // 3. Populate Metrics
    const metricSel = document.getElementById("piv-metric");
    if (metricSel && d.metrics && d.metrics.length > 0) {
      const prevMetric = metricSel.value;
      metricSel.innerHTML = "";
      d.metrics.forEach(m => {
        const opt = document.createElement("option");
        opt.value = m.id;
        opt.textContent = m.label;
        metricSel.appendChild(opt);
      });
      if (prevMetric && d.metrics.some(m => m.id === prevMetric)) {
        metricSel.value = prevMetric;
      }
    }

    // 4. Populate Month Filter
    const monthSel = document.getElementById("piv-filter-month");
    const prevMonth = monthSel.value;
    monthSel.innerHTML = `<option value="ALL">Semua Bulan (2026)</option>`;
    (d.months || []).forEach(m => {
      const opt = document.createElement("option");
      opt.value = m;
      opt.textContent = `Bulan ${m}`;
      monthSel.appendChild(opt);
    });
    if (prevMonth && (prevMonth === "ALL" || (d.months && d.months.includes(prevMonth)))) {
      monthSel.value = prevMonth;
    } else if (d.months && d.months.length > 0) {
      monthSel.value = d.months[0];
    }

    // 5. Populate Status Filter
    const statusSel = document.getElementById("piv-filter-status");
    const prevStatus = statusSel.value;
    statusSel.innerHTML = `<option value="ALL">Semua Status</option>`;
    (d.statuses || []).forEach(s => {
      const opt = document.createElement("option");
      opt.value = s;
      opt.textContent = s;
      statusSel.appendChild(opt);
    });
    if (prevStatus && (prevStatus === "ALL" || (d.statuses && d.statuses.includes(prevStatus)))) {
      statusSel.value = prevStatus;
    }

    // 6. Populate Cabang Filter
    const cabangSel = document.getElementById("piv-filter-cabang");
    const prevCabang = cabangSel.value;
    cabangSel.innerHTML = `<option value="ALL">Semua Cabang</option>`;
    (d.cabangs || []).forEach(c => {
      const opt = document.createElement("option");
      opt.value = c;
      opt.textContent = c;
      cabangSel.appendChild(opt);
    });
    if (prevCabang && (prevCabang === "ALL" || (d.cabangs && d.cabangs.includes(prevCabang)))) {
      cabangSel.value = prevCabang;
    }

    // 7. Populate Kategori & Operator Filters (Khusus Sub Page Product)
    const katSel = document.getElementById("piv-filter-kategori");
    if (katSel && d.kategoris) {
      const prevKat = katSel.value;
      katSel.innerHTML = `<option value="ALL">Semua Kategori</option>`;
      d.kategoris.forEach(k => {
        const opt = document.createElement("option");
        opt.value = k;
        opt.textContent = k;
        katSel.appendChild(opt);
      });
      if (prevKat && (prevKat === "ALL" || d.kategoris.includes(prevKat))) {
        katSel.value = prevKat;
      }
    }

    const opSel = document.getElementById("piv-filter-operator");
    if (opSel && d.operators) {
      const prevOp = opSel.value;
      opSel.innerHTML = `<option value="ALL">Semua Operator</option>`;
      d.operators.forEach(o => {
        const opt = document.createElement("option");
        opt.value = o;
        opt.textContent = o;
        opSel.appendChild(opt);
      });
      if (prevOp && (prevOp === "ALL" || d.operators.includes(prevOp))) {
        opSel.value = prevOp;
      }
    }

    // 8. Populate filter tab Top Varian Produk (pakai data opsi yang sama)
    populateTopVarianFilters(d, yearVal);

    // runPivot() di-hold: hanya berjalan saat user klik "Hitung Pivot"
  } catch (err) {
    console.error("Gagal load opsi pivot:", err);
  }
}

async function runPivot() {
  const btn = document.getElementById("btn-run-pivot") || document.querySelector("button[onclick='runPivot()']");
  if (btn) {
    btn.disabled = true;
    btn.style.opacity = "0.7";
    btn.setAttribute("data-orig-text", btn.innerHTML);
    btn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="spin-anim"><circle cx="12" cy="12" r="10"></circle><path d="M12 2a10 10 0 0 1 10 10"></path></svg> Menghitung...`;
  }
  const yearSel = document.getElementById("piv-filter-year");
  const yearVal = yearSel ? yearSel.value : "2026";
  const rowDim = document.getElementById("piv-row-dim").value;
  const colDim = document.getElementById("piv-col-dim").value;
  const metric = document.getElementById("piv-metric").value;
  const monthFilter = document.getElementById("piv-filter-month").value;
  const statusFilter = document.getElementById("piv-filter-status").value;
  const cabangFilter = document.getElementById("piv-filter-cabang").value;
  const limit = document.getElementById("piv-limit").value;

  const katSel = document.getElementById("piv-filter-kategori");
  const kategoriFilter = (pivotSubPage === "product" && katSel) ? katSel.value : "ALL";

  const opSel = document.getElementById("piv-filter-operator");
  const operatorFilter = (pivotSubPage === "product" && opSel) ? opSel.value : "ALL";

  const tbody = document.getElementById("piv-tbody");
  tbody.innerHTML = `<tr><td class="loader" colspan="10">Menghitung agregasi Pivot Transaksi Digital...</td></tr>`;

  try {
    const params = new URLSearchParams({
      brand: pivotBrand,
      year: yearVal,
      type: pivotSubPage,
      row: rowDim,
      col: colDim,
      metric: metric,
      month: monthFilter,
      status: statusFilter,
      cabang: cabangFilter,
      kategori: kategoriFilter,
      operator: operatorFilter,
      limit: limit,
      mode: "operational"
    });

    const res = await fetch(`/api/pivot/query?${params.toString()}`);
    const json = await res.json();

    if (!json.ok || !json.data) throw new Error(json.error || "Gagal menjalankan pivot");

    const data = json.data;
    lastPivotData = data;
    _pivSortCol = null; // Reset client sort to default server order

    // Update Summary Strip if present
    if (data.summary) {
      const elTrx = document.getElementById("piv-sum-trx");
      if (elTrx) elTrx.textContent = formatInt(data.summary.total_trx);
      const elDailyTrx = document.getElementById("piv-sum-daily-trx");
      if (elDailyTrx) elDailyTrx.textContent = `Daily: ${formatInt(Math.round(data.summary.daily_trx))} / hari`;
      const elRate = document.getElementById("piv-sum-rate");
      if (elRate) elRate.textContent = `${data.summary.sukses_rate.toFixed(1)}%`;
      const elDays = document.getElementById("piv-sum-days");
      if (elDays) elDays.textContent = `${data.summary.active_days} Hari Aktif`;
    }

    const execEl = document.getElementById("piv-exec-time");
    if (execEl) execEl.textContent = `Selesai dalam ${data.elapsed_ms} ms`;
    const titleEl = document.getElementById("piv-table-title");
    if (titleEl) titleEl.textContent = `Tabel Hasil Pivot Transaksi Digital`;

    // Render Table
    renderPivotTable(data, metric);

  } catch (err) {
    console.error(err);
    tbody.innerHTML = `<tr><td class="loader text-negative" colspan="10">Error: ${err.message}</td></tr>`;
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.style.opacity = "1";
      if (btn.hasAttribute("data-orig-text")) {
        btn.innerHTML = btn.getAttribute("data-orig-text");
      }
    }
  }
}

let _pivSortCol = null;
let _pivSortAsc = true;

function sortPivotClient(colKey) {
  if (!lastPivotData || !lastPivotData.rows || lastPivotData.rows.length === 0) return;
  if (_pivSortCol === colKey) {
    _pivSortAsc = !_pivSortAsc;
  } else {
    _pivSortCol = colKey;
    _pivSortAsc = (colKey === "_row_label");
  }

  lastPivotData.rows.sort((a, b) => {
    let va = a[colKey];
    let vb = b[colKey];
    if (va === undefined || va === null) va = 0;
    if (vb === undefined || vb === null) vb = 0;
    if (typeof va === "string" || typeof vb === "string") {
      return _pivSortAsc
        ? String(va).localeCompare(String(vb), undefined, { numeric: true })
        : String(vb).localeCompare(String(va), undefined, { numeric: true });
    }
    return _pivSortAsc ? (Number(va) - Number(vb)) : (Number(vb) - Number(va));
  });

  const metric = document.getElementById("piv-metric")?.value || "trx_count";
  renderPivotTable(lastPivotData, metric);
}

function getSortSvg(colKey) {
  if (_pivSortCol !== colKey) {
    return `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="opacity: 0.25; vertical-align: middle; margin-left: 4px;"><path d="M7 15l5 5 5-5M7 9l5-5 5 5"/></svg>`;
  }
  return _pivSortAsc
    ? `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="vertical-align: middle; margin-left: 4px; color: var(--primary);"><path d="M18 15l-6-6-6 6"/></svg>`
    : `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" style="vertical-align: middle; margin-left: 4px; color: var(--primary);"><path d="M6 9l6 6 6-6"/></svg>`;
}

function renderPivotTable(data, metric) {
  const thead = document.getElementById("piv-thead");
  const tbody = document.getElementById("piv-tbody");
  const tfoot = document.getElementById("piv-tfoot");

  const rowOption = document.getElementById("piv-row-dim").selectedOptions[0];
  const rowLabelText = rowOption ? rowOption.text : "Baris";

  if (data.is_2d) {
    // 2D Pivot Table Render
    let headHtml = `<tr><th onclick="sortPivotClient('_row_label')" style="cursor: pointer; user-select: none;" title="Klik untuk mengurutkan">${rowLabelText} ${getSortSvg('_row_label')}</th>`;
    data.columns.forEach(col => {
      headHtml += `<th onclick="sortPivotClient('${col}')" class="text-right" style="cursor: pointer; user-select: none;" title="Klik untuk mengurutkan">${col} ${getSortSvg(col)}</th>`;
    });
    headHtml += `</tr>`;
    thead.innerHTML = headHtml;

    let bodyHtml = "";
    if (!data.rows || data.rows.length === 0) {
      bodyHtml = `<tr><td colspan="${data.columns.length + 1}" class="loader">Tidak ada data ditemukan untuk filter ini</td></tr>`;
    } else {
      data.rows.forEach(r => {
        bodyHtml += `<tr><td class="font-semibold">${r._row_label}</td>`;
        data.columns.forEach(col => {
          const val = r[col] || 0;
          let formatted = formatInt(val);
          if (metric.includes("jual") || metric.includes("beli") || metric.includes("margin") || metric.includes("price") || metric.includes("arpu")) {
            formatted = formatMoney(val);
          } else if (metric === "daily_trx") {
            formatted = formatInt(Math.round(val));
          } else if (metric === "sukses_pct" || metric === "margin_pct") {
            formatted = `${Number(val).toFixed(2)}%`;
          }
          bodyHtml += `<td class="text-right">${formatted}</td>`;
        });
        bodyHtml += `</tr>`;
      });
    }
    tbody.innerHTML = bodyHtml;

    if (data.total_row) {
      const tot = data.total_row;
      let footHtml = `<tr><td>TOTAL</td>`;
      data.columns.forEach(col => {
        const val = tot[col] || 0;
        let formatted = formatInt(val);
        if (metric.includes("jual") || metric.includes("beli") || metric.includes("margin") || metric.includes("price") || metric.includes("arpu")) {
          formatted = formatMoney(val);
        } else if (metric === "daily_trx") {
          formatted = formatInt(Math.round(val));
        } else if (metric === "sukses_pct" || metric === "margin_pct") {
          formatted = `${Number(val).toFixed(2)}%`;
        }
        footHtml += `<td class="text-right">${formatted}</td>`;
      });
      footHtml += `</tr>`;
      tfoot.innerHTML = footHtml;
    } else {
      tfoot.innerHTML = "";
    }

  } else {
    // 1D Breakdown Table Render (Full Operational & Revenue Metrics - Non Profit)
    const headHtml = `
      <tr>
        <th onclick="sortPivotClient('_row_label')" style="cursor: pointer; user-select: none;" title="Klik untuk mengurutkan">${rowLabelText} ${getSortSvg('_row_label')}</th>
        <th onclick="sortPivotClient('trx_count')" class="text-right" style="cursor: pointer; user-select: none;" title="Klik untuk mengurutkan">Total Trx ${getSortSvg('trx_count')}</th>
        <th onclick="sortPivotClient('daily_trx')" class="text-right" style="color: #2563eb; cursor: pointer; user-select: none;" title="Klik untuk mengurutkan">Daily Trx ${getSortSvg('daily_trx')}</th>
        <th onclick="sortPivotClient('jual_sum')" class="text-right" style="cursor: pointer; user-select: none;" title="Klik untuk mengurutkan">Omzet Jual Kotor ${getSortSvg('jual_sum')}</th>
        <th onclick="sortPivotClient('daily_jual')" class="text-right" style="cursor: pointer; user-select: none;" title="Klik untuk mengurutkan">Daily Omzet ${getSortSvg('daily_jual')}</th>
        <th onclick="sortPivotClient('base_price_sum')" class="text-right" style="cursor: pointer; user-select: none;" title="Klik untuk mengurutkan">Revenue Bersih ${getSortSvg('base_price_sum')}</th>
        <th onclick="sortPivotClient('net_arpu')" class="text-right" style="cursor: pointer; user-select: none;" title="Klik untuk mengurutkan">Net ARPU ${getSortSvg('net_arpu')}</th>
        <th onclick="sortPivotClient('qty_sum')" class="text-right" style="cursor: pointer; user-select: none;" title="Klik untuk mengurutkan">Total Qty ${getSortSvg('qty_sum')}</th>
        <th onclick="sortPivotClient('sukses_pct')" class="text-right" style="cursor: pointer; user-select: none;" title="Klik untuk mengurutkan">% Sukses ${getSortSvg('sukses_pct')}</th>
      </tr>
    `;
    thead.innerHTML = headHtml;

    let bodyHtml = "";
    if (!data.rows || data.rows.length === 0) {
      bodyHtml = `<tr><td colspan="9" class="loader">Tidak ada data ditemukan untuk filter ini</td></tr>`;
    } else {
      data.rows.forEach(r => {
        bodyHtml += `
          <tr>
            <td class="font-semibold">${r._row_label}</td>
            <td class="text-right">${formatInt(r.trx_count)}</td>
            <td class="text-right" style="color: #2563eb; font-weight: 600;">${formatInt(Math.round(r.daily_trx || 0))}</td>
            <td class="text-right">${formatMoney(r.jual_sum || 0)}</td>
            <td class="text-right" style="color: var(--text-muted);">${formatMoney(r.daily_jual || 0)}</td>
            <td class="text-right" style="font-weight: 600;">${formatMoney(r.base_price_sum || 0)}</td>
            <td class="text-right">${formatMoney(r.net_arpu || 0)}</td>
            <td class="text-right">${formatInt(r.qty_sum || 0)}</td>
            <td class="text-right" style="font-weight: 600;">${(r.sukses_pct || 0).toFixed(1)}%</td>
          </tr>
        `;
      });
    }
    tbody.innerHTML = bodyHtml;

    if (data.total_row) {
      const tot = data.total_row;
      tfoot.innerHTML = `
        <tr>
          <td>TOTAL</td>
          <td class="text-right">${formatInt(tot.trx_count)}</td>
          <td class="text-right" style="color: #2563eb; font-weight: 800;">${formatInt(Math.round(tot.daily_trx || 0))}</td>
          <td class="text-right font-semibold">${formatMoney(tot.jual_sum || 0)}</td>
          <td class="text-right font-semibold" style="color: var(--text-muted);">${formatMoney(tot.daily_jual || 0)}</td>
          <td class="text-right" style="font-weight: 800;">${formatMoney(tot.base_price_sum || 0)}</td>
          <td class="text-right font-semibold">${formatMoney(tot.net_arpu || 0)}</td>
          <td class="text-right font-semibold">${formatInt(tot.qty_sum || 0)}</td>
          <td class="text-right" style="font-weight: 800;">${(tot.sukses_pct || 0).toFixed(1)}%</td>
        </tr>
      `;
    } else {
      tfoot.innerHTML = "";
    }
  }
}

function ensureXlsxLoaded() {
  if (typeof XLSX !== 'undefined') return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = '/static/js/xlsx.full.min.js';
    s.onload = () => resolve();
    s.onerror = (err) => reject(err);
    document.head.appendChild(s);
  });
}

async function exportPivotExcel() {
  const isVar = pivotTab === "varian";
  const table = document.getElementById(isVar ? "pivt-result-table" : "piv-result-table");
  if (!table) return;

  const rows = table.querySelectorAll("tr");
  if (!rows || rows.length <= 1) {
    alert("Tidak ada data pivot untuk diekspor.");
    return;
  }

  const brand = pivotBrand || "ASTAGA";
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  let filename;
  if (isVar) {
    const monthFilter = document.getElementById("pivt-filter-month") ? document.getElementById("pivt-filter-month").value : "ALL";
    filename = `Top_Varian_${brand}_${monthFilter}_${dateStr}.xlsx`;
  } else {
    const monthFilter = document.getElementById("piv-filter-month") ? document.getElementById("piv-filter-month").value : "ALL";
    const rowDim = document.getElementById("piv-row-dim") ? document.getElementById("piv-row-dim").value : "dim";
    filename = `Pivot_Digital_${brand}_${monthFilter}_${rowDim}_${dateStr}.xlsx`;
  }

  try {
    await ensureXlsxLoaded();

    // Bangun data sheet dari baris HTML tabel
    const sheetData = [];
    rows.forEach(tr => {
      const row = [];
      const cells = tr.querySelectorAll("th, td");
      cells.forEach(cell => {
        let text = cell.innerText.replace(/(\r\n|\n|\r)/gm, " ").trim();
        
        // Parse format angka jika sel numerik
        // Deteksi Rp ...
        if (text.startsWith("Rp")) {
          const numStr = text.replace(/Rp\s*/g, "").replace(/\./g, "").replace(/,/g, ".");
          const num = parseFloat(numStr);
          row.push(!isNaN(num) ? num : text);
        } else if (text.endsWith("%")) {
          const numStr = text.replace(/%/g, "").replace(/,/g, ".");
          const num = parseFloat(numStr);
          row.push(!isNaN(num) ? num / 100 : text);
        } else if (/^-?\d{1,3}(\.\d{3})*$/.test(text)) {
          // Format ribuan id-ID: 1.234.567
          const num = parseInt(text.replace(/\./g, ""), 10);
          row.push(!isNaN(num) ? num : text);
        } else if (/^-?\d+(\.\d+)?$/.test(text)) {
          const num = parseFloat(text);
          row.push(!isNaN(num) ? num : text);
        } else {
          row.push(text);
        }
      });
      if (row.length > 0) sheetData.push(row);
    });

    const ws = XLSX.utils.aoa_to_sheet(sheetData);

    // Auto set column widths
    const colWidths = [];
    sheetData.forEach(row => {
      row.forEach((val, cIdx) => {
        const len = (val !== null && val !== undefined) ? String(val).length : 8;
        colWidths[cIdx] = Math.max(colWidths[cIdx] || 12, Math.min(len + 4, 45));
      });
    });
    ws['!cols'] = colWidths.map(w => ({ wch: w }));

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, isVar ? "Top Varian" : "Pivot Transaksi");
    XLSX.writeFile(wb, filename);

  } catch (err) {
    console.warn("Gagal mengekspor via XLSX, fallback ke CSV:", err);
    exportPivotCSV();
  }
}

async function exportPivotCSV() {
  const isVar = pivotTab === "varian";
  const table = document.getElementById(isVar ? "pivt-result-table" : "piv-result-table");
  if (!table) return;

  let csv = [];
  const rows = table.querySelectorAll("tr");
  for (let i = 0; i < rows.length; i++) {
    const row = [];
    const cols = rows[i].querySelectorAll("td, th");
    for (let j = 0; j < cols.length; j++) {
      let data = cols[j].innerText.replace(/(\r\n|\n|\r)/gm, "").trim();
      data = data.replace(/"/g, '""');
      row.push('"' + data + '"');
    }
    csv.push(row.join(","));
  }

  const filename = isVar
    ? `top_varian_${pivotBrand}_${Date.now()}.csv`
    : `pivot_${pivotSubPage}_${pivotBrand}_${Date.now()}.csv`;
  const rawCsv = "\uFEFF" + csv.join("\n");
  if (typeof window.saveFileSmart === "function") {
    await window.saveFileSmart(filename, rawCsv, 'text/csv;charset=utf-8;');
  } else {
    const encodedUri = encodeURI("data:text/csv;charset=utf-8," + rawCsv);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

function switchPivotBrand(b) {
  pivotBrand = b;
  const btnA = document.getElementById("btn-piv-astaga");
  const btnO = document.getElementById("btn-piv-oki");

  const activeBtn = b === "ASTAGA" ? btnA : btnO;
  if (b === "ASTAGA") {
    if (btnA) btnA.classList.add("active");
    if (btnO) btnO.classList.remove("active");
  } else {
    if (btnA) btnA.classList.remove("active");
    if (btnO) btnO.classList.add("active");
  }

  if (window.triggerBrandSwitchVisual) {
    window.triggerBrandSwitchVisual(b, activeBtn, "piv-result-card");
  }

  loadPivotOptions().then(() => {
    if (pivotTab === "varian") runTopVarian();
  });
}

// Global exports for shell router
window.loadTransaksi = function() {
  const localPill = document.getElementById("btn-piv-astaga");
  if (localPill && localPill.parentElement) {
    localPill.parentElement.style.display = "inline-flex";
  }
  switchPivotTab("transaksi");
  switchPivotSubPage("product");
};
window.switchPivotSubPage = switchPivotSubPage;
window.switchPivotBrand = switchPivotBrand;
window.switchPivotTab = switchPivotTab;
window.runTopVarian = runTopVarian;
window.runPivot = runPivot;
window.exportPivotExcel = exportPivotExcel;
window.exportPivotCSV = exportPivotCSV;
