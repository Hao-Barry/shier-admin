/* =========================================================
   页面：会员与积分 / 积分流水 / 数据分析 / 异常中心
   ========================================================= */

/* ---------- 会员与积分 ---------- */

function membersFiltered() {
  const q = state.members.q.trim().toLowerCase();
  const list = DB.members.filter(m =>
    !q || m.name.toLowerCase().includes(q) || m.member_id.toLowerCase().includes(q) || m.phone.includes(q)
  );
  if (state.members.sort === 'register') {
    list.sort((a, b) => b.register_date.localeCompare(a.register_date));
  } else {
    list.sort((a, b) => b.total_points - a.total_points);
  }
  return list;
}

function membersTableHtml() {
  const list = membersFiltered();
  if (!list.length) {
    return emptyState({ title: '没有匹配的会员', desc: '尝试输入姓名、member_id 或手机号后四位。' });
  }

  const rows = list.map(m => {
    const check = memberCheck(m);
    const logs = check.logs || [];
    const last = logs[logs.length - 1];
    const checkTag = check.state === 'ok'
      ? tag('余额一致', 'ok', true)
      : check.state === 'bad'
        ? tag('余额异常', 'bad', true)
        : tag('无流水', 'warn', true);
    return `
      <tr class="clickable" data-action="open-member" data-id="${m.member_id}">
        <td class="row-id">${m.member_id}</td>
        <td class="strong"><span class="avatar" style="width:22px;height:22px;font-size:10px;display:inline-grid;margin-right:7px;vertical-align:middle">${m.name.slice(0, 1)}</span>${m.name}</td>
        <td>${(() => { const lv = memberLevelOf(m.level_id); return lv ? tag(lv.level_name, m.level_id === 'L2' ? 'info' : m.level_id === 'L3' ? 'warn' : 'mute') : '—'; })()}</td>
        <td class="num">${m.phone}</td>
        <td class="num">${m.register_date}</td>
        <td class="num right strong">${m.total_points}</td>
        <td class="num right">¥${money(memberSpend(m.member_id))}</td>
        <td class="num">${last ? `${last.change_time.slice(5)} · ${last.change_points > 0 ? '+' : ''}${last.change_points} → ${last.balance_after}` : '<span class="muted">—</span>'}</td>
        <td>${checkTag}</td>
        <td><button class="btn sm ghost" data-action="open-member" data-id="${m.member_id}">会员 360</button></td>
      </tr>`;
  }).join('');

  return `
    <div class="table-wrap">
      <table class="table">
        <thead><tr>
          <th>会员ID</th><th>姓名</th><th>等级</th><th>电话</th><th>注册日期</th>
          <th class="right">积分</th><th class="right">累计消费（派生）</th><th>最近积分变动</th><th>一致性</th><th></th>
        </tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
    <div class="note">一致性校验：会员积分余额与最新一条流水余额比对；无流水时标记为「无流水」，不做臆测。</div>`;
}

function updateMembersList() {
  const el = $('#members-list');
  if (el) el.innerHTML = membersTableHtml();
}

