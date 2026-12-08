import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, CheckCircle2, ExternalLink, PlusCircle, Settings, Users } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function DashboardPage() {
  const { organization } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/dashboard')
      .then((res) => setData(res.data))
      .catch((err) => setError(getErrorMessage(err, 'Failed to load dashboard.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="h-24 bg-slate-200 rounded-2xl animate-pulse" />
        <div className="grid sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-28 bg-slate-200 rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700">{error}</div>
      </div>
    );
  }

  const { stats, upcomingEvents = [], pastEvents = [], recentRegistrations = [] } = data || {};

  const renderEventRow = (ev) => (
    <div
      key={ev._id}
      className="p-4 rounded-xl border border-slate-200 bg-white hover:border-indigo-200 transition flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold text-slate-900">{ev.title}</h3>
          <StatusBadge status={ev.status} isTakenDown={ev.isTakenDown} />
        </div>
        <p className="text-xs text-slate-500">
          {new Date(ev.date).toLocaleDateString('en-IN', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })}{' '}
          · {ev.startTime} · {ev.venue}
        </p>
        <p className="text-xs font-medium text-slate-600">
          Registrations: {ev.totalRegistered} / {ev.maxCapacity}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {ev.status === 'published' && !ev.isTakenDown && (
          <Link
            to={`/event/${ev.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Public Page
          </Link>
        )}
        <Link
          to={`/events/${ev._id}/manage`}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 transition"
        >
          <Settings className="w-3.5 h-3.5" />
          Manage &amp; Build
        </Link>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{organization?.name} Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Monitor event performance, build landing pages, and manage participant registrations.
          </p>
        </div>
        <Link
          to="/events/new"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-sm transition"
        >
          <PlusCircle className="w-4 h-4" />
          Create New Event
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid sm:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <CalendarDays className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Events</p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">{stats?.totalEvents ?? 0}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Active Published</p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">{stats?.activeEvents ?? 0}</p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-center gap-4">
          <div className="h-12 w-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Registrations</p>
            <p className="text-2xl font-bold text-slate-900 mt-0.5">{stats?.totalRegistrations ?? 0}</p>
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Upcoming & Past Events */}
        <div className="lg:col-span-8 space-y-6">
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">Upcoming Events ({upcomingEvents.length})</h2>
            {upcomingEvents.length === 0 ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-8 text-center">
                <p className="text-sm font-medium text-slate-600">No upcoming events scheduled.</p>
                <Link
                  to="/events/new"
                  className="inline-flex items-center gap-1.5 mt-3 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  <PlusCircle className="w-4 h-4" />
                  Create your first event
                </Link>
              </div>
            ) : (
              <div className="space-y-3">{upcomingEvents.map(renderEventRow)}</div>
            )}
          </section>

          {pastEvents.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-900">Past Events ({pastEvents.length})</h2>
              <div className="space-y-3">{pastEvents.map(renderEventRow)}</div>
            </section>
          )}
        </div>

        {/* Recent Registrations */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Recent Registrations</h2>
          {recentRegistrations.length === 0 ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              Registrations will appear here once participants sign up for your events.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentRegistrations.map((reg) => (
                <div key={reg._id} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{reg.participantName}</p>
                      <p className="text-xs text-slate-500">{reg.participantEmail}</p>
                    </div>
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 shrink-0">
                      {reg.ticketCategoryName}
                    </span>
                  </div>
                  {reg.event && (
                    <Link
                      to={`/events/${reg.event._id}/manage`}
                      className="text-xs text-indigo-600 hover:underline mt-1 inline-block"
                    >
                      {reg.event.title}
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

