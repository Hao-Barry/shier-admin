/* =========================================================
   拾贰 · 数据后台 — 数据管理（43 张表的真实 CRUD）
   ========================================================= */

let dataLoadSeq = 0;

const COLUMN_LABELS = {
  barcode: '条码', brand: '品牌', spec: '规格', unit: '单位', cost_price: '成本价',
  storage_type: '存放温层', is_fresh_food: '鲜食', status: '状态',
  created_at: '创建时间', updated_at: '更新时间', category_id: '品类ID',
  shelf_life_hours: '保质期（小时）', store_code: '门店编码', region: '区域',
  store_type: '门店类型', open_date: '开业日期', timezone: '时区',
  employee_no: '员工编号', employee_name: '姓名', role_id: '角色', store_id: '门店',
  hire_date: '入职日期', module: '模块', permission_name: '权限名称',
  member_no: '会员号', register_date: '注册日期', level_id: '会员等级',
  total_points: '积分', registered_store_id: '注册门店', phone: '手机号',
  address: '地址', email: '邮箱', gender: '性别', birthday: '生日',
  quantity: '数量', amount: '金额', trade_no: '交易号', paid_at: '支付时间',
  remark: '备注', reason: '原因', operator_id: '操作人', reference_type: '关联类型',
  reference_id: '关联单号', created_by: '创建人', updated_by: '更新人',
  start_time: '开始时间', end_time: '结束时间', business_date: '营业日期',
  opening_cash: '期初现金', closing_cash: '期末现金', cash_difference: '现金差异',
  quantity_change: '变动量', stock_after: '变动后库存', change_type: '变动类型',
  expiry_date: '到期日期', production_date: '生产日期', batch_no: '批次号',
  quantity_on_hand: '在库数量', unit_cost: '成本价', is_primary: '主供应商',
  contact_name: '联系人', contact_phone: '联系电话', supplier_name: '供应商名称',
  store_name: '门店名称', member_id: '会员ID', product_id: '商品ID',
  product_name: '商品名称', category: '品类', unit_price: '售价',
  total_amount: '订单金额', item_amount: '商品金额', discount_amount: '优惠金额',
  paid_amount: '实付金额', change_amount: '找零', order_status: '订单状态',
  transaction_time: '交易时间', transaction_id: '订单号', member_name: '会员姓名'
};

function colLabel(col) {
  return col.comment || COLUMN_LABELS[col.name] || col.name;
}

function dataPerms(table) {
  if (API.preview) return { create: false, update: false, del: false };
  const t = String(table).toLowerCase();
  return {
    create: t !== 'auditlog',
    update: !['auditlog', 'inventorytransaction', 'payment'].includes(t),
    del: !['auditlog', 'inventorytransaction', 'payment', 'useraccount'].includes(t)
  };
}

function renderData() {
  if (!API.loaded) {
    return head('16 / 数据管理', '数据管理', '正在连接服务端…') + pageBody('<div class="empty"><h3>加载中</h3></div>');
  }
  const tables = API.tables.slice().sort((a, b) => (a.label || a.name).localeCompare(b.label || b.name, 'zh'));
  const options = tables.map(t =>
    `<option value="${attr(t.name)}" ${t.name === state.data.table ? 'selected' : ''}>${attr(t.label || t.name)}（${t.name}）</option>`
  ).join('');

  if (!state.data.loaded) {
    state.data.loaded = true;
    loadDataRows();
  }

  const writable = dataPerms(state.data.table).create;
  return head(
    '16 / 数据管理',
    '数据管理',
    '选择数据表后可直接新增、编辑、删除记录；所有写操作都会写入审计日志',
    writable ? `<button class="btn primary" data-action="data-add">新增记录</button>` : ''
  ) + pageBody(`
    <div class="filter-bar">
      <select class="select" data-filter="data-table" aria-label="选择数据表">${options}</select>
      <input class="input" data-filter="data-q" value="${attr(state.data.q)}" placeholder="在当前表中搜索…" aria-label="搜索" />
      <span class="filter-spacer"></span>
      <span class="result-count" id="data-info">${dataInfoText()}</span>
    </div>
    <div id="data-region">${dataTableHtml()}</div>
    <div class="pager">
      <span class="pager-info" id="data-pager-info">${dataPageText()}</span>
      <div class="pager-btns">${dataPagerHtml()}</div>
    </div>
  `);
}

