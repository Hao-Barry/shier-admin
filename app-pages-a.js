/* =========================================================
   页面：总览驾驶舱 / 门店 / 商品 / 库存
   ========================================================= */

let gradSeq = 0;

/* ---------- 图表 ---------- */

function sparkline(values, { w = 130, h = 36, color = 'var(--brand-2)' } = {}) {
  if (!values || values.length < 2) return '';
  const max = Math.max(...values, 1);
  const min = Math.min(0, ...values);
  const x = i => 2 + i * (w - 4) / (values.length - 1);
  const y = v => h - 4 - ((v - min) / ((max - min) || 1)) * (h - 10);
  const pts = values.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const id = 'sg' + (gradSeq++);
  return `
    <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" class="spark" aria-hidden="true">
      <defs>
        <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="${color}" stop-opacity=".22"/>
          <stop offset="1" stop-color="${color}" stop-opacity="0"/>
        </linearGradient>
      </defs>
      <polygon points="2,${h - 2} ${pts} ${w - 2},${h - 2}" fill="url(#${id})"/>
      <polyline points="${pts}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>
    </svg>`;
}

function areaChart(values, labels, { h = 210, unit = '¥' } = {}) {
  const w = 680;
  const padL = 46, padR = 12, padT = 14, padB = 28;
  const max = Math.max(...values, 1) * 1.12;
  const X = i => padL + i * (w - padL - padR) / Math.max(values.length - 1, 1);
  const Y = v => padT + (h - padT - padB) * (1 - v / max);
  const pts = values.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' ');
  const area = `M ${X(0).toFixed(1)},${h - padB} L ${values.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(' L ')} L ${X(values.length - 1).toFixed(1)},${h - padB} Z`;
  const id = 'ag' + (gradSeq++);

  const grid = [0, 0.5, 1].map(t => {
    const v = max * t;
    const y = Y(v);
    return `<line x1="${padL}" x2="${w - padR}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" class="grid-line"/>
      <text x="${padL - 9}" y="${(y + 3.5).toFixed(1)}" class="axis" text-anchor="end">${unit}${Math.round(v)}</text>`;
  }).join('');

  const xLabels = labels.map((l, i) => i % 2 === 0
    ? `<text x="${X(i).toFixed(1)}" y="${h - 8}" class="axis" text-anchor="middle">${l}</text>` : '').join('');

  const dots = values.map((v, i) => `<circle cx="${X(i).toFixed(1)}" cy="${Y(v).toFixed(1)}" r="3" class="dotc"/>`).join('');

  return `
    <svg viewBox="0 0 ${w} ${h}" class="chart" role="img" aria-label="近7日销售趋势">
      <defs>
        <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="var(--brand-2)" stop-opacity=".20"/>
          <stop offset="1" stop-color="var(--brand-2)" stop-opacity="0"/>
        </linearGradient>
      </defs>
      ${grid}
      <path d="${area}" fill="url(#${id})"/>
      <polyline points="${pts}" class="line-path" pathLength="1"/>
      ${dots}
      ${xLabels}
    </svg>`;
}

function divergingBars(values, labels) {
  const w = 520, h = 210;
  const padL = 14, padR = 10, padT = 22, padB = 28;
  const maxAbs = Math.max(...values.map(v => Math.abs(v)), 1);
  const mid = padT + (h - padT - padB) / 2;
  const step = (w - padL - padR) / values.length;
  const bw = Math.min(step * 0.44, 30);

  const bars = values.map((v, i) => {
    const cx = padL + step * i + step / 2;
    const bh = Math.abs(v) / maxAbs * ((h - padT - padB) / 2);
    const y = v >= 0 ? mid - bh : mid;
    const color = v >= 0 ? 'bar-pos' : 'bar-neg';
    const label = v === 0 ? '' : `<text x="${cx}" y="${v >= 0 ? y - 6 : y + bh + 12}" text-anchor="middle" class="bar-val">${v > 0 ? '+' : ''}${v}</text>`;
    return `<rect x="${(cx - bw / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(bh, v === 0 ? 1.5 : 1).toFixed(1)}" rx="3" class="${v === 0 ? '' : color}" ${v === 0 ? 'fill="var(--line-2)"' : ''}/>
      ${label}`;
  }).join('');

  const ticks = labels.map((l, i) => `<text x="${(padL + step * i + step / 2).toFixed(1)}" y="${h - 8}" text-anchor="middle" class="axis">${l}</text>`).join('');

  return `
    <svg viewBox="0 0 ${w} ${h}" class="chart" role="img" aria-label="近7日积分变动">
      <line x1="${padL}" x2="${w - padR}" y1="${mid}" y2="${mid}" stroke="var(--line)" stroke-width="1"/>
      <text x="${padL}" y="${mid - 6}" class="axis">0</text>
      ${bars}${ticks}
    </svg>`;
}

