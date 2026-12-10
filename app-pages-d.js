/* =========================================================
   页面：效期批次 / 库存作业 / 采购收货 / 收银对账 /
        促销券 / 权限审计
   ========================================================= */

function segTabs(items, active, action) {
  return `<div class="seg">${items.map(([v, l]) =>
    `<button class="${active === v ? 'on' : ''}" data-action="${action}" data-value="${v}">${l}</button>`).join('')}</div>`;
}

function kvGrid(items) {
  return `<div class="meta-grid">${items.map(([k, v]) =>
    `<div class="meta-item"><span>${k}</span><b>${v}</b></div>`).join('')}</div>`;
}

/* =========================================================
   效期与批次
   ========================================================= */

function batchFiltered() {
  const f = state.batches;
  return DB.batches.filter(b => {
    const okStore = f.store === 'ALL' || b.store_id === f.store;
    const st = batchStatusOf(b);
    const days = daysFromToday(b.expiry_date);
    const okStatus = f.status === 'ALL'
      || (f.status === 'soon' ? b.quantity_on_hand > 0 && days >= 0 && days <= 7 : st === f.status);
    return okStore && okStatus;
  }).sort((a, b) => a.expiry_date.localeCompare(b.expiry_date));
}

function batchesTableHtml() {
  const list = batchFiltered();
  if (!list.length) {
    return emptyState({ title: '没有匹配的批次', desc: '调整门店或效期状态后再试。' });
  }
  const rows = list.map(b => {
    const s = storeOf(b.store_id);
    const p = productOf(b.product_id);
    const days = daysFromToday(b.expiry_date);
    const daysText = days < 0 ? `已过期 ${Math.abs(days)} 天` : days === 0 ? '今日到期' : `剩 ${days} 天`;
    return `
      <tr class="clickable" data-action="open-batch" data-id="${b.batch_id}">
        <td class="row-id">${b.batch_no}</td>
        <td>${s.store_name}<span class="muted tiny"> · ${b.store_id}</span></td>
        <td class="strong">${p.product_name}</td>
        <td class="num">${b.production_date}</td>
        <td class="num">${b.expiry_date}</td>
        <td class="num ${days <= 2 ? 'strong' : ''}">${daysText}</td>
        <td class="num right strong">${b.quantity_on_hand}</td>
        <td class="num right">¥${money(b.unit_cost)}</td>
        <td>${batchTag(b)}</td>
        <td><button class="btn sm ghost" data-action="open-batch" data-id="${b.batch_id}">批次详情</button></td>
      </tr>`;
  }).join('');

  return `
    <div class="table-wrap">
      <table class="table">
        <thead><tr>
          <th>批次号</th><th>门店</th><th>商品</th><th>生产日期</th><th>到期日期</th>
          <th>剩余效期</th><th class="right">在库数量</th><th class="right">成本价</th><th>状态</th><th></th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  `;
}

function batchCheckTableHtml() {
  const rows = DB.inventory.filter(r => batchesOf(r.store_id, r.product_id).length);
  return `
    <div class="table-wrap">
      <table class="table">
        <thead><tr><th>门店</th><th>商品</th><th class="right">库存数量</th><th class="right">批次在库合计</th><th class="right">差异</th><th>校验</th></tr></thead>
        <tbody>${rows.map(r => {
          const p = productOf(r.product_id);
          const s = storeOf(r.store_id);
          const total = batchSumOf(r.store_id, r.product_id);
          const diff = r.stock_quantity - total;
          return `<tr>
            <td>${s.store_name}</td><td>${p.product_name}</td>
            <td class="num right">${r.stock_quantity}</td><td class="num right">${total}</td>
            <td class="num right">${diff}</td>
            <td>${Math.abs(diff) < 0.005 ? tag('一致', 'ok', true) : tag('不一致', 'bad', true)}</td>
          </tr>`;
        }).join('')}</tbody>
      </table>
    </div>
    <div class="note">校验规则：仅对存在批次的 门店×商品，比对库存数量与各批次在库量合计。</div>`;
}

function renderBatches() {
  const all = DB.batches;
  const soon = expiringBatchRows();
  const expired = expiredBatchRows();
  const onHand = all.reduce((a, b) => a + b.quantity_on_hand, 0);

  return head(
    '05 / 效期管理',
    '效期与批次',
    '按批次追踪效期，临期预警、过期锁定与批次库存校验',
    `<a class="btn primary" href="#/anomalies">处理临期 / 过期批次 ${icon('arrow')}</a>`
  ) + pageBody(`
    <div class="stat-strip">
      <div class="stat-box"><div class="lbl">批次数</div><div class="val">${all.length}<small>个</small></div></div>
      <div class="stat-box"><div class="lbl">批次在库合计</div><div class="val">${onHand}<small>件</small></div></div>
      <div class="stat-box"><div class="lbl">7 天内到期</div><div class="val" style="color:var(--warn)">${soon.length}<small>个</small></div></div>
      <div class="stat-box"><div class="lbl">已过期批次</div><div class="val" style="color:var(--danger)">${expired.length}<small>个</small></div></div>
    </div>

    <div class="banner warn">
      <span>!</span>
      <div><b>效期预警：${soon.length} 个批次将在 7 天内到期。</b><br/>最近到期：${soon[0] ? `${storeOf(soon[0].store_id).store_name} · ${productOf(soon[0].product_id).product_name} · ${soon[0].batch_no} · ${soon[0].expiry_date}` : '—'}。已过期批次需整批报损并从货架下架。</div>
    </div>

    <div class="filter-bar">
      <select class="select" data-filter="batch-store">
        <option value="ALL">全部门店</option>
        ${DB.stores.map(s => `<option value="${s.store_id}" ${state.batches.store === s.store_id ? 'selected' : ''}>${s.store_name}</option>`).join('')}
      </select>
      ${segTabs([['ALL', '全部'], ['normal', '正常'], ['expiring', '临期'], ['soon', '7 天内'], ['expired', '已过期']], state.batches.status, 'batch-status')}
      <span class="filter-spacer"></span>
      <span class="result-count">${batchFiltered().length} / ${DB.batches.length} 个批次</span>
    </div>

    ${card({
      title: '批次效期清单',
      sub: '按到期日期升序 · 点击行查看批次流水',
      body: batchesTableHtml()
    })}

    ${card({
      cls: 'mt-16',
      title: '批次与聚合库存校验',
      sub: '批次在库合计与库存数量比对',
      body: batchCheckTableHtml()
    })}
  `);
}

