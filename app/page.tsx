'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import StaffQrScanner from '@/components/StaffQrScanner';
import StaffWalkInForm from '@/components/StaffWalkInForm';
import AdminRevenueReconciliation from '@/components/AdminRevenueReconciliation';
import {
  Upload,
  CheckCircle2,
  QrCode,
  Shield,
  Users,
  Plus,
  Copy,
  UserPlus,
  Camera,
  AlertTriangle,
} from 'lucide-react';

const DISCIPLINES = [
  {
    id: 'muay-thai',
    name: 'Kalasag Muay Thai',
    subtitle: 'All Levels • Kru Archie Brioso',
    image: 'https://images.unsplash.com/photo-1599058917212-d750089bc07e?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'bjj-gi',
    name: 'Kamphuis-Fabricio BJJ (Gi)',
    subtitle: 'Fundamentals & Competition • Kru Archie Brioso',
    image: 'https://images.unsplash.com/photo-1555597673-b21d5c935865?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'bjj-nogi',
    name: 'BJJ No-Gi & Submission Grappling',
    subtitle: 'Takedowns & Mat Control',
    image: 'https://images.unsplash.com/photo-1517438476312-10d79c077509?auto=format&fit=crop&w=900&q=80',
  },
  {
    id: 'mma-camp',
    name: 'MMA & Fight Camp Prep',
    subtitle: 'Striking, Clinch & Sparring',
    image: 'https://images.unsplash.com/photo-1549719386-74dfcbf7dbed?auto=format&fit=crop&w=900&q=80',
  },
];

const PACKAGES = [
  { id: 'dropin', name: 'Drop-In Session', price: 250 },
  { id: 'pass12', name: '12-Session Pass', price: 2200 },
  { id: 'monthly', name: 'Monthly Unlimited', price: 2800 },
];

const TIME_SLOTS = ['10:00 AM', '4:00 PM', '6:00 PM', '7:30 PM'];
const DEFAULT_MAX_CAPACITY = 25;

