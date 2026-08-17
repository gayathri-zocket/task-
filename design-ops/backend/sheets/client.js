import { google } from 'googleapis';

const SPREADSHEET_ID = process.env.SPREADSHEET_ID;
const SHEET_TASKS   = process.env.SHEET_TASKS   || 'Daily Tasks';
const SHEET_MEMBERS = process.env.SHEET_MEMBERS || 'Members';

// Column indices (0-based)
const TC = { ID:0, DATE:1, BRAND:2, CLIENT:3, TYPE:4, DESC:5, QTY:6, ANAME:7, AEMAIL:8, STATUS:9, SOURCE:10, NOTES:11, UPDATED:12 };
const MC = { ID:0, NAME:1, EMAIL:2, ROLE:3, ACTIVE:4 };

const TASK_HEADERS   = ['ID','Date','Brand','Client','Task Type','Task Description','Qty','Assignee Name','Assignee Email','Status','Source','Notes','Updated At'];
const MEMBER_HEADERS = ['ID','Name','Email','Role','Active'];

function client() {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  return google.sheets({ version: 'v4', auth });
}

async function getSheetId(sheets, title) {
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
  return meta.data.sheets.find(s => s.properties.title === title)?.properties.sheetId;
}

// ── Setup ─────────────────────────────────────────────────────────────────────
export async function ensureSheetStructure() {
  const sheets = client();
  const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
  const existing = meta.data.sheets.map(s => s.properties.title);

  const requests = [];
  if (!existing.includes(SHEET_TASKS))   requests.push({ addSheet: { properties: { title: SHEET_TASKS } } });
  if (!existing.includes(SHEET_MEMBERS)) requests.push({ addSheet: { properties: { title: SHEET_MEMBERS } } });

  if (requests.length) {
    await sheets.spreadsheets.batchUpdate({ spreadsheetId: SPREADSHEET_ID, requestBody: { requests } });
  }

  // Add headers if rows are empty
  const [tr, mr] = await Promise.all([
    sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: `${SHEET_TASKS}!A1:A1` }),
    sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: `${SHEET_MEMBERS}!A1:A1` }),
  ]);
  if (!tr.data.values?.length) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID, range: `${SHEET_TASKS}!A1`,
      valueInputOption: 'RAW', requestBody: { values: [TASK_HEADERS] },
    });
  }
  if (!mr.data.values?.length) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID, range: `${SHEET_MEMBERS}!A1`,
      valueInputOption: 'RAW', requestBody: { values: [MEMBER_HEADERS] },
    });
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function rowToTask(row) {
  if (!row?.[TC.ID]) return null;
  return {
    id:               row[TC.ID],
    date:             row[TC.DATE]   || '',
    brand:            row[TC.BRAND]  || '',
    client:           row[TC.CLIENT] || '',
    task_type:        row[TC.TYPE]   || '',
    task_description: row[TC.DESC]   || '',
    qty:              row[TC.QTY]    || '',
    assignee_name:    row[TC.ANAME]  || '',
    assignee_email:   row[TC.AEMAIL] || '',
    status:           row[TC.STATUS] || 'pending',
    source:           row[TC.SOURCE] || 'manual',
    notes:            row[TC.NOTES]  || '',
    updated_at:       row[TC.UPDATED]|| '',
    created_at:       row[TC.DATE]   || '',
  };
}

async function fetchAllRows(sheets) {
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID, range: `${SHEET_TASKS}!A:M`,
  });
  return res.data.values || [];
}

// ── Tasks ─────────────────────────────────────────────────────────────────────
export async function getAllTasks() {
  const rows = await fetchAllRows(client());
  return rows.slice(1).map(rowToTask).filter(Boolean);
}

export async function getTasksByUser(email, { days = 7, status } = {}) {
  const all = await getAllTasks();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  return all.filter(t => {
    if (t.assignee_email?.toLowerCase() !== email?.toLowerCase()) return false;
    if (status && t.status !== status) return false;
    return new Date(t.date) >= cutoff;
  });
}

export async function getFilteredTasks({ brand, assignee_email, status, client_name, start_date, end_date } = {}) {
  const all = await getAllTasks();
  return all.filter(t => {
    if (brand        && t.brand !== brand) return false;
    if (assignee_email && t.assignee_email?.toLowerCase() !== assignee_email.toLowerCase()) return false;
    if (status       && t.status !== status) return false;
    if (client_name  && !t.client?.toLowerCase().includes(client_name.toLowerCase())) return false;
    if (start_date   && t.date < start_date) return false;
    if (end_date     && t.date > end_date) return false;
    return true;
  });
}

export async function createTask(task) {
  const sheets = client();
  const row = [
    task.id, task.date, task.brand||'', task.client||'', task.task_type||'',
    task.task_description||'', task.qty||'', task.assignee_name||'',
    task.assignee_email||'', task.status||'pending', task.source||'manual',
    task.notes||'', new Date().toISOString(),
  ];
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID, range: `${SHEET_TASKS}!A:M`,
    valueInputOption: 'RAW', requestBody: { values: [row] },
  });
  return rowToTask(row);
}

