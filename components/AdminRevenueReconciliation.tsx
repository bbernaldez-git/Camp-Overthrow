'use client';

import React, { useMemo, useState } from 'react';
import {
  Banknote,
  Smartphone,
  Wallet,
  Download,
  Calendar,
  TrendingUp,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';

interface BookingRecord {
  passId: string;
  timestamp: string;
  fullName: string;
  phone: string;
  discipline: string;
  date: string;
  timeSlot: string;
  packageType: string;
  amountPhp: number;
  gcashRef: string;
  receiptUrl: string;
  status: string;
  checkedInAt: string;
}

export default function AdminRevenueReconciliation({
  bookings,
}: {
  bookings: BookingRecord[];
}) {
  const todayManila = useMemo(() => {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  }, []);

  const [selectedDate, setSelectedDate] = useState(todayManila);
  const [filterChannel, setFilterChannel] = useState<'ALL' | 'CASH' | 'GCASH'>('ALL');

  const summary = useMemo(() => {
    const daily = bookings.filter(
      (b) => b.date === selectedDate && b.status !== 'CANCELLED'
    );

    let cashTotal = 0;
    let cashCount = 0;
    let gcashOnlineTotal = 0;
    let gcashOnlineCount = 0;
    let gcashWalkInTotal = 0;
    let gcashWalkInCount = 0;
    let freeTrialCount = 0;

    const categorized = daily.map((item) => {
      const amt = Number(item.amountPhp || 0);
      const ref = (item.gcashRef || '').toUpperCase();
      const isWalkIn = item.passId?.startsWith('CO-WI');

      let channel: 'CASH' | 'GCASH_ONLINE' | 'GCASH_WALKIN' | 'FREE_TRIAL' = 'GCASH_ONLINE';

      if (amt === 0) {
        channel = 'FREE_TRIAL';
        freeTrialCount += 1;
      } else if (ref === 'WALKIN_CASH' || ref === 'CASH-FRONTDESK') {
        channel = 'CASH';
        cashTotal += amt;
        cashCount += 1;
      } else if (isWalkIn) {
        channel = 'GCASH_WALKIN';
        gcashWalkInTotal += amt;
        gcashWalkInCount += 1;
      } else {
        channel = 'GCASH_ONLINE';
        gcashOnlineTotal += amt;
        gcashOnlineCount += 1;
      }

      return { ...item, amountPhp: amt, channel };
    });

    const gcashCombinedTotal = gcashOnlineTotal + gcashWalkInTotal;
    const gcashCombinedCount = gcashOnlineCount + gcashWalkInCount;
    const grandTotal = cashTotal + gcashCombinedTotal;

    const filteredTransactions = categorized.filter((t) => {
      if (filterChannel === 'CASH') return t.channel === 'CASH';
      if (filterChannel === 'GCASH')
        return t.channel === 'GCASH_ONLINE' || t.channel === 'GCASH_WALKIN';
      return true;
    });

    return {
      dailyCount: daily.length,
      cashTotal,
      cashCount,
      gcashOnlineTotal,
      gcashOnlineCount,
      gcashWalkInTotal,
      gcashWalkInCount,
      gcashCombinedTotal,
      gcashCombinedCount,
      freeTrialCount,
      grandTotal,
      filteredTransactions,
    };
  }, [bookings, selectedDate, filterChannel]);

  const handleExportCsv = () => {
    const headers = [
      'PassID',
      'Date',
      'TimeSlot',
      'StudentName',
      'Discipline',
      'Package',
      'Channel',
      'AmountPHP',
      'Reference',
      'Status',
    ];
    const rows = summary.filteredTransactions.map((t) => [
      t.passId,
      t.date,
      t.timeSlot,
      `"${t.fullName}"`,
      `"${t.discipline}"`,
      `"${t.packageType}"`,
      t.channel,
      t.amountPhp,
      t.gcashRef,
      t.status,
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `CampOverthrow_Closing_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 md:p-6 space-y-6 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
            End-of-Day Closing & Audit
          </span>
          <h2 className="text-xl font-black text-white flex items-center gap-2 mt-0.5">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            Cash vs. GCash Revenue Reconciliation
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-xs">
            <Calendar className="w-4 h-4 text-zinc-400" />
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-transparent text-white font-bold outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition"
          >
            <Download className="w-3.5 h-3.5 text-amber-400" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-zinc-950 border border-emerald-500/30 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-emerald-400 flex items-center gap-1.5">
              <Banknote className="w-4 h-4" /> Physical Cash Drawer
            </span>
            <span className="text-[11px] bg-emerald-500/15 text-emerald-300 px-2 py-0.5 rounded-full font-semibold">
              {summary.cashCount} walk-ins
            </span>
          </div>
          <p className="text-3xl font-black text-white">
            ₱{summary.cashTotal.toLocaleString()}
          </p>
          <p className="text-[11px] text-zinc-400">
            Expected cash inside front-desk drawer at 9:00 PM closing.
          </p>
        </div>

        <div className="bg-zinc-950 border border-sky-500/30 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-sky-400 flex items-center gap-1.5">
              <Smartphone className="w-4 h-4" /> GCash (ARCHIE B.)
            </span>
            <span className="text-[11px] bg-sky-500/15 text-sky-300 px-2 py-0.5 rounded-full font-semibold">
              {summary.gcashCombinedCount} transfers
            </span>
          </div>
          <p className="text-3xl font-black text-white">
            ₱{summary.gcashCombinedTotal.toLocaleString()}
          </p>
          <p className="text-[11px] text-zinc-400">
            Online: ₱{summary.gcashOnlineTotal.toLocaleString()} ({summary.gcashOnlineCount}) • On-Site: ₱
            {summary.gcashWalkInTotal.toLocaleString()} ({summary.gcashWalkInCount})
          </p>
        </div>

        <div className="bg-gradient-to-br from-zinc-950 to-zinc-900 border border-amber-500/40 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-amber-400 flex items-center gap-1.5">
              <Wallet className="w-4 h-4" /> Gross Daily Collection
            </span>
            <span className="text-[11px] bg-amber-500/15 text-amber-300 px-2 py-0.5 rounded-full font-semibold">
              {summary.dailyCount} students
            </span>
          </div>
          <p className="text-3xl font-black text-amber-400">
            ₱{summary.grandTotal.toLocaleString()}
          </p>
          <p className="text-[11px] text-zinc-400">
            Includes {summary.freeTrialCount} free trial sign-up(s) • Synced with Google Sheets
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex bg-zinc-950 p-1 rounded-xl border border-zinc-800 text-xs font-bold">
            <button
              type="button"
              onClick={() => setFilterChannel('ALL')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filterChannel === 'ALL' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              All ({summary.dailyCount})
            </button>
            <button
              type="button"
              onClick={() => setFilterChannel('CASH')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filterChannel === 'CASH'
                  ? 'bg-emerald-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Cash Only (₱{summary.cashTotal.toLocaleString()})
            </button>
            <button
              type="button"
              onClick={() => setFilterChannel('GCASH')}
              className={`px-3 py-1.5 rounded-lg transition ${
                filterChannel === 'GCASH'
                  ? 'bg-sky-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              GCash Only (₱{summary.gcashCombinedTotal.toLocaleString()})
            </button>
          </div>

          <span className="text-xs text-emerald-400 flex items-center gap-1 font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" /> Ready for 9:00 PM Closing Sign-Off
          </span>
        </div>

        <div className="overflow-x-auto border border-zinc-800 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-zinc-950 text-zinc-400 border-b border-zinc-800">
              <tr>
                <th className="py-2.5 px-3">Pass ID</th>
                <th className="py-2.5 px-3">Student</th>
                <th className="py-2.5 px-3">Class & Slot</th>
                <th className="py-2.5 px-3">Channel</th>
                <th className="py-2.5 px-3">Ref / Receipt</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70 bg-zinc-900/50">
              {summary.filteredTransactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-zinc-500">
                    No recorded transactions for {selectedDate}.
                  </td>
                </tr>
              ) : (
                summary.filteredTransactions.map((t, idx) => (
                  <tr key={idx} className="hover:bg-zinc-800/40">
                    <td className="py-2.5 px-3 font-mono text-zinc-300">{t.passId}</td>
                    <td className="py-2.5 px-3 font-bold text-white">{t.fullName}</td>
                    <td className="py-2.5 px-3 text-zinc-300">
                      {t.discipline} • <span className="text-zinc-400">{t.timeSlot}</span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                          t.channel === 'CASH'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : t.channel === 'FREE_TRIAL'
                            ? 'bg-zinc-700 text-zinc-300'
                            : 'bg-sky-500/20 text-sky-300'
                        }`}
                      >
                        {t.channel.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono text-zinc-300">
                      <div className="flex items-center gap-2">
                        <span>{t.gcashRef}</span>
                        {t.receiptUrl?.startsWith('http') && (
                          <a
                            href={t.receiptUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-sky-400 hover:underline inline-flex items-center gap-0.5"
                          >
                            Receipt <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-black text-white">
                      ₱{t.amountPhp.toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
