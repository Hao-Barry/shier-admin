/* =========================================================
   页面：销售订单 / 会员与积分 / 积分流水 / 数据分析 / 异常中心
   ========================================================= */

/* ---------- 销售订单 ---------- */

function ordersFiltered() {
  const f = state.orders;
  const q = f.q.trim().toLowerCase();
  let list = DB.orders.filter(o => {
    const okQ = !q || o.transaction_id.toLowerCase().includes(q);
    const okStore = f.store === 'ALL' || o.store_id === f.store;
    const okMember = f.member === 'ALL' || o.member_id === f.member;
    const d = dateOf(o.transaction_time);
    const okRange = f.range === 'ALL' || (f.range === 'today' && d === TODAY) || (f.range === '7d' && d >= LAST7_FROM);
    return okQ && okStore && okMember && okRange;
  });

  list.sort((a, b) => {
    if (f.sortKey === 'total_amount') return (a.total_amount - b.total_amount) * f.sortDir;
    return a.transaction_time.localeCompare(b.transaction_time) * f.sortDir;
  });
  return list;
}

function sortArrow(key) {
  return state.orders.sortKey === key ? `<span class="arrow">${state.orders.sortDir === -1 ? '▼' : '▲'}</span>` : '';
}

function ordersTableHtml() {
  const f = state.orders;
  const list = ordersFiltered();
  const pages = Math.max(Math.ceil(list.length / f.pageSize), 1);
  const page = Math.min(f.page, pages);
  const start = (page - 1) * f.pageSize;
  const slice = list.slice(start, start + f.pageSize);

  if (!list.length) {
    return emptyState({ title: '没有匹配的订单', desc: '调整门店、会员、时间范围或订单号后再试。' });
  }

  const rows = slice.map(o => {
    const c = orderCheck(o);
    const s = storeOf(o.store_id);
    const m = memberOf(o.member_id);
    return `
      <tr class="clickable" data-action="open-order" data-id="${o.transaction_id}">
        <td class="row-id">${o.transaction_id}</td>
        <td>${s.store_name}<span class="muted tiny"> · ${s.store_id}</span></td>
        <td>${m.name}<span class="muted tiny"> · ${m.member_id}</span></td>
        <td class="num">${o.transaction_time}</td>
        <td class="num right">${detailsOf(o.transaction_id).length}</td>
        <td class="num right strong">¥${money(o.total_amount)}</td>
        <td>${c.ok ? tag('金额一致', 'ok', true) : tag('校验异常', 'bad', true)}</td>
        <td><button class="btn sm ghost" data-action="open-order" data-id="${o.transaction_id}">查看明细</button></td>
      </tr>`;
  }).join('');

  const pageBtns = Array.from({ length: pages }, (_, i) => i + 1)
    .map(n => `<button class="${n === page ? 'on' : ''}" data-action="page" data-page="${n}">${n}</button>`).join('');

  return `
    <div class="table-wrap">
      <table class="table">
        <thead><tr>
          <th>transaction_id</th><th>门店 / Store</th><th>会员 / Member</th>
          <th><button class="th-sort" data-action="sort" data-key="transaction_time">transaction_time ${sortArrow('transaction_time')}</button></th>
          <th class="right">明细</th>
          <th class="right"><button class="th-sort" data-action="sort" data-key="total_amount">total_amount ${sortArrow('total_amount')}</button></th>
          <th>一致性</th><th></th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <div class="pager">
      <span class="pager-info">${list.length} 笔订单 · 第 ${page} / ${pages} 页 · 每页 ${f.pageSize} 条</span>
      <div class="pager-btns">
        <button data-action="page" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>‹</button>
        ${pageBtns}
        <button data-action="page" data-page="${page + 1}" ${page >= pages ? 'disabled' : ''}>›</button>
      </div>
    </div>`;
}

function updateOrdersList() {
  const el = $('#orders-list');
  if (el) el.innerHTML = ordersTableHtml();
}

