import React, { useState, useEffect } from 'react';
import { Check, Ticket, AlertCircle, Lock, ArrowRight } from 'lucide-react';
import { Spinner } from './ui/Spinner';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

export default function DynamicRegistrationWidget({
  event,
  fields = [],
  ticketCategories = [],
  registrationState = { isOpen: true, closedReason: '' },
  theme = {},
  onSubmitRegistration,
  previewMode = false,
}) {
  const activeTickets = ticketCategories.filter((t) => t.isActive !== false);
  const firstAvailable = activeTickets.find(
    (t) => (t.remainingSeats ?? t.totalQuantity - (t.registeredCount || 0)) > 0
  );

  const [selectedTicketId, setSelectedTicketId] = useState(firstAvailable?._id || '');
  const [responses, setResponses] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!selectedTicketId && firstAvailable?._id) {
      setSelectedTicketId(firstAvailable._id);
    }
  }, [firstAvailable, selectedTicketId]);

  const primaryColor = theme.primaryColor || '#4F46E5';
  const buttonRadius = theme.buttonRadius || 'rounded-lg';

  const handleFieldChange = (name, value) => {
    setResponses((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleCheckboxToggle = (name, option) => {
    const current = Array.isArray(responses[name]) ? responses[name] : [];
    const updated = current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option];
    handleFieldChange(name, updated);
  };

  const validateClient = () => {
    const errors = {};
    if (!selectedTicketId) {
      errors._ticket = 'Please select a ticket category.';
    }

    for (const field of fields) {
      const key = field.name || field.id;
      const val = responses[key];
      const isEmpty =
        val === undefined ||
        val === null ||
        (typeof val === 'string' && val.trim() === '') ||
        (Array.isArray(val) && val.length === 0);

      if (field.required && isEmpty) {
        errors[key] = `${field.label} is required.`;
        continue;
      }

      if (!isEmpty) {
        if (field.type === 'email' && !EMAIL_REGEX.test(String(val).trim())) {
          errors[key] = 'Please enter a valid email address.';
        }
        if (field.type === 'phone' && !PHONE_REGEX.test(String(val).trim())) {
          errors[key] = 'Please enter a valid phone number.';
        }
        if (field.type === 'number' && Number.isNaN(Number(val))) {
          errors[key] = `${field.label} must be a valid number.`;
        }
      }
    }
    return errors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    if (previewMode) return;

    const errors = validateClient();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitRegistration({
        ticketCategoryId: selectedTicketId,
        responses,
      });
    } catch (err) {
      const serverErrors = err.response?.data?.errors;
      if (serverErrors && typeof serverErrors === 'object') {
        setFieldErrors(serverErrors);
      }
      setSubmitError(
        err.response?.data?.message || 'Unable to complete registration. Please check your entries.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!registrationState.isOpen && !previewMode) {
    return (
      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-8 text-center">
        <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto mb-3">
          <Lock className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold text-slate-900">Registrations Unavailable</h3>
        <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
          {registrationState.closedReason || 'Registrations for this event are currently closed.'}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-8">
      {/* Step 1: Ticket Category Selection */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h4 className="text-base font-semibold text-slate-900 flex items-center gap-2">
            <Ticket className="w-4 h-4" style={{ color: primaryColor }} />
            1. Select Your Free Ticket Pass
          </h4>
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
            100% Free Registration
          </span>
        </div>

        {activeTickets.length === 0 ? (
          <p className="text-sm text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-4">
            No active ticket categories configured yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {activeTickets.map((ticket) => {
              const remaining =
                ticket.remainingSeats ??
                Math.max(0, ticket.totalQuantity - (ticket.registeredCount || 0));
              const soldOut = remaining <= 0;
              const selected = selectedTicketId === ticket._id;

              return (
                <button
                  type="button"
                  key={ticket._id}
                  disabled={soldOut}
                  onClick={() => {
                    setSelectedTicketId(ticket._id);
                    setFieldErrors((prev) => {
                      const next = { ...prev };
                      delete next._ticket;
                      return next;
                    });
                  }}
                  className={`text-left p-4 rounded-xl border-2 transition-all relative ${
                    soldOut
                      ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                      : selected
                      ? 'bg-white shadow-sm'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                  style={selected && !soldOut ? { borderColor: primaryColor } : undefined}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-semibold text-slate-900 text-sm">{ticket.name}</span>
                    {selected && !soldOut && (
                      <span
                        className="w-5 h-5 rounded-full text-white flex items-center justify-center shrink-0"
                        style={{ backgroundColor: primaryColor }}
                      >
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                  {ticket.description && (
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{ticket.description}</p>
                  )}
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-600">FREE</span>
                    <span
                      className={`font-medium ${
                        soldOut
                          ? 'text-rose-600'
                          : remaining <= 10
                          ? 'text-amber-600'
                          : 'text-slate-600'
                      }`}
                    >
                      {soldOut ? 'Sold Out' : `${remaining} seats left`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}
        {fieldErrors._ticket && (
          <p className="text-xs text-rose-600 mt-1.5 flex items-center gap-1">
            <AlertCircle className="w-3.5 h-3.5" /> {fieldErrors._ticket}
          </p>
        )}
      </div>

      {/* Step 2: Dynamic Registration Form Fields */}
      <div>
        <h4 className="text-base font-semibold text-slate-900 mb-4">
          2. Participant Information
        </h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fields.map((field) => {
            const key = field.name || field.id;
            const value = responses[key] ?? (field.type === 'checkbox' ? [] : '');
            const error = fieldErrors[key];
            const isFullWidth =
              field.type === 'long_text' || field.type === 'checkbox' || field.type === 'radio';

            return (
              <div key={field.id} className={isFullWidth ? 'md:col-span-2' : ''}>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">
                  {field.label}
                  {field.required && <span className="text-rose-500 ml-1">*</span>}
                </label>

                {field.type === 'short_text' && (
                  <input
                    type="text"
                    value={value}
                    onChange={(e) => handleFieldChange(key, e.target.value)}
                    placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                    className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                      error ? 'border-rose-400' : 'border-slate-300 focus:border-indigo-500'
                    }`}
                  />
                )}

                {field.type === 'long_text' && (
                  <textarea
                    rows={3}
                    value={value}
                    onChange={(e) => handleFieldChange(key, e.target.value)}
                    placeholder={field.placeholder || `Enter ${field.label.toLowerCase()}`}
                    className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                      error ? 'border-rose-400' : 'border-slate-300 focus:border-indigo-500'
                    }`}
                  />
                )}

                {field.type === 'email' && (
                  <input
                    type="email"
                    value={value}
                    onChange={(e) => handleFieldChange(key, e.target.value)}
                    placeholder={field.placeholder || 'you@example.com'}
                    className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                      error ? 'border-rose-400' : 'border-slate-300 focus:border-indigo-500'
                    }`}
                  />
                )}

                {field.type === 'phone' && (
                  <input
                    type="tel"
                    value={value}
                    onChange={(e) => handleFieldChange(key, e.target.value)}
                    placeholder={field.placeholder || '+91 98765 43210'}
                    className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                      error ? 'border-rose-400' : 'border-slate-300 focus:border-indigo-500'
                    }`}
                  />
                )}

                {field.type === 'number' && (
                  <input
                    type="number"
                    value={value}
                    onChange={(e) => handleFieldChange(key, e.target.value)}
                    placeholder={field.placeholder || '0'}
                    className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                      error ? 'border-rose-400' : 'border-slate-300 focus:border-indigo-500'
                    }`}
                  />
                )}

                {field.type === 'date' && (
                  <input
                    type="date"
                    value={value}
                    onChange={(e) => handleFieldChange(key, e.target.value)}
                    className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                      error ? 'border-rose-400' : 'border-slate-300 focus:border-indigo-500'
                    }`}
                  />
                )}

                {field.type === 'dropdown' && (
                  <select
                    value={value}
                    onChange={(e) => handleFieldChange(key, e.target.value)}
                    className={`w-full px-3.5 py-2.5 text-sm bg-white border rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 ${
                      error ? 'border-rose-400' : 'border-slate-300 focus:border-indigo-500'
                    }`}
                  >
                    <option value="">{field.placeholder || `Select ${field.label}`}</option>
                    {(field.options || []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                )}

                {field.type === 'radio' && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {(field.options || []).map((opt) => (
                      <label
                        key={opt}
                        className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-sm cursor-pointer transition-colors ${
                          value === opt
                            ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-medium'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={key}
                          value={opt}
                          checked={value === opt}
                          onChange={(e) => handleFieldChange(key, e.target.value)}
                          className="accent-indigo-600"
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                )}

                {field.type === 'checkbox' && (
                  <div className="flex flex-wrap gap-2.5 pt-1">
                    {(field.options || []).map((opt) => {
                      const checked = Array.isArray(value) && value.includes(opt);
                      return (
                        <label
                          key={opt}
                          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-sm cursor-pointer transition-colors ${
                            checked
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-700 font-medium'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => handleCheckboxToggle(key, opt)}
                            className="accent-indigo-600 rounded"
                          />
                          {opt}
                        </label>
                      );
                    })}
                  </div>
                )}

                {field.helpText && !error && (
                  <p className="text-xs text-slate-500 mt-1">{field.helpText}</p>
                )}
                {error && (
                  <p className="text-xs text-rose-600 mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {error}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {submitError && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{submitError}</span>
        </div>
      )}

      <div className="pt-2">
        <button
          type={previewMode ? 'button' : 'submit'}
          disabled={submitting || activeTickets.length === 0}
          style={{ backgroundColor: primaryColor }}
          className={`w-full sm:w-auto px-8 py-3.5 text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-all inline-flex items-center justify-center gap-2 disabled:opacity-60 ${buttonRadius}`}
        >
          {submitting && <Spinner size="sm" className="text-white" />}
          {previewMode ? 'Complete Free Registration (Preview)' : 'Complete Free Registration'}
          {!submitting && <ArrowRight className="w-4 h-4" />}
        </button>
      </div>
    </form>
  );
}
