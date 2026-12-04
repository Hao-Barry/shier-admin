/* =========================================================
   交互：路由 / 抽屉 / 弹窗 / 快捷键 / 事件
   ========================================================= */

const drawerRoot = $('#drawerRoot');
const drawerPanel = $('#drawerPanel');
const modalRoot = $('#modalRoot');
const modalPanel = $('#modalPanel');
const paletteRoot = $('#paletteRoot');
const paletteInput = $('#paletteInput');
const paletteList = $('#paletteList');
const toastEl = $('#toast');
const toastText = $('#toastText');
const tipEl = $('#tip');

let toastTimer = null;
let paletteItems = [];
let paletteActive = 0;

const stateExtra = { adjust: null, paletteQuery: '' };
const layerFocusOrigins = new WeakMap();
const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function focusableIn(root) {
  return $$(FOCUSABLE_SELECTOR, root).filter(el => el.getClientRects().length > 0 && el.getAttribute('aria-hidden') !== 'true');
}

function focusLayer(root) {
  setTimeout(() => {
    if (!root.classList.contains('open')) return;
    const target = focusableIn(root)[0] || root.querySelector('[tabindex="-1"]');
    if (target) target.focus({ preventScroll: true });
  }, 30);
}

function topOpenLayer() {
  if (paletteRoot.classList.contains('open')) return paletteRoot;
  if (modalRoot.classList.contains('open')) return modalRoot;
  if (drawerRoot.classList.contains('open')) return drawerRoot;
  return null;
}

