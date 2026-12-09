import React, { useState } from 'react';
import { Upload, Building2, Save } from 'lucide-react';
import DashboardLayout from '../layouts/DashboardLayout';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import api, { resolveAssetUrl } from '../services/api';
import { Spinner } from '../components/ui/Spinner';

export default function OrgSettingsPage() {
  const { organization, setOrganization } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState({
    name: organization?.name || '',
    phone: organization?.phone || '',
    description: organization?.description || '',
  });
  const [logoFile, setLogoFile] = useState(null);
  const [preview, setPreview] = useState(resolveAssetUrl(organization?.logoUrl));
  const [saving, setSaving] = useState(false);

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoFile(file);
    setPreview(URL.createObjectURL(file));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name);
      fd.append('phone', form.phone);
      fd.append('description', form.description);
      if (logoFile) fd.append('logo', logoFile);

      const res = await api.put('/organizations/profile', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setOrganization(res.data.organization);
      localStorage.setItem('eventify_org', JSON.stringify(res.data.organization));
      toast.success('Organization settings saved.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout>
      <div className="max-w-2xl space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Organization Settings</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Update your organization profile, logo, and contact information.
          </p>
        </div>

        <form
          onSubmit={handleSave}
          className="bg-white rounded-2xl border border-slate-200 shadow-card p-6 sm:p-8 space-y-5"
        >
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0">
              {preview ? (
                <img src={preview} alt="Organization logo" className="w-full h-full object-cover" />
              ) : (
                <Building2 className="w-7 h-7 text-slate-400" />
              )}
            </div>
            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 text-sm font-medium text-slate-700 hover:bg-slate-50">
              <Upload className="w-4 h-4" />
              Upload New Logo
              <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Organization Name
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">
              Email Address (Account Identifier)
            </label>
            <input
              type="email"
              disabled
              value={organization?.email || ''}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 text-slate-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Phone Number</label>
            <input
              type="tel"
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Description</label>
            <textarea
              rows={4}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:border-indigo-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? <Spinner size="sm" className="text-white" /> : <Save className="w-4 h-4" />}
            Save Changes
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
}
