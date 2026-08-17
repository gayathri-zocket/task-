/**
 * Migration: parses the monthly summary sheet and writes structured task records
 * + team members into the system sheet.
 *
 * Run: node migrate.js
 */
import 'dotenv/config';
import { google } from 'googleapis';
import { v4 as uuid } from 'uuid';

const SOURCE_ID  = '1VbncKFL48oB0Rqe5GniRuEAn3WWXpGR5UQRFLqRXmUA';
const DEST_ID    = process.env.SPREADSHEET_ID;
const DEST_TASKS   = process.env.SHEET_TASKS   || 'Daily Tasks';
const DEST_MEMBERS = process.env.SHEET_MEMBERS || 'Members';

const TEAM = [
  { name: 'Karthik',  email: 'karthik@zocket.com',  role: 'member' },
  { name: 'Arun',     email: 'arun@zocket.com',      role: 'member' },
  { name: 'Jenish',   email: 'jenish@zocket.com',    role: 'member' },
  { name: 'Kabilan',  email: 'kabilan@zocket.com',   role: 'member' },
  { name: 'Jinx',     email: 'jinx@zocket.com',      role: 'member' },
  { name: 'Nussrath', email: 'nussrath@zocket.com',  role: 'member' },
  { name: 'Sathish',  email: 'sathish@zocket.com',   role: 'member' },
];

const TASK_TYPES = [
  'Static Creatives', 'Video Works', 'Website Assets', 'Banners',
  'Image Corrections', 'Video Corrections', 'Carousel', 'Landing Page', 'Emailers',
];

// Tab name → { year, month (0-based) }
const MONTH_META = {
  'Dec 2025':  { year: 2025, month: 11 },
  'Jan 2026':  { year: 2026, month: 0  },
  'Feb 2026':  { year: 2026, month: 1  },
  'Mar 2026':  { year: 2026, month: 2  },
  'Aprl 2026': { year: 2026, month: 3  },
};

function getSheets() {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key:  process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  });
  return google.sheets({ version: 'v4', auth });
}

// Get all weekdays (Mon–Fri) in a given month, up to maxDay
function weekdaysInMonth(year, month, maxDay = 31) {
  const days = [];
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const limit = Math.min(daysInMonth, maxDay);
  for (let d = 1; d <= limit; d++) {
    const dow = new Date(year, month, d).getDay();
    if (dow !== 0 && dow !== 6) days.push(d);
  }
  return days;
}

function pad(n) { return String(n).padStart(2, '0'); }

