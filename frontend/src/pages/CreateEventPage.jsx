import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  MapPin,
  UserCheck,
  Image as ImageIcon,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Upload,
  AlertCircle,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api from '../services/api';
import { Spinner } from '../components/ui/Spinner';

const CATEGORIES = [
  'Conference',
  'Workshop',
  'Hackathon',
  'Tech Fest',
  'Seminar',
  'Webinar',
  'Networking',
  'Cultural',
  'Sports',
  'Other',
];

const STEPS = [
  { id: 1, title: 'Basic Details', icon: Calendar },
  { id: 2, title: 'Location', icon: MapPin },
  { id: 3, title: 'Organizer Info', icon: UserCheck },
  { id: 4, title: 'Media & Finish', icon: ImageIcon },
];

export default function CreateEventPage() {
  const { organization } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Tech Fest',
    eventDate: '',
    startTime: '09:30',
    endTime: '17:00',
    mode: 'offline',
    venue: '',
    onlineLink: '',
    organizerName: organization?.name || '',
    contactEmail: organization?.email || '',
    contactPhone: organization?.phone || '',
  });

  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState('');
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState('');

  const validateStep = (currentStep) => {
    setError('');
    if (currentStep === 1) {
      if (!form.title.trim() || !form.description.trim() || !form.eventDate || !form.startTime || !form.endTime) {
        setError('Please complete all required basic event details.');
        return false;
      }
    }
    if (currentStep === 2) {
      if (!form.venue.trim()) {
        setError('Please enter a venue, city, or online platform name.');
        return false;
      }
    }
    if (currentStep === 3) {
      if (!form.organizerName.trim() || !form.contactEmail.trim() || !form.contactPhone.trim()) {
        setError('Please complete all organizer contact details.');
        return false;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.contactEmail.trim())) {
        setError('Please enter a valid contact email address.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(step)) setStep((s) => Math.min(4, s + 1));
  };

  const handleBack = () => {
    setError('');
    setStep((s) => Math.max(1, s - 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (step < 4) {
      handleNext();
      return;
    }
    if (!validateStep(1) || !validateStep(2) || !validateStep(3)) return;

    setSubmitting(true);
    setError('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k, v]) => fd.append(k, v));
      if (bannerFile) fd.append('banner', bannerFile);
      if (logoFile) fd.append('logo', logoFile);

      const res = await api.post('/events', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Event created! Customize your landing page, form, and tickets.');
      navigate(`/dashboard/events/${res.data.event._id}?tab=landing`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create event.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Create New Event</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Follow the 4 steps below to launch your event workspace.
          </p>
        </div>

        {/* Stepper */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-card">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {STEPS.map((s) => {
              const Icon = s.icon;
              const active = step === s.id;
              const completed = step > s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    if (s.id < step) setStep(s.id);
                  }}
                  className={`flex items-center gap-2.5 p-2.5 rounded-xl text-left transition-colors ${
                    active
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      : completed
                      ? 'bg-emerald-50/70 text-emerald-700'
                      : 'text-slate-400'
                  }`}
                >
                  <div
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : completed
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {completed ? <CheckCircle2 className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] uppercase tracking-wider font-semibold">Step {s.id}</p>
                    <p className="text-xs font-bold truncate">{s.title}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 sm:p-8 space-y-6"
        >
          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">1. Basic Event Details</h2>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Event Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g. TechFest Summit 2027"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Event Description <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Describe what attendees can expect, who should join, and key highlights..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Event Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:border-indigo-500"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Event Date <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={form.eventDate}
                    onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Start Time <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="time"
                    value={form.startTime}
                    onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    End Time <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="time"
                    value={form.endTime}
                    onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">2. Location Details</h2>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Event Format <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { value: 'offline', label: 'Offline (In-Person)' },
                    { value: 'online', label: 'Online (Virtual)' },
                    { value: 'hybrid', label: 'Hybrid' },
                  ].map((opt) => (
                    <button
                      type="button"
                      key={opt.value}
                      onClick={() => setForm({ ...form, mode: opt.value })}
                      className={`p-3 rounded-xl border text-sm font-medium transition-all ${
                        form.mode === opt.value
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {form.mode === 'online' ? 'Platform / Location Label' : 'Venue / Full Address'}{' '}
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  placeholder={
                    form.mode === 'online'
                      ? 'e.g. Zoom / YouTube Live'
                      : 'e.g. Bengaluru International Convention Centre'
                  }
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                />
              </div>

              {(form.mode === 'online' || form.mode === 'hybrid') && (
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Meeting / Stream Link (Optional)
                  </label>
                  <input
                    type="url"
                    value={form.onlineLink}
                    onChange={(e) => setForm({ ...form, onlineLink: e.target.value })}
                    placeholder="https://meet.google.com/..."
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900">3. Organizer Contact Details</h2>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  Organizer Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.organizerName}
                  onChange={(e) => setForm({ ...form, organizerName: e.target.value })}
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Contact Email <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    value={form.contactEmail}
                    onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">
                    Contact Phone <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    value={form.contactPhone}
                    onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-6">
              <h2 className="text-lg font-bold text-slate-900">4. Media Uploads</h2>
              <p className="text-sm text-slate-500">
                Upload a banner and logo for your event card and landing page (optional — you can also update these later).
              </p>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Event Banner Image
                </label>
                <div className="border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center bg-slate-50">
                  {bannerPreview ? (
                    <img
                      src={bannerPreview}
                      alt="Banner preview"
                      className="max-h-48 mx-auto rounded-xl object-cover mb-4"
                    />
                  ) : null}
                  <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50">
                    <Upload className="w-4 h-4" />
                    {bannerFile ? 'Replace Banner' : 'Choose Banner Image'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setBannerFile(f);
                          setBannerPreview(URL.createObjectURL(f));
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Event Logo / Badge
                </label>
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center">
                    {logoPreview ? (
                      <img src={logoPreview} alt="Logo" className="w-full h-full object-cover" />
                    ) : (
                      <ImageIcon className="w-6 h-6 text-slate-400" />
                    )}
                  </div>
                  <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50">
                    <Upload className="w-4 h-4" />
                    {logoFile ? 'Replace Logo' : 'Upload Event Logo'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setLogoFile(f);
                          setLogoPreview(URL.createObjectURL(f));
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="pt-6 border-t border-slate-100 flex items-center justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <ArrowLeft className="w-4 h-4" /> Back
              </button>
            ) : (
              <div />
            )}

            {step < 4 ? (
              <button
                key="wizard-next-btn"
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
              >
                Next Step <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                key="wizard-submit-btn"
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60"
              >
                {submitting && <Spinner size="sm" className="text-white" />}
                Create Event & Open Builder
              </button>
            )}
          </div>
        </form>
      </div>
    </DashboardLayout>
  );
}