function dataInfoText() {
  if (state.data.loading) return '加载中…';
  return `共 ${state.data.total} 条`;
}

function dataPageText() {
  const pages = Math.max(1, Math.ceil(state.data.total / state.data.pageSize));
  return `第 ${state.data.page} / ${pages} 页 · 每页 ${state.data.pageSize} 条`;
}

function dataPagerHtml() {
  const pages = Math.max(1, Math.ceil(state.data.total / state.data.pageSize));
  return `
    <button class="btn sm" data-action="data-page" data-page="${state.data.page - 1}" ${state.data.page <= 1 ? 'disabled' : ''}>上一页</button>
    <button class="btn sm" data-action="data-page" data-page="${state.data.page + 1}" ${state.data.page >= pages ? 'disabled' : ''}>下一页</button>`;
}

function dataCellText(value) {
  if (value === null || value === undefined) return '<span class="muted">—</span>';
  const s = String(value);
  return s.length > 60 ? attr(s.slice(0, 60)) + '…' : attr(s);
}

function dataTableHtml() {
  const meta = tableMeta(state.data.table);
  if (!meta) return emptyState({ title: '数据表不存在', desc: '请重新选择数据表。' });
  if (state.data.loading) {
    return `<div class="sk sk-block" style="height:220px"></div>`;
  }
  if (state.data.error) {
    return `<div class="banner warn"><span>!</span><div>${attr(state.data.error)}</div></div>`;
  }
  if (!state.data.rows.length) {
    return emptyState({ title: '当前表暂无记录', desc: '点击右上角「新增记录」写入第一条数据。' });
  }
  const cols = meta.columns;
  const perms = dataPerms(state.data.table);
  const headCells = cols.map(c => `<th title="${attr(colLabel(c))}">${attr(colLabel(c))}</th>`).join('');
  const bodyRows = state.data.rows.map((row, idx) => {
    const tds = cols.map(c => {
      let text = dataCellText(row[c.name]);
      if (c.fk && row[c.name] !== null && row[c.name] !== undefined) {
        text = `${dataCellText(row[c.name])} <span class="muted">${attr(fkLabel(c.fk.table, row[c.name]))}</span>`;
      }
      return `<td>${text}</td>`;
    }).join('');
    const actions = perms.update || perms.del
      ? `${perms.update ? `<button class="btn sm" data-action="data-edit" data-index="${idx}">编辑</button>` : ''}
         ${perms.del ? `<button class="btn sm" data-action="data-delete" data-index="${idx}">删除</button>` : ''}`
      : '<span class="muted">只读</span>';
    return `<tr>${tds}<td class="right">${actions}</td></tr>`;
  }).join('');
  return `
    <div class="table-wrap">
      <table class="table data-table">
        <thead><tr>${headCells}<th class="right">操作</th></tr></thead>
        <tbody>${bodyRows}</tbody>
      </table>
    </div>`;
}

async function loadDataRows() {
  if (API.preview) { loadPreviewRows(); return; }
  const seq = ++dataLoadSeq;
  state.data.loading = true;
  state.data.error = '';
  refreshDataRegion();
  const { table, page, pageSize, q } = state.data;
  try {
    const res = await apiRequest(`/api/tables/${encodeURIComponent(table)}?page=${page}&page_size=${pageSize}&q=${encodeURIComponent(q)}`);
    if (seq !== dataLoadSeq) return;
    state.data.rows = res.rows || [];
    state.data.total = res.total || 0;
    state.data.loading = false;
  } catch (e) {
    if (seq !== dataLoadSeq) return;
    state.data.rows = [];
    state.data.total = 0;
    state.data.loading = false;
    state.data.error = e.message;
  }
  refreshDataRegion();
}

