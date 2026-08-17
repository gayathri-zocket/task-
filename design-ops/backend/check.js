import 'dotenv/config';
import { google } from 'googleapis';

const DEST_ID = process.env.SPREADSHEET_ID;
const DEST_TASKS   = process.env.SHEET_TASKS   || 'Daily Tasks';
const DEST_MEMBERS = process.env.SHEET_MEMBERS || 'Members';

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

async function main() {
  const sheets = getSheets();

  // Members
  const mr = await sheets.spreadsheets.values.get({ spreadsheetId: DEST_ID, range: `${DEST_MEMBERS}!A1:E` });
  console.log('\n=== MEMBERS ===');
  (mr.data.values || []).forEach((r, i) => console.log(`R${i+1}: ${JSON.stringify(r)}`));

  // Tasks - show unique assignees + counts
  const tr = await sheets.spreadsheets.values.get({ spreadsheetId: DEST_ID, range: `${DEST_TASKS}!A1:M` });
  const rows = tr.data.values || [];
  console.log(`\n=== TASKS: ${rows.length - 1} rows ===`);
  console.log('Headers:', JSON.stringify(rows[0]));

  const assigneeCounts = {};
  const brandCounts = {};
  const clientCounts = {};
  rows.slice(1).forEach(r => {
    const name  = r[7] || '(blank)';
    const brand = r[2] || '(blank)';
    const client = r[3] || '(blank)';
    assigneeCounts[name]   = (assigneeCounts[name]   || 0) + 1;
    brandCounts[brand]     = (brandCounts[brand]     || 0) + 1;
    clientCounts[client]   = (clientCounts[client]   || 0) + 1;
  });

  console.log('\nAssignees:', JSON.stringify(assigneeCounts, null, 2));
  console.log('\nBrands:', JSON.stringify(brandCounts, null, 2));
  console.log('\nClients:', JSON.stringify(clientCounts, null, 2));
}

main().catch(e => { console.error(e.message); process.exit(1); });
