'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { submitInquiry } from '@/lib/api';

// ok: false = we do not take leads for this choice; the form shows a polite message instead of "পরবর্তী"
const LOCATIONS = [
  { value: 'dhaka', label: 'ঢাকায় থাকি', ok: true },
  { value: 'outside', label: 'ঢাকার বাইরে থাকি', ok: false },
];

const AREAS = [
  { value: 'basabo-sabujbag-khilgaon', label: 'বাসাবো / সবুজবাগ / খিলগাঁও', ok: true },
  { value: 'mugda-manikNagar-goran', label: 'মুগদা / মানিকনগর / গোরান', ok: true },
  { value: 'motijheel-shantinagar-malibagh', label: 'মতিঝিল / শান্তিনগর / মালিবাগ', ok: true },
  { value: 'far', label: 'ঢাকার অন্য এলাকা (দূরে)', ok: false },
];

const AGE_GROUPS = [
  { value: '1-2', label: '১–২ বছর', ok: true },
  { value: '3-6', label: '৩–৬ বছর', ok: true },
  { value: '7-12', label: '৭–১২ বছর', ok: true },
  { value: 'other', label: 'অন্য বয়স', ok: false },
];

const PROBLEMS = [
  'কথা দেরিতে বলছে / স্পষ্ট নয়',
  'চোখে চোখ রাখে না / ডাকলে সাড়া দেয় না',
  'অতিরিক্ত চঞ্চল / মনোযোগ কম',
  'হাতের কাজ বা চলাফেরায় দুর্বলতা',
  'খাওয়া নিয়ে সমস্যা',
];
const OTHER_PROBLEM = 'অন্য সমস্যা';

const BN_DIGITS = '০১২৩৪৫৬৭৮৯';
const toBn = (n) => String(n).replace(/\d/g, (d) => BN_DIGITS[d]);
const toEn = (s) => String(s).replace(/[০-৯]/g, (d) => BN_DIGITS.indexOf(d));
const cleanPhone = (raw) => {
  let p = toEn(raw).replace(/[^\d]/g, '');
  if (p.startsWith('880')) p = p.slice(2);
  return p;
};
const isValidPhone = (p) => /^01[3-9]\d{8}$/.test(p);

const MESSAGES = {
  outside: 'দুঃখিত, এই মুহূর্তে আমরা শুধু ঢাকায় সরাসরি সেবা দিচ্ছি। ঢাকায় এলে আমাদের সাথে যোগাযোগ করবেন।',
  far: 'দুঃখিত, আপাতত আমরা বাসাবো ও আশেপাশের এলাকা থেকেই ফ্রি স্ক্রিনিং নিচ্ছি।',
  other: 'দুঃখিত, এই ফ্রি স্ক্রিনিং ১ থেকে ১২ বছরের শিশুদের জন্য।',
};

// Read UTM / fbclid once so they travel with the lead
const readTracking = () => {
  if (typeof window === 'undefined') return {};
  const q = new URLSearchParams(window.location.search);
  const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid'];
  return keys.reduce((acc, k) => (q.get(k) ? { ...acc, [k]: q.get(k) } : acc), {});
};

