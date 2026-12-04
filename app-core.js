/* =========================================================
   拾贰 · 数据后台 — 公共状态 / 基础工具
   严格使用现有表与字段，不新增业务字段。
   ========================================================= */

/* =========================================================
   拾贰 · 数据后台 — 公共状态 / 基础工具
   数据由服务端 /api/bootstrap 注入，见 app-api.js。
   ========================================================= */

const DB = {};

const pad2 = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const TODAY = ymd(new Date());
const LAST7_FROM = (() => { const d = new Date(); d.setDate(d.getDate() - 6); return ymd(d); })();
const PAGE_GROUPS = [
  { label: '经营', ids: ['dashboard', 'stores'] },
  { label: '商品与库存', ids: ['products', 'inventory', 'batches', 'stockops'] },
  { label: '供应链', ids: ['purchase'] },
  { label: '交易', ids: ['orders', 'settlement'] },
  { label: '会员', ids: ['members', 'points'] },
  { label: '营销', ids: ['promotions'] },
  { label: '数据与风控', ids: ['analytics', 'anomalies'] },
  { label: '系统', ids: ['system', 'data'] }
];

const PAGES = {
  dashboard: { id: 'dashboard', group: '经营', label: '总览驾驶舱', icon: 'grid', render: () => renderDashboard() },
  stores: { id: 'stores', group: '经营', label: '门店管理', icon: 'store', render: () => renderStores() },
  products: { id: 'products', group: '商品与库存', label: '商品管理', icon: 'box', render: () => renderProducts() },
  inventory: { id: 'inventory', group: '商品与库存', label: '库存中心', icon: 'layers', render: () => renderInventory() },
  batches: { id: 'batches', group: '商品与库存', label: '效期与批次', icon: 'calendar', render: () => renderBatches() },
  stockops: { id: 'stockops', group: '商品与库存', label: '库存作业', icon: 'swap', render: () => renderStockOps() },
  purchase: { id: 'purchase', group: '供应链', label: '采购与收货', icon: 'truck', render: () => renderPurchase() },
  orders: { id: 'orders', group: '交易', label: '销售订单', icon: 'receipt', render: () => renderOrders() },
  settlement: { id: 'settlement', group: '交易', label: '收银对账', icon: 'wallet', render: () => renderSettlement() },
  members: { id: 'members', group: '会员', label: '会员与积分', icon: 'users', render: () => renderMembers() },
  points: { id: 'points', group: '会员', label: '积分流水', icon: 'spark', render: () => renderPoints() },
  promotions: { id: 'promotions', group: '营销', label: '促销与优惠券', icon: 'tag', render: () => renderPromotions() },
  analytics: { id: 'analytics', group: '数据与风控', label: '数据分析', icon: 'chart', render: () => renderAnalytics() },
  anomalies: { id: 'anomalies', group: '数据与风控', label: '异常中心', icon: 'alert', render: () => renderAnomalies() },
  system: { id: 'system', group: '系统', label: '权限与审计', icon: 'shield', render: () => renderSystem() },
  data: { id: 'data', group: '系统', label: '数据管理', icon: 'list', render: () => renderData() }
};

const state = {
  view: 'dashboard',
  theme: 'light',
  demo: 'normal',
  refreshing: false,
  pulse: false,
  orders: { q: '', store: 'ALL', member: 'ALL', range: 'ALL', sortKey: 'transaction_time', sortDir: -1, page: 1, pageSize: 5 },
  members: { q: '', sort: 'points' },
  products: { q: '', cat: 'ALL' },
  inv: { store: 'ALL', cat: 'ALL', status: 'ALL' },
  points: { member: 'ALL', type: 'ALL', range: 'ALL', mode: 'timeline' },
  analytics: { store: 'ALL' },
  batches: { store: 'ALL', status: 'ALL' },
  stockops: { tab: 'ledger', store: 'ALL', type: 'ALL' },
  purchase: { status: 'ALL' },
  settlement: { tab: 'shift', store: 'ALL' },
  system: { tab: 'employees' },
  anom: { out: true, low: false, mismatch: true, points: true, expiry: true, ledger: false, payment: false, shift: false, purchase: true },
  data: { table: 'product', page: 1, pageSize: 20, q: '', rows: [], total: 0, loading: false }
};

