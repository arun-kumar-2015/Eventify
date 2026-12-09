import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CheckCircle2, CalendarDays, Users, ArrowRight } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import StatusBadge from '../components/ui/StatusBadge';
import { PageLoader } from '../components/ui/Spinner';
import api from '../services/api';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/admin/stats')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <AdminLayout>
        <PageLoader label="Loading platform telemetry..." />
      </AdminLayout>
    );
  }

  const stats = data?.stats || {};

  return (
    <AdminLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Platform Administration</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Monitor organizations, published events, and total registrations across Eventify.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            {
              label: 'Total Organizations',
              value: stats.totalOrganizations || 0,
              icon: Building2,
              color: 'bg-indigo-50 text-indigo-600',
            },
            {
              label: 'Active Organizations',
              value: stats.activeOrganizations || 0,
              icon: CheckCircle2,
              color: 'bg-emerald-50 text-emerald-600',
            },
            {
              label: 'Total Events',
              value: stats.totalEvents || 0,
              icon: CalendarDays,
              color: 'bg-amber-50 text-amber-600',
            },
            {
              label: 'Total Registrations',
              value: stats.totalRegistrations || 0,
              icon: Users,
              color: 'bg-violet-50 text-violet-600',
            },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 uppercase">{card.label}</span>
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${card.color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
                <p className="text-3xl font-bold text-slate-900 mt-3">{card.value}</p>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-bold text-slate-900">Recent Organizations</h2>
              <Link
                to="/admin/organizations"
                className="text-xs font-semibold text-indigo-600 inline-flex items-center gap-1"
              >
                Manage All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {(data?.recentOrganizations || []).map((org) => (
                <div key={org._id} className="px-6 py-3.5 flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm text-slate-900">{org.name}</p>
                    <p className="text-xs text-slate-500">{org.email}</p>
                  </div>
                  <StatusBadge status={org.isActive ? 'active' : 'inactive'} />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-bold text-slate-900">Recent Platform Events</h2>
              <Link
                to="/admin/events"
                className="text-xs font-semibold text-indigo-600 inline-flex items-center gap-1"
              >
                Manage All <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="divide-y divide-slate-100">
              {(data?.recentEvents || []).map((ev) => (
                <div key={ev._id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-900 truncate">{ev.title}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {ev.organizationId?.name} &bull; {ev.registrationCount || 0} registrations
                    </p>
                  </div>
                  <StatusBadge status={ev.status} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
