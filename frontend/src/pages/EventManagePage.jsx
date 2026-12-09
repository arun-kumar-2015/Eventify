import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  AreaChart,
  Area,
  CartesianGrid,
} from 'recharts';
import {
  Layout,
  ListChecks,
  Ticket,
  Users,
  BarChart3,
  Settings,
  Globe,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Ban,
  Lock,
  Save,
  Upload,
} from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import StatusBadge from '../components/ui/StatusBadge';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import LandingPageBuilder from '../components/LandingPageBuilder';
import RegistrationFormBuilder from '../components/RegistrationFormBuilder';
import TicketManager from '../components/TicketManager';
import EventParticipantsTab from '../components/EventParticipantsTab';
import { PageLoader, Spinner } from '../components/ui/Spinner';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { resolveAssetUrl } from '../services/api';

const EVENT_CATEGORIES = [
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

const TABS = [
  { id: 'overview', label: 'Analytics & Publishing', icon: BarChart3 },
  { id: 'landing', label: 'Landing Page Builder', icon: Layout },
  { id: 'form', label: 'Registration Form', icon: ListChecks },
  { id: 'tickets', label: 'Tickets & Capacity', icon: Ticket },
  { id: 'participants', label: 'Participants', icon: Users },
  { id: 'details', label: 'Event Details', icon: Settings },
];

export default function EventManagePage() {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { organization } = useAuth();
  const toast = useToast();

  const activeTab = searchParams.get('tab') || 'overview';

  const [loading, setLoading] = useState(true);
  const [event, setEvent] = useState(null);
  const [landingPage, setLandingPage] = useState(null);
  const [registrationForm, setRegistrationForm] = useState(null);
  const [ticketCategories, setTicketCategories] = useState([]);
  const [stats, setStats] = useState(null);
  const [copied, setCopied] = useState(false);

  // Edit event details state
  const [editForm, setEditForm] = useState(null);
  const [savingDetails, setSavingDetails] = useState(false);

  // Confirm dialogs
  const [confirmAction, setConfirmAction] = useState(null); // 'delete' | 'cancel'
  const [actionLoading, setActionLoading] = useState(false);

  const loadWorkspace = async () => {
    setLoading(true);
    try {
      const [evRes, partRes] = await Promise.all([
        api.get(`/events/${id}`),
        api.get(`/events/${id}/participants`),
      ]);
      const ev = evRes.data.event;
      setEvent(ev);
      setLandingPage(evRes.data.landingPage);
      setRegistrationForm(evRes.data.registrationForm);
      setTicketCategories(evRes.data.ticketCategories || []);
      setStats(partRes.data.stats);
      setEditForm({
        title: ev.title,
        slug: ev.slug,
        description: ev.description,
        category: ev.category,
        eventDate: ev.eventDate ? new Date(ev.eventDate).toISOString().slice(0, 10) : '',
        startTime: ev.startTime,
        endTime: ev.endTime,
        mode: ev.mode,
        venue: ev.venue,
        onlineLink: ev.onlineLink || '',
        organizerName: ev.organizerName,
        contactEmail: ev.contactEmail,
        contactPhone: ev.contactPhone,
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to load event workspace.');
      navigate('/dashboard/events');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkspace();
  }, [id]);

  const setTab = (tabId) => {
    setSearchParams({ tab: tabId });
  };

  const handleStatusChange = async (newStatus) => {
    try {
      const res = await api.patch(`/events/${event._id}/status`, { status: newStatus });
      setEvent(res.data.event);
      toast.success(`Event status changed to ${newStatus}.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update event status.');
    }
  };

  const handleConfirmedAction = async () => {
    if (!confirmAction) return;
    setActionLoading(true);
    try {
      if (confirmAction === 'delete') {
        await api.delete(`/events/${event._id}`);
        toast.success('Event deleted permanently.');
        navigate('/dashboard/events');
      } else if (confirmAction === 'cancel') {
        const res = await api.patch(`/events/${event._id}/status`, { status: 'cancelled' });
        setEvent(res.data.event);
        toast.success('Event cancelled.');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    } finally {
      setActionLoading(false);
      setConfirmAction(null);
    }
  };

  const handleSaveDetails = async (e) => {
    e.preventDefault();
    setSavingDetails(true);
    try {
      const res = await api.put(`/events/${event._id}`, editForm);
      setEvent(res.data.event);
      toast.success('Event details updated.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update event.');
    } finally {
      setSavingDetails(false);
    }
  };

  const handleMediaUpload = async (field, file) => {
    try {
      const fd = new FormData();
      fd.append(field, file);
      const res = await api.put(`/events/${event._id}`, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setEvent(res.data.event);
      toast.success(`Event ${field} updated.`);
    } catch (err) {
      toast.error(err.response?.data?.message || `${field} upload failed.`);
    }
  };

  const publicUrl = `${window.location.origin}/event/${event?.slug}`;

  const copyPublicLink = () => {
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    toast.success('Public event link copied!');
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading || !event) {
    return (
      <DashboardLayout>
        <PageLoader label="Loading event studio..." />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Top Event Header */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{event.title}</h1>
              <StatusBadge status={event.status} />
            </div>
            <p className="text-xs sm:text-sm text-slate-500">
              {new Date(event.eventDate).toLocaleDateString('en-US', {
                month: 'long',
                day: 'numeric',
                year: 'numeric',
              })}{' '}
              &bull; {event.startTime} – {event.endTime} &bull; {event.venue}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {event.status === 'published' ? (
              <>
                <button
                  type="button"
                  onClick={copyPublicLink}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                  Copy Public Link
                </button>
                <Link
                  to={`/event/${event.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> View Live Page
                </Link>
                <button
                  type="button"
                  onClick={() => handleStatusChange('closed')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-800 text-xs font-semibold hover:bg-amber-100"
                >
                  <Lock className="w-3.5 h-3.5" /> Close Registrations
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusChange('draft')}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Unpublish
                </button>
              </>
            ) : (
              event.status !== 'taken_down' && (
                <button
                  type="button"
                  onClick={() => handleStatusChange('published')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-semibold hover:bg-indigo-700 shadow-xs"
                >
                  <Globe className="w-4 h-4" /> Publish Event
                </button>
              )
            )}
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white p-1.5 rounded-2xl border border-slate-200 shadow-card flex overflow-x-auto gap-1">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTab(tab.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all ${
                  active
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
                <p className="text-xs font-semibold uppercase text-slate-400">
                  Total Registrations
                </p>
                <p className="text-3xl font-bold text-slate-900 mt-2">
                  {stats?.totalRegistrations ?? event.registrationCount ?? 0}
                </p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
                <p className="text-xs font-semibold uppercase text-slate-400">Remaining Seats</p>
                <p className="text-3xl font-bold text-indigo-600 mt-2">
                  {stats?.remainingSeats ?? 0}
                </p>
              </div>
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
                <p className="text-xs font-semibold uppercase text-slate-400">
                  Public Event URL
                </p>
                <p className="text-sm font-mono font-semibold text-slate-800 mt-3 truncate">
                  /event/{event.slug}
                </p>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
                <h3 className="text-base font-bold text-slate-900 mb-4">
                  Registrations per Ticket Category
                </h3>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={stats?.categoryBreakdown || []}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                      <Tooltip />
                      <Bar dataKey="registeredCount" name="Registered" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="remainingSeats" name="Remaining" fill="#CBD5E1" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-card">
                <h3 className="text-base font-bold text-slate-900 mb-4">
                  Registrations Over Time
                </h3>
                {(stats?.registrationsOverTime || []).length === 0 ? (
                  <div className="h-64 flex items-center justify-center text-sm text-slate-400">
                    Timeline chart will appear once participants register.
                  </div>
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={stats.registrationsOverTime}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="registrations"
                          stroke="#4F46E5"
                          fill="#E0E7FF"
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Danger / Lifecycle Zone */}
            <div className="bg-white p-6 rounded-2xl border border-rose-200 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Event Lifecycle Actions</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Cancel this event to stop registrations or permanently delete it.
                </p>
              </div>
              <div className="flex items-center gap-3">
                {event.status !== 'cancelled' && (
                  <button
                    type="button"
                    onClick={() => setConfirmAction('cancel')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-amber-300 text-amber-800 text-xs font-semibold hover:bg-amber-50"
                  >
                    <Ban className="w-3.5 h-3.5" /> Cancel Event
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setConfirmAction('delete')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete Event
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'landing' && (
          <LandingPageBuilder
            event={event}
            organization={organization}
            landingPage={landingPage}
            registrationForm={registrationForm}
            ticketCategories={ticketCategories}
            onSaved={(lp) => setLandingPage(lp)}
          />
        )}

        {activeTab === 'form' && (
          <RegistrationFormBuilder
            event={event}
            registrationForm={registrationForm}
            onSaved={(rf) => setRegistrationForm(rf)}
          />
        )}

        {activeTab === 'tickets' && (
          <TicketManager
            event={event}
            ticketCategories={ticketCategories}
            onTicketsChanged={(list) => setTicketCategories(list)}
            onEventUpdated={(ev) => setEvent(ev)}
          />
        )}

        {activeTab === 'participants' && (
          <EventParticipantsTab
            event={event}
            ticketCategories={ticketCategories}
            onStatsLoaded={(s) => setStats(s)}
          />
        )}

        {activeTab === 'details' && editForm && (
          <form
            onSubmit={handleSaveDetails}
            className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 sm:p-8 max-w-3xl space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-bold text-slate-900">Edit Event Details</h3>
              <div className="flex flex-wrap items-center gap-2">
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  <Upload className="w-3.5 h-3.5" /> Upload Banner
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleMediaUpload('banner', f);
                    }}
                  />
                </label>
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  <Upload className="w-3.5 h-3.5" /> Upload Logo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleMediaUpload('logo', f);
                    }}
                  />
                </label>
              </div>
            </div>

            {(event.bannerUrl || event.logoUrl) && (
              <div className="flex flex-wrap items-center gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200">
                {event.bannerUrl && (
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500 mb-1">Current Banner</p>
                    <img
                      src={resolveAssetUrl(event.bannerUrl)}
                      alt="Event banner"
                      className="h-20 w-40 object-cover rounded-lg border border-slate-200"
                    />
                  </div>
                )}
                {event.logoUrl && (
                  <div>
                    <p className="text-[11px] font-semibold text-slate-500 mb-1">Current Logo</p>
                    <img
                      src={resolveAssetUrl(event.logoUrl)}
                      alt="Event logo"
                      className="h-20 w-20 object-cover rounded-lg border border-slate-200 bg-white"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Event Name</label>
                <input
                  type="text"
                  required
                  value={editForm.title}
                  onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={editForm.category}
                  onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  {EVENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Public URL Slug
                </label>
                <input
                  type="text"
                  required
                  value={editForm.slug}
                  onChange={(e) => setEditForm({ ...editForm, slug: e.target.value })}
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Description</label>
              <textarea
                rows={4}
                required
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={editForm.eventDate}
                  onChange={(e) => setEditForm({ ...editForm, eventDate: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Start Time</label>
                <input
                  type="text"
                  required
                  value={editForm.startTime}
                  onChange={(e) => setEditForm({ ...editForm, startTime: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">End Time</label>
                <input
                  type="text"
                  required
                  value={editForm.endTime}
                  onChange={(e) => setEditForm({ ...editForm, endTime: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Mode</label>
                <select
                  value={editForm.mode}
                  onChange={(e) => setEditForm({ ...editForm, mode: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                >
                  <option value="offline">Offline</option>
                  <option value="online">Online</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Venue / Location</label>
                <input
                  type="text"
                  required
                  value={editForm.venue}
                  onChange={(e) => setEditForm({ ...editForm, venue: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            {(editForm.mode === 'online' || editForm.mode === 'hybrid') && (
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Online Meeting / Stream Link
                </label>
                <input
                  type="url"
                  value={editForm.onlineLink || ''}
                  onChange={(e) => setEditForm({ ...editForm, onlineLink: e.target.value })}
                  placeholder="https://meet.google.com/..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Organizer Name</label>
                <input
                  type="text"
                  required
                  value={editForm.organizerName}
                  onChange={(e) => setEditForm({ ...editForm, organizerName: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Contact Email</label>
                <input
                  type="email"
                  required
                  value={editForm.contactEmail}
                  onChange={(e) => setEditForm({ ...editForm, contactEmail: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Contact Phone</label>
                <input
                  type="text"
                  required
                  value={editForm.contactPhone}
                  onChange={(e) => setEditForm({ ...editForm, contactPhone: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={savingDetails}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60"
            >
              {savingDetails ? <Spinner size="sm" className="text-white" /> : <Save className="w-4 h-4" />}
              Save Event Details
            </button>
          </form>
        )}
      </div>

      <ConfirmDialog
        isOpen={Boolean(confirmAction)}
        onClose={() => setConfirmAction(null)}
        onConfirm={handleConfirmedAction}
        loading={actionLoading}
        title={confirmAction === 'delete' ? 'Delete Event Permanently?' : 'Cancel This Event?'}
        message={
          confirmAction === 'delete'
            ? 'This will permanently delete the event, its landing page, registration form, ticket categories, and all participant registrations. This action cannot be undone.'
            : 'Cancelling the event will close registrations and take the public page offline.'
        }
        confirmText={confirmAction === 'delete' ? 'Yes, Delete Event' : 'Yes, Cancel Event'}
      />
    </DashboardLayout>
  );
}
