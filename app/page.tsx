'use client';
import React, { useState, useEffect, useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Upload, CheckCircle2, QrCode, Copy, MapPin, Clock, ArrowLeft, ArrowRight } from 'lucide-react';

const DISCIPLINES = [
  {
    id: 'muay-thai',
    name: 'Muay Thai Group Training',
    tag: 'Tue/Thu 5PM • Wed/Fri 6PM • Wknd 5PM',
    subtitle: 'Striking, Clinch & Conditioning • Kru Archie Brioso',
    image: '/images/muay-thai.jpg',
    slots: ['5:00 PM (Tue/Thu/Wknd Muay Thai)', '6:00 PM (Wed/Fri Muay Thai)'],
    rates: [
      { id: 'grp-mem', name: 'Group Class (Member)', price: 300, note: 'Regular Member Rate' },
      { id: 'grp-non', name: 'Group Class (Non-Member)', price: 400, note: 'Walk-In / Non-Member' },
      { id: 'teens', name: 'Teens Group Rate', price: 250, note: 'Youth / Teens' },
      { id: 'kids', name: 'Kids Group Rate', price: 200, note: 'Kids Program' },
      { id: 'promo-wk', name: 'Weekly Promo (3+1 Sessions)', price: 900, note: 'Members Promo • 4 Sessions' },
      { id: 'promo-bi', name: 'Bi-Weekly Promo (5+1)', price: 1500, note: 'Members Promo • 6 Sessions' },
      { id: 'promo-mo', name: 'Monthly Promo (12+1)', price: 3000, note: 'Members Promo • 13 Sessions' },
      { id: 'annual-mem', name: '1-Year Membership Fee', price: 1500, note: 'Unlocks Member Rates & Promos' },
    ],
  },
  {
    id: 'bjj-gi',
    name: 'Jiu-Jitsu Group (Gi)',
    tag: 'Tue & Thu 7PM • Sat 10AM',
    subtitle: 'Kamphuis-Fabricio Bulacan BJJ • Kimono',
    image: '/images/bjj-gi.jpg',
    slots: ['7:00 PM (Tue/Thu Jiu-Jitsu Gi)', '10:00 AM (Saturday Jiu-Jitsu Gi)'],
    rates: [
      { id: 'grp-mem', name: 'Group Class (Member)', price: 300, note: 'Regular Member Rate' },
      { id: 'grp-non', name: 'Group Class (Non-Member)', price: 400, note: 'Walk-In / Non-Member' },
      { id: 'teens', name: 'Teens Group Rate', price: 250, note: 'Youth / Teens' },
      { id: 'kids', name: 'Kids Group Rate', price: 200, note: 'Kids Program' },
      { id: 'promo-wk', name: 'Weekly Promo (3+1 Sessions)', price: 900, note: 'Members Promo • 4 Sessions' },
      { id: 'promo-bi', name: 'Bi-Weekly Promo (5+1)', price: 1500, note: 'Members Promo • 6 Sessions' },
      { id: 'promo-mo', name: 'Monthly Promo (12+1)', price: 3000, note: 'Members Promo • 13 Sessions' },
      { id: 'annual-mem', name: '1-Year Membership Fee', price: 1500, note: 'Unlocks Member Rates & Promos' },
    ],
  },
  {
    id: 'bjj-nogi',
    name: 'Jiu-Jitsu Group (No-Gi)',
    tag: 'Wed & Fri 7PM • Sun 10AM',
    subtitle: 'Submission Grappling & Takedowns',
    image: '/images/bjj-nogi.jpg',
    slots: ['7:00 PM (Wed/Fri Jiu-Jitsu No-Gi)', '10:00 AM (Sunday Jiu-Jitsu No-Gi)'],
    rates: [
      { id: 'grp-mem', name: 'Group Class (Member)', price: 300, note: 'Regular Member Rate' },
      { id: 'grp-non', name: 'Group Class (Non-Member)', price: 400, note: 'Walk-In / Non-Member' },
      { id: 'teens', name: 'Teens Group Rate', price: 250, note: 'Youth / Teens' },
      { id: 'kids', name: 'Kids Group Rate', price: 200, note: 'Kids Program' },
      { id: 'promo-wk', name: 'Weekly Promo (3+1 Sessions)', price: 900, note: 'Members Promo • 4 Sessions' },
      { id: 'promo-bi', name: 'Bi-Weekly Promo (5+1)', price: 1500, note: 'Members Promo • 6 Sessions' },
      { id: 'promo-mo', name: 'Monthly Promo (12+1)', price: 3000, note: 'Members Promo • 13 Sessions' },
      { id: 'annual-mem', name: '1-Year Membership Fee', price: 1500, note: 'Unlocks Member Rates & Promos' },
    ],
  },
  {
    id: 'private-kali',
    name: '1-on-1 Private & Kali',
    tag: 'Tue–Sun • 10:00 AM – 4:00 PM',
    subtitle: 'Muay Thai, BJJ 1-on-1 (1–1.5 hrs) & Filipino Kali',
    image: '/images/mma-camp.jpg',
    slots: ['10:00 AM – 4:00 PM (1-on-1 Private Session)', 'Tue–Sun Kali Session'],
    rates: [
      { id: '1on1-mt-mem', name: '1-on-1 Muay Thai (Member)', price: 400, note: '1–1.5 Hr • Kru Archie Brioso' },
      { id: '1on1-mt-non', name: '1-on-1 Muay Thai (Non-Member)', price: 500, note: '1–1.5 Hr • Walk-In Private' },
      { id: '1on1-bjj-mem', name: '1-on-1 Jiu-Jitsu (Member)', price: 450, note: '1–1.5 Hr • Kru Archie Brioso' },
      { id: '1on1-bjj-non', name: '1-on-1 Jiu-Jitsu (Non-Member)', price: 550, note: '1–1.5 Hr • Walk-In Private' },
      { id: 'kali-mem', name: 'Kali Training (Member)', price: 300, note: 'Filipino Martial Arts' },
      { id: 'kali-non', name: 'Kali Training (Non-Member)', price: 350, note: 'Filipino Martial Arts' },
    ],
  },
];

