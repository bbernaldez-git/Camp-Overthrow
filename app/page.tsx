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
    } catch (err) {
      console.error('Sync error:', err);
    }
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
      const res = await fetch(`https://cloudinary.com{cloudName}/image/upload`, { method: 'POST', body: formData });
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
                <input type="number" placeholder="Capacity" value={newClass.capacity} onChange={(e) => setNewClass({ ...newClass, capacity: Number(e.target.value) })} className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2 text-sm text-white" />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-red-600 text-white font-bold text-sm">Save Class to Google Sheets</button>
              </form>
              <div className="lg:col-span-7 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-2.5">
                <h3 className="font-black text-white uppercase text-sm mb-2">Active Gym Timetable</h3>
                {classes.map((c, idx) => (
                  <div key={idx} className="flex items-center justify-between bg-zinc-950 border border-zinc-800 rounded-xl p-3.5 text-xs">
                    <div>
                      <p className="font-bold text-white text-sm">{c.discipline}</p>
                      <p className="text-zinc-400">{c.day} • {c.time} • Coach: {c.coach}</p>
                    </div>
                    <span className="bg-zinc-800 text-amber-400 font-bold px-2.5 py-1 rounded-lg">Max {c.capacity}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
