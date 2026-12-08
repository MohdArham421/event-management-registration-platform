import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, ShieldAlert, ShieldCheck } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import StatusBadge from '../components/StatusBadge';

export default function AdminDashboardPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    try {
      const res = await api.get('/admin/overview');
      setData(res.data);
    } catch (err) {
      if (err?.response?.status === 401 || err?.response?.status === 403) {
        localStorage.removeItem('eventdesk_admin_token');
        navigate('/admin/login', { replace: true });
        return;
      }
      setError(getErrorMessage(err, 'Failed to load admin overview.'));
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleToggleOrg = async (orgId) => {
    try {
      await api.patch(`/admin/organizations/${orgId}/toggle`);
      loadOverview();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleTakeDownEvent = async (eventId) => {
    try {
      await api.patch(`/admin/events/${eventId}/takedown`, {
        reason: 'Flagged during platform review.',
      });
      loadOverview();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('eventdesk_admin_token');
    navigate('/admin/login');
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10">
        <div className="h-40 bg-slate-200 rounded-2xl animate-pulse" />
      </div>
    );
  }

  const { stats, organizations = [], events = [] } = data || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Platform Admin Panel</h1>
          <p className="text-sm text-slate-500">Global overview of organizations, events, and registrations.</p>
        </div>
        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <LogOut className="w-4 h-4" />
          Admin Logout
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Organizations</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {stats?.activeOrganizations} / {stats?.totalOrganizations} active
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Platform Events</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {stats?.publishedEvents} published / {stats?.totalEvents} total
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-5">
          <p className="text-xs font-semibold uppercase text-slate-500">Total Registrations</p>
          <p className="text-2xl font-bold text-indigo-600 mt-1">{stats?.totalRegistrations}</p>
        </div>
      </div>

      {/* Organizations Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">Organizations</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Events</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {organizations.map((org) => (
                <tr key={org._id}>
                  <td className="py-3 pr-4 font-semibold text-slate-900">{org.name}</td>
                  <td className="py-3 pr-4 text-slate-600">{org.email}</td>
                  <td className="py-3 pr-4">{org.eventCount}</td>
                  <td className="py-3 pr-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        org.isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                      }`}
                    >
                      {org.isActive ? 'Active' : 'Deactivated'}
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => handleToggleOrg(org._id)}
                      className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold hover:bg-slate-50"
                    >
                      {org.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Events Moderation Table */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <h2 className="text-lg font-bold text-slate-900">All Platform Events</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
                <th className="py-2 pr-4">Event</th>
                <th className="py-2 pr-4">Organization</th>
                <th className="py-2 pr-4">Registrations</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2 text-right">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.map((ev) => (
                <tr key={ev._id}>
                  <td className="py-3 pr-4 font-semibold text-slate-900">{ev.title}</td>
                  <td className="py-3 pr-4 text-slate-600">{ev.organizationId?.name || '—'}</td>
                  <td className="py-3 pr-4">
                    {ev.totalRegistered} / {ev.maxCapacity}
                  </td>
                  <td className="py-3 pr-4">
                    <StatusBadge status={ev.status} isTakenDown={ev.isTakenDown} />
                  </td>
                  <td className="py-3 text-right">
                    <button
                      onClick={() => handleTakeDownEvent(ev._id)}
                      className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        ev.isTakenDown
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {ev.isTakenDown ? (
                        <>
                          <ShieldCheck className="w-3.5 h-3.5" /> Restore
                        </>
                      ) : (
                        <>
                          <ShieldAlert className="w-3.5 h-3.5" /> Take Down
                        </>
                      )}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

