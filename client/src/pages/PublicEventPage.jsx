import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Loader2, Ticket } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import LandingPageRenderer from '../components/LandingPageRenderer';
import DynamicFormRenderer, { validateDynamicFormClient } from '../components/DynamicFormRenderer';

export default function PublicEventPage() {
  const { slug } = useParams();
  const navigate = useNavigate();

  const [event, setEvent] = useState(null);
  const [organization, setOrganization] = useState(null);
  const [availability, setAvailability] = useState({ isOpen: false, reason: '' });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [selectedTicketId, setSelectedTicketId] = useState('');
  const [formValues, setFormValues] = useState({});
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/public/events/${slug}`)
      .then((res) => {
        const ev = res.data.event;
        setEvent(ev);
        setOrganization(res.data.organization);
        setAvailability(res.data.availability);
        const firstAvailable = (ev.ticketCategories || []).find((c) => c.remaining > 0);
        if (firstAvailable) {
          setSelectedTicketId(firstAvailable._id);
        }
      })
      .catch((err) => setLoadError(getErrorMessage(err, 'Event not found.')))
      .finally(() => setLoading(false));
  }, [slug]);

  const handleRegister = async (e) => {
    e.preventDefault();
    setSubmitError('');

    if (!selectedTicketId) {
      setSubmitError('Please select an available ticket category.');
      return;
    }

    const clientErrors = validateDynamicFormClient(event.formFields, formValues);
    if (Object.keys(clientErrors).length > 0) {
      setFieldErrors(clientErrors);
      setSubmitError('Please fix the highlighted fields.');
      return;
    }
    setFieldErrors({});

    setSubmitting(true);
    try {
      const { data } = await api.post(`/public/events/${slug}/register`, {
        ticketCategoryId: selectedTicketId,
        responses: formValues,
      });

      navigate(`/ticket/${data.registration.registrationId}`, {
        state: { registration: data.registration, event: data.event },
      });
    } catch (err) {
      const details = err?.response?.data?.details;
      if (details && typeof details === 'object' && !Array.isArray(details)) {
        setFieldErrors(details);
      }
      setSubmitError(getErrorMessage(err, 'Could not complete registration.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="h-10 w-10 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (loadError || !event) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto" />
        <h1 className="text-2xl font-bold text-slate-900">Event Unavailable</h1>
        <p className="text-sm text-slate-600">{loadError || 'This event page could not be loaded.'}</p>
        <Link
          to="/"
          className="inline-block px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold"
        >
          Browse Other Events
        </Link>
      </div>
    );
  }

  const primaryColor = event.landingPage?.theme?.primaryColor || '#4f46e5';

  const registrationCard = (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden">
      <div className="px-6 py-4 text-white" style={{ backgroundColor: primaryColor }}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bold text-lg flex items-center gap-2">
            <Ticket className="w-5 h-5" />
            Register Now (Free)
          </h2>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-white/20">
            {event.remainingSeats} seats left
          </span>
        </div>
      </div>

      <div className="p-6">
        {!availability.isOpen ? (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-sm space-y-1">
            <p className="font-semibold">Registrations Closed</p>
            <p>{availability.reason}</p>
          </div>
        ) : (
          <form onSubmit={handleRegister} className="space-y-5">
            {/* Ticket Category Selection */}
            <div className="space-y-2">
              <label className="block text-sm font-semibold text-slate-800">
                Select Ticket Category *
              </label>
              <div className="space-y-2">
                {(event.ticketCategories || []).map((cat) => {
                  const soldOut = cat.remaining <= 0;
                  const selected = selectedTicketId === cat._id;
                  return (
                    <label
                      key={cat._id}
                      className={`flex items-start justify-between gap-3 p-3 rounded-xl border transition ${
                        soldOut
                          ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                          : selected
                          ? 'border-indigo-600 bg-indigo-50/50 cursor-pointer'
                          : 'border-slate-200 hover:bg-slate-50 cursor-pointer'
                      }`}
                    >
                      <div className="flex items-start gap-2.5">
                        <input
                          type="radio"
                          name="ticketCategory"
                          disabled={soldOut}
                          checked={selected}
                          onChange={() => setSelectedTicketId(cat._id)}
                          style={{ accentColor: primaryColor }}
                          className="mt-1"
                        />
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{cat.name}</p>
                          {cat.description && (
                            <p className="text-xs text-slate-500">{cat.description}</p>
                          )}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                          soldOut
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}
                      >
                        {soldOut ? 'Sold Out' : `${cat.remaining} left`}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Dynamic Form Fields */}
            <DynamicFormRenderer
              fields={event.formFields || []}
              values={formValues}
              errors={fieldErrors}
              onChange={setFormValues}
              disabled={submitting}
              primaryColor={primaryColor}
            />

            {submitError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              style={{ backgroundColor: primaryColor }}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl text-white font-semibold text-sm shadow-sm hover:opacity-95 transition disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              {submitting ? 'Submitting Registration...' : 'Complete Registration'}
            </button>
          </form>
        )}
      </div>
    </div>
  );

  return (
    <LandingPageRenderer
      event={event}
      organization={organization}
      registrationSlot={registrationCard}
    />
  );
}