/* ---------- 基础工具 ---------- */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const money = n => Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const zero = n => (Math.abs(Number(n)) < 0.005 ? 0 : Number(n));
const attr = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
const dateOf = t => t.slice(0, 10);
const clockOf = t => t.slice(11, 16);

const storeOf = id => DB.stores.find(s => s.store_id === id);
const productOf = id => DB.products.find(p => p.product_id === id);
const memberOf = id => DB.members.find(m => m.member_id === id);
const orderOf = id => DB.orders.find(o => o.transaction_id === id);
const invOf = (s, p) => DB.inventory.find(r => r.store_id === s && r.product_id === p);
const detailsOf = tx => DB.details.filter(d => d.transaction_id === tx);
const detailSumOf = tx => detailsOf(tx).reduce((a, d) => a + d.subtotal, 0);
const ordersOfMember = id => DB.orders.filter(o => o.member_id === id).sort((a, b) => b.transaction_time.localeCompare(a.transaction_time));
const logsOfMember = id => DB.points.filter(p => p.member_id === id).sort((a, b) => a.change_time.localeCompare(b.change_time));
const memberSpend = id => ordersOfMember(id).reduce((a, o) => a + o.total_amount, 0);

const supplierOf = id => DB.suppliers.find(s => s.supplier_id === id);
const employeeOf = id => DB.employees.find(e => e.employee_id === id);
const shiftOf = id => DB.shifts.find(s => s.shift_id === Number(id));
const batchOf = id => DB.batches.find(b => b.batch_id === Number(id));
const roleOf = id => DB.roles.find(r => r.role_id === id);
const memberLevelOf = id => DB.memberLevels.find(l => l.level_id === id);
const purchaseOf = id => DB.purchaseOrders.find(p => p.purchase_id === Number(id));
const purchaseItemsOf = id => DB.purchaseOrderItems.filter(i => i.purchase_id === Number(id));
const receiptOfPurchase = id => DB.goodsReceipts.filter(r => r.purchase_id === Number(id));
const paymentsOf = tx => DB.payments.filter(p => p.transaction_id === tx);
const paymentSumOf = tx => paymentsOf(tx).reduce((a, p) => a + p.amount, 0);

function paymentCheck(o) {
  const sum = paymentSumOf(o.transaction_id);
  const diff = Number((sum - o.total_amount).toFixed(2));
  return { sum, diff, ok: Math.abs(diff) < 0.005 };
}

function daysFromToday(dateStr) {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  const [ty, tm, td] = TODAY.split('-').map(Number);
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(ty, tm - 1, td)) / 86400000);
}

function batchStatusOf(b) {
  const days = daysFromToday(b.expiry_date);
  if (days < 0) return 'expired';
  if (days <= 2) return 'expiring';
  return 'normal';
}

function batchStatusText(st) {
  return st === 'expired' ? '已过期' : st === 'expiring' ? '临期' : '正常';
}

function batchTag(b) {
  const st = batchStatusOf(b);
  return tag(batchStatusText(st), st === 'expired' ? 'bad' : st === 'expiring' ? 'warn' : 'ok', true);
}

function batchesOf(store, product) {
  return DB.batches.filter(b => b.store_id === store && b.product_id === product);
}

function batchSumOf(store, product) {
  return batchesOf(store, product).reduce((a, b) => a + b.quantity_on_hand, 0);
}