export async function updateTask(id, updates) {
  const sheets = client();
  const rows = await fetchAllRows(sheets);
  const idx = rows.findIndex((r, i) => i > 0 && r[TC.ID] === id);
  if (idx === -1) throw Object.assign(new Error('Task not found'), { status: 404 });

  const row = [...rows[idx]];
  if (updates.status           != null) row[TC.STATUS]  = updates.status;
  if (updates.task_description != null) row[TC.DESC]    = updates.task_description;
  if (updates.notes            != null) row[TC.NOTES]   = updates.notes;
  if (updates.brand            != null) row[TC.BRAND]   = updates.brand;
  if (updates.client           != null) row[TC.CLIENT]  = updates.client;
  if (updates.task_type        != null) row[TC.TYPE]    = updates.task_type;
  if (updates.qty              != null) row[TC.QTY]     = updates.qty;
  row[TC.UPDATED] = new Date().toISOString();

  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `${SHEET_TASKS}!A${idx + 1}:M${idx + 1}`,
    valueInputOption: 'RAW', requestBody: { values: [row] },
  });
  return rowToTask(row);
}

export async function deleteTask(id) {
  const sheets = client();
  const rows = await fetchAllRows(sheets);
  const idx = rows.findIndex((r, i) => i > 0 && r[TC.ID] === id);
  if (idx === -1) throw Object.assign(new Error('Task not found'), { status: 404 });

  const sheetId = await getSheetId(sheets, SHEET_TASKS);
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SPREADSHEET_ID,
    requestBody: { requests: [{ deleteDimension: { range: { sheetId, dimension: 'ROWS', startIndex: idx, endIndex: idx + 1 } } }] },
  });
}

// ── Members ───────────────────────────────────────────────────────────────────
export async function getMembers() {
  const sheets = client();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID, range: `${SHEET_MEMBERS}!A2:E`,
  });
  return (res.data.values || []).map(row => ({
    id:     row[MC.ID],
    name:   row[MC.NAME],
    email:  row[MC.EMAIL],
    role:   row[MC.ROLE]   || 'member',
    active: row[MC.ACTIVE] !== 'false',
  })).filter(m => m.id && m.email);
}

export async function createMember(member) {
  const sheets = client();
  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID, range: `${SHEET_MEMBERS}!A:E`,
    valueInputOption: 'RAW',
    requestBody: { values: [[member.id, member.name, member.email, member.role || 'member', 'true']] },
  });
  return member;
}

export async function deleteMember(id) {
  const sheets = client();
  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID, range: `${SHEET_MEMBERS}!A:A`,
  });
  const rows = res.data.values || [];
  const idx = rows.findIndex((r, i) => i > 0 && r[0] === id);
  if (idx === -1) throw Object.assign(new Error('Member not found'), { status: 404 });

  const sheetId = await getSheetId(sheets, SHEET_MEMBERS);
  await sheets.spreadsheets.batchUpdate({
    spreadsheetId: SPREADSHEET_ID,
    requestBody: { requests: [{ deleteDimension: { range: { sheetId, dimension: 'ROWS', startIndex: idx, endIndex: idx + 1 } } }] },
  });
}

// ── Analytics ─────────────────────────────────────────────────────────────────
export function computeAnalytics(tasks) {
  const total      = tasks.length;
  const completed  = tasks.filter(t => t.status === 'completed').length;
  const inProgress = tasks.filter(t => t.status === 'in_progress').length;
  const pending    = tasks.filter(t => t.status === 'pending').length;
  const approval   = tasks.filter(t => t.status === 'approval').length;
  const onHold     = tasks.filter(t => t.status === 'on_hold').length;

  const memberMap = {};
  for (const t of tasks) {
    const k = t.assignee_email || 'unknown';
    memberMap[k] ??= { name: t.assignee_name, email: t.assignee_email, count: 0 };
    memberMap[k].count++;
  }
  const byMember = Object.values(memberMap).sort((a, b) => b.count - a.count);
  const avg = byMember.length ? total / byMember.length : 0;

  const brandMap = {};
  for (const t of tasks) {
    const k = t.brand || 'Unknown';
    brandMap[k] ??= { brand: k, count: 0 };
    brandMap[k].count++;
  }

  const dayMap = {};
  for (const t of tasks) {
    const d = t.date?.slice(0, 10) || 'unknown';
    dayMap[d] = (dayMap[d] || 0) + 1;
  }
  const byDay = Object.entries(dayMap).sort(([a],[b]) => a.localeCompare(b)).map(([date, count]) => ({ date, count }));

  const typeMap = {};
  for (const t of tasks) typeMap[t.task_type || 'Other'] = (typeMap[t.task_type || 'Other'] || 0) + 1;

  return {
    total, completed, inProgress, pending, approval, onHold,
    avgPerDay: +(total / (byDay.length || 1)).toFixed(1),
    byMember,
    byBrand:  Object.values(brandMap).sort((a,b) => b.count - a.count),
    byDay,
    byType: typeMap,
    overloaded: byMember.filter(m => m.count >= avg * 2).map(m => m.email),
    idle:       byMember.filter(m => m.count < avg * 0.3).map(m => m.email),
  };
}
