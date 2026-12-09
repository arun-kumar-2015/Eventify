import React, { useState } from 'react';
import {
  ArrowUp,
  ArrowDown,
  Trash2,
  Plus,
  Eye,
  Edit3,
  Save,
  Palette,
  Upload,
  Monitor,
  Smartphone,
  EyeOff,
  Image as ImageIcon,
} from 'lucide-react';
import LandingPageRenderer from './LandingPageRenderer';
import { useToast } from '../context/ToastContext';
import api, { resolveAssetUrl } from '../services/api';
import { Spinner } from './ui/Spinner';

const SECTION_CATALOG = [
  { type: 'hero', label: 'Hero / Banner Section', defaultData: { badge: 'Featured Event', heading: 'Event Title', subheading: 'Join us for an amazing experience.', ctaText: 'Register Now — Free', bannerImage: '' } },
  { type: 'about', label: 'About the Event', defaultData: { heading: 'About the Event', content: 'Describe your event vision and agenda.', highlightQuote: '' } },
  { type: 'highlights', label: 'Event Highlights', defaultData: { heading: 'Event Highlights', subtitle: 'What makes this event special', items: [{ title: 'Keynote Talks', description: 'Insights from top leaders.' }] } },
  { type: 'schedule', label: 'Event Schedule', defaultData: { heading: 'Event Schedule', subtitle: 'Full day timeline', items: [{ time: '10:00 AM', title: 'Opening Keynote', speaker: 'Host', description: 'Welcome session.' }] } },
  { type: 'speakers', label: 'Speakers / Guests', defaultData: { heading: 'Speakers & Guests', subtitle: 'Meet our lineup', items: [{ name: 'Jane Doe', role: 'Principal Architect', company: 'TechCorp', bio: 'Building scalable systems.', imageUrl: '' }] } },
  { type: 'sponsors', label: 'Sponsors', defaultData: { heading: 'Sponsors & Partners', subtitle: 'Supported by', items: [{ name: 'Partner Org', tier: 'Gold Sponsor', logoUrl: '', website: '' }] } },
  { type: 'venue', label: 'Venue Details', defaultData: { heading: 'Venue Details', venueName: '', address: '', instructions: 'Bring your digital QR pass.', mapLink: '' } },
  { type: 'faq', label: 'FAQs', defaultData: { heading: 'Frequently Asked Questions', items: [{ question: 'Is registration free?', answer: 'Yes, all passes are free.' }] } },
  { type: 'contact', label: 'Contact Information', defaultData: { heading: 'Contact Us', organizerName: '', email: '', phone: '', note: '' } },
  { type: 'registration', label: 'Registration Section', defaultData: { heading: 'Reserve Your Free Spot', subheading: 'Select a ticket pass and complete the form.' } },
];

const FONTS = ['Inter', 'Plus Jakarta Sans', 'Poppins', 'Merriweather', 'JetBrains Mono'];

