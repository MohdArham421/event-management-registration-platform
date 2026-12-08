import { useState } from 'react';
import { ArrowDown, ArrowUp, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';
import DynamicFormRenderer from '../DynamicFormRenderer';

const FIELD_TYPES = [
  { value: 'short_text', label: 'Short Text' },
  { value: 'long_text', label: 'Long Text' },
  { value: 'email', label: 'Email' },
  { value: 'phone', label: 'Phone' },
  { value: 'number', label: 'Number' },
  { value: 'dropdown', label: 'Dropdown' },
  { value: 'radio', label: 'Radio Buttons' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'date', label: 'Date' },
  { value: 'file', label: 'File Upload (Bonus)' },
];

const QUICK_PRESETS = [
  { label: 'College / University', type: 'short_text', required: true, placeholder: 'Enter your institution' },
  { label: 'Course / Branch', type: 'short_text', required: false, placeholder: 'e.g. B.Tech CSE' },
  { label: 'Year of Study', type: 'dropdown', required: false, options: ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate'] },
  { label: 'Company', type: 'short_text', required: false, placeholder: 'Current organization' },
  { label: 'Designation', type: 'short_text', required: false, placeholder: 'Your role' },
  { label: 'Gender', type: 'radio', required: false, options: ['Male', 'Female', 'Other', 'Prefer not to say'] },
  { label: 'Dietary / Track Preferences', type: 'checkbox', required: false, options: ['Web Dev', 'AI / ML', 'Cloud', 'Design'] },
];

export default function FormBuilderTab({ event, onEventUpdated }) {
  const [fields, setFields] = useState(event.formFields || []);
  const [previewValues, setPreviewValues] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const addField = (preset = null) => {
    const newField = {
      id: `field-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      label: preset?.label || 'New Field',
      type: preset?.type || 'short_text',
      required: preset?.required ?? false,
      placeholder: preset?.placeholder || '',
      options: preset?.options ? [...preset.options] : ['Option 1', 'Option 2'],
      validation: {},
    };
    setFields([...fields, newField]);
  };

  const updateField = (idx, patch) => {
    const next = [...fields];
    next[idx] = { ...next[idx], ...patch };
    setFields(next);
  };

  const moveField = (idx, dir) => {
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    setFields(next);
  };

  const removeField = (idx) => {
    setFields(fields.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    if (fields.some((f) => !f.label.trim())) {
      setError('Every field must have a label.');
      return;
    }

    setSaving(true);
    setMessage('');
    setError('');
    try {
      const { data } = await api.patch(`/events/${event._id}/form`, { formFields: fields });
      onEventUpdated(data.event);
      setMessage('Registration form schema saved.');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to save form fields.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-slate-900">Dynamic Registration Form Builder</h2>
          <p className="text-xs text-slate-500">
            Configure participant fields, mandatory flags, custom options, and validation rules.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Saving...' : 'Save Form Schema'}
        </button>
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

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Field Builder */}
        <div className="lg:col-span-7 space-y-4">
          {/* Quick Presets */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
              Quick-Add Common Fields
            </p>
            <div className="flex flex-wrap gap-2">
              {QUICK_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => addField(preset)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 text-xs font-medium text-slate-700 transition"
                >
                  <Plus className="w-3 h-3" />
                  {preset.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => addField(null)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
              >
                <Plus className="w-3.5 h-3.5" />
                Custom Field
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {fields.map((field, idx) => {
              const hasOptions = ['dropdown', 'radio', 'checkbox'].includes(field.type);
              const hasTextRules = ['short_text', 'long_text'].includes(field.type);
              const hasNumberRules = field.type === 'number';

              return (
                <div key={field.id} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) => updateField(idx, { label: e.target.value })}
                      placeholder="Field Label"
                      className="flex-1 min-w-[160px] rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold"
                    />

                    <select
                      value={field.type}
                      onChange={(e) => updateField(idx, { type: e.target.value })}
                      className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white font-medium"
                    >
                      {FIELD_TYPES.map((t) => (
                        <option key={t.value} value={t.value}>
                          {t.label}
                        </option>
                      ))}
                    </select>

                    <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={field.required}
                        onChange={(e) => updateField(idx, { required: e.target.checked })}
                      />
                      Required
                    </label>

                    <div className="flex items-center gap-1 ml-auto">
                      <button
                        type="button"
                        onClick={() => moveField(idx, -1)}
                        disabled={idx === 0}
                        className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                      >
                        <ArrowUp className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveField(idx, 1)}
                        disabled={idx === fields.length - 1}
                        className="p-1 text-slate-500 hover:text-slate-900 disabled:opacity-30"
                      >
                        <ArrowDown className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeField(idx)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {!hasOptions && field.type !== 'file' && field.type !== 'date' && (
                    <input
                      type="text"
                      value={field.placeholder || ''}
                      onChange={(e) => updateField(idx, { placeholder: e.target.value })}
                      placeholder="Placeholder text (optional)"
                      className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs bg-slate-50"
                    />
                  )}

                  {hasOptions && (
                    <div className="bg-slate-50 rounded-xl p-3 space-y-2 border border-slate-200/80">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-600">Options</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateField(idx, {
                              options: [...(field.options || []), `Option ${(field.options?.length || 0) + 1}`],
                            })
                          }
                          className="text-xs font-semibold text-indigo-600 hover:underline"
                        >
                          + Add Option
                        </button>
                      </div>
                      {(field.options || []).map((opt, optIdx) => (
                        <div key={optIdx} className="flex gap-2">
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const nextOpts = [...field.options];
                              nextOpts[optIdx] = e.target.value;
                              updateField(idx, { options: nextOpts });
                            }}
                            className="flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateField(idx, {
                                options: field.options.filter((_, i) => i !== optIdx),
                              })
                            }
                            className="text-xs text-rose-500 px-1.5"
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {(hasTextRules || hasNumberRules) && (
                    <div className="flex flex-wrap gap-3 pt-1">
                      {hasTextRules && (
                        <>
                          <input
                            type="number"
                            min={0}
                            placeholder="Min length"
                            value={field.validation?.minLength ?? ''}
                            onChange={(e) =>
                              updateField(idx, {
                                validation: {
                                  ...field.validation,
                                  minLength: e.target.value ? Number(e.target.value) : undefined,
                                },
                              })
                            }
                            className="w-28 rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                          />
                          <input
                            type="number"
                            min={1}
                            placeholder="Max length"
                            value={field.validation?.maxLength ?? ''}
                            onChange={(e) =>
                              updateField(idx, {
                                validation: {
                                  ...field.validation,
                                  maxLength: e.target.value ? Number(e.target.value) : undefined,
                                },
                              })
                            }
                            className="w-28 rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                          />
                        </>
                      )}
                      {hasNumberRules && (
                        <>
                          <input
                            type="number"
                            placeholder="Min value"
                            value={field.validation?.min ?? ''}
                            onChange={(e) =>
                              updateField(idx, {
                                validation: {
                                  ...field.validation,
                                  min: e.target.value !== '' ? Number(e.target.value) : undefined,
                                },
                              })
                            }
                            className="w-28 rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                          />
                          <input
                            type="number"
                            placeholder="Max value"
                            value={field.validation?.max ?? ''}
                            onChange={(e) =>
                              updateField(idx, {
                                validation: {
                                  ...field.validation,
                                  max: e.target.value !== '' ? Number(e.target.value) : undefined,
                                },
                              })
                            }
                            className="w-28 rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                          />
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Live Form Preview */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm sticky top-20">
          <h3 className="font-bold text-slate-900 mb-1">Live Form Preview</h3>
          <p className="text-xs text-slate-500 mb-4">
            This is how participants will fill out your registration form.
          </p>
          <DynamicFormRenderer
            fields={fields}
            values={previewValues}
            onChange={setPreviewValues}
            primaryColor={event.landingPage?.theme?.primaryColor}
          />
        </div>
      </div>
    </div>
  );
}

