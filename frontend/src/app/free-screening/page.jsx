'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { submitInquiry } from '@/lib/api';
import { createMetaEventId, getMetaBrowserIds, trackMetaFormConversion } from '@/lib/metaPixel';
import './screening.css';

/* =========================================================
   CONFIG: edit these
   ========================================================= */
const CONFIG = {
  // Floating WhatsApp button (country code + number, no +)
  whatsapp: '8801765498585',
  // Where "ফিরে যান" sends people when there is no browser history (e.g. opened from a Meta ad)
  backUrl: 'https://www.facebook.com/',
  messages: {
    outside: 'আমাদের সেন্টার বর্তমানে শুধু ঢাকার বাসাবো, সবুজবাগ ও আশেপাশের এলাকায় সেবা দিচ্ছে। তাই এই মুহূর্তে আপনার এলাকায় সেবা দিতে পারছি না।',
    area: 'আমাদের সেন্টার বাসাবো, সবুজবাগ থানায়। আপনার এলাকা থেকে নিয়মিত থেরাপিতে আসা কষ্টকর হতে পারে, তাই এই মুহূর্তে আমরা কাছাকাছি এলাকার পরিবারদের অগ্রাধিকার দিচ্ছি।',
    age: 'আমাদের বর্তমান প্রোগ্রামগুলো ১ থেকে ১২ বছর বয়সী শিশুদের জন্য। আপনার আগ্রহের জন্য ধন্যবাদ।',
  },
};

// ok: false = not eligible; shows the notice instead of the Next button
const CITIES = [
  { value: 'dhaka', label: 'ঢাকা' },
  { value: 'outside', label: 'ঢাকার বাইরে', ok: false },
];
const AREAS = [
  { value: 'basabo', label: 'বাসাবো / সবুজবাগ / মুগদা', sub: 'সেন্টারের একদম কাছে' },
  { value: 'khilgaon', label: 'খিলগাঁও / গোড়ান / মালিবাগ / রামপুরা' },
  { value: 'motijheel', label: 'মতিঝিল / শাহজাহানপুর / যাত্রাবাড়ী / মানিকনগর' },
  { value: 'other_dhaka', label: 'ঢাকার অন্য কোনো এলাকা', ok: false },
];
const AGES = [
  { value: '1-2', label: '১–২ বছর' },
  { value: '3-6', label: '৩–৬ বছর' },
  { value: '7-12', label: '৭–১২ বছর' },
  { value: 'other', label: 'অন্য বয়স', ok: false },
];
const PROBLEMS = [
  { value: 'speech', icon: '🗣️', label: 'কথা বলে না বা খুব কম বলে' },
  { value: 'response', icon: '👀', label: 'ডাকলে সাড়া দেয় না / চোখে চোখ রাখে না' },
  { value: 'daily', icon: '🥄', label: 'দৈনন্দিন কাজ নিজে করতে পারে না', sub: 'খাওয়া, জামা পরা, টয়লেট ইত্যাদি' },
  { value: 'behavior', icon: '⚡', label: 'অতিরিক্ত চঞ্চল / জেদ বা আচরণে সমস্যা' },
  { value: 'focus', icon: '🎯', label: 'মনোযোগ কম / বসে থাকতে পারে না' },
  { value: 'other', icon: '✏️', label: 'অন্য সমস্যা' },
];
const STEP_NAMES = { 1: 'লোকেশন ও বয়স', 2: 'শিশুর তথ্য', 3: 'যোগাযোগ' };
const SCREENING_DETAILS = [
  {
    title: 'অভিজ্ঞ প্রফেশনালদের সরাসরি চেকআপ',
    desc: 'আমাদের স্পিচ, অকুপেশনাল ও আচরণ (ABA) থেরাপি বিশেষজ্ঞরা সরাসরি আপনার শিশুর কথা বলা, মনোযোগ, আচরণ ও দৈনন্দিন দক্ষতা পর্যবেক্ষণ করবেন।',
  },
  {
    title: 'কোনো ফি বা বাধ্যবাধকতা নেই',
    desc: 'এই প্রাথমিক স্ক্রিনিং ও কনসালটেশন সম্পূর্ণ ফ্রি। চেকআপের পর থেরাপি নেওয়ার কোনো বাধ্যবাধকতা নেই।',
  },
  {
    title: 'স্পষ্ট ধারণা ও পরবর্তী গাইডলাইন',
    desc: 'শিশুর বর্তমান অবস্থা বুঝে বাসায় কী করবেন এবং বিশেষজ্ঞ সহায়তা প্রয়োজন কি না, সে বিষয়ে স্পষ্ট পরামর্শ দেওয়া হবে।',
  },
];