export default function LandingPageBuilder({
  event,
  organization,
  landingPage,
  registrationForm,
  ticketCategories,
  onSaved,
}) {
  const toast = useToast();
  const [config, setConfig] = useState(() => ({
    templateName: landingPage?.templateName || 'modern-saas',
    theme: landingPage?.theme || {
      primaryColor: '#4F46E5',
      secondaryColor: '#0F172A',
      accentColor: '#10B981',
      backgroundColor: '#FFFFFF',
      surfaceColor: '#F8FAFC',
      textColor: '#0F172A',
      fontFamily: 'Inter',
      buttonRadius: 'rounded-lg',
    },
    galleryImages: landingPage?.galleryImages || [],
    sections: landingPage?.sections || [],
  }));

  const [selectedSectionId, setSelectedSectionId] = useState(
    landingPage?.sections?.[0]?.id || null
  );
  const [viewMode, setViewMode] = useState('split'); // 'split' | 'editor' | 'preview'
  const [previewDevice, setPreviewDevice] = useState('desktop'); // 'desktop' | 'mobile'
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [showAddMenu, setShowAddMenu] = useState(false);

  const selectedSection = config.sections.find((s) => s.id === selectedSectionId);

  const updateTheme = (key, value) => {
    setConfig((prev) => ({
      ...prev,
      theme: { ...prev.theme, [key]: value },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await api.put(`/events/${event._id}/landing-page`, config);
      onSaved?.(res.data.landingPage);
      toast.success('Landing page configuration saved to database!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save landing page.');
    } finally {
      setSaving(false);
    }
  };

  const uploadBuilderImage = async (file) => {
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('folder', 'eventify/landing');
      const res = await api.post('/uploads/image', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('Image uploaded.');
      return res.data.url;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Image upload failed.');
      return null;
    } finally {
      setUploadingImage(false);
    }
  };

  const addSection = (catalogItem) => {
    const newId = `sec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    const newSec = {
      id: newId,
      type: catalogItem.type,
      title: catalogItem.label,
      enabled: true,
      data: JSON.parse(JSON.stringify(catalogItem.defaultData)),
    };
    setConfig((prev) => ({ ...prev, sections: [...prev.sections, newSec] }));
    setSelectedSectionId(newId);
    setShowAddMenu(false);
  };

  const moveSection = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= config.sections.length) return;
    const copy = [...config.sections];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    setConfig((prev) => ({ ...prev, sections: copy }));
  };

  const removeSection = (id) => {
    const filtered = config.sections.filter((s) => s.id !== id);
    setConfig((prev) => ({ ...prev, sections: filtered }));
    if (selectedSectionId === id) {
      setSelectedSectionId(filtered[0]?.id || null);
    }
  };

  const toggleSectionEnabled = (id) => {
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === id ? { ...s, enabled: !s.enabled } : s)),
    }));
  };

  const updateSelectedSectionData = (field, value) => {
    setConfig((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id === selectedSectionId ? { ...s, data: { ...s.data, [field]: value } } : s
      ),
    }));
  };

  const updateListItem = (idx, key, val) => {
    const items = [...(selectedSection?.data?.items || [])];
    items[idx] = { ...items[idx], [key]: val };
    updateSelectedSectionData('items', items);
  };

  const addListItem = (templateObj) => {
    const items = [...(selectedSection?.data?.items || []), templateObj];
    updateSelectedSectionData('items', items);
  };

  const removeListItem = (idx) => {
    const items = (selectedSection?.data?.items || []).filter((_, i) => i !== idx);
    updateSelectedSectionData('items', items);
  };

  const renderSectionEditor = () => {
    if (!selectedSection) {
      return (
        <div className="p-6 text-center text-sm text-slate-500">
          Select a section from the list to edit its content.
        </div>
      );
    }

    const d = selectedSection.data || {};
    const type = selectedSection.type;

    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
          <div>
            <span className="text-[11px] uppercase tracking-wider font-bold text-indigo-600">
              Editing Section
            </span>
            <h4 className="font-bold text-slate-900">{selectedSection.title}</h4>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={selectedSection.enabled !== false}
              onChange={() => toggleSectionEnabled(selectedSection.id)}
              className="accent-indigo-600 rounded"
            />
            Visible on page
          </label>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Section Label (Editor Title)
          </label>
          <input
            type="text"
            value={selectedSection.title || ''}
            onChange={(e) => {
              const title = e.target.value;
              setConfig((prev) => ({
                ...prev,
                sections: prev.sections.map((s) =>
                  s.id === selectedSectionId ? { ...s, title } : s
                ),
              }));
            }}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
          />
        </div>

        {/* Common heading */}
        {d.heading !== undefined && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Heading</label>
            <input
              type="text"
              value={d.heading || ''}
              onChange={(e) => updateSelectedSectionData('heading', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
        )}

        {d.subheading !== undefined && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subheading</label>
            <textarea
              rows={2}
              value={d.subheading || ''}
              onChange={(e) => updateSelectedSectionData('subheading', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
        )}

        {d.subtitle !== undefined && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subtitle</label>
            <input
              type="text"
              value={d.subtitle || ''}
              onChange={(e) => updateSelectedSectionData('subtitle', e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
          </div>
        )}

        {type === 'hero' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Badge Text</label>
              <input
                type="text"
                value={d.badge || ''}
                onChange={(e) => updateSelectedSectionData('badge', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">CTA Button Text</label>
              <input
                type="text"
                value={d.ctaText || ''}
                onChange={(e) => updateSelectedSectionData('ctaText', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Custom Hero Banner
              </label>
              <div className="flex items-center gap-3">
                <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingImage ? 'Uploading...' : 'Upload Banner'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = await uploadBuilderImage(f);
                      if (url) updateSelectedSectionData('bannerImage', url);
                    }}
                  />
                </label>
                {d.bannerImage && (
                  <button
                    type="button"
                    onClick={() => updateSelectedSectionData('bannerImage', '')}
                    className="text-xs text-rose-600 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
            </div>
          </>
        )}

        {type === 'about' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Event Description / Content
              </label>
              <textarea
                rows={4}
                value={d.content || ''}
                onChange={(e) => updateSelectedSectionData('content', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Highlight Callout
              </label>
              <input
                type="text"
                value={d.highlightQuote || ''}
                onChange={(e) => updateSelectedSectionData('highlightQuote', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
          </>
        )}

        {type === 'venue' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Venue Name</label>
              <input
                type="text"
                value={d.venueName || ''}
                onChange={(e) => updateSelectedSectionData('venueName', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Address</label>
              <input
                type="text"
                value={d.address || ''}
                onChange={(e) => updateSelectedSectionData('address', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Instructions</label>
              <textarea
                rows={2}
                value={d.instructions || ''}
                onChange={(e) => updateSelectedSectionData('instructions', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Map URL</label>
              <input
                type="url"
                value={d.mapLink || ''}
                onChange={(e) => updateSelectedSectionData('mapLink', e.target.value)}
                placeholder="https://maps.google.com/..."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
          </>
        )}

        {type === 'contact' && (
          <>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Organizer Name</label>
              <input
                type="text"
                value={d.organizerName || ''}
                onChange={(e) => updateSelectedSectionData('organizerName', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                <input
                  type="email"
                  value={d.email || ''}
                  onChange={(e) => updateSelectedSectionData('email', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
                <input
                  type="text"
                  value={d.phone || ''}
                  onChange={(e) => updateSelectedSectionData('phone', e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Note</label>
              <textarea
                rows={2}
                value={d.note || ''}
                onChange={(e) => updateSelectedSectionData('note', e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />
            </div>
          </>
        )}

        {/* Repeatable items for highlights, schedule, speakers, sponsors, faq */}
        {['highlights', 'schedule', 'speakers', 'sponsors', 'faq'].includes(type) && (
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Items ({(d.items || []).length})
              </span>
              <button
                type="button"
                onClick={() => {
                  const defaults = {
                    highlights: { title: 'New Highlight', description: 'Highlight detail' },
                    schedule: { time: '12:00 PM', title: 'New Session', speaker: '', description: '' },
                    speakers: { name: 'New Speaker', role: 'Speaker', company: '', bio: '', imageUrl: '' },
                    sponsors: { name: 'New Sponsor', tier: 'Partner', logoUrl: '', website: '' },
                    faq: { question: 'New Question?', answer: 'Answer here.' },
                  };
                  addListItem(defaults[type]);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
              >
                <Plus className="w-3.5 h-3.5" /> Add Item
              </button>
            </div>

            {(d.items || []).map((item, idx) => (
              <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-semibold text-slate-500">#{idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => removeListItem(idx)}
                    className="text-rose-500 hover:text-rose-700"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {type === 'highlights' && (
                  <>
                    <input
                      type="text"
                      value={item.title || ''}
                      onChange={(e) => updateListItem(idx, 'title', e.target.value)}
                      placeholder="Highlight title"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <textarea
                      rows={2}
                      value={item.description || ''}
                      onChange={(e) => updateListItem(idx, 'description', e.target.value)}
                      placeholder="Description"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                  </>
                )}

                {type === 'schedule' && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={item.time || ''}
                        onChange={(e) => updateListItem(idx, 'time', e.target.value)}
                        placeholder="Time (e.g. 10:00 AM)"
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                      <input
                        type="text"
                        value={item.speaker || ''}
                        onChange={(e) => updateListItem(idx, 'speaker', e.target.value)}
                        placeholder="Speaker"
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <input
                      type="text"
                      value={item.title || ''}
                      onChange={(e) => updateListItem(idx, 'title', e.target.value)}
                      placeholder="Session title"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <input
                      type="text"
                      value={item.description || ''}
                      onChange={(e) => updateListItem(idx, 'description', e.target.value)}
                      placeholder="Session summary"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                  </>
                )}

                {type === 'speakers' && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={item.name || ''}
                        onChange={(e) => updateListItem(idx, 'name', e.target.value)}
                        placeholder="Speaker Name"
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                      <input
                        type="text"
                        value={item.role || ''}
                        onChange={(e) => updateListItem(idx, 'role', e.target.value)}
                        placeholder="Role / Title"
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <input
                      type="text"
                      value={item.company || ''}
                      onChange={(e) => updateListItem(idx, 'company', e.target.value)}
                      placeholder="Company"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <textarea
                      rows={2}
                      value={item.bio || ''}
                      onChange={(e) => updateListItem(idx, 'bio', e.target.value)}
                      placeholder="Short bio"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <label className="cursor-pointer inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-600">
                      <Upload className="w-3 h-3" /> Upload Speaker Photo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadBuilderImage(f);
                          if (url) updateListItem(idx, 'imageUrl', url);
                        }}
                      />
                    </label>
                  </>
                )}

                {type === 'sponsors' && (
                  <>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={item.name || ''}
                        onChange={(e) => updateListItem(idx, 'name', e.target.value)}
                        placeholder="Sponsor Name"
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                      <input
                        type="text"
                        value={item.tier || ''}
                        onChange={(e) => updateListItem(idx, 'tier', e.target.value)}
                        placeholder="Tier (Gold, Silver...)"
                        className="px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                    <label className="cursor-pointer inline-flex items-center gap-1.5 text-[11px] font-semibold text-indigo-600">
                      <Upload className="w-3 h-3" /> Upload Sponsor Logo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const f = e.target.files?.[0];
                          if (!f) return;
                          const url = await uploadBuilderImage(f);
                          if (url) updateListItem(idx, 'logoUrl', url);
                        }}
                      />
                    </label>
                  </>
                )}

                {type === 'faq' && (
                  <>
                    <input
                      type="text"
                      value={item.question || ''}
                      onChange={(e) => updateListItem(idx, 'question', e.target.value)}
                      placeholder="Question"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                    <textarea
                      rows={2}
                      value={item.answer || ''}
                      onChange={(e) => updateListItem(idx, 'answer', e.target.value)}
                      placeholder="Answer"
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                    />
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Builder Toolbar */}
      <div className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-card flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          {[
            { id: 'split', label: 'Split View' },
            { id: 'editor', label: 'Editor Only', icon: Edit3 },
            { id: 'preview', label: 'Full Preview', icon: Eye },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                viewMode === m.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          {viewMode !== 'editor' && (
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setPreviewDevice('desktop')}
                className={`p-1.5 rounded-lg ${
                  previewDevice === 'desktop' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500'
                }`}
                title="Desktop Preview"
              >
                <Monitor className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setPreviewDevice('mobile')}
                className={`p-1.5 rounded-lg ${
                  previewDevice === 'mobile' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-500'
                }`}
                title="Mobile Preview"
              >
                <Smartphone className="w-4 h-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-xs sm:text-sm font-semibold hover:bg-indigo-700 disabled:opacity-60"
          >
            {saving ? <Spinner size="sm" className="text-white" /> : <Save className="w-4 h-4" />}
            Save Landing Page
          </button>
        </div>
      </div>

      {/* Main Split / Single Layout */}
      <div
        className={`grid gap-5 ${
          viewMode === 'split' ? 'grid-cols-1 xl:grid-cols-12' : 'grid-cols-1'
        }`}
      >
        {/* Left Editor Panel */}
        {viewMode !== 'preview' && (
          <div
            className={`space-y-5 ${viewMode === 'split' ? 'xl:col-span-5' : 'max-w-4xl mx-auto w-full'}`}
          >
            {/* Theme & Appearance */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Palette className="w-4 h-4 text-indigo-600" />
                  Template, Colors & Appearance
                </h3>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Landing Page Template
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'modern-saas', label: 'Modern SaaS' },
                    { id: 'conference-bold', label: 'Conference Bold' },
                    { id: 'minimal-clean', label: 'Minimal Clean' },
                  ].map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setConfig((prev) => ({ ...prev, templateName: tpl.id }))}
                      className={`px-2.5 py-2 rounded-xl border text-xs font-semibold transition-all ${
                        config.templateName === tpl.id
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Primary Color
                  </label>
                  <input
                    type="color"
                    value={config.theme.primaryColor || '#4F46E5'}
                    onChange={(e) => updateTheme('primaryColor', e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Hero Accent
                  </label>
                  <input
                    type="color"
                    value={config.theme.secondaryColor || '#0F172A'}
                    onChange={(e) => updateTheme('secondaryColor', e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    CTA Accent
                  </label>
                  <input
                    type="color"
                    value={config.theme.accentColor || '#10B981'}
                    onChange={(e) => updateTheme('accentColor', e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Background
                  </label>
                  <input
                    type="color"
                    value={config.theme.backgroundColor || '#FFFFFF'}
                    onChange={(e) => updateTheme('backgroundColor', e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Surface Alt
                  </label>
                  <input
                    type="color"
                    value={config.theme.surfaceColor || '#F8FAFC'}
                    onChange={(e) => updateTheme('surfaceColor', e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 cursor-pointer"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Text Color
                  </label>
                  <input
                    type="color"
                    value={config.theme.textColor || '#0F172A'}
                    onChange={(e) => updateTheme('textColor', e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-200 cursor-pointer"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Font Family
                  </label>
                  <select
                    value={config.theme.fontFamily || 'Inter'}
                    onChange={(e) => updateTheme('fontFamily', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
                  >
                    {FONTS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Button Style
                  </label>
                  <select
                    value={config.theme.buttonRadius || 'rounded-lg'}
                    onChange={(e) => updateTheme('buttonRadius', e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
                  >
                    <option value="rounded-lg">Rounded</option>
                    <option value="rounded-full">Pill</option>
                    <option value="rounded-none">Sharp</option>
                  </select>
                </div>
              </div>

              {/* Additional Gallery Images */}
              <div className="pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-slate-400" />
                    Additional Event Images ({config.galleryImages.length})
                  </span>
                  <label className="cursor-pointer text-xs font-semibold text-indigo-600 hover:underline">
                    + Upload Image
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        const url = await uploadBuilderImage(f);
                        if (url) {
                          setConfig((prev) => ({
                            ...prev,
                            galleryImages: [...prev.galleryImages, url],
                          }));
                        }
                      }}
                    />
                  </label>
                </div>
                {config.galleryImages.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {config.galleryImages.map((img, i) => (
                      <div key={i} className="relative group w-14 h-14 rounded-lg overflow-hidden border">
                        <img src={resolveAssetUrl(img)} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setConfig((prev) => ({
                              ...prev,
                              galleryImages: prev.galleryImages.filter((_, idx) => idx !== i),
                            }))
                          }
                          className="absolute inset-0 bg-black/50 text-white opacity-0 group-hover:opacity-100 flex items-center justify-center text-xs"
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Sections List & Reordering */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">
                  Page Sections ({config.sections.length})
                </h3>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setShowAddMenu((v) => !v)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Section
                  </button>
                  {showAddMenu && (
                    <div className="absolute right-0 mt-2 w-60 bg-white rounded-xl border border-slate-200 shadow-elevated z-20 py-1.5 max-h-72 overflow-y-auto">
                      {SECTION_CATALOG.map((item) => (
                        <button
                          key={item.type}
                          type="button"
                          onClick={() => addSection(item)}
                          className="w-full text-left px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-indigo-50 hover:text-indigo-700"
                        >
                          + {item.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {config.sections.map((sec, idx) => {
                  const isSelected = sec.id === selectedSectionId;
                  return (
                    <div
                      key={sec.id}
                      onClick={() => setSelectedSectionId(sec.id)}
                      className={`flex items-center justify-between gap-2 p-2.5 rounded-xl border cursor-pointer transition-all ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-50/70'
                          : 'border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="text-xs font-mono text-slate-400 w-4">{idx + 1}.</span>
                        <span
                          className={`text-xs font-semibold truncate ${
                            sec.enabled === false ? 'line-through text-slate-400' : 'text-slate-800'
                          }`}
                        >
                          {sec.title}
                        </span>
                      </div>
                      <div
                        className="flex items-center gap-1 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => toggleSectionEnabled(sec.id)}
                          title={sec.enabled === false ? 'Show Section' : 'Hide Section'}
                          className="p-1 rounded hover:bg-white text-slate-500"
                        >
                          {sec.enabled === false ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSection(idx, -1)}
                          title="Move Up"
                          className="p-1 rounded hover:bg-white text-slate-500 disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === config.sections.length - 1}
                          onClick={() => moveSection(idx, 1)}
                          title="Move Down"
                          className="p-1 rounded hover:bg-white text-slate-500 disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeSection(sec.id)}
                          title="Delete Section"
                          className="p-1 rounded hover:bg-rose-50 text-rose-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Active Section Content Editor */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-card p-5">
              {renderSectionEditor()}
            </div>
          </div>
        )}

        {/* Right Live Preview Panel */}
        {viewMode !== 'editor' && (
          <div className={viewMode === 'split' ? 'xl:col-span-7' : 'w-full'}>
            <div className="bg-slate-200/70 rounded-2xl p-3 border border-slate-200 sticky top-4">
              <div className="flex items-center justify-between px-2 pb-2.5 text-xs text-slate-600">
                <span className="font-semibold">Live Interactive Preview</span>
                <span className="font-mono text-[11px] bg-white px-2.5 py-0.5 rounded-full border border-slate-200">
                  /event/{event.slug}
                </span>
              </div>
              <div
                className={`mx-auto bg-white rounded-xl overflow-hidden border border-slate-300 shadow-elevated max-h-[82vh] overflow-y-auto transition-all ${
                  previewDevice === 'mobile' ? 'max-w-[390px]' : 'w-full'
                }`}
              >
                <LandingPageRenderer
                  event={event}
                  organization={organization}
                  landingPage={config}
                  registrationForm={registrationForm}
                  ticketCategories={ticketCategories}
                  previewMode={true}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
