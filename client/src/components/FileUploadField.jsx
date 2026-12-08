import { useState } from 'react';
import { Upload, X, Loader2 } from 'lucide-react';
import api, { getErrorMessage, resolveAssetUrl } from '../api/client';

export default function FileUploadField({
  label,
  value,
  onChange,
  uploadEndpoint = '/auth/upload',
  accept = 'image/*',
  hint,
}) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setError('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const { data } = await api.post(uploadEndpoint, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      onChange(data.url);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to upload file.'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-1.5">
      {label && <label className="block text-sm font-medium text-slate-700">{label}</label>}
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer transition">
          {uploading ? <Loader2 className="w-4 h-4 animate-spin text-indigo-600" /> : <Upload className="w-4 h-4 text-slate-500" />}
          <span>{uploading ? 'Uploading...' : 'Upload File'}</span>
          <input type="file" accept={accept} onChange={handleFileChange} className="hidden" disabled={uploading} />
        </label>

        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Or paste image URL"
          className="flex-1 min-w-[180px] rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
        />

        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="p-2 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition"
            title="Clear"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {value && accept.startsWith('image') && (
        <div className="mt-2 relative inline-block">
          <img
            src={resolveAssetUrl(value)}
            alt={label || 'Uploaded preview'}
            className="h-20 w-auto rounded-lg border border-slate-200 object-cover bg-slate-100"
          />
        </div>
      )}

      {hint && <p className="text-xs text-slate-500">{hint}</p>}
      {error && <p className="text-xs text-rose-600 font-medium">{error}</p>}
    </div>
  );
}

