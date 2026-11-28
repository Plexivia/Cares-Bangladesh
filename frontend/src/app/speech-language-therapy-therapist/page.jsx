'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import PageHeader from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Calendar, Users, Brain, Globe, Activity, MessageSquare, Quote, Filter, ChevronDown } from 'lucide-react';
import { getTeam } from '@/lib/api';

const categories = [
  { name: 'All', icon: Users, short: 'All' },
  { name: 'ABA/ Behavior Therapist', icon: Brain, short: 'ABA / Behavior' },
  { name: 'International Supervisors', icon: Globe, short: 'Intl. Supervisors' },
  { name: 'Occupational Therapist', icon: Activity, short: 'Occupational' },
  { name: 'Speech and Language Therapist', icon: MessageSquare, short: 'Speech & Language' },
];

// Works for dashboard data (position field) and the bundled fallback list (role text)
const positionOf = (m) => {
  if (m.position && m.position !== 'member') return m.position;
  const role = String(m.role || '').toLowerCase();
  if (role.includes('founder & chairman') || role.startsWith('founder')) return 'founder';
  if (role.includes('managing director')) return 'managing-director';
  return 'member';
};

const paragraphs = (text) => String(text || '').split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

// Large profile block for the founder and the managing director
const LeaderSection = ({ member, label, reverse }) => {
  const bio = paragraphs(member.fullBio || member.bio);
  const specialties = Array.isArray(member.specialties) ? member.specialties : [];
  return (
    <div className="bg-white rounded-[2rem] border border-slate-100 shadow-sm overflow-hidden">
      <div className={`flex flex-col ${reverse ? 'md:flex-row-reverse' : 'md:flex-row'}`}>
        <div className="md:w-2/5 bg-gradient-to-br from-primary/10 via-amber-50 to-slate-50 p-6 sm:p-10 flex items-center justify-center">
          <div className="w-48 h-48 sm:w-64 sm:h-64 rounded-full overflow-hidden border-[6px] border-amber-400 shadow-xl bg-slate-100">
            <img
              src={member.image}
              alt={member.name}
              className="w-full h-full object-cover"
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = '/assets/img/user.svg';
              }}
            />
          </div>
        </div>
        <div className="md:w-3/5 p-6 sm:p-10 space-y-5">
          <div className="space-y-1.5">
            <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-secondary bg-amber-100/70 px-3 py-1 rounded-full font-sans">
              {label}
            </span>
            <h2 className="font-sans font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight">{member.name}</h2>
            <p className="text-sm font-semibold text-primary font-sans">{member.role}</p>
          </div>

          {member.message && (
            <blockquote className="relative pl-5 border-l-4 border-amber-400 text-slate-800 italic font-sans text-base sm:text-lg leading-relaxed">
              <Quote className="w-6 h-6 text-amber-400 mb-1" />
              {member.message}
            </blockquote>
          )}

          <div className="space-y-3">
            {bio.map((p, i) => (
              <p key={i} className="text-sm sm:text-[15px] text-slate-700 font-sans leading-relaxed">{p}</p>
            ))}
          </div>

          {specialties.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {specialties.map((s) => (
                <span key={s} className="text-xs font-semibold font-sans px-3 py-1.5 rounded-full bg-primary/10 text-primary">{s}</span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// Clinical team directory: founder, managing director, then the filterable therapist grid
const TeamPage = () => {
  const [activeCategory, setActiveCategory] = useState('All');
  const [team, setTeam] = useState([]);

  useEffect(() => {
    getTeam().then((data) => {
      setTeam(Array.isArray(data) ? data : []);
    });
  }, []);

  const founder = team.find((m) => positionOf(m) === 'founder');
  const director = team.find((m) => positionOf(m) === 'managing-director');
  const members = team.filter((m) => m !== founder && m !== director);

  const countFor = (name) => (name === 'All' ? members.length : members.filter((m) => m.category === name).length);

  const filteredTeam = activeCategory === 'All'
    ? members
    : members.filter((m) => m.category === activeCategory);

  return (
    <>
      <PageHeader
        title="Meet Our Clinical Team"
        subtitle="Dedicated Therapists & Educators Committed to Your Child's Success"
        breadcrumb={[{ name: 'Meet The Team' }]}
      />

      {(founder || director) && (
        <section className="pt-14 md:pt-20 bg-slate-50/70">
          <div className="container mx-auto px-4 sm:px-6 max-w-6xl space-y-8">
            {founder && <LeaderSection member={founder} label="Founder & Chairman" />}
            {director && <LeaderSection member={director} label="Managing Director" reverse />}
          </div>
        </section>
      )}

      <section className="py-14 md:py-20 bg-slate-50/70">
        <div className="container mx-auto px-4 sm:px-6">
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-8 md:mb-10">
            <h2 className="font-flavors text-3xl sm:text-4xl md:text-5xl text-primary tracking-wide">
              Skilled Professional Therapists & Educators
            </h2>

            <p className="text-slate-700 text-sm sm:text-base font-sans leading-relaxed max-w-2xl mx-auto">
              Our team is committed to empowering children with diverse needs by offering personalized evaluations and comprehensive services, helping them reach their full potential and lead independent lives.
            </p>
          </div>

          <div className="max-w-5xl mx-auto mb-10 md:mb-12">
            {/* Phones: a dropdown */}
            <div className="md:hidden max-w-sm mx-auto">
              <label htmlFor="team-filter" className="sr-only">Filter by specialty</label>
              <div className="relative">
                <Filter className="w-4 h-4 text-primary absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="team-filter"
                  value={activeCategory}
                  onChange={(e) => setActiveCategory(e.target.value)}
                  className="w-full appearance-none bg-white border border-slate-200 rounded-full pl-11 pr-10 py-3 font-sans font-semibold text-sm text-slate-800 shadow-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  {categories.map((cat) => (
                    <option key={cat.name} value={cat.name}>
                      {cat.name === 'All' ? 'All Specialists' : cat.name} ({countFor(cat.name)})
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-4 h-4 text-slate-500 absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Tablets and up: one row of buttons */}
            <div className="hidden md:flex flex-nowrap justify-center gap-2 lg:gap-3">
              {categories.map((cat) => {
                const Icon = cat.icon;
                const isActive = activeCategory === cat.name;
                return (
                  <button
                    key={cat.name}
                    onClick={() => setActiveCategory(cat.name)}
                    className={`shrink-0 inline-flex items-center gap-2 px-4 lg:px-5 py-2.5 rounded-full font-sans font-semibold text-sm whitespace-nowrap transition-all duration-200 cursor-pointer ${
                      isActive
                        ? 'bg-primary text-white shadow-md shadow-primary/25'
                        : 'bg-white text-slate-700 hover:text-primary border border-slate-200'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-primary'}`} />
                    <span>{cat.short}</span>
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {countFor(cat.name)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="text-center mt-4 text-xs font-semibold text-slate-500 font-sans">
              Showing {filteredTeam.length} clinical specialists
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-7">
            {filteredTeam.map((member) => (
              <div
                key={member.id || member.name}
                className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-start text-center group hover:-translate-y-1.5 h-full relative"
              >
                <div className="relative w-32 h-32 mx-auto rounded-full overflow-hidden border-4 border-amber-400 shadow-md bg-slate-100 group-hover:scale-105 transition-transform shrink-0 mb-4">
                  <img
                    src={member.image}
                    alt={member.name}
                    className="w-full h-full object-cover"
                    loading="lazy"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/assets/img/user.svg';
                    }}
                  />
                </div>

                <h3 className="font-sans font-bold text-base sm:text-lg text-slate-900 group-hover:text-primary transition-colors tracking-tight min-h-[2.8rem] flex items-center justify-center leading-snug mb-1">
                  {member.name}
                </h3>

                <div className="text-xs font-semibold text-secondary min-h-[2.4rem] flex items-center justify-center leading-tight mb-3 px-2 font-sans">
                  {member.role}
                </div>

                <p className="text-xs text-slate-700 font-sans leading-relaxed flex-grow">
                  {member.bio}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-20 p-8 sm:p-12 rounded-[2.5rem] bg-gradient-to-r from-[#00364d] via-[#004460] to-[#002e42] text-white text-center space-y-5 shadow-2xl relative overflow-hidden">
            <h3 className="font-flavors text-3xl sm:text-4xl text-amber-300">
              Ready to Help Your Child Flourish?
            </h3>
            <p className="text-sm sm:text-base text-slate-200 max-w-xl mx-auto font-sans leading-relaxed">
              Schedule an initial consultation and clinical evaluation with our experienced specialists to determine the optimal care plan for your child.
            </p>
            <div className="pt-2">
              <Link href="/book-a-tour" className="inline-block">
                <Button
                  variant="accent"
                  size="lg"
                  className="rounded-full font-bold shadow-lg hover:shadow-2xl px-9 py-6 text-base bg-amber-500 hover:bg-amber-600 text-white transition-all hover:scale-105 cursor-pointer"
                >
                  <Calendar className="w-5 h-5 mr-2" />
                  <span>Book An Evaluation Today</span>
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default TeamPage;