function trapFocus(event, root) {
  const items = focusableIn(root);
  if (!items.length) {
    event.preventDefault();
    const panel = root.querySelector('[tabindex="-1"]');
    if (panel) panel.focus();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (!root.contains(active)) {
    event.preventDefault();
    first.focus();
  } else if (event.shiftKey && active === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

function setMobileNav(open, restoreFocus = true) {
  document.body.classList.toggle('nav-open', open);
  const button = $('[data-action="mobile-menu"]');
  if (button) {
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? '关闭导航' : '打开导航');
  }
  if (open) {
    setTimeout(() => {
      const firstLink = $('#sidebar .nav-item');
      if (firstLink) firstLink.focus();
    }, 30);
  } else if (restoreFocus && button && document.body.contains(button)) {
    button.focus({ preventScroll: true });
  }
}

/* ---------- 图层控制 ---------- */

function syncScrollLock() {
  const anyOpen = [drawerRoot, modalRoot, paletteRoot].some(el => el && el.classList.contains('open'));
  document.body.classList.toggle('no-scroll', anyOpen);
}

function openLayer(root) {
  if (!root.classList.contains('open')) {
    layerFocusOrigins.set(root, document.activeElement);
  }
  root.classList.remove('hidden');
  void root.offsetWidth;
  root.classList.add('open');
  syncScrollLock();
  focusLayer(root);
}

function closeLayer(root) {
  if (!root || root.classList.contains('hidden')) return;
  root.classList.remove('open');
  setTimeout(() => {
    if (root.classList.contains('open')) return;
    root.classList.add('hidden');
    syncScrollLock();
    const origin = layerFocusOrigins.get(root);
    layerFocusOrigins.delete(root);
    const topLayer = topOpenLayer();
    const canRestore = origin && origin.isConnected && origin !== document.body && (!topLayer || topLayer.contains(origin));
    if (canRestore) origin.focus({ preventScroll: true });
  }, 240);
}

function openDrawer(html) {
  drawerPanel.innerHTML = html;
  openLayer(drawerRoot);
}

function closeDrawer() {
  closeLayer(drawerRoot);
  setTimeout(() => { if (!drawerRoot.classList.contains('open')) drawerPanel.innerHTML = ''; }, 260);
}

function openModal(html, variant = '') {
  modalPanel.className = 'modal' + (variant ? ' ' + variant : '');
  modalPanel.innerHTML = html;
  openLayer(modalRoot);
}

function closeModal() {
  closeLayer(modalRoot);
  setTimeout(() => {
    if (!modalRoot.classList.contains('open')) {
      modalPanel.innerHTML = '';
      modalPanel.className = 'modal';
    }
  }, 260);
}

function toast(msg) {
  toastText.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2200);
}

/* ---------- 抽屉内容 ---------- */

function openOrder(id) { openDrawer(orderDrawerHtml(id)); }
function openMember(id) { openDrawer(memberDrawerHtml(id)); }
function openProduct(id) { openDrawer(productDrawerHtml(id)); }
function openInventory(store, product) { openDrawer(inventoryDrawerHtml(store, product)); }
function openBatch(id) { openDrawer(batchDrawerHtml(id)); }
function openPurchase(id) { openDrawer(purchaseDrawerHtml(id)); }
function openShift(id) { openDrawer(shiftDrawerHtml(id)); }

/* ---------- 库存调整 ---------- */

function adjustModal(storeId, productId) {
  const s = storeOf(storeId);
  const p = productOf(productId);
  const row = invOf(storeId, productId);
  if (!row) return;
  openModal(`
    <h3>调整库存</h3>
    <p class="modal-sub">${s.store_name} · ${p.product_name} · 当前 stock_quantity ${row.stock_quantity} / 阈值 ${row.replenish_threshold}</p>
    <div class="form-row">
      <label for="adjustQty">调整为（stock_quantity）</label>
      <input class="input" id="adjustQty" type="number" min="0" step="1" value="${row.stock_quantity}" autocomplete="off" />
    </div>
    <div class="form-row">
      <label for="adjustReason">调整原因</label>
      <select class="select" id="adjustReason">
        <option>到货补货</option>
        <option>盘点校正</option>
        <option>损耗报损</option>
      </select>
    </div>
    <div class="note">
      <b>账本联动：</b>确认后将更新库存数量，并同步写入一条库存流水（变动量、变动后库存、原因、操作人）与审计日志，保证可追溯。
    </div>
    <div class="modal-foot">
      <button class="btn" data-action="close-modal">取消</button>
      <button class="btn primary" data-action="adjust-next" data-store="${storeId}" data-product="${productId}">下一步</button>
    </div>`);
}

function adjustConfirm(storeId, productId) {
  const qtyInput = $('#adjustQty');
  const reasonInput = $('#adjustReason');
  const qty = Number(qtyInput ? qtyInput.value : NaN);
  if (!Number.isFinite(qty) || qty < 0 || !Number.isInteger(qty)) {
    toast('请输入 ≥ 0 的整数库存数量');
    return;
  }
  stateExtra.adjust = { store: storeId, product: productId, qty, reason: reasonInput ? reasonInput.value : '到货补货' };
  const s = storeOf(storeId);
  const p = productOf(productId);
  const row = invOf(storeId, productId);

  openModal(`
    <h3>确认调整库存</h3>
    <p class="modal-sub">二次确认 · 改动立即生效</p>
    <div class="kv-list">
      <div class="kv"><span>门店</span><b>${s.store_name} · ${s.store_id}</b></div>
      <div class="kv"><span>商品</span><b>${p.product_name} · ${p.product_id}</b></div>
      <div class="kv"><span>当前库存</span><b>${row.stock_quantity}</b></div>
      <div class="kv"><span>调整为</span><b>${qty}</b></div>
      <div class="kv"><span>调整原因</span><b>${stateExtra.adjust.reason}</b></div>
    </div>
    <div class="banner warn"><span>!</span><div>确认后将同步写入库存流水与审计日志，库存变动可回放、可审计。</div></div>
    <div class="modal-foot">
      <button class="btn" data-action="adjust-back" data-store="${storeId}" data-product="${productId}">返回修改</button>
      <button class="btn primary" data-action="adjust-apply">确认调整</button>
    </div>`);
}

async function applyAdjust() {
  if (!stateExtra.adjust) return;
  const { store, product, qty, reason } = stateExtra.adjust;
  const row = invOf(store, product);
  if (!row) return;
  if (qty === row.stock_quantity) {
    toast('库存数量未变化');
    return;
  }
  const btn = document.querySelector('[data-action="adjust-apply"]');
  if (btn) { btn.disabled = true; btn.textContent = '提交中…'; }
  try {
    const res = await apiRequest('/api/inventory/adjust', {
      method: 'POST',
      body: { store_id: store, product_id: product, quantity: qty, reason }
    });
    stateExtra.adjust = null;
    closeModal();
    closeDrawer();
    await bootstrapData();
    toast(`库存已更新为 ${res.stock_quantity} 件 · 已写入流水 #${res.movement_id}`);
    render();
  } catch (e) {
    toast(e.message);
    if (btn) { btn.disabled = false; btn.textContent = '确认调整'; }
  }
}

/* ---------- 积分兑换 ---------- */

function redeemModal() {
  const options = DB.members.map(m =>
    `<option value="${m.member_id}">${m.name} · ${m.member_id} · 可用积分 ${m.total_points}</option>`).join('');
  openModal(`
    <h3>积分兑换</h3>
    <p class="modal-sub">兑换后同步扣减会员积分并写入积分流水</p>
    <div class="form-row">
      <label for="redeemMember">会员</label>
      <select class="select" id="redeemMember">${options}</select>
    </div>
    <div class="form-row">
      <label for="redeemPoints">兑换积分</label>
      <input class="input" id="redeemPoints" type="number" min="1" step="1" value="100" />
    </div>
    <div class="modal-foot">
      <button class="btn" data-action="close-modal">取消</button>
      <button class="btn primary" data-action="redeem-apply">确认兑换</button>
    </div>`);
}

async function redeemApply() {
  const memberId = $('#redeemMember') ? $('#redeemMember').value : '';
  const points = Number($('#redeemPoints') ? $('#redeemPoints').value : 0);
  if (!memberId || !Number.isInteger(points) || points <= 0) {
    toast('请输入大于 0 的整数积分');
    return;
  }
  const btn = document.querySelector('[data-action="redeem-apply"]');
  if (btn) { btn.disabled = true; btn.textContent = '提交中…'; }
  try {
    const res = await apiRequest('/api/member/redeem-points', {
      method: 'POST',
      body: { member_id: memberId, points }
    });
    closeModal();
    await bootstrapData();
    toast(`兑换成功 · 剩余积分 ${res.total_points}`);
    render();
  } catch (e) {
    toast(e.message);
    if (btn) { btn.disabled = false; btn.textContent = '确认兑换'; }
  }
}

/* ---------- 命令面板 ---------- */

function buildPaletteItems() {
  const items = Object.values(PAGES).map(p => ({
    group: '页面',
    label: p.label,
    sub: p.id,
    run: () => { location.hash = '#/' + p.id; }
  }));

  items.push(
    { group: '快捷动作', label: '查看断货库存', sub: '库存中心 · 筛选', run: () => { state.inv.status = 'out'; state.inv.store = 'ALL'; state.inv.cat = 'ALL'; navigate('inventory'); } },
    { group: '快捷动作', label: '查看低库存矩阵', sub: '库存中心 · 筛选', run: () => { state.inv.status = 'low'; state.inv.store = 'ALL'; state.inv.cat = 'ALL'; navigate('inventory'); } },
    { group: '快捷动作', label: '张伟 · 会员 360', sub: 'M001', run: () => { navigate('members'); setTimeout(() => openMember('M001'), 40); } },
    { group: '快捷动作', label: 'T20261202001 · 金额校验异常', sub: '销售订单', run: () => { navigate('orders'); setTimeout(() => openOrder('T20261202001'), 40); } },
    { group: '快捷动作', label: '查看临期与过期批次', sub: '效期与批次 · 7 天内到期', run: () => { state.batches.status = 'soon'; state.batches.store = 'ALL'; navigate('batches'); } },
    { group: '快捷动作', label: '待收货订货单', sub: '采购与收货 · PO20261203001', run: () => { state.purchase.status = 'pending'; navigate('purchase'); } },
    { group: '快捷动作', label: '班次现金对账', sub: '收银对账', run: () => { state.settlement.tab = 'shift'; navigate('settlement'); } },
    { group: '快捷动作', label: '角色 × 权限矩阵', sub: '权限与审计', run: () => { state.system.tab = 'roles'; navigate('system'); } },
    { group: '快捷动作', label: '切换深色 / 浅色主题', sub: '外观', run: () => toggleTheme() }
  );
  return items;
}

function paletteDataItems() {
  const orders = DB.orders.map(order => ({
    group: '订单',
    label: order.transaction_id,
    sub: `${storeOf(order.store_id).store_name} · ${memberOf(order.member_id).name}`,
    run: () => { navigate('orders'); setTimeout(() => openOrder(order.transaction_id), 40); }
  }));
  const members = DB.members.map(member => ({
    group: '会员',
    label: `${member.name} · ${member.member_id}`,
    sub: `积分 ${member.total_points}`,
    run: () => { navigate('members'); setTimeout(() => openMember(member.member_id), 40); }
  }));
  const purchases = DB.purchaseOrders.map(po => ({
    group: '订货单',
    label: po.purchase_no,
    sub: `${storeOf(po.store_id).store_name} · ${supplierOf(po.supplier_id).supplier_name}`,
    run: () => { navigate('purchase'); setTimeout(() => openPurchase(po.purchase_id), 40); }
  }));
  const batches = DB.batches.map(b => ({
    group: '批次',
    label: b.batch_no,
    sub: `${storeOf(b.store_id).store_name} · 到期 ${b.expiry_date}`,
    run: () => { navigate('batches'); setTimeout(() => openBatch(b.batch_id), 40); }
  }));
  return orders.concat(members, purchases, batches);
}

function filteredPalette() {
  const q = stateExtra.paletteQuery.trim().toLowerCase();
  if (!q) return paletteItems;
  return paletteItems.concat(paletteDataItems()).filter(it => (it.label + it.sub + it.group).toLowerCase().includes(q));
}

function renderPalette() {
  const list = filteredPalette();
  if (!list.length) {
    paletteList.innerHTML = '<div class="empty mini"><h3>没有匹配项</h3><p>试试「库存」「会员」或订单号。</p></div>';
    return;
  }
  let lastGroup = '';
  let html = '';
  list.forEach((it, i) => {
    if (it.group !== lastGroup) {
      html += `<div class="palette-group">${it.group}</div>`;
      lastGroup = it.group;
    }
    html += `
      <button class="palette-item ${i === paletteActive ? 'on' : ''}" data-action="palette-item" data-idx="${i}">
        <span class="pi-ic">${it.group === '页面' ? '↗' : '·'}</span>
        <span>${it.label}</span>
        <span class="pi-sub">${it.sub}</span>
      </button>`;
  });
  paletteList.innerHTML = html;
  const active = paletteList.querySelector('.palette-item.on');
  if (active) active.scrollIntoView({ block: 'nearest' });
}

function openPalette() {
  setMobileNav(false, false);
  paletteItems = buildPaletteItems();
  stateExtra.paletteQuery = '';
  paletteActive = 0;
  paletteInput.value = '';
  renderPalette();
  openLayer(paletteRoot);
  setTimeout(() => paletteInput.focus(), 30);
}

function closePalette() {
  closeLayer(paletteRoot);
}

function runPalette(idx) {
  const list = filteredPalette();
  const item = list[idx];
  if (!item) return;
  closePalette();
  setTimeout(() => item.run(), 60);
}

/* ---------- 帮助 ---------- */

function openHelp() {
  openModal(`
    <h3>快捷键与操作</h3>
    <p class="modal-sub">高频操作不超过 3 步 · 动效 150–300ms</p>
    <div class="kv-list">
      <div class="kv"><span>快速跳转</span><b>Ctrl / ⌘ + K</b></div>
      <div class="kv"><span>页面直达</span><b>1 – 9</b></div>
      <div class="kv"><span>聚焦当前页搜索</span><b>/</b></div>
      <div class="kv"><span>关闭抽屉 / 弹窗</span><b>Esc</b></div>
      <div class="kv"><span>打开本帮助</span><b>?</b></div>
    </div>
    <div class="note">所有列表支持筛选 + 排序 + 分页；订单行、会员行、商品行、库存格均可直接下钻。</div>
    <div class="modal-foot"><button class="btn primary" data-action="close-modal">知道了</button></div>`);
}

/* ---------- 路由 ---------- */

function route() {
  if (location.hash && !location.hash.startsWith('#/') && $('#view').innerHTML.trim()) return;
  setMobileNav(false, false);
  const id = (location.hash || '#/dashboard').replace('#/', '').split('?')[0];
  state.view = PAGES[id] ? id : 'dashboard';
  if (state.view === 'data') state.data.loaded = false;
  render();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function navigate(page) {
  const target = PAGES[page] ? page : 'dashboard';
  if (state.view === target) {
    render();
  } else {
    location.hash = '#/' + target;
  }
}

/* ---------- 刷新 ---------- */

async function refresh() {
  if (state.refreshing) return;
  state.demo = 'normal';
  state.refreshing = true;
  render();
  try {
    await bootstrapData();
    if (state.view === 'data') await loadDataRows();
    state.refreshing = false;
    state.pulse = true;
    render();
    state.pulse = false;
    updateDataChip();
    toast('数据已刷新 · ' + (API.serverTime || ''));
  } catch (e) {
    state.refreshing = false;
    render();
    toast(e.message);
  }
}

function updateDataChip() {
  const chip = $('#dataChip');
  if (chip) chip.textContent = (API.serverTime || '—') + ' 实时';
}

/* ---------- 主题 ---------- */

function applyThemeIcon() {
  const el = $('#themeIcon');
  if (!el) return;
  el.innerHTML = state.theme === 'dark'
    ? '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"></path>'
    : '<circle cx="12" cy="12" r="4"></circle><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"></path>';
}

function setTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  applyThemeIcon();
  try { localStorage.setItem('shier-theme', theme); } catch (e) { /* ignore */ }
}

function toggleTheme() {
  setTheme(state.theme === 'dark' ? 'light' : 'dark');
}

/* ---------- 列表更新 ---------- */

function updateProductsList() {
  const el = $('#products-list');
  if (el) el.innerHTML = productsListHtml();
  const count = $('#products-count');
  if (count) count.textContent = `${productFiltered().length} / ${DB.products.length} 个商品`;
}

function syncOrders() {
  updateOrdersList();
  const count = $('#orders-count');
  if (count) count.textContent = `${ordersFiltered().length} / ${DB.orders.length} 笔`;
}

function syncMembers() {
  updateMembersList();
  const count = $('#members-count');
  if (count) count.textContent = `${membersFiltered().length} / ${DB.members.length} 位会员`;
}

function syncPoints() {
  updatePointsRegion();
  const count = $('#points-count');
  if (count) count.textContent = `${pointsFiltered().length} 条`;
}

/* ---------- 事件 ---------- */

function handleAction(el) {
  const action = el.dataset.action;

  switch (action) {
    case 'palette':
      openPalette();
      break;
    case 'palette-item':
      runPalette(Number(el.dataset.idx));
      break;
    case 'close-palette':
      closePalette();
      break;
    case 'mobile-menu':
      setMobileNav(!document.body.classList.contains('nav-open'));
      break;
    case 'close-mobile-nav':
      setMobileNav(false);
      break;
    case 'close-drawer':
      closeDrawer();
      break;
    case 'close-modal':
      closeModal();
      break;
    case 'theme':
      toggleTheme();
      break;
    case 'logout':
      apiRequest('/api/logout', { method: 'POST' }).then(() => { location.href = 'login.html'; }).catch(() => { location.href = 'login.html'; });
      break;
    case 'refresh':
      refresh();
      break;
    case 'help':
      openHelp();
      break;
    case 'clear-filters':
      clearFilters();
      break;

    case 'open-order':
      openOrder(el.dataset.id);
      break;
    case 'open-member':
      openMember(el.dataset.id);
      break;
    case 'open-product':
      openProduct(el.dataset.id);
      break;
    case 'open-inv':
      openInventory(el.dataset.store, el.dataset.product);
      break;
    case 'open-batch':
      openBatch(el.dataset.id);
      break;
    case 'open-purchase':
      openPurchase(el.dataset.id);
      break;
    case 'open-shift':
      openShift(el.dataset.id);
      break;

    case 'data-add':
      dataFormModal('create', {});
      break;
    case 'data-edit':
      dataFormModal('update', state.data.rows[Number(el.dataset.index)]);
      break;
    case 'data-delete':
      stateExtra.dataForm = { mode: 'delete', table: state.data.table, row: state.data.rows[Number(el.dataset.index)] };
      dataDeleteModal();
      break;
    case 'data-delete-confirm':
      dataDeleteConfirm();
      break;
    case 'data-save':
      dataSave();
      break;
    case 'data-page':
      state.data.page = Number(el.dataset.page);
      loadDataRows();
      break;

    case 'adjust-open':
      adjustModal(el.dataset.store, el.dataset.product);
      break;
    case 'adjust-next':
      adjustConfirm(el.dataset.store, el.dataset.product);
      break;
    case 'adjust-back':
      adjustModal(el.dataset.store, el.dataset.product);
      break;
    case 'adjust-apply':
      applyAdjust();
      break;
    case 'redeem-open':
      redeemModal();
      break;
    case 'redeem-apply':
      redeemApply();
      break;

    case 'jump-inv':
      state.inv.status = el.dataset.status || 'ALL';
      state.inv.store = 'ALL';
      state.inv.cat = 'ALL';
      navigate('inventory');
      break;
    case 'jump-batches':
      state.batches.status = 'soon';
      state.batches.store = 'ALL';
      navigate('batches');
      break;
    case 'jump-purchase':
      state.purchase.status = 'pending';
      navigate('purchase');
      break;
    case 'jump-order':
      navigate('orders');
      setTimeout(() => openOrder(el.dataset.id), 50);
      break;
    case 'jump-member':
      navigate('members');
      setTimeout(() => openMember(el.dataset.id), 50);
      break;

    case 'go-points':
      state.points.member = el.dataset.id;
      state.points.mode = 'timeline';
      closeDrawer();
      navigate('points');
      break;
    case 'go-inv-product':
      state.inv = { store: 'ALL', cat: 'ALL', status: 'ALL' };
      closeDrawer();
      navigate('inventory');
      break;

    case 'store-inv':
      state.inv.store = el.dataset.store;
      state.inv.status = 'ALL';
      state.inv.cat = 'ALL';
      navigate('inventory');
      break;
    case 'store-orders':
      state.orders.store = el.dataset.store;
      state.orders.page = 1;
      navigate('orders');
      break;

    case 'sort': {
      const key = el.dataset.key;
      if (state.orders.sortKey === key) state.orders.sortDir *= -1;
      else { state.orders.sortKey = key; state.orders.sortDir = -1; }
      state.orders.page = 1;
      syncOrders();
      break;
    }
    case 'page': {
      const total = ordersFiltered().length;
      const pages = Math.max(Math.ceil(total / state.orders.pageSize), 1);
      const next = Math.min(Math.max(Number(el.dataset.page), 1), pages);
      state.orders.page = next;
      syncOrders();
      break;
    }
    case 'orders-range':
      state.orders.range = el.dataset.range;
      state.orders.page = 1;
      render();
      break;
    case 'inv-status':
      state.inv.status = el.dataset.status;
      render();
      break;
    case 'points-range':
      state.points.range = el.dataset.range;
      render();
      break;
    case 'points-mode':
      state.points.mode = el.dataset.mode;
      render();
      break;
    case 'analytics-store':
      state.analytics.store = el.dataset.store;
      render();
      break;
    case 'batch-status':
      state.batches.status = el.dataset.value;
      render();
      break;
    case 'stockops-tab':
      state.stockops.tab = el.dataset.value;
      render();
      break;
    case 'stockops-type':
      state.stockops.type = el.dataset.value;
      render();
      break;
    case 'purchase-status':
      state.purchase.status = el.dataset.value;
      render();
      break;
    case 'settlement-tab':
      state.settlement.tab = el.dataset.value;
      render();
      break;
    case 'system-tab':
      state.system.tab = el.dataset.value;
      render();
      break;
    case 'acc':
      state.anom[el.dataset.key] = !state.anom[el.dataset.key];
      render();
      break;

    default:
      break;
  }
}

function clearFilters() {
  if (state.view === 'orders') {
    state.orders.q = '';
    state.orders.store = 'ALL';
    state.orders.member = 'ALL';
    state.orders.range = 'ALL';
    state.orders.page = 1;
  } else if (state.view === 'members') {
    state.members.q = '';
  } else if (state.view === 'products') {
    state.products.q = '';
    state.products.cat = 'ALL';
  } else if (state.view === 'inventory') {
    state.inv = { store: 'ALL', cat: 'ALL', status: 'ALL' };
  } else if (state.view === 'batches') {
    state.batches = { store: 'ALL', status: 'ALL' };
  } else if (state.view === 'stockops') {
    state.stockops = { tab: 'ledger', store: 'ALL', type: 'ALL' };
  } else if (state.view === 'purchase') {
    state.purchase = { status: 'ALL' };
  } else if (state.view === 'settlement') {
    state.settlement = { tab: 'shift', store: 'ALL' };
  } else if (state.view === 'points') {
    state.points.member = 'ALL';
    state.points.type = 'ALL';
    state.points.range = 'ALL';
  }
  state.demo = 'normal';
  render();
}

document.addEventListener('click', e => {
  if (document.body.classList.contains('nav-open') && e.target.closest('.nav-item')) {
    setMobileNav(false, false);
  }
  const el = e.target.closest('[data-action]');
  if (el) {
    if (el.tagName === 'A' && el.getAttribute('href') && el.dataset.action === 'open-order') {
      e.preventDefault();
    }
    handleAction(el);
  }

  if (!e.target.closest('.pop-wrap')) {
    const pop = $('#demoPop');
    if (pop) pop.classList.remove('show');
  }
});

document.addEventListener('input', e => {
  const el = e.target.closest('[data-filter]');
  if (!el) return;
  const f = el.dataset.filter;
  if (f === 'orders-q') { state.orders.q = el.value; state.orders.page = 1; syncOrders(); }
  else if (f === 'members-q') { state.members.q = el.value; syncMembers(); }
  else if (f === 'products-q') { state.products.q = el.value; updateProductsList(); }
  else if (f === 'data-q') {
    clearTimeout(stateExtra.dataTimer);
    stateExtra.dataTimer = setTimeout(() => {
      state.data.q = el.value;
      state.data.page = 1;
      loadDataRows();
    }, 300);
  }
});

document.addEventListener('change', e => {
  const el = e.target.closest('[data-filter]');
  if (!el) return;
  const f = el.dataset.filter;
  if (f === 'orders-store') { state.orders.store = el.value; state.orders.page = 1; syncOrders(); }
  else if (f === 'orders-member') { state.orders.member = el.value; state.orders.page = 1; syncOrders(); }
  else if (f === 'members-sort') { state.members.sort = el.value; syncMembers(); }
  else if (f === 'products-cat') { state.products.cat = el.value; updateProductsList(); }
  else if (f === 'inv-store') { state.inv.store = el.value; render(); }
  else if (f === 'inv-cat') { state.inv.cat = el.value; render(); }
  else if (f === 'batch-store') { state.batches.store = el.value; render(); }
  else if (f === 'stockops-store') { state.stockops.store = el.value; render(); }
  else if (f === 'settlement-store') { state.settlement.store = el.value; render(); }
  else if (f === 'points-member') { state.points.member = el.value; syncPoints(); }
  else if (f === 'points-type') { state.points.type = el.value; syncPoints(); }
  else if (f === 'data-table') {
    state.data.table = el.value;
    state.data.q = '';
    state.data.page = 1;
    state.data.rows = [];
    state.data.total = 0;
    state.data.loaded = true;
    render();
    loadDataRows();
  }
});

document.addEventListener('keydown', e => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName);
  const paletteOpen = paletteRoot.classList.contains('open');

  if (e.key === 'Tab') {
    const layer = topOpenLayer();
    if (layer) {
      trapFocus(e, layer);
      return;
    }
  }

  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    e.stopPropagation();
    if (paletteOpen) closePalette(); else openPalette();
    return;
  }

  if (e.key === 'Escape') {
    if (paletteOpen) { closePalette(); return; }
    if (modalRoot.classList.contains('open')) { closeModal(); return; }
    if (drawerRoot.classList.contains('open')) { closeDrawer(); return; }
    if (document.body.classList.contains('nav-open')) { setMobileNav(false); return; }
    const pop = $('#demoPop');
    if (pop) pop.classList.remove('show');
    return;
  }

  if (paletteOpen) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      paletteActive = Math.min(paletteActive + 1, filteredPalette().length - 1);
      renderPalette();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      paletteActive = Math.max(paletteActive - 1, 0);
      renderPalette();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      runPalette(paletteActive);
    }
    return;
  }

  if (typing) return;
  if (modalRoot.classList.contains('open')) return;

  if (e.key === '?') {
    e.preventDefault();
    openHelp();
    return;
  }

  if (e.key === '/') {
    e.preventDefault();
    const input = $('.filter-bar .input');
    if (input) input.focus();
    return;
  }

  if (/^[1-9]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
    const order = ['dashboard', 'stores', 'products', 'inventory', 'batches', 'stockops', 'purchase', 'orders', 'settlement'];
    navigate(order[Number(e.key) - 1]);
  }
}, true);

