import React, { useState } from 'react';
import {
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Save,
  CheckSquare,
  ListChecks,
} from 'lucide-react';
import api from '../services/api';
import { useToast } from '../context/ToastContext';
import { Spinner } from './ui/Spinner';

const FIELD_TYPES = [
  { value: 'short_text', label: 'Short Text' },
  { value: 'long_text', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio Button' },
  { value: 'checkbox', label: 'Checkbox' },
  { value: 'date', label: 'Date' },
];

export default function RegistrationFormBuilder({ event, registrationForm, onSaved }) {
  const toast = useToast();
  const [fields, setFields] = useState(registrationForm?.fields || []);
  const [saving, setSaving] = useState(false);

  const addField = () => {
    const id = `fld_${Date.now().toString(36)}`;
    setFields((prev) => [
      ...prev,
      {
        id,
        name: `custom_${prev.length + 1}`,
        label: 'New Custom Field',
        type: 'short_text',
        required: false,
        placeholder: '',
        helpText: '',
        options: [],
        isSystemCore: false,
      },
    ]);
  };

  const updateField = (idx, updates) => {
    setFields((prev) =>
      prev.map((f, i) => {
        if (i !== idx) return f;
        const merged = { ...f, ...updates };
        if (
          updates.type &&
          ['dropdown', 'radio', 'checkbox'].includes(updates.type) &&
          (!merged.options || merged.options.length === 0)
        ) {
          merged.options = ['Option 1', 'Option 2'];
        }
        return merged;
      })
    );
  };

  const removeField = (idx) => {
    setFields((prev) => prev.filter((_, i) => i !== idx));
  };

  const moveField = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    const copy = [...fields];
    const [moved] = copy.splice(idx, 1);
    copy.splice(target, 0, moved);
    setFields(copy);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await api.put(`/events/${event._id}/registration-form`, { fields });
      setFields(res.data.registrationForm.fields);
      onSaved?.(res.data.registrationForm);
      toast.success('Dynamic registration form saved!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save registration form.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ListChecks className="w-5 h-5 text-indigo-600" />
            Dynamic Registration Form Builder
          </h3>
          <p className="text-xs text-slate-500 mt-1">
            Customize the exact fields visitors fill out on your public event page. Supports 9 field types with client & server validation.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={addField}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
          >
            <Plus className="w-4 h-4" /> Add Field
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? <Spinner size="sm" className="text-white" /> : <Save className="w-4 h-4" />}
            Save Form
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {fields.map((field, idx) => {
          const needsOptions = ['dropdown', 'radio', 'checkbox'].includes(field.type);

          return (
            <div
              key={field.id}
              className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 text-xs font-bold flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-sm text-slate-900">{field.label}</span>
                  {field.required && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200">
                      Required
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveField(idx, -1)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                    title="Move Up"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === fields.length - 1}
                    onClick={() => moveField(idx, 1)}
                    className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-30"
                    title="Move Down"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeField(idx)}
                    className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                    title="Remove Field"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Field Label</label>
                  <input
                    type="text"
                    value={field.label}
                    onChange={(e) => updateField(idx, { label: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Field Type</label>
                  <select
                    value={field.type}
                    onChange={(e) => updateField(idx, { type: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
                  >
                    {FIELD_TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Placeholder</label>
                  <input
                    type="text"
                    value={field.placeholder || ''}
                    onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                    placeholder="Optional placeholder"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                  />
                </div>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(field.required)}
                      onChange={(e) => updateField(idx, { required: e.target.checked })}
                      className="w-4 h-4 accent-indigo-600 rounded"
                    />
                    Mandatory Field
                  </label>
                </div>
              </div>

              {needsOptions && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                      <CheckSquare className="w-3.5 h-3.5 text-indigo-600" />
                      Custom Options
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateField(idx, {
                          options: [
                            ...(field.options || []),
                            `Option ${(field.options?.length || 0) + 1}`,
                          ],
                        })
                      }
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      + Add Option
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(field.options || []).map((opt, optIdx) => (
                      <div key={optIdx} className="flex items-center gap-1 bg-white border border-slate-300 rounded-lg px-2 py-1">
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const updated = [...field.options];
                            updated[optIdx] = e.target.value;
                            updateField(idx, { options: updated });
                          }}
                          className="text-xs w-28 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateField(idx, {
                              options: field.options.filter((_, oi) => oi !== optIdx),
                            })
                          }
                          className="text-rose-500 hover:text-rose-700 text-xs font-bold px-1"
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
