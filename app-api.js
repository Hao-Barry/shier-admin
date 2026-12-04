/* =========================================================
   拾贰 · 数据后台 — 服务端接口
   数据源：Flask + MySQL（同源 /api/*）
   ========================================================= */

const API = {
  keyMap: {},
  tables: [],
  byName: {},
  user: null,
  serverTime: '',
  loaded: false,
  preview: false
};

async function apiRequest(path, options = {}) {
  if (API.preview && String(options.method || 'GET').toUpperCase() !== 'GET') {
    throw new Error('当前为静态只读预览，无法修改数据；完整后台请在本地运行 shier-admin-server/start.ps1');
  }
  const opts = Object.assign({ credentials: 'same-origin', headers: {} }, options);
  if (opts.body !== undefined && typeof opts.body !== 'string') {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(opts.body);
  }
  let res;
  try {
    res = await fetch(path, opts);
  } catch (e) {
    throw new Error('无法连接服务端，请确认后台服务已启动（python app.py）');
  }
  let data = null;
  try { data = await res.json(); } catch (e) { data = null; }
  if (res.status === 401 && path !== '/api/login') {
    if (!/login\.html$/.test(location.pathname)) location.href = 'login.html';
    throw new Error('未登录或登录已过期');
  }
  if (!res.ok) throw new Error((data && data.error) || ('请求失败（' + res.status + '）'));
  return data;
}

async function loadMeta() {
  const res = await apiRequest('/api/meta');
  API.keyMap = res.key_map || {};
  API.tables = res.tables || [];
  API.byName = {};
  API.tables.forEach(t => { API.byName[String(t.name).toLowerCase()] = t; });
  return API.tables;
}

async function bootstrapData() {
  if (!API.tables.length) await loadMeta();
  const res = await apiRequest('/api/bootstrap');
  Object.keys(DB).forEach(k => { delete DB[k]; });
  Object.assign(DB, res.data || {});
  API.serverTime = res.server_time || '';
  API.loaded = true;
  return res;
}

async function fetchMe() {
  const res = await apiRequest('/api/me');
  API.user = res.user;
  return res.user;
}

async function loadSnapshot() {
  let res;
  try {
    res = await fetch('snapshot.json?t=' + Date.now());
  } catch (e) {
    throw new Error('无法加载静态数据快照');
  }
  if (!res.ok) throw new Error('无法加载静态数据快照');
  const snap = await res.json();
  API.preview = true;
  API.keyMap = snap.key_map || {};
  API.tables = snap.tables || [];
  API.byName = {};
  API.tables.forEach(t => { API.byName[String(t.name).toLowerCase()] = t; });
  Object.keys(DB).forEach(k => { delete DB[k]; });
  Object.assign(DB, snap.data || {});
  API.serverTime = snap.server_time || '';
  API.user = { name: '演示账号', role: '静态只读预览', username: 'preview' };
  API.loaded = true;
  return snap;
}

function keyOf(table) {
  const name = String(table);
  return API.keyMap[name] || API.keyMap[name.toLowerCase()] || (name.charAt(0).toLowerCase() + name.slice(1));
}

function tableMeta(name) {
  const key = String(name).toLowerCase();
  return API.byName[key] || null;
}

function tableLabel(name) {
  const m = tableMeta(name);
  return m ? (m.label || m.name) : name;
}

function fkRows(table) {
  return DB[keyOf(table)] || [];
}

function fkLabel(table, value) {
  const rows = fkRows(table);
  const meta = tableMeta(table);
  if (!meta) return String(value == null ? '' : value);
  const pk = meta.pk[0];
  const row = rows.find(r => String(r[pk]) === String(value));
  if (!row) return String(value == null ? '' : value);
  const labelCol = meta.columns.find(c => c.name !== pk && c.is_text && r0(row, c.name));
  return labelCol ? String(row[labelCol.name]) : String(value);
}

function r0(row, name) {
  const v = row[name];
  return v !== null && v !== undefined && v !== '';
}

function optionList(table) {
  const rows = fkRows(table);
  const meta = tableMeta(table);
  if (!meta) return [];
  const pk = meta.pk[0];
  return rows.map(row => ({
    value: row[pk],
    label: fkLabel(table, row[pk])
  }));
}
