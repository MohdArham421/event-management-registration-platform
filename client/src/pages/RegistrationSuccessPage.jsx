import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import TicketPassModal from '../components/TicketPassModal';

export default function RegistrationSuccessPage() {
  const { registrationId } = useParams();
  const location = useLocation();
  const [registration, setRegistration] = useState(location.state?.registration || null);
  const [event, setEvent] = useState(location.state?.event || null);
  const [loading, setLoading] = useState(!location.state?.registration);
  const [error, setError] = useState('');

  useEffect(() => {
    if (registration && event) return;
    api
      .get(`/public/tickets/${registrationId}`)
      .then((res) => {
        setRegistration(res.data.registration);
        setEvent(res.data.event);
      })
      .catch((err) => setError(getErrorMessage(err, 'Ticket not found.')))
      .finally(() => setLoading(false));
  }, [registrationId, registration, event]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="h-9 w-9 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (error || !registration || !event) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-rose-600 font-medium">{error || 'Ticket could not be loaded.'}</p>
        <Link to="/" className="text-sm font-semibold text-indigo-600 hover:underline">
          ← Back to Home
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-6">
      <Link
        to={`/event/${event.slug}`}
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-indigo-600"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to {event.title}
      </Link>

      <TicketPassModal registration={registration} event={event} />
    </div>
  );
}

