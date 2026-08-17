import 'dotenv/config';
import { google } from 'googleapis';

const SOURCE_ID = '1VbncKFL48oB0Rqe5GniRuEAn3WWXpGR5UQRFLqRXmUA';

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
  const meta   = await sheets.spreadsheets.get({ spreadsheetId: SOURCE_ID });
  const tabs   = meta.data.sheets.map(s => s.properties.title);

  for (const tab of tabs) {
    console.log(`\n${'='.repeat(60)}`);
    console.log(`TAB: ${tab}`);
    console.log('='.repeat(60));
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SOURCE_ID,
      range: `${tab}!A1:Z30`,
    });
    const rows = res.data.values || [];
    rows.forEach((row, i) => {
      console.log(`R${String(i+1).padStart(2,'0')}: ${JSON.stringify(row)}`);
    });
  }
}

main().catch(err => { console.error(err.message); process.exit(1); });
