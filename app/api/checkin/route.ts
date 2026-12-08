import { NextRequest, NextResponse } from 'next/server';
import { sheets, SHEET_ID } from '@/lib/googleSheets';

export async function POST(req: NextRequest) {
  try {
    const { passId, pin } = await req.json();

    if (pin !== process.env.STAFF_ACCESS_PIN && pin !== process.env.ADMIN_ACCESS_PIN) {
      return NextResponse.json({ error: 'Unauthorized Staff PIN' }, { status: 401 });
    }

    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range: 'Bookings!A2:M',
    });

    const rows = res.data.values || [];
    const rowIndex = rows.findIndex((r) => r[0]?.trim().toUpperCase() === passId?.trim().toUpperCase());

    if (rowIndex === -1) {
      return NextResponse.json({ valid: false, message: 'Pass ID not found in Camp Overthrow records.' }, { status: 404 });
    }

    const record = rows[rowIndex];
    const sheetRowNumber = rowIndex + 2;
    const checkInTime = new Date().toLocaleString('en-PH', { timeZone: 'Asia/Manila' });

    await sheets.spreadsheets.values.update({
      spreadsheetId: SHEET_ID,
      range: `Bookings!L${sheetRowNumber}:M${sheetRowNumber}`,
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [['CHECKED_IN', checkInTime]],
      },
    });

    return NextResponse.json({
      valid: true,
      student: {
        passId: record[0],
        fullName: record[2],
        phone: record[3],
        discipline: record[4],
        date: record[5],
        timeSlot: record[6],
        packageType: record[7],
        amountPhp: record[8],
        gcashRef: record[9],
        receiptUrl: record[10],
        previousStatus: record[11],
        checkedInAt: checkInTime,
      },
    });
  } catch (error) {
    console.error('QR Check-In Error:', error);
    return NextResponse.json({ error: 'Check-in server error' }, { status: 500 });
  }
}
