import { NextRequest, NextResponse } from 'next/server';
import { sheets, SHEET_ID } from '@/lib/googleSheets';

export async function GET() {
  try {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SHEET_ID,
      range: 'Bookings!A2:M',
    });
    const rows = res.data.values || [];
    const bookings = rows.map((row) => ({
      passId: row[0],
      timestamp: row[1],
      fullName: row[2],
      phone: row[3],
      discipline: row[4],
      date: row[5],
      timeSlot: row[6],
      packageType: row[7],
      amountPhp: Number(row[8] || 0),
      gcashRef: row[9],
      receiptUrl: row[10],
      status: row[11],
      checkedInAt: row[12] || '',
    }));
    return NextResponse.json({ bookings });
  } catch (error) {
    console.error('GET Bookings Error:', error);
    return NextResponse.json({ error: 'Failed to load bookings' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      fullName,
      phone,
      discipline,
      date,
      timeSlot,
      packageType,
      amountPhp,
      paymentMethod,
      gcashRef,
      receiptUrl,
      isWalkIn,
    } = body;

    if (!fullName || !discipline || !date || !timeSlot) {
      return NextResponse.json({ error: 'Missing required student or schedule fields' }, { status: 400 });
    }

    if (!isWalkIn && (!gcashRef || !receiptUrl)) {
      return NextResponse.json(
        { error: 'GCash 13-digit reference and receipt screenshot are required for online bookings.' },
        { status: 400 }
      );
    }

    const prefix = isWalkIn ? 'CO-WI' : `CO-${new Date().getFullYear()}`;
    const passId = `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
    const nowManila = new Date().toLocaleString('en-PH', { timeZone: 'Asia/Manila' });

    const status = isWalkIn ? 'CHECKED_IN' : 'VERIFIED';
    const checkedInAt = isWalkIn ? nowManila : '';
    const recordedRef = isWalkIn
      ? gcashRef?.trim() || paymentMethod || 'WALKIN_CASH'
      : gcashRef.trim();
    const recordedReceipt = isWalkIn ? receiptUrl || 'N/A (Walk-In)' : receiptUrl;

    await sheets.spreadsheets.values.append({
      spreadsheetId: SHEET_ID,
      range: 'Bookings!A:M',
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[
          passId,
          nowManila,
          fullName.trim(),
          phone?.trim() || '',
          discipline,
          date,
          timeSlot,
          packageType,
          amountPhp,
          recordedRef,
          recordedReceipt,
          status,
          checkedInAt,
        ]],
      },
    });

    return NextResponse.json({
      success: true,
      pass: {
        passId,
        fullName: fullName.trim(),
        discipline,
        date,
        timeSlot,
        packageType,
        amountPhp,
        gcashRef: recordedRef,
        receiptUrl: recordedReceipt,
        status,
        checkedInAt,
      },
    });
  } catch (error) {
    console.error('POST Booking Error:', error);
    return NextResponse.json({ error: 'Google Sheets Error: ' + (error?.message || 'Check Sheet ID, Bookings tab, or Service Account Editor access') }, { status: 500 });
  }
}

