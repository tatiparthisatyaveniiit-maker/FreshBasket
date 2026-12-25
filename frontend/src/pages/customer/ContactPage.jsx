import { useState } from 'react';
import { MapPin, Phone, Mail, Clock, Send, Loader2, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../../lib/api';
import { useToast } from '../../context/ToastContext';

export default function ContactPage() {
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', mobile: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await apiRequest('/auth/contact', { method: 'POST', body: form });
      setSent(true);
      setForm({ name: '', email: '', mobile: '', subject: '', message: '' });
      showToast('Message sent! Our shop owner will reply soon.');
    } catch (err) {
      showToast(err.message || 'Could not send message', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-fresh-600">
          Get In Touch
        </p>
        <h1 className="mt-1 font-display text-4xl font-bold text-fresh-950">Contact FreshBasket</h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-slate-600">
          Questions about seasonal fruits, bulk family orders, or delivery slots? We&apos;d love to help.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-5">
        <div className="space-y-4 lg:col-span-2">
          {[
            { icon: MapPin, label: 'Visit Our Shop', value: 'FreshBasket Market Hub, MG Road, Hyderabad — 500001' },
            { icon: Phone, label: 'Call / WhatsApp', value: '+91 98765 43210' },
            { icon: Mail, label: 'Email Us', value: 'owner@freshbasket.com' },
            { icon: Clock, label: 'Shop Timings', value: 'Monday – Sunday: 7:00 AM – 9:30 PM' },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="flex items-start gap-4 rounded-3xl border border-fresh-100 bg-white p-5 shadow-card">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-fresh-50 text-fresh-700">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{item.label}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">{item.value}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="rounded-[2rem] border border-fresh-100 bg-white p-6 shadow-card sm:p-8 lg:col-span-3">
          {sent ? (
            <div className="flex flex-col items-center py-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-fresh-100 text-fresh-700">
                <CheckCircle2 className="h-8 w-8" />
              </div>
              <h2 className="mt-4 font-display text-2xl font-bold text-slate-900">Message Received!</h2>
              <p className="mt-2 max-w-sm text-sm text-slate-600">
                Thank you for writing to FreshBasket. We&apos;ll get back to you shortly.
              </p>
              <button type="button" onClick={() => setSent(false)} className="btn-secondary mt-6">
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-fresh-950">Send a Message</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">Your Name *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">Email *</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">Mobile</label>
                  <input
                    type="tel"
                    value={form.mobile}
                    onChange={(e) => setForm((p) => ({ ...p, mobile: e.target.value }))}
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700">Subject</label>
                  <input
                    type="text"
                    value={form.subject}
                    onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                    placeholder="Order inquiry, bulk fruits..."
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-bold text-slate-700">Message *</label>
                <textarea
                  rows={4}
                  required
                  value={form.message}
                  onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
                  className="input-field resize-none"
                  placeholder="How can we help you today?"
                />
              </div>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