function renderOrders() {
  const mismatch = mismatchOrders().length;
  return head(
    '08 / 交易明细',
    '销售订单',
    'SalesOrder · 6 笔订单 / 12 条明细 · 每笔订单必须关联会员（member_id NOT NULL）',
    `<button class="btn" data-action="refresh">刷新快照 ${icon('refresh')}</button>`
  ) + pageBody(`
    <div class="stat-strip">
      <div class="stat-box"><div class="lbl">订单数</div><div class="val">${DB.orders.length}<small>笔</small></div></div>
      <div class="stat-box"><div class="lbl">销售额 total_amount</div><div class="val">¥${money(sumAmount(DB.orders))}</div></div>
      <div class="stat-box"><div class="lbl">明细汇总 Σ subtotal</div><div class="val">¥${money(DB.details.reduce((a, d) => a + d.subtotal, 0))}</div></div>
      <div class="stat-box"><div class="lbl">金额校验异常</div><div class="val" style="color:${mismatch ? 'var(--danger)' : 'var(--ink)'}">${mismatch}<small>笔</small></div></div>
    </div>

    <div class="filter-bar">
      <label class="field">${icon('search')}<input class="input" data-filter="orders-q" value="${attr(state.orders.q)}" placeholder="搜索 transaction_id" /></label>
      <select class="select" data-filter="orders-store">
        <option value="ALL">全部门店</option>
        ${DB.stores.map(s => `<option value="${s.store_id}" ${state.orders.store === s.store_id ? 'selected' : ''}>${s.store_name}</option>`).join('')}
      </select>
      <select class="select" data-filter="orders-member">
        <option value="ALL">全部会员</option>
        ${DB.members.map(m => `<option value="${m.member_id}" ${state.orders.member === m.member_id ? 'selected' : ''}>${m.name} · ${m.member_id}</option>`).join('')}
      </select>
      <div class="seg">
        ${[['ALL', '全部'], ['7d', '近 7 日'], ['today', '今日']].map(([v, l]) =>
          `<button class="${state.orders.range === v ? 'on' : ''}" data-action="orders-range" data-range="${v}">${l}</button>`).join('')}
      </div>
      <span class="filter-spacer"></span>
      <span class="result-count" id="orders-count">${ordersFiltered().length} / ${DB.orders.length} 笔</span>
    </div>

    ${card({ title: '订单列表', sub: 'total_amount 为派生冗余字段 · 与 Σ SalesDetail.subtotal 比对', body: `<div id="orders-list">${ordersTableHtml()}</div>` })}
  `);
}

/* ---------- 下单抽屉 / 会员 / 商品 / 库存抽屉 ---------- */

