'use client';

import React, { useState } from 'react';
import PageHeader from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { MapPin, Phone, Mail, Clock, Send, CheckCircle2, Sparkles } from 'lucide-react';
import siteConfig from '@/data/siteConfig.json';
import { createMetaEventId, getMetaBrowserIds, trackMetaFormConversion } from '@/lib/metaPixel';
import { submitInquiry } from '@/lib/api';
import MetaViewContent from '@/components/shared/MetaViewContent';

// Specialized location and direct contact page with interactive inquiry form
const LocationPage = () => {
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [form, setForm] = useState({ name: '', phone: '', email: '', subject: '', message: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage('');

    const metaEventId = createMetaEventId('contact');
    const res = await submitInquiry({
      parentName: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      service: form.subject.trim() || 'Contact Inquiry',
      notes: form.message.trim(),
      source: 'location-contact-form',
      metaEventId,
      ...getMetaBrowserIds(),
    });

    setLoading(false);
    if (!res.success) {
      setErrorMessage(res.message || 'Unable to send your message. Please call us directly.');
      return;
    }

    trackMetaFormConversion(
      'Contact',
      {
        content_name: form.subject || 'Contact Inquiry',
        content_category: 'location-contact-form',
      },
      metaEventId
    );
    setSubmitted(true);
  };

  return (
    <>
      <MetaViewContent
        contentName="Speech & Language Therapy (Bangla)"
        contentCategory="location-contact-page"
      />
      <PageHeader
        title="Our Location & Contact"
        subtitle="Visit our specialized therapy center in Sabujbag, Basabo, Dhaka"
        breadcrumb={[{ name: 'Location' }]}
      />

      <section className="py-20 bg-white">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
            
            <div className="lg:col-span-5 space-y-6">
              <div className="inline-flex items-center space-x-2 px-3.5 py-1 rounded-full bg-accent/15 text-accent-orange text-xs font-bold">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Visit Us</span>
              </div>

              <h2 className="font-flavors text-4xl text-primary leading-tight">
                Get in Touch with Cares Bangladesh
              </h2>

              <p className="text-slate-600 text-sm leading-relaxed font-sans">
                Our clinic is conveniently located in Middle Basabo, Sabujbag, Dhaka with child-friendly facilities, sensory therapy rooms, and easy parking.
              </p>

              <div className="space-y-4 pt-2">
                <div className="flex items-start space-x-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-500 text-primary flex items-center justify-center shrink-0 shadow-xs">
                    <MapPin className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Address</h4>
                    <p className="text-xs sm:text-sm text-slate-600">{siteConfig.address}</p>
                  </div>
                </div>

                <div className="flex items-start space-x-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-500 text-primary flex items-center justify-center shrink-0 shadow-xs">
                    <Phone className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Phone & WhatsApp</h4>
                    <a href={`tel:${siteConfig.phone}`} className="text-xs sm:text-sm text-secondary font-semibold hover:underline">
                      {siteConfig.phone}
                    </a>
                  </div>
                </div>

                <div className="flex items-start space-x-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-500 text-primary flex items-center justify-center shrink-0 shadow-xs">
                    <Mail className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Email Support</h4>
                    <a href={`mailto:${siteConfig.email}`} className="text-xs sm:text-sm text-secondary font-semibold hover:underline">
                      {siteConfig.email}
                    </a>
                  </div>
                </div>

                <div className="flex items-start space-x-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-amber-400 to-amber-500 text-primary flex items-center justify-center shrink-0 shadow-xs">
                    <Clock className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Visiting Hours</h4>
                    <p className="text-xs sm:text-sm text-slate-600">{siteConfig.workingHours}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 bg-slate-50/80 p-8 rounded-3xl border border-slate-100 shadow-xs">
              <h3 className="font-flavors text-3xl text-primary mb-2">Send Us a Message</h3>
              <p className="text-xs text-slate-600 mb-6">
                Have questions or need to inquire about therapy slots? Send us a quick note.
              </p>

              {!submitted ? (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1">Your Name *</label>
                      <Input
                        required
                        placeholder="John Doe"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1">Phone Number *</label>
                      <Input
                        required
                        type="tel"
                        placeholder="+880 18..."
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1">Email Address</label>
                      <Input
                        type="email"
                        placeholder="name@example.com"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="text-xs font-semibold text-slate-700 block mb-1">Subject</label>
                      <Input
                        placeholder="e.g. Speech Therapy Inquiry"
                        value={form.subject}
                        onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">Message *</label>
                    <Textarea
                      required
                      rows={4}
                      placeholder="Write your message or inquiry here..."
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                    />
                  </div>

                  {errorMessage ? (
                    <p className="text-xs font-semibold text-rose-600">{errorMessage}</p>
                  ) : null}

                  <Button type="submit" variant="accent" size="lg" disabled={loading} className="font-bold shadow-md">
                    {loading ? 'Sending...' : 'Send Message'}
                  </Button>
                </form>
              ) : (
                <div className="py-12 text-center space-y-3">
                  <div className="w-14 h-14 rounded-full bg-green-100 text-green-600 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h4 className="font-flavors text-2xl text-primary">Message Sent Successfully!</h4>
                  <p className="text-xs text-slate-600 max-w-sm mx-auto">
                    Thank you for reaching out. Our team will review your message and respond shortly.
                  </p>
                </div>
              )}
            </div>

          </div>
          <div className="mt-16 rounded-3xl overflow-hidden border-2 border-slate-100 shadow-md h-96 w-full">
            <iframe
              title="Cares Bangladesh Location"
              src="https://maps.google.com/maps?q=117,+Middle+Basabo,+Sabujbag,+Dhaka+1214&t=&z=15&ie=UTF8&iwloc=&output=embed"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              allowFullScreen=""
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>

        </div>
      </section>
    </>
  );
};

export default LocationPage;