function batchDrawerHtml(id) {
  const b = batchOf(id);
  if (!b) return '';
  const s = storeOf(b.store_id);
  const p = productOf(b.product_id);
  const days = daysFromToday(b.expiry_date);
  const st = batchStatusOf(b);
  const moves = DB.inventoryTransactions.filter(t => t.batch_id === b.batch_id)
    .sort((x, y) => y.created_at.localeCompare(x.created_at));
  const wastes = DB.wasteRecords.filter(w => w.batch_id === b.batch_id);

  const moveRows = moves.length ? moves.map(t => `
    <tr>
      <td class="row-id">#${t.movement_id}</td>
      <td>${tag(t.change_type, t.quantity_change > 0 ? 'ok' : t.change_type === '报损' ? 'bad' : 'mute', true)}</td>
      <td class="num right ${t.quantity_change > 0 ? '' : ''}" style="color:${t.quantity_change > 0 ? 'var(--ok)' : 'var(--warn)'};font-weight:600">${t.quantity_change > 0 ? '+' : ''}${t.quantity_change}</td>
      <td class="num right">${t.stock_after}</td>
      <td class="num">${t.created_at}</td>
      <td>${t.reference_type} · ${t.reference_id}</td>
      <td>${employeeOf(t.operator_id) ? employeeOf(t.operator_id).employee_name : t.operator_id}</td>
    </tr>`).join('') : `<tr><td colspan="7">${emptyState({ mini: true, title: '暂无批次流水', desc: '该批次尚未发生库存变动。' })}</td></tr>`;

  return `
    <div class="drawer-head">
      <div>
        <div class="eyebrow">效期批次</div>
        <h2>${b.batch_no}</h2>
        <div class="sub">${s.store_name} · ${p.product_name} · ${b.batch_no}</div>
      </div>
      <button class="icon-btn" data-action="close-drawer" aria-label="关闭">✕</button>
    </div>
    <div class="drawer-body">
      ${kvGrid([
        ['门店', b.store_id],
        ['商品', `${b.product_id} · ${p.brand}`],
        ['生产日期', b.production_date],
        ['到期日期', b.expiry_date],
        ['剩余效期', days < 0 ? `已过期 ${Math.abs(days)} 天` : `${days} 天`],
        ['在库数量', `${b.quantity_on_hand} ${p.unit}`],
        ['成本价', `¥${money(b.unit_cost)}`],
        ['入库时间', b.received_at]
      ])}

      <div class="banner ${st === 'expired' ? 'bad' : st === 'expiring' ? 'warn' : 'ok'}">
        <span>${st === 'normal' ? '✓' : '!'}</span>
        <div>${st === 'expired'
          ? `该批次已过期，必须下架并整批报损；当前在库 ${b.quantity_on_hand}。`
          : st === 'expiring'
            ? `该批次将在 ${days} 天内到期，建议立即打折出清或调拨。`
            : `效期正常，剩余 ${days} 天。${p.storage_type === '冷藏' ? '需全程冷藏（2–6℃）。' : ''}`}</div>
      </div>

      ${wastes.length ? `<div class="note"><b>报损记录：</b>${wastes.map(w => `${w.created_at} · ${w.quantity} 件 · ${w.reason} · ¥${money(w.waste_amount)}`).join('<br/>')}</div>` : ''}

      <h3 class="sec-title">批次库存流水</h3>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>流水号</th><th>变动类型</th><th class="right">变动量</th><th class="right">变动后库存</th><th>创建时间</th><th>关联单据</th><th>操作人</th></tr></thead>
          <tbody>${moveRows}</tbody>
        </table>
      </div>

      <div class="note">批次在库量应与库存流水及库存数量保持一致，差异会在此处提示。</div>
    </div>
    <div class="drawer-foot">
      <button class="btn primary" data-action="treat-open" data-kind="expiry" data-id="${b.batch_id}">处理批次</button>
      <button class="btn" data-action="close-drawer">完成</button>
    </div>`;
}

/* =========================================================
   库存作业：流水 / 盘点 / 调拨 / 报损
   ========================================================= */

function ledgerRowsFiltered() {
  const f = state.stockops;
  return DB.inventoryTransactions.filter(t => {
    const okStore = f.store === 'ALL' || t.store_id === f.store;
    const okType = f.type === 'ALL' || t.change_type === f.type;
    return okStore && okType;
  }).sort((a, b) => (b.created_at.localeCompare(a.created_at)) || (b.movement_id - a.movement_id));
}

