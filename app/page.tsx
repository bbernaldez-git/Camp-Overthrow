'use client';
import React, { useState, useEffect, useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import StaffQrScanner from '@/components/StaffQrScanner';
import StaffWalkInForm from '@/components/StaffWalkInForm';
import AdminRevenueReconciliation from '@/components/AdminRevenueReconciliation';
import { Upload, CheckCircle2, QrCode, Shield, Users, Plus, Copy, UserPlus, Camera, MapPin, Clock } from 'lucide-react';

const DISCIPLINES = [
  { id: 'muay-thai', name: 'Muay Thai Group Training', tag: 'Tue/Thu 5PM • Wed/Fri 6PM • Wknd 5PM', subtitle: 'Striking, Clinch & Conditioning • Kru Archie Brioso', image: '/images/muay-thai.jpg' },
  { id: 'bjj-gi', name: 'Jiu-Jitsu Group (Gi)', tag: 'Tue & Thu 7PM • Sat 10AM', subtitle: 'Kamphuis-Fabricio Bulacan BJJ • Kimono', image: '/images/bjj-gi.jpg' },
  { id: 'bjj-nogi', name: 'Jiu-Jitsu Group (No-Gi)', tag: 'Wed & Fri 7PM • Sun 10AM', subtitle: 'Submission Grappling & Takedowns', image: '/images/bjj-nogi.jpg' },
  { id: 'private-kali', name: '1-on-1 Private & Kali', tag: 'Tue–Sun • 10:00 AM – 4:00 PM', subtitle: 'Muay Thai, BJJ 1-on-1 (1–1.5 hrs) & Filipino Kali', image: '/images/mma-camp.jpg' },
];
const RATE_OPTIONS = [
  { id: 'grp-mem', name: 'Group Class (Member)', price: 300, note: 'Regular Member Rate' },
  { id: 'grp-non', name: 'Group Class (Non-Member)', price: 400, note: 'Walk-In / Non-Member' },
  { id: 'teens', name: 'Teens Group Rate', price: 250, note: 'Youth / Teens' },
  { id: 'kids', name: 'Kids Group Rate', price: 200, note: 'Kids Program' },
  { id: 'kali-mem', name: 'Kali (Member / Non-Mem)', price: 300, note: '₱300 Mem • ₱350 Non-Mem' },
  { id: '1on1-mt-mem', name: '1-on-1 Muay Thai (Member)', price: 400, note: '1–1.5 Hr • ₱500 Non-Mem' },
  { id: '1on1-bjj-mem', name: '1-on-1 Jiu-Jitsu (Member)', price: 450, note: '1–1.5 Hr • ₱550 Non-Mem' },
  { id: 'promo-wk', name: 'Weekly Promo (3+1 Sessions)', price: 900, note: 'Members Promo • 4 Sessions' },
  { id: 'promo-bi', name: 'Bi-Weekly Promo (5+1)', price: 1500, note: 'Members Promo • 6 Sessions' },
  { id: 'promo-mo', name: 'Monthly Promo (12+1)', price: 3000, note: 'Members Promo • 13 Sessions' },
  { id: 'annual-mem', name: '1-Year Membership Fee', price: 1500, note: 'Unlocks Member Rates & Promos' },
];
const TIME_SLOTS = [
  '10:00 AM (Sat/Sun BJJ)',
  '10:00 AM – 4:00 PM (1-on-1 Private)',
  '5:00 PM (Tue/Thu/Wknd Muay Thai)',
  '6:00 PM (Wed/Fri Muay Thai)',
  '7:00 PM (Tue/Thu Gi • Wed/Fri No-Gi)',
];
const DEFAULT_MAX_CAPACITY = 25;
export default function CampOverthrowApp() {
  const [activeTab, setActiveTab] = useState<'member' | 'staff' | 'admin'>('member');
  const [staffSubTab, setStaffSubTab] = useState<'scanner' | 'walkin'>('scanner');
  const [pinInput, setPinInput] = useState('');
  const [unlockedRole, setUnlockedRole] = useState<'none' | 'staff' | 'admin'>('none');
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [date, setDate] = useState(todayStr);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[2]);
  const [selectedDiscipline, setSelectedDiscipline] = useState(DISCIPLINES[0].name);
  const [selectedRate, setSelectedRate] = useState(RATE_OPTIONS[0]);
  const [backToBackAddon, setBackToBackAddon] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gcashRef, setGcashRef] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [issuedPass, setIssuedPass] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [newClass, setNewClass] = useState({ day: 'Tue–Sun', time: '5:00 PM', discipline: 'Muay Thai Group Training', coach: 'Kru Archie Brioso', capacity: 25 });

  const totalAmountPhp = selectedRate.price + (backToBackAddon ? 100 : 0);
  const isMonday = useMemo(() => (date ? new Date(date + 'T00:00:00').getDay() === 1 : false), [date]);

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
    return { filled, maxCap: DEFAULT_MAX_CAPACITY, remaining, isFull: remaining === 0, slotBookings };
  }, [bookings, date, timeSlot]);

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
      const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
      if (!cloudName || !preset) { alert('Missing Cloudinary keys in Vercel.'); setUploading(false); return; }
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', preset);
      const res = await fetch(`https://cloudinary.com${cloudName}/image/upload`, { method: 'POST', body: formData });
      const data = await res.json();
      if (data.secure_url) setReceiptUrl(data.secure_url);
      else alert('Cloudinary Error: ' + (data.error?.message || 'Check Unsigned Preset'));
    } catch { alert('Network error uploading receipt.'); }
    finally { setUploading(false); }
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isMonday) { alert('Schedule runs Tuesday to Sunday. Please pick a Tue–Sun date.'); return; }
    if (slotCapacityInfo.isFull) { alert('Session full. Pick another slot.'); return; }
    if (!receiptUrl) { alert('Upload your GCash receipt screenshot first.'); return; }
    setSubmitting(true);
    try {
      const packageLabel = backToBackAddon ? `${selectedRate.name} + Back-to-Back (+₱100)` : selectedRate.name;
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, phone, discipline: selectedDiscipline, date, timeSlot, packageType: packageLabel, amountPhp: totalAmountPhp, paymentMethod: 'ONLINE_GCASH', gcashRef, receiptUrl, isWalkIn: false }),
      });
      const data = await res.json();
      if (data.success) { setIssuedPass(data.pass); fetchAllData(); }
      else alert(data.error || 'Booking failed');
    } finally { setSubmitting(false); }
  };

  const handleAddSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/schedule', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...newClass, pin: pinInput }),
    });
    if (res.ok) { alert('Class added!'); fetchAllData(); }
    else alert('Invalid Admin PIN');
  };

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      <header className="sticky top-0 z-40 bg-zinc-950/95 backdrop-blur border-b border-zinc-800">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-black tracking-wide text-white uppercase">Camp Overthrow</h1>
            <p className="text-[11px] text-zinc-400">Kalasag Muay Thai &amp; Kamphuis-Fabricio Bulacan BJJ • SJDM, Bulacan</p>
          </div>
          <div className="px-3 py-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 text-xs font-bold">
            Mat Availability: {slotCapacityInfo.filled}/{slotCapacityInfo.maxCap} Filled ({slotCapacityInfo.remaining} Left)
          </div>
          <nav className="flex bg-zinc-900 p-1 rounded-xl border border-zinc-800 text-xs font-bold">
            <button onClick={() => setActiveTab('member')} className={`px-3.5 py-2 rounded-lg ${activeTab === 'member' ? 'bg-red-600 text-white' : 'text-zinc-400'}`}>Member Booking</button>
            <button onClick={() => setActiveTab('staff')} className={`px-3.5 py-2 rounded-lg ${activeTab === 'staff' ? 'bg-amber-500 text-black' : 'text-zinc-400'}`}>Staff Front-Desk</button>
            <button onClick={() => setActiveTab('admin')} className={`px-3.5 py-2 rounded-lg ${activeTab === 'admin' ? 'bg-zinc-100 text-black' : 'text-zinc-400'}`}>Admin</button>
          </nav>
        </div>
      </header>
      <main className="max-w-6xl mx-auto px-4 py-6">
        {activeTab === 'member' && (
          <div className="space-y-8">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-6 md:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <span className="inline-flex items-center gap-1.5 bg-red-600/20 border border-red-500/40 text-red-400 text-xs font-bold px-3 py-1 rounded-full">
                  <MapPin className="w-3.5 h-3.5" /> Kalasag, V&amp;V Bello Bldg. 3, Blk 10 Lot 17, Phase F, Brgy. Francisco Homes, Narra, SJDM
                </span>
                <h2 className="text-3xl md:text-4xl font-black text-white uppercase tracking-wide">Train Hard. Stay Disciplined. Overthrow Limits.</h2>
                <p className="text-sm text-zinc-300">In front of <strong className="text-white">Sacred Heart Parish Francisco Homes 1</strong> • Near <strong className="text-white">7-Eleven Francisco Homes 1</strong>. Open <strong className="text-amber-400">Tuesday – Sunday</strong>.</p>
              </div>
              <div className="bg-zinc-950 border border-zinc-800 rounded-xl p-4 text-xs space-y-1.5 shrink-0">
                <p className="font-extrabold text-amber-400 uppercase tracking-wider">Quick Schedule Reference</p>
                <p className="text-zinc-300"><strong className="text-white">Muay Thai:</strong> Tue/Thu 5PM • Wed/Fri 6PM • Wknd 5PM</p>
                <p className="text-zinc-300"><strong className="text-white">Jiu-Jitsu:</strong> Tue/Thu 7PM (Gi) • Wed/Fri 7PM (No-Gi)</p>
                <p className="text-zinc-300"><strong className="text-white">Wknd BJJ:</strong> Sat 10AM (Gi) • Sun 10AM (No-Gi)</p>
                <p className="text-zinc-300"><strong className="text-white">1-on-1 Private:</strong> Tue–Sun 10:00 AM – 4:00 PM</p>
              </div>
            </div>
            <section className="space-y-3">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-widest text-red-500">Step 1 of 2</span>
                  <h3 className="text-2xl font-black text-white uppercase">Choose Your Discipline</h3>
                </div>
                <p className="text-xs text-zinc-400">Tap a discipline card below to select your program ({selectedDiscipline} selected)</p>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                {DISCIPLINES.map((item) => {
                  const active = selectedDiscipline === item.name;
                  return (
                    <button key={item.id} type="button" onClick={() => setSelectedDiscipline(item.name)} className={`group text-left rounded-2xl overflow-hidden border transition flex flex-col justify-between ${active ? 'border-amber-500 ring-2 ring-amber-500/50 bg-zinc-900' : 'border-zinc-800 bg-zinc-900/60 hover:border-zinc-600'}`}>
                      <div>
                        <div className="relative h-32 sm:h-44 w-full overflow-hidden bg-zinc-950">
                          <img src={item.image} alt={item.name} className="h-full w-full object-cover object-center group-hover:scale-105 transition duration-300" />
                          <span className="absolute top-2.5 left-2.5 bg-zinc-950/85 backdrop-blur border border-zinc-700 text-[10px] font-extrabold text-amber-400 px-2.5 py-1 rounded-full">{item.tag}</span>
                        </div>
                        <div className="p-4">
                          <p className="font-black text-white text-base uppercase tracking-wide">{item.name}</p>
                          <p className="text-xs text-zinc-400 mt-1">{item.subtitle}</p>
                        </div>
                      </div>
                      <div className={`px-4 py-2.5 text-xs font-extrabold uppercase tracking-wider border-t ${active ? 'bg-amber-500 text-black border-amber-500' : 'bg-zinc-950/70 text-zinc-400 border-zinc-800'}`}>
                        {active ? '✓ Selected Discipline' : 'Tap to Choose Discipline →'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form onSubmit={handleBookingSubmit} className="lg:col-span-7 bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-5">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-extrabold uppercase tracking-widest text-red-500">Step 2 of 2</span>
                    <h3 className="text-xl font-black text-white uppercase">Schedule, Official Rates &amp; GCash</h3>
                  </div>
                  <span className="text-xs font-bold text-emerald-400">{slotCapacityInfo.remaining} spots left</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-zinc-400 mb-1">Training Date (Tue–Sun)</p>
                    <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white" />
                  </div>
                  <div>
                    <p className="text-xs text-zinc-400 mb-1">Class / Session Time</p>
                    <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white">
                      {TIME_SLOTS.map((slot) => (<option key={slot} value={slot}>{slot}</option>))}
                    </select>
                  </div>
                </div>
                {isMonday && (
                  <div className="bg-amber-500/15 border border-amber-500/40 rounded-xl p-3 flex items-center gap-2 text-xs text-amber-300 font-semibold">
                    <Clock className="w-4 h-4 shrink-0" /> Note: Scheduled classes run Tuesday through Sunday. Please pick a Tue–Sun date.
                  </div>
                )}
                <div>
                  <p className="text-xs text-zinc-400 mb-1.5">Select Official Rate / Members Promo</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                    {RATE_OPTIONS.map((rate) => {
                      const active = selectedRate.id === rate.id;
                      return (
                        <button type="button" key={rate.id} onClick={() => setSelectedRate(rate)} className={`p-3 rounded-xl border text-left transition ${active ? 'border-red-500 bg-red-600/15' : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'}`}>
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-white">{rate.name}</p>
                            <p className="text-sm font-black text-amber-400">₱{rate.price.toLocaleString()}</p>
                          </div>
                          <p className="text-[11px] text-zinc-400 mt-0.5">{rate.note}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <button type="button" onClick={() => setBackToBackAddon(!backToBackAddon)} className={`w-full flex items-center justify-between border rounded-xl p-3.5 text-left transition ${backToBackAddon ? 'bg-amber-500/15 border-amber-500' : 'bg-zinc-950 border-zinc-800'}`}>
                  <div>
                    <p className="text-xs font-bold text-white">Back-to-Back 2nd Class Add-On (+₱100)</p>
                    <p className="text-[11px] text-zinc-400">Daily back-to-back Muay Thai to Jiu-Jitsu training on the same day</p>
                  </div>
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${backToBackAddon ? 'bg-amber-500 text-black' : 'bg-zinc-800 text-zinc-400'}`}>{backToBackAddon ? '✓ Added' : '+ Add ₱100'}</span>
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input type="text" required placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                  <input type="tel" required placeholder="Mobile Number (09XX...)" value={phone} onChange={(e) => setPhone(e.target.value)} className="bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                </div>
                <div className="bg-sky-950/40 border border-sky-500/40 rounded-xl p-4 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-sky-400">
                    <span>GCASH SEND • ARCHIE B. (0915-272-1900) • TOTAL: ₱{totalAmountPhp.toLocaleString()}</span>
                    <button type="button" onClick={() => navigator.clipboard.writeText('09152721900')} className="bg-sky-600 text-white px-2.5 py-1 rounded-lg flex items-center gap-1"><Copy className="w-3 h-3" /> Copy #</button>
                  </div>
                  <input type="text" required placeholder="Enter GCash 13-Digit Reference Number" value={gcashRef} onChange={(e) => setGcashRef(e.target.value)} className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono" />
                  <div className="relative flex flex-col items-center justify-center border-2 border-dashed border-zinc-700 rounded-xl p-4 cursor-pointer bg-zinc-950/60">
                    <Upload className="w-5 h-5 text-sky-400 mb-1" />
                    <span className="text-xs font-semibold text-zinc-300">{uploading ? 'Uploading Receipt...' : receiptUrl ? '✓ GCash Receipt Uploaded' : 'Tap to Upload GCash Receipt Screenshot'}</span>
                    <input type="file" accept="image/*" onChange={handleReceiptUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                  </div>
                  {receiptUrl && (<img src={receiptUrl} alt="GCash Receipt Preview" className="h-24 mx-auto rounded-lg border border-sky-500/40 object-contain" />)}
                </div>
                <button type="submit" disabled={submitting || uploading || slotCapacityInfo.isFull} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-amber-500 text-white font-black uppercase text-sm">
                  {submitting ? 'Generating Mat Pass...' : `Submit & Get QR Mat Pass (₱${totalAmountPhp.toLocaleString()})`}
                </button>
              </form>
              <div className="lg:col-span-5">
                {issuedPass ? (
                  <div className="bg-zinc-900 border-2 border-amber-500 rounded-2xl p-6 text-center space-y-4">
                    <span className="inline-flex items-center gap-1.5 bg-emerald-500/20 text-emerald-400 text-xs font-extrabold px-3 py-1 rounded-full"><CheckCircle2 className="w-4 h-4" /> MAT PASS CONFIRMED</span>
                    <h4 className="text-xl font-black text-white">{issuedPass.fullName}</h4>
                    <p className="text-xs text-amber-400 font-bold uppercase">{issuedPass.discipline}</p>
                    <div className="bg-white p-4 rounded-2xl inline-block mx-auto"><QRCodeSVG value={issuedPass.passId} size={190} /></div>
                    <p className="font-mono text-sm font-bold text-zinc-200">{issuedPass.passId}</p>
                    <p className="text-xs text-zinc-400">{issuedPass.date} • {issuedPass.timeSlot}</p>
                    <p className="text-xs text-emerald-400 font-bold">{issuedPass.packageType} (₱{issuedPass.amountPhp})</p>
                  </div>
                ) : (
                  <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 h-full flex flex-col items-center justify-center text-center text-zinc-400">
                    <QrCode className="w-12 h-12 text-zinc-600 mb-3" />
                    <p className="font-bold text-white text-sm">Digital Mat Pass Preview</p>
                    <p className="text-xs max-w-xs mt-1">Select your discipline, rate, and upload your GCash receipt to generate your scannable entrance QR code.</p>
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
                <input type="password" placeholder="Enter Staff PIN (default: 1234)" value={pinInput} onChange={(e) => setPinInput(e.target.value)} className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-center text-white" />
                <button onClick={() => setUnlockedRole('staff')} className="w-full py-2.5 rounded-xl bg-amber-500 text-black font-extrabold text-sm">Unlock Front-Desk Portal</button>
              </div>
            ) : (
              <>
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
                    <h3 className="font-bold text-white text-sm uppercase flex items-center gap-2"><Users className="w-4 h-4 text-amber-400" /> Mat Roster ({date} • {timeSlot})</h3>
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
              </>
            )}
          </div>
        )}
        {activeTab === 'admin' && (
          <div className="space-y-6">
            <AdminRevenueReconciliation bookings={bookings} />
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <form onSubmit={handleAddSchedule} className="lg:col-span-5 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
                <h3 className="font-black text-white uppercase text-sm flex items-center gap-2"><Plus className="w-4 h-4 text-red-500" /> Add Class to Timetable</h3>
                <input type="password" required placeholder="Admin PIN (default: 9999)" value={pinInput} onChange={(e) => setPinInput(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white" />
                <input type="text" placeholder="Days" value={newClass.day} onChange={(e) => setNewClass({ ...newClass, day: e.target.value })} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white" />
                <input type="text" placeholder="Time" value={newClass.time} onChange={(e) => setNewClass({ ...newClass, time: e.target.value })} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white" />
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

