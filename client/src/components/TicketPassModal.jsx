import { Download, Printer, CheckCircle2, Calendar, MapPin, Ticket } from 'lucide-react';

export default function TicketPassModal({ registration, event }) {
  if (!registration || !event) return null;

  const formattedDate = new Date(event.date).toLocaleDateString('en-IN', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  const handleDownloadQr = () => {
    if (!registration.qrCodeDataUrl) return;
    const link = document.createElement('a');
    link.href = registration.qrCodeDataUrl;
    link.download = `${registration.registrationId}-ticket.png`;
    link.click();
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden max-w-xl mx-auto">
      <div className="bg-emerald-600 text-white px-6 py-5 flex items-center gap-3">
        <CheckCircle2 className="w-8 h-8 shrink-0" />
        <div>
          <h2 className="text-xl font-bold">Registration Confirmed!</h2>
          <p className="text-emerald-100 text-sm">
            A confirmation email has been sent to {registration.participantEmail}
          </p>
        </div>
      </div>

      <div className="p-6 space-y-6">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 bg-slate-50 p-5 rounded-xl border border-dashed border-slate-300">
          <div className="space-y-2 text-center sm:text-left">
            <span className="inline-block text-xs font-semibold uppercase tracking-wider text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full">
              {registration.ticketCategoryName}
            </span>
            <h3 className="text-lg font-bold text-slate-900">{event.title}</h3>
            <p className="text-sm text-slate-700 font-medium">{registration.participantName}</p>
            <p className="text-xs font-mono text-slate-500">ID: {registration.registrationId}</p>
          </div>

          {registration.qrCodeDataUrl && (
            <div className="bg-white p-2.5 rounded-xl border border-slate-200 shadow-sm shrink-0">
              <img
                src={registration.qrCodeDataUrl}
                alt={`QR Ticket ${registration.registrationId}`}
                className="w-32 h-32"
              />
            </div>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-3 text-sm text-slate-700">
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50">
            <Calendar className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-slate-500">Date &amp; Time</p>
              <p className="font-medium">
                {formattedDate} · {event.startTime}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-slate-50">
            <MapPin className="w-4 h-4 text-indigo-600 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs text-slate-500">Venue</p>
              <p className="font-medium">{event.venue}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2 border-t border-slate-100">
          {registration.qrCodeDataUrl && (
            <button
              type="button"
              onClick={handleDownloadQr}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 transition"
            >
              <Download className="w-4 h-4" />
              Download QR Pass
            </button>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition"
          >
            <Printer className="w-4 h-4" />
            Print Ticket
          </button>
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 ml-auto">
            <Ticket className="w-4 h-4" />
            Hosted by {event.organizationName}
          </span>
        </div>
      </div>
    </div>
  );
}