function stockopsLedgerHtml() {
  const list = ledgerRowsFiltered();
  if (!list.length) {
    return emptyState({ title: '没有匹配的库存流水', desc: '调整门店或变动类型后再试。' });
  }
  return `
    <div class="filter-bar">
      <select class="select" data-filter="stockops-store">
        <option value="ALL">全部门店</option>
        ${DB.stores.map(s => `<option value="${s.store_id}" ${state.stockops.store === s.store_id ? 'selected' : ''}>${s.store_name}</option>`).join('')}
      </select>
      ${segTabs([['ALL', '全部'], ['期初导入', '期初'], ['采购入库', '入库'], ['销售出库', '销售出库'], ['报损', '报损']], state.stockops.type, 'stockops-type')}
      <span class="filter-spacer"></span>
      <span class="result-count">${list.length} / ${DB.inventoryTransactions.length} 条流水</span>
    </div>
    ${card({
      title: '库存流水账本',
      sub: '库存变动的唯一账本 · 变动后库存可回放校验',
      body: `
        <div class="table-wrap">
          <table class="table">
            <thead><tr>
              <th>流水号</th><th>创建时间</th><th>门店 / 商品</th><th>批次</th><th>变动类型</th>
              <th class="right">变动量</th><th class="right">变动后库存</th><th>关联单据</th><th>操作人</th>
            </tr></thead>
            <tbody>${list.map(t => {
              const s = storeOf(t.store_id);
              const p = productOf(t.product_id);
              const tone = t.change_type === '报损' ? 'bad' : t.quantity_change > 0 ? 'ok' : 'mute';
              return `<tr>
                <td class="row-id">#${t.movement_id}</td>
                <td class="num">${t.created_at}</td>
                <td>${s.store_name}<span class="muted tiny"> · ${p.product_name}</span></td>
                <td class="num">${t.batch_id ? `#${t.batch_id}` : '<span class="muted">—</span>'}</td>
                <td>${tag(t.change_type, tone, true)}</td>
                <td class="num right strong" style="color:${t.quantity_change > 0 ? 'var(--ok)' : t.change_type === '报损' ? 'var(--danger)' : 'var(--ink-2)'}">${t.quantity_change > 0 ? '+' : ''}${t.quantity_change}</td>
                <td class="num right">${t.stock_after}</td>
                <td><span class="mono tiny">${t.reference_type}</span><br/><span class="muted tiny">${t.reference_id}</span></td>
                <td>${employeeOf(t.operator_id) ? employeeOf(t.operator_id).employee_name : t.operator_id}</td>
              </tr>`;
            }).join('')}</tbody>
          </table>
        </div>` })}
    ${card({
      cls: 'mt-16',
      title: '聚合库存与账本校验',
      sub: '最新流水的变动后数量与库存数量比对',
      head: ledgerIssues().length ? tag(`${ledgerIssues().length} 项差异`, 'bad', true) : tag('全部一致', 'ok', true),
      body: `
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>门店</th><th>商品</th><th class="right">库存数量</th><th class="right">账本库存</th><th class="right">差异</th><th>校验</th></tr></thead>
            <tbody>${ledgerCheckRows().map(r => `<tr>
              <td>${storeOf(r.store_id).store_name}</td><td>${productOf(r.product_id).product_name}</td>
              <td class="num right">${r.stock_quantity}</td><td class="num right">${r.ledger === null ? '—' : r.ledger}</td>
              <td class="num right">${r.diff === null ? '—' : r.diff}</td>
              <td>${r.diff !== null && Math.abs(r.diff) < 0.005 ? tag('一致', 'ok', true) : tag('无流水 / 差异', 'warn', true)}</td>
            </tr>`).join('')}</tbody>
          </table>
        </div>` })}
  `;
}

function stockopsCountsHtml() {
  const counts = DB.inventoryCounts;
  return counts.map(c => {
    const items = DB.inventoryCountItems.filter(i => i.count_id === c.count_id);
    const diff = items.reduce((a, i) => a + Math.abs(i.difference), 0);
    return card({
      title: `${c.count_no} · ${storeOf(c.store_id).store_name}`,
      sub: `盘点日期 ${c.count_date} · 创建人 ${c.created_by} · 确认人 ${c.confirmed_by || '—'}`,
      head: `${tag(c.status, c.status === '已确认' ? 'ok' : 'warn', true)} <span class="muted tiny">合计差异 ${diff}</span>`,
      body: `
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>商品</th><th class="right">系统库存</th><th class="right">实盘数量</th><th class="right">差异</th><th>原因</th></tr></thead>
            <tbody>${items.map(i => `<tr>
              <td>${productOf(i.product_id).product_name}</td>
              <td class="num right">${i.system_qty}</td>
              <td class="num right">${i.counted_qty}</td>
              <td class="num right ${i.difference ? 'strong' : ''}" style="color:${i.difference ? 'var(--warn)' : 'var(--ink-2)'}">${i.difference > 0 ? '+' : ''}${i.difference}</td>
              <td>${i.reason || '<span class="muted">—</span>'}</td>
            </tr>`).join('')}</tbody>
          </table>
        </div>
        <div class="note">盘点确认后，差异需通过库存流水调整库存；当前盘点单差异为 0，随后 P05 因过期整批报损。</div>`,
      cls: 'mt-16'
    });
  }).join('') + `<div class="mt-16">${card({
    title: '盘点执行建议',
    sub: '盘点任务与盘点明细',
    body: `<div class="check-list">
      <div class="check-item"><b>1</b><span>冻结重点单品库存，避免盘点期间继续销售。</span></div>
      <div class="check-item"><b>2</b><span>按货架顺序扫码计数，系统库存取盘点开始时的快照值。</span></div>
      <div class="check-item"><b>3</b><span>差异超过阈值需二次复盘并填写原因。</span></div>
      <div class="check-item"><b>4</b><span>确认后写入库存流水，保证账实一致可追溯。</span></div>
    </div>`
  })}</div>`;
}

function stockopsTransfersHtml() {
  return DB.stockTransfers.map(t => {
    const from = storeOf(t.from_store_id);
    const to = storeOf(t.to_store_id);
    const items = DB.stockTransferItems.filter(i => i.transfer_id === t.transfer_id);
    return card({
      title: `${t.transfer_no} · 门店调拨`,
      sub: t.remark,
      head: tag(t.status, t.status === '申请' ? 'warn' : t.status === '已批准' ? 'info' : 'ok', true),
      body: `
        <div class="transfer-flow">
          <div class="transfer-node"><span>调出</span><b>${from.store_name}</b><small>${from.store_id}</small></div>
          <div class="transfer-arrow">${icon('arrow')}<em>${items.reduce((a, i) => a + i.quantity, 0)} 件</em></div>
          <div class="transfer-node to"><span>调入</span><b>${to.store_name}</b><small>${to.store_id}</small></div>
        </div>
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>商品</th><th class="right">数量</th><th class="right">调出店库存</th><th class="right">调入店库存</th></tr></thead>
            <tbody>${items.map(i => {
              const a = invOf(t.from_store_id, i.product_id);
              const b = invOf(t.to_store_id, i.product_id);
              return `<tr>
                <td>${productOf(i.product_id).product_name}</td>
                <td class="num right strong">${i.quantity}</td>
                <td class="num right">${a ? a.stock_quantity : '—'}</td>
                <td class="num right">${b ? b.stock_quantity : '—'}</td>
              </tr>`;
            }).join('')}</tbody>
          </table>
        </div>
        <div class="note">调拨单审批通过后，调出店与调入店分别生成库存流水；调出/调入门店不能相同。</div>
        <div class="modal-foot" style="justify-content:flex-start">
          
          
        </div>`
    });
  }).join('');
}

function stockopsWasteHtml() {
  if (!DB.wasteRecords.length) {
    return emptyState({ title: '暂无报损记录', desc: '过期、破损或临期下架商品会在此登记。' });
  }
  return `
    ${card({
      title: '报损记录',
      sub: '报损必须关联批次并写入库存流水',
      head: ``,
      body: `
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>报损单号</th><th>创建时间</th><th>门店</th><th>商品</th><th>批次</th><th class="right">数量</th><th>原因</th><th class="right">报损金额</th><th>操作人</th></tr></thead>
            <tbody>${DB.wasteRecords.map(w => `<tr>
              <td class="row-id">#${w.waste_id}</td>
              <td class="num">${w.created_at}</td>
              <td>${storeOf(w.store_id).store_name}</td>
              <td>${productOf(w.product_id).product_name}</td>
              <td><button class="link-arrow" data-action="open-batch" data-id="${w.batch_id}">#${w.batch_id}</button></td>
              <td class="num right strong">${w.quantity}</td>
              <td>${tag(w.reason, 'bad', true)}</td>
              <td class="num right">¥${money(w.waste_amount)}</td>
              <td>${employeeOf(w.operator_id) ? employeeOf(w.operator_id).employee_name : w.operator_id}</td>
            </tr>`).join('')}</tbody>
          </table>
        </div>
        <div class="note">报损金额按 成本价 × 数量 计算；本次 S01 / P05 过期整批报损 10 件，金额 ¥65.00。</div>`
    })}`;
}

function stockopsRegionHtml() {
  if (state.stockops.tab === 'counts') return stockopsCountsHtml();
  if (state.stockops.tab === 'transfers') return stockopsTransfersHtml();
  if (state.stockops.tab === 'waste') return stockopsWasteHtml();
  return stockopsLedgerHtml();
}

function renderStockOps() {
  const all = DB.inventoryTransactions;
  const inbound = all.filter(t => t.quantity_change > 0).reduce((a, t) => a + t.quantity_change, 0);
  const outbound = all.filter(t => t.quantity_change < 0).reduce((a, t) => a + Math.abs(t.quantity_change), 0);

  return head(
    '06 / 库存作业',
    '库存作业',
    '库存流水、盘点、调拨与报损的作业记录',
    `<a class="btn primary" href="#/inventory">盘点 / 补货 ${icon('arrow')}</a>
     <button class="btn" data-action="data-new" data-table="InventoryCount">新增盘点单</button>
     <button class="btn" data-action="data-new" data-table="StockTransfer">新增调拨单</button>`
  ) + pageBody(`
    <div class="stat-strip">
      <div class="stat-box"><div class="lbl">库存流水</div><div class="val">${all.length}<small>条</small></div></div>
      <div class="stat-box"><div class="lbl">累计入库</div><div class="val" style="color:var(--ok)">+${inbound}<small>件</small></div></div>
      <div class="stat-box"><div class="lbl">累计出库</div><div class="val" style="color:var(--warn)">-${outbound}<small>件</small></div></div>
      <div class="stat-box"><div class="lbl">账本差异</div><div class="val" style="color:${ledgerIssues().length ? 'var(--danger)' : 'var(--ink)'}">${ledgerIssues().length}<small>项</small></div></div>
    </div>

    <div class="filter-bar">
      ${segTabs([['ledger', '库存流水'], ['counts', '盘点'], ['transfers', '调拨'], ['waste', '报损']], state.stockops.tab, 'stockops-tab')}
      <span class="filter-spacer"></span>
      <span class="result-count">${state.stockops.tab === 'ledger' ? '按时间倒序 · 支持门店与类型筛选' : '单据与审批状态'}</span>
    </div>

    <div id="stockops-region">${stockopsRegionHtml()}</div>
  `);
}

/* =========================================================
   采购与收货
   ========================================================= */

function purchaseFiltered() {
  const f = state.purchase.status;
  return DB.purchaseOrders.filter(po => {
    if (f === 'ALL') return true;
    if (f === 'pending') return purchaseItemsOf(po.purchase_id).some(i => i.received_qty < i.ordered_qty);
    return po.status === f;
  });
}

function purchaseStatusTag(status) {
  return tag(status, status === '已收货' ? 'ok' : status === '已下单' ? 'info' : 'warn', true);
}

function renderPurchase() {
  const pending = pendingPurchaseRows().length;
  const suppliers = DB.suppliers.map(s => {
    const links = DB.productSuppliers.filter(ps => ps.supplier_id === s.supplier_id);
    const products = links.map(l => productOf(l.product_id).product_name);
    const poCount = DB.purchaseOrders.filter(po => po.supplier_id === s.supplier_id).length;
    return `
      <article class="card supplier-card">
        <div class="supplier-top">
          <div>
            <div class="store-code">${s.supplier_id}</div>
            <div class="supplier-name">${s.supplier_name}</div>
          </div>
          ${tag(s.status, 'ok', true)}
        </div>
        <div class="supplier-meta">
          <span>${icon('phone')} ${s.phone}</span>
          <span>${icon('pin')} ${s.address}</span>
        </div>
        <div class="supplier-stats">
          <div><span>结算</span><b>${s.settlement_type}</b></div>
          <div><span>提前期</span><b>${s.lead_time_days} 天</b></div>
          <div><span>供货 SKU</span><b>${links.length}</b></div>
          <div><span>订货单</span><b>${poCount}</b></div>
        </div>
        <div class="chip-row">${products.slice(0, 4).map(n => `<span class="chip">${n}</span>`).join('')}${products.length > 4 ? `<span class="chip muted">+${products.length - 4}</span>` : ''}</div>
      </article>`;
  }).join('');

  const poCards = purchaseFiltered().map(po => {
    const s = storeOf(po.store_id);
    const sup = supplierOf(po.supplier_id);
    const prog = purchaseProgressOf(po);
    return `
      <article class="card po-card hoverable" data-action="open-purchase" data-id="${po.purchase_id}">
        <div class="po-top">
          <div>
            <div class="store-code">${po.purchase_no}</div>
            <div class="po-title">${s.store_name} <span class="muted tiny">← ${sup.supplier_name}</span></div>
          </div>
          ${purchaseStatusTag(po.status)}
        </div>
        <div class="po-meta">下单 ${po.order_date.slice(0, 10)} · 预计到货 ${po.expected_date} · 总额 <b>¥${money(po.total_amount)}</b></div>
        <div class="po-progress">
          <div class="po-progress-head"><span>收货进度</span><b>${prog.received} / ${prog.ordered} 件 · ${prog.rate.toFixed(0)}%</b></div>
          <div class="bar"><i style="--w:${prog.rate.toFixed(1)}%"></i></div>
        </div>
        <div class="po-items">${prog.items.map(i => `
          <span class="po-item">${productOf(i.product_id).product_name} <b>${i.received_qty}/${i.ordered_qty}</b></span>`).join('')}</div>
        <div class="po-foot">
          <span class="muted tiny">${po.remark || '—'}</span>
          <button class="btn sm ghost" data-action="open-purchase" data-id="${po.purchase_id}">查看订货单</button>
        </div>
      </article>`;
  }).join('');

  const receiptCards = DB.goodsReceipts.map(r => {
    const items = DB.goodsReceiptItems.filter(i => i.receipt_id === r.receipt_id);
    return `
      <div class="feed-card">
        <div class="feed-head">${tag('已入库', 'ok', true)}<b>${r.receipt_no}</b><span class="muted tiny">${r.received_at}</span></div>
        <div class="feed-sub">${storeOf(r.store_id).store_name} · ${supplierOf(r.supplier_id).supplier_name} · ${r.remark}</div>
        ${items.map(i => `<div class="feed-line">${productOf(i.product_id).product_name}<span class="mono">${i.quantity} 件 · ${i.batch_no} · 到期 ${i.expiry_date}</span>${tag(i.temperature_zone, 'info')}</div>`).join('')}
      </div>`;
  }).join('');

  const deliveryCards = DB.deliveries.map(d => {
    const items = DB.deliveryItems.filter(i => i.delivery_id === d.delivery_id);
    return `
      <div class="feed-card">
        <div class="feed-head">${tag(d.status, d.status === '已送达' ? 'ok' : 'info', true)}<b>${d.delivery_no}</b><span class="muted tiny">${d.delivery_date}</span></div>
        <div class="feed-sub">${storeOf(d.store_id).store_name} · ${supplierOf(d.supplier_id).supplier_name} · ${d.temperature_zone}${d.arrived_at ? ` · 到达 ${d.arrived_at}` : ''}</div>
        <div class="chip-row">${items.map(i => `<span class="chip">${productOf(i.product_id).product_name} × ${i.quantity}</span>`).join('')}</div>
      </div>`;
  }).join('');

  return head(
    '07 / 供应链',
    '采购与收货',
    '从订货到配送、收货、批次入库的完整链路',
    `<button class="btn primary" data-action="data-new" data-table="PurchaseOrder">新增订货单</button>
     <button class="btn" data-action="data-new" data-table="Supplier">新增供应商</button>
     <a class="btn" href="#/anomalies">待收货处理 ${icon('arrow')}</a>`
  ) + pageBody(`
    <div class="stat-strip">
      <div class="stat-box"><div class="lbl">供应商</div><div class="val">${DB.suppliers.length}<small>家</small></div></div>
      <div class="stat-box"><div class="lbl">订货单</div><div class="val">${DB.purchaseOrders.length}<small>张</small></div></div>
      <div class="stat-box"><div class="lbl">待收货</div><div class="val" style="color:${pending ? 'var(--warn)' : 'var(--ink)'}">${pending}<small>张</small></div></div>
      <div class="stat-box"><div class="lbl">配送计划</div><div class="val">${DB.deliveries.length}<small>条</small></div></div>
    </div>

    <div class="supplier-grid">${suppliers}</div>

    <div class="filter-bar" style="margin-top:16px">
      ${segTabs([['ALL', '全部订货单'], ['pending', '待收货'], ['已收货', '已收货']], state.purchase.status, 'purchase-status')}
      <span class="filter-spacer"></span>
      <span class="result-count">${purchaseFiltered().length} / ${DB.purchaseOrders.length} 张</span>
    </div>

    <div class="grid g12">
      ${card({
        cls: 'span-7',
        title: '订货单',
        sub: '收货率 = 累计收货量 / 累计订货量',
        body: poCards || emptyState({ title: '没有匹配的订货单', desc: '切换筛选条件后再试。' })
      })}
      ${card({
        cls: 'span-5',
        title: '收货与配送',
        sub: '收货即生成批次',
        body: `<div class="feed-list">${receiptCards}${deliveryCards}</div>`
      })}
    </div>
  `);
}

function purchaseDrawerHtml(id) {
  const po = purchaseOf(id);
  if (!po) return '';
  const s = storeOf(po.store_id);
  const sup = supplierOf(po.supplier_id);
  const prog = purchaseProgressOf(po);
  const receipts = receiptOfPurchase(po.purchase_id);
  const deliveries = DB.deliveries.filter(d => d.store_id === po.store_id && d.supplier_id === po.supplier_id);

  const itemRows = prog.items.map(i => {
    const rate = i.ordered_qty ? i.received_qty / i.ordered_qty * 100 : 0;
    return `<tr>
      <td>${productOf(i.product_id).product_name}</td>
      <td class="num right">${i.ordered_qty}</td>
      <td class="num right">${i.received_qty}</td>
      <td style="min-width:110px"><div class="bar"><i style="--w:${rate.toFixed(1)}%"></i></div></td>
      <td class="num right">¥${money(i.unit_cost)}</td>
      <td class="num right strong">¥${money(i.amount)}</td>
    </tr>`;
  }).join('');

  return `
    <div class="drawer-head">
      <div>
        <div class="eyebrow">订货单</div>
        <h2>${po.purchase_no}</h2>
        <div class="sub">${s.store_name} · ${sup.supplier_name} · ${po.order_date}</div>
      </div>
      <button class="icon-btn" data-action="close-drawer" aria-label="关闭">✕</button>
    </div>
    <div class="drawer-body">
      ${kvGrid([
        ['门店', s.store_name],
        ['供应商', sup.supplier_name],
        ['下单日期', po.order_date],
        ['预计到货', po.expected_date],
        ['制单人', employeeOf(po.created_by) ? employeeOf(po.created_by).employee_name : po.created_by],
        ['审批人', employeeOf(po.approved_by) ? employeeOf(po.approved_by).employee_name : po.approved_by],
        ['状态', purchaseStatusTag(po.status)],
        ['总金额', `¥${money(po.total_amount)}`]
      ])}

      <div class="banner ${prog.rate >= 100 ? 'ok' : 'warn'}">
        <span>${prog.rate >= 100 ? '✓' : '!'}</span>
        <div>收货进度 <b>${prog.received} / ${prog.ordered}</b> 件（${prog.rate.toFixed(1)}%）。${prog.rate >= 100 ? '该订货单已全部收货并入库。' : '仍有商品未收货，到货后需生成收货单与批次。'}</div>
      </div>

      <h3 class="sec-title">订货明细 <span class="mono">${prog.items.length} 行</span></h3>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>商品</th><th class="right">订货量</th><th class="right">收货量</th><th>收货率</th><th class="right">成本价</th><th class="right">金额</th></tr></thead>
          <tbody>${itemRows}</tbody>
        </table>
      </div>
      <div class="sum-row total"><span>订货总额 total_amount</span><b>¥${money(po.total_amount)}</b></div>

      <h3 class="sec-title">关联收货单</h3>
      ${receipts.length ? receipts.map(r => `
        <div class="feed-card">
          <div class="feed-head">${tag(r.status, 'ok', true)}<b>${r.receipt_no}</b><span class="muted tiny">${r.received_at}</span></div>
          <div class="feed-sub">${r.remark}</div>
          ${DB.goodsReceiptItems.filter(i => i.receipt_id === r.receipt_id).map(i => `<div class="feed-line">${productOf(i.product_id).product_name}<span class="mono">${i.quantity} 件 · ${i.batch_no} · 到期 ${i.expiry_date}</span>${tag(i.temperature_zone, 'info')}</div>`).join('')}
        </div>`).join('') : `<div class="note">该订货单尚未生成收货单。收货时需登记批次信息，并同步库存流水。</div>`}

      <h3 class="sec-title">关联配送</h3>
      <div class="feed-list">${deliveries.length ? deliveries.map(d => `
        <div class="feed-card">
          <div class="feed-head">${tag(d.status, d.status === '已送达' ? 'ok' : 'info', true)}<b>${d.delivery_no}</b><span class="muted tiny">${d.delivery_date}</span></div>
          <div class="feed-sub">${d.temperature_zone} · ${d.arrived_at ? `到达 ${d.arrived_at}` : '尚未到达'}</div>
        </div>`).join('') : `<div class="note">暂无关联配送计划。</div>`}</div>

      <div class="note">订货单审批通过后状态变为「已下单」；收货完成写入批次与库存流水后变为「已收货」。</div>
    </div>
    <div class="drawer-foot">
      ${['已收货', '已取消'].includes(po.status) ? '' : `<button class="btn primary" data-action="treat-open" data-kind="purchase" data-id="${po.purchase_id}">收货 / 取消订单</button>`}
      <button class="btn" data-action="close-drawer">关闭</button>
    </div>`;
}

/* =========================================================
   收银对账：班次 / 支付 / 退货
   ========================================================= */

function shiftRowsFiltered() {
  const f = state.settlement.store;
  return DB.shifts.filter(sh => f === 'ALL' || sh.store_id === f);
}

function settlementShiftHtml() {
  const list = shiftRowsFiltered();
  const rows = list.map(sh => {
    const sum = shiftSummaryOf(sh);
    return `
      <tr class="clickable" data-action="open-shift" data-id="${sh.shift_id}">
        <td class="row-id">${sh.shift_no}</td>
        <td>${storeOf(sh.store_id).store_name}<span class="muted tiny"> · ${sh.employee_id}</span></td>
        <td class="num">${sh.business_date}</td>
        <td class="num">${sh.start_at.slice(11, 16)} – ${sh.end_at ? sh.end_at.slice(11, 16) : '进行中'}</td>
        <td class="num right">${sum.orders.length}</td>
        <td class="num right">¥${money(sum.sales)}</td>
        <td class="num right">¥${money(sum.cash)}</td>
        <td class="num right">¥${money(sh.opening_cash)}</td>
        <td class="num right">${sh.closing_cash === null ? '—' : `¥${money(sh.closing_cash)}`}</td>
        <td class="num right ${sum.diff ? 'strong' : ''}" style="color:${sum.diff ? 'var(--danger)' : 'var(--ok)'}">${sum.diff === null ? '—' : `¥${money(sum.diff)}`}</td>
        <td>${tag(sh.status, sh.status === '已对账' ? 'ok' : sh.status === '已交班' ? 'info' : 'warn', true)}</td>
      </tr>`;
  }).join('');

  return `
    <div class="filter-bar">
      <select class="select" data-filter="settlement-store">
        <option value="ALL">全部门店</option>
        ${DB.stores.map(s => `<option value="${s.store_id}" ${state.settlement.store === s.store_id ? 'selected' : ''}>${s.store_name}</option>`).join('')}
      </select>
      <span class="filter-spacer"></span>
      <span class="result-count">${list.length} / ${DB.shifts.length} 个班次</span>
    </div>
    ${card({
      title: '班次现金对账',
      sub: '现金差异 = 期末现金 − 期初现金 − 现金支付合计',
      head: shiftIssues().length ? tag(`${shiftIssues().length} 个差异`, 'bad', true) : tag('全部平账', 'ok', true),
      body: `
        <div class="table-wrap">
          <table class="table">
            <thead><tr>
              <th>班次号</th><th>门店 / 员工</th><th>营业日期</th><th>班次时间</th>
              <th class="right">订单</th><th class="right">销售额</th><th class="right">现金收款</th>
              <th class="right">期初现金</th><th class="right">期末现金</th><th class="right">现金差异</th><th>状态</th>
            </tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        <div class="note">进行中的班次尚无交班现金，不做差异判断；已交班 / 已对账班次必须平账。</div>`
    })}`;
}

function settlementPaymentHtml() {
  const rows = DB.payments.map(p => {
    const o = orderOf(p.transaction_id);
    const check = o ? paymentCheck(o) : null;
    return `<tr>
      <td class="row-id">#${p.payment_id}</td>
      <td><button class="link-arrow" data-action="open-order" data-id="${p.transaction_id}">${p.transaction_id}</button></td>
      <td>${tag(p.payment_method, p.payment_method === '现金' ? 'info' : 'mute', true)}</td>
      <td class="num right strong">¥${money(p.amount)}</td>
      <td>${tag(p.status, 'ok', true)}</td>
      <td class="num">${p.trade_no || '<span class="muted">—</span>'}</td>
      <td class="num">${p.paid_at}</td>
      <td>${check ? (check.ok ? tag('订单已平', 'ok', true) : tag('金额差异', 'bad', true)) : '—'}</td>
    </tr>`;
  }).join('');

  const orderChecks = DB.orders.map(o => {
    const c = paymentCheck(o);
    return `<div class="check-line ${c.ok ? '' : 'bad'}">
      <span class="mono">${o.transaction_id}</span>
      <span>支付合计 ¥${money(c.sum)} · 订单金额 ¥${money(o.total_amount)}</span>
      ${c.ok ? tag('一致', 'ok', true) : tag(`差异 ¥${money(Math.abs(c.diff))}`, 'bad', true)}
    </div>`;
  }).join('');

  return `
    <div class="grid g12">
      ${card({
        cls: 'span-7',
        title: '支付流水',
        sub: '支持一单多付（微信 + 现金 / 银行卡 + 现金）',
        body: `
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>支付单号</th><th>订单号</th><th>支付方式</th><th class="right">金额</th><th>状态</th><th>交易号</th><th>支付时间</th><th>订单校验</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>`
      })}
      ${card({
        cls: 'span-5',
        title: '订单支付对账',
        sub: '支付金额合计与订单金额比对',
        head: paymentIssues().length ? tag(`${paymentIssues().length} 笔差异`, 'bad', true) : tag('全部一致', 'ok', true),
        body: `<div class="check-list">${orderChecks}</div>`
      })}
    </div>`;
}

function settlementReturnHtml() {
  return `
    <div class="grid g12">
      ${card({
        cls: 'span-7',
        title: '退货单',
        sub: '暂无退货单',
        body: emptyState({
          title: '暂无退货记录',
          desc: '退货需关联原订单与明细，退款方式写入退货单，库存回补必须写入库存流水。'
        })
      })}
      ${card({
        cls: 'span-5',
        title: '退货处理流程',
        sub: '最小权限：P_ORDER_REFUND',
        body: `<div class="check-list">
          <div class="check-item"><b>1</b><span>核验原订单、支付记录与商品完好状态。</span></div>
          <div class="check-item"><b>2</b><span>按原支付方式原路退款，组合支付需逐笔退回。</span></div>
          <div class="check-item"><b>3</b><span>可售商品回补库存并生成批次；不可售进入报损。</span></div>
          <div class="check-item"><b>4</b><span>订单状态更新为「已退货 / 部分退货」，写入 AuditLog。</span></div>
        </div>
        <div class="modal-foot" style="justify-content:flex-start">
          
          
        </div>`
      })}
    </div>`;
}

function renderSettlement() {
  const closed = DB.shifts.filter(s => s.closing_cash !== null);
  const active = DB.shifts.filter(s => s.closing_cash === null);
  const diffTotal = DB.shifts.reduce((a, s) => {
    const sum = shiftSummaryOf(s);
    return a + (sum.diff === null ? 0 : Math.abs(sum.diff));
  }, 0);

  return head(
    '09 / 收银对账',
    '收银对账',
    '班次现金对账、组合支付校验与退货处理',
    `<button class="btn primary" data-action="data-new" data-table="Shift">新增班次</button>
     <a class="btn" href="#/anomalies">差异处理 ${icon('arrow')}</a>`
  ) + pageBody(`
    <div class="stat-strip">
      <div class="stat-box"><div class="lbl">班次</div><div class="val">${DB.shifts.length}<small>个</small></div></div>
      <div class="stat-box"><div class="lbl">进行中</div><div class="val" style="color:var(--warn)">${active.length}<small>个</small></div></div>
      <div class="stat-box"><div class="lbl">已交班 / 已对账</div><div class="val">${closed.length}<small>个</small></div></div>
      <div class="stat-box"><div class="lbl">现金差异合计</div><div class="val" style="color:${diffTotal ? 'var(--danger)' : 'var(--ok)'}">¥${money(diffTotal)}</div></div>
    </div>

    <div class="filter-bar">
      ${segTabs([['shift', '班次对账'], ['payment', '支付流水'], ['return', '退货']], state.settlement.tab, 'settlement-tab')}
      <span class="filter-spacer"></span>
      <span class="result-count">已结班次现金差异汇总</span>
    </div>

    <div id="settlement-region">
      ${state.settlement.tab === 'payment' ? settlementPaymentHtml() : state.settlement.tab === 'return' ? settlementReturnHtml() : settlementShiftHtml()}
    </div>
  `);
}

function shiftDrawerHtml(id) {
  const sh = shiftOf(id);
  if (!sh) return '';
  const sum = shiftSummaryOf(sh);
  const emp = employeeOf(sh.employee_id);
  const orderRows = sum.orders.length ? sum.orders.map(o => {
    const pays = paymentsOf(o.transaction_id).map(p => `${p.payment_method} ¥${money(p.amount)}`).join(' + ');
    return `<tr>
      <td class="row-id">${o.transaction_id}</td>
      <td class="num">${o.transaction_time}</td>
      <td class="num right">¥${money(o.total_amount)}</td>
      <td>${pays}</td>
      <td class="num right">¥${money(o.change_amount)}</td>
    </tr>`;
  }).join('') : `<tr><td colspan="5">${emptyState({ mini: true, title: '本班次暂无订单', desc: '进行中的班次可能尚未产生交易。' })}</td></tr>`;

  return `
    <div class="drawer-head">
      <div>
        <div class="eyebrow">班次对账</div>
        <h2>${sh.shift_no}</h2>
        <div class="sub">${storeOf(sh.store_id).store_name} · ${emp ? emp.employee_name : sh.employee_id} · ${sh.business_date}</div>
      </div>
      <button class="icon-btn" data-action="close-drawer" aria-label="关闭">✕</button>
    </div>
    <div class="drawer-body">
      ${kvGrid([
        ['门店', storeOf(sh.store_id).store_name],
        ['店员', emp ? `${emp.employee_name} · ${emp.employee_no}` : sh.employee_id],
        ['开班时间', sh.start_at],
        ['交班时间', sh.end_at || '进行中'],
        ['开班现金', `¥${money(sh.opening_cash)}`],
        ['交班现金', sh.closing_cash === null ? '—' : `¥${money(sh.closing_cash)}`],
        ['备用金', sh.deposit_amount === null ? '—' : `¥${money(sh.deposit_amount)}`],
        ['状态', tag(sh.status, sh.status === '已对账' ? 'ok' : sh.status === '已交班' ? 'info' : 'warn', true)]
      ])}

      <div class="banner ${sum.diff === null ? 'info' : Math.abs(sum.diff) < 0.005 ? 'ok' : 'bad'}">
        <span>${sum.diff === null ? 'i' : Math.abs(sum.diff) < 0.005 ? '✓' : '!'}</span>
        <div>${sum.diff === null
          ? '班次进行中，尚无期末现金，暂不做差异判断。'
          : `期初 ¥${money(sh.opening_cash)} + 现金收款 ¥${money(sum.cash)} = 应有 ¥${money(sum.expected)}；实际期末 ¥${money(sh.closing_cash)}，差异 ¥${money(sum.diff)}。`}</div>
      </div>

      <h3 class="sec-title">班次订单</h3>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>订单号</th><th>交易时间</th><th class="right">订单金额</th><th>支付构成</th><th class="right">找零</th></tr></thead>
          <tbody>${orderRows}</tbody>
        </table>
      </div>
      <div class="sum-row"><span>销售额</span><b>¥${money(sum.sales)}</b></div>
      <div class="sum-row"><span>现金收款</span><b>¥${money(sum.cash)}</b></div>
      <div class="sum-row total"><span>现金差异</span><b>${sum.diff === null ? '—' : `¥${money(sum.diff)}`}</b></div>

      <div class="note">现金差异 = 交班现金 − 开班现金 − 现金支付合计。非现金支付不进入现金对账，但需核对支付记录总额。</div>
    </div>
    <div class="drawer-foot">
      ${sh.status === '已对账' ? '<span class="muted">该班次已完成对账</span>' : `<button class="btn primary" data-action="treat-open" data-kind="shift" data-id="${sh.shift_id}">确认对账</button>`}
      <button class="btn" data-action="close-drawer">完成</button>
    </div>`;
}

/* =========================================================
   促销与优惠券
   ========================================================= */

function renderPromotions() {
  const active = DB.promotions.filter(p => p.status === '生效');
  const issued = DB.coupons.reduce((a, c) => a + c.issued_qty, 0);
  const used = DB.memberCoupons.filter(mc => mc.status === '已使用').length;

  const promoCards = DB.promotions.map(p => {
    const stores = DB.promotionStores.filter(x => x.promotion_id === p.promotion_id).map(x => storeOf(x.store_id).store_name);
    const products = DB.promotionProducts.filter(x => x.promotion_id === p.promotion_id).map(x => {
      const prod = productOf(x.product_id);
      return `${prod.product_name}${x.promotion_price ? ` ¥${money(x.promotion_price)}` : ''}`;
    });
    return `
      <article class="card promo-card">
        <div class="promo-top">
          <span class="promo-id">${p.promotion_id}</span>
          ${tag(p.status, p.status === '生效' ? 'ok' : 'mute', true)}
        </div>
        <div class="promo-name">${p.promotion_name}</div>
        <div class="promo-type">${tag(p.promotion_type, 'info')} ${tag(`优先级 ${p.priority}`, 'mute')}</div>
        <div class="promo-desc">${p.description}</div>
        <div class="promo-window">${p.start_at.slice(0, 16)} → ${p.end_at.slice(0, 16)}</div>
        <div class="promo-facts">
          <div><span>适用范围</span><b>${p.scope}</b></div>
          <div><span>适用门店</span><b>${stores.join('、') || '全部门店'}</b></div>
          <div><span>适用商品</span><b>${products.join('、') || '全品类'}</b></div>
          <div><span>创建人</span><b>${employeeOf(p.created_by) ? employeeOf(p.created_by).employee_name : '—'}</b></div>
        </div>
      </article>`;
  }).join('');

  const couponRows = DB.coupons.map(c => {
    const rate = c.total_qty ? c.issued_qty / c.total_qty * 100 : 0;
    return `<tr>
      <td class="row-id">${c.coupon_id}</td>
      <td class="strong">${c.coupon_name}</td>
      <td>${tag(c.coupon_type, 'mute')}</td>
      <td class="num right">¥${money(c.face_value)}</td>
      <td class="num right">${c.min_spend ? `¥${money(c.min_spend)}` : '—'}</td>
      <td style="min-width:120px"><div class="bar"><i style="--w:${rate.toFixed(1)}%"></i></div><span class="muted tiny">${c.issued_qty} / ${c.total_qty}</span></td>
      <td class="num">${c.valid_from} → ${c.valid_to}</td>
      <td>${tag(c.status, c.status === '启用' ? 'ok' : 'mute', true)}</td>
    </tr>`;
  }).join('');

  const memberCouponRows = DB.memberCoupons.map(mc => {
    const m = memberOf(mc.member_id);
    const c = couponOf(mc.coupon_id);
    return `<tr>
      <td>${m.name}<span class="muted tiny"> · ${m.member_id}</span></td>
      <td>${c.coupon_name}<span class="muted tiny"> · ${c.coupon_id}</span></td>
      <td class="num">${mc.issued_at}</td>
      <td>${tag(mc.status, mc.status === '未使用' ? 'warn' : 'ok', true)}</td>
    </tr>`;
  }).join('');

  return head(
    '12 / 营销中心',
    '促销与优惠券',
    '活动规则、优惠券模板与会员持券情况',
    `<button class="btn primary" data-action="data-new" data-table="Promotion">新增促销活动</button>
     <button class="btn" data-action="data-new" data-table="Coupon">新增优惠券</button>`
  ) + pageBody(`
    <div class="stat-strip">
      <div class="stat-box"><div class="lbl">生效活动</div><div class="val">${active.length}<small>个</small></div></div>
      <div class="stat-box"><div class="lbl">券模板</div><div class="val">${DB.coupons.length}<small>个</small></div></div>
      <div class="stat-box"><div class="lbl">已发放</div><div class="val">${issued}<small>张</small></div></div>
      <div class="stat-box"><div class="lbl">已核销</div><div class="val">${used}<small>张</small></div></div>
    </div>

    <div class="promo-grid">${promoCards}</div>

    <div class="grid g12 mt-16">
      ${card({
        cls: 'span-7',
        title: '优惠券模板',
        sub: '发行量不得超过总量，有效期区间合法',
        body: `
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>券ID</th><th>券名称</th><th>券类型</th><th class="right">面值</th><th class="right">使用门槛</th><th>发行进度</th><th>有效期</th><th>状态</th></tr></thead>
              <tbody>${couponRows}</tbody>
            </table>
          </div>`
      })}
      ${card({
        cls: 'span-5',
        title: '会员持券',
        sub: '已使用必须有核销时间',
        body: memberCouponRows ? `
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>会员</th><th>优惠券</th><th>发放时间</th><th>状态</th></tr></thead>
              <tbody>${memberCouponRows}</tbody>
            </table>
          </div>` : emptyState({ mini: true, title: '暂无会员持券' })
      })}
    </div>

    ${card({
      cls: 'mt-16',
      title: '订单优惠核销',
      sub: '活动与优惠券至少填写一个',
      body: DB.orderPromotions.length
        ? `<div class="note">存在核销记录。</div>`
        : emptyState({ mini: true, title: '暂无核销记录', desc: '当前没有促销核销记录。' })
    })}
  `);
}

/* =========================================================
   权限与审计
   ========================================================= */

function systemEmployeesHtml() {
  return card({
    title: '员工与账号',
    sub: '总部与门店人员、角色与登录状态',
    head: ``,
    body: `
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>工号</th><th>员工编号</th><th>姓名</th><th>门店</th><th>角色</th><th>电话</th><th>入职日期</th><th>账号</th><th>状态</th></tr></thead>
          <tbody>${DB.employees.map(e => {
            const role = roleOf(e.role_id);
            const acc = DB.userAccounts.find(a => a.employee_id === e.employee_id);
            return `<tr>
              <td class="row-id">${e.employee_id}</td>
              <td class="num">${e.employee_no}</td>
              <td class="strong">${e.employee_name}</td>
              <td>${e.store_id ? storeOf(e.store_id).store_name : '<span class="muted">总部</span>'}</td>
              <td>${role ? tag(role.role_name, 'info') : e.role_id}</td>
              <td class="num">${e.phone}</td>
              <td class="num">${e.hire_date}</td>
              <td class="mono tiny">${acc ? acc.username : '—'}</td>
              <td>${tag(e.status, 'ok', true)}</td>
            </tr>`;
          }).join('')}</tbody>
        </table>
      </div>
      <div class="note">账号密码仅保存哈希、不展示明文；店长按所属门店自动派生。</div>`
  });
}

function systemRolesHtml() {
  const roleCards = DB.roles.map(r => {
    const perms = DB.rolePermissions.filter(rp => rp.role_id === r.role_id).length;
    return `<article class="card role-card">
      <div class="role-top"><span class="role-id">${r.role_id}</span>${tag(`${perms} 项权限`, 'info')}</div>
      <div class="role-name">${r.role_name}</div>
      <div class="role-desc">${r.description}</div>
    </article>`;
  }).join('');

  return `
    <div class="role-grid">${roleCards}</div>
    ${card({
      cls: 'mt-16',
      title: '角色 × 权限矩阵',
      sub: '点击权限单元格即可授权或撤销，保存后写入审计日志',
      body: `
        <div class="table-wrap">
          <table class="table perm-table">
            <thead><tr><th>权限点</th><th>模块</th>${DB.roles.map(r => `<th class="center">${r.role_name}</th>`).join('')}</tr></thead>
            <tbody>${DB.permissions.map(p => `<tr>
              <td><b>${p.permission_name}</b><div class="mono tiny">${p.permission_id}</div></td>
              <td>${tag(p.module, 'mute')}</td>
              ${DB.roles.map(r => {
                const has = DB.rolePermissions.some(rp => rp.role_id === r.role_id && rp.permission_id === p.permission_id);
                return `<td class="center"><button class="btn sm ghost" data-action="perm-toggle" data-role="${r.role_id}" data-permission="${p.permission_id}" data-has="${has ? 1 : 0}" title="点击${has ? '撤销' : '授权'}">${has ? '<span class="perm-yes">✓</span>' : '<span class="perm-no">–</span>'}</button></td>`;
              }).join('')}
            </tr>`).join('')}</tbody>
          </table>
        </div>
        <div class="note">最小权限原则：CASHIER 仅本店收银与只读；FINANCE 全部门店只读 + 审计查看；HQ_ADMIN 拥有全部权限。</div>`
    })}`;
}

function systemAuditHtml() {
  const actionText = { LOGIN: '登录', CREATE: '新增', UPDATE: '修改', DELETE: '删除', WASTE: '报损', ADJUST: '库存调整', PRICE_UPDATE: '价格调整', PURCHASE_APPROVE: '采购审批' };
  const actionLabel = a => actionText[String(a.action).toUpperCase()] || '业务操作';
  const entityLabel = t => {
    const label = tableLabel(t);
    return /[\u4e00-\u9fa5]/.test(label) ? label : '业务数据';
  };
  const changeText = a => {
    const parse = s => { try { return JSON.parse(s) || {}; } catch (e) { return {}; } };
    const before = parse(a.before_json);
    const after = parse(a.after_json);
    const keys = Object.keys(Object.assign({}, before, after));
    const labels = keys
      .filter(k => JSON.stringify(before[k]) !== JSON.stringify(after[k]))
      .map(k => COLUMN_LABELS[k])
      .filter(Boolean);
    return labels.length ? `变更内容：${labels.join('、')}` : '变更内容已记录';
  };
  return card({
    title: '操作审计',
    sub: '关键写操作前后快照 · 按时间倒序',
    body: `
      <div class="audit-list">
        ${DB.auditLogs.slice().sort((a, b) => b.created_at.localeCompare(a.created_at)).map(a => {
          const emp = employeeOf(a.employee_id);
          return `<div class="audit-row">
            <div class="audit-ic">${icon('shield')}</div>
            <div class="audit-main">
              <div class="audit-head"><b>${actionLabel(a)}</b>${tag(entityLabel(a.entity_type), 'info')}<span class="mono tiny">${a.entity_id}</span></div>
              <div class="audit-json"><span class="muted">${changeText(a)}</span></div>
              <div class="audit-meta">${emp ? emp.employee_name : '—'} · ${a.ip} · ${a.created_at}</div>
            </div>
          </div>`;
        }).join('')}
      </div>
      <div class="note">审计日志建议保留 12–24 个月；库存、支付、退货等财务相关记录按法规与公司制度保留。</div>`
  });
}

function renderSystem() {
  return head(
    '15 / 系统治理',
    '权限与审计',
    '角色权限矩阵、员工账号与关键操作审计',
    `<button class="btn primary" data-action="data-new" data-table="Employee">新增员工</button>
     <button class="btn" data-action="data-new" data-table="Role">新增角色</button>`
  ) + pageBody(`
    <div class="stat-strip">
      <div class="stat-box"><div class="lbl">员工</div><div class="val">${DB.employees.length}<small>人</small></div></div>
      <div class="stat-box"><div class="lbl">角色</div><div class="val">${DB.roles.length}<small>个</small></div></div>
      <div class="stat-box"><div class="lbl">权限点</div><div class="val">${DB.permissions.length}<small>项</small></div></div>
      <div class="stat-box"><div class="lbl">审计记录</div><div class="val">${DB.auditLogs.length}<small>条</small></div></div>
    </div>

    <div class="filter-bar">
      ${segTabs([['employees', '员工与账号'], ['roles', '角色权限'], ['audit', '审计日志']], state.system.tab, 'system-tab')}
      <span class="filter-spacer"></span>
      <span class="result-count">当前角色：${API.user ? attr(API.user.name) + ' · ' + attr(API.user.role || '员工') : '总部管理员'}</span>
    </div>

    <div id="system-region">
      ${state.system.tab === 'roles' ? systemRolesHtml() : state.system.tab === 'audit' ? systemAuditHtml() : systemEmployeesHtml()}
    </div>
  `);
}
