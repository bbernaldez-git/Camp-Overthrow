import { NextRequest, NextResponse } from 'next/server';
import { sheets, SHEET_ID } from '@/lib/googleSheets';

const DEFAULT_CLASSES = [
  { classId: 'CLS-1', day: 'Tue–Sun', time: '10:00 AM', discipline: 'Kalasag Muay Thai (Morning)', coach: 'Kru Archie Brioso', capacity: 25 },
  { classId: 'CLS-2', day: 'Tue–Sun', time: '4:00 PM', discipline: 'Kamphuis-Fabricio BJJ (Gi)', coach: 'Kru Archie Brioso', capacity: 25 },
  { classId: 'CLS-3', day: 'Tue–Sun', time: '6:00 PM', discipline: 'Kalasag Muay Thai (All Levels)', coach: 'Kru Archie Brioso', capacity: 25 },
  { classId: 'CLS-4', day: 'Tue–Sun', time: '7:30 PM', discipline: 'BJJ No-Gi & MMA Fight Camp', coach: 'Kru Archie Brioso', capacity: 25 },
];

export async function GET() {
  try {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range: 'Schedule!A2:F',
    });
    const rows = res.data.values;
    if (!rows || rows.length === 0) {
      return NextResponse.json({ classes: DEFAULT_CLASSES });
    }
    const classes = rows.map((r) => ({
      classId: r[0],
      day: r[1],
      time: r[2],
      discipline: r[3],
      coach: r[4],
      capacity: Number(r[5] || 25),
    }));
    return NextResponse.json({ classes });
  } catch {
    return NextResponse.json({ classes: DEFAULT_CLASSES });
  }
}

export async function POST(req: NextRequest) {
  try {
    const { pin, day, time, discipline, coach, capacity } = await req.json();
    if (pin !== process.env.ADMIN_ACCESS_PIN) {
      return NextResponse.json({ error: 'Invalid Admin PIN' }, { status: 401 });
    }
    const classId = `CLS-${Date.now().toString().slice(-4)}`;
    await sheets.spreadsheets.values.append({
      spreadsheetId: SHEET_ID,
      range: 'Schedule!A:F',
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[classId, day, time, discipline, coach, capacity]],
      },
    });
    return NextResponse.json({ success: true, classId });
  } catch {
    return NextResponse.json({ error: 'Failed to add class' }, { status: 500 });
  }
}