function orderDrawerHtml(tx) {
  const o = orderOf(tx);
  if (!o) return '';
  const s = storeOf(o.store_id);
  const m = memberOf(o.member_id);
  const ds = detailsOf(tx);
  const c = orderCheck(o);
  const relatedPoints = DB.points.filter(p => p.transaction_id === tx);

  const detailRows = ds.map(d => {
    const p = productOf(d.product_id);
    const calc = d.quantity * d.deal_price;
    return `
      <tr>
        <td class="row-id">${d.detail_id}</td>
        <td>${p.product_name}<span class="muted tiny"> · ${p.product_id}</span></td>
        <td class="num right">${d.quantity}</td>
        <td class="num right">¥${money(d.deal_price)}</td>
        <td class="num right strong">¥${money(d.subtotal)}</td>
        <td>${Math.abs(calc - d.subtotal) < 0.005 ? tag('一致', 'ok') : tag('异常', 'bad')}</td>
      </tr>`;
  }).join('');

  const pointRows = relatedPoints.length ? relatedPoints.map(p => `
    <div class="product-line">
      <span class="pl-rank">${p.change_points > 0 ? '+' : '−'}</span>
      <div class="pl-main">
        <div class="pl-name">${p.change_type} · ${p.change_points > 0 ? '+' : ''}${p.change_points} 积分</div>
        <div class="pl-meta">${p.change_time} · ${p.change_id} · 变动后 ${p.balance_after}</div>
      </div>
      <span class="pl-amt">${p.balance_after}</span>
    </div>`).join('') : `<div class="note">该订单没有关联的 PointsChangeLog 记录（transaction_id 允许为空，且非每笔订单必然产生积分）。</div>`;

  return `
    <div class="drawer-head">
      <div>
        <div class="eyebrow">销售订单 / SALESORDER</div>
        <h2>${o.transaction_id}</h2>
        <div class="sub">${s.store_name} · ${m.name}（${m.member_id}） · ${o.transaction_time}</div>
      </div>
      <button class="icon-btn" data-action="close-drawer" aria-label="关闭">✕</button>
    </div>
    <div class="drawer-body">
      <div class="meta-grid">
        <div class="meta-item"><span>store_id</span><b>${o.store_id}</b></div>
        <div class="meta-item"><span>member_id</span><b>${o.member_id} · ${m.name}</b></div>
        <div class="meta-item"><span>transaction_time</span><b>${o.transaction_time}</b></div>
        <div class="meta-item"><span>total_amount</span><b>¥${money(o.total_amount)}</b></div>
      </div>

      <div class="banner ${c.ok ? 'ok' : 'bad'}">
        <span>${c.ok ? '✓' : '!'}</span>
        <div>
          <b>${c.ok ? '金额校验通过' : '金额校验异常'}</b><br/>
          total_amount ¥${money(o.total_amount)} ${c.ok ? '＝' : '≠'} Σ subtotal ¥${money(c.sum)}${c.ok ? '' : `，偏差 ¥${money(Math.abs(c.diff))}`}
          <br/><span style="opacity:.8">派生字段只读展示，不提供直接编辑入口。</span>
        </div>
      </div>

      <h3 class="sec-title">销售明细 <span class="mono">SalesDetail · ${ds.length} 行</span></h3>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>detail_id</th><th>商品</th><th class="right">quantity</th><th class="right">deal_price</th><th class="right">subtotal</th><th></th></tr></thead>
          <tbody>${detailRows}</tbody>
        </table>
      </div>

      <div class="sum-row"><span>明细汇总 Σ subtotal</span><b>¥${money(c.sum)}</b></div>
      <div class="sum-row total"><span>订单总额 total_amount</span><b>¥${money(o.total_amount)}</b></div>

      <h3 class="sec-title">关联积分变动 <span class="mono">PointsChangeLog.transaction_id</span></h3>
      ${pointRows}

      <div class="note">
        <b>数据口径：</b>SalesOrder.member_id 为 NOT NULL，当前结构不支持匿名订单；如需支持，请参考「建议扩展」章节。
      </div>
    </div>
    <div class="drawer-foot">
      <button class="btn" data-action="open-member" data-id="${m.member_id}">会员 360</button>
      <button class="btn primary" data-action="close-drawer">完成</button>
    </div>`;
}

