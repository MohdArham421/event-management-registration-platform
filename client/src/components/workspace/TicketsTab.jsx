import { useState } from 'react';
import { Loader2, Plus, Save, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../../api/client';

export default function TicketsTab({ event, onEventUpdated }) {
  const [ticketCategories, setTicketCategories] = useState(event.ticketCategories || []);
  const [maxCapacity, setMaxCapacity] = useState(event.maxCapacity || 100);
  const [regStart, setRegStart] = useState(
    event.registrationStartDate ? new Date(event.registrationStartDate).toISOString().slice(0, 10) : ''
  );
  const [regEnd, setRegEnd] = useState(
    event.registrationEndDate ? new Date(event.registrationEndDate).toISOString().slice(0, 10) : ''
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const addCategory = () => {
    setTicketCategories([
      ...ticketCategories,
      { name: 'New Pass', description: '', quantity: 50, registeredCount: 0 },
    ]);
  };

  const updateCategory = (idx, key, val) => {
    const next = [...ticketCategories];
    next[idx] = { ...next[idx], [key]: val };
    setTicketCategories(next);
  };

  const removeCategory = (idx) => {
    if (ticketCategories.length <= 1) return;
    setTicketCategories(ticketCategories.filter((_, i) => i !== idx));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');
    try {
      const { data } = await api.patch(`/events/${event._id}/tickets`, {
        ticketCategories,
        maxCapacity: Number(maxCapacity),
        registrationStartDate: regStart,
        registrationEndDate: regEnd,
      });
      setTicketCategories(data.event.ticketCategories);
      onEventUpdated(data.event);
      setMessage('Ticket categories & capacity updated.');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update ticket categories.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-bold text-slate-900">Ticket Categories &amp; Capacity</h2>
          <p className="text-xs text-slate-500">
            All passes are free. Registrations close automatically when seats run out or the end date passes.
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-60"
        >
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Saving...' : 'Save Ticket Settings'}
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

      <div className="grid sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Registration Start Date</label>
          <input
            type="date"
            required
            value={regStart}
            onChange={(e) => setRegStart(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">Registration End Date</label>
          <input
            type="date"
            required
            value={regEnd}
            onChange={(e) => setRegEnd(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            Overall Event Capacity Limit
          </label>
          <input
            type="number"
            min={Math.max(1, event.totalRegistered || 1)}
            required
            value={maxCapacity}
            onChange={(e) => setMaxCapacity(e.target.value)}
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-slate-800">Categories</h3>
          <button
            type="button"
            onClick={addCategory}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
          >
            <Plus className="w-3.5 h-3.5" /> Add Category
          </button>
        </div>

        {ticketCategories.map((cat, idx) => (
          <div
            key={cat._id || idx}
            className="grid sm:grid-cols-12 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 items-center"
          >
            <div className="sm:col-span-4">
              <label className="block text-[11px] text-slate-500 mb-1">Name</label>
              <input
                type="text"
                required
                value={cat.name}
                onChange={(e) => updateCategory(idx, 'name', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-[11px] text-slate-500 mb-1">Description</label>
              <input
                type="text"
                value={cat.description || ''}
                onChange={(e) => updateCategory(idx, 'description', e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] text-slate-500 mb-1">Quantity</label>
              <input
                type="number"
                min={Math.max(1, cat.registeredCount || 0)}
                required
                value={cat.quantity}
                onChange={(e) => updateCategory(idx, 'quantity', Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
              />
            </div>
            <div className="sm:col-span-2 flex items-center justify-between gap-2 pt-4 sm:pt-0">
              <span className="text-xs font-medium text-slate-600">
                {cat.registeredCount || 0} / {cat.quantity}
              </span>
              <button
                type="button"
                disabled={ticketCategories.length <= 1 || (cat.registeredCount || 0) > 0}
                onClick={() => removeCategory(idx)}
                className="p-1.5 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                title={
                  cat.registeredCount > 0
                    ? 'Cannot remove category with existing registrations'
                    : 'Remove category'
                }
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </form>
  );
}

