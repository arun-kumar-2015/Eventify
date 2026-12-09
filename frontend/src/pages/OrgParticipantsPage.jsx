import React, { useState, useEffect } from 'react';
import { Search, Download, Eye, Users } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import { PageLoader } from '../components/ui/Spinner';
import api from '../services/api';
import { useToast } from '../context/ToastContext';

export default function OrgParticipantsPage() {
  const toast = useToast();
  const [participants, setParticipants] = useState([]);
  const [events, setEvents] = useState([]);
  const [ticketCategories, setTicketCategories] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    eventId: 'all',
    ticketCategoryId: 'all',
    startDate: '',
    endDate: '',
    page: 1,
  });
  const [selectedParticipant, setSelectedParticipant] = useState(null);

  const fetchParticipants = async () => {
    setLoading(true);
    try {
      const res = await api.get('/organizations/participants', { params: filters });
      setParticipants(res.data.participants || []);
      setEvents(res.data.events || []);
      setTicketCategories(res.data.ticketCategories || []);
      setPagination(res.data.pagination || { page: 1, pages: 1, total: 0 });
    } catch {
      toast.error('Failed to load participants.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(fetchParticipants, 250);
    return () => clearTimeout(t);
  }, [filters]);

  const handleOpenDetails = async (id) => {
    try {
      const res = await api.get(`/participants/${id}`);
      setSelectedParticipant(res.data.participant);
    } catch {
      toast.error('Could not load participant details.');
    }
  };

  const handleExportCsv = async () => {
    try {
      const url =
        filters.eventId && filters.eventId !== 'all'
          ? `/events/${filters.eventId}/participants/export`
          : '/organizations/participants/export';

      const res = await api.get(url, {
        params: filters,
        responseType: 'blob',
      });
      const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = 'eventify-participants.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(blobUrl);
      toast.success('CSV exported successfully.');
    } catch {
      toast.error('Failed to export CSV.');
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">All Participants</h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Search, filter, inspect submissions, and export participant CSV across your events.
            </p>
          </div>
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value, page: 1 })}
              placeholder="Search name, email, phone, ID..."
              className="w-full pl-10 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
            />
          </div>
          <select
            value={filters.eventId}
            onChange={(e) =>
              setFilters({ ...filters, eventId: e.target.value, ticketCategoryId: 'all', page: 1 })
            }
            className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
          >
            <option value="all">All Events</option>
            {events.map((ev) => (
              <option key={ev._id} value={ev._id}>
                {ev.title}
              </option>
            ))}
          </select>
          <select
            value={filters.ticketCategoryId}
            onChange={(e) => setFilters({ ...filters, ticketCategoryId: e.target.value, page: 1 })}
            className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
          >
            <option value="all">All Ticket Categories</option>
            {ticketCategories
              .filter((t) => filters.eventId === 'all' || String(t.eventId) === filters.eventId)
              .map((t) => (
                <option key={t._id} value={t._id}>
                  {t.name}
                </option>
              ))}
          </select>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters({ ...filters, startDate: e.target.value, page: 1 })}
            className="px-3 py-2 text-sm border border-slate-200 rounded-xl"
            title="From registration date"
          />
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value, page: 1 })}
            className="px-3 py-2 text-sm border border-slate-200 rounded-xl"
            title="To registration date"
          />
        </div>

        {loading ? (
          <PageLoader label="Loading participants..." />
        ) : participants.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No participants found"
            description="No registrations match your current filters."
          />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Reg ID</th>
                    <th className="px-5 py-3.5 font-semibold">Participant</th>
                    <th className="px-5 py-3.5 font-semibold">Phone</th>
                    <th className="px-5 py-3.5 font-semibold">Event</th>
                    <th className="px-5 py-3.5 font-semibold">Ticket Category</th>
                    <th className="px-5 py-3.5 font-semibold">Date</th>
                    <th className="px-5 py-3.5 font-semibold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {participants.map((p) => (
                    <tr key={p._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700">
                        {p.registrationId}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{p.participantName}</p>
                        <p className="text-xs text-slate-500">{p.participantEmail}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{p.participantPhone || '—'}</td>
                      <td className="px-5 py-3.5 text-slate-700 font-medium">
                        {p.eventId?.title || 'Event'}
                      </td>
                      <td className="px-5 py-3.5">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700">
                          {p.ticketCategoryName}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {new Date(p.registeredAt).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          onClick={() => handleOpenDetails(p._id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                        >
                          <Eye className="w-3.5 h-3.5" /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination.total > 0 && (
              <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                <span>
                  Showing page <strong>{pagination.page}</strong> of{' '}
                  <strong>{pagination.pages}</strong> ({pagination.total} total)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => setFilters({ ...filters, page: filters.page - 1 })}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.pages}
                    onClick={() => setFilters({ ...filters, page: filters.page + 1 })}
                    className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white font-semibold disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <Modal
        isOpen={Boolean(selectedParticipant)}
        onClose={() => setSelectedParticipant(null)}
        title="Participant Registration Details"
        subtitle={selectedParticipant?.registrationId}
        size="md"
      >
        {selectedParticipant && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-3 text-sm bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <p className="text-xs text-slate-400">Name</p>
                <p className="font-semibold text-slate-900">{selectedParticipant.participantName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Ticket Pass</p>
                <p className="font-semibold text-indigo-600">
                  {selectedParticipant.ticketCategoryName}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Email</p>
                <p className="text-slate-700 break-all">{selectedParticipant.participantEmail}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Registered On</p>
                <p className="text-slate-700">
                  {new Date(selectedParticipant.registeredAt).toLocaleString()}
                </p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                Submitted Form Responses
              </h4>
              <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                {(selectedParticipant.submittedFields || []).map((f) => (
                  <div key={f.fieldId} className="px-4 py-2.5 flex justify-between gap-4 text-sm">
                    <span className="text-slate-500 font-medium">{f.label}</span>
                    <span className="text-slate-900 text-right">
                      {Array.isArray(f.value) ? f.value.join(', ') || '—' : f.value || '—'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
}