function memberDrawerHtml(id) {
  const m = memberOf(id);
  if (!m) return '';
  const check = memberCheck(m);
  const orders = ordersOfMember(id);
  const logs = check.logs || [];

  const banner = check.state === 'ok'
    ? `<div class="banner ok"><span>✓</span><div><b>积分一致性校验通过</b><br/>total_points ${m.total_points} ＝ 最新 balance_after ${check.last.balance_after}</div></div>`
    : check.state === 'bad'
      ? `<div class="banner bad"><span>!</span><div><b>积分一致性异常</b><br/>total_points ${m.total_points} ≠ 最新 balance_after ${check.last ? check.last.balance_after : '—'}，偏差 ${check.diff}</div></div>`
      : `<div class="banner warn"><span>!</span><div><b>无积分流水，无法核验</b><br/>Member.total_points = ${m.total_points}，但 PointsChangeLog 中没有该会员的记录。</div></div>`;

  const orderRows = orders.length ? orders.map(o => {
    const s = storeOf(o.store_id);
    return `
      <tr class="clickable" data-action="open-order" data-id="${o.transaction_id}">
        <td class="row-id">${o.transaction_id}</td>
        <td>${s.store_name}</td>
        <td class="num">${o.transaction_time}</td>
        <td class="num right">¥${money(o.total_amount)}</td>
      </tr>`;
  }).join('') : `<tr><td colspan="4">${emptyState({ mini: true, title: '暂无订单', desc: '该会员还没有 SalesOrder 记录。' })}</td></tr>`;

  const timeline = logs.length ? `
    <div class="timeline compact">
      <div class="tl-items">
        ${logs.map(p => `
          <div class="tl-item ${p.change_points < 0 ? 'neg' : ''}">
            <div class="tl-top">
              <span class="tl-type">${p.change_type}</span>
              <span class="tl-pts ${p.change_points < 0 ? 'neg' : 'pos'}">${p.change_points > 0 ? '+' : ''}${p.change_points}</span>
            </div>
            <div class="tl-meta">${p.change_time} · 变动后余额 <b>${p.balance_after}</b>${p.transaction_id ? ` · 关联 ${p.transaction_id}` : ' · 无关联交易'}</div>
          </div>`).join('')}
      </div>
    </div>` : emptyState({ mini: true, title: '暂无积分流水', desc: 'PointsChangeLog 中没有该会员的记录，积分余额无法追溯。' });

  return `
    <div class="drawer-head">
      <div style="display:flex;gap:12px;align-items:center">
        <span class="avatar" style="width:42px;height:42px;font-size:17px">${m.name.slice(0, 1)}</span>
        <div>
          <div class="eyebrow">会员 360 / MEMBER</div>
          <h2 style="margin-bottom:2px">${m.name}</h2>
          <div class="sub">${m.member_id} · ${m.phone}</div>
        </div>
      </div>
      <button class="icon-btn" data-action="close-drawer" aria-label="关闭">✕</button>
    </div>
    <div class="drawer-body">
      <div class="meta-grid">
        <div class="meta-item"><span>member_no</span><b>${m.member_no}</b></div>
        <div class="meta-item"><span>level_id</span><b>${(() => { const lv = memberLevelOf(m.level_id); return lv ? lv.level_name : m.level_id; })()}</b></div>
        <div class="meta-item"><span>register_date</span><b>${m.register_date}</b></div>
        <div class="meta-item"><span>total_points</span><b>${m.total_points} 分</b></div>
        <div class="meta-item"><span>累计消费（派生）</span><b>¥${money(memberSpend(id))}</b></div>
        <div class="meta-item"><span>订单数（派生）</span><b>${orders.length} 笔</b></div>
      </div>

      ${banner}

      <h3 class="sec-title">订单历史 <span class="mono">SalesOrder.member_id = ${m.member_id}</span></h3>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>transaction_id</th><th>门店</th><th>transaction_time</th><th class="right">total_amount</th></tr></thead>
          <tbody>${orderRows}</tbody>
        </table>
      </div>

      <h3 class="sec-title">积分时间线 <span class="mono">按 member_id + change_time 正序</span></h3>
      ${timeline}
    </div>
    <div class="drawer-foot">
      <button class="btn" data-action="go-points" data-id="${m.member_id}">积分流水页</button>
      <button class="btn primary" data-action="close-drawer">完成</button>
    </div>`;
}

function productDailySales(productId) {
  const days = ['2026-11-27', '2026-11-28', '2026-11-29', '2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03'];
  const rows = days.map(date => ({ date, label: date.slice(5), qty: 0, amount: 0 }));
  const byDate = Object.fromEntries(rows.map(row => [row.date, row]));

  DB.orders.forEach(order => {
    const row = byDate[dateOf(order.transaction_time)];
    if (!row) return;
    detailsOf(order.transaction_id).forEach(detail => {
      if (detail.product_id !== productId) return;
      row.qty += detail.quantity;
      row.amount += detail.subtotal;
    });
  });
  return rows;
}

function productTrendBars(values, labels, kind) {
  const max = Math.max(...values, 1);
  const bars = values.map((value, index) => {
    const height = value > 0 ? Math.max(value / max * 100, 8) : 2;
    const text = value > 0 ? (kind === 'amount' ? `¥${Math.round(value)}` : value) : '';
    return `
      <div class="mini-bar-col" title="${labels[index]} · ${kind === 'amount' ? `¥${money(value)}` : `${value} 件`}">
        <span class="mini-bar-value">${text}</span>
        <span class="mini-bar-track"><i class="${value > 0 ? kind : 'zero'}" style="--h:${height.toFixed(1)}%"></i></span>
        <small>${labels[index].slice(3)}</small>
      </div>`;
  }).join('');
  return `<div class="mini-bars" role="img" aria-label="${kind === 'amount' ? '销售额' : '销量'}趋势">${bars}</div>`;
}