const Choice = ({ active, onClick, children, multi }) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full text-left flex items-center gap-3 px-4 py-3.5 rounded-2xl border-2 transition-all text-[15px] font-medium ${
      active ? 'border-primary bg-primary/5 text-primary' : 'border-slate-200 bg-white text-slate-800 hover:border-primary/40'
    }`}
  >
    <span
      className={`shrink-0 w-5 h-5 flex items-center justify-center border-2 ${multi ? 'rounded-md' : 'rounded-full'} ${
        active ? 'border-primary bg-primary text-white' : 'border-slate-300'
      }`}
    >
      {active && <span className="text-[11px] leading-none">✓</span>}
    </span>
    <span>{children}</span>
  </button>
);

const Question = ({ title, children }) => (
  <div className="space-y-2.5 animate-[fadeIn_.25s_ease]">
    <h3 className="font-semibold text-slate-900 text-base">{title}</h3>
    <div className="grid gap-2.5">{children}</div>
  </div>
);

export default function FreeScreeningPage() {
  const [step, setStep] = useState(1);
  const [location, setLocation] = useState('');
  const [area, setArea] = useState('');
  const [ageGroup, setAgeGroup] = useState('');
  const [problems, setProblems] = useState([]);
  const [otherText, setOtherText] = useState('');
  const [childName, setChildName] = useState('');
  const [years, setYears] = useState('');
  const [months, setMonths] = useState('');
  const [parentName, setParentName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [tracking, setTracking] = useState({});

  useEffect(() => setTracking(readTracking()), []);
  useEffect(() => {
    setError('');
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [step]);

  const pick = (list, v) => list.find((x) => x.value === v);

  // Which polite stop message to show on step 1, if any
  const stopReason = useMemo(() => {
    if (location && !pick(LOCATIONS, location).ok) return 'outside';
    if (area && !pick(AREAS, area).ok) return 'far';
    if (ageGroup && !pick(AGE_GROUPS, ageGroup).ok) return 'other';
    return '';
  }, [location, area, ageGroup]);

  const step1Ready = location === 'dhaka' && area && ageGroup && !stopReason;

  const yearOptions = useMemo(() => {
    const ranges = { '1-2': [1, 2], '3-6': [3, 6], '7-12': [7, 12] };
    const [a, b] = ranges[ageGroup] || [1, 12];
    return Array.from({ length: b - a + 1 }, (_, i) => a + i);
  }, [ageGroup]);

  const toggleProblem = (p) =>
    setProblems((prev) => (prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]));

  const resetStep1 = () => {
    setLocation('');
    setArea('');
    setAgeGroup('');
  };

  const nextFromStep2 = () => {
    if (problems.length === 0) return setError('অন্তত একটি সমস্যা বাছাই করুন।');
    if (problems.includes(OTHER_PROBLEM) && !otherText.trim()) return setError('অন্য সমস্যাটি সংক্ষেপে লিখুন।');
    if (!childName.trim()) return setError('বাচ্চার নাম লিখুন।');
    if (years === '' || months === '') return setError('বাচ্চার বয়স (বছর ও মাস) বাছাই করুন।');
    setStep(3);
  };

  const submit = async (e) => {
    e.preventDefault();
    const p = cleanPhone(phone);
    if (!parentName.trim()) return setError('আপনার নাম লিখুন।');
    if (!isValidPhone(p)) return setError('সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন (যেমন ০১৭XXXXXXXX)।');
    setError('');
    setSending(true);

    const problemList = problems.map((x) => (x === OTHER_PROBLEM ? `${OTHER_PROBLEM}: ${otherText.trim()}` : x));
    const areaLabel = pick(AREAS, area)?.label || '';
    const notes = [
      `এলাকা: ${areaLabel}`,
      `বয়সের গ্রুপ: ${pick(AGE_GROUPS, ageGroup)?.label || ''}`,
      `সমস্যা: ${problemList.join(', ')}`,
      Object.keys(tracking).length ? `Tracking: ${Object.entries(tracking).map(([k, v]) => `${k}=${v}`).join('&')}` : '',
    ].filter(Boolean).join('\n');

    const res = await submitInquiry({
      parentName: parentName.trim(),
      childName: childName.trim(),
      childAge: `${years} বছর ${months} মাস`,
      phone: p,
      service: 'Free Screening',
      notes,
      source: tracking.utm_source ? `free-screening (${tracking.utm_source})` : 'free-screening',
    });

    setSending(false);
    if (!res.success) return setError('দুঃখিত, পাঠানো যায়নি। আবার চেষ্টা করুন।');

    if (typeof window !== 'undefined' && typeof window.fbq === 'function') {
      window.fbq('track', 'Lead', { content_name: 'Free Screening' });
    }
    setDone(true);
  };

  const field = 'w-full px-4 py-3.5 rounded-2xl border-2 border-slate-200 bg-white text-[15px] focus:outline-none focus:border-primary';

  return (
    <div
      className="min-h-screen bg-gradient-to-b from-amber-50 via-white to-primary/5 py-6 sm:py-10 px-4"
      style={{ fontFamily: 'var(--font-bn), sans-serif' }}
    >
      <style>{'@keyframes fadeIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}'}</style>
      <div className="max-w-md mx-auto">
        <div className="text-center mb-5">
          <img src="/uploads/2024/08/site_icon-removebg-preview.png" alt="Cares Bangladesh" className="h-12 mx-auto mb-2" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          <h1 className="text-2xl sm:text-[28px] font-extrabold text-primary leading-snug" style={{ fontFamily: 'var(--font-bn-head), var(--font-bn), sans-serif' }}>
            আপনার শিশুর জন্য ফ্রি স্ক্রিনিং
          </h1>
          <p className="text-slate-600 text-sm mt-1.5">কথা, আচরণ বা বিকাশ নিয়ে চিন্তিত? ৩টি সহজ ধাপে বুক করুন।</p>
        </div>

        <div className="bg-white rounded-3xl shadow-xl shadow-primary/5 border border-slate-100 p-5 sm:p-6">
          {done ? (
            <div className="text-center py-6 space-y-3">
              <div className="w-16 h-16 mx-auto rounded-full bg-green-100 text-green-600 flex items-center justify-center text-3xl">✓</div>
              <h2 className="text-xl font-bold text-slate-900" style={{ fontFamily: 'var(--font-bn-head), var(--font-bn), sans-serif' }}>ধন্যবাদ, {parentName.trim()}!</h2>
              <p className="text-slate-600 text-[15px] leading-relaxed">
                আপনার বুকিং পেয়েছি। ২৪ ঘণ্টার মধ্যে আমাদের টিম <span className="font-semibold">{toBn(cleanPhone(phone))}</span> নম্বরে কল করে সময় ঠিক করবে।
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-2 mb-5">
                {[1, 2, 3].map((n) => (
                  <div key={n} className={`h-1.5 flex-1 rounded-full ${n <= step ? 'bg-primary' : 'bg-slate-200'}`} />
                ))}
              </div>
              <p className="text-xs font-semibold text-slate-500 mb-4">ধাপ {toBn(step)} / ৩</p>

              {step === 1 && (
                <div className="space-y-6">
                  <Question title="আপনি কোথায় থাকেন?">
                    {LOCATIONS.map((o) => (
                      <Choice key={o.value} active={location === o.value} onClick={() => { setLocation(o.value); setArea(''); setAgeGroup(''); }}>
                        {o.label}
                      </Choice>
                    ))}
                  </Question>

                  {location === 'dhaka' && (
                    <Question title="ঢাকার কোন এলাকায়?">
                      {AREAS.map((o) => (
                        <Choice key={o.value} active={area === o.value} onClick={() => { setArea(o.value); setAgeGroup(''); }}>
                          {o.label}
                        </Choice>
                      ))}
                    </Question>
                  )}

                  {location === 'dhaka' && area && pick(AREAS, area).ok && (
                    <Question title="বাচ্চার বয়স কত?">
                      <div className="grid grid-cols-2 gap-2.5">
                        {AGE_GROUPS.map((o) => (
                          <Choice key={o.value} active={ageGroup === o.value} onClick={() => setAgeGroup(o.value)}>
                            {o.label}
                          </Choice>
                        ))}
                      </div>
                    </Question>
                  )}

                  {stopReason ? (
                    <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-3">
                      <p className="text-[15px] text-amber-900 leading-relaxed">{MESSAGES[stopReason]}</p>
                      <button type="button" onClick={resetStep1} className="w-full py-3 rounded-2xl border-2 border-amber-300 text-amber-900 font-semibold">
                        ফিরে যান
                      </button>
                    </div>
                  ) : (
                    step1Ready && (
                      <button type="button" onClick={() => setStep(2)} className="w-full py-4 rounded-2xl bg-primary text-white font-bold text-base shadow-lg shadow-primary/25">
                        পরবর্তী →
                      </button>
                    )
                  )}
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <Question title="কোন বিষয়গুলো নিয়ে চিন্তিত? (একাধিক বাছতে পারেন)">
                    {[...PROBLEMS, OTHER_PROBLEM].map((p) => (
                      <Choice key={p} multi active={problems.includes(p)} onClick={() => toggleProblem(p)}>
                        {p}
                      </Choice>
                    ))}
                    {problems.includes(OTHER_PROBLEM) && (
                      <textarea rows={2} className={field} placeholder="সমস্যাটি সংক্ষেপে লিখুন" value={otherText} onChange={(e) => setOtherText(e.target.value)} />
                    )}
                  </Question>

                  <Question title="বাচ্চার নাম">
                    <input className={field} value={childName} onChange={(e) => setChildName(e.target.value)} placeholder="যেমন: আরিয়ান" />
                  </Question>

                  <Question title="বাচ্চার সঠিক বয়স">
                    <div className="grid grid-cols-2 gap-2.5">
                      <select className={field} value={years} onChange={(e) => setYears(e.target.value)}>
                        <option value="">বছর</option>
                        {yearOptions.map((y) => (
                          <option key={y} value={y}>{toBn(y)} বছর</option>
                        ))}
                      </select>
                      <select className={field} value={months} onChange={(e) => setMonths(e.target.value)}>
                        <option value="">মাস</option>
                        {Array.from({ length: 12 }, (_, m) => (
                          <option key={m} value={m}>{toBn(m)} মাস</option>
                        ))}
                      </select>
                    </div>
                  </Question>

                  {error && <p className="text-sm text-red-600">{error}</p>}
                  <div className="flex gap-2.5">
                    <button type="button" onClick={() => setStep(1)} className="px-5 py-4 rounded-2xl border-2 border-slate-200 font-semibold text-slate-700">←</button>
                    <button type="button" onClick={nextFromStep2} className="flex-1 py-4 rounded-2xl bg-primary text-white font-bold text-base shadow-lg shadow-primary/25">
                      পরবর্তী →
                    </button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <form onSubmit={submit} className="space-y-6">
                  <Question title="অভিভাবকের নাম">
                    <input className={field} value={parentName} onChange={(e) => setParentName(e.target.value)} placeholder="আপনার নাম" autoComplete="name" />
                  </Question>
                  <Question title="মোবাইল নম্বর">
                    <input className={field} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="০১XXXXXXXXX" inputMode="tel" autoComplete="tel" />
                  </Question>

                  {error && <p className="text-sm text-red-600">{error}</p>}
                  <div className="flex gap-2.5">
                    <button type="button" onClick={() => setStep(2)} className="px-5 py-4 rounded-2xl border-2 border-slate-200 font-semibold text-slate-700">←</button>
                    <button type="submit" disabled={sending} className="flex-1 py-4 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-base shadow-lg shadow-amber-500/30 disabled:opacity-60">
                      {sending ? 'পাঠানো হচ্ছে...' : 'ফ্রি স্ক্রিনিং বুক করুন'}
                    </button>
                  </div>
                  <p className="text-xs text-center text-slate-500">আপনার তথ্য শুধু যোগাযোগের জন্য ব্যবহার হবে।</p>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
