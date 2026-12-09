import React, { useState } from 'react';
import { Ticket, Plus, Trash2, Save, Edit2, Check } from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { Spinner } from './ui/Spinner';

export default function TicketManager({
  event,
  ticketCategories = [],
  onTicketsChanged,
  onEventUpdated,
}) {
  const toast = useToast();
  const [tickets, setTickets] = useState(ticketCategories);

  // New Ticket Form
  const [newTicket, setNewTicket] = useState({
    name: '',
    description: '',
    totalQuantity: 50,
  });
  const [creating, setCreating] = useState(false);

  // Edit Ticket State
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});

  // Event-level capacity & window
  const [settings, setSettings] = useState({
    maxRegistrationLimit: event.maxRegistrationLimit || '',
    registrationStartDate: event.registrationStartDate
      ? new Date(event.registrationStartDate).toISOString().slice(0, 16)
      : '',
    registrationEndDate: event.registrationEndDate
      ? new Date(event.registrationEndDate).toISOString().slice(0, 16)
      : '',
  });
  const [savingSettings, setSavingSettings] = useState(false);

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!newTicket.name.trim()) return;
    setCreating(true);
    try {
      const res = await api.post(`/events/${event._id}/tickets`, {
        name: newTicket.name.trim(),
        description: newTicket.description.trim(),
        totalQuantity: Number(newTicket.totalQuantity),
      });
      const updated = [...tickets, res.data.ticketCategory];
      setTickets(updated);
      onTicketsChanged?.(updated);
      setNewTicket({ name: '', description: '', totalQuantity: 50 });
      toast.success('Free ticket category added!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add ticket category.');
    } finally {
      setCreating(false);
    }
  };

  const handleSaveEdit = async (ticketId) => {
    try {
      const res = await api.put(`/events/${event._id}/tickets/${ticketId}`, {
        name: editDraft.name,
        description: editDraft.description,
        totalQuantity: Number(editDraft.totalQuantity),
        isActive: editDraft.isActive,
      });
      const updated = tickets.map((t) => (t._id === ticketId ? res.data.ticketCategory : t));
      setTickets(updated);
      onTicketsChanged?.(updated);
      setEditingId(null);
      toast.success('Ticket category updated.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update ticket category.');
    }
  };

  const handleDeleteTicket = async (ticketId) => {
    try {
      await api.delete(`/events/${event._id}/tickets/${ticketId}`);
      const updated = tickets.filter((t) => t._id !== ticketId);
      setTickets(updated);
      onTicketsChanged?.(updated);
      toast.success('Ticket category deleted.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cannot delete ticket category.');
    }
  };

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await api.put(`/events/${event._id}/tickets/settings`, {
        maxRegistrationLimit: settings.maxRegistrationLimit
          ? Number(settings.maxRegistrationLimit)
          : null,
        registrationStartDate: settings.registrationStartDate || null,
        registrationEndDate: settings.registrationEndDate || null,
      });
      onEventUpdated?.(res.data.event);
      toast.success('Event registration limits & dates saved.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save registration settings.');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Event-level registration limits */}
      <form
        onSubmit={handleSaveSettings}
        className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Event-Level Registration Settings
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Set an overall capacity cap or registration open/close dates.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            All Tickets FREE
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Max Registration Limit (Optional)
            </label>
            <input
              type="number"
              min={1}
              value={settings.maxRegistrationLimit}
              onChange={(e) =>
                setSettings({ ...settings, maxRegistrationLimit: e.target.value })
              }
              placeholder="Unlimited"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Registration Start Date
            </label>
            <input
              type="datetime-local"
              value={settings.registrationStartDate}
              onChange={(e) =>
                setSettings({ ...settings, registrationStartDate: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Registration End Date
            </label>
            <input
              type="datetime-local"
              value={settings.registrationEndDate}
              onChange={(e) =>
                setSettings({ ...settings, registrationEndDate: e.target.value })
              }
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingSettings}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-60"
        >
          {savingSettings ? <Spinner size="sm" className="text-white" /> : <Save className="w-3.5 h-3.5" />}
          Save Settings
        </button>
      </form>

      {/* Add Ticket Category */}
      <form
        onSubmit={handleCreateTicket}
        className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 space-y-4"
      >
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Ticket className="w-4 h-4 text-indigo-600" />
          Add Free Ticket Category
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Category Name *
            </label>
            <input
              type="text"
              required
              value={newTicket.name}
              onChange={(e) => setNewTicket({ ...newTicket, name: e.target.value })}
              placeholder="e.g. Student Pass, VIP Pass"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Total Quantity *
            </label>
            <input
              type="number"
              required
              min={1}
              value={newTicket.totalQuantity}
              onChange={(e) => setNewTicket({ ...newTicket, totalQuantity: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Description
            </label>
            <input
              type="text"
              value={newTicket.description}
              onChange={(e) => setNewTicket({ ...newTicket, description: e.target.value })}
              placeholder="Perks or eligibility"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={creating}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-60"
        >
          {creating ? <Spinner size="sm" className="text-white" /> : <Plus className="w-4 h-4" />}
          Add Ticket Category
        </button>
      </form>

      {/* Existing Ticket Categories */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {tickets.map((t) => {
          const isEditing = editingId === t._id;
          const remaining = Math.max(0, t.totalQuantity - (t.registeredCount || 0));

          return (
            <div
              key={t._id}
              className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-3"
            >
              {isEditing ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={editDraft.name}
                    onChange={(e) => setEditDraft({ ...editDraft, name: e.target.value })}
                    className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg font-semibold"
                  />
                  <input
                    type="text"
                    value={editDraft.description}
                    onChange={(e) => setEditDraft({ ...editDraft, description: e.target.value })}
                    placeholder="Description"
                    className="w-full px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <div className="flex items-center gap-3">
                    <div className="flex-1">
                      <label className="text-[11px] text-slate-500">Quantity</label>
                      <input
                        type="number"
                        min={t.registeredCount || 1}
                        value={editDraft.totalQuantity}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, totalQuantity: e.target.value })
                        }
                        className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium pt-4">
                      <input
                        type="checkbox"
                        checked={editDraft.isActive}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, isActive: e.target.checked })
                        }
                        className="accent-indigo-600"
                      />
                      Active
                    </label>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleSaveEdit(t._id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                    >
                      <Check className="w-3.5 h-3.5" /> Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-slate-900">{t.name}</h4>
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700">
                          FREE
                        </span>
                        {!t.isActive && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] bg-slate-100 text-slate-500">
                            Disabled
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {t.description || 'No description'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(t._id);
                          setEditDraft({
                            name: t.name,
                            description: t.description || '',
                            totalQuantity: t.totalQuantity,
                            isActive: t.isActive,
                          });
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                        title="Edit Category"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTicket(t._id)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                        title="Delete Category"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-600">
                      Booked: <strong>{t.registeredCount || 0}</strong> / {t.totalQuantity}
                    </span>
                    <span className="font-semibold text-indigo-600">{remaining} seats left</span>
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
