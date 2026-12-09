import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  Users,
  PlusCircle,
  ArrowRight,
  Clock,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import EventCard from '../components/EventCard';
import EmptyState from '../components/ui/EmptyState';
import { PageLoader } from '../components/ui/Spinner';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function DashboardOverviewPage() {
  const { organization } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/organizations/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load dashboard data.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <DashboardLayout>
        <PageLoader label="Loading dashboard overview..." />
      </DashboardLayout>
    );
  }

  const stats = data?.stats || { totalEvents: 0, activeEvents: 0, totalRegistrations: 0 };
  const upcomingEvents = data?.upcomingEvents || [];
  const pastEvents = data?.pastEvents || [];
  const recentRegistrations = data?.recentRegistrations || [];

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Welcome back, {organization?.name}
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Real-time overview of your events, active pages, and participant signups.
            </p>
          </div>
          <Link
            to="/dashboard/events/create"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition-colors shadow-sm shrink-0"
          >
            <PlusCircle className="w-4 h-4" />
            Quick Create Event
          </Link>
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
            {error}
          </div>
        )}

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Total Events Created</span>
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <CalendarDays className="w-5 h-5" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900">{stats.totalEvents}</p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Total Active Events</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900">{stats.activeEvents}</p>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-slate-500">Total Registrations</span>
              <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-bold text-slate-900">{stats.totalRegistrations}</p>
          </div>
        </div>

        {/* Upcoming Events */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900">Upcoming Events</h2>
            <Link
              to="/dashboard/events"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              View all events <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {upcomingEvents.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No upcoming events"
              description="Create your first event to build a custom landing page and start collecting free registrations."
              action={
                <Link
                  to="/dashboard/events/create"
                  className="px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700"
                >
                  Create Event
                </Link>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {upcomingEvents.map((ev) => (
                <EventCard key={ev._id} event={ev} />
              ))}
            </div>
          )}
        </section>

        {/* Recent Registrations & Past Events */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Recent Registrations</h2>
              <Link
                to="/dashboard/participants"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Manage All
              </Link>
            </div>
            {recentRegistrations.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No participant registrations yet. Publish an event and share its public link!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs text-slate-500 uppercase">
                    <tr>
                      <th className="px-5 py-3 font-medium">Participant</th>
                      <th className="px-5 py-3 font-medium">Event</th>
                      <th className="px-5 py-3 font-medium">Pass</th>
                      <th className="px-5 py-3 font-medium">Reg ID</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentRegistrations.map((reg) => (
                      <tr key={reg._id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3">
                          <p className="font-medium text-slate-900">{reg.participantName}</p>
                          <p className="text-xs text-slate-500">{reg.participantEmail}</p>
                        </td>
                        <td className="px-5 py-3 text-slate-600">
                          {reg.eventId?.title || 'Event'}
                        </td>
                        <td className="px-5 py-3">
                          <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700">
                            {reg.ticketCategoryName}
                          </span>
                        </td>
                        <td className="px-5 py-3 font-mono text-xs text-slate-500">
                          {reg.registrationId}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">Past Events</h2>
            </div>
            {pastEvents.length === 0 ? (
              <div className="p-8 text-center text-sm text-slate-500">
                No past events recorded yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {pastEvents.map((ev) => (
                  <Link
                    key={ev._id}
                    to={`/dashboard/events/${ev._id}`}
                    className="block px-5 py-3.5 hover:bg-slate-50 transition-colors"
                  >
                    <p className="font-semibold text-sm text-slate-900 truncate">{ev.title}</p>
                    <div className="flex items-center justify-between text-xs text-slate-500 mt-1">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {new Date(ev.eventDate).toLocaleDateString()}
                      </span>
                      <span className="font-medium text-slate-700">
                        {ev.registrationCount || 0} attendees
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