function loadPreviewRows() {
  const meta = tableMeta(state.data.table);
  const rows = (DB[keyOf(state.data.table)] || []).slice();
  const q = state.data.q.trim().toLowerCase();
  const textCols = meta ? meta.columns.filter(c => c.is_text).map(c => c.name) : [];
  const filtered = q && textCols.length
    ? rows.filter(r => textCols.some(c => String(r[c] === null || r[c] === undefined ? '' : r[c]).toLowerCase().includes(q)))
    : rows;
  const start = (state.data.page - 1) * state.data.pageSize;
  state.data.rows = filtered.slice(start, start + state.data.pageSize);
  state.data.total = filtered.length;
  state.data.loading = false;
  state.data.error = '';
  refreshDataRegion();
}

function refreshDataRegion() {
  const region = document.getElementById('data-region');
  if (region) region.innerHTML = dataTableHtml();
  const info = document.getElementById('data-info');
  if (info) info.textContent = dataInfoText();
  const pagerInfo = document.getElementById('data-pager-info');
  if (pagerInfo) pagerInfo.textContent = dataPageText();
  const pager = document.querySelector('.pager .pager-btns');
  if (pager) pager.innerHTML = dataPagerHtml();
}

function reloadDataPage() {
  state.data.page = 1;
  state.data.rows = [];
  state.data.loaded = true;
  loadDataRows();
}

/* ---------- 表单 ---------- */

function dataFieldControl(col, value) {
  const v = value === null || value === undefined ? '' : value;
  const common = `class="input" name="${attr(col.name)}" id="df-${attr(col.name)}"`;
  if (col.enum_values && col.enum_values.length) {
    const opts = col.enum_values.map(x =>
      `<option value="${attr(x)}" ${String(v) === x ? 'selected' : ''}>${attr(x)}</option>`).join('');
    return `<select class="select" name="${attr(col.name)}" id="df-${attr(col.name)}">${col.nullable ? '<option value="">（空）</option>' : ''}${opts}</select>`;
  }
  if (col.fk) {
    const opts = optionList(col.fk.table).map(o =>
      `<option value="${attr(o.value)}" ${String(v) === String(o.value) ? 'selected' : ''}>${attr(o.value)} · ${attr(o.label)}</option>`).join('');
    return `<select class="select" name="${attr(col.name)}" id="df-${attr(col.name)}"><option value="">（空）</option>${opts}</select>`;
  }
  if (col.data_type === 'date') {
    return `<input ${common} type="date" value="${attr(String(v).slice(0, 10))}" />`;
  }
  if (col.data_type === 'datetime' || col.data_type === 'timestamp') {
    return `<input ${common} type="datetime-local" value="${attr(String(v).replace(' ', 'T').slice(0, 16))}" />`;
  }
  if (col.data_type === 'time') {
    return `<input ${common} type="time" value="${attr(String(v).slice(0, 8))}" />`;
  }
  if (col.is_numeric) {
    return `<input ${common} type="number" step="any" value="${attr(v)}" />`;
  }
  if (['text', 'tinytext', 'mediumtext', 'longtext', 'json'].includes(col.data_type)) {
    return `<textarea class="input" rows="2" name="${attr(col.name)}" id="df-${attr(col.name)}">${attr(v)}</textarea>`;
  }
  return `<input ${common} type="text" value="${attr(v)}" />`;
}

