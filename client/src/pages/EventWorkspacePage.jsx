import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  FileText,
  Globe,
  LayoutTemplate,
  Lock,
  Settings,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import LandingBuilderTab from '../components/workspace/LandingBuilderTab';
import FormBuilderTab from '../components/workspace/FormBuilderTab';
import TicketsTab from '../components/workspace/TicketsTab';
import ParticipantsTab from '../components/workspace/ParticipantsTab';
import EventDetailsTab from '../components/workspace/EventDetailsTab';

const TABS = [
  { id: 'landing', label: 'Landing Page Builder', icon: LayoutTemplate },
  { id: 'form', label: 'Registration Form', icon: FileText },
  { id: 'tickets', label: 'Tickets & Capacity', icon: Ticket },
  { id: 'participants', label: 'Participants & Stats', icon: Users },
  { id: 'details', label: 'Event Details', icon: Settings },
];

export default function EventWorkspacePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { organization } = useAuth();

  const [event, setEvent] = useState(null);
  const [stats, setStats] = useState(null);
  const [activeTab, setActiveTab] = useState('landing');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);

  const loadEvent = useCallback(async () => {
    try {
      const { data } = await api.get(`/events/${id}`);
      setEvent(data.event);
      setStats(data.stats);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load event workspace.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadEvent();
  }, [loadEvent]);

  const handleStatusChange = async (newStatus) => {
    try {
      const { data } = await api.patch(`/events/${id}/status`, { status: newStatus });
      setEvent(data.event);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update status.'));
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this event and all of its registrations permanently?')) return;
    try {
      await api.delete(`/events/${id}`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete event.'));
    }
  };

  const publicUrl = event ? `${window.location.origin}/event/${event.slug}` : '';

  const copyPublicUrl = () => {
    if (!publicUrl) return;
    navigator.clipboard.writeText(publicUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-10 space-y-4">
        <div className="h-24 bg-slate-200 rounded-2xl animate-pulse" />
        <div className="h-96 bg-slate-200 rounded-2xl animate-pulse" />
      </div>
    );
  }

  if (!event) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12 space-y-4">
        <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700">
          {error || 'Event not found.'}
        </div>
        <Link to="/dashboard" className="text-sm font-semibold text-indigo-600 hover:underline">
          ← Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Top Workspace Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
            </Link>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{event.title}</h1>
              <StatusBadge status={event.status} isTakenDown={event.isTakenDown} />
            </div>
            <p className="text-xs text-slate-500">
              {new Date(event.date).toLocaleDateString('en-IN', {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}{' '}
              · {event.totalRegistered} / {event.maxCapacity} registered
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {event.status !== 'published' ? (
              <button
                type="button"
                onClick={() => handleStatusChange('published')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
              >
                <Globe className="w-3.5 h-3.5" />
                Publish Event
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleStatusChange('closed')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Close Registrations
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusChange('draft')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-amber-300 bg-amber-50 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  Unpublish
                </button>
              </>
            )}

            {event.status !== 'cancelled' && (
              <button
                type="button"
                onClick={() => handleStatusChange('cancelled')}
                className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancel Event
              </button>
            )}

            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete
            </button>
          </div>
        </div>

        {/* Public Link Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold text-slate-500 shrink-0">Public URL:</span>
            <code className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 truncate">
              {publicUrl}
            </code>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copyPublicUrl}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied!' : 'Copy Link'}
            </button>
            {event.status === 'published' && !event.isTakenDown && (
              <Link
                to={`/event/${event.slug}`}
                target="_blank"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 font-semibold hover:bg-indigo-100"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Open Public Page
              </Link>
            )}
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
            {error}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto gap-2 pb-1">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'landing' && (
        <LandingBuilderTab event={event} organization={organization} onEventUpdated={setEvent} />
      )}
      {activeTab === 'form' && (
        <FormBuilderTab event={event} onEventUpdated={setEvent} />
      )}
      {activeTab === 'tickets' && (
        <TicketsTab event={event} onEventUpdated={(updated) => { setEvent(updated); loadEvent(); }} />
      )}
      {activeTab === 'participants' && (
        <ParticipantsTab event={event} stats={stats} />
      )}
      {activeTab === 'details' && (
        <EventDetailsTab event={event} onEventUpdated={setEvent} />
      )}
    </div>
  );
}

