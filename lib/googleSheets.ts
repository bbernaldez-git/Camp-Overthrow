import { google } from 'googleapis';

function formatPrivateKey(rawKey?: string): string {
  if (!rawKey) return '';
  return rawKey
    .trim()
    .replace(/^["']|["']$/g, '') // remove wrapping quotes if pasted from .env.local
    .replace(/\\n/g, '\n');       // convert literal \n into real line breaks
}

const auth = new google.auth.GoogleAuth({
  credentials: {
    client_email: process.env.GOOGLE_CLIENT_EMAIL?.trim(),
    private_key: formatPrivateKey(process.env.GOOGLE_PRIVATE_KEY),
  },
  scopes: ['https://googleapis.com'],
});

export const sheets = google.sheets({ version: 'v4', auth });
export const SHEET_ID = process.env.GOOGLE_SHEET_ID!.trim();
