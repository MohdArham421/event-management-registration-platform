import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Download, Eye, Search, Users, X } from 'lucide-react';
import api, { getErrorMessage, resolveAssetUrl } from '../../api/client';

export default function ParticipantsTab({ event, stats }) {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedParticipant, setSelectedParticipant] = useState(null);
  const [error, setError] = useState('');

  const fetchRegistrations = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (search.trim()) params.q = search.trim();
      if (categoryFilter !== 'all') params.ticketCategoryId = categoryFilter;
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;

      const { data } = await api.get(`/events/${event._id}/registrations`, { params });
      setRegistrations(data.registrations || []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load participants.'));
    } finally {
      setLoading(false);
    }
  }, [event._id, search, categoryFilter, startDate, endDate]);

  useEffect(() => {
    const timer = setTimeout(fetchRegistrations, 200);
    return () => clearTimeout(timer);
  }, [fetchRegistrations]);

  const handleToggleCheckIn = async (regId) => {
    try {
      const { data } = await api.patch(`/events/${event._id}/registrations/${regId}/checkin`);
      setRegistrations((prev) =>
        prev.map((r) => (r._id === regId ? data.registration : r))
      );
      if (selectedParticipant?._id === regId) {
        setSelectedParticipant(data.registration);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update check-in status.'));
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await api.get(`/events/${event._id}/registrations/export`, {
        responseType: 'blob',
      });
      const blobUrl = URL.createObjectURL(new Blob([res.data], { type: 'text/csv;charset=utf-8;' }));
      const link = document.createElement('a');
      link.href = blobUrl;
      link.download = `${event.slug}-participants.csv`;
      link.click();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to export CSV.'));
    }
  };

  const dailySeries = stats?.registrationsOverTime || [];
  const maxDaily = Math.max(1, ...dailySeries.map((d) => d.count));

  return (
    <div className="space-y-6">
      {/* Per-event Stats */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Registered</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{stats?.totalRegistrations ?? 0}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Seats Remaining</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{stats?.remainingSeats ?? 0}</p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">By Ticket Category</p>
          <div className="space-y-1">
            {(stats?.byCategory || []).map((cat) => (
              <div key={cat._id} className="flex justify-between text-xs text-slate-700">
                <span>{cat.name}</span>
                <span className="font-semibold">
                  {cat.registeredCount} / {cat.quantity}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Registrations Over Time Chart (Bonus) */}
      {dailySeries.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Registrations Over Time</h3>
          <div className="flex items-end gap-3 h-32 pt-4 overflow-x-auto">
            {dailySeries.map((point) => {
              const heightPct = Math.max(12, Math.round((point.count / maxDaily) * 100));
              return (
                <div key={point.date} className="flex flex-col items-center gap-1 min-w-[56px]">
                  <span className="text-xs font-semibold text-indigo-600">{point.count}</span>
                  <div
                    className="w-8 rounded-t-lg bg-indigo-500 transition-all"
                    style={{ height: `${heightPct}%` }}
                  />
                  <span className="text-[10px] text-slate-500">{point.date.slice(5)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search, Filters & CSV Export */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-bold text-slate-900 flex items-center gap-2">
            <Users className="w-5 h-5 text-indigo-600" />
            Participants ({registrations.length})
          </h3>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>

        <div className="grid sm:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, email, phone, or ID..."
              className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
          >
            <option value="all">All Ticket Categories</option>
            {(event.ticketCategories || []).map((cat) => (
              <option key={cat._id} value={cat._id}>
                {cat.name}
              </option>
            ))}
          </select>
          <div className="flex gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              title="From registration date"
              className="w-1/2 rounded-xl border border-slate-300 px-2 py-2 text-xs"
            />
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              title="To registration date"
              className="w-1/2 rounded-xl border border-slate-300 px-2 py-2 text-xs"
            />
          </div>
        </div>

        {error && <p className="text-sm text-rose-600">{error}</p>}

        {loading ? (
          <div className="h-32 bg-slate-100 rounded-xl animate-pulse" />
        ) : registrations.length === 0 ? (
          <div className="text-center py-10 text-sm text-slate-500">
            No matching participant registrations found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase">
                  <th className="py-2.5 pr-4">Reg ID</th>
                  <th className="py-2.5 pr-4">Participant</th>
                  <th className="py-2.5 pr-4">Ticket</th>
                  <th className="py-2.5 pr-4">Registered</th>
                  <th className="py-2.5 pr-4">Check-in</th>
                  <th className="py-2.5 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {registrations.map((reg) => (
                  <tr key={reg._id} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 font-mono text-xs text-slate-600">{reg.registrationId}</td>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-slate-900">{reg.participantName}</p>
                      <p className="text-xs text-slate-500">
                        {reg.participantEmail}
                        {reg.participantPhone ? ` · ${reg.participantPhone}` : ''}
                      </p>
                    </td>
                    <td className="py-3 pr-4">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700">
                        {reg.ticketCategoryName}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-500">
                      {new Date(reg.createdAt).toLocaleDateString('en-IN', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3 pr-4">
                      <button
                        type="button"
                        onClick={() => handleToggleCheckIn(reg._id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold transition ${
                          reg.checkedIn
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {reg.checkedIn ? 'Checked In' : 'Mark Present'}
                      </button>
                    </td>
                    <td className="py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedParticipant(reg)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Participant Full Details Modal */}
      {selectedParticipant && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-xl space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-mono text-indigo-600">{selectedParticipant.registrationId}</p>
                <h3 className="text-lg font-bold text-slate-900">{selectedParticipant.participantName}</h3>
                <p className="text-xs text-slate-500">{selectedParticipant.ticketCategoryName}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="divide-y divide-slate-100 border-t border-slate-100">
              {(selectedParticipant.responses || []).map((item) => (
                <div key={item.fieldId} className="py-2.5">
                  <p className="text-xs font-semibold text-slate-500">{item.label}</p>
                  {item.type === 'file' && item.value ? (
                    <a
                      href={resolveAssetUrl(item.value)}
                      target="_blank"
                      rel="noreferrer"
                      className="text-sm text-indigo-600 underline"
                    >
                      View Uploaded File
                    </a>
                  ) : (
                    <p className="text-sm text-slate-900 mt-0.5">
                      {Array.isArray(item.value) ? item.value.join(', ') : String(item.value || '—')}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

