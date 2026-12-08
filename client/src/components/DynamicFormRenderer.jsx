import { useState } from 'react';
import { Loader2, Upload, CheckCircle2 } from 'lucide-react';
import api, { getErrorMessage, resolveAssetUrl } from '../api/client';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+]?[\d\s()-]{7,20}$/;

export function validateDynamicFormClient(formFields = [], values = {}) {
  const errors = {};

  for (const field of formFields) {
    const val = values[field.id];
    const isEmpty =
      val === undefined ||
      val === null ||
      (Array.isArray(val) ? val.length === 0 : String(val).trim() === '');

    if (field.required && isEmpty) {
      errors[field.id] = `${field.label} is required.`;
      continue;
    }
    if (isEmpty) continue;

    const rules = field.validation || {};
    if (field.type === 'email' && !EMAIL_REGEX.test(String(val).trim())) {
      errors[field.id] = 'Enter a valid email address.';
    } else if (field.type === 'phone' && !PHONE_REGEX.test(String(val).trim())) {
      errors[field.id] = 'Enter a valid phone number.';
    } else if (field.type === 'number') {
      const num = Number(val);
      if (Number.isNaN(num)) {
        errors[field.id] = 'Enter a valid number.';
      } else {
        if (typeof rules.min === 'number' && num < rules.min) {
          errors[field.id] = `Minimum value is ${rules.min}.`;
        }
        if (typeof rules.max === 'number' && num > rules.max) {
          errors[field.id] = `Maximum value is ${rules.max}.`;
        }
      }
    } else if (field.type === 'short_text' || field.type === 'long_text') {
      const len = String(val).trim().length;
      if (typeof rules.minLength === 'number' && len < rules.minLength) {
        errors[field.id] = `Minimum length is ${rules.minLength} characters.`;
      }
      if (typeof rules.maxLength === 'number' && len > rules.maxLength) {
        errors[field.id] = `Maximum length is ${rules.maxLength} characters.`;
      }
    }
  }

  return errors;
}

export default function DynamicFormRenderer({
  fields = [],
  values = {},
  errors = {},
  onChange,
  disabled = false,
  primaryColor = '#4f46e5',
}) {
  const [uploadingField, setUploadingField] = useState(null);
  const [uploadErr, setUploadErr] = useState({});

  const updateField = (fieldId, val) => {
    onChange({ ...values, [fieldId]: val });
  };

  const handleCheckboxToggle = (fieldId, option) => {
    const current = Array.isArray(values[fieldId]) ? values[fieldId] : [];
    const next = current.includes(option)
      ? current.filter((item) => item !== option)
      : [...current, option];
    updateField(fieldId, next);
  };

  const handleFileUpload = async (fieldId, file) => {
    if (!file) return;
    setUploadingField(fieldId);
    setUploadErr((prev) => ({ ...prev, [fieldId]: '' }));
    try {
      const fd = new FormData();
      fd.append('file', file);
      const { data } = await api.post('/public/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      updateField(fieldId, data.url);
    } catch (err) {
      setUploadErr((prev) => ({ ...prev, [fieldId]: getErrorMessage(err, 'Upload failed') }));
    } finally {
      setUploadingField(null);
    }
  };

  if (fields.length === 0) {
    return (
      <p className="text-sm text-slate-500 italic py-3">
        No registration fields configured yet.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {fields.map((field) => {
        const value = values[field.id];
        const errorMsg = errors[field.id] || uploadErr[field.id];
        const inputBorder = errorMsg ? 'border-rose-400 focus:ring-rose-500' : 'border-slate-300 focus:ring-indigo-500';

        return (
          <div key={field.id} className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">
              {field.label}
              {field.required && <span className="text-rose-500 ml-1">*</span>}
            </label>

            {field.type === 'long_text' && (
              <textarea
                rows={3}
                disabled={disabled}
                value={value || ''}
                onChange={(e) => updateField(field.id, e.target.value)}
                placeholder={field.placeholder || ''}
                className={`w-full rounded-lg border px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 ${inputBorder}`}
              />
            )}

            {(field.type === 'short_text' ||
              field.type === 'email' ||
              field.type === 'phone' ||
              field.type === 'number' ||
              field.type === 'date') && (
              <input
                type={
                  field.type === 'short_text'
                    ? 'text'
                    : field.type === 'phone'
                    ? 'tel'
                    : field.type
                }
                disabled={disabled}
                value={value ?? ''}
                onChange={(e) => updateField(field.id, e.target.value)}
                placeholder={field.placeholder || ''}
                className={`w-full rounded-lg border px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 ${inputBorder}`}
              />
            )}

            {field.type === 'dropdown' && (
              <select
                disabled={disabled}
                value={value || ''}
                onChange={(e) => updateField(field.id, e.target.value)}
                className={`w-full rounded-lg border px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 ${inputBorder}`}
              >
                <option value="">Select an option</option>
                {(field.options || []).map((opt, idx) => (
                  <option key={idx} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            )}

            {field.type === 'radio' && (
              <div className="space-y-1.5 pt-0.5">
                {(field.options || []).map((opt, idx) => (
                  <label key={idx} className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name={field.id}
                      disabled={disabled}
                      checked={value === opt}
                      onChange={() => updateField(field.id, opt)}
                      style={{ accentColor: primaryColor }}
                      className="h-4 w-4"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            )}

            {field.type === 'checkbox' && (
              <div className="space-y-1.5 pt-0.5">
                {(field.options || []).map((opt, idx) => {
                  const selected = Array.isArray(value) && value.includes(opt);
                  return (
                    <label key={idx} className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        disabled={disabled}
                        checked={selected}
                        onChange={() => handleCheckboxToggle(field.id, opt)}
                        style={{ accentColor: primaryColor }}
                        className="h-4 w-4 rounded"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {field.type === 'file' && (
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                  {uploadingField === field.id ? (
                    <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
                  ) : (
                    <Upload className="w-4 h-4 text-slate-500" />
                  )}
                  <span>{uploadingField === field.id ? 'Uploading...' : 'Choose File (PDF/Image)'}</span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    disabled={disabled || uploadingField === field.id}
                    onChange={(e) => handleFileUpload(field.id, e.target.files?.[0])}
                    className="hidden"
                  />
                </label>
                {value && (
                  <a
                    href={resolveAssetUrl(value)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Uploaded
                  </a>
                )}
              </div>
            )}

            {errorMsg && <p className="text-xs text-rose-600 font-medium">{errorMsg}</p>}
          </div>
        );
      })}
    </div>
  );
}

