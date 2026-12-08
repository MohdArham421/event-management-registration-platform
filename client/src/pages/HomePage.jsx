import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, LayoutTemplate, MapPin, ShieldCheck, Ticket, Users } from 'lucide-react';
import api, { resolveAssetUrl } from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const { organization } = useAuth();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/public/events')
      .then((res) => setEvents(res.data.events || []))
      .catch(() => setEvents([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-200 border border-indigo-400/30 mb-5">
              All-in-One Event &amp; Registration Suite
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Launch custom event pages and collect registrations in minutes.
            </h1>
            <p className="mt-5 text-lg text-slate-300 leading-relaxed">
              Built for student clubs, communities, and organizations. Design no-code event landing pages,
              configure dynamic registration forms, manage ticket tiers, and track attendees from one dashboard.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {organization ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-semibold transition shadow-lg"
                >
                  Go to Dashboard
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-semibold transition shadow-lg"
                  >
                    Create Organization Account
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold border border-white/20 transition"
                  >
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="mt-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { icon: LayoutTemplate, title: 'Landing Page Builder', desc: 'Reorder sections, customize colors & fonts, and preview live.' },
              { icon: Users, title: 'Dynamic Form Builder', desc: 'Collect exactly what you need with custom fields & validation.' },
              { icon: Ticket, title: 'Ticket Tiers & Caps', desc: 'Control seats per category with automatic closing when full.' },
              { icon: ShieldCheck, title: 'QR Passes & CSV Export', desc: 'Instant email confirmation, QR passes, and attendee management.' },
            ].map((item, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-white/5 border border-white/10 backdrop-blur">
                <item.icon className="w-5 h-5 text-indigo-300 mb-2.5" />
                <h3 className="font-semibold text-sm text-white">{item.title}</h3>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Published Events */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Upcoming Published Events</h2>
            <p className="text-sm text-slate-500 mt-0.5">Browse public event landing pages and register for free.</p>
          </div>
        </div>

        {loading ? (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 rounded-2xl bg-slate-200 animate-pulse" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
            <p className="text-slate-600 font-medium">No published events yet.</p>
            <p className="text-sm text-slate-400 mt-1">Register an organization to create and publish the first event.</p>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {events.map((ev) => {
              const seatsLeft = Math.max(0, ev.maxCapacity - ev.totalRegistered);
              return (
                <Link
                  key={ev._id}
                  to={`/event/${ev.slug}`}
                  className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition flex flex-col"
                >
                  <div className="h-40 bg-gradient-to-br from-indigo-600 to-sky-500 relative overflow-hidden">
                    {ev.bannerUrl && (
                      <img
                        src={resolveAssetUrl(ev.bannerUrl)}
                        alt={ev.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                      />
                    )}
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full text-xs font-semibold bg-white/95 text-slate-800 shadow-sm">
                      {ev.category}
                    </span>
                  </div>

                  <div className="p-5 flex-1 flex flex-col">
                    <p className="text-xs font-medium text-indigo-600 mb-1">
                      {ev.organizationId?.name || 'Organizer'}
                    </p>
                    <h3 className="font-bold text-slate-900 text-lg group-hover:text-indigo-600 transition line-clamp-1">
                      {ev.title}
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5 line-clamp-2 flex-1">{ev.description}</p>

                    <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5 text-xs text-slate-500">
                      <p className="flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {new Date(ev.date).toLocaleDateString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}{' '}
                        · {ev.startTime}
                      </p>
                      <p className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        <span className="truncate">{ev.venue}</span>
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between">
                      <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                        {seatsLeft} {seatsLeft === 1 ? 'seat' : 'seats'} left
                      </span>
                      <span className="text-xs font-semibold text-indigo-600 inline-flex items-center gap-1">
                        View &amp; Register <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