function productDrawerHtml(id) {
  const p = productOf(id);
  if (!p) return '';
  const inv = DB.inventory.filter(r => r.product_id === id);
  const totalStock = inv.reduce((a, r) => a + r.stock_quantity, 0);
  const sales = productSales(id);
  const daily = productDailySales(id);
  const related = DB.orders.filter(o => detailsOf(o.transaction_id).some(d => d.product_id === id));
  const maxStock = Math.max(...inv.map(r => r.stock_quantity), 1);

  const stockRows = inv.map(r => {
    const s = storeOf(r.store_id);
    const st = invStatus(r);
    return `
      <div class="product-line">
        <span class="pl-rank">${s.store_id.replace('S', '')}</span>
        <div class="pl-main">
          <div class="pl-name">${s.store_name} ${invTag(r)}</div>
          <div class="bar ${st === 'out' ? 'warm' : ''}" style="margin-top:6px"><i style="--w:${(r.stock_quantity / maxStock * 100).toFixed(1)}%"></i></div>
        </div>
        <span class="pl-amt">${r.stock_quantity} / ${r.replenish_threshold}</span>
      </div>`;
  }).join('');

  const orderRows = related.length ? related.map(o => `
    <div class="product-line">
      <span class="pl-rank">${o.store_id.replace('S', '')}</span>
      <div class="pl-main">
        <div class="pl-name">${o.transaction_id}</div>
        <div class="pl-meta">${o.transaction_time} · ${memberOf(o.member_id).name} · ¥${money(o.total_amount)}</div>
      </div>
      <button class="btn sm ghost" data-action="open-order" data-id="${o.transaction_id}">查看</button>
    </div>`).join('') : emptyState({ mini: true, title: '暂无关联订单', desc: '该商品近 7 日没有销售记录。' });

  return `
    <div class="drawer-head">
      <div>
        <div class="eyebrow">商品 360 / PRODUCT</div>
        <h2>${p.product_name}</h2>
        <div class="sub">${p.product_id} · ${p.category} · 单价 ¥${money(p.unit_price)}</div>
      </div>
      <button class="icon-btn" data-action="close-drawer" aria-label="关闭">✕</button>
    </div>
    <div class="drawer-body">
      <div class="meta-grid">
        <div class="meta-item"><span>product_id / barcode</span><b>${p.product_id} · ${p.barcode}</b></div>
        <div class="meta-item"><span>brand / spec</span><b>${p.brand} · ${p.spec}</b></div>
        <div class="meta-item"><span>category</span><b>${p.category} · ${p.category_id}</b></div>
        <div class="meta-item"><span>unit_price / cost_price</span><b>¥${money(p.unit_price)} / ¥${money(p.cost_price)}</b></div>
        <div class="meta-item"><span>storage_type</span><b>${p.storage_type}${p.is_fresh_food ? ' · 鲜食' : ''}</b></div>
        <div class="meta-item"><span>shelf_life_hours</span><b>${p.shelf_life_hours} 小时</b></div>
        <div class="meta-item"><span>近 7 日销量 / 销售额</span><b>${sales.qty} ${p.unit} / ¥${money(sales.amount)}</b></div>
        <div class="meta-item"><span>主供应商</span><b>${(() => { const ps = DB.productSuppliers.find(x => x.product_id === p.product_id && x.is_primary); return ps ? supplierOf(ps.supplier_id).supplier_name : '—'; })()}</b></div>
      </div>

      <div class="banner info">
        <span>i</span>
        <div>全部门店合计库存 <b>${totalStock}</b> 件，其中 <b>${inv.filter(r => invStatus(r) !== 'healthy').length}</b> 个门店处于低库存或断货状态。</div>
      </div>

      <h3 class="sec-title">各门店库存分布 <span class="mono">Inventory · 数字为 stock / threshold</span></h3>
      ${stockRows}

      <h3 class="sec-title">近 7 日销量趋势 <span class="mono">SalesDetail.quantity / subtotal</span></h3>
      <div class="product-trends">
        <div class="trend-card">
          <div class="trend-card-head"><span>销售数量</span><b>${sales.qty} 件</b></div>
          ${productTrendBars(daily.map(row => row.qty), daily.map(row => row.label), 'qty')}
        </div>
        <div class="trend-card">
          <div class="trend-card-head"><span>销售金额</span><b>¥${money(sales.amount)}</b></div>
          ${productTrendBars(daily.map(row => row.amount), daily.map(row => row.label), 'amount')}
        </div>
      </div>
      <div class="trend-caption">按 SalesOrder.transaction_time 逐日汇总；无销售日期保留为 0。</div>

      <h3 class="sec-title">关联订单 <span class="mono">SalesDetail → SalesOrder</span></h3>
      ${orderRows}

      <div class="note">条码、品牌、规格、成本价、保质期与温层来自 Product 扩展字段；主供应商来自 ProductSupplier.is_primary。近期销量按 SalesDetail 逐日汇总，无销售日期保留为 0。</div>
    </div>
    <div class="drawer-foot">
      <button class="btn" data-action="go-inv-product" data-id="${p.product_id}">在库存矩阵中查看</button>
      <button class="btn primary" data-action="close-drawer">完成</button>
    </div>`;
}