function donutChart(items) {
  const total = items.reduce((a, b) => a + b.value, 0) || 1;
  const r = 52, cx = 86, cy = 86, C = 2 * Math.PI * r;
  let acc = 0;
  const colors = ['#1b35a8', '#3d6bff', '#6d90ff', '#98b2ff', '#bccdff', '#dde6ff'];

  const segs = items.map((it, i) => {
    const len = C * it.value / total;
    const seg = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${colors[i % colors.length]}"
      stroke-width="16" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}"
      stroke-dashoffset="${(-acc).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" opacity=".95"/>`;
    acc += len;
    return seg;
  }).join('');

  const legend = items.map((it, i) => `
    <div class="dl-row">
      <i style="background:${colors[i % colors.length]}"></i>
      <span>${it.name}</span>
      <b>¥${money(it.value)}</b>
      <em>${Math.round(it.value / total * 100)}%</em>
    </div>`).join('');

  return `
    <div class="donut-wrap">
      <div class="donut">
        <svg viewBox="0 0 172 172" class="chart" role="img" aria-label="品类销售占比">
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--surface-3)" stroke-width="16"/>
          ${segs}
          <text x="${cx}" y="${cy - 2}" text-anchor="middle" style="font-family:var(--font-serif);font-size:18px;font-weight:700;fill:var(--ink)">¥${money(total)}</text>
          <text x="${cx}" y="${cy + 17}" text-anchor="middle" class="axis">明细汇总</text>
        </svg>
      </div>
      <div class="donut-legend">${legend}</div>
    </div>`;
}

/* ---------- 派生统计 ---------- */

function storeSales(id) {
  return sumAmount(DB.orders.filter(o => o.store_id === id));
}

function storeOrderCount(id) {
  return DB.orders.filter(o => o.store_id === id).length;
}

function productSales(id) {
  let qty = 0, amount = 0;
  DB.details.forEach(d => {
    if (d.product_id === id) { qty += d.quantity; amount += d.subtotal; }
  });
  return { qty, amount };
}

function categorySales() {
  const map = {};
  DB.details.forEach(d => {
    const p = productOf(d.product_id);
    if (!map[p.category]) map[p.category] = 0;
    map[p.category] += d.subtotal;
  });
  return Object.entries(map).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
}

function storeHealth(id) {
  const rows = DB.inventory.filter(r => r.store_id === id);
  return {
    total: rows.length,
    healthy: rows.filter(r => invStatus(r) === 'healthy').length,
    low: rows.filter(r => invStatus(r) === 'low').length,
    out: rows.filter(r => invStatus(r) === 'out').length
  };
}

/* ---------- 总览驾驶舱 ---------- */

function kpiCard({ label, value, unit = '', delta, deltaKind = 'flat', note, spark, alert }) {
  const arrow = deltaKind === 'up' ? '▲' : deltaKind === 'down' ? '▼' : '—';
  return `
    <article class="card kpi">
      <div class="kpi-top">
        <span class="kpi-label">${label}</span>
        ${alert ? tag(alert, 'bad') : ''}
      </div>
      <div class="kpi-num">${unit ? `<span class="unit">${unit}</span>` : ''}${value}</div>
      <div class="kpi-foot">
        ${delta ? `<span class="delta ${deltaKind}">${arrow} ${delta}</span>` : ''}
        <span>${note}</span>
      </div>
      ${spark ? `<div class="kpi-spark">${sparkline(spark)}</div>` : ''}
    </article>`;
}

function renderDashboard() {
  const tOrders = todayOrders();
  const tSales = sumAmount(tOrders);
  const yOrders = DB.orders.filter(o => dateOf(o.transaction_time) === '2026-12-02');
  const ySales = sumAmount(yOrders);
  const tAov = tOrders.length ? tSales / tOrders.length : 0;
  const yAov = yOrders.length ? ySales / yOrders.length : 0;
  const salesTrend = [120, 0, 0, 180, 950, 340];
  const dayLabels = ['11-28', '11-29', '11-30', '12-01', '12-02', '12-03'];
  const lowCount = lowStockRows().length;
  const outCount = outStockRows().length;
  const pointsToday = DB.points.filter(p => dateOf(p.change_time) === TODAY).reduce((a, p) => a + p.change_points, 0);
  const pointsSeries = [12, 0, 0, 3, 65, 34];

  const kpis = [
    kpiCard({
      label: '今日销售额', unit: '¥', value: money(tSales),
      delta: '64.2%', deltaKind: 'down', note: `较昨日 ¥${money(ySales)}`,
      spark: salesTrend
    }),
    kpiCard({
      label: '今日订单', value: tOrders.length, delta: '0%', deltaKind: 'flat',
      note: `较昨日 ${yOrders.length} 单`, spark: [0, 0, 0, 1, 2, 2]
    }),
    kpiCard({
      label: '客单价', unit: '¥', value: money(tAov),
      delta: '64.2%', deltaKind: 'down', note: `昨日 ¥${money(yAov)}`
    }),
    kpiCard({
      label: '会员消费占比', value: '100.0%',
      note: '订单必须关联会员'
    }),
    kpiCard({
      label: '低库存', value: lowCount, note: 'stock ≤ replenish_threshold',
      spark: [4, 5, 5, 5, 5, 5]
    }),
    kpiCard({
      label: '断货', value: outCount, note: 'stock = 0', alert: '立即处理',
      spark: [0, 0, 0, 1, 1, 1]
    })
  ].join('');

  const stores = DB.stores.map(s => ({ ...s, amount: storeSales(s.store_id) })).sort((a, b) => b.amount - a.amount);
  const maxStore = Math.max(...stores.map(s => s.amount), 1);
  const storeRows = stores.map((s, i) => `
    <div class="rank-row">
      <span class="rank-idx">${String(i + 1).padStart(2, '0')}</span>
      <div class="rank-main">
        <div class="rank-top"><span class="rank-name">${s.store_name}</span><span class="rank-val">¥${money(s.amount)}</span></div>
        <div class="bar"><i style="--w:${(s.amount / maxStore * 100).toFixed(1)}%"></i></div>
      </div>
    </div>`).join('');

  const topProducts = DB.products.map(p => ({ ...p, ...productSales(p.product_id) }))
    .filter(p => p.amount > 0).sort((a, b) => b.amount - a.amount).slice(0, 5);

  const productRows = topProducts.map((p, i) => `
    <div class="product-line">
      <span class="pl-rank ${i === 0 ? 'top' : ''}">${i + 1}</span>
      <div class="pl-main">
        <div class="pl-name" title="${attr(p.product_name)}">${p.product_name}</div>
        <div class="pl-meta">${p.product_id} · ${p.category} · 销量 ${p.qty}</div>
      </div>
      <span class="pl-amt">¥${money(p.amount)}</span>
    </div>`).join('');

  const anomalyLinks = `
    <div class="alert-line">
      <span class="alert-ic bad">!</span>
      <div class="alert-main"><b>断货 1 个库存点</b><span>国贸店 · 乐事原味薯片</span></div>
      <button class="link-arrow" data-action="jump-inv" data-status="out">去处理 →</button>
    </div>
    <div class="alert-line">
      <span class="alert-ic warn">!</span>
      <div class="alert-main"><b>低库存 ${lowCount} 个库存点</b><span>低于补货阈值，建议今日补货</span></div>
      <button class="link-arrow" data-action="jump-inv" data-status="low">查看矩阵 →</button>
    </div>
    <div class="alert-line">
      <span class="alert-ic warn">¥</span>
      <div class="alert-main"><b>金额校验异常 1 笔</b><span>T20261202001 · 偏差 ¥10.00</span></div>
      <button class="link-arrow" data-action="jump-order" data-id="T20261202001">查看订单 →</button>
    </div>
    <div class="alert-line">
      <span class="alert-ic info">P</span>
      <div class="alert-main"><b>积分余额待核验 1 位会员</b><span>刘洋 · 暂无积分流水</span></div>
      <button class="link-arrow" data-action="jump-member" data-id="M005">会员 360 →</button>
    </div>
    <div class="alert-line">
      <span class="alert-ic warn">⌛</span>
      <div class="alert-main"><b>效期预警 ${expiringBatchRows().length} 个批次</b><span>${(() => { const b = expiringBatchRows()[0]; return b ? `${storeOf(b.store_id).store_name} · ${productOf(b.product_id).product_name} · ${daysFromToday(b.expiry_date)} 天内到期` : '暂无临期批次'; })()}</span></div>
      <button class="link-arrow" data-action="jump-batches">查看批次 →</button>
    </div>
    <div class="alert-line">
      <span class="alert-ic info">⇥</span>
      <div class="alert-main"><b>采购待收货 ${pendingPurchaseRows().length} 单</b><span>PO20261203001 · 国贸店 · 预计 12-04 到货</span></div>
      <button class="link-arrow" data-action="jump-purchase">查看订货 →</button>
    </div>`;

  return head(
    '01 / 运营驾驶舱',
    '总览驾驶舱',
    `实时经营数据：${DB.stores.length} 家门店 / ${DB.products.length} 个商品 / ${DB.orders.length} 笔订单 / ${DB.inventory.length} 个库存点`,
    `<a class="btn" href="#/analytics">数据分析 ${icon('arrow')}</a>
     <a class="btn" href="#/anomalies">异常中心 ${tag(anomalyTotal() + ' 项', 'bad')}</a>`
  ) + pageBody(`
    <div class="kpi-grid">${kpis}</div>

    <div class="grid g12">
      ${card({
        cls: 'span-7',
        title: '近 7 日销售额',
        sub: '按时间汇总的订单金额',
        head: `<div class="legend"><span class="legend-item"><i style="background:var(--brand-2)"></i>日销售额</span></div>`,
        body: `<div class="chart-wrap">${areaChart(salesTrend, dayLabels)}</div>
               <div class="note">今日 ${money(tSales)}，较昨日下降 64.2%；峰值出现在 12-02（¥${money(ySales)}）。样例数据共 6 笔订单。</div>`
      })}
      ${card({
        cls: 'span-5',
        title: '门店销售排行',
        sub: '按门店汇总 · 近 7 日',
        body: storeRows
      })}

      ${card({
        cls: 'span-5',
        title: '商品销售 TOP 5',
        sub: '按件均价 · 近 7 日',
        body: productRows
      })}
      ${card({
        cls: 'span-4',
        title: '积分变动趋势',
        sub: '积分净变动 · 近 7 日',
        head: `<span class="tag info">今日 +${pointsToday}</span>`,
        body: `<div class="chart-wrap">${divergingBars(pointsSeries, dayLabels)}</div>
               <div class="note">12-02 净变动 +65（王磊 +45、李娜 -30、陈静 +50）；12-03 净变动 +34。</div>`
      })}
      ${card({
        cls: 'span-3',
        title: '异常速览',
        sub: '库存 / 金额 / 积分一致性',
        body: anomalyLinks
      })}
    </div>`);
}

/* ---------- 门店管理 ---------- */

function renderStores() {
  const cards = DB.stores.map(s => {
    const h = storeHealth(s.store_id);
    const manager = DB.employees.find(e => e.store_id === s.store_id && e.role_id === 'R02');
    const okPct = h.healthy / h.total * 100;
    const lowPct = h.low / h.total * 100;
    const outPct = h.out / h.total * 100;
    return `
      <article class="card store-card hoverable">
        <div class="store-top">
          <div>
            <div class="store-code">${s.store_id}</div>
            <div class="store-name">${s.store_name}</div>
          </div>
          ${tag(h.out ? `${h.out} 断货` : h.low ? `${h.low} 低库存` : '库存健康', h.out ? 'bad' : h.low ? 'warn' : 'ok', true)}
        </div>
        <div class="store-addr">${icon('pin')} ${s.address}<br/>${icon('phone')} ${s.phone}</div>
        <div class="store-manager">店长 · ${manager ? `${manager.employee_name} <span class="mono">${manager.employee_no}</span>` : '未配置'}</div>
        <div class="health-bar" title="库存健康：健康 ${h.healthy} / 低库存 ${h.low} / 断货 ${h.out}">
          <i class="ok" style="width:${okPct}%"></i>
          <i class="low" style="width:${lowPct}%"></i>
          <i class="out" style="width:${outPct}%"></i>
        </div>
        <div class="legend">
          <span class="legend-item"><i style="background:var(--ok);opacity:.6"></i>健康 ${h.healthy}</span>
          <span class="legend-item"><i style="background:var(--warn)"></i>低库存 ${h.low}</span>
          <span class="legend-item"><i style="background:var(--danger)"></i>断货 ${h.out}</span>
        </div>
        <div class="store-stats">
          <div class="store-stat"><span>近 7 日销售</span><b>¥${money(storeSales(s.store_id))}</b></div>
          <div class="store-stat"><span>订单数</span><b>${storeOrderCount(s.store_id)}</b></div>
          <div class="store-stat"><span>库存点</span><b>${h.total}</b></div>
        </div>
        <div class="store-actions">
          <button class="btn sm" data-action="store-inv" data-store="${s.store_id}">查看库存</button>
          <button class="btn sm" data-action="store-orders" data-store="${s.store_id}">查看订单</button>
        </div>
      </article>`;
  }).join('');

  return head(
    '02 / 门店网络',
    '门店管理',
    '门店基础信息、库存健康度与近 7 日销售表现',
    `<button class="btn primary" data-action="data-new" data-table="Store">新增门店</button>
     <a class="btn" href="#/analytics">门店对比分析 ${icon('arrow')}</a>`
  ) + pageBody(`
    <div class="store-grid">${cards}</div>
  `);
}

/* ---------- 商品管理 ---------- */

function productFiltered() {
  const q = state.products.q.trim().toLowerCase();
  return DB.products.filter(p => {
    const okQ = !q || p.product_name.toLowerCase().includes(q) || p.product_id.toLowerCase().includes(q);
    const okC = state.products.cat === 'ALL' || p.category === state.products.cat;
    return okQ && okC;
  });
}

function productsListHtml() {
  const list = productFiltered();
  if (!list.length) {
    return emptyState({ title: '没有匹配的商品', desc: '尝试更换关键词或品类筛选。' });
  }

  const rows = list.map(p => {
    const inv = DB.inventory.filter(r => r.product_id === p.product_id);
    const totalStock = inv.reduce((a, r) => a + r.stock_quantity, 0);
    const warnStores = inv.filter(r => invStatus(r) !== 'healthy').length;
    const sales = productSales(p.product_id);
    return `
      <tr class="clickable" data-action="open-product" data-id="${p.product_id}">
        <td class="row-id">${p.product_id}</td>
        <td class="strong">${p.product_name}</td>
        <td>${tag(p.category, 'mute')}</td>
        <td class="num right">¥${money(p.unit_price)}</td>
        <td class="num right strong">${totalStock}</td>
        <td>${warnStores ? tag(`${warnStores} 家门店预警`, 'warn', true) : tag('全部健康', 'ok', true)}</td>
        <td class="num right">${sales.qty}</td>
        <td class="num right">¥${money(sales.amount)}</td>
        <td><button class="btn sm ghost" data-action="open-product" data-id="${p.product_id}">商品 360</button></td>
      </tr>`;
  }).join('');

  return `
    <div class="table-wrap">
      <table class="table">
        <thead><tr>
          <th>商品ID</th><th>商品名称</th><th>品类</th><th class="right">售价</th>
          <th class="right">总库存</th><th>库存状态</th><th class="right">近 7 日销量</th><th class="right">近 7 日销售额</th><th></th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <div class="pager"><span class="pager-info">共 ${list.length} 个商品</span></div>`;
}

function renderProducts() {
  const cats = [...new Set(DB.products.map(p => p.category))];
  return head(
    '03 / 商品目录',
    '商品管理',
    '商品目录与价格信息，支持搜索与品类筛选，点击行查看商品详情',
    `<button class="btn primary" data-action="data-new" data-table="Product">新增商品</button>
     <a class="btn" href="#/inventory">前往库存中心 ${icon('arrow')}</a>`
  ) + pageBody(`
    <div class="filter-bar">
      <label class="field">${icon('search')}<input class="input" data-filter="products-q" value="${attr(state.products.q)}" placeholder="搜索商品名称或 product_id" /></label>
      <select class="select" data-filter="products-cat">
        <option value="ALL">全部品类</option>
        ${cats.map(c => `<option value="${c}" ${state.products.cat === c ? 'selected' : ''}>${c}</option>`).join('')}
      </select>
      <span class="filter-spacer"></span>
      <span class="result-count" id="products-count">${productFiltered().length} / ${DB.products.length} 个商品</span>
    </div>
    ${card({ title: '商品列表', sub: '售价保留两位小数 · 总库存与销量为汇总值', body: `<div id="products-list">${productsListHtml()}</div>` })}
  `);
}

/* ---------- 库存中心 ---------- */

function invFilteredRows() {
  return DB.inventory.filter(r => {
    const okStore = state.inv.store === 'ALL' || r.store_id === state.inv.store;
    const p = productOf(r.product_id);
    const okCat = state.inv.cat === 'ALL' || p.category === state.inv.cat;
    const okStatus = state.inv.status === 'ALL' || invStatus(r) === state.inv.status;
    return okStore && okCat && okStatus;
  });
}

function heatmapHtml() {
  const stores = DB.stores.filter(s => state.inv.store === 'ALL' || s.store_id === state.inv.store);
  const products = DB.products.filter(p => state.inv.cat === 'ALL' || p.category === state.inv.cat);
  if (!products.length) return emptyState({ mini: true, title: '该品类暂无商品' });

  const template = `grid-template-columns:138px repeat(${products.length}, minmax(72px, 1fr));`;
  let html = `<div class="hm" style="${template}"><div class="hm-col"></div>`;
  products.forEach(p => {
    html += `<div class="hm-col" title="${attr(p.product_name)}">${p.product_name}</div>`;
  });

  let idx = 0;
  stores.forEach(s => {
    html += `<div class="hm-row">${s.store_name}<br/><small>${s.store_id}</small></div>`;
    products.forEach(p => {
      const row = invOf(s.store_id, p.product_id);
      const st = invStatus(row);
      const qty = row ? row.stock_quantity : 0;
      const thr = row ? row.replenish_threshold : 0;
      const ratio = thr ? qty / thr : 0;
      const level = st === 'healthy' ? (ratio >= 2.6 ? 'h2' : ratio >= 1.4 ? 'h1' : 'h0') : st;
      const dim = state.inv.status !== 'ALL' && st !== state.inv.status ? ' dim' : '';
      const tip = `<b>${s.store_name}</b><br/>${p.product_name}<br/>库存 <b>${qty}</b> 件 · 阈值 ${thr}<br/>状态：${invStatusText(st)}`;
      html += `
        <button type="button" class="hm-cell ${level}${dim}" data-action="open-inv" data-store="${s.store_id}" data-product="${p.product_id}"
          data-tip="${attr(tip)}" style="animation-delay:${Math.min(idx * 5, 150)}ms" aria-label="${s.store_name} ${p.product_name}，库存 ${qty}，补货阈值 ${thr}，${invStatusText(st)}">
          <span>${qty}</span>${st !== 'healthy' ? '<i class="breathe"></i>' : ''}
        </button>`;
      idx++;
    });
  });
  html += '</div>';
  return html;
}

function lowStockTableHtml() {
  const rows = invFilteredRows()
    .filter(r => invStatus(r) !== 'healthy')
    .sort((a, b) => {
      const sa = invStatus(a) === 'out' ? 0 : 1;
      const sb = invStatus(b) === 'out' ? 0 : 1;
      if (sa !== sb) return sa - sb;
      return (a.stock_quantity - a.replenish_threshold) - (b.stock_quantity - b.replenish_threshold);
    });

  if (!rows.length) {
    return emptyState({ mini: true, title: '当前筛选下没有预警库存', desc: '低库存与断货库存点会在此集中展示。' });
  }

  const list = rows.map(r => {
    const p = productOf(r.product_id);
    const s = storeOf(r.store_id);
    const st = invStatus(r);
    const gap = Math.max(r.replenish_threshold - r.stock_quantity, 0);
    const suggest = Math.max(r.replenish_threshold * 2 - r.stock_quantity, 0);
    return `
      <tr class="clickable" data-action="open-inv" data-store="${r.store_id}" data-product="${r.product_id}">
        <td>${s.store_name}<span class="muted tiny"> · ${s.store_id}</span></td>
        <td class="strong">${p.product_name}</td>
        <td class="num right ${st === 'out' ? 'strong' : ''}">${r.stock_quantity}</td>
        <td class="num right muted">${r.replenish_threshold}</td>
        <td class="num right">${gap}</td>
        <td>${invTag(r)}</td>
        <td class="num right">${suggest}</td>
        <td><button class="btn sm ghost" data-action="open-inv" data-store="${r.store_id}" data-product="${r.product_id}">处理</button></td>
      </tr>`;
  }).join('');

  return `
    <div class="table-wrap">
      <table class="table">
        <thead><tr>
          <th>门店</th><th>商品</th><th class="right">库存数量</th><th class="right">补货阈值</th>
          <th class="right">缺口</th><th>状态</th><th class="right">建议补货量 <span class="muted">*</span></th><th></th>
        </tr></thead>
        <tbody>${list}</tbody>
      </table>
    </div>
    <div class="note">* 建议补货量 = 补货阈值 × 2 − 当前库存，仅作参考；所有调整动作需二次确认。</div>`;
}

function invRegionHtml() {
  return heatmapHtml() + lowStockTableHtml();
}

function renderInventory() {
  const all = DB.inventory;
  const healthy = all.filter(r => invStatus(r) === 'healthy').length;
  const low = all.filter(r => invStatus(r) === 'low').length;
  const out = all.filter(r => invStatus(r) === 'out').length;
  const cats = [...new Set(DB.products.map(p => p.category))];

  return head(
    '04 / 库存网络',
    '库存中心',
    '门店与商品的库存矩阵，低于补货阈值预警，库存为 0 标记断货',
    `<button class="btn" data-action="refresh">刷新快照 ${icon('refresh')}</button>`
  ) + pageBody(`
    <div class="stat-strip">
      <div class="stat-box"><div class="lbl">库存点</div><div class="val">${all.length}<small>行</small></div></div>
      <div class="stat-box"><div class="lbl">健康</div><div class="val">${healthy}<small>行</small></div></div>
      <div class="stat-box"><div class="lbl">低库存</div><div class="val" style="color:var(--warn)">${low}<small>行</small></div></div>
      <div class="stat-box"><div class="lbl">断货</div><div class="val" style="color:var(--danger)">${out}<small>行</small></div></div>
    </div>

    <div class="filter-bar">
      <select class="select" data-filter="inv-store">
        <option value="ALL">全部门店</option>
        ${DB.stores.map(s => `<option value="${s.store_id}" ${state.inv.store === s.store_id ? 'selected' : ''}>${s.store_name}</option>`).join('')}
      </select>
      <select class="select" data-filter="inv-cat">
        <option value="ALL">全部品类</option>
        ${cats.map(c => `<option value="${c}" ${state.inv.cat === c ? 'selected' : ''}>${c}</option>`).join('')}
      </select>
      <div class="seg">
        ${[['ALL', '全部'], ['healthy', '健康'], ['low', '低库存'], ['out', '断货']].map(([v, l]) =>
          `<button class="${state.inv.status === v ? 'on' : ''}" data-action="inv-status" data-status="${v}">${l}</button>`).join('')}
      </div>
      <span class="filter-spacer"></span>
      <span class="result-count">悬浮单元格查看阈值 · 点击下钻库存详情</span>
    </div>

    ${card({
      title: '门店 × 商品库存矩阵',
      sub: '颜色深浅表示库存相对阈值的充裕度',
      head: `<div class="hm-legend">
        <span class="legend-item"><i style="background:color-mix(in srgb,var(--brand-2) 20%,transparent)"></i>充裕</span>
        <span class="legend-item"><i style="background:color-mix(in srgb,var(--warn) 16%,transparent);border-color:color-mix(in srgb,var(--warn) 40%,transparent)"></i>低库存</span>
        <span class="legend-item"><i style="background:color-mix(in srgb,var(--danger) 16%,transparent);border-color:color-mix(in srgb,var(--danger) 40%,transparent)"></i>断货</span>
      </div>`,
      body: `<div class="hm-wrap" id="hm-wrap">${heatmapHtml()}</div>`
    })}

    ${card({
      title: '待补货清单',
      sub: '仅展示低库存 / 断货库存点 · 按严重程度排序',
      cls: 'mt-16',
      body: `<div id="inv-list">${lowStockTableHtml()}</div>`
    })}
  `);
}

/* 库存筛选后的区域更新 */
function updateInvRegion() {
  const wrap = $('#hm-wrap');
  if (wrap) wrap.innerHTML = heatmapHtml();
  const list = $('#inv-list');
  if (list) list.innerHTML = lowStockTableHtml();
}
