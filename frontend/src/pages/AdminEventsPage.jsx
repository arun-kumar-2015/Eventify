import React, { useState, useEffect } from 'react';
import { Search, ShieldAlert, RotateCcw } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';
import { PageLoader, Spinner } from '../components/ui/Spinner';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function AdminEventsPage() {
  const toast = useToast();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [targetEvent, setTargetEvent] = useState(null);
  const [takedownReason, setTakedownReason] = useState('');
  const [processing, setProcessing] = useState(false);

  const loadEvents = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/events', { params: { search, status } });
      setEvents(res.data.events || []);
    } catch {
      toast.error('Failed to load platform events.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadEvents, 200);
    return () => clearTimeout(t);
  }, [search, status]);

  const handleConfirmAction = async () => {
    if (!targetEvent) return;
    setProcessing(true);
    try {
      const action = targetEvent.status === 'taken_down' ? 'restore' : 'takedown';
      await api.patch(`/admin/events/${targetEvent._id}/takedown`, {
        action,
        reason:
          takedownReason.trim() || 'Taken down by administrator during moderation review.',
      });
      toast.success(
        action === 'takedown' ? 'Event taken down from public access.' : 'Event restored to draft.'
      );
      setTargetEvent(null);
      setTakedownReason('');
      loadEvents();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Action failed.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Platform Events Moderation</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Inspect all organization events and take down inappropriate or reported listings.
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-card flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search events by title, slug, or venue..."
              className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="published">Published</option>
            <option value="draft">Draft</option>
            <option value="closed">Closed</option>
            <option value="taken_down">Taken Down</option>
          </select>
        </div>

        {loading ? (
          <PageLoader label="Loading platform events..." />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Event</th>
                    <th className="px-5 py-3.5 font-semibold">Organization</th>
                    <th className="px-5 py-3.5 font-semibold">Date</th>
                    <th className="px-5 py-3.5 font-semibold">Registrations</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold text-right">Moderation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {events.map((ev) => (
                    <tr key={ev._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{ev.title}</p>
                        <p className="text-xs font-mono text-slate-400">/event/{ev.slug}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-700">
                        {ev.organizationId?.name || 'Organization'}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {new Date(ev.eventDate).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 font-semibold">{ev.registrationCount || 0}</td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={ev.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        {ev.status === 'taken_down' ? (
                          <button
                            onClick={() => setTargetEvent(ev)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                          >
                            <RotateCcw className="w-3.5 h-3.5" /> Restore
                          </button>
                        ) : (
                          <button
                            onClick={() => setTargetEvent(ev)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <ShieldAlert className="w-3.5 h-3.5" /> Take Down
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(targetEvent)}
        onClose={() => {
          setTargetEvent(null);
          setTakedownReason('');
        }}
        title={
          targetEvent?.status === 'taken_down' ? 'Restore Event to Draft?' : 'Take Down Event?'
        }
        size="sm"
      >
        {targetEvent && (
          <div className="space-y-4">
            <p className="text-sm text-slate-600 leading-relaxed">
              {targetEvent.status === 'taken_down'
                ? `Restoring "${targetEvent.title}" moves it back to Draft status.`
                : `Taking down "${targetEvent.title}" immediately removes its public page and prevents the organization from republishing it.`}
            </p>
            {targetEvent.status !== 'taken_down' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Moderation Reason (Optional)
                </label>
                <textarea
                  rows={3}
                  value={takedownReason}
                  onChange={(e) => setTakedownReason(e.target.value)}
                  placeholder="Enter reason for taking down this event..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
            )}
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setTargetEvent(null);
                  setTakedownReason('');
                }}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={handleConfirmAction}
                className={`px-4 py-2 text-sm font-semibold rounded-lg text-white inline-flex items-center gap-2 ${
                  targetEvent.status === 'taken_down'
                    ? 'bg-indigo-600 hover:bg-indigo-700'
                    : 'bg-rose-600 hover:bg-rose-700'
                }`}
              >
                {processing && <Spinner size="sm" className="text-white" />}
                {targetEvent.status === 'taken_down' ? 'Restore Event' : 'Take Down Event'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </AdminLayout>
  );
}