function latestLedgerOf(store, product) {
  return DB.inventoryTransactions
    .filter(t => t.store_id === store && t.product_id === product)
    .sort((a, b) => (a.created_at.localeCompare(b.created_at)) || (a.movement_id - b.movement_id))
    .slice(-1)[0] || null;
}

function ledgerCheckRows() {
  return DB.inventory.map(row => {
    const latest = latestLedgerOf(row.store_id, row.product_id);
    const ledger = latest ? latest.stock_after : null;
    return { ...row, latest, ledger, diff: ledger === null ? null : row.stock_quantity - ledger };
  });
}

function ledgerIssues() {
  return ledgerCheckRows().filter(r => r.diff === null ? false : Math.abs(r.diff) > 0.005);
}

function batchCheckRows() {
  return DB.inventory.map(row => {
    const batchTotal = batchSumOf(row.store_id, row.product_id);
    const hasBatch = batchesOf(row.store_id, row.product_id).length > 0;
    return { ...row, batchTotal, hasBatch, diff: hasBatch ? row.stock_quantity - batchTotal : 0 };
  });
}

function batchIssues() {
  return batchCheckRows().filter(r => Math.abs(r.diff) > 0.005);
}

function expiringBatchRows() {
  return DB.batches
    .filter(b => b.quantity_on_hand > 0 && daysFromToday(b.expiry_date) <= 7)
    .sort((a, b) => a.expiry_date.localeCompare(b.expiry_date));
}

function expiredBatchRows() {
  return DB.batches.filter(b => batchStatusOf(b) === 'expired');
}

function pendingPurchaseRows() {
  return DB.purchaseOrders.filter(po => purchaseItemsOf(po.purchase_id).some(i => i.received_qty < i.ordered_qty));
}

function purchaseProgressOf(po) {
  const items = purchaseItemsOf(po.purchase_id);
  const ordered = items.reduce((a, i) => a + i.ordered_qty, 0);
  const received = items.reduce((a, i) => a + i.received_qty, 0);
  return { items, ordered, received, rate: ordered ? received / ordered * 100 : 0 };
}

function ordersOfShift(id) {
  return DB.orders.filter(o => o.shift_id === Number(id));
}

function shiftSummaryOf(sh) {
  const orders = ordersOfShift(sh.shift_id);
  const sales = orders.reduce((a, o) => a + o.total_amount, 0);
  const cash = orders.reduce((a, o) => a + paymentsOf(o.transaction_id).filter(p => p.payment_method === '现金').reduce((x, p) => x + p.amount, 0), 0);
  const expected = sh.closing_cash === null ? null : Number((sh.opening_cash + cash).toFixed(2));
  const diff = sh.closing_cash === null ? null : Number((sh.closing_cash - expected).toFixed(2));
  return { orders, sales, cash, expected, diff };
}

function paymentIssues() {
  return DB.orders.filter(o => !paymentCheck(o).ok);
}

function shiftIssues() {
  return DB.shifts.filter(sh => {
    const s = shiftSummaryOf(sh);
    return s.diff !== null && Math.abs(s.diff) > 0.005;
  });
}

function couponOf(id) {
  return DB.coupons.find(c => c.coupon_id === id);
}

function invStatus(row) {
  if (!row) return 'healthy';
  if (row.stock_quantity === 0) return 'out';
  if (row.stock_quantity <= row.replenish_threshold) return 'low';
  return 'healthy';
}

function invStatusText(status) {
  return status === 'out' ? '断货' : status === 'low' ? '低库存' : '健康';
}

function orderCheck(o) {
  const sum = detailSumOf(o.transaction_id);
  const diff = Number((o.total_amount - sum).toFixed(2));
  return { sum, diff, ok: Math.abs(diff) < 0.005 };
}

function memberCheck(m) {
  const logs = logsOfMember(m.member_id);
  if (!logs.length) return { state: 'none', logs };
  const last = logs[logs.length - 1];
  const diff = m.total_points - last.balance_after;
  return { state: Math.abs(diff) < 0.005 ? 'ok' : 'bad', logs, last, diff };
}