const BN = '০১২৩৪৫৬৭৮৯';
const bn = (n) => String(n).replace(/\d/g, (d) => BN[d]);
const toEn = (s) => String(s).replace(/[০-৯]/g, (d) => BN.indexOf(d));
const normPhone = (v) => {
  let p = toEn(v).replace(/[^\d]/g, '');
  if (p.startsWith('880')) p = p.slice(2);
  else if (p.startsWith('88')) p = p.slice(2);
  return p;
};
const phoneOk = (v) => /^01[3-9]\d{8}$/.test(normPhone(v));
const find = (list, v) => list.find((x) => x.value === v);

const Tick = () => (
  <span className="tick">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5"><path d="M20 6 9 17l-5-5" /></svg>
  </span>
);
const Check = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M20 6 9 17l-5-5" /></svg>
);

// One radio/checkbox option card
const Opt = ({ type = 'radio', name, value, checked, onChange, children }) => (
  <label className="opt">
    <input type={type} name={name} value={value} checked={checked} onChange={onChange} />
    <span className="opt-body">
      <Tick />
      {children}
    </span>
  </label>
);

export default function FreeScreeningPage() {
  const [step, setStep] = useState(1);
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [ageGroup, setAgeGroup] = useState('');
  const [problems, setProblems] = useState([]);
  const [problemText, setProblemText] = useState('');
  const [childName, setChildName] = useState('');
  const [ageYears, setAgeYears] = useState('');
  const [ageMonths, setAgeMonths] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [phone, setPhone] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [errors, setErrors] = useState({});
  const [sendError, setSendError] = useState('');
  const [sending, setSending] = useState(false);

  const cardRef = useRef(null);
  const areaRef = useRef(null);
  const ageRef = useRef(null);
  const noticeRef = useRef(null);
  const otherRef = useRef(null);

  // Step 1: which questions are visible and whether the visitor is eligible
  const s1 = useMemo(() => {
    if (!city) return { show: [], done: false };
    if (find(CITIES, city)?.ok === false) return { show: [], stop: 'outside' };
    if (!area) return { show: ['area'], done: false };
    if (find(AREAS, area)?.ok === false) return { show: ['area'], stop: 'area' };
    if (!ageGroup) return { show: ['area', 'age'], done: false };
    if (find(AGES, ageGroup)?.ok === false) return { show: ['area', 'age'], stop: 'age' };
    return { show: ['area', 'age'], done: true };
  }, [city, area, ageGroup]);

  // Gently bring a newly revealed question (or the notice) into view
  const scrollSoon = (ref) => setTimeout(() => ref.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60);
  useEffect(() => { if (s1.stop) scrollSoon(noticeRef); }, [s1.stop]);

  const goTo = (n) => {
    setStep(n);
    setErrors({});
    setTimeout(() => cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30);
  };

  const pickCity = (v) => {
    setCity(v);
    if (v === 'outside') { setArea(''); setAgeGroup(''); }
    else if (!area) scrollSoon(areaRef);
  };
  const pickArea = (v) => {
    const wasEmpty = !area;
    setArea(v);
    if (wasEmpty && find(AREAS, v)?.ok !== false) scrollSoon(ageRef);
  };
  const toggleProblem = (v) => {
    setProblems((prev) => (prev.includes(v) ? prev.filter((x) => x !== v) : [...prev, v]));
    setErrors((e) => ({ ...e, problem: false }));
    if (v === 'other' && !problems.includes('other')) setTimeout(() => otherRef.current?.focus(), 50);
  };

  const goBackOut = () => {
    if (window.history.length > 1) window.history.back();
    else window.location.href = CONFIG.backUrl;
  };

  const otherOnly = problems.includes('other') && !problemText.trim() && problems.length === 1;

  const validate = (n) => {
    const e = {};
    if (n === 2) {
      if (problems.length === 0 || otherOnly) e.problem = true;
      if (childName.trim().length < 2) e.childName = true;
      if (ageYears === '') e.childAge = true;
    }
    if (n === 3) {
      if (guardianName.trim().length < 2) e.guardianName = true;
      if (!phoneOk(phone)) e.phone = true;
    }
    setErrors(e);
    if (Object.keys(e).length) {
      setTimeout(() => document.querySelector('.fs .has-err')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 30);
      return false;
    }
    return true;
  };

  const submitLead = async () => {
    if (honeypot) return; // bot
    setSending(true);
    setSendError('');
    const params = new URLSearchParams(window.location.search);
    const tracking = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'fbclid']
      .filter((k) => params.get(k))
      .map((k) => `${k}=${params.get(k)}`)
      .join('&');
    const problemLabels = problems.map((v) => find(PROBLEMS, v).label);
    const notes = [
      `শহর: ${find(CITIES, city)?.label || ''}`,
      `এলাকা: ${find(AREAS, area)?.label || ''}`,
      `বয়সের গ্রুপ: ${find(AGES, ageGroup)?.label || ''}`,
      `সমস্যা: ${problemLabels.join(', ')}`,
      problemText.trim() ? `অন্য সমস্যা: ${problemText.trim()}` : '',
      tracking ? `Tracking: ${tracking}` : '',
    ].filter(Boolean).join('\n');

    const metaEventId = createMetaEventId('lead');
    const res = await submitInquiry({
      parentName: guardianName.trim(),
      childName: childName.trim(),
      childAge: `${ageYears} বছর ${ageMonths || 0} মাস`,
      phone: `+88${normPhone(phone)}`,
      service: 'Free Screening',
      notes,
      source: params.get('utm_source') ? `free-screening (${params.get('utm_source')})` : 'free-screening',
      metaEventId,
      ...getMetaBrowserIds(),
    });
    setSending(false);
    if (!res.success) {
      setErrors({ phone: true });
      setSendError('পাঠানো যায়নি — ইন্টারনেট চেক করে আবার চেষ্টা করুন');
      return;
    }
    trackMetaFormConversion(
      'Lead',
      {
        content_name: 'Free Screening',
        content_category: 'free-screening',
      },
      metaEventId
    );
    goTo('done');
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (step === 1) { if (s1.done) goTo(2); return; }
    if (!validate(step)) return;
    if (step < 3) { goTo(step + 1); return; }
    await submitLead();
  };

  const isDone = step === 'done';
  const err = (k) => (errors[k] ? ' has-err' : '');

  return (
    <div className="fs">
      <div className="bg-deco" aria-hidden="true"><span className="b1" /><span className="b2" /><span className="b3" /></div>

      <div className="wrap">
        {/* Brand (intentionally no menu / links: keep the visitor focused) */}
        <div className="brand">
          <img src="/assets/img/logo.png" alt="Cares Bangladesh" className="brand-logo" />
          <div className="brand-sub brand-sub-side">শিশু থেরাপি ও<br />ডেভেলপমেন্ট সেন্টার</div>
        </div>

        {!isDone && (
          <section className="hero">
            <span className="badge">সম্পূর্ণ ফ্রি</span>
            <h1>আপনার শিশুর জন্য <em>ফ্রি স্ক্রিনিং</em> ও কনসালটেশন</h1>
            <p>আমাদের অভিজ্ঞ প্রফেশনালদের দিয়ে আপনার শিশুর সম্পূর্ণ ফ্রি চেকআপ ও পরামর্শ — মাত্র ৩টি ছোট ধাপ, ১ মিনিটেরও কম সময় লাগবে।</p>
            <ul className="perks">
              {['স্পিচ ও ল্যাঙ্গুয়েজ থেরাপি', 'অকুপেশনাল থেরাপি', 'ABA (আচরণ) থেরাপি', 'প্রি-স্কুল'].map((p) => (
                <li key={p}><Check />{p}</li>
              ))}
            </ul>
            <div className="center-pill">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" /></svg>
              <div><b>আমাদের সেন্টার</b><span>ঝিনুক, বাসাবো, সবুজবাগ থানা, ঢাকা</span></div>
            </div>
          </section>
        )}

        <main className="card" ref={cardRef}>
          {!isDone && (
            <div className="progress">
              <div className="progress-top"><b>ধাপ {bn(step)} / ৩</b><span>{STEP_NAMES[step]}</span></div>
              <div className="bars">{[1, 2, 3].map((n) => <i key={n} className={n <= step ? 'on' : ''} />)}</div>
            </div>
          )}

          <form onSubmit={onSubmit} noValidate autoComplete="on">
            {/* honeypot (bots fill it, humans never see it) */}
            <input type="text" name="website" className="sr-only" tabIndex={-1} autoComplete="off" aria-hidden="true" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} />

            {step === 1 && (
              <section className="step">
                <div className="q">
                  <div className="q-title">আপনি কোথায় থাকেন?</div>
                  <div className="opts two" role="radiogroup">
                    {CITIES.map((o) => (
                      <Opt key={o.value} name="city" value={o.value} checked={city === o.value} onChange={() => pickCity(o.value)}>{o.label}</Opt>
                    ))}
                  </div>
                </div>

                {s1.show.includes('area') && (
                  <div className="q" ref={areaRef}>
                    <div className="q-title">ঢাকায় আপনার এলাকা কোনটি?</div>
                    <div className="q-hint">আপনার বাসার সবচেয়ে কাছের এলাকাটি বেছে নিন</div>
                    <div className="opts" role="radiogroup">
                      {AREAS.map((o) => (
                        <Opt key={o.value} name="area" value={o.value} checked={area === o.value} onChange={() => pickArea(o.value)}>
                          {o.sub ? <span>{o.label}<small>{o.sub}</small></span> : o.label}
                        </Opt>
                      ))}
                    </div>
                  </div>
                )}

                {s1.show.includes('age') && (
                  <div className="q" ref={ageRef}>
                    <div className="q-title">আপনার শিশুর বয়স কত?</div>
                    <div className="opts two" role="radiogroup">
                      {AGES.map((o) => (
                        <Opt key={o.value} name="ageGroup" value={o.value} checked={ageGroup === o.value} onChange={() => setAgeGroup(o.value)}>{o.label}</Opt>
                      ))}
                    </div>
                  </div>
                )}

                {s1.stop && (
                  <div className="notice" role="alert" ref={noticeRef}>
                    <h3>🙏 <span>দুঃখিত</span></h3>
                    <p>{CONFIG.messages[s1.stop]}</p>
                    <button type="button" className="btn btn-dark" onClick={goBackOut}>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M15 18l-6-6 6-6" /></svg>
                      ফিরে যান
                    </button>
                  </div>
                )}
              </section>
            )}

            {step === 2 && (
              <section className="step">
                <div className={`q${err('problem')}`}>
                  <div className="q-title">আপনার শিশুর কোন সমস্যাগুলো দেখছেন?</div>
                  <div className="q-hint">একাধিক বেছে নিতে পারেন</div>
                  <div className="opts">
                    {PROBLEMS.map((o) => (
                      <Opt key={o.value} type="checkbox" name="problem" value={o.value} checked={problems.includes(o.value)} onChange={() => toggleProblem(o.value)}>
                        <span className="opt-ico" aria-hidden="true">{o.icon}</span>
                        {o.sub ? <span>{o.label}<small>{o.sub}</small></span> : o.label}
                      </Opt>
                    ))}
                  </div>
                  {problems.includes('other') && (
                    <div className="other-box">
                      <label className="sr-only" htmlFor="problemText">অন্য সমস্যাটি লিখুন</label>
                      <textarea ref={otherRef} className="input" id="problemText" rows={3} maxLength={300} placeholder="সংক্ষেপে সমস্যাটি লিখুন…" value={problemText} onChange={(e) => { setProblemText(e.target.value); setErrors((x) => ({ ...x, problem: false })); }} />
                    </div>
                  )}
                  <div className="err">{otherOnly ? 'সমস্যাটি সংক্ষেপে লিখুন' : 'অন্তত একটি সমস্যা বেছে নিন'}</div>
                </div>

                <div className={`field${err('childName')}`}>
                  <label htmlFor="childName">শিশুর নাম</label>
                  <input className="input" type="text" id="childName" placeholder="যেমন: আরিয়ান" autoComplete="off" maxLength={60} value={childName} onChange={(e) => { setChildName(e.target.value); setErrors((x) => ({ ...x, childName: false })); }} />
                  <div className="err">শিশুর নাম লিখুন</div>
                </div>

                <div className={`field${err('childAge')}`}>
                  <span className="label">শিশুর সঠিক বয়স</span>
                  <div className="row2" role="group">
                    <label className="sr-only" htmlFor="ageYears">বছর</label>
                    <select className="select input" id="ageYears" value={ageYears} onChange={(e) => { setAgeYears(e.target.value); setErrors((x) => ({ ...x, childAge: false })); }}>
                      <option value="">বছর</option>
                      {Array.from({ length: 12 }, (_, i) => i + 1).map((y) => <option key={y} value={y}>{bn(y)} বছর</option>)}
                    </select>
                    <label className="sr-only" htmlFor="ageMonths">মাস</label>
                    <select className="select input" id="ageMonths" value={ageMonths} onChange={(e) => setAgeMonths(e.target.value)}>
                      <option value="">মাস</option>
                      {Array.from({ length: 12 }, (_, m) => <option key={m} value={m}>{bn(m)} মাস</option>)}
                    </select>
                  </div>
                  <div className="err">বয়সের বছর বেছে নিন</div>
                </div>
              </section>
            )}

            {step === 3 && (
              <section className="step">
                <div className="q">
                  <div className="q-title">শেষ ধাপ! কোন নম্বরে আপনাকে কল করব?</div>
                  <div className="q-hint">ফ্রি স্ক্রিনিংয়ের সময় ঠিক করতে আমাদের প্রতিনিধি কল করবেন</div>
                </div>

                <div className={`field${err('guardianName')}`}>
                  <label htmlFor="guardianName">অভিভাবকের নাম</label>
                  <input className="input" type="text" id="guardianName" placeholder="আপনার নাম" autoComplete="name" maxLength={60} value={guardianName} onChange={(e) => { setGuardianName(e.target.value); setErrors((x) => ({ ...x, guardianName: false })); }} />
                  <div className="err">আপনার নাম লিখুন</div>
                </div>

                <div className={`field${err('phone')}`}>
                  <label htmlFor="phone">মোবাইল নম্বর</label>
                  <div className="phone">
                    <span className="cc" aria-hidden="true">🇧🇩 +88</span>
                    <input className="input" type="tel" id="phone" inputMode="numeric" autoComplete="tel-national" placeholder="01XXXXXXXXX" maxLength={14} value={phone}
                      onChange={(e) => { setPhone(toEn(e.target.value).replace(/[^\d]/g, '')); setErrors((x) => ({ ...x, phone: false })); setSendError(''); }} />
                  </div>
                  <div className="err">{sendError || 'সঠিক ১১ সংখ্যার মোবাইল নম্বর দিন (যেমন 017XXXXXXXX)'}</div>
                </div>

                <p className="privacy">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg>
                  আপনার তথ্য সম্পূর্ণ গোপন থাকবে এবং শুধু আপনার শিশুর স্ক্রিনিংয়ের জন্য ব্যবহার হবে।
                </p>
              </section>
            )}

            {isDone && (
              <section className="step">
                <div className="done">
                  <div className="done-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6"><path d="M20 6 9 17l-5-5" /></svg></div>
                  <h2>ধন্যবাদ {guardianName.trim().split(' ')[0]}!<br />আপনার তথ্য পেয়েছি</h2>
                  <p>আমাদের একজন প্রতিনিধি <b>২৪ ঘণ্টার মধ্যে</b> আপনাকে কল করবেন।</p>
                  <ul className="next-list">
                    <li><span className="n">১</span><span>আপনার সুবিধামতো সময়ে <b>ফ্রি স্ক্রিনিং</b>-এর সময় ঠিক করা হবে</span></li>
                    <li><span className="n">২</span><span>বিশেষজ্ঞ থেরাপিস্ট আপনার শিশুকে দেখবেন</span></li>
                    <li><span className="n">৩</span><span>শিশুর কী প্রয়োজন, সে অনুযায়ী <b>ফ্রি কনসালটেশন ও গাইডলাইন</b> দেওয়া হবে</span></li>
                  </ul>
                  <p style={{ fontSize: '13.5px', marginTop: 10 }}>কলটি মিস করবেন না — অপরিচিত নম্বর থেকে কল আসতে পারে।</p>
                </div>
              </section>
            )}

            {!isDone && !(step === 1 && s1.stop) && (
              <div className="actions">
                {step !== 1 && (
                  <button type="button" className="btn btn-ghost" aria-label="আগের ধাপ" onClick={() => goTo(step - 1)}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"><path d="M15 18l-6-6 6-6" /></svg>
                  </button>
                )}
                <button type="submit" className="btn btn-primary" disabled={(step === 1 && !s1.done) || sending}>
                  {sending ? <span className="spinner" aria-hidden="true" /> : <span>{step === 3 ? 'ফ্রি স্ক্রিনিং বুক করুন' : 'পরবর্তী ধাপ'}</span>}
                </button>
              </div>
            )}
          </form>
        </main>

        {!isDone && (
          <section className="info-card" aria-labelledby="screening-details-title">
            <span className="info-eyebrow">ফ্রি স্ক্রিনিং সম্পর্কে জানুন</span>
            <h2 id="screening-details-title">আপনার শিশুর জন্য ফ্রি স্ক্রিনিং মানে কী?</h2>
            <p className="info-lead">
              <strong>আমাদের অভিজ্ঞ প্রফেশনালদের দিয়ে আপনার শিশুর সম্পূর্ণ ফ্রি চেকআপ।</strong> কোনো ফি ছাড়াই আপনার শিশুর বিকাশ, কথা বলা, আচরণ ও দৈনন্দিন দক্ষতা দেখে আমাদের বিশেষজ্ঞ টিম সঠিক পরামর্শ দেবেন।
            </p>
            <ul className="info-list">
              {SCREENING_DETAILS.map((item) => (
                <li key={item.title}>
                  <span className="info-ico" aria-hidden="true"><Check /></span>
                  <div>
                    <b>{item.title}</b>
                    <span>{item.desc}</span>
                  </div>
                </li>
              ))}
            </ul>
            <p className="info-note">১–১২ বছর বয়সী শিশুদের জন্য · সম্পূর্ণ গোপনীয় ও যত্নশীল পরিবেশে চেকআপ</p>
          </section>
        )}

        <p className="foot">© Cares Bangladesh · ঝিনুক, বাসাবো, সবুজবাগ, ঢাকা</p>
      </div>

      <a
        className="wa-float"
        href={`https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent('আসসালামু আলাইকুম, আমি ফ্রি স্ক্রিনিং সম্পর্কে জানতে চাই।')}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="WhatsApp-এ মেসেজ দিন"
      >
        <svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true"><path d="M16.04 3C8.86 3 3.03 8.82 3.03 16c0 2.3.6 4.54 1.75 6.52L3 29l6.65-1.74A12.9 12.9 0 0 0 16.04 29C23.2 29 29 23.18 29 16S23.2 3 16.04 3Zm0 23.6c-2.03 0-4.02-.55-5.75-1.58l-.41-.25-3.95 1.03 1.05-3.85-.27-.4A10.56 10.56 0 0 1 5.4 16c0-5.86 4.77-10.62 10.64-10.62 5.86 0 10.6 4.76 10.6 10.62 0 5.87-4.75 10.6-10.6 10.6Zm5.82-7.95c-.32-.16-1.89-.93-2.18-1.04-.3-.1-.5-.16-.72.16-.21.32-.82 1.04-1 1.25-.19.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.6-1.9-1.78-2.21-.19-.32-.02-.5.14-.65.14-.15.32-.37.48-.56.16-.18.21-.32.32-.53.1-.21.05-.4-.03-.56-.08-.16-.72-1.73-.98-2.37-.26-.62-.52-.54-.72-.55h-.61c-.21 0-.56.08-.85.4-.29.32-1.12 1.09-1.12 2.66s1.15 3.09 1.31 3.3c.16.21 2.26 3.45 5.47 4.84.77.33 1.36.53 1.83.68.77.24 1.47.21 2.02.13.62-.09 1.89-.77 2.16-1.52.27-.74.27-1.38.19-1.52-.08-.13-.29-.21-.61-.37Z" /></svg>
      </a>
    </div>
  );
}
