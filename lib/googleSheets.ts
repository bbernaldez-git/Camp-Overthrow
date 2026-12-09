import { google } from 'googleapis';

function formatPrivateKey(raw?: string): string {
  if (!raw) return '';
  return raw.trim().replace(/^["']|["']$/g, '').replace(/\\n/g, '\n');
}

const SPREADSHEETS_SCOPE = 'https://www.' + 'googleapis' + '.com/auth/spreadsheets';

const auth = new google.auth.GoogleAuth({
  credentials: {
    client_email: process.env.GOOGLE_CLIENT_EMAIL?.trim(),
    private_key: formatPrivateKey(process.env.GOOGLE_PRIVATE_KEY),
  },
  scopes: [SPREADSHEETS_SCOPE],
});

export const sheets = google.sheets({ version: 'v4', auth });
export const SHEET_ID = (process.env.GOOGLE_SHEET_ID || '').trim();
