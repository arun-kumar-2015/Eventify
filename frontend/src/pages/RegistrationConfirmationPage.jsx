import React, { useState, useEffect } from 'react';
import { useParams, useLocation, Link } from 'react-router-dom';
import {
  CheckCircle2,
  Download,
  Printer,
  Calendar,
  MapPin,
  Ticket,
  User,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import api from '../services/api';
import { PageLoader } from '../components/ui/Spinner';

export default function RegistrationConfirmationPage() {
  const { registrationId } = useParams();
  const location = useLocation();

  const [registration, setRegistration] = useState(location.state?.registration || null);
  const [event, setEvent] = useState(location.state?.event || null);
  const [loading, setLoading] = useState(!location.state?.registration);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!registration) {
      api
        .get(`/public/registrations/${registrationId}`)
        .then((res) => {
          setRegistration(res.data.registration);
          setEvent(res.data.event);
        })
        .catch((err) => {
          setError(err.response?.data?.message || 'Registration confirmation not found.');
        })
        .finally(() => setLoading(false));
    }
  }, [registrationId, registration]);

  const downloadQrTicket = () => {
    const qrCanvas = document.getElementById('eventify-ticket-qr-canvas');
    // Build a complete downloadable PNG ticket card with event & participant info + QR
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 460;
    const ctx = canvas.getContext('2d');

    // Background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Header band
    ctx.fillStyle = '#4F46E5';
    ctx.fillRect(0, 0, canvas.width, 96);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 28px Inter, Arial, sans-serif';
    ctx.fillText('EVENTIFY — OFFICIAL ENTRY PASS', 36, 56);
    ctx.font = 'bold 18px Inter, Arial, sans-serif';
    ctx.fillText('FREE PASS', 760, 54);

    // Event & Participant details
    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 26px Inter, Arial, sans-serif';
    ctx.fillText((event?.title || 'Event').slice(0, 38), 36, 150);

    ctx.fillStyle = '#475569';
    ctx.font = '18px Inter, Arial, sans-serif';
    const eventDateStr = event?.eventDate
      ? new Date(event.eventDate).toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })
      : '';
    ctx.fillText(`Date: ${eventDateStr} (${event?.startTime || ''} - ${event?.endTime || ''})`, 36, 195);
    ctx.fillText(`Location: ${(event?.venue || '').slice(0, 48)}`, 36, 228);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 20px Inter, Arial, sans-serif';
    ctx.fillText(`Attendee: ${registration?.participantName || ''}`, 36, 285);
    ctx.fillStyle = '#4F46E5';
    ctx.font = 'bold 18px Inter, Arial, sans-serif';
    ctx.fillText(`Pass Type: ${registration?.ticketCategoryName || ''}`, 36, 320);
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 18px monospace';
    ctx.fillText(`Registration ID: ${registration?.registrationId || ''}`, 36, 360);

    // Draw QR code on the right
    if (qrCanvas) {
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineWidth = 2;
      ctx.strokeRect(615, 130, 240, 240);
      ctx.drawImage(qrCanvas, 635, 150, 200, 200);
      ctx.fillStyle = '#64748B';
      ctx.font = '14px Inter, Arial, sans-serif';
      ctx.fillText('Scan at Check-In', 678, 396);
    }

    const link = document.createElement('a');
    link.download = `${registration?.registrationId || 'ticket'}-eventify-pass.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <PageLoader label="Loading your ticket..." />
      </div>
    );
  }

  if (error || !registration) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center max-w-md">
          <h1 className="text-lg font-bold text-slate-900">Ticket Not Found</h1>
          <p className="text-sm text-slate-500 mt-2">{error}</p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
          >
            Go Home
          </Link>
        </div>
      </div>
    );
  }

  const formattedDate = event?.eventDate
    ? new Date(event.eventDate).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center justify-between print:hidden">
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900">
            <Sparkles className="w-4 h-4 text-indigo-600" /> Eventify
          </Link>
          {event?.slug && (
            <Link
              to={`/event/${event.slug}`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:underline"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Event Page
            </Link>
          )}
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-elevated overflow-hidden">
          {/* Success Banner */}
          <div className="bg-gradient-to-r from-indigo-600 to-violet-600 px-6 sm:px-8 py-8 text-white text-center">
            <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-emerald-300" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold">Registration Confirmed!</h1>
            <p className="mt-1.5 text-sm text-indigo-100">
              Your free spot is reserved. A confirmation email has been sent to{' '}
              <strong>{registration.participantEmail}</strong>.
            </p>
          </div>

          {/* Ticket Body */}
          <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
            <div className="md:col-span-2 space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Registration ID
                </p>
                <p className="text-xl font-mono font-bold text-indigo-600 mt-0.5">
                  {registration.registrationId}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100 text-sm">
                <div className="flex items-start gap-2.5">
                  <User className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Participant Name</p>
                    <p className="font-semibold text-slate-900">{registration.participantName}</p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Ticket className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Ticket Category</p>
                    <p className="font-semibold text-emerald-600">
                      {registration.ticketCategoryName} (FREE)
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Event & Date</p>
                    <p className="font-semibold text-slate-900">{event?.title}</p>
                    <p className="text-xs text-slate-500">
                      {formattedDate} &bull; {event?.startTime}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <p className="text-xs text-slate-400">Event Location</p>
                    <p className="font-semibold text-slate-900">{event?.venue}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* QR Pass */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col items-center justify-center text-center">
              <QRCodeCanvas
                id="eventify-ticket-qr-canvas"
                value={registration.qrToken || registration.registrationId}
                size={160}
                level="M"
                includeMargin={true}
              />
              <p className="text-[11px] font-semibold text-slate-500 mt-2">
                Scan QR Code at Event Check-In
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="px-6 sm:px-8 py-5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 print:hidden">
            <p className="text-xs text-slate-500">
              Keep this ticket handy for smooth entry on event day.
            </p>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Printer className="w-4 h-4" /> Print Ticket
              </button>
              <button
                type="button"
                onClick={downloadQrTicket}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-xs"
              >
                <Download className="w-4 h-4" /> Download QR Ticket
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
