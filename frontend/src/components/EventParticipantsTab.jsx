import React, { useState, useEffect } from 'react';
import { Search, Download, Eye, Users } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import Modal from './ui/Modal';
import EmptyState from './ui/EmptyState';
import { PageLoader } from './ui/Spinner';

export default function EventParticipantsTab({ event, ticketCategories = [], onStatsLoaded }) {
  const toast = useToast();
  const [participants, setParticipants] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    ticketCategoryId: 'all',
    startDate: '',
    endDate: '',
    page: 1,
  });
  const [selected, setSelected] = useState(null);

  const loadParticipants = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/events/${event._id}/participants`, { params: filters });
      setParticipants(res.data.participants || []);
      setPagination(res.data.pagination || { page: 1, pages: 1, total: 0 });
      onStatsLoaded?.(res.data.stats);
    } catch {
      toast.error('Failed to load event participants.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadParticipants, 200);
    return () => clearTimeout(t);
  }, [filters, event._id]);

  const handleExport = async () => {
    try {
      const res = await api.get(`/events/${event._id}/participants/export`, {
        params: filters,
        responseType: 'blob',
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = `${event.slug}-participants.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      toast.success('Participants CSV exported!');
    } catch {
      toast.error('Failed to export CSV.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-card flex flex-wrap items-center justify-between gap-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.search}
              onChange={(e) => setFilters({ ...filters, search: e.target.value })}
              placeholder="Search name, email, phone..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <select
            value={filters.ticketCategoryId}
            onChange={(e) => setFilters({ ...filters, ticketCategoryId: e.target.value })}
            className="px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white"
          >
            <option value="all">All Ticket Categories</option>
            {ticketCategories.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={filters.startDate}
            onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
            className="px-3 py-2 text-sm border border-slate-200 rounded-xl"
          />
          <input
            type="date"
            value={filters.endDate}
            onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
            className="px-3 py-2 text-sm border border-slate-200 rounded-xl"
          />
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 shrink-0"
        >
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      {loading ? (
        <PageLoader label="Loading participants..." />
      ) : participants.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No participants registered yet"
          description="Share your public event link once published to start collecting registrations."
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Registration ID</th>
                  <th className="px-5 py-3.5 font-semibold">Participant Name</th>
                  <th className="px-5 py-3.5 font-semibold">Email</th>
                  <th className="px-5 py-3.5 font-semibold">Phone</th>
                  <th className="px-5 py-3.5 font-semibold">Ticket Category</th>
                  <th className="px-5 py-3.5 font-semibold">Registration Date</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {participants.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-700">
                      {p.registrationId}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-slate-900">{p.participantName}</td>
                    <td className="px-5 py-3.5 text-slate-600">{p.participantEmail}</td>
                    <td className="px-5 py-3.5 text-slate-600">{p.participantPhone || '—'}</td>
                    <td className="px-5 py-3.5">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700">
                        {p.ticketCategoryName}
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-500">
                      {new Date(p.registeredAt).toLocaleString()}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => setSelected(p)}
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
                Page <strong>{pagination.page}</strong> of <strong>{pagination.pages}</strong> (
                {pagination.total} matching)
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

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Complete Participant Submission"
        subtitle={selected?.registrationId}
      >
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm">
              <div>
                <p className="text-xs text-slate-400">Name</p>
                <p className="font-semibold">{selected.participantName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Ticket Pass</p>
                <p className="font-semibold text-indigo-600">{selected.ticketCategoryName}</p>
              </div>
            </div>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
              {(selected.submittedFields || []).map((f) => (
                <div key={f.fieldId} className="px-4 py-2.5 flex justify-between gap-4 text-sm">
                  <span className="text-slate-500 font-medium">{f.label}</span>
                  <span className="text-slate-900 text-right">
                    {Array.isArray(f.value) ? f.value.join(', ') || '—' : f.value || '—'}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
