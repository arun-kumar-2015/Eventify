import React, { useState, useEffect } from 'react';
import { Search, Eye, ShieldAlert, ShieldCheck } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import StatusBadge from '../components/ui/StatusBadge';
import Modal from '../components/ui/Modal';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import { PageLoader } from '../components/ui/Spinner';
import { useToast } from '../context/ToastContext';
import api from '../services/api';

export default function AdminOrganizationsPage() {
  const toast = useToast();
  const [orgs, setOrgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [detailModal, setDetailModal] = useState(null);
  const [toggleTarget, setToggleTarget] = useState(null);
  const [toggling, setToggling] = useState(false);

  const loadOrgs = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/organizations', { params: { search, status } });
      setOrgs(res.data.organizations || []);
    } catch {
      toast.error('Failed to fetch organizations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(loadOrgs, 200);
    return () => clearTimeout(t);
  }, [search, status]);

  const handleViewDetails = async (id) => {
    try {
      const res = await api.get(`/admin/organizations/${id}`);
      setDetailModal(res.data);
    } catch {
      toast.error('Failed to load organization details.');
    }
  };

  const handleConfirmToggle = async () => {
    if (!toggleTarget) return;
    setToggling(true);
    try {
      const nextState = !toggleTarget.isActive;
      await api.patch(`/admin/organizations/${toggleTarget._id}/status`, {
        isActive: nextState,
      });
      toast.success(`Organization ${nextState ? 'activated' : 'deactivated'}.`);
      setToggleTarget(null);
      loadOrgs();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update organization status.');
    } finally {
      setToggling(false);
    }
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Organization Management</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Inspect organization accounts and activate or deactivate access.
          </p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-card flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search organizations by name or email..."
              className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Deactivated Only</option>
          </select>
        </div>

        {loading ? (
          <PageLoader label="Loading organizations..." />
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-500 uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3.5 font-semibold">Organization</th>
                    <th className="px-5 py-3.5 font-semibold">Phone</th>
                    <th className="px-5 py-3.5 font-semibold">Events</th>
                    <th className="px-5 py-3.5 font-semibold">Registrations</th>
                    <th className="px-5 py-3.5 font-semibold">Status</th>
                    <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orgs.map((org) => (
                    <tr key={org._id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-slate-900">{org.name}</p>
                        <p className="text-xs text-slate-500">{org.email}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{org.phone}</td>
                      <td className="px-5 py-3.5 font-medium">{org.eventCount}</td>
                      <td className="px-5 py-3.5 font-medium">{org.registrationCount}</td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={org.isActive ? 'active' : 'inactive'} />
                      </td>
                      <td className="px-5 py-3.5 text-right space-x-2">
                        <button
                          onClick={() => handleViewDetails(org._id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                        >
                          <Eye className="w-3.5 h-3.5" /> Details
                        </button>
                        <button
                          onClick={() => setToggleTarget(org)}
                          className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                            org.isActive
                              ? 'text-rose-600 hover:bg-rose-50'
                              : 'text-emerald-600 hover:bg-emerald-50'
                          }`}
                        >
                          {org.isActive ? (
                            <>
                              <ShieldAlert className="w-3.5 h-3.5" /> Deactivate
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="w-3.5 h-3.5" /> Activate
                            </>
                          )}
                        </button>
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
        isOpen={Boolean(detailModal)}
        onClose={() => setDetailModal(null)}
        title={detailModal?.organization?.name || 'Organization Details'}
        subtitle={detailModal?.organization?.email}
      >
        {detailModal && (
          <div className="space-y-4 text-sm">
            <p className="text-slate-600">{detailModal.organization.description}</p>
            <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <p className="text-xs text-slate-400">Events Hosted</p>
                <p className="text-lg font-bold">{detailModal.events.length}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Total Registrations</p>
                <p className="text-lg font-bold">{detailModal.totalRegistrations}</p>
              </div>
            </div>
            {detailModal.events.length > 0 && (
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Events by this Organization
                </p>
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl max-h-56 overflow-y-auto">
                  {detailModal.events.map((ev) => (
                    <div key={ev._id} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{ev.title}</p>
                        <p className="text-xs text-slate-500">
                          {new Date(ev.eventDate).toLocaleDateString()} &bull; {ev.registrationCount || 0} registered
                        </p>
                      </div>
                      <StatusBadge status={ev.status} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(toggleTarget)}
        onClose={() => setToggleTarget(null)}
        onConfirm={handleConfirmToggle}
        loading={toggling}
        variant={toggleTarget?.isActive ? 'danger' : 'primary'}
        title={toggleTarget?.isActive ? 'Deactivate Organization?' : 'Activate Organization?'}
        message={
          toggleTarget?.isActive
            ? `Deactivating "${toggleTarget?.name}" will block their dashboard login and hide their public events.`
            : `Activating "${toggleTarget?.name}" will restore their dashboard access.`
        }
        confirmText={toggleTarget?.isActive ? 'Deactivate' : 'Activate'}
      />
    </AdminLayout>
  );
}
