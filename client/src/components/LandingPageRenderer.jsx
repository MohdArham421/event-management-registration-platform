import { Calendar, Clock, MapPin, Globe, Mail, Phone, CheckCircle2, Sparkles, PlayCircle } from 'lucide-react';
import { resolveAssetUrl } from '../api/client';

const FONT_CLASS_MAP = {
  Inter: 'font-inter',
  'Space Grotesk': 'font-space',
  'Playfair Display': 'font-playfair',
};

function renderSectionContent(section, event, theme) {
  const content = section.content || {};

  switch (section.type) {
    case 'about':
      return (
        <p className="text-slate-700 leading-relaxed whitespace-pre-line">
          {content.body || event.description}
        </p>
      );

    case 'schedule': {
      const items = Array.isArray(content.items) ? content.items : [];
      if (items.length === 0) return <p className="text-sm text-slate-500">Schedule coming soon.</p>;
      return (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <div key={idx} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-5 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span
                className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold text-white shrink-0 w-fit"
                style={{ backgroundColor: theme.primaryColor }}
              >
                {item.time || 'TBA'}
              </span>
              <div className="flex-1">
                <p className="font-semibold text-slate-900">{item.title}</p>
                {item.speaker && <p className="text-xs text-slate-500 mt-0.5">Speaker: {item.speaker}</p>}
              </div>
            </div>
          ))}
        </div>
      );
    }

    case 'speakers': {
      const items = Array.isArray(content.items) ? content.items : [];
      if (items.length === 0) return <p className="text-sm text-slate-500">Speakers to be announced.</p>;
      return (
        <div className="grid sm:grid-cols-2 gap-4">
          {items.map((sp, idx) => (
            <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-white flex items-start gap-3.5">
              {sp.avatarUrl ? (
                <img
                  src={resolveAssetUrl(sp.avatarUrl)}
                  alt={sp.name}
                  className="w-12 h-12 rounded-full object-cover border border-slate-200 shrink-0"
                />
              ) : (
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold shrink-0"
                  style={{ backgroundColor: theme.accentColor }}
                >
                  {(sp.name || 'S').charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <h4 className="font-semibold text-slate-900">{sp.name}</h4>
                {sp.role && <p className="text-xs font-medium text-slate-500">{sp.role}</p>}
                {sp.bio && <p className="text-sm text-slate-600 mt-1.5">{sp.bio}</p>}
              </div>
            </div>
          ))}
        </div>
      );
    }

    case 'sponsors': {
      const items = Array.isArray(content.items) ? content.items : [];
      if (items.length === 0) return <p className="text-sm text-slate-500">No sponsors listed.</p>;
      return (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {items.map((sp, idx) => (
            <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-center">
              {sp.logoUrl && (
                <img
                  src={resolveAssetUrl(sp.logoUrl)}
                  alt={sp.name}
                  className="h-10 mx-auto object-contain mb-2"
                />
              )}
              <p className="font-semibold text-sm text-slate-900">{sp.name}</p>
              {sp.tier && <span className="text-xs text-slate-500">{sp.tier}</span>}
            </div>
          ))}
        </div>
      );
    }

    case 'venue':
      return (
        <div className="space-y-2 text-slate-700">
          <div className="flex items-start gap-2.5">
            {event.mode === 'online' ? (
              <Globe className="w-5 h-5 mt-0.5 shrink-0" style={{ color: theme.primaryColor }} />
            ) : (
              <MapPin className="w-5 h-5 mt-0.5 shrink-0" style={{ color: theme.primaryColor }} />
            )}
            <div>
              <p className="font-semibold text-slate-900">{content.address || event.venue}</p>
              <p className="text-xs uppercase tracking-wider font-medium text-slate-500 mt-0.5">
                Mode: {event.mode}
              </p>
            </div>
          </div>
          {content.instructions && (
            <p className="text-sm text-slate-600 bg-slate-50 p-3 rounded-lg border border-slate-200/70">
              {content.instructions}
            </p>
          )}
        </div>
      );

    case 'faqs': {
      const items = Array.isArray(content.items) ? content.items : [];
      if (items.length === 0) return <p className="text-sm text-slate-500">No FAQs added.</p>;
      return (
        <div className="space-y-3">
          {items.map((faq, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <p className="font-semibold text-slate-900 text-sm">{faq.question}</p>
              <p className="text-sm text-slate-600 mt-1">{faq.answer}</p>
            </div>
          ))}
        </div>
      );
    }

    case 'contact':
      return (
        <div className="space-y-2 text-sm text-slate-700">
          {(content.email || event.contactEmail) && (
            <p className="flex items-center gap-2">
              <Mail className="w-4 h-4" style={{ color: theme.primaryColor }} />
              <span>{content.email || event.contactEmail}</span>
            </p>
          )}
          {(content.phone || event.contactPhone) && (
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4" style={{ color: theme.primaryColor }} />
              <span>{content.phone || event.contactPhone}</span>
            </p>
          )}
          {content.note && <p className="text-slate-600 pt-1">{content.note}</p>}
        </div>
      );

    default:
      return null;
  }
}

export default function LandingPageRenderer({ event, organization, registrationSlot }) {
  const lp = event?.landingPage || {};
  const theme = lp.theme || {
    primaryColor: '#4f46e5',
    accentColor: '#0ea5e9',
    backgroundColor: '#f8fafc',
    fontFamily: 'Inter',
  };
  const template = lp.template || 'modern';
  const fontClass = FONT_CLASS_MAP[theme.fontFamily] || 'font-inter';
  const heroImage = lp.customBannerUrl || event?.bannerUrl;
  const enabledSections = (lp.sections || []).filter((s) => s.enabled !== false);
  const formattedDate = event?.date
    ? new Date(event.date).toLocaleDateString('en-IN', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Date TBA';

  return (
    <div
      className={`min-h-full ${fontClass}`}
      style={{ backgroundColor: theme.backgroundColor || '#f8fafc' }}
    >
      {/* Hero Banner */}
      {template === 'modern' ? (
        <section
          className="relative text-white overflow-hidden"
          style={{
            background: heroImage
              ? `linear-gradient(to right, rgba(15,23,42,0.88), rgba(15,23,42,0.65)), url(${resolveAssetUrl(
                  heroImage
                )}) center/cover no-repeat`
              : `linear-gradient(135deg, ${theme.primaryColor}, ${theme.accentColor})`,
          }}
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
            <div className="flex flex-wrap items-center gap-3 mb-5">
              {(event?.logoUrl || organization?.logoUrl) && (
                <img
                  src={resolveAssetUrl(event?.logoUrl || organization?.logoUrl)}
                  alt={organization?.name || event?.organizerName}
                  className="h-11 w-11 rounded-xl object-cover bg-white p-0.5 shadow"
                />
              )}
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-white/15 backdrop-blur border border-white/25">
                {event?.category || 'Event'} · {organization?.name || event?.organizerName}
              </span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight max-w-3xl leading-tight">
              {lp.heroHeadline || event?.title}
            </h1>
            {(lp.heroSubtitle || event?.description) && (
              <p className="mt-4 text-base sm:text-lg text-slate-100 max-w-2xl leading-relaxed">
                {lp.heroSubtitle || event?.description}
              </p>
            )}

            <div className="mt-7 flex flex-wrap gap-3 text-sm">
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/15 backdrop-blur border border-white/20">
                <Calendar className="w-4 h-4" />
                <span>{formattedDate}</span>
              </div>
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/15 backdrop-blur border border-white/20">
                <Clock className="w-4 h-4" />
                <span>
                  {event?.startTime} – {event?.endTime}
                </span>
              </div>
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/15 backdrop-blur border border-white/20">
                <MapPin className="w-4 h-4" />
                <span>{event?.venue}</span>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 text-center">
            <span
              className="inline-block px-3 py-1 rounded-full text-xs font-semibold text-white mb-4"
              style={{ backgroundColor: theme.primaryColor }}
            >
              {event?.category} · Hosted by {organization?.name || event?.organizerName}
            </span>
            <h1 className="text-3xl sm:text-5xl font-bold text-slate-900 max-w-3xl mx-auto">
              {lp.heroHeadline || event?.title}
            </h1>
            {(lp.heroSubtitle || event?.description) && (
              <p className="mt-4 text-slate-600 max-w-2xl mx-auto text-base sm:text-lg">
                {lp.heroSubtitle || event?.description}
              </p>
            )}
            <div className="mt-6 flex flex-wrap justify-center gap-5 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" style={{ color: theme.primaryColor }} />
                {formattedDate}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4" style={{ color: theme.primaryColor }} />
                {event?.startTime} – {event?.endTime}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4" style={{ color: theme.primaryColor }} />
                {event?.venue}
              </span>
            </div>
            {heroImage && (
              <img
                src={resolveAssetUrl(heroImage)}
                alt={event?.title}
                className="mt-8 w-full max-h-80 object-cover rounded-2xl border border-slate-200 shadow-sm"
              />
            )}
          </div>
        </section>
      )}

      {/* Main Content + Registration Form Grid */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className={`grid gap-8 ${registrationSlot ? 'lg:grid-cols-12 items-start' : 'grid-cols-1'}`}>
          <div className={registrationSlot ? 'lg:col-span-7 space-y-6' : 'space-y-6'}>
            {/* Highlights */}
            {Array.isArray(lp.highlights) && lp.highlights.filter(Boolean).length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 mb-3">
                  <Sparkles className="w-5 h-5" style={{ color: theme.primaryColor }} />
                  Event Highlights
                </h2>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {lp.highlights.filter(Boolean).map((item, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-sm text-slate-700">
                      <CheckCircle2
                        className="w-4 h-4 mt-0.5 shrink-0"
                        style={{ color: theme.accentColor }}
                      />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Promo Video / Gallery Bonus */}
            {event?.promoVideoUrl && (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <PlayCircle className="w-8 h-8 shrink-0" style={{ color: theme.primaryColor }} />
                  <div>
                    <p className="font-semibold text-slate-900 text-sm">Promotional Video</p>
                    <p className="text-xs text-slate-500 truncate max-w-xs">{event.promoVideoUrl}</p>
                  </div>
                </div>
                <a
                  href={event.promoVideoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white shrink-0"
                  style={{ backgroundColor: theme.primaryColor }}
                >
                  Watch Video
                </a>
              </div>
            )}

            {Array.isArray(event?.galleryImages) && event.galleryImages.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm">
                <h2 className="text-lg font-bold text-slate-900 mb-3">Gallery</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {event.galleryImages.map((img, idx) => (
                    <img
                      key={idx}
                      src={resolveAssetUrl(img)}
                      alt={`Event visual ${idx + 1}`}
                      className="h-28 w-full object-cover rounded-xl border border-slate-200"
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Ordered Custom Sections */}
            {enabledSections.map((section) => (
              <div
                key={section.id}
                className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-sm"
              >
                <div className="flex items-center gap-2.5 mb-4">
                  <span
                    className="w-1.5 h-6 rounded-full"
                    style={{ backgroundColor: theme.primaryColor }}
                  />
                  <h2 className="text-xl font-bold text-slate-900">{section.title}</h2>
                </div>
                {renderSectionContent(section, event, theme)}
              </div>
            ))}
          </div>

          {registrationSlot && (
            <div className="lg:col-span-5 lg:sticky lg:top-20">{registrationSlot}</div>
          )}
        </div>
      </div>
    </div>
  );
}