paletteInput.addEventListener('input', () => {
  stateExtra.paletteQuery = paletteInput.value;
  paletteActive = 0;
  renderPalette();
});

/* tooltip */
document.addEventListener('mouseover', e => {
  const el = e.target.closest('[data-tip]');
  if (!el) return;
  tipEl.innerHTML = el.dataset.tip;
  tipEl.classList.add('show');
});

document.addEventListener('mousemove', e => {
  const el = e.target.closest('[data-tip]');
  if (!el) {
    tipEl.classList.remove('show');
    return;
  }
  const gap = 12;
  const rect = tipEl.getBoundingClientRect();
  let x = e.clientX + gap;
  let y = e.clientY + gap;
  if (x + rect.width > window.innerWidth - 8) x = e.clientX - rect.width - gap;
  if (y + rect.height > window.innerHeight - 8) y = e.clientY - rect.height - gap;
  tipEl.style.left = Math.max(8, x) + 'px';
  tipEl.style.top = Math.max(8, y) + 'px';
});

document.addEventListener('mouseout', e => {
  const el = e.target.closest('[data-tip]');
  if (el && !el.contains(e.relatedTarget)) tipEl.classList.remove('show');
});

window.addEventListener('hashchange', route);

/* ---------- 初始化 ---------- */

function applyUserChip(user) {
  const chip = document.querySelector('.user-chip');
  if (!chip) return;
  const name = user.name || user.username || '员工';
  chip.innerHTML = `<span class="avatar">${attr(String(name).slice(0, 1))}</span><span class="user-meta"><b>${attr(name)}</b><span>${attr(user.role || user.username || '')}</span></span>`;
}

(async function init() {
  try {
    const saved = localStorage.getItem('shier-theme');
    if (saved === 'dark' || saved === 'light') state.theme = saved;
  } catch (e) { /* ignore */ }
  document.documentElement.dataset.theme = state.theme;
  applyThemeIcon();

  const view = $('#view');
  if (view) view.innerHTML = skeletonHtml();
  try {
    const user = await fetchMe();
    applyUserChip(user);
    await bootstrapData();
    updateDataChip();
    route();
  } catch (e) {
    if (!/^(127\.0\.0\.1|localhost|\[::1\])$/.test(location.hostname)) {
      location.href = 'login.html';
      return;
    }
    if (view) {
      view.innerHTML = `<div class="state-box">
        <div class="state-ic danger">${icon('alert')}</div>
        <h3>后台数据加载失败</h3>
        <p>${attr(e.message)}</p>
        <div class="state-actions"><button class="btn primary" data-action="refresh">重新加载</button></div>
      </div>`;
    }
  }
})();