function lowStockRows() {
  return DB.inventory.filter(r => invStatus(r) === 'low');
}

function outStockRows() {
  return DB.inventory.filter(r => invStatus(r) === 'out');
}

function mismatchOrders() {
  return DB.orders.filter(o => !orderCheck(o).ok);
}

function pointsIssues() {
  return DB.members.filter(m => memberCheck(m).state !== 'ok');
}

function anomalyTotal() {
  return lowStockRows().length + outStockRows().length + mismatchOrders().length + pointsIssues().length
    + expiringBatchRows().length + ledgerIssues().length + batchIssues().length
    + paymentIssues().length + shiftIssues().length + pendingPurchaseRows().length;
}

function todayOrders() {
  return DB.orders.filter(o => dateOf(o.transaction_time) === TODAY);
}

function sumAmount(list) {
  return list.reduce((a, o) => a + o.total_amount, 0);
}

/* ---------- 图标 ---------- */

const ICONS = {
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"></rect><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"></rect><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"></rect><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"></rect>',
  store: '<path d="M4 10v9.5h16V10"></path><path d="M3 10l2-5.5h14L21 10"></path><path d="M3 10a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0"></path><path d="M9.5 19.5v-5h5v5"></path>',
  box: '<path d="M12 3.5l8 4.2v8.6l-8 4.2-8-4.2V7.7z"></path><path d="M4 7.7l8 4.2 8-4.2"></path><path d="M12 11.9v8.6"></path>',
  layers: '<path d="M12 3.5l8.5 4.3L12 12.1 3.5 7.8z"></path><path d="M3.5 12.2l8.5 4.3 8.5-4.3"></path><path d="M3.5 16.5l8.5 4.3 8.5-4.3"></path>',
  receipt: '<path d="M6 3.5h12v17l-3-1.8-3 1.8-3-1.8-3 1.8z"></path><path d="M9 8h6M9 11.5h6M9 15h4"></path>',
  users: '<circle cx="9" cy="8" r="3.2"></circle><path d="M3.5 20a5.5 5.5 0 0 1 11 0"></path><path d="M16 5.2a3 3 0 0 1 0 5.6"></path><path d="M17.5 14.4A5.2 5.2 0 0 1 20.5 19"></path>',
  spark: '<path d="M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z"></path><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"></path>',
  chart: '<path d="M4 20V10"></path><path d="M10 20V5"></path><path d="M16 20v-7"></path><path d="M21 20H3"></path>',
  alert: '<path d="M12 3.5l9 16H3z"></path><path d="M12 9.5v4.5"></path><path d="M12 17.2v.1"></path>',
  search: '<circle cx="11" cy="11" r="7"></circle><path d="M20 20l-3.6-3.6"></path>',
  clock: '<circle cx="12" cy="12" r="8.5"></circle><path d="M12 7.5V12l3 2"></path>',
  pin: '<path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11z"></path><circle cx="12" cy="10" r="2.5"></circle>',
  phone: '<path d="M7 3.5h3l1.5 4-2 1.5a12 12 0 0 0 5.5 5.5l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A17.5 17.5 0 0 1 5 5.7 2 2 0 0 1 7 3.5z"></path>',
  chevron: '<path d="M6 9l6 6 6-6"></path>',
  arrow: '<path d="M5 12h14"></path><path d="M13 6l6 6-6 6"></path>',
  lock: '<rect x="4.5" y="10" width="15" height="10" rx="2"></rect><path d="M8 10V7.5a4 4 0 0 1 8 0V10"></path>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 6.3"></path><path d="M20 4v7h-7"></path>',
  calendar: '<rect x="3.5" y="5" width="17" height="16" rx="2.5"></rect><path d="M3.5 10h17"></path><path d="M8 3v4M16 3v4"></path><path d="M8 14h2M14 14h2M8 17.5h2M14 17.5h2"></path>',
  truck: '<path d="M3 6.5h10.5v10H3z"></path><path d="M13.5 10h4l3 3v3.5h-7z"></path><circle cx="7" cy="18.5" r="1.8"></circle><circle cx="17" cy="18.5" r="1.8"></circle>',
  swap: '<path d="M4 8h13l-3-3"></path><path d="M20 16H7l3 3"></path>',
  wallet: '<rect x="3" y="6" width="18" height="13" rx="2.5"></rect><path d="M3 10h18"></path><circle cx="17" cy="14.5" r="1.2"></circle>',
  tag: '<path d="M3.5 12.2V5a1.5 1.5 0 0 1 1.5-1.5h7.2L21 12.3 12.3 21z"></path><circle cx="8" cy="8" r="1.4"></circle>',
  shield: '<path d="M12 3l7.5 3v6c0 4.4-3.1 7.6-7.5 9-4.4-1.4-7.5-4.6-7.5-9V6z"></path><path d="M9 12l2 2 4-4"></path>',
  list: '<path d="M8 6h12M8 12h12M8 18h12"></path><circle cx="4" cy="6" r="1"></circle><circle cx="4" cy="12" r="1"></circle><circle cx="4" cy="18" r="1"></circle>'
};

