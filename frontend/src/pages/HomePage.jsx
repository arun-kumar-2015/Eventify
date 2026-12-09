import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ArrowRight,
  Calendar,
  MapPin,
  Layers,
  Ticket,
  Sliders,
  ShieldCheck,
  Users,
} from 'lucide-react';
import api, { resolveAssetUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { user } = useAuth();
  const [publicEvents, setPublicEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(true);

  useEffect(() => {
    api
      .get('/public/events')
      .then((res) => setPublicEvents(res.data.events || []))
      .catch(() => {})
      .finally(() => setLoadingEvents(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="text-xl font-bold tracking-tight">Eventify</span>
          </Link>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                to={user.role === 'admin' ? '/admin' : '/dashboard'}
                className="px-4 py-2 text-sm font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition-colors inline-flex items-center gap-1.5"
              >
                Go to {user.role === 'admin' ? 'Admin Console' : 'Dashboard'}
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-semibold text-slate-700 hover:text-slate-900"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-semibold rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 transition-colors shadow-xs"
                >
                  Get Started Free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24 text-center">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
            <Sparkles className="w-3.5 h-3.5" />
            Smart Event Management & Registration Platform
          </span>
          <h1 className="mt-5 text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 max-w-4xl mx-auto leading-[1.1]">
            Launch custom event pages & collect{' '}
            <span className="text-indigo-600">free registrations</span> in minutes.
          </h1>
          <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
            Build no-code event landing pages, design dynamic participant forms, manage free ticket
            capacities with instant QR passes, and export analytics—all in one modern SaaS workspace.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Link
              to="/register"
              className="px-6 py-3.5 rounded-xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-700 transition-all shadow-sm inline-flex items-center gap-2"
            >
              Register Your Organization
              <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#live-events"
              className="px-6 py-3.5 rounded-xl bg-white border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition-all"
            >
              Explore Live Events
            </a>
          </div>

          <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-left">
            {[
              {
                icon: Layers,
                title: 'No-Code Page Builder',
                desc: 'Add, reorder, theme, and preview 10 modular event sections live.',
              },
              {
                icon: Sliders,
                title: 'Dynamic Form Builder',
                desc: 'Collect custom fields across 9 input types with full validation.',
              },
              {
                icon: Ticket,
                title: 'Free Tickets & QR Passes',
                desc: 'Multiple pass tiers, real-time seat limits, email & QR tickets.',
              },
              {
                icon: Users,
                title: 'Participant CRM & CSV',
                desc: 'Search, filter, inspect analytics charts, and export CSV in one click.',
              },
            ].map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.title}
                  className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80"
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center mb-3">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-semibold text-sm text-slate-900">{feat.title}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Live Published Events */}
      <section id="live-events" className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full flex-1">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Upcoming Published Events</h2>
            <p className="text-sm text-slate-500 mt-1">
              Open to all visitors — no organizer account required to register.
            </p>
          </div>
        </div>

        {loadingEvents ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-72 rounded-2xl bg-white border border-slate-200 animate-pulse"
              />
            ))}
          </div>
        ) : publicEvents.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
            <p className="text-slate-600 text-sm">
              No public events are published yet. Register an organization to publish the first event!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {publicEvents.map((ev) => (
              <Link
                key={ev._id}
                to={`/event/${ev.slug}`}
                className="group bg-white rounded-2xl border border-slate-200 shadow-card hover:shadow-elevated transition-all overflow-hidden flex flex-col"
              >
                <div className="h-44 bg-gradient-to-br from-indigo-600 to-violet-600 relative overflow-hidden">
                  {ev.bannerUrl ? (
                    <img
                      src={resolveAssetUrl(ev.bannerUrl)}
                      alt={ev.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center p-4 text-white text-center font-bold text-lg">
                      {ev.title}
                    </div>
                  )}
                  <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500 text-white">
                    FREE
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <span className="text-xs font-semibold text-indigo-600">{ev.category}</span>
                  <h3 className="text-base font-bold text-slate-900 mt-1 line-clamp-1">
                    {ev.title}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1 line-clamp-2">{ev.description}</p>
                  <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {new Date(ev.eventDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      <span className="truncate">{ev.venue}</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} Eventify. Smart Event Management & Registration Platform.</p>
          <div className="flex items-center gap-4">
            <Link to="/login" className="hover:text-slate-800">
              Organization Login
            </Link>
            <Link to="/admin/login" className="inline-flex items-center gap-1 hover:text-slate-800">
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin Portal
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