export default function CampOverthrowApp() {
  const [activeTab, setActiveTab] = useState<'member' | 'staff' | 'admin'>('member');
  const [staffSubTab, setStaffSubTab] = useState<'scanner' | 'walkin'>('scanner');
  const [pinInput, setPinInput] = useState('');
  const [unlockedRole, setUnlockedRole] = useState<'none' | 'staff' | 'admin'>('none');

  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [date, setDate] = useState(todayStr);
  const [timeSlot, setTimeSlot] = useState('6:00 PM');

  const [selectedDiscipline, setSelectedDiscipline] = useState(DISCIPLINES[0].name);
  const [selectedPackage, setSelectedPackage] = useState(PACKAGES[0]);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gcashRef, setGcashRef] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [issuedPass, setIssuedPass] = useState<any>(null);

  const [bookings, setBookings] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [newClass, setNewClass] = useState({
    day: 'Tue–Sun',
    time: '5:00 PM',
    discipline: 'Kids Muay Thai & BJJ',
    coach: 'Kru Archie Brioso',
    capacity: 25,
  });

  const fetchAllData = async () => {
    try {
      const [bRes, sRes] = await Promise.all([fetch('/api/bookings'), fetch('/api/schedule')]);
      const bData = await bRes.json();
      const sData = await sRes.json();
      if (bData.bookings) setBookings([...bData.bookings].reverse());
      if (sData.classes) setClasses(sData.classes);
    } catch (err) {
      console.error('Error syncing Google Sheets data:', err);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  const slotCapacityInfo = useMemo(() => {
    const matchingClass = classes.find((c) => c.time === timeSlot);
    const maxCap = matchingClass ? Number(matchingClass.capacity) : DEFAULT_MAX_CAPACITY;

    const slotBookings = bookings.filter(
      (b) => b.date === date && b.timeSlot === timeSlot && b.status !== 'CANCELLED'
    );
    const filled = slotBookings.length;
    const remaining = Math.max(0, maxCap - filled);

    return {
      filled,
      maxCap,
      remaining,
      isFull: remaining === 0,
      slotBookings,
    };
  }, [bookings, classes, date, timeSlot]);

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET!);

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME}/image/upload`,
        { method: 'POST', body: formData }
      );
      const data = await res.json();
      if (data.secure_url) {
        setReceiptUrl(data.secure_url);
      } else {
        alert('Upload failed. Verify your Cloudinary unsigned upload preset.');
      }
    } catch {
      alert('Network error uploading receipt.');
    } finally {
      setUploading(false);
    }
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (slotCapacityInfo.isFull) {
      alert('This time slot has reached maximum mat capacity. Please select another slot.');
      return;
    }
    if (!receiptUrl) {
      alert('Please upload your GCash receipt screenshot first.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          phone,
          discipline: selectedDiscipline,
          date,
          timeSlot,
          packageType: selectedPackage.name,
          amountPhp: selectedPackage.price,
          paymentMethod: 'ONLINE_GCASH',
          gcashRef,
          receiptUrl,
          isWalkIn: false,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setIssuedPass(data.pass);
        fetchAllData();
      } else {
        alert(data.error || 'Booking failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/schedule', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newClass, pin: pinInput }),
    });
    if (res.ok) {
      alert('Class added to Google Sheets timetable!');
      fetchAllData();
    } else {
      alert('Invalid Admin PIN');
    }
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      <header className="sticky top-0 z-40 bg-zinc-950/95 backdrop-blur border-b border-zinc-800">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg font-black tracking-tight text-white uppercase">
              Camp Overthrow
            </h1>
            <p className="text-[11px] text-zinc-400">
              Kalasag Muay Thai & Kamphuis-Fabricio Bulacan BJJ • SJDM, Bulacan
            </p>
          </div>

          <div
            className={`px-3 py-1.5 rounded-full border text-xs font-bold flex items-center gap-2 ${
              slotCapacityInfo.isFull
                ? 'bg-red-500/15 border-red-500/40 text-red-400'
                : slotCapacityInfo.remaining <= 5
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
            }`}
          >
            <span className="h-2 w-2 rounded-full bg-current animate-pulse" />
            <span>
              {timeSlot} Mat: {slotCapacityInfo.filled}/{slotCapacityInfo.maxCap} Filled (
              {slotCapacityInfo.remaining} Left)
            </span>
          </div>

          <nav className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800 text-xs font-bold">
            <button
              onClick={() => setActiveTab('member')}
              className={`px-3.5 py-2 rounded-lg transition ${
                activeTab === 'member' ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Member Booking
            </button>
            <button
              onClick={() => setActiveTab('staff')}
              className={`px-3.5 py-2 rounded-lg transition ${
                activeTab === 'staff' ? 'bg-amber-500 text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Staff Front-Desk
            </button>
            <button
              onClick={() => setActiveTab('admin')}
              className={`px-3.5 py-2 rounded-lg transition ${
                activeTab === 'admin' ? 'bg-zinc-100 text-black' : 'text-zinc-400 hover:text-white'
              }`}
            >
              Admin
            </button>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {activeTab === 'member' && (
          <div className="space-y-8">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6 md:p-8">
              <div className="max-w-2xl space-y-2.5">
                <span className="inline-block bg-red-600/20 border border-red-500/40 text-red-400 text-xs font-bold px-3 py-1 rounded-full">
                  3rd Flr, Bello Bldg, Brgy. Francisco Homes, Narra, SJDM, Bulacan
                </span>
                <h2 className="text-3xl md:text-4xl font-black text-white leading-tight">
                  Reserve Your Mat Spot Online
                </h2>
                <p className="text-sm text-zinc-300">
                  Led by Kru Archie Brioso (Khan Level 12 Muay Thai Kru & BJJ Brown Belt). Book your session, upload your GCash receipt, and scan your QR Mat Pass at the door.
                </p>
              </div>
            </div>

            <section>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400 mb-3">
                1. Choose Discipline
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {DISCIPLINES.map((item) => {
                  const active = selectedDiscipline === item.name;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setSelectedDiscipline(item.name)}
                      className={`text-left rounded-2xl overflow-hidden border transition ${
                        active
                          ? 'border-amber-500 ring-2 ring-amber-500/40 bg-zinc-900'
                          : 'border-zinc-800 bg-zinc-900/60 hover:border-zinc-700'
                      }`}
                    >
                      <img src={item.image} alt={item.name} className="h-32 w-full object-cover" />
                      <div className="p-3.5">
                        <p className="font-bold text-white text-sm">{item.name}</p>
                        <p className="text-xs text-zinc-400 mt-0.5">{item.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleBookingSubmit}
                className="lg:col-span-7 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 md:p-6 space-y-5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-black text-white uppercase tracking-wide">
                    2. Schedule & GCash Checkout
                  </h3>
                  <span className="text-xs font-bold text-emerald-400">
                    {slotCapacityInfo.remaining} mat spots left
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Training Date</label>
                    <input
                      type="date"
                      required
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-zinc-400 mb-1">Time Slot</label>
                    <select
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {slotCapacityInfo.isFull && (
                  <div className="bg-red-500/15 border border-red-500/40 rounded-xl p-3 flex items-center gap-2 text-xs text-red-300 font-semibold">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    This session is currently full ({slotCapacityInfo.maxCap}/{slotCapacityInfo.maxCap}). Please choose another time slot or date.
                  </div>
                )}

                <div>
                  <label className="block text-xs text-zinc-400 mb-1.5">Pass Tier</label>
                  <div className="grid grid-cols-3 gap-2.5">
                    {PACKAGES.map((pkg) => (
                      <button
                        type="button"
                        key={pkg.id}
                        onClick={() => setSelectedPackage(pkg)}
                        className={`p-3 rounded-xl border text-left transition ${
                          selectedPackage.id === pkg.id
                            ? 'border-red-500 bg-red-600/10'
                            : 'border-zinc-800 bg-zinc-950'
                        }`}
                      >
                        <p className="text-xs font-bold text-white">{pkg.name}</p>
                        <p className="text-sm font-black text-amber-400 mt-1">₱{pkg.price}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Full Name (e.g. Juan Dela Cruz)"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Mobile Number (09XX...)"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white"
                  />
                </div>

                <div className="bg-sky-950/40 border border-sky-500/40 rounded-xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold uppercase text-sky-400">
                      GCash Express Send
                    </span>
                    <span className="text-sm font-black text-white">
                      Total: ₱{selectedPackage.price}.00
                    </span>
                  </div>
                  <div className="flex items-center justify-between bg-zinc-950/80 px-3 py-2 rounded-lg text-xs">
                    <div>
                      <p className="text-zinc-400">
                        Account: <strong className="text-white">ARCHIE B.</strong>
                      </p>
                      <p className="font-mono text-sky-300 text-sm font-bold">+63 915 272 1900</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard.writeText('09152721900')}
                      className="flex items-center gap-1 bg-sky-600 hover:bg-sky-500 text-white px-2.5 py-1.5 rounded-lg font-bold"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </button>
                  </div>

                  <input
                    type="text"
                    required
                    placeholder="Enter GCash 13-Digit Reference Number"
                    value={gcashRef}
                    onChange={(e) => setGcashRef(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono"
                  />

                  <label className="flex flex-col items-center justify-center border-2 border-dashed border-zinc-700 hover:border-sky-400 rounded-xl p-4 cursor-pointer bg-zinc-950/60 transition">
                    <Upload className="w-5 h-5 text-sky-400 mb-1" />
                    <span className="text-xs font-semibold text-zinc-300">
                      {uploading
                        ? 'Uploading GCash Receipt...'
                        : receiptUrl
                        ? '✓ GCash Receipt Uploaded'
                        : 'Tap to Upload GCash Receipt Screenshot'}
                    </span>
                    <input type="file" accept="image/*" onChange={handleReceiptUpload} className="hidden" />
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={submitting || uploading || slotCapacityInfo.isFull}
                  className="w-full py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-amber-500 disabled:opacity-50 text-white font-black uppercase tracking-wider text-sm shadow-lg"
                >
                  {submitting ? 'Generating Mat Pass...' : 'Submit & Get QR Mat Pass'}
                </button>
              </form>

              <div className="lg:col-span-5">
                {issuedPass ? (
                  <div className="bg-zinc-900 border-2 border-amber-500 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
                    <span className="inline-flex items-center gap-1.5 bg-emerald-500/20 text-emerald-400 text-xs font-extrabold px-3 py-1 rounded-full">
                      <CheckCircle2 className="w-4 h-4" /> MAT PASS CONFIRMED
                    </span>
                    <h4 className="text-xl font-black text-white">{issuedPass.fullName}</h4>
                    <p className="text-xs text-amber-400 font-bold uppercase">{issuedPass.discipline}</p>

                    <div className="bg-white p-4 rounded-2xl inline-block mx-auto">
                      <QRCodeSVG value={issuedPass.passId} size={190} />
                    </div>

                    <p className="font-mono text-sm font-bold text-zinc-200">{issuedPass.passId}</p>
                    <p className="text-xs text-zinc-400">
                      {issuedPass.date} • {issuedPass.timeSlot} ({issuedPass.packageType})
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      Screenshot this QR pass and show it at the Camp Overthrow mat entrance.
                    </p>
                  </div>
                ) : (
                  <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 h-full flex flex-col items-center justify-center text-center text-zinc-400">
                    <QrCode className="w-12 h-12 text-zinc-600 mb-3" />
                    <p className="font-bold text-white text-sm">Digital Mat Pass Preview</p>
                    <p className="text-xs max-w-xs mt-1">
                      Complete your booking and upload your GCash receipt to receive your scannable QR pass.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'staff' && (
          <div className="space-y-6">
            {unlockedRole === 'none' ? (
              <div className="max-w-sm mx-auto bg-zinc-900 border border-zinc-800 rounded-2xl p-6 text-center space-y-4">
                <Shield className="w-10 h-10 text-amber-500 mx-auto" />
                <h2 className="font-black text-lg text-white">Staff Front-Desk Access</h2>
                <input
                  type="password"
                  placeholder="Enter Staff PIN (default: 1234)"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-center text-white tracking-widest"
                />
                <button
                  onClick={() => setUnlockedRole('staff')}
                  className="w-full py-2.5 rounded-xl bg-amber-500 text-black font-extrabold text-sm"
                >
                  Unlock Front-Desk Portal
                </button>
              </div>
            ) : (
              <>
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex bg-zinc-950 p-1 rounded-xl border border-zinc-800 text-xs font-bold">
                    <button
                      onClick={() => setStaffSubTab('scanner')}
                      className={`flex items-center gap-1.5 px-4 py-2 rounded-lg transition ${
                        staffSubTab === 'scanner'
                          ? 'bg-amber-500 text-black'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <Camera className="w-4 h-4" /> Live QR Scanner
                    </button>
                    <button
                      onClick={() => setStaffSubTab('walkin')}
                      className={`flex items-center gap-1.5 px-4 py-2 rounded-lg transition ${
                        staffSubTab === 'walkin'
                          ? 'bg-emerald-500 text-black'
                          : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <UserPlus className="w-4 h-4" /> + Walk-In Check-In
                    </button>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-zinc-400">Active Slot:</span>
                    <input
                      type="date"
                      value={date}
                      onChange={(e) => setDate(e.target.value)}
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-white"
                    />
                    <select
                      value={timeSlot}
                      onChange={(e) => setTimeSlot(e.target.value)}
                      className="bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-white font-bold"
                    >
                      {TIME_SLOTS.map((slot) => (
                        <option key={slot} value={slot}>
                          {slot}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {staffSubTab === 'scanner' ? (
                  <StaffQrScanner staffPin={pinInput} />
                ) : (
                  <StaffWalkInForm
                    defaultDate={date}
                    defaultTimeSlot={timeSlot}
                    onSuccess={fetchAllData}
                  />
                )}

                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h3 className="font-bold text-white text-sm uppercase flex items-center gap-2">
                      <Users className="w-4 h-4 text-amber-400" />
                      Mat Roster ({date} • {timeSlot}) — {slotCapacityInfo.filled}/
                      {slotCapacityInfo.maxCap} Filled
                    </h3>
                    <button
                      onClick={fetchAllData}
                      className="text-xs text-amber-400 hover:underline font-semibold"
                    >
                      Refresh Sheet
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="text-zinc-400 border-b border-zinc-800">
                        <tr>
                          <th className="py-2">Pass ID</th>
                          <th className="py-2">Student</th>
                          <th className="py-2">Discipline</th>
                          <th className="py-2">Package</th>
                          <th className="py-2">Payment / Ref</th>
                          <th className="py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-zinc-800/60">
                        {slotCapacityInfo.slotBookings.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="py-6 text-center text-zinc-500">
                              No students booked or checked in for {date} at {timeSlot} yet.
                            </td>
                          </tr>
                        ) : (
                          slotCapacityInfo.slotBookings.map((b, i) => (
                            <tr key={i}>
                              <td className="py-2.5 font-mono text-zinc-300">{b.passId}</td>
                              <td className="py-2.5 font-bold text-white">{b.fullName}</td>
                              <td className="py-2.5 text-zinc-300">{b.discipline}</td>
                              <td className="py-2.5 text-zinc-300">
                                {b.packageType} (₱{b.amountPhp})
                              </td>
                              <td className="py-2.5 font-mono text-sky-400">{b.gcashRef}</td>
                              <td className="py-2.5">
                                <span
                                  className={`px-2 py-0.5 rounded-full font-bold ${
                                    b.status === 'CHECKED_IN'
                                      ? 'bg-emerald-500/20 text-emerald-400'
                                      : 'bg-amber-500/20 text-amber-300'
                                  }`}
                                >
                                  {b.status}
                                </span>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        {activeTab === 'admin' && (
          <div className="space-y-6">
            <AdminRevenueReconciliation bookings={bookings} />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form
                onSubmit={handleAddSchedule}
                className="lg:col-span-5 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4"
              >
                <h3 className="font-black text-white uppercase text-sm flex items-center gap-2">
                  <Plus className="w-4 h-4 text-red-500" /> Add Class to Timetable
                </h3>
                <input
                  type="password"
                  required
                  placeholder="Admin PIN (default: 9999)"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  placeholder="Days (e.g. Tue–Sun)"
                  value={newClass.day}
                  onChange={(e) => setNewClass({ ...newClass, day: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  placeholder="Time (e.g. 6:00 PM)"
                  value={newClass.time}
                  onChange={(e) => setNewClass({ ...newClass, time: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  placeholder="Discipline"
                  value={newClass.discipline}
                  onChange={(e) => setNewClass({ ...newClass, discipline: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                />
                <input
                  type="text"
                  placeholder="Coach Name"
                  value={newClass.coach}
                  onChange={(e) => setNewClass({ ...newClass, coach: e.target.value })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                />
                <input
                  type="number"
                  placeholder="Max Mat Capacity"
                  value={newClass.capacity}
                  onChange={(e) => setNewClass({ ...newClass, capacity: Number(e.target.value) })}
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-sm"
                >
                  Save Class to Google Sheets
                </button>
              </form>

              <div className="lg:col-span-7 bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
                <h3 className="font-black text-white uppercase text-sm mb-4">Active Gym Timetable</h3>
                <div className="space-y-2.5">
                  {classes.map((c, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 text-xs"
                    >
                      <div>
                        <p className="font-bold text-white text-sm">{c.discipline}</p>
                        <p className="text-zinc-400">
                          {c.day} • {c.time} • Coach: {c.coach}
                        </p>
                      </div>
                      <span className="bg-zinc-800 text-amber-400 font-bold px-2.5 py-1 rounded-lg">
                        Max {c.capacity}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
