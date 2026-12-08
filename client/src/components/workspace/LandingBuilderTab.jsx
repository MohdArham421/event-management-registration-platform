import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  Loader2,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import FileUploadField from '../FileUploadField';
import LandingPageRenderer from '../LandingPageRenderer';

const SECTION_TEMPLATES = {
  about: { title: 'About the Event', content: { body: 'Share the story and purpose of your event.' } },
  schedule: {
    title: 'Event Schedule',
    content: { items: [{ time: '10:00 AM', title: 'Opening Session', speaker: 'Host' }] },
  },
  speakers: {
    title: 'Speakers / Guests',
    content: { items: [{ name: 'Speaker Name', role: 'Title / Company', bio: 'Short bio' }] },
  },
  sponsors: {
    title: 'Sponsors',
    content: { items: [{ name: 'Sponsor Name', tier: 'Gold' }] },
  },
  venue: {
    title: 'Venue Details',
    content: { address: '', instructions: 'Bring your digital registration pass.' },
  },
  faqs: {
    title: 'FAQs',
    content: { items: [{ question: 'Who can attend?', answer: 'Open to all registered participants.' }] },
  },
  contact: {
    title: 'Contact Information',
    content: { email: '', phone: '', note: 'Feel free to email us with any questions.' },
  },
};

