import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Sparkles } from 'lucide-react';
import api from '../services/api';
import LandingPageRenderer from '../components/LandingPageRenderer';
import { PageLoader } from '../components/ui/Spinner';
import { useToast } from '../context/ToastContext';

export default function PublicEventPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get(`/public/events/${slug}`)
      .then((res) => setData(res.data))
      .catch((err) => {
        setError(
          err.response?.data?.message ||
            'This event page could not be found or is not currently published.'
        );
      })
      .finally(() => setLoading(false));
  }, [slug]);

  const handleRegistrationSubmit = async ({ ticketCategoryId, responses }) => {
    const res = await api.post(`/public/events/${slug}/register`, {
      ticketCategoryId,
      responses,
    });
    toast.success('Registration confirmed! Your free ticket is ready.');
    navigate(`/registration/${res.data.registration.registrationId}`, {
      state: {
        registration: res.data.registration,
        event: res.data.event,
      },
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <PageLoader label="Loading event page..." />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-6 text-center">
        <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-slate-200 shadow-card">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Event Unavailable</h1>
          <p className="text-sm text-slate-500 mt-2">{error}</p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Eventify Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Subtle Top Eventify Bar */}
      <div className="bg-white/95 backdrop-blur-sm border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-14 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </span>
            Eventify
          </Link>

          {data.registrationState?.isOpen ? (
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('event-registration-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
            >
              Register Free
            </button>
          ) : (
            <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-xs font-semibold">
              Registrations Closed
            </span>
          )}
        </div>
      </div>

      <LandingPageRenderer
        event={data.event}
        organization={data.organization}
        landingPage={data.landingPage}
        registrationForm={data.registrationForm}
        ticketCategories={data.ticketCategories}
        registrationState={data.registrationState}
        onSubmitRegistration={handleRegistrationSubmit}
        previewMode={false}
      />
    </div>
  );
}
