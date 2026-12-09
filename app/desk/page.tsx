'use client';
import React, { useState, useEffect, useMemo } from 'react';
import StaffQrScanner from '@/components/StaffQrScanner';
import StaffWalkInForm from '@/components/StaffWalkInForm';
import AdminRevenueReconciliation from '@/components/AdminRevenueReconciliation';
import { Shield, Users, Plus, UserPlus, Camera, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

const TIME_SLOTS = [
  '10:00 AM (Sat/Sun BJJ)',
  '10:00 AM – 4:00 PM (1-on-1 Private)',
  '5:00 PM (Tue/Thu/Wknd Muay Thai)',
  '6:00 PM (Wed/Fri Muay Thai)',
  '7:00 PM (Tue/Thu Gi • Wed/Fri No-Gi)',
];
const DEFAULT_MAX_CAPACITY = 25;

export default function CampOverthrowDesk() {
  const [activeMode, setActiveMode] = useState<'staff' | 'admin'>('staff');
  const [staffSubTab, setStaffSubTab] = useState<'scanner' | 'walkin'>('scanner');
  const [pinInput, setPinInput] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [date, setDate] = useState(todayStr);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[2]);
  const [bookings, setBookings] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [newClass, setNewClass] = useState({ day: 'Tue–Sun', time: '5:00 PM', discipline: 'Muay Thai Group Training', coach: 'Kru Archie Brioso', capacity: 25 });

  const fetchAllData = async () => {
    try {
      const [bRes, sRes] = await Promise.all([fetch('/api/bookings'), fetch('/api/schedule')]);
      const bData = await bRes.json();
      const sData = await sRes.json();
      if (bData.bookings) setBookings([...bData.bookings].reverse());
      if (sData.classes) setClasses(sData.classes);
    } catch (err) { console.error('Sync error:', err); }
  };

  useEffect(() => { fetchAllData(); }, []);

  const slotCapacityInfo = useMemo(() => {
    const slotBookings = bookings.filter((b) => b.date === date && b.timeSlot === timeSlot && b.status !== 'CANCELLED');
    const filled = slotBookings.length;
    const remaining = Math.max(0, DEFAULT_MAX_CAPACITY - filled);
    return { filled, maxCap: DEFAULT_MAX_CAPACITY, remaining, slotBookings };
  }, [bookings, date, timeSlot]);

  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/schedule', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newClass, pin: pinInput }),
    });
    if (res.ok) { alert('Class added to Google Sheets!'); fetchAllData(); }
    else alert('Invalid Admin PIN');
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      <header className="sticky top-0 z-40 bg-zinc-950/95 backdrop-blur border-b border-zinc-800">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="p-2 rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:text-white">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-lg font-black tracking-wide text-white uppercase">Camp Overthrow • Operations Desk</h1>
              <p className="text-[11px] text-zinc-400">Front-Desk Check-In &amp; Admin Closing Portal</p>
            </div>
          </div>
          {unlocked && (
            <nav className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800 text-xs font-bold">
              <button onClick={() => setActiveMode('staff')} className={`px-3.5 py-2 rounded-lg ${activeMode === 'staff' ? 'bg-amber-500 text-black' : 'text-zinc-400'}`}>Staff Front-Desk</button>
              <button onClick={() => setActiveMode('admin')} className={`px-3.5 py-2 rounded-lg ${activeMode === 'admin' ? 'bg-zinc-100 text-black' : 'text-zinc-400'}`}>Admin Closing</button>
            </nav>
          )}
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-6">
        {!unlocked ? (
          <div className="max-w-sm mx-auto mt-10 bg-zinc-900 border border-zinc-800 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <Shield className="w-10 h-10 text-amber-500 mx-auto" />
            <h2 className="font-black text-lg text-white uppercase">Staff &amp; Admin Access</h2>
            <p className="text-xs text-zinc-400">Enter your Staff PIN (1234) or Admin PIN (9999) to unlock operations.</p>
            <input type="password" placeholder="Enter PIN" value={pinInput} onChange={(e) => setPinInput(e.target.value)} className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-center text-white tracking-widest" />
            <button onClick={() => { if (pinInput.trim()) setUnlocked(true); }} className="w-full py-3 rounded-xl bg-amber-500 text-black font-extrabold text-sm uppercase">Unlock Operations Desk</button>
          </div>
        ) : activeMode === 'staff' ? (
          <div className="space-y-6">
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div className="flex bg-zinc-950 p-1 rounded-xl border border-zinc-800 text-xs font-bold">
                <button onClick={() => setStaffSubTab('scanner')} className={`flex items-center gap-1.5 px-4 py-2 rounded-lg ${staffSubTab === 'scanner' ? 'bg-amber-500 text-black' : 'text-zinc-400'}`}><Camera className="w-4 h-4" /> Live QR Scanner</button>
                <button onClick={() => setStaffSubTab('walkin')} className={`flex items-center gap-1.5 px-4 py-2 rounded-lg ${staffSubTab === 'walkin' ? 'bg-emerald-500 text-black' : 'text-zinc-400'}`}><UserPlus className="w-4 h-4" /> + Walk-In Check-In</button>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-white" />
                <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} className="bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-white font-bold">
                  {TIME_SLOTS.map((slot) => (<option key={slot} value={slot}>{slot}</option>))}
                </select>
              </div>
            </div>
            {staffSubTab === 'scanner' ? <StaffQrScanner staffPin={pinInput} /> : <StaffWalkInForm defaultDate={date} defaultTimeSlot={timeSlot} onSuccess={fetchAllData} />}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-white text-sm uppercase flex items-center gap-2"><Users className="w-4 h-4 text-amber-400" /> Mat Roster ({date} • {timeSlot}) — {slotCapacityInfo.filled}/{slotCapacityInfo.maxCap}</h3>
                <button onClick={fetchAllData} className="text-xs text-amber-400 font-semibold">Refresh Sheet</button>
              </div>
              <div className="divide-y divide-zinc-800 text-xs">
                {slotCapacityInfo.slotBookings.map((b, i) => (
                  <div key={i} className="grid grid-cols-5 gap-2 py-2.5">
                    <span className="font-mono text-zinc-300">{b.passId}</span>
                    <span className="font-bold text-white">{b.fullName}</span>
                    <span className="text-zinc-300">{b.discipline}</span>
                    <span className="font-mono text-sky-400">{b.gcashRef}</span>
                    <span className="font-bold text-emerald-400">{b.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <AdminRevenueReconciliation bookings={bookings} />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form onSubmit={handleAddSchedule} className="lg:col-span-5 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
                <h3 className="font-black text-white uppercase text-sm flex items-center gap-2"><Plus className="w-4 h-4 text-red-500" /> Add Class to Timetable</h3>
                <input type="text" placeholder="Days" value={newClass.day} onChange={(e) => setNewClass({ ...newClass, day: e.target.value })} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white" />
                <input type="text" placeholder="Time" value={newClass.time} onChange={(e) => setNewClass({ ...newClass, time: e.target.value })} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white" />
                <input type="text" placeholder="Discipline" value={newClass.discipline} onChange={(e) => setNewClass({ ...newClass, discipline: e.target.value })} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white" />
                <input type="text" placeholder="Coach" value={newClass.coach} onChange={(e) => setNewClass({ ...newClass, coach: e.target.value })} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white" />
                <input type="number" placeholder="Capacity" value={newClass.capacity} onChange={(e) => setNewClass({ ...newClass, capacity: Number(e.target.value) })} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white" />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-red-600 text-white font-bold text-sm">Save Class to Google Sheets</button>
              </form>
              {React.createElement(
                'div',
                { className: 'lg:col-span-7 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-2.5' },
                React.createElement('h3', { className: 'font-black text-white uppercase text-sm mb-2' }, 'Active Gym Timetable'),
                classes.map((c, idx) =>
                  React.createElement(
                    'div',
                    { key: idx, className: 'flex items-center justify-between bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 text-xs' },
                    React.createElement(
                      'div',
                      null,
                      React.createElement('p', { className: 'font-bold text-white text-sm' }, c.discipline),
                      React.createElement('p', { className: 'text-zinc-400' }, `${c.day} • ${c.time} • Coach: ${c.coach}`)
                    ),
                    React.createElement('span', { className: 'bg-zinc-800 text-amber-400 font-bold px-2.5 py-1 rounded-lg' }, `Max ${c.capacity}`)
                  )
                )
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
