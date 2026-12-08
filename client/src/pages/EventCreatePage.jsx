import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Loader2, Plus, Trash2 } from 'lucide-react';
import api, { getErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import FileUploadField from '../components/FileUploadField';

const STEPS = ['Basic Details', 'Media & Visuals', 'Tickets & Window'];

export default function EventCreatePage() {
  const { organization } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    title: '',
    slug: '',
    category: 'Technology',
    description: '',
    date: '',
    startTime: '10:00',
    endTime: '17:00',
    mode: 'offline',
    venue: '',
    organizerName: organization?.name || '',
    contactEmail: organization?.email || '',
    contactPhone: organization?.phone || '',
    bannerUrl: '',
    logoUrl: organization?.logoUrl || '',
    promoVideoUrl: '',
    galleryImages: [],
    registrationStartDate: new Date().toISOString().slice(0, 10),
    registrationEndDate: '',
    maxCapacity: 100,
    ticketCategories: [
      { name: 'General Pass', description: 'Standard free entry pass', quantity: 80 },
      { name: 'Student Pass', description: 'For college & university students', quantity: 20 },
    ],
  });

  const [newGalleryUrl, setNewGalleryUrl] = useState('');

  const updateTicket = (idx, field, val) => {
    const next = [...form.ticketCategories];
    next[idx] = { ...next[idx], [field]: val };
    setForm({ ...form, ticketCategories: next });
  };

  const addTicket = () => {
    setForm({
      ...form,
      ticketCategories: [
        ...form.ticketCategories,
        { name: 'VIP Pass', description: 'Priority seating', quantity: 25 },
      ],
    });
  };

  const removeTicket = (idx) => {
    if (form.ticketCategories.length <= 1) return;
    setForm({
      ...form,
      ticketCategories: form.ticketCategories.filter((_, i) => i !== idx),
    });
  };

  const validateStep = (targetStep) => {
    setError('');
    if (step === 0 && targetStep > 0) {
      if (!form.title.trim() || !form.description.trim() || !form.date || !form.venue.trim()) {
        setError('Please complete Event Name, Description, Date, and Venue before continuing.');
        return false;
      }
      if (!form.organizerName.trim() || !form.contactEmail.trim()) {
        setError('Organizer name and contact email are required.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (validateStep(step + 1)) {
      setStep(step + 1);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.ticketCategories.some((t) => !t.name.trim() || Number(t.quantity) < 1)) {
      setError('Every ticket category needs a name and quantity >= 1.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        maxCapacity: Number(form.maxCapacity),
        registrationEndDate: form.registrationEndDate || form.date,
        ticketCategories: form.ticketCategories.map((t) => ({
          name: t.name.trim(),
          description: t.description.trim(),
          quantity: Number(t.quantity),
        })),
      };

      const { data } = await api.post('/events', payload);
      navigate(`/events/${data.event._id}/manage`, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to create event.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">Create New Event</h1>
        <p className="text-sm text-slate-500 mt-1">
          Complete these quick steps, then customize your landing page and registration form.
        </p>
      </div>

      {/* Stepper */}
      <div className="flex items-center gap-2 mb-8">
        {STEPS.map((label, idx) => {
          const active = idx === step;
          const completed = idx < step;
          return (
            <div key={label} className="flex-1 flex items-center gap-2">
              <button
                type="button"
                onClick={() => (idx < step ? setStep(idx) : null)}
                className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold w-full border transition ${
                  active
                    ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                    : completed
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-white text-slate-500 border-slate-200'
                }`}
              >
                <span className="h-5 w-5 rounded-full flex items-center justify-center text-xs bg-black/10 shrink-0">
                  {completed ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                </span>
                <span className="truncate">{label}</span>
              </button>
            </div>
          );
        })}
      </div>

      {error && (
        <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
        {step === 0 && (
          <div className="space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Event Name *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="TechFest 2027"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Category *</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {['Technology', 'Workshop', 'Hackathon', 'Conference', 'Cultural', 'Business', 'Sports', 'Other'].map(
                    (cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Custom Public URL Slug (optional)
              </label>
              <div className="flex items-center rounded-xl border border-slate-300 overflow-hidden bg-slate-50">
                <span className="px-3 text-xs text-slate-500 font-mono">/event/</span>
                <input
                  type="text"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="auto-generated-from-title"
                  className="flex-1 bg-white px-3 py-2.5 text-sm focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Description *</label>
              <textarea
                rows={4}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe what attendees will learn or experience..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Event Date *</label>
                <input
                  type="date"
                  required
                  value={form.date}
                  onChange={(e) => setForm({ ...form, date: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Start Time *</label>
                <input
                  type="time"
                  required
                  value={form.startTime}
                  onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">End Time *</label>
                <input
                  type="time"
                  required
                  value={form.endTime}
                  onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Event Mode *</label>
                <select
                  value={form.mode}
                  onChange={(e) => setForm({ ...form, mode: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="offline">Offline (In-Person)</option>
                  <option value="online">Online (Virtual)</option>
                  <option value="hybrid">Hybrid</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {form.mode === 'online' ? 'Meeting / Stream Link *' : 'Venue / Location *'}
                </label>
                <input
                  type="text"
                  required
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  placeholder={form.mode === 'online' ? 'https://meet.example.com/techfest' : 'Main Auditorium, Campus'}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Organizer Name *</label>
                <input
                  type="text"
                  required
                  value={form.organizerName}
                  onChange={(e) => setForm({ ...form, organizerName: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Contact Email *</label>
                <input
                  type="email"
                  required
                  value={form.contactEmail}
                  onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Contact Phone</label>
                <input
                  type="tel"
                  value={form.contactPhone}
                  onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <FileUploadField
              label="Event Banner Image"
              value={form.bannerUrl}
              onChange={(url) => setForm({ ...form, bannerUrl: url })}
              hint="Recommended wide landscape image (16:9) for the public hero banner."
            />

            <FileUploadField
              label="Event Logo"
              value={form.logoUrl}
              onChange={(url) => setForm({ ...form, logoUrl: url })}
              hint="Displayed alongside the event title."
            />

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Promotional Video Link (Optional Bonus)
              </label>
              <input
                type="url"
                value={form.promoVideoUrl}
                onChange={(e) => setForm({ ...form, promoVideoUrl: e.target.value })}
                placeholder="https://youtube.com/watch?v=..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-700">
                Additional Gallery Images (Optional Bonus)
              </label>
              <FileUploadField
                value={newGalleryUrl}
                onChange={(url) => {
                  if (url) {
                    setForm({ ...form, galleryImages: [...form.galleryImages, url] });
                    setNewGalleryUrl('');
                  }
                }}
              />
              {form.galleryImages.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {form.galleryImages.map((img, idx) => (
                    <div key={idx} className="relative group">
                      <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-xs text-slate-700">
                        Image {idx + 1}
                        <button
                          type="button"
                          onClick={() =>
                            setForm({
                              ...form,
                              galleryImages: form.galleryImages.filter((_, i) => i !== idx),
                            })
                          }
                          className="text-rose-600 font-bold"
                        >
                          ×
                        </button>
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Registration Opens</label>
                <input
                  type="date"
                  value={form.registrationStartDate}
                  onChange={(e) => setForm({ ...form, registrationStartDate: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Registration Closes</label>
                <input
                  type="date"
                  value={form.registrationEndDate || form.date}
                  onChange={(e) => setForm({ ...form, registrationEndDate: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Max Event Capacity *
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={form.maxCapacity}
                  onChange={(e) => setForm({ ...form, maxCapacity: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">Free Ticket Categories</h3>
                  <p className="text-xs text-slate-500">Define ticket tiers and quantity limits per tier.</p>
                </div>
                <button
                  type="button"
                  onClick={addTicket}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold hover:bg-indigo-100"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Category
                </button>
              </div>

              <div className="space-y-3">
                {form.ticketCategories.map((ticket, idx) => (
                  <div
                    key={idx}
                    className="grid sm:grid-cols-12 gap-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 items-center"
                  >
                    <div className="sm:col-span-4">
                      <input
                        type="text"
                        required
                        value={ticket.name}
                        onChange={(e) => updateTicket(idx, 'name', e.target.value)}
                        placeholder="Category Name"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                      />
                    </div>
                    <div className="sm:col-span-5">
                      <input
                        type="text"
                        value={ticket.description}
                        onChange={(e) => updateTicket(idx, 'description', e.target.value)}
                        placeholder="Short description"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="number"
                        min={1}
                        required
                        value={ticket.quantity}
                        onChange={(e) => updateTicket(idx, 'quantity', e.target.value)}
                        placeholder="Qty"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        disabled={form.ticketCategories.length <= 1}
                        onClick={() => removeTicket(idx)}
                        className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-slate-100">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep(step - 1)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="w-4 h-4" />
              Previous
            </button>
          ) : (
            <div />
          )}

          {step < STEPS.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              Next Step
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-60"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              {submitting ? 'Creating Event...' : 'Create & Open Builder'}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}