function dataFormModal(mode, row) {
  const table = state.data.table;
  const meta = tableMeta(table);
  if (!meta) return;
  const isNew = mode === 'create';
  const fields = meta.columns.filter(c => !(isNew && c.auto_increment)).map(col => {
    const ro = !isNew && col.is_pk;
    let initial = isNew ? col.default : row[col.name];
    if (isNew && typeof initial === 'string' && /^current_timestamp/i.test(initial)) initial = '';
    const control = ro
      ? `<input class="input" type="text" value="${attr(row[col.name])}" disabled />`
      : dataFieldControl(col, initial);
    const hint = `${col.nullable ? '可空' : '必填'}${col.fk ? ' · 关联' + tableLabel(col.fk.table) : ''}`;
    const wide = ['text', 'tinytext', 'mediumtext', 'longtext', 'json'].includes(col.data_type);
    return `<div class="form-row${wide ? ' full' : ''}"><label for="df-${attr(col.name)}">${attr(colLabel(col))}${ro ? '（主键）' : ''}</label>${control}<div class="field-hint">${attr(hint)}</div></div>`;
  }).join('');
  stateExtra.dataForm = { mode, table, row };
  openModal(`
    <h3>${isNew ? '新增' : '编辑'}记录 · ${attr(meta.label || table)}</h3>
    <p class="modal-sub">${attr(table)} · ${isNew ? '填写后保存' : '修改后保存'}</p>
    <form id="dataForm" class="data-form" autocomplete="off">${fields}</form>
    <div class="modal-foot">
      <button class="btn" data-action="close-modal">取消</button>
      <button class="btn primary" data-action="data-save">保存</button>
    </div>`, 'wide');
}

async function dataSave() {
  const ctx = stateExtra.dataForm;
  if (!ctx) return;
  const meta = tableMeta(ctx.table);
  const form = document.getElementById('dataForm');
  const body = {};
  meta.columns.forEach(col => {
    if (ctx.mode === 'update' && col.is_pk) {
      body[col.name] = ctx.row[col.name];
      return;
    }
    if (ctx.mode === 'create' && col.auto_increment) return;
    const el = form.querySelector(`[name="${col.name}"]`);
    if (!el) return;
    let v = el.value;
    if (el.type === 'datetime-local' && v) v = v.replace('T', ' ');
    body[col.name] = v;
  });
  const btn = document.querySelector('[data-action="data-save"]');
  if (btn) { btn.disabled = true; btn.textContent = '保存中…'; }
  try {
    if (ctx.mode === 'create') {
      await apiRequest(`/api/tables/${encodeURIComponent(ctx.table)}`, { method: 'POST', body });
    } else {
      await apiRequest(`/api/tables/${encodeURIComponent(ctx.table)}`, { method: 'PUT', body });
    }
    closeModal();
    toast(ctx.mode === 'create' ? '记录已新增' : '记录已更新');
    await bootstrapData();
    await loadDataRows();
    render();
  } catch (e) {
    toast(e.message);
    if (btn) { btn.disabled = false; btn.textContent = '保存'; }
  }
}

function dataDeleteModal() {
  const ctx = stateExtra.dataForm;
  if (!ctx) return;
  const meta = tableMeta(ctx.table);
  const pkText = meta.pk.map(k => `${k}=${ctx.row[k]}`).join('，');
  openModal(`
    <h3>删除记录</h3>
    <p class="modal-sub">${attr(meta.label || ctx.table)} · ${attr(pkText)}</p>
    <div class="banner warn"><span>!</span><div>删除后不可恢复；若该记录被其他数据引用，数据库会拒绝删除。</div></div>
    <div class="modal-foot">
      <button class="btn" data-action="close-modal">取消</button>
      <button class="btn danger" data-action="data-delete-confirm">确认删除</button>
    </div>`);
}

async function dataDeleteConfirm() {
  const ctx = stateExtra.dataForm;
  if (!ctx) return;
  const meta = tableMeta(ctx.table);
  const body = {};
  meta.pk.forEach(k => { body[k] = ctx.row[k]; });
  try {
    await apiRequest(`/api/tables/${encodeURIComponent(ctx.table)}`, { method: 'DELETE', body });
    closeModal();
    toast('记录已删除');
    stateExtra.dataForm = null;
    await bootstrapData();
    await loadDataRows();
    render();
  } catch (e) {
    toast(e.message);
  }
}