export default function LandingBuilderTab({ event, organization, onEventUpdated }) {
  const [lp, setLp] = useState(event.landingPage);
  const [showPreview, setShowPreview] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [dragIndex, setDragIndex] = useState(null);

  const updateTheme = (key, val) => {
    setLp({ ...lp, theme: { ...lp.theme, [key]: val } });
  };

  const updateSection = (idx, updater) => {
    const next = [...(lp.sections || [])];
    next[idx] = updater(next[idx]);
    setLp({ ...lp, sections: next });
  };

  const moveSection = (fromIdx, toIdx) => {
    const sections = [...(lp.sections || [])];
    if (toIdx < 0 || toIdx >= sections.length) return;
    const [moved] = sections.splice(fromIdx, 1);
    sections.splice(toIdx, 0, moved);
    setLp({ ...lp, sections });
  };

  const addSection = (type) => {
    const preset = SECTION_TEMPLATES[type];
    if (!preset) return;
    const newSec = {
      id: `sec-${type}-${Date.now()}`,
      type,
      title: preset.title,
      enabled: true,
      content: JSON.parse(JSON.stringify(preset.content)),
    };
    setLp({ ...lp, sections: [...(lp.sections || []), newSec] });
  };

  const removeSection = (idx) => {
    setLp({
      ...lp,
      sections: (lp.sections || []).filter((_, i) => i !== idx),
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const { data } = await api.patch(`/events/${event._id}/landing`, lp);
      onEventUpdated(data.event);
      setMessage('Landing page saved successfully.');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save landing page.'));
    } finally {
      setSaving(false);
    }
  };

  const previewEvent = { ...event, landingPage: lp };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-slate-900">Landing Page Builder</h2>
          <p className="text-xs text-slate-500">
            Customize template, theme, sections (drag or use arrows to reorder), and preview live.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowPreview(!showPreview)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {showPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showPreview ? 'Hide Live Preview' : 'Show Live Preview'}
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-60"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving...' : 'Save Landing Page'}
          </button>
        </div>
      </div>

      {message && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
          {message}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className={`grid gap-6 ${showPreview ? 'xl:grid-cols-12 items-start' : 'grid-cols-1'}`}>
        {/* Editor Panel */}
        <div className={showPreview ? 'xl:col-span-5 space-y-5' : 'space-y-5'}>
          {/* Template & Theme */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="font-bold text-sm text-slate-900">1. Template &amp; Appearance</h3>

            <div className="grid grid-cols-2 gap-3">
              {['modern', 'classic'].map((tpl) => (
                <button
                  key={tpl}
                  type="button"
                  onClick={() => setLp({ ...lp, template: tpl })}
                  className={`p-3 rounded-xl border text-left transition ${
                    lp.template === tpl
                      ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-200'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <p className="text-sm font-semibold capitalize text-slate-900">{tpl} Layout</p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {tpl === 'modern' ? 'Full-bleed gradient hero' : 'Centered editorial header'}
                  </p>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Primary Color</label>
                <input
                  type="color"
                  value={lp.theme?.primaryColor || '#4f46e5'}
                  onChange={(e) => updateTheme('primaryColor', e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-300 cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Accent Color</label>
                <input
                  type="color"
                  value={lp.theme?.accentColor || '#0ea5e9'}
                  onChange={(e) => updateTheme('accentColor', e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-300 cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Page Bg</label>
                <input
                  type="color"
                  value={lp.theme?.backgroundColor || '#f8fafc'}
                  onChange={(e) => updateTheme('backgroundColor', e.target.value)}
                  className="h-9 w-full rounded-lg border border-slate-300 cursor-pointer"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Font Family</label>
              <select
                value={lp.theme?.fontFamily || 'Inter'}
                onChange={(e) => updateTheme('fontFamily', e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="Inter">Inter (Clean Sans)</option>
                <option value="Space Grotesk">Space Grotesk (Tech Modern)</option>
                <option value="Playfair Display">Playfair Display (Editorial Serif)</option>
              </select>
            </div>
          </div>

          {/* Hero & Highlights */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <h3 className="font-bold text-sm text-slate-900">2. Hero &amp; Highlights</h3>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Page Headline</label>
              <input
                type="text"
                value={lp.heroHeadline || ''}
                onChange={(e) => setLp({ ...lp, heroHeadline: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Hero Subtitle</label>
              <textarea
                rows={2}
                value={lp.heroSubtitle || ''}
                onChange={(e) => setLp({ ...lp, heroSubtitle: e.target.value })}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <FileUploadField
              label="Custom Hero Banner"
              value={lp.customBannerUrl || ''}
              onChange={(url) => setLp({ ...lp, customBannerUrl: url })}
            />

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-600">Event Highlights</label>
                <button
                  type="button"
                  onClick={() => setLp({ ...lp, highlights: [...(lp.highlights || []), ''] })}
                  className="text-xs font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Highlight
                </button>
              </div>
              {(lp.highlights || []).map((hl, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={hl}
                    onChange={(e) => {
                      const next = [...lp.highlights];
                      next[idx] = e.target.value;
                      setLp({ ...lp, highlights: next });
                    }}
                    placeholder="Highlight point"
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setLp({ ...lp, highlights: lp.highlights.filter((_, i) => i !== idx) })
                    }
                    className="p-1.5 text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Sections Editor */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-sm text-slate-900">3. Page Sections (Drag or Reorder)</h3>
              <select
                value=""
                onChange={(e) => {
                  if (e.target.value) addSection(e.target.value);
                }}
                className="rounded-lg border border-indigo-300 bg-indigo-50 text-indigo-700 px-2.5 py-1.5 text-xs font-semibold"
              >
                <option value="">+ Add Section</option>
                <option value="about">About the Event</option>
                <option value="schedule">Event Schedule</option>
                <option value="speakers">Speakers / Guests</option>
                <option value="sponsors">Sponsors</option>
                <option value="venue">Venue Details</option>
                <option value="faqs">FAQs</option>
                <option value="contact">Contact Information</option>
              </select>
            </div>

            <div className="space-y-3">
              {(lp.sections || []).map((section, idx) => (
                <div
                  key={section.id}
                  draggable
                  onDragStart={() => setDragIndex(idx)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (dragIndex !== null && dragIndex !== idx) {
                      moveSection(dragIndex, idx);
                    }
                    setDragIndex(null);
                  }}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <GripVertical className="w-4 h-4 text-slate-400 cursor-grab shrink-0" />
                    <input
                      type="text"
                      value={section.title}
                      onChange={(e) =>
                        updateSection(idx, (s) => ({ ...s, title: e.target.value }))
                      }
                      className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm font-semibold"
                    />
                    <label className="inline-flex items-center gap-1 text-xs text-slate-600 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={section.enabled !== false}
                        onChange={(e) =>
                          updateSection(idx, (s) => ({ ...s, enabled: e.target.checked }))
                        }
                      />
                      Show
                    </label>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, idx - 1)}
                      disabled={idx === 0}
                      className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                      title="Move up"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveSection(idx, idx + 1)}
                      disabled={idx === lp.sections.length - 1}
                      className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                      title="Move down"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeSection(idx)}
                      className="p-1 text-slate-400 hover:text-rose-600"
                      title="Remove section"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Section-specific content editors */}
                  {section.type === 'about' && (
                    <textarea
                      rows={3}
                      value={section.content?.body || ''}
                      onChange={(e) =>
                        updateSection(idx, (s) => ({
                          ...s,
                          content: { ...s.content, body: e.target.value },
                        }))
                      }
                      placeholder="Write about the event..."
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
                    />
                  )}

                  {section.type === 'venue' && (
                    <div className="space-y-2">
                      <input
                        type="text"
                        value={section.content?.address || ''}
                        onChange={(e) =>
                          updateSection(idx, (s) => ({
                            ...s,
                            content: { ...s.content, address: e.target.value },
                          }))
                        }
                        placeholder="Venue address or link"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        value={section.content?.instructions || ''}
                        onChange={(e) =>
                          updateSection(idx, (s) => ({
                            ...s,
                            content: { ...s.content, instructions: e.target.value },
                          }))
                        }
                        placeholder="Arrival / parking / joining instructions"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                      />
                    </div>
                  )}

                  {section.type === 'contact' && (
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="email"
                        value={section.content?.email || ''}
                        onChange={(e) =>
                          updateSection(idx, (s) => ({
                            ...s,
                            content: { ...s.content, email: e.target.value },
                          }))
                        }
                        placeholder="Contact email"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        value={section.content?.phone || ''}
                        onChange={(e) =>
                          updateSection(idx, (s) => ({
                            ...s,
                            content: { ...s.content, phone: e.target.value },
                          }))
                        }
                        placeholder="Contact phone"
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="text"
                        value={section.content?.note || ''}
                        onChange={(e) =>
                          updateSection(idx, (s) => ({
                            ...s,
                            content: { ...s.content, note: e.target.value },
                          }))
                        }
                        placeholder="Additional note"
                        className="col-span-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  )}

                  {['schedule', 'speakers', 'sponsors', 'faqs'].includes(section.type) && (
                    <div className="space-y-2">
                      {(section.content?.items || []).map((item, itemIdx) => (
                        <div key={itemIdx} className="p-2.5 rounded-lg bg-white border border-slate-200 space-y-1.5">
                          <div className="flex justify-between items-center">
                            <span className="text-[11px] font-semibold text-slate-400">
                              Item #{itemIdx + 1}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateSection(idx, (s) => ({
                                  ...s,
                                  content: {
                                    ...s.content,
                                    items: s.content.items.filter((_, i) => i !== itemIdx),
                                  },
                                }))
                              }
                              className="text-xs text-rose-500 hover:underline"
                            >
                              Remove
                            </button>
                          </div>

                          {section.type === 'schedule' && (
                            <div className="grid grid-cols-3 gap-1.5">
                              <input
                                type="text"
                                value={item.time || ''}
                                onChange={(e) =>
                                  updateSection(idx, (s) => {
                                    const items = [...s.content.items];
                                    items[itemIdx] = { ...items[itemIdx], time: e.target.value };
                                    return { ...s, content: { ...s.content, items } };
                                  })
                                }
                                placeholder="Time"
                                className="rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                              <input
                                type="text"
                                value={item.title || ''}
                                onChange={(e) =>
                                  updateSection(idx, (s) => {
                                    const items = [...s.content.items];
                                    items[itemIdx] = { ...items[itemIdx], title: e.target.value };
                                    return { ...s, content: { ...s.content, items } };
                                  })
                                }
                                placeholder="Session title"
                                className="rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                              <input
                                type="text"
                                value={item.speaker || ''}
                                onChange={(e) =>
                                  updateSection(idx, (s) => {
                                    const items = [...s.content.items];
                                    items[itemIdx] = { ...items[itemIdx], speaker: e.target.value };
                                    return { ...s, content: { ...s.content, items } };
                                  })
                                }
                                placeholder="Speaker"
                                className="rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                            </div>
                          )}

                          {section.type === 'speakers' && (
                            <div className="grid grid-cols-2 gap-1.5">
                              <input
                                type="text"
                                value={item.name || ''}
                                onChange={(e) =>
                                  updateSection(idx, (s) => {
                                    const items = [...s.content.items];
                                    items[itemIdx] = { ...items[itemIdx], name: e.target.value };
                                    return { ...s, content: { ...s.content, items } };
                                  })
                                }
                                placeholder="Speaker name"
                                className="rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                              <input
                                type="text"
                                value={item.role || ''}
                                onChange={(e) =>
                                  updateSection(idx, (s) => {
                                    const items = [...s.content.items];
                                    items[itemIdx] = { ...items[itemIdx], role: e.target.value };
                                    return { ...s, content: { ...s.content, items } };
                                  })
                                }
                                placeholder="Role / Company"
                                className="rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                              <input
                                type="text"
                                value={item.bio || ''}
                                onChange={(e) =>
                                  updateSection(idx, (s) => {
                                    const items = [...s.content.items];
                                    items[itemIdx] = { ...items[itemIdx], bio: e.target.value };
                                    return { ...s, content: { ...s.content, items } };
                                  })
                                }
                                placeholder="Short bio"
                                className="col-span-2 rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                            </div>
                          )}

                          {section.type === 'sponsors' && (
                            <div className="grid grid-cols-2 gap-1.5">
                              <input
                                type="text"
                                value={item.name || ''}
                                onChange={(e) =>
                                  updateSection(idx, (s) => {
                                    const items = [...s.content.items];
                                    items[itemIdx] = { ...items[itemIdx], name: e.target.value };
                                    return { ...s, content: { ...s.content, items } };
                                  })
                                }
                                placeholder="Sponsor name"
                                className="rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                              <input
                                type="text"
                                value={item.tier || ''}
                                onChange={(e) =>
                                  updateSection(idx, (s) => {
                                    const items = [...s.content.items];
                                    items[itemIdx] = { ...items[itemIdx], tier: e.target.value };
                                    return { ...s, content: { ...s.content, items } };
                                  })
                                }
                                placeholder="Tier (e.g. Gold)"
                                className="rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                            </div>
                          )}

                          {section.type === 'faqs' && (
                            <div className="space-y-1.5">
                              <input
                                type="text"
                                value={item.question || ''}
                                onChange={(e) =>
                                  updateSection(idx, (s) => {
                                    const items = [...s.content.items];
                                    items[itemIdx] = { ...items[itemIdx], question: e.target.value };
                                    return { ...s, content: { ...s.content, items } };
                                  })
                                }
                                placeholder="Question"
                                className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                              <input
                                type="text"
                                value={item.answer || ''}
                                onChange={(e) =>
                                  updateSection(idx, (s) => {
                                    const items = [...s.content.items];
                                    items[itemIdx] = { ...items[itemIdx], answer: e.target.value };
                                    return { ...s, content: { ...s.content, items } };
                                  })
                                }
                                placeholder="Answer"
                                className="w-full rounded border border-slate-300 px-2 py-1 text-xs"
                              />
                            </div>
                          )}
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() => {
                          const defaultItem =
                            section.type === 'schedule'
                              ? { time: '12:00 PM', title: 'New Session', speaker: '' }
                              : section.type === 'speakers'
                              ? { name: 'New Speaker', role: '', bio: '' }
                              : section.type === 'sponsors'
                              ? { name: 'Sponsor Name', tier: 'Partner' }
                              : { question: 'New Question?', answer: 'Answer here.' };

                          updateSection(idx, (s) => ({
                            ...s,
                            content: {
                              ...s.content,
                              items: [...(s.content?.items || []), defaultItem],
                            },
                          }));
                        }}
                        className="text-xs font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Item
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Live Preview */}
        {showPreview && (
          <div className="xl:col-span-7">
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm sticky top-20">
              <div className="px-4 py-2.5 bg-slate-900 text-white flex items-center justify-between text-xs">
                <span className="font-semibold">Live Public Page Preview</span>
                <span className="font-mono text-slate-300">/event/{event.slug}</span>
              </div>
              <div className="max-h-[78vh] overflow-y-auto">
                <LandingPageRenderer event={previewEvent} organization={organization} />
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