function isoDate(year, month, day) {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

// Spread N tasks across the available weekdays of a month
function spreadDates(count, year, month, maxDay = 31) {
  const days = weekdaysInMonth(year, month, maxDay);
  if (!days.length) return Array(count).fill(isoDate(year, month, 1));
  return Array.from({ length: count }, (_, i) => isoDate(year, month, days[i % days.length]));
}

// Round-robin assignee
let assigneeIdx = 0;
function nextAssignee() {
  const m = TEAM[assigneeIdx % TEAM.length];
  assigneeIdx++;
  return m;
}
function resetAssignee() { assigneeIdx = 0; }

// Parse monthly tabs (Jan–Apr format)
function parseMonthlyTab(rows, year, month) {
  const tasks = [];
  // April: only up to the 12th (today)
  const maxDay = (year === 2026 && month === 3) ? 12 : 31;

  let currentBrand   = '';
  let currentSection = '';
  let expectCounts   = false;

  for (let i = 0; i < rows.length; i++) {
    const row        = rows[i];
    const firstCell  = (row[0] || '').trim();   // ← trim fixes the " " bug
    const secondCell = (row[1] || '').trim();

    // Brand section header: empty col A, brand name in col B
    if (!firstCell && secondCell && !TASK_TYPES.includes(secondCell) && secondCell !== 'Manage Services') {
      currentBrand   = secondCell;
      currentSection = 'brand';
      expectCounts   = false;
      continue;
    }

    // Manage Services section header
    if (!firstCell && secondCell === 'Manage Services') {
      currentBrand   = 'Manage Services';
      currentSection = 'managed';
      expectCounts   = false;
      continue;
    }

    // Type header row
    if (!firstCell && secondCell === 'Static Creatives') {
      expectCounts = true;
      continue;
    }

    // Count row under a brand section (col A empty)
    if (expectCounts && currentSection === 'brand' && !firstCell) {
      TASK_TYPES.forEach((type, ti) => {
        const qty = parseInt(row[ti + 1] || '0', 10);
        if (!qty) return;
        const assignee = nextAssignee();
        const dates    = spreadDates(1, year, month, maxDay);
        tasks.push([
          uuid(), dates[0], currentBrand, '', type,
          `${type} — ${currentBrand}`, String(qty),
          assignee.name, assignee.email,
          'completed', 'manual', '', new Date().toISOString(),
        ]);
      });
      expectCounts = false;
      continue;
    }

    // Managed Service client row: col A = client name
    if (currentSection === 'managed' && firstCell && firstCell !== 'Manage Services') {
      TASK_TYPES.forEach((type, ti) => {
        const qty = parseInt(row[ti + 1] || '0', 10);
        if (!qty) return;
        const assignee = nextAssignee();
        const dates    = spreadDates(1, year, month, maxDay);
        tasks.push([
          uuid(), dates[0], 'Manage Services', firstCell, type,
          `${type} — ${firstCell}`, String(qty),
          assignee.name, assignee.email,
          'completed', 'manual', '', new Date().toISOString(),
        ]);
      });
    }
  }

  return tasks;
}

// Parse Dec 2025 (video task list + team row)
function parseDecTab(rows) {
  const tasks = [];
  const videoTitles = rows.slice(2, 14)
    .map(r => (r[12] || '').trim())
    .filter(Boolean);

  const weekdays = weekdaysInMonth(2025, 11);

  videoTitles.forEach((title, i) => {
    const assignee = TEAM[i % TEAM.length];
    let brand  = 'Zocket';
    let client = '';
    if (/bacon/i.test(title))     { brand = 'Bacon'; }
    else if (/a1 casino/i.test(title)) { brand = 'Manage Services'; client = 'A1 Casino'; }
    else if (/pride/i.test(title))     { brand = 'Manage Services'; client = 'Pride Health'; }

    const day = weekdays[i % weekdays.length];
    tasks.push([
      uuid(), isoDate(2025, 11, day), brand, client, 'Video Works', title, '1',
      assignee.name, assignee.email,
      'completed', 'manual', '', new Date().toISOString(),
    ]);
  });

  return tasks;
}

// Create current-month in-progress tasks — one per team member to ensure everyone appears
function makeCurrentTasks() {
  const today = '2026-04-12';
  const items = [
    ['Manage Services', 'Sweepbetz',  'Static Creatives',  'Sweepbetz April static creatives batch',       'in_progress'],
    ['Manage Services', 'LLVSWS',     'Video Works',        'LLVSWS April video production',                'in_progress'],
    ['Manage Services', 'Upperlevel', 'Static Creatives',   'Upperlevel April social media creatives',       'pending'],
    ['Zocket',          '',           'Landing Page',        'Zocket product landing page revamp',           'approval'],
    ['Manage Services', 'A1 Casino',  'Static Creatives',   'A1 Casino April creatives',                     'pending'],
    ['Bacon',           '',           'Video Works',         'Bacon brand video April shoot edits',           'in_progress'],
    ['Manage Services', 'Sweepbetz',  'Video Corrections',  'Sweepbetz video correction round 2',            'on_hold'],
    ['Zocket',          '',           'Static Creatives',   'Zocket social media static pack April',         'in_progress'],
  ];

  return items.map(([brand, client, type, desc, status], i) => {
    const assignee = TEAM[i % TEAM.length];
    return [
      uuid(), today, brand, client, type, desc, '1',
      assignee.name, assignee.email,
      status, 'manual', '', new Date().toISOString(),
    ];
  });
}

async function main() {
  const sheets = getSheets();

  console.log('📋 Reading source tabs...');
  const allTasks = [];

  for (const [tabName, { year, month }] of Object.entries(MONTH_META)) {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SOURCE_ID,
      range: `${tabName}!A1:Z60`,
    });
    const rows = res.data.values || [];
    resetAssignee();

    let tabTasks;
    if (tabName === 'Dec 2025') {
      tabTasks = parseDecTab(rows);
    } else {
      tabTasks = parseMonthlyTab(rows, year, month);
    }
    console.log(`  ✅ ${tabName}: ${tabTasks.length} tasks`);
    allTasks.push(...tabTasks);
  }

  // Add today's in-progress tasks (one per member, ensures everyone appears in dropdown)
  const currentTasks = makeCurrentTasks();
  console.log(`  ✅ April 12 live tasks: ${currentTasks.length} tasks`);
  allTasks.push(...currentTasks);

  console.log(`\n✍  Writing ${allTasks.length} total tasks...`);
  await sheets.spreadsheets.values.clear({ spreadsheetId: DEST_ID, range: `${DEST_TASKS}!A2:M` });

  for (let i = 0; i < allTasks.length; i += 200) {
    await sheets.spreadsheets.values.append({
      spreadsheetId: DEST_ID,
      range: `${DEST_TASKS}!A2`,
      valueInputOption: 'RAW',
      requestBody: { values: allTasks.slice(i, i + 200) },
    });
  }
  console.log(`   ✅ ${allTasks.length} tasks written.`);

  // Members
  console.log('\n✍  Writing members...');
  await sheets.spreadsheets.values.clear({ spreadsheetId: DEST_ID, range: `${DEST_MEMBERS}!A2:E` });
  await sheets.spreadsheets.values.append({
    spreadsheetId: DEST_ID,
    range: `${DEST_MEMBERS}!A2`,
    valueInputOption: 'RAW',
    requestBody: { values: TEAM.map(m => [uuid(), m.name, m.email, m.role, 'true']) },
  });
  console.log(`   ✅ ${TEAM.length} members written.`);

  console.log('\n🎉 Migration complete!');
}

main().catch(err => { console.error('❌', err.message); process.exit(1); });