function renderMembers() {
  const pending = pointsIssues().length;
  return head(
    '10 / 会员资产',
    '会员与积分',
    '会员档案、消费历史与积分时间线',
    `<button class="btn primary" data-action="redeem-open">积分兑换</button>
     <button class="btn" data-action="data-new" data-table="Member">新增会员</button>
     <a class="btn" href="#/points">积分流水 ${icon('arrow')}</a>`
  ) + pageBody(`
    <div class="stat-strip">
      <div class="stat-box"><div class="lbl">会员数</div><div class="val">${DB.members.length}<small>人</small></div></div>
      <div class="stat-box"><div class="lbl">累计会员消费</div><div class="val">¥${money(sumAmount(DB.orders))}</div></div>
      <div class="stat-box"><div class="lbl">积分总量</div><div class="val">${DB.members.reduce((a, m) => a + m.total_points, 0)}<small>分</small></div></div>
      <div class="stat-box"><div class="lbl">待核验</div><div class="val" style="color:var(--warn)">${pending}<small>人</small></div></div>
    </div>

    <div class="filter-bar">
      <label class="field">${icon('search')}<input class="input" data-filter="members-q" value="${attr(state.members.q)}" placeholder="搜索姓名 / member_id / 手机号" /></label>
      <select class="select" data-filter="members-sort">
        <option value="points" ${state.members.sort === 'points' ? 'selected' : ''}>按积分排序</option>
        <option value="register" ${state.members.sort === 'register' ? 'selected' : ''}>按 register_date 排序</option>
      </select>
      <span class="filter-spacer"></span>
      <span class="result-count" id="members-count">${membersFiltered().length} / ${DB.members.length} 位会员</span>
    </div>

    ${card({ title: '会员列表', sub: '当前结构无会员等级、生日等字段 · 累计消费为前端汇总', body: `<div id="members-list">${membersTableHtml()}</div>` })}
  `);
}

/* ---------- 积分流水 ---------- */

function pointsFiltered() {
  const f = state.points;
  const q = f.member;
  return DB.points.filter(p => {
    const okMember = q === 'ALL' || p.member_id === q;
    const okType = f.type === 'ALL' || p.change_type === f.type;
    const d = dateOf(p.change_time);
    const okRange = f.range === 'ALL' || (f.range === 'today' && d === TODAY) || (f.range === '7d' && d >= LAST7_FROM);
    return okMember && okType && okRange;
  }).sort((a, b) => b.change_time.localeCompare(a.change_time));
}

function pointsTimelineHtml() {
  const list = pointsFiltered();
  if (!list.length) {
    return emptyState({ title: '没有匹配的积分流水', desc: '调整会员、变动类型或时间范围后再试。' });
  }

  const groups = {};
  list.forEach(p => {
    if (!groups[p.member_id]) groups[p.member_id] = [];
    groups[p.member_id].push(p);
  });

  const ids = Object.keys(groups).sort((a, b) => {
    const la = groups[a][0].change_time;
    const lb = groups[b][0].change_time;
    return lb.localeCompare(la);
  });

  return `<div class="timeline">${ids.map(id => {
    const m = memberOf(id);
    const items = groups[id].slice().sort((a, b) => a.change_time.localeCompare(b.change_time));
    const check = memberCheck(m);
    return `
      <div class="tl-group">
        <div class="tl-group-head">
          <span class="tl-avatar">${m.name.slice(0, 1)}</span>
          <div>
            <div class="tl-group-name">${m.name} <span class="muted tiny">${m.member_id}</span></div>
            <div class="tl-group-meta" style="margin-left:0">会员积分 ${m.total_points} · ${check.state === 'ok' ? '余额一致' : check.state === 'bad' ? '余额异常' : '无流水'}</div>
          </div>
          <span class="tl-group-meta">${items.length} 条</span>
        </div>
        <div class="tl-items">
          ${items.map(p => `
            <div class="tl-item ${p.change_points < 0 ? 'neg' : ''}">
              <div class="tl-top">
                <span class="tl-type">${p.change_type}</span>
                <span class="tl-pts ${p.change_points < 0 ? 'neg' : 'pos'}">${p.change_points > 0 ? '+' : ''}${p.change_points}</span>
              </div>
              <div class="tl-meta">${p.change_time} · 变动后余额 <b>${p.balance_after}</b>${p.transaction_id ? ` · 关联 <a href="#/orders" style="color:var(--brand-ink)" data-action="open-order" data-id="${p.transaction_id}">${p.transaction_id}</a>` : ' · 无关联交易'}</div>
            </div>`).join('')}
        </div>
      </div>`;
  }).join('')}</div>`;
}

