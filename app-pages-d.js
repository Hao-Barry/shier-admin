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
          <th>batch_no</th><th>Store</th><th>Product</th><th>production_date</th><th>expiry_date</th>
          <th>剩余效期</th><th class="right">quantity_on_hand</th><th class="right">unit_cost</th><th>状态</th><th></th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <div class="note">效期口径与视图 v_expiring_batches 一致：expiry_date &lt; 今日为「已过期」，剩余 ≤ 2 天为「临期」；列表额外展示已报损的 0 库存批次。</div>`;
}

function batchCheckTableHtml() {
  const rows = DB.inventory.filter(r => batchesOf(r.store_id, r.product_id).length);
  return `
    <div class="table-wrap">
      <table class="table">
        <thead><tr><th>Store</th><th>Product</th><th class="right">Inventory.stock_quantity</th><th class="right">Σ batch.quantity_on_hand</th><th class="right">差异</th><th>校验</th></tr></thead>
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
    <div class="note">校验规则：仅对存在批次的 门店×商品 比对聚合库存与批次在库量合计；源视图 v_batch_stock_check。</div>`;
}

function renderBatches() {
  const all = DB.batches;
  const soon = expiringBatchRows();
  const expired = expiredBatchRows();
  const onHand = all.reduce((a, b) => a + b.quantity_on_hand, 0);

  return head(
    '05 / 效期管理',
    '效期与批次',
    'InventoryBatch · 批次级效期追踪 · 临期预警 / 过期锁定 / 批次与聚合库存校验',
    `<button class="btn" data-action="demo-toast" data-msg="演示环境：临期批次已生成下架任务">生成临期任务 ${icon('calendar')}</button>`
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
      sub: 'InventoryBatch · 按 expiry_date 升序 · 点击行查看批次流水',
      body: batchesTableHtml()
    })}

    ${card({
      cls: 'mt-16',
      title: '批次与聚合库存校验',
      sub: 'Σ InventoryBatch.quantity_on_hand vs Inventory.stock_quantity',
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
        <div class="eyebrow">效期批次 / INVENTORYBATCH</div>
        <h2>${b.batch_no}</h2>
        <div class="sub">${s.store_name} · ${p.product_name} · ${b.batch_no}</div>
      </div>
      <button class="icon-btn" data-action="close-drawer" aria-label="关闭">✕</button>
    </div>
    <div class="drawer-body">
      ${kvGrid([
        ['store_id', b.store_id],
        ['product_id', `${b.product_id} · ${p.brand}`],
        ['production_date', b.production_date],
        ['expiry_date', b.expiry_date],
        ['剩余效期', days < 0 ? `已过期 ${Math.abs(days)} 天` : `${days} 天`],
        ['quantity_on_hand', `${b.quantity_on_hand} ${p.unit}`],
        ['unit_cost', `¥${money(b.unit_cost)}`],
        ['received_at', b.received_at]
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

      <h3 class="sec-title">批次库存流水 <span class="mono">InventoryTransaction.batch_id = ${b.batch_id}</span></h3>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>movement_id</th><th>change_type</th><th class="right">quantity_change</th><th class="right">stock_after</th><th>created_at</th><th>reference</th><th>operator</th></tr></thead>
          <tbody>${moveRows}</tbody>
        </table>
      </div>

      <div class="note">批次在库量必须与 InventoryTransaction.stock_after 及 Inventory.stock_quantity 保持一致；v_batch_stock_check 用于发现差异。</div>
    </div>
    <div class="drawer-foot">
      <button class="btn" data-action="demo-toast" data-msg="演示环境：已生成批次报损单">批次报损</button>
      <button class="btn primary" data-action="close-drawer">完成</button>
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
      sub: 'InventoryTransaction · 唯一库存变动账本 · stock_after 可回放校验',
      body: `
        <div class="table-wrap">
          <table class="table">
            <thead><tr>
              <th>movement_id</th><th>created_at</th><th>Store / Product</th><th>batch</th><th>change_type</th>
              <th class="right">quantity_change</th><th class="right">stock_after</th><th>reference</th><th>operator</th>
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
      sub: '最新 InventoryTransaction.stock_after vs Inventory.stock_quantity',
      head: ledgerIssues().length ? tag(`${ledgerIssues().length} 项差异`, 'bad', true) : tag('全部一致', 'ok', true),
      body: `
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Store</th><th>Product</th><th class="right">stock_quantity</th><th class="right">ledger_stock</th><th class="right">差异</th><th>校验</th></tr></thead>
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
      sub: `count_date ${c.count_date} · created_by ${c.created_by} · confirmed_by ${c.confirmed_by || '—'}`,
      head: `${tag(c.status, c.status === '已确认' ? 'ok' : 'warn', true)} <span class="muted tiny">合计差异 ${diff}</span>`,
      body: `
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>Product</th><th class="right">system_qty</th><th class="right">counted_qty</th><th class="right">difference</th><th>reason</th></tr></thead>
            <tbody>${items.map(i => `<tr>
              <td>${productOf(i.product_id).product_name}</td>
              <td class="num right">${i.system_qty}</td>
              <td class="num right">${i.counted_qty}</td>
              <td class="num right ${i.difference ? 'strong' : ''}" style="color:${i.difference ? 'var(--warn)' : 'var(--ink-2)'}">${i.difference > 0 ? '+' : ''}${i.difference}</td>
              <td>${i.reason || '<span class="muted">—</span>'}</td>
            </tr>`).join('')}</tbody>
          </table>
        </div>
        <div class="note">盘点确认后，差异必须通过 InventoryTransaction 调整库存；当前盘点单差异为 0，随后 P05 因过期整批报损。</div>`,
      cls: 'mt-16'
    });
  }).join('') + `<div class="mt-16">${card({
    title: '盘点执行建议',
    sub: 'InventoryCount / InventoryCountItem',
    body: `<div class="check-list">
      <div class="check-item"><b>1</b><span>冻结重点单品库存，避免盘点期间继续销售。</span></div>
      <div class="check-item"><b>2</b><span>按货架顺序扫码计数，system_qty 取快照值。</span></div>
      <div class="check-item"><b>3</b><span>差异超过阈值需二次复盘并填写 reason。</span></div>
      <div class="check-item"><b>4</b><span>确认后写入库存流水，保证账实一致可追溯。</span></div>
    </div>
    <div class="modal-foot" style="justify-content:flex-start"><button class="btn primary" data-action="demo-toast" data-msg="演示环境：已创建空白盘点单">新建盘点单</button></div>`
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
            <thead><tr><th>Product</th><th class="right">quantity</th><th class="right">调出店库存</th><th class="right">调入店库存</th></tr></thead>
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
        <div class="note">调拨单审批通过后，调出店与调入店分别写入 InventoryTransaction；调出/调入门店不能相同。</div>
        <div class="modal-foot" style="justify-content:flex-start">
          <button class="btn primary" data-action="demo-toast" data-msg="演示环境：调拨申请已批准">批准调拨</button>
          <button class="btn" data-action="demo-toast" data-msg="演示环境：调拨申请已驳回">驳回</button>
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
      sub: 'WasteRecord · 报损必须关联批次并写入 InventoryTransaction',
      head: `<button class="btn sm" data-action="demo-toast" data-msg="演示环境：已创建报损单">登记报损</button>`,
      body: `
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>waste_id</th><th>created_at</th><th>Store</th><th>Product</th><th>batch</th><th class="right">quantity</th><th>reason</th><th class="right">waste_amount</th><th>operator</th></tr></thead>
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
        <div class="note">报损金额按 unit_cost × quantity 计算；本次 S01 / P05 过期整批报损 10 件，金额 ¥65.00。</div>`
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
    'InventoryTransaction / InventoryCount / StockTransfer / WasteRecord · 库存变动唯一账本',
    `<button class="btn" data-action="demo-toast" data-msg="演示环境：已创建库存调整任务">新建调整 ${icon('swap')}</button>`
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
      <span class="result-count">${state.stockops.tab === 'ledger' ? '按 created_at 倒序 · 支持门店 / 类型筛选' : '单据与审批状态演示'}</span>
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
            <div class="store-code">${s.supplier_id} · SUPPLIER</div>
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
    'Supplier / PurchaseOrder / GoodsReceipt / Delivery · 订货 → 配送 → 收货 → 批次入库全链路',
    `<button class="btn" data-action="demo-toast" data-msg="演示环境：已创建订货单草稿">新建订货单 ${icon('truck')}</button>`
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
        sub: 'PurchaseOrder + PurchaseOrderItem · 收货率 = received_qty / ordered_qty',
        body: poCards || emptyState({ title: '没有匹配的订货单', desc: '切换筛选条件后再试。' })
      })}
      ${card({
        cls: 'span-5',
        title: '收货与配送',
        sub: 'GoodsReceipt / Delivery · 收货即生成批次',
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
        <div class="eyebrow">订货单 / PURCHASEORDER</div>
        <h2>${po.purchase_no}</h2>
        <div class="sub">${s.store_name} · ${sup.supplier_name} · ${po.order_date}</div>
      </div>
      <button class="icon-btn" data-action="close-drawer" aria-label="关闭">✕</button>
    </div>
    <div class="drawer-body">
      ${kvGrid([
        ['store_id', s.store_name],
        ['supplier_id', sup.supplier_name],
        ['order_date', po.order_date],
        ['expected_date', po.expected_date],
        ['created_by', employeeOf(po.created_by) ? employeeOf(po.created_by).employee_name : po.created_by],
        ['approved_by', employeeOf(po.approved_by) ? employeeOf(po.approved_by).employee_name : po.approved_by],
        ['status', purchaseStatusTag(po.status)],
        ['total_amount', `¥${money(po.total_amount)}`]
      ])}

      <div class="banner ${prog.rate >= 100 ? 'ok' : 'warn'}">
        <span>${prog.rate >= 100 ? '✓' : '!'}</span>
        <div>收货进度 <b>${prog.received} / ${prog.ordered}</b> 件（${prog.rate.toFixed(1)}%）。${prog.rate >= 100 ? '该订货单已全部收货并入库。' : '仍有商品未收货，到货后需生成 GoodsReceipt 与批次。'}</div>
      </div>

      <h3 class="sec-title">订货明细 <span class="mono">PurchaseOrderItem · ${prog.items.length} 行</span></h3>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>Product</th><th class="right">ordered_qty</th><th class="right">received_qty</th><th>收货率</th><th class="right">unit_cost</th><th class="right">amount</th></tr></thead>
          <tbody>${itemRows}</tbody>
        </table>
      </div>
      <div class="sum-row total"><span>订货总额 total_amount</span><b>¥${money(po.total_amount)}</b></div>

      <h3 class="sec-title">关联收货单 <span class="mono">GoodsReceipt.purchase_id</span></h3>
      ${receipts.length ? receipts.map(r => `
        <div class="feed-card">
          <div class="feed-head">${tag(r.status, 'ok', true)}<b>${r.receipt_no}</b><span class="muted tiny">${r.received_at}</span></div>
          <div class="feed-sub">${r.remark}</div>
          ${DB.goodsReceiptItems.filter(i => i.receipt_id === r.receipt_id).map(i => `<div class="feed-line">${productOf(i.product_id).product_name}<span class="mono">${i.quantity} 件 · ${i.batch_no} · 到期 ${i.expiry_date}</span>${tag(i.temperature_zone, 'info')}</div>`).join('')}
        </div>`).join('') : `<div class="note">该订货单尚未生成收货单。收货时需写入 GoodsReceiptItem 批次信息，并同步 InventoryTransaction。</div>`}

      <h3 class="sec-title">关联配送 <span class="mono">Delivery.store_id + supplier_id</span></h3>
      <div class="feed-list">${deliveries.length ? deliveries.map(d => `
        <div class="feed-card">
          <div class="feed-head">${tag(d.status, d.status === '已送达' ? 'ok' : 'info', true)}<b>${d.delivery_no}</b><span class="muted tiny">${d.delivery_date}</span></div>
          <div class="feed-sub">${d.temperature_zone} · ${d.arrived_at ? `到达 ${d.arrived_at}` : '尚未到达'}</div>
        </div>`).join('') : `<div class="note">暂无关联配送计划。</div>`}</div>

      <div class="note">订货单审批通过后状态变为「已下单」；收货完成写入批次与库存流水后变为「已收货」。</div>
    </div>
    <div class="drawer-foot">
      <button class="btn" data-action="demo-toast" data-msg="演示环境：订货单已导出">导出</button>
      <button class="btn primary" data-action="demo-toast" data-msg="演示环境：已跳转收货录入">确认收货</button>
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
      sub: 'Shift + Payment · 现金差异 = closing_cash − opening_cash − 现金支付合计',
      head: shiftIssues().length ? tag(`${shiftIssues().length} 个差异`, 'bad', true) : tag('全部平账', 'ok', true),
      body: `
        <div class="table-wrap">
          <table class="table">
            <thead><tr>
              <th>shift_no</th><th>门店 / 员工</th><th>business_date</th><th>班次时间</th>
              <th class="right">订单</th><th class="right">销售额</th><th class="right">现金收款</th>
              <th class="right">opening_cash</th><th class="right">closing_cash</th><th class="right">现金差异</th><th>状态</th>
            </tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        <div class="note">进行中的班次尚无 closing_cash，不做差异判断；已交班 / 已对账班次必须平账。</div>`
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
      <span>Σ Payment ¥${money(c.sum)} · total_amount ¥${money(o.total_amount)}</span>
      ${c.ok ? tag('一致', 'ok', true) : tag(`差异 ¥${money(Math.abs(c.diff))}`, 'bad', true)}
    </div>`;
  }).join('');

  return `
    <div class="grid g12">
      ${card({
        cls: 'span-7',
        title: '支付流水',
        sub: 'Payment · 支持一单多付（微信 + 现金 / 银行卡 + 现金）',
        body: `
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>payment_id</th><th>transaction_id</th><th>payment_method</th><th class="right">amount</th><th>status</th><th>trade_no</th><th>paid_at</th><th>订单校验</th></tr></thead>
              <tbody>${rows}</tbody>
            </table>
          </div>`
      })}
      ${card({
        cls: 'span-5',
        title: '订单支付对账',
        sub: 'Σ Payment.amount vs SalesOrder.total_amount',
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
        sub: 'SalesReturn / SalesReturnDetail · 当前示例 0 条',
        body: emptyState({
          title: '暂无退货记录',
          desc: '退货需关联原订单与明细，退款方式写入 SalesReturn.refund_method，库存回补必须写入 InventoryTransaction。'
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
          <button class="btn primary" data-action="demo-toast" data-msg="演示环境：退货单草稿已创建">新建退货单</button>
          <button class="btn" data-action="demo-toast" data-msg="演示环境：请扫描原订单号">扫码检索</button>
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
    'Shift / Payment / SalesReturn · 班次现金对账、组合支付校验与退货入口',
    `<button class="btn" data-action="demo-toast" data-msg="演示环境：对账任务已生成">生成对账任务 ${icon('wallet')}</button>`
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
      <span class="result-count">当前示例：4 个已结班次差异均为 ¥0.00</span>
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
        <div class="eyebrow">班次对账 / SHIFT</div>
        <h2>${sh.shift_no}</h2>
        <div class="sub">${storeOf(sh.store_id).store_name} · ${emp ? emp.employee_name : sh.employee_id} · ${sh.business_date}</div>
      </div>
      <button class="icon-btn" data-action="close-drawer" aria-label="关闭">✕</button>
    </div>
    <div class="drawer-body">
      ${kvGrid([
        ['store_id', storeOf(sh.store_id).store_name],
        ['employee_id', emp ? `${emp.employee_name} · ${emp.employee_no}` : sh.employee_id],
        ['start_at', sh.start_at],
        ['end_at', sh.end_at || '进行中'],
        ['opening_cash', `¥${money(sh.opening_cash)}`],
        ['closing_cash', sh.closing_cash === null ? '—' : `¥${money(sh.closing_cash)}`],
        ['deposit_amount', sh.deposit_amount === null ? '—' : `¥${money(sh.deposit_amount)}`],
        ['status', tag(sh.status, sh.status === '已对账' ? 'ok' : sh.status === '已交班' ? 'info' : 'warn', true)]
      ])}

      <div class="banner ${sum.diff === null ? 'info' : Math.abs(sum.diff) < 0.005 ? 'ok' : 'bad'}">
        <span>${sum.diff === null ? 'i' : Math.abs(sum.diff) < 0.005 ? '✓' : '!'}</span>
        <div>${sum.diff === null
          ? '班次进行中，尚无期末现金，暂不做差异判断。'
          : `期初 ¥${money(sh.opening_cash)} + 现金收款 ¥${money(sum.cash)} = 应有 ¥${money(sum.expected)}；实际期末 ¥${money(sh.closing_cash)}，差异 ¥${money(sum.diff)}。`}</div>
      </div>

      <h3 class="sec-title">班次订单 <span class="mono">SalesOrder.shift_id = ${sh.shift_id}</span></h3>
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>transaction_id</th><th>transaction_time</th><th class="right">total_amount</th><th>支付构成</th><th class="right">找零</th></tr></thead>
          <tbody>${orderRows}</tbody>
        </table>
      </div>
      <div class="sum-row"><span>销售额</span><b>¥${money(sum.sales)}</b></div>
      <div class="sum-row"><span>现金收款</span><b>¥${money(sum.cash)}</b></div>
      <div class="sum-row total"><span>现金差异</span><b>${sum.diff === null ? '—' : `¥${money(sum.diff)}`}</b></div>

      <div class="note">现金差异 = closing_cash − opening_cash − 现金支付合计。非现金支付不进入现金对账，但需在 Payment 中校验总额。</div>
    </div>
    <div class="drawer-foot">
      <button class="btn" data-action="demo-toast" data-msg="演示环境：班次已标记为已对账">确认对账</button>
      <button class="btn primary" data-action="close-drawer">完成</button>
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
          <div><span>scope</span><b>${p.scope}</b></div>
          <div><span>适用门店</span><b>${stores.join('、') || '全部门店'}</b></div>
          <div><span>适用商品</span><b>${products.join('、') || '全品类'}</b></div>
          <div><span>created_by</span><b>${employeeOf(p.created_by) ? employeeOf(p.created_by).employee_name : p.created_by}</b></div>
        </div>
        <div class="rule-json"><span>rule_json</span><code>${p.rule_json}</code></div>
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
    'Promotion / PromotionStore / PromotionProduct / Coupon / MemberCoupon · 活动规则、券模板与会员持券',
    `<button class="btn" data-action="demo-toast" data-msg="演示环境：已打开活动创建向导">新建活动 ${icon('tag')}</button>`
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
        sub: 'Coupon · 发行量不得超过总量，有效期区间合法',
        body: `
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>coupon_id</th><th>coupon_name</th><th>coupon_type</th><th class="right">face_value</th><th class="right">min_spend</th><th>发行进度</th><th>有效期</th><th>状态</th></tr></thead>
              <tbody>${couponRows}</tbody>
            </table>
          </div>`
      })}
      ${card({
        cls: 'span-5',
        title: '会员持券',
        sub: 'MemberCoupon · 已使用必须有核销时间',
        body: memberCouponRows ? `
          <div class="table-wrap">
            <table class="table">
              <thead><tr><th>Member</th><th>Coupon</th><th>issued_at</th><th>status</th></tr></thead>
              <tbody>${memberCouponRows}</tbody>
            </table>
          </div>` : emptyState({ mini: true, title: '暂无会员持券' })
      })}
    </div>

    ${card({
      cls: 'mt-16',
      title: '订单优惠核销',
      sub: 'OrderPromotion · 活动 / 券至少一个非空',
      body: DB.orderPromotions.length
        ? `<div class="note">存在核销记录。</div>`
        : emptyState({ mini: true, title: '暂无核销记录', desc: '示例数据中促销活动已配置但尚未产生订单核销，OrderPromotion 为 0 条。' })
    })}
  `);
}

/* =========================================================
   权限与审计
   ========================================================= */

function systemEmployeesHtml() {
  return card({
    title: '员工与账号',
    sub: 'Employee / UserAccount · 总部与门店人员、角色与登录状态',
    head: `<button class="btn sm" data-action="demo-toast" data-msg="演示环境：新增员工表单已打开">新增员工</button>`,
    body: `
      <div class="table-wrap">
        <table class="table">
          <thead><tr><th>employee_id</th><th>employee_no</th><th>employee_name</th><th>门店</th><th>角色</th><th>phone</th><th>hire_date</th><th>username</th><th>status</th></tr></thead>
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
      <div class="note">密码字段仅存 bcrypt / argon2 哈希；示例账号不包含真实密码。店长 = Employee.role_id 指向 STORE_MANAGER，可按 store_id 派生。</div>`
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
      sub: 'RolePermission · ✓ 表示已授权',
      body: `
        <div class="table-wrap">
          <table class="table perm-table">
            <thead><tr><th>Permission</th><th>module</th>${DB.roles.map(r => `<th class="center">${r.role_name}</th>`).join('')}</tr></thead>
            <tbody>${DB.permissions.map(p => `<tr>
              <td><b>${p.permission_name}</b><div class="mono tiny">${p.permission_id}</div></td>
              <td>${tag(p.module, 'mute')}</td>
              ${DB.roles.map(r => {
                const has = DB.rolePermissions.some(rp => rp.role_id === r.role_id && rp.permission_id === p.permission_id);
                return `<td class="center">${has ? '<span class="perm-yes">✓</span>' : '<span class="perm-no">–</span>'}</td>`;
              }).join('')}
            </tr>`).join('')}</tbody>
          </table>
        </div>
        <div class="note">最小权限原则：CASHIER 仅本店收银与只读；FINANCE 全部门店只读 + 审计查看；HQ_ADMIN 拥有全部权限。</div>`
    })}`;
}

function systemAuditHtml() {
  return card({
    title: '操作审计',
    sub: 'AuditLog · 关键写操作前后快照 · 按时间倒序',
    body: `
      <div class="audit-list">
        ${DB.auditLogs.slice().sort((a, b) => b.created_at.localeCompare(a.created_at)).map(a => {
          const emp = employeeOf(a.employee_id);
          return `<div class="audit-row">
            <div class="audit-ic">${icon('shield')}</div>
            <div class="audit-main">
              <div class="audit-head"><b>${a.action}</b>${tag(a.entity_type, 'info')}<span class="mono tiny">${a.entity_id}</span></div>
              <div class="audit-json">
                <span class="before">${a.before_json}</span>
                <span class="arrow">→</span>
                <span class="after">${a.after_json}</span>
              </div>
              <div class="audit-meta">${emp ? emp.employee_name : a.employee_id} · ${a.ip} · ${a.created_at}</div>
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
    'Role / Permission / RolePermission / Employee / UserAccount / AuditLog · 最小权限与关键操作留痕',
    `<button class="btn" data-action="demo-toast" data-msg="演示环境：权限配置已保存">保存权限配置 ${icon('shield')}</button>`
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
      <span class="result-count">当前角色：总部管理员 HQ_ADMIN · 演示</span>
    </div>

    <div id="system-region">
      ${state.system.tab === 'roles' ? systemRolesHtml() : state.system.tab === 'audit' ? systemAuditHtml() : systemEmployeesHtml()}
    </div>
  `);
}
