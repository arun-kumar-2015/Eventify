import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  MapPin,
  Sparkles,
  CheckCircle2,
  User,
  Award,
  HelpCircle,
  Mail,
  Phone,
  ChevronDown,
  Globe,
  ExternalLink,
} from 'lucide-react';
import DynamicRegistrationWidget from './DynamicRegistrationWidget';
import { resolveAssetUrl } from '../services/api';

export default function LandingPageRenderer({
  event,
  organization,
  landingPage,
  registrationForm,
  ticketCategories = [],
  registrationState = { isOpen: true, closedReason: '' },
  onSubmitRegistration,
  previewMode = false,
}) {
  const [openFaq, setOpenFaq] = useState(0);

  const theme = landingPage?.theme || {};
  const templateName = landingPage?.templateName || 'modern-saas';
  const primaryColor = theme.primaryColor || '#4F46E5';
  const secondaryColor = theme.secondaryColor || '#0F172A';
  const accentColor = theme.accentColor || '#10B981';
  const backgroundColor = theme.backgroundColor || '#FFFFFF';
  const surfaceColor = theme.surfaceColor || '#F8FAFC';
  const textColor = theme.textColor || '#0F172A';
  const fontFamily = theme.fontFamily || 'Inter';
  const buttonRadius = theme.buttonRadius || 'rounded-lg';

  const daysUntil = event?.eventDate
    ? Math.max(0, Math.ceil((new Date(event.eventDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null;

  const sections = (landingPage?.sections || []).filter((s) => s.enabled !== false);
  const galleryImages = landingPage?.galleryImages || [];

  const formattedDate = event?.eventDate
    ? new Date(event.eventDate).toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : '';

  const scrollToRegistration = () => {
    const el = document.getElementById('event-registration-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const renderSection = (section, index) => {
    const data = section.data || {};
    const altBg = index % 2 === 1 ? surfaceColor : backgroundColor;

    switch (section.type) {
      case 'hero': {
        const heroBanner = resolveAssetUrl(data.bannerImage || event?.bannerUrl);
        const orgLogo = resolveAssetUrl(event?.logoUrl || organization?.logoUrl);
        const isCentered = templateName === 'conference-bold';
        const isMinimal = templateName === 'minimal-clean';

        return (
          <section
            key={section.id}
            style={{
              background: isMinimal
                ? surfaceColor
                : heroBanner
                ? undefined
                : `linear-gradient(135deg, ${secondaryColor} 0%, ${primaryColor} 100%)`,
              color: isMinimal ? textColor : '#FFFFFF',
            }}
            className="relative overflow-hidden border-b border-slate-200/60"
          >
            {heroBanner && !isMinimal && (
              <>
                <img
                  src={heroBanner}
                  alt={data.heading || event?.title}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0"
                  style={{
                    background: `linear-gradient(135deg, ${secondaryColor}E6 0%, ${primaryColor}BF 100%)`,
                  }}
                />
              </>
            )}

            <div
              className={`relative max-w-5xl mx-auto px-5 sm:px-8 py-16 sm:py-24 ${
                isCentered ? 'text-center flex flex-col items-center' : ''
              }`}
            >
              <div className={`flex flex-wrap items-center gap-3 mb-6 ${isCentered ? 'justify-center' : ''}`}>
                {orgLogo && (
                  <img
                    src={orgLogo}
                    alt={organization?.name}
                    className="w-10 h-10 rounded-xl object-cover bg-white p-0.5 shadow-sm"
                  />
                )}
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${
                    isMinimal
                      ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                      : 'bg-white/15 backdrop-blur-sm border border-white/20'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {data.badge || `${event?.category} • Free Registration`}
                </span>
                {data.showCountdown !== false && daysUntil !== null && daysUntil > 0 && (
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${
                      isMinimal
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-emerald-500/20 text-emerald-200 border border-emerald-300/30'
                    }`}
                  >
                    Starts in {daysUntil} {daysUntil === 1 ? 'day' : 'days'}
                  </span>
                )}
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight max-w-3xl">
                {data.heading || event?.title}
              </h1>

              <p
                className={`mt-4 text-base sm:text-lg max-w-2xl leading-relaxed ${
                  isMinimal ? 'opacity-80' : 'text-white/85'
                }`}
              >
                {data.subheading || event?.description}
              </p>

              <div
                className={`mt-8 flex flex-wrap gap-3 text-sm ${
                  isMinimal ? 'text-slate-700' : 'text-white/95'
                } ${isCentered ? 'justify-center' : ''}`}
              >
                <div
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border ${
                    isMinimal
                      ? 'bg-white border-slate-200 shadow-xs'
                      : 'bg-white/10 backdrop-blur-sm border-white/15'
                  }`}
                >
                  <Calendar className="w-4 h-4" />
                  <span>{formattedDate}</span>
                </div>
                <div
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border ${
                    isMinimal
                      ? 'bg-white border-slate-200 shadow-xs'
                      : 'bg-white/10 backdrop-blur-sm border-white/15'
                  }`}
                >
                  <Clock className="w-4 h-4" />
                  <span>
                    {event?.startTime} – {event?.endTime}
                  </span>
                </div>
                <div
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border ${
                    isMinimal
                      ? 'bg-white border-slate-200 shadow-xs'
                      : 'bg-white/10 backdrop-blur-sm border-white/15'
                  }`}
                >
                  <MapPin className="w-4 h-4" />
                  <span>{event?.venue}</span>
                </div>
              </div>

              <div
                className={`mt-8 flex flex-wrap items-center gap-4 ${
                  isCentered ? 'justify-center' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={scrollToRegistration}
                  style={{ backgroundColor: accentColor }}
                  className={`px-7 py-3.5 text-sm sm:text-base font-bold text-white shadow-lg hover:opacity-95 transition-all ${buttonRadius}`}
                >
                  {data.ctaText || 'Register Now — Free'}
                </button>
                <span className={`text-xs sm:text-sm ${isMinimal ? 'text-slate-500' : 'text-white/80'}`}>
                  Organized by <strong>{organization?.name || event?.organizerName}</strong>
                </span>
              </div>
            </div>
          </section>
        );
      }

      case 'about':
        return (
          <section key={section.id} style={{ backgroundColor: altBg }} className="py-14 sm:py-16">
            <div className="max-w-5xl mx-auto px-5 sm:px-8">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                <div className="lg:col-span-2">
                  <span
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: primaryColor }}
                  >
                    About
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-bold mt-1">
                    {data.heading || section.title}
                  </h2>
                  <p className="mt-4 text-base leading-relaxed opacity-85 whitespace-pre-line">
                    {data.content || event?.description}
                  </p>
                </div>
                <div className="bg-white/90 border border-slate-200 rounded-2xl p-6 shadow-card text-slate-900">
                  <p className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                    Event Snapshot
                  </p>
                  <ul className="mt-4 space-y-3 text-sm">
                    <li className="flex items-center justify-between">
                      <span className="text-slate-500">Format</span>
                      <span className="font-semibold capitalize">{event?.mode}</span>
                    </li>
                    <li className="flex items-center justify-between">
                      <span className="text-slate-500">Category</span>
                      <span className="font-semibold">{event?.category}</span>
                    </li>
                    <li className="flex items-center justify-between">
                      <span className="text-slate-500">Admission</span>
                      <span className="font-bold text-emerald-600">FREE</span>
                    </li>
                  </ul>
                  {data.highlightQuote && (
                    <div
                      className="mt-5 p-3.5 rounded-xl text-xs font-medium"
                      style={{ backgroundColor: `${primaryColor}12`, color: primaryColor }}
                    >
                      {data.highlightQuote}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        );

      case 'highlights': {
        const items = Array.isArray(data.items) ? data.items : [];
        return (
          <section key={section.id} style={{ backgroundColor: altBg }} className="py-14 sm:py-16">
            <div className="max-w-5xl mx-auto px-5 sm:px-8">
              <div className="text-center max-w-2xl mx-auto mb-10">
                <h2 className="text-2xl sm:text-3xl font-bold">{data.heading || section.title}</h2>
                {data.subtitle && <p className="mt-2 text-sm sm:text-base opacity-75">{data.subtitle}</p>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="bg-white text-slate-900 rounded-2xl p-6 border border-slate-200/80 shadow-card"
                  >
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center mb-4 text-white"
                      style={{ backgroundColor: primaryColor }}
                    >
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <h3 className="font-semibold text-base">{item.title}</h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case 'schedule': {
        const items = Array.isArray(data.items) ? data.items : [];
        return (
          <section key={section.id} style={{ backgroundColor: altBg }} className="py-14 sm:py-16">
            <div className="max-w-4xl mx-auto px-5 sm:px-8">
              <div className="mb-10">
                <h2 className="text-2xl sm:text-3xl font-bold">{data.heading || section.title}</h2>
                {data.subtitle && <p className="mt-1.5 text-sm opacity-75">{data.subtitle}</p>}
              </div>
              <div className="space-y-4">
                {items.map((slot, idx) => (
                  <div
                    key={idx}
                    className="bg-white text-slate-900 rounded-2xl p-5 border border-slate-200 shadow-card flex flex-col sm:flex-row sm:items-start gap-4"
                  >
                    <div
                      className="px-3.5 py-1.5 rounded-lg text-xs font-bold shrink-0 w-fit"
                      style={{ backgroundColor: `${primaryColor}15`, color: primaryColor }}
                    >
                      {slot.time}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-base">{slot.title}</h3>
                      {slot.speaker && (
                        <p className="text-xs font-medium text-slate-500 mt-0.5">
                          Speaker: {slot.speaker}
                        </p>
                      )}
                      {slot.description && (
                        <p className="text-sm text-slate-600 mt-1.5">{slot.description}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case 'speakers': {
        const items = Array.isArray(data.items) ? data.items : [];
        return (
          <section key={section.id} style={{ backgroundColor: altBg }} className="py-14 sm:py-16">
            <div className="max-w-5xl mx-auto px-5 sm:px-8">
              <div className="text-center max-w-2xl mx-auto mb-10">
                <h2 className="text-2xl sm:text-3xl font-bold">{data.heading || section.title}</h2>
                {data.subtitle && <p className="mt-2 text-sm opacity-75">{data.subtitle}</p>}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {items.map((sp, idx) => (
                  <div
                    key={idx}
                    className="bg-white text-slate-900 rounded-2xl p-6 border border-slate-200 shadow-card text-center"
                  >
                    {sp.imageUrl ? (
                      <img
                        src={resolveAssetUrl(sp.imageUrl)}
                        alt={sp.name}
                        className="w-20 h-20 rounded-full object-cover mx-auto mb-4 border-2 border-slate-100"
                      />
                    ) : (
                      <div
                        className="w-20 h-20 rounded-full mx-auto mb-4 flex items-center justify-center text-white font-bold text-xl"
                        style={{ backgroundColor: primaryColor }}
                      >
                        {sp.name?.slice(0, 2).toUpperCase() || <User className="w-8 h-8" />}
                      </div>
                    )}
                    <h3 className="font-bold text-base">{sp.name}</h3>
                    <p className="text-xs font-medium mt-0.5" style={{ color: primaryColor }}>
                      {sp.role}
                    </p>
                    {sp.company && <p className="text-xs text-slate-500">{sp.company}</p>}
                    {sp.bio && <p className="text-xs text-slate-600 mt-3 leading-relaxed">{sp.bio}</p>}
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case 'sponsors': {
        const items = Array.isArray(data.items) ? data.items : [];
        return (
          <section key={section.id} style={{ backgroundColor: altBg }} className="py-14 sm:py-16">
            <div className="max-w-5xl mx-auto px-5 sm:px-8 text-center">
              <h2 className="text-2xl sm:text-3xl font-bold">{data.heading || section.title}</h2>
              {data.subtitle && <p className="mt-2 text-sm opacity-75">{data.subtitle}</p>}
              <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
                {items.map((sp, idx) => (
                  <div
                    key={idx}
                    className="bg-white text-slate-900 rounded-xl p-5 border border-slate-200 flex flex-col items-center justify-center gap-2 shadow-xs"
                  >
                    {sp.logoUrl ? (
                      <img
                        src={resolveAssetUrl(sp.logoUrl)}
                        alt={sp.name}
                        className="h-12 object-contain"
                      />
                    ) : (
                      <Award className="w-8 h-8" style={{ color: primaryColor }} />
                    )}
                    <p className="font-semibold text-sm">{sp.name}</p>
                    {sp.tier && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                        {sp.tier}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
        );
      }

      case 'venue':
        return (
          <section key={section.id} style={{ backgroundColor: altBg }} className="py-14 sm:py-16">
            <div className="max-w-5xl mx-auto px-5 sm:px-8">
              <div className="bg-white text-slate-900 rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="space-y-2 max-w-2xl">
                  <span
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: primaryColor }}
                  >
                    Location & Access
                  </span>
                  <h2 className="text-2xl font-bold">{data.heading || section.title}</h2>
                  <p className="text-base font-medium text-slate-800 flex items-center gap-2 pt-1">
                    {event?.mode === 'online' ? (
                      <Globe className="w-4 h-4 text-indigo-600" />
                    ) : (
                      <MapPin className="w-4 h-4 text-indigo-600" />
                    )}
                    {data.venueName || event?.venue}
                  </p>
                  {data.address && data.address !== data.venueName && (
                    <p className="text-sm text-slate-600">{data.address}</p>
                  )}
                  {data.instructions && (
                    <p className="text-sm text-slate-500 pt-1">{data.instructions}</p>
                  )}
                </div>
                {data.mapLink && (
                  <a
                    href={data.mapLink}
                    target="_blank"
                    rel="noreferrer"
                    style={{ backgroundColor: primaryColor }}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white shrink-0 ${buttonRadius}`}
                  >
                    View Map <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </section>
        );

      case 'faq': {
        const items = Array.isArray(data.items) ? data.items : [];
        return (
          <section key={section.id} style={{ backgroundColor: altBg }} className="py-14 sm:py-16">
            <div className="max-w-3xl mx-auto px-5 sm:px-8">
              <h2 className="text-2xl sm:text-3xl font-bold text-center mb-8">
                {data.heading || section.title}
              </h2>
              <div className="space-y-3">
                {items.map((faq, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={idx}
                      className="bg-white text-slate-900 rounded-xl border border-slate-200 overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                        className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base"
                      >
                        <span className="flex items-center gap-2.5">
                          <HelpCircle className="w-4 h-4 shrink-0" style={{ color: primaryColor }} />
                          {faq.question}
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-slate-400 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-5 pb-4 text-sm text-slate-600 border-t border-slate-100 pt-3">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );
      }

      case 'contact':
        return (
          <section key={section.id} style={{ backgroundColor: altBg }} className="py-14 sm:py-16">
            <div className="max-w-4xl mx-auto px-5 sm:px-8">
              <div className="bg-white text-slate-900 rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-card">
                <h2 className="text-2xl font-bold">{data.heading || section.title}</h2>
                {data.note && <p className="text-sm text-slate-600 mt-1.5">{data.note}</p>}
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-xs text-slate-400 uppercase font-semibold">Organizer</p>
                    <p className="font-semibold mt-1">{data.organizerName || event?.organizerName}</p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-xs text-slate-400 uppercase font-semibold">Email</p>
                    <p className="font-semibold mt-1 flex items-center gap-1.5 break-all">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {data.email || event?.contactEmail}
                    </p>
                  </div>
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <p className="text-xs text-slate-400 uppercase font-semibold">Phone</p>
                    <p className="font-semibold mt-1 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      {data.phone || event?.contactPhone}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        );

      case 'registration':
        return (
          <section
            id="event-registration-section"
            key={section.id}
            style={{ backgroundColor: altBg }}
            className="py-14 sm:py-20"
          >
            <div className="max-w-4xl mx-auto px-5 sm:px-8">
              <div className="bg-white text-slate-900 rounded-2xl p-6 sm:p-10 border border-slate-200 shadow-elevated">
                <div className="mb-8 pb-6 border-b border-slate-100">
                  <span
                    className="text-xs font-bold uppercase tracking-wider"
                    style={{ color: primaryColor }}
                  >
                    Event Registration
                  </span>
                  <h2 className="text-2xl sm:text-3xl font-bold mt-1">
                    {data.heading || 'Reserve Your Free Spot'}
                  </h2>
                  {data.subheading && (
                    <p className="text-sm text-slate-500 mt-1.5">{data.subheading}</p>
                  )}
                </div>

                <DynamicRegistrationWidget
                  event={event}
                  fields={registrationForm?.fields || []}
                  ticketCategories={ticketCategories}
                  registrationState={registrationState}
                  theme={theme}
                  onSubmitRegistration={onSubmitRegistration}
                  previewMode={previewMode}
                />
              </div>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  return (
    <div style={{ backgroundColor, color: textColor, fontFamily }} className="min-h-screen">
      {sections.map((sec, idx) => renderSection(sec, idx))}

      {galleryImages.length > 0 && (
        <section style={{ backgroundColor: surfaceColor }} className="py-12">
          <div className="max-w-5xl mx-auto px-5 sm:px-8">
            <h3 className="text-xl font-bold mb-6">Event Gallery</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {galleryImages.map((imgUrl, idx) => (
                <img
                  key={idx}
                  src={resolveAssetUrl(imgUrl)}
                  alt={`Event gallery ${idx + 1}`}
                  className="w-full h-44 object-cover rounded-xl border border-slate-200"
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <footer className="py-8 border-t border-slate-200/80 text-center text-xs text-slate-500 bg-white">
        <p>
          Powered by <span className="font-semibold text-indigo-600">Eventify</span> &bull;{' '}
          {organization?.name || event?.organizerName}
        </p>
      </footer>
    </div>
  );
}
