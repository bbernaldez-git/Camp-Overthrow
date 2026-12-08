'use client';

import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { UserPlus, CheckCircle2, Banknote, Smartphone } from 'lucide-react';

const WALKIN_PACKAGES = [
  { name: 'Free Trial', price: 0 },
  { name: 'Drop-In Session', price: 250 },
  { name: '12-Session Pass', price: 2200 },
  { name: 'Monthly Unlimited', price: 2800 },
];

export default function StaffWalkInForm({
  defaultDate,
  defaultTimeSlot,
  onSuccess,
}: {
  defaultDate: string;
  defaultTimeSlot: string;
  onSuccess: () => void;
}) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [discipline, setDiscipline] = useState('Kalasag Muay Thai');
  const [timeSlot, setTimeSlot] = useState(defaultTimeSlot);
  const [selectedPkg, setSelectedPkg] = useState(WALKIN_PACKAGES[1]);
  const [paymentMethod, setPaymentMethod] = useState<'WALKIN_CASH' | 'WALKIN_GCASH'>('WALKIN_CASH');
  const [gcashRef, setGcashRef] = useState('');
  const [waiverSigned, setWaiverSigned] = useState(true);
  const [loading, setLoading] = useState(false);
  const [walkInPass, setWalkInPass] = useState<any>(null);

  const handleWalkInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!waiverSigned) {
      alert('Please confirm that the student has signed the liability waiver.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          phone,
          discipline,
          date: defaultDate,
          timeSlot,
          packageType: selectedPkg.name,
          amountPhp: selectedPkg.price,
          paymentMethod,
          gcashRef,
          isWalkIn: true,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setWalkInPass(data.pass);
        setFullName('');
        setPhone('');
        setGcashRef('');
        onSuccess();
      } else {
        alert(data.error || 'Failed to log walk-in');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form
        onSubmit={handleWalkInSubmit}
        className="lg:col-span-7 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <UserPlus className="w-5 h-5 text-amber-400" />
            <h3 className="font-black text-white uppercase text-sm tracking-wide">
              New Walk-In Student Check-In
            </h3>
          </div>
          <span className="text-xs text-zinc-400 font-mono">{defaultDate}</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Student Full Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. Marco Reyes"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-white focus:border-amber-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs text-zinc-400 mb-1">Mobile # (Optional)</label>
            <input
              type="tel"
              placeholder="0917 555 0192"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-white focus:border-amber-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Discipline</label>
            <select
              value={discipline}
              onChange={(e) => setDiscipline(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-white"
            >
              <option>Kalasag Muay Thai</option>
              <option>Kamphuis-Fabricio BJJ (Gi)</option>
              <option>BJJ No-Gi & Submission Grappling</option>
              <option>MMA & Fight Camp Prep</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-zinc-400 mb-1">Time Slot</label>
            <select
              value={timeSlot}
              onChange={(e) => setTimeSlot(e.target.value)}
              className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2.5 text-white"
            >
              <option>10:00 AM</option>
              <option>4:00 PM</option>
              <option>6:00 PM</option>
              <option>7:30 PM</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">Package Tier</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {WALKIN_PACKAGES.map((pkg) => {
              const active = selectedPkg.name === pkg.name;
              return (
                <button
                  type="button"
                  key={pkg.name}
                  onClick={() => setSelectedPkg(pkg)}
                  className={`p-2.5 rounded-xl border text-left transition ${
                    active
                      ? 'border-amber-500 bg-amber-500/15'
                      : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700'
                  }`}
                >
                  <p className="text-xs font-bold text-white truncate">{pkg.name}</p>
                  <p className="text-sm font-black text-amber-400 mt-0.5">₱{pkg.price}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs text-zinc-400 mb-1.5">Payment Collected</label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setPaymentMethod('WALKIN_CASH')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
                paymentMethod === 'WALKIN_CASH'
                  ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-400'
              }`}
            >
              <Banknote className="w-4 h-4" /> Cash at Front Desk (₱{selectedPkg.price})
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('WALKIN_GCASH')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition ${
                paymentMethod === 'WALKIN_GCASH'
                  ? 'border-sky-500 bg-sky-500/15 text-sky-300'
                  : 'border-zinc-800 bg-zinc-950 text-zinc-400'
              }`}
            >
              <Smartphone className="w-4 h-4" /> On-Site GCash Transfer
            </button>
          </div>
        </div>

        {paymentMethod === 'WALKIN_GCASH' && (
          <input
            type="text"
            placeholder="Enter GCash Reference # (or last 4 digits)"
            value={gcashRef}
            onChange={(e) => setGcashRef(e.target.value)}
            className="w-full bg-zinc-950 border border-sky-700 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono"
          />
        )}

        <label className="flex items-center gap-2.5 text-xs text-zinc-300 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={waiverSigned}
            onChange={(e) => setWaiverSigned(e.target.checked)}
            className="w-4 h-4 accent-emerald-500 rounded"
          />
          <span>First-time / Annual Digital Liability Waiver Signed</span>
        </label>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase text-xs tracking-wider shadow-lg transition"
        >
          {loading ? 'Logging Walk-In...' : `Complete Walk-In Check-In (₱${selectedPkg.price})`}
        </button>
      </form>

      <div className="lg:col-span-5 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex flex-col justify-center items-center text-center shadow-xl">
        {walkInPass ? (
          <div className="w-full space-y-4">
            <div className="bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 text-xs font-extrabold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" /> WALK-IN LOGGED TO GOOGLE SHEETS
            </div>

            <div>
              <h4 className="text-xl font-black text-white">{walkInPass.fullName}</h4>
              <p className="text-xs text-amber-400 font-bold">
                {walkInPass.discipline} • {walkInPass.packageType}
              </p>
              <p className="font-mono text-xs text-zinc-400 mt-1">Pass ID: {walkInPass.passId}</p>
            </div>

            <div className="bg-white p-4 rounded-2xl inline-block mx-auto border-2 border-amber-500">
              <QRCodeSVG value={walkInPass.passId} size={165} />
            </div>

            <p className="text-xs text-zinc-400 max-w-xs mx-auto">
              If the student purchased a <strong className="text-white">12-Session Pass</strong> or{' '}
              <strong className="text-white">Monthly Unlimited</strong>, have them take a photo of this QR code for future check-ins.
            </p>
          </div>
        ) : (
          <div className="py-12 text-zinc-500 space-y-2">
            <UserPlus className="w-12 h-12 mx-auto text-zinc-700" />
            <p className="text-sm font-bold text-zinc-300">Walk-In Pass Preview</p>
            <p className="text-xs max-w-xs">
              Submit the walk-in form to immediately log attendance and generate a reusable QR pass for multi-session buyers.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