function pointsTableHtml() {
  const list = pointsFiltered();
  if (!list.length) {
    return emptyState({ title: '没有匹配的积分流水', desc: '调整筛选条件后再试。' });
  }
  const rows = list.map(p => {
    const m = memberOf(p.member_id);
    return `
      <tr>
        <td class="row-id">${p.change_id}</td>
        <td>${m.name}<span class="muted tiny"> · ${p.member_id}</span></td>
        <td>${tag(p.change_type, p.change_points > 0 ? 'ok' : 'warn')}</td>
        <td class="num right ${p.change_points > 0 ? '' : ''}" style="color:${p.change_points > 0 ? 'var(--ok)' : 'var(--warn)'};font-weight:600">${p.change_points > 0 ? '+' : ''}${p.change_points}</td>
        <td class="num right">${p.balance_after}</td>
        <td class="num">${p.change_time}</td>
        <td class="num">${p.transaction_id ? `<button class="link-arrow" data-action="open-order" data-id="${p.transaction_id}">${p.transaction_id}</button>` : '<span class="muted">—</span>'}</td>
      </tr>`;
  }).join('');

  return `
    <div class="table-wrap">
      <table class="table">
        <thead><tr><th>流水号</th><th>会员</th><th>变动类型</th><th class="right">积分变动</th><th class="right">变动后余额</th><th>变动时间</th><th>订单号</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

function pointsRegionHtml() {
  return state.points.mode === 'timeline' ? pointsTimelineHtml() : pointsTableHtml();
}

function updatePointsRegion() {
  const el = $('#points-region');
  if (el) el.innerHTML = pointsRegionHtml();
}

function renderPoints() {
  const all = DB.points;
  const earned = all.filter(p => p.change_points > 0).reduce((a, p) => a + p.change_points, 0);
  const spent = all.filter(p => p.change_points < 0).reduce((a, p) => a + p.change_points, 0);
  const types = [...new Set(all.map(p => p.change_type))];

  return head(
    '11 / 积分账本',
    '积分流水',
    '积分变动流水，展示正负积分、关联订单与变动后余额',
    `<a class="btn" href="#/members">会员列表 ${icon('arrow')}</a>`
  ) + pageBody(`
    <div class="stat-strip">
      <div class="stat-box"><div class="lbl">累计获得</div><div class="val" style="color:var(--ok)">+${earned}<small>分</small></div></div>
      <div class="stat-box"><div class="lbl">累计消耗</div><div class="val" style="color:var(--warn)">${spent}<small>分</small></div></div>
      <div class="stat-box"><div class="lbl">净变动</div><div class="val">${earned + spent}<small>分</small></div></div>
      <div class="stat-box"><div class="lbl">流水条数</div><div class="val">${all.length}<small>条</small></div></div>
    </div>

    <div class="filter-bar">
      <select class="select" data-filter="points-member">
        <option value="ALL">全部会员</option>
        ${DB.members.map(m => `<option value="${m.member_id}" ${state.points.member === m.member_id ? 'selected' : ''}>${m.name} · ${m.member_id}</option>`).join('')}
      </select>
      <select class="select" data-filter="points-type">
        <option value="ALL">全部类型</option>
        ${types.map(t => `<option value="${t}" ${state.points.type === t ? 'selected' : ''}>${t}</option>`).join('')}
      </select>
      <div class="seg">
        ${[['ALL', '全部'], ['7d', '近 7 日'], ['today', '今日']].map(([v, l]) =>
          `<button class="${state.points.range === v ? 'on' : ''}" data-action="points-range" data-range="${v}">${l}</button>`).join('')}
      </div>
      <div class="seg" style="margin-left:8px">
        <button class="${state.points.mode === 'timeline' ? 'on' : ''}" data-action="points-mode" data-mode="timeline">时间线</button>
        <button class="${state.points.mode === 'table' ? 'on' : ''}" data-action="points-mode" data-mode="table">表格</button>
      </div>
      <span class="filter-spacer"></span>
      <span class="result-count" id="points-count">${pointsFiltered().length} 条</span>
    </div>

    ${card({
      title: '积分时间线',
      sub: '按会员分组，组内按变动时间正序 · 余额链可直接核对',
      body: `<div id="points-region">${pointsRegionHtml()}</div>`
    })}

    ${card({
      cls: 'mt-16',
      title: '积分规则',
      sub: '消费返积分 / 积分兑换 / 活动奖励',
      body: `
        <div class="table-wrap">
          <table class="table">
            <thead><tr><th>规则ID</th><th>规则名称</th><th>规则类型</th><th class="right">积分倍率</th><th class="right">使用门槛</th><th>生效时间</th><th>失效时间</th><th>状态</th></tr></thead>
            <tbody>${DB.pointsRules.map(r => `<tr>
              <td class="row-id">${r.rule_id}</td>
              <td class="strong">${r.rule_name}</td>
              <td>${tag(r.rule_type, 'mute')}</td>
              <td class="num right">${r.points_rate}</td>
              <td class="num right">¥${money(r.min_spend)}</td>
              <td class="num">${r.valid_from}</td>
              <td class="num">${r.valid_to || '长期'}</td>
              <td>${tag(r.status, 'ok', true)}</td>
            </tr>`).join('')}</tbody>
          </table>
        </div>
        <div class="note">积分变动必须关联规则或人工操作人；会员积分与最新流水余额的一致性由异常中心持续巡检。</div>`
    })}
  `);
}

/* ---------- 数据分析 ---------- */

function analyticsOrders() {
  const s = state.analytics.store;
  return DB.orders.filter(o => s === 'ALL' || o.store_id === s);
}

function analyticsDetails() {
  const txs = new Set(analyticsOrders().map(o => o.transaction_id));
  return DB.details.filter(d => txs.has(d.transaction_id));
}

function renderAnalytics() {
  const orders = analyticsOrders();
  const details = analyticsDetails();
  const totalSales = sumAmount(orders);
  const aov = orders.length ? totalSales / orders.length : 0;
  const storeId = state.analytics.store;

  const storeRows = DB.stores.map(s => {
    const list = DB.orders.filter(o => o.store_id === s.store_id);
    const amount = sumAmount(list);
    const max = Math.max(...DB.stores.map(x => sumAmount(DB.orders.filter(o => o.store_id === x.store_id))), 1);
    return `
      <div class="rank-row" style="${storeId !== 'ALL' && storeId !== s.store_id ? 'opacity:.4' : ''}">
        <span class="rank-idx">${s.store_id.replace('S', '0')}</span>
        <div class="rank-main">
          <div class="rank-top">
            <span class="rank-name">${s.store_name}</span>
            <span class="rank-val">¥${money(amount)} · ${list.length} 单</span>
          </div>
          <div class="bar"><i style="--w:${(amount / max * 100).toFixed(1)}%"></i></div>
        </div>
      </div>`;
  }).join('');

  const catMap = {};
  details.forEach(d => {
    const p = productOf(d.product_id);
    catMap[p.category] = (catMap[p.category] || 0) + d.subtotal;
  });
  const catItems = Object.entries(catMap).map(([name, value]) => ({ name, value }))
    .filter(x => x.value > 0).sort((a, b) => b.value - a.value);

  const productMap = {};
  details.forEach(d => {
    if (!productMap[d.product_id]) productMap[d.product_id] = { qty: 0, amount: 0 };
    productMap[d.product_id].qty += d.quantity;
    productMap[d.product_id].amount += d.subtotal;
  });
  const top = Object.entries(productMap)
    .map(([id, v]) => ({ id, ...v, name: productOf(id).product_name }))
    .sort((a, b) => b.amount - a.amount).slice(0, 6);
  const topMax = Math.max(...top.map(t => t.amount), 1);

  const memberData = DB.members.map(m => {
    const list = orders.filter(o => o.member_id === m.member_id);
    return { ...m, amount: sumAmount(list), count: list.length };
  }).sort((a, b) => b.amount - a.amount);
  const memberMax = Math.max(...memberData.map(m => m.amount), 1);

  return head(
    '13 / 经营分析',
    '数据分析',
    '门店、品类、商品与会员的经营分析',
    `<div class="seg">
      ${[['ALL', '全部门店'], ['S01', '国贸店'], ['S02', '五道口店'], ['S03', '望京店']].map(([v, l]) =>
        `<button class="${storeId === v ? 'on' : ''}" data-action="analytics-store" data-store="${v}">${l}</button>`).join('')}
    </div>`
  ) + pageBody(`
    <div class="stat-strip">
      <div class="stat-box"><div class="lbl">销售总额</div><div class="val">¥${money(totalSales)}</div></div>
      <div class="stat-box"><div class="lbl">订单数</div><div class="val">${orders.length}<small>笔</small></div></div>
      <div class="stat-box"><div class="lbl">客单价</div><div class="val">¥${money(aov)}</div></div>
      <div class="stat-box"><div class="lbl">明细商品件数</div><div class="val">${details.reduce((a, d) => a + d.quantity, 0)}<small>件</small></div></div>
    </div>

    <div class="grid g12">
      ${card({
        cls: 'span-7',
        title: '门店销售对比',
        sub: '订单金额 · 近 7 日',
        body: storeRows,
        head: `<button class="link-arrow" data-action="analytics-store" data-store="ALL">重置联动</button>`
      })}
      ${card({
        cls: 'span-5',
        title: '品类销售占比',
        sub: '按商品品类汇总的销售额',
        body: catItems.length ? donutChart(catItems) : emptyState({ mini: true, title: '暂无品类销售', desc: '当前门店没有销售明细。' })
      })}

      ${card({
        cls: 'span-7',
        title: '商品销售排行',
        sub: '按件均价 · TOP 6',
        body: top.length ? top.map((t, i) => `
          <div class="product-line">
            <span class="pl-rank ${i === 0 ? 'top' : ''}">${i + 1}</span>
            <div class="pl-main">
              <div class="pl-name">${t.name}</div>
              <div class="bar" style="margin-top:6px"><i style="--w:${(t.amount / topMax * 100).toFixed(1)}%"></i></div>
            </div>
            <span class="pl-amt">¥${money(t.amount)}<br/><span class="muted tiny" style="font-family:var(--font-mono)">${t.qty} 件</span></span>
          </div>`).join('') : emptyState({ mini: true, title: '暂无商品销售', desc: '当前门店没有销售明细。' })
      })}
      ${card({
        cls: 'span-5',
        title: '会员消费贡献',
        sub: '按会员汇总 · 当前筛选范围',
        body: memberData.map(m => `
          <div class="rank-row">
            <span class="avatar" style="width:26px;height:26px;font-size:11px">${m.name.slice(0, 1)}</span>
            <div class="rank-main">
              <div class="rank-top">
                <span class="rank-name">${m.name} <span class="muted tiny">${m.count} 单</span></span>
                <span class="rank-val">¥${money(m.amount)}</span>
              </div>
              <div class="bar"><i style="--w:${(m.amount / memberMax * 100).toFixed(1)}%"></i></div>
            </div>
          </div>`).join('')
      })}
    </div>

    <div class="note" style="margin-top:16px">
      <b>说明：</b>所有订单均关联会员，因此「会员消费贡献」合计等于销售总额；刘洋暂无消费，显示为 0。
    </div>
  `);
}

/* ---------- 异常中心 ---------- */

function accCard(key, tone, sym, title, sub, count, body, open) {
  return `
    <section class="acc ${open ? 'open' : ''}">
      <button class="acc-head" data-action="acc" data-key="${key}" aria-expanded="${open}">
        <span class="acc-ic ${tone}">${sym}</span>
        <div class="acc-main"><b>${title}</b><span>${sub}</span></div>
        ${tag(count + ' 项', tone === 'bad' ? 'bad' : tone === 'warn' ? 'warn' : 'info')}
        ${icon('chevron', 'acc-chevron')}
      </button>
      <div class="acc-body">${body}</div>
    </section>`;
}

function renderAnomalies() {
  const low = lowStockRows();
  const out = outStockRows();
  const mismatch = mismatchOrders();
  const pIssues = pointsIssues();
  const expiry = expiringBatchRows();
  const ledger = ledgerIssues();
  const batchDiff = batchIssues();
  const payIssues = paymentIssues();
  const shiftIssue = shiftIssues();
  const pendingPo = pendingPurchaseRows();

  const outBody = out.length ? out.map(r => {
    const s = storeOf(r.store_id);
    const p = productOf(r.product_id);
    return `<div class="acc-row">
      <div class="grow"><b>${s.store_name}</b> · ${p.product_name}<div class="mono">库存 0 · 补货阈值 ${r.replenish_threshold}</div></div>
      ${tag('断货', 'bad', true)}
      <button class="btn sm" data-action="open-inv" data-store="${r.store_id}" data-product="${r.product_id}">详情</button>
      <button class="btn sm primary" data-action="treat-open" data-kind="stock" data-store="${r.store_id}" data-product="${r.product_id}">处理</button>
    </div>`;
  }).join('') : emptyState({ mini: true, title: '无断货库存', desc: '所有库存点 stock_quantity > 0。' });

  const lowBody = low.length ? low.map(r => {
    const s = storeOf(r.store_id);
    const p = productOf(r.product_id);
    return `<div class="acc-row">
      <div class="grow"><b>${s.store_name}</b> · ${p.product_name}<div class="mono">库存 ${r.stock_quantity} ≤ 补货阈值 ${r.replenish_threshold} · 缺口 ${r.replenish_threshold - r.stock_quantity}</div></div>
      ${tag('低库存', 'warn', true)}
      <button class="btn sm" data-action="open-inv" data-store="${r.store_id}" data-product="${r.product_id}">详情</button>
      <button class="btn sm primary" data-action="treat-open" data-kind="stock" data-store="${r.store_id}" data-product="${r.product_id}">处理</button>
    </div>`;
  }).join('') : emptyState({ mini: true, title: '无低库存', desc: '所有库存点均高于补货阈值。' });

  const mismatchBody = mismatch.length ? mismatch.map(o => {
    const c = orderCheck(o);
    return `<div class="acc-row">
      <div class="grow"><b>${o.transaction_id}</b> · ${storeOf(o.store_id).store_name} · ${memberOf(o.member_id).name}
        <div class="mono">订单金额 ¥${money(o.total_amount)} ≠ 明细合计 ¥${money(c.sum)} · 偏差 ¥${money(Math.abs(c.diff))}</div></div>
      ${tag('金额偏差', 'bad', true)}
      <button class="btn sm" data-action="open-order" data-id="${o.transaction_id}">查看订单</button>
      <button class="btn sm primary" data-action="treat-open" data-kind="order_amount" data-id="${o.transaction_id}">处理</button>
    </div>`;
  }).join('') : emptyState({ mini: true, title: '订单金额全部一致', desc: '所有订单金额等于明细合计。' });

  const pBody = pIssues.length ? pIssues.map(m => {
    const c = memberCheck(m);
    return `<div class="acc-row">
      <div class="grow"><b>${m.name}</b> · ${m.member_id}
        <div class="mono">${c.state === 'bad' ? `会员积分 ${m.total_points} ≠ 最新流水余额 ${c.last.balance_after} · 偏差 ${c.diff}` : `会员积分 ${m.total_points} · 暂无积分流水`}</div></div>
      ${tag(c.state === 'bad' ? '余额不一致' : '无流水', 'warn', true)}
      <button class="btn sm" data-action="open-member" data-id="${m.member_id}">查看会员</button>
      <button class="btn sm primary" data-action="treat-open" data-kind="points" data-id="${m.member_id}">处理</button>
    </div>`;
  }).join('') : emptyState({ mini: true, title: '会员积分全部一致', desc: '每位会员的积分均等于最新流水余额。' });

  const expiryBody = expiry.length ? expiry.map(b => {
    const days = daysFromToday(b.expiry_date);
    return `<div class="acc-row">
      <div class="grow"><b>${storeOf(b.store_id).store_name}</b> · ${productOf(b.product_id).product_name}
        <div class="mono">${b.batch_no} · 到期 ${b.expiry_date} · 剩 ${days} 天 · 在库 ${b.quantity_on_hand}</div></div>
      ${batchTag(b)}
      <button class="btn sm" data-action="open-batch" data-id="${b.batch_id}">详情</button>
      <button class="btn sm primary" data-action="treat-open" data-kind="expiry" data-id="${b.batch_id}">处理</button>
    </div>`;
  }).join('') : emptyState({ mini: true, title: '7 天内无到期批次', desc: '所有批次效期充足。' });

  const ledgerBody = (ledger.length + batchDiff.length) ? [
    ...ledger.map(r => `<div class="acc-row">
      <div class="grow"><b>${storeOf(r.store_id).store_name}</b> · ${productOf(r.product_id).product_name}
        <div class="mono">库存 ${r.stock_quantity} ≠ 最新流水 ${r.ledger} · 差异 ${r.diff}</div></div>
      ${tag('账本差异', 'bad', true)}
      <button class="btn sm" data-action="open-inv" data-store="${r.store_id}" data-product="${r.product_id}">详情</button>
      <button class="btn sm primary" data-action="treat-open" data-kind="stock" data-store="${r.store_id}" data-product="${r.product_id}">盘点校正</button>
    </div>`),
    ...batchDiff.map(r => `<div class="acc-row">
      <div class="grow"><b>${storeOf(r.store_id).store_name}</b> · ${productOf(r.product_id).product_name}
        <div class="mono">库存 ${r.stock_quantity} ≠ 批次在库合计 ${r.batchTotal} · 差异 ${r.diff}</div></div>
      ${tag('批次差异', 'bad', true)}
      <button class="btn sm" data-action="open-inv" data-store="${r.store_id}" data-product="${r.product_id}">详情</button>
      <button class="btn sm primary" data-action="treat-open" data-kind="stock" data-store="${r.store_id}" data-product="${r.product_id}">处理</button>
    </div>`)
  ].join('') : emptyState({ mini: true, title: '账本与批次合计全部一致', desc: '30 个库存点的最新流水 stock_after 与批次合计均等于聚合库存。' });

  const payBody = payIssues.length ? payIssues.map(o => {
    const c = paymentCheck(o);
    return `<div class="acc-row">
      <div class="grow"><b>${o.transaction_id}</b> · ${storeOf(o.store_id).store_name}
        <div class="mono">支付合计 ¥${money(c.sum)} ≠ 订单金额 ¥${money(o.total_amount)} · 差异 ¥${money(Math.abs(c.diff))}</div></div>
      ${tag('支付差异', 'bad', true)}
      <button class="btn sm" data-action="open-order" data-id="${o.transaction_id}">查看订单</button>
      <button class="btn sm primary" data-action="treat-open" data-kind="payment" data-id="${o.transaction_id}">处理</button>
    </div>`;
  }).join('') : emptyState({ mini: true, title: '支付金额全部一致', desc: '支付记录均已覆盖订单，一单多付金额校验全部通过。' });

  const shiftBody = shiftIssue.length ? shiftIssue.map(sh => {
    const sum = shiftSummaryOf(sh);
    return `<div class="acc-row">
      <div class="grow"><b>${sh.shift_no}</b> · ${storeOf(sh.store_id).store_name}
        <div class="mono">交班现金 ¥${money(sh.closing_cash)} − 开班现金 ¥${money(sh.opening_cash)} − 现金收款 ¥${money(sum.cash)} = ¥${money(sum.diff)}</div></div>
      ${tag('现金差异', 'bad', true)}
      <button class="btn sm" data-action="open-shift" data-id="${sh.shift_id}">查看班次</button>
      <button class="btn sm primary" data-action="treat-open" data-kind="shift" data-id="${sh.shift_id}">处理</button>
    </div>`;
  }).join('') : emptyState({ mini: true, title: '已结班次全部平账', desc: '4 个已交班 / 已对账班次的现金差异均为 ¥0.00；2 个班次仍在进行中。' });

  const purchaseBody = pendingPo.length ? pendingPo.map(po => {
    const prog = purchaseProgressOf(po);
    return `<div class="acc-row">
      <div class="grow"><b>${po.purchase_no}</b> · ${storeOf(po.store_id).store_name} · ${supplierOf(po.supplier_id).supplier_name}
        <div class="mono">已收 ${prog.received} / ${prog.ordered} 件 · 收货率 ${prog.rate.toFixed(1)}% · 预计 ${po.expected_date}</div></div>
      ${tag('未收满', 'warn', true)}
      <button class="btn sm" data-action="open-purchase" data-id="${po.purchase_id}">查看订货单</button>
      <button class="btn sm primary" data-action="treat-open" data-kind="purchase" data-id="${po.purchase_id}">处理</button>
    </div>`;
  }).join('') : emptyState({ mini: true, title: '订货单全部收货完成', desc: '没有待收货订货单。' });

  return head(
    '14 / 风控巡检',
    '异常中心',
    `自动巡检：断货 ${out.length} · 低库存 ${low.length} · 效期 ${expiry.length} · 金额偏差 ${mismatch.length} · 积分 ${pIssues.length} · 采购未收满 ${pendingPo.length}`,
    `<button class="btn" data-action="refresh">重新巡检 ${icon('refresh')}</button>`
  ) + pageBody(`
    <div class="stat-strip">
      <div class="stat-box"><div class="lbl">待处理总数</div><div class="val">${anomalyTotal()}<small>项</small></div></div>
      <div class="stat-box"><div class="lbl">库存 / 效期异常</div><div class="val" style="color:var(--warn)">${out.length + low.length + expiry.length}<small>项</small></div></div>
      <div class="stat-box"><div class="lbl">数据一致性</div><div class="val">${mismatch.length + pIssues.length + ledger.length + batchDiff.length + payIssues.length + shiftIssue.length}<small>项</small></div></div>
      <div class="stat-box"><div class="lbl">供应链待办</div><div class="val">${pendingPo.length}<small>项</small></div></div>
    </div>

    ${accCard('out', 'bad', '!', '断货库存', '库存数量为 0', out.length, outBody, state.anom.out)}
    ${accCard('low', 'warn', '↓', '低库存库存', '库存不高于补货阈值', low.length, lowBody, state.anom.low)}
    ${accCard('expiry', 'warn', '⌛', '效期预警', '7 天内到期且仍有在库量的批次', expiry.length, expiryBody, state.anom.expiry)}
    ${accCard('mismatch', 'warn', '¥', '订单金额与明细汇总不一致', '订单金额与明细小计汇总比对', mismatch.length, mismatchBody, state.anom.mismatch)}
    ${accCard('points', 'info', 'P', '会员积分余额不一致 / 无流水', '会员积分余额与最新流水余额比对', pIssues.length, pBody, state.anom.points)}
    ${accCard('ledger', 'info', '⇄', '库存账本 / 批次合计差异', '库存流水变动后数量与批次在库合计比对', ledger.length + batchDiff.length, ledgerBody, state.anom.ledger)}
    ${accCard('payment', 'info', '¤', '支付金额与订单不一致', '支付金额合计与订单金额比对', payIssues.length, payBody, state.anom.payment)}
    ${accCard('shift', 'info', '⏱', '班次现金差异', '期末现金减期初现金再减现金支付合计', shiftIssue.length, shiftBody, state.anom.shift)}
    ${accCard('purchase', 'warn', '⇥', '采购未收满', '收货数量小于订货数量', pendingPo.length, purchaseBody, state.anom.purchase)}

  `);
}