function inventoryDrawerHtml(storeId, productId) {
  const s = storeOf(storeId);
  const p = productOf(productId);
  const row = invOf(storeId, productId);
  if (!s || !p || !row) return '';
  const st = invStatus(row);
  const otherStores = DB.inventory.filter(r => r.product_id === productId && r.store_id !== storeId);
  const soldQty = DB.orders.filter(o => o.store_id === storeId)
    .flatMap(o => detailsOf(o.transaction_id))
    .filter(d => d.product_id === productId)
    .reduce((a, d) => a + d.quantity, 0);

  const others = otherStores.map(r => `
    <div class="product-line">
      <span class="pl-rank">${r.store_id.replace('S', '')}</span>
      <div class="pl-main">
        <div class="pl-name">${storeOf(r.store_id).store_name} ${invTag(r)}</div>
        <div class="pl-meta">stock ${r.stock_quantity} · threshold ${r.replenish_threshold}</div>
      </div>
      <span class="pl-amt">${r.stock_quantity}</span>
    </div>`).join('');

  return `
    <div class="drawer-head">
      <div>
        <div class="eyebrow">库存详情 / INVENTORY</div>
        <h2>${p.product_name}</h2>
        <div class="sub">${s.store_name} · ${s.store_id} / ${p.product_id}</div>
      </div>
      <button class="icon-btn" data-action="close-drawer" aria-label="关闭">✕</button>
    </div>
    <div class="drawer-body">
      <div class="meta-grid">
        <div class="meta-item"><span>stock_quantity</span><b style="font-size:20px">${row.stock_quantity} 件</b></div>
        <div class="meta-item"><span>replenish_threshold</span><b style="font-size:20px">${row.replenish_threshold} 件</b></div>
        <div class="meta-item"><span>库存状态（派生）</span><b>${invStatusText(st)}</b></div>
        <div class="meta-item"><span>近 7 日该店销量（派生）</span><b>${soldQty} 件</b></div>
      </div>

      <div class="banner ${st === 'out' ? 'bad' : st === 'low' ? 'warn' : 'ok'}">
        <span>${st === 'healthy' ? '✓' : '!'}</span>
        <div>${st === 'out'
          ? `该商品在本门店已断货（stock_quantity = 0），建议立即补货。`
          : st === 'low'
            ? `库存低于补货阈值（${row.stock_quantity} ≤ ${row.replenish_threshold}），建议今日补货。`
            : `库存高于补货阈值（${row.stock_quantity} > ${row.replenish_threshold}），状态健康。`}</div>
      </div>

      <h3 class="sec-title">同商品 · 其他门店库存 <span class="mono">Inventory.product_id = ${p.product_id}</span></h3>
      ${others}

      <div class="note">
        <b>库存调整说明：</b>调整 Inventory.stock_quantity 时，系统会同步写入 <b>InventoryTransaction</b>（变动量、变动后库存、原因、操作人）与 AuditLog，可在「库存作业」回放账本。<br/>
        操作角色：总部管理员 / 店长（演示） · 店员默认只读。
      </div>
    </div>
    <div class="drawer-foot">
      <button class="btn" data-action="close-drawer">关闭</button>
      <button class="btn primary" data-action="adjust-open" data-store="${storeId}" data-product="${productId}">调整库存</button>
    </div>`;
}