const DEFAULT_MAX_CAPACITY = 25;

export default function CampOverthrowBookingWizard() {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedDiscObj, setSelectedDiscObj] = useState(DISCIPLINES[0]);
  const todayStr = useMemo(() => new Date().toISOString().split('T')[0], []);
  const [date, setDate] = useState(todayStr);
  const [timeSlot, setTimeSlot] = useState(DISCIPLINES[0].slots[0]);
  const [selectedRate, setSelectedRate] = useState(DISCIPLINES[0].rates[0]);
  const [backToBackAddon, setBackToBackAddon] = useState(false);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gcashRef, setGcashRef] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [issuedPass, setIssuedPass] = useState<any>(null);
  const [bookings, setBookings] = useState<any[]>([]);

  const totalAmountPhp = selectedRate.price + (backToBackAddon ? 100 : 0);
  const isMonday = useMemo(() => (date ? new Date(date + 'T00:00:00').getDay() === 1 : false), [date]);

  const fetchBookings = async () => {
    try {
      const res = await fetch('/api/bookings');
      const data = await res.json();
      if (data.bookings) setBookings(data.bookings);
    } catch (err) { console.error(err); }
  };

  useEffect(() => { fetchBookings(); }, []);

  const handleSelectDiscipline = (disc: typeof DISCIPLINES[0]) => {
    setSelectedDiscObj(disc);
    setTimeSlot(disc.slots[0]);
    setSelectedRate(disc.rates[0]);
    if (disc.id === 'private-kali') setBackToBackAddon(false);
    setStep(2);
  };

  const slotCapacityInfo = useMemo(() => {
    const slotBookings = bookings.filter((b) => b.date === date && b.timeSlot === timeSlot && b.status !== 'CANCELLED');
    const filled = slotBookings.length;
    const remaining = Math.max(0, DEFAULT_MAX_CAPACITY - filled);
    return { filled, maxCap: DEFAULT_MAX_CAPACITY, remaining, isFull: remaining === 0 };
  }, [bookings, date, timeSlot]);

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const cloudName = (process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || '').trim();
      const preset = (process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || '').trim();
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', preset);
      const host = 'api.' + 'cloudinary' + '.com';
      const endpoint = 'https://' + host + '/v1_1/' + cloudName + '/image/upload';
      const res = await fetch(endpoint, { method: 'POST', body: formData });
      const data = await res.json();
      if (data.secure_url) setReceiptUrl(data.secure_url);
      else alert('Cloudinary Error: ' + (data.error?.message || 'Check Unsigned Preset'));
    } catch (err: any) {
      alert('Upload error: ' + (err?.message || 'Network error'));
    } finally { setUploading(false); }
  };

  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isMonday) { alert('Schedule runs Tuesday to Sunday. Please pick a Tue–Sun date.'); return; }
    if (slotCapacityInfo.isFull) { alert('Session is full. Please choose another slot.'); return; }
    if (!receiptUrl) { alert('Please upload your GCash receipt screenshot first.'); return; }
    setSubmitting(true);
    try {
      const packageLabel = backToBackAddon ? `${selectedRate.name} + Back-to-Back (+₱100)` : selectedRate.name;
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          phone,
          discipline: selectedDiscObj.name,
          date,
          timeSlot,
          packageType: packageLabel,
          amountPhp: totalAmountPhp,
          paymentMethod: 'ONLINE_GCASH',
          gcashRef,
          receiptUrl,
          isWalkIn: false,
        }),
      });
      const data = await res.json();
      if (data.success) { setIssuedPass(data.pass); fetchBookings(); }
      else alert(data.error || 'Booking failed');
    } finally { setSubmitting(false); }
  };
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 font-sans">
      <header className="sticky top-0 z-40 bg-zinc-950/95 backdrop-blur border-b border-zinc-800">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-black tracking-wide text-white uppercase">Camp Overthrow</h1>
            <p className="text-[11px] text-zinc-400">Kalasag Muay Thai &amp; Kamphuis-Fabricio Bulacan BJJ • SJDM, Bulacan</p>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-extrabold">
            <span className={`px-2.5 py-1 rounded-full ${step === 1 ? 'bg-red-600 text-white' : 'bg-zinc-900 text-zinc-400'}`}>1. Discipline</span>
            <span className="text-zinc-600">→</span>
            <span className={`px-2.5 py-1 rounded-full ${step === 2 ? 'bg-red-600 text-white' : 'bg-zinc-900 text-zinc-400'}`}>2. Rate &amp; Time</span>
            <span className="text-zinc-600">→</span>
            <span className={`px-2.5 py-1 rounded-full ${step === 3 ? 'bg-red-600 text-white' : 'bg-zinc-900 text-zinc-400'}`}>3. GCash Pass</span>
          </div>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
        <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 bg-red-600/20 border border-red-500/40 text-red-400 text-[11px] font-bold px-2.5 py-0.5 rounded-full">
              <MapPin className="w-3 h-3" /> V&amp;V Bello Bldg. 3, Phase F, Brgy. Francisco Homes, Narra, SJDM
            </span>
            <h2 className="text-2xl font-black text-white uppercase">Online Mat Pass Reservation</h2>
            <p className="text-xs text-zinc-400">In front of Sacred Heart Parish • Near 7-Eleven Francisco Homes 1 • Open Tue–Sun</p>
          </div>
          {step > 1 && (
            <div className="bg-zinc-950 border border-amber-500/40 rounded-xl px-4 py-2.5 text-xs shrink-0">
              <p className="text-zinc-400">Selected Program:</p>
              <p className="font-black text-amber-400 uppercase">{selectedDiscObj.name}</p>
            </div>
          )}
        </div>
        {step === 1 && (
          <section className="space-y-4">
            <div className="flex items-end justify-between">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-widest text-red-500">Step 1 of 3</span>
                <h3 className="text-2xl font-black text-white uppercase">Choose Your Discipline</h3>
              </div>
              <p className="text-xs text-zinc-400">Tap a card to see matching times &amp; rates</p>
            </div>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              {DISCIPLINES.map((item) => (
                <button key={item.id} type="button" onClick={() => handleSelectDiscipline(item)} className="group text-left rounded-2xl overflow-hidden border border-zinc-800 bg-zinc-900 hover:border-amber-500 transition flex flex-col justify-between">
                  <div>
                    <div className="relative h-32 sm:h-44 w-full overflow-hidden bg-zinc-950">
                      <img src={item.image} alt={item.name} className="h-full w-full object-cover object-center group-hover:scale-105 transition duration-300" />
                      <span className="absolute top-2 left-2 bg-zinc-950/85 backdrop-blur border border-zinc-700 text-[9px] sm:text-[10px] font-extrabold text-amber-400 px-2 py-0.5 rounded-full">{item.tag}</span>
                    </div>
                    <div className="p-3 sm:p-4">
                      <p className="font-black text-white text-sm sm:text-base uppercase leading-snug">{item.name}</p>
                      <p className="text-[11px] sm:text-xs text-zinc-400 mt-1">{item.subtitle}</p>
                    </div>
                  </div>
                  <div className="px-3 sm:px-4 py-2 text-[11px] font-extrabold uppercase tracking-wider bg-zinc-950/80 text-amber-400 border-t border-zinc-800 group-hover:bg-amber-500 group-hover:text-black transition">
                    Select &amp; Continue →
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
        {step === 2 && (
          <section className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 pb-4">
              <div>
                <span className="text-xs font-extrabold uppercase tracking-widest text-red-500">Step 2 of 3 • {selectedDiscObj.name}</span>
                <h3 className="text-xl font-black text-white uppercase">Select Date, Class Time &amp; Rate</h3>
              </div>
              <button type="button" onClick={() => setStep(1)} className="flex items-center gap-1.5 text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-white px-3 py-2 rounded-xl">
                <ArrowLeft className="w-3.5 h-3.5" /> Change Discipline
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-zinc-400 mb-1">Training Date (Tue–Sun)</p>
                <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white" />
              </div>
              <div>
                <p className="text-xs text-zinc-400 mb-1">Available Times for {selectedDiscObj.name}</p>
                <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2.5 text-sm text-white font-semibold">
                  {selectedDiscObj.slots.map((slot) => (<option key={slot} value={slot}>{slot}</option>))}
                </select>
              </div>
            </div>
            {isMonday && (
              <div className="bg-amber-500/15 border border-amber-500/40 rounded-xl p-3 flex items-center gap-2 text-xs text-amber-300 font-semibold">
                <Clock className="w-4 h-4 shrink-0" /> Camp Overthrow runs Tuesday–Sunday. Please choose a Tue–Sun date.
              </div>
            )}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs text-zinc-400">Official Rates for {selectedDiscObj.name}</p>
                <span className="text-xs font-bold text-emerald-400">{slotCapacityInfo.remaining} mat spots left</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {selectedDiscObj.rates.map((rate) => {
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
            {selectedDiscObj.id !== 'private-kali' && (
              <button type="button" onClick={() => setBackToBackAddon(!backToBackAddon)} className={`w-full flex items-center justify-between border rounded-xl p-3.5 text-left transition ${backToBackAddon ? 'bg-amber-500/15 border-amber-500' : 'bg-zinc-950 border-zinc-800'}`}>
                <div>
                  <p className="text-xs font-bold text-white">Back-to-Back 2nd Class Add-On (+₱100)</p>
                  <p className="text-[11px] text-zinc-400">Add a 2nd consecutive class on the same day (e.g. Muay Thai + Jiu-Jitsu)</p>
                </div>
                <span className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${backToBackAddon ? 'bg-amber-500 text-black' : 'bg-zinc-800 text-zinc-400'}`}>{backToBackAddon ? '✓ Added' : '+ Add ₱100'}</span>
              </button>
            )}
            <div className="flex items-center justify-between pt-2 border-t border-zinc-800">
              <div>
                <p className="text-xs text-zinc-400">Total Amount Due</p>
                <p className="text-2xl font-black text-amber-400">₱{totalAmountPhp.toLocaleString()}</p>
              </div>
              <button type="button" disabled={isMonday || slotCapacityInfo.isFull} onClick={() => setStep(3)} className="flex items-center gap-2 bg-gradient-to-r from-red-600 to-amber-500 disabled:opacity-50 text-white font-black uppercase text-xs sm:text-sm px-5 py-3.5 rounded-xl">
                Continue to GCash Checkout <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        )}
        {step === 3 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={handleBookingSubmit} className="lg:col-span-7 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
                <div>
                  <span className="text-xs font-extrabold uppercase tracking-widest text-red-500">Step 3 of 3</span>
                  <h3 className="text-xl font-black text-white uppercase">Student Info &amp; GCash Receipt</h3>
                </div>
                <button type="button" onClick={() => setStep(2)} className="flex items-center gap-1.5 text-xs font-bold bg-zinc-800 hover:bg-zinc-700 text-white px-3 py-2 rounded-xl">
                  <ArrowLeft className="w-3.5 h-3.5" /> Back
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input type="text" required placeholder="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} className="bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white" />
                <input type="tel" required placeholder="Mobile Number (09XX...)" value={phone} onChange={(e) => setPhone(e.target.value)} className="bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm text-white" />
              </div>
              <div className="bg-sky-950/40 border border-sky-500/40 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-sky-400">
                  <span>GCASH SEND • ARCHIE B. (0915 272 1900) • TOTAL: ₱{totalAmountPhp.toLocaleString()}</span>
                  <button type="button" onClick={() => navigator.clipboard.writeText(['0915', '272', '1900'].join(''))} className="bg-sky-600 text-white px-2.5 py-1 rounded-lg flex items-center gap-1"><Copy className="w-3 h-3" /> Copy #</button>
                </div>
                <input type="text" required placeholder="Enter GCash 13-Digit Reference Number" value={gcashRef} onChange={(e) => setGcashRef(e.target.value)} className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono" />
                <div className="relative flex flex-col items-center justify-center border-2 border-dashed border-zinc-700 rounded-xl p-4 cursor-pointer bg-zinc-950/60">
                  <Upload className="w-5 h-5 text-sky-400 mb-1" />
                  <span className="text-xs font-semibold text-zinc-300">{uploading ? 'Uploading Receipt...' : receiptUrl ? '✓ GCash Receipt Uploaded' : 'Tap to Upload GCash Receipt Screenshot'}</span>
                  <input type="file" accept="image/*" onChange={handleReceiptUpload} className="absolute inset-0 opacity-0 cursor-pointer" />
                </div>
                {receiptUrl && (<img src={receiptUrl} alt="GCash Receipt Preview" className="h-24 mx-auto rounded-lg border border-sky-500/40 object-contain" />)}
              </div>
              <button type="submit" disabled={submitting || uploading} className="w-full py-3.5 rounded-xl bg-gradient-to-r from-red-600 to-amber-500 text-white font-black uppercase text-sm">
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
                <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-6 h-full flex flex-col items-center justify-center text-center text-zinc-400 space-y-2">
                  <QrCode className="w-12 h-12 text-zinc-600 mb-1" />
                  <p className="font-bold text-white text-sm uppercase">Booking Summary</p>
                  <p className="text-xs text-amber-400 font-bold">{selectedDiscObj.name}</p>
                  <p className="text-xs text-zinc-300">{date} • {timeSlot}</p>
                  <p className="text-xs text-zinc-300">{selectedRate.name}{backToBackAddon ? ' + Back-to-Back (+₱100)' : ''}</p>
                  <p className="text-base font-black text-white pt-1">Total: ₱{totalAmountPhp.toLocaleString()}</p>
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