function icon(name, cls = '') {
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name] || ''}</svg>`;
}

/* ---------- 通用 UI 片段 ---------- */

function head(eyebrow, title, sub, actions = '') {
  return `
    <header class="page-head">
      <div>
        <div class="eyebrow">${eyebrow}</div>
        <h1 class="page-title">${title}</h1>
        <p class="page-sub">${sub}</p>
      </div>
      ${actions ? `<div class="head-actions">${actions}</div>` : ''}
    </header>`;
}

function card({ title, sub, body, cls = '', head: headExtra = '' }) {
  return `
    <section class="card ${cls}">
      ${title ? `<header class="card-head"><div><h2 class="card-title">${title}</h2>${sub ? `<p class="card-sub">${sub}</p>` : ''}</div>${headExtra}</header>` : ''}
      ${body}
    </section>`;
}

function tag(text, kind = 'mute', dot = false) {
  return `<span class="tag ${kind}">${dot ? '<i class="dot"></i>' : ''}${text}</span>`;
}

function invTag(row) {
  const st = invStatus(row);
  return tag(invStatusText(st), st === 'out' ? 'bad' : st === 'low' ? 'warn' : 'ok', true);
}

function pageBody(inner) {
  return `<div class="page-body">${inner}</div>`;
}

function emptyState({ title = '暂无数据', desc = '当前条件下没有可展示的记录。', mini = false } = {}) {
  return `
    <div class="empty ${mini ? 'mini' : ''}">
      <svg viewBox="0 0 120 96" fill="none">
        <path d="M18 66l42 22 42-22-42-22-42 22z" stroke="var(--line)" stroke-width="1.4"/>
        <path d="M18 52l42 22 42-22" stroke="var(--line)" stroke-width="1.4"/>
        <path d="M60 30v44" stroke="var(--line)" stroke-width="1.4" stroke-dasharray="3 4"/>
        <path d="M43 38l17-9 17 9" stroke="var(--brand-2)" stroke-width="1.3" stroke-linecap="round" opacity=".65"/>
        <circle cx="60" cy="30" r="4" fill="var(--brand-soft)" stroke="var(--brand-2)" stroke-width="1.2"/>
        <path d="M88 18l1.4 3.6L93 23l-3.6 1.4L88 28l-1.4-3.6L83 23l3.6-1.4z" fill="var(--brand-soft)" stroke="var(--brand-2)" stroke-width="1"/>
        <path d="M28 20l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1z" fill="var(--warn-soft)" stroke="var(--warn)" stroke-width="1"/>
      </svg>
      <h3>${title}</h3>
      <p>${desc}</p>
    </div>`;
}

/* ---------- 导航 / 渲染 ---------- */

function renderNav() {
  const html = PAGE_GROUPS.map(group => {
    const items = group.ids.map(id => {
      const p = PAGES[id];
      const badgeNum = id === 'anomalies' ? anomalyTotal()
        : id === 'batches' ? expiringBatchRows().length
          : id === 'purchase' ? pendingPurchaseRows().length
            : 0;
      const badge = badgeNum ? `<span class="nav-badge">${badgeNum}</span>` : '';
      return `
        <a class="nav-item ${state.view === id ? 'active' : ''}" href="#/${id}" data-page="${id}" ${state.view === id ? 'aria-current="page"' : ''}>
          ${icon(p.icon)}<span>${p.label}</span>${badge}
        </a>`;
    }).join('');
    return `<div class="nav-group"><div class="nav-group-label">${group.label}</div>${items}</div>`;
  }).join('');
  $('#navGroups').innerHTML = html;
}

function currentPage() {
  return PAGES[state.view] || PAGES.dashboard;
}

function render() {
  const page = currentPage();
  document.title = `${page.label} · 拾贰数据后台`;
  renderNav();
  $('#crumb').textContent = page.label;
  $('#crumbGroup').textContent = page.group;
  $('#view').innerHTML = page.render();

  if (state.demo !== 'normal' || state.refreshing) {
    const body = $('#view .page-body');
    if (body) {
      body.innerHTML = state.refreshing ? skeletonHtml() : demoStateHtml(state.demo);
    }
  } else if (state.pulse) {
    $$('.kpi-num').forEach(el => el.classList.add('pulse'));
  }
}

function skeletonHtml() {
  return `
    <div class="sk-grid">
      ${Array.from({ length: 4 }).map(() => '<div class="sk sk-card"></div>').join('')}
    </div>
    <div class="sk sk-block"></div>
    <div class="sk sk-row"></div>
    <div class="sk sk-row"></div>
    <div class="sk sk-row"></div>`;
}

function demoStateHtml(kind) {
  if (kind === 'loading') {
    return `<div class="demo-flag">加载中</div>${skeletonHtml()}`;
  }
  if (kind === 'empty') {
    return `
      <div class="demo-flag">空状态</div>
      <div class="state-box">
        <div class="state-ic warn">${icon('search')}</div>
        <h3>当前筛选下暂无数据</h3>
        <p>调整门店、时间或关键字后重试。空状态会保留筛选条件，并提供一键清除入口。</p>
        <button class="btn" data-action="clear-filters">清除筛选条件</button>
      </div>`;
  }
  if (kind === 'error') {
    return `
      <div class="demo-flag">加载失败</div>
      <div class="state-box">
        <div class="state-ic danger">${icon('alert')}</div>
        <h3>数据加载失败</h3>
        <p>查询超时（QUERY_TIMEOUT · 8s），已保留上次成功快照。请稍后重试，或在异常中心查看受影响的数据范围。</p>
        <div class="state-actions">
          <button class="btn primary" data-action="refresh">重新加载</button>
          <button class="btn" data-action="demo" data-state="normal">恢复正常</button>
        </div>
      </div>`;
  }
  if (kind === 'denied') {
    return `
      <div class="demo-flag">无权限</div>
      <div class="state-box">
        <div class="state-ic danger">${icon('lock')}</div>
        <h3>当前角色无访问权限</h3>
        <p>你正在以「店员」视角预览。该角色仅可查看本门店数据；库存调整、会员积分调整需要店长或总部管理员权限。权限由 Role / Permission / RolePermission 控制，可在「权限与审计」查看矩阵。</p>
        <div class="state-actions">
          <button class="btn primary" data-action="demo" data-state="normal">返回正常数据</button>
        </div>
      </div>`;
  }
  return '';
}
