import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';

type FormStatus = 'idle' | 'sending' | 'success' | 'error';

export default function ListPropertyForm() {
  const [status, setStatus] = useState<FormStatus>('idle');
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    if (formData.get('_gotcha')) return;

    const name = String(formData.get('name') ?? '').trim();
    const email = String(formData.get('email') ?? '').trim();
    const phone = String(formData.get('phone') ?? '').trim();
    const propertyName = String(formData.get('propertyName') ?? '').trim();
    const location = String(formData.get('location') ?? '').trim();
    const propertyType = String(formData.get('propertyType') ?? '').trim();
    const bedrooms = String(formData.get('bedrooms') ?? '').trim();
    const message = String(formData.get('message') ?? '').trim();

    setStatus('sending');
    setErrorMsg('');

    try {
      const res = await fetch('/api/contact/list-property', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversation: {
            messages_attributes: [{ body: message || 'New property listing enquiry' }],
            data: {
              __gd_contact_form_title: 'List Your Property',
              'Property Name': propertyName,
              'Location': location,
              'Property Type': propertyType,
              'Bedrooms': bedrooms,
              'Phone Number': phone,
            },
          },
          user: { email, name },
        }),
      });

      const json = await res.json() as { success: boolean; error?: string };
      if (json.success) {
        setStatus('success');
        form.reset();
      } else {
        throw new Error(json.error || 'Something went wrong.');
      }
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    }
  }

  if (status === 'success') {
    return (
      <div className="flex flex-col items-center justify-center text-center py-10 gap-4" role="status">
        <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center">
          <CheckCircle2 size={28} className="text-primary" />
        </div>
        <h3 className="text-xl font-semibold text-foreground" style={{ fontFamily: 'var(--font-heading)' }}>
          We've Got Your Details!
        </h3>
        <p className="text-muted-foreground text-sm max-w-xs">
          Our team will review your property and reach out within 24 hours to discuss next steps.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {/* Honeypot */}
      <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true" />

      {/* Owner details */}
      <p className="text-xs uppercase tracking-widest text-muted-foreground border-b border-border pb-2">Your Details</p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5" htmlFor="lp-name">Full Name *</label>
          <input
            id="lp-name"
            name="name"
            type="text"
            required
            placeholder="Arjun Mehta"
            className="w-full border border-border rounded-sm px-4 py-2.5 text-sm bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5" htmlFor="lp-email">Email Address *</label>
          <input
            id="lp-email"
            name="email"
            type="email"
            required
            placeholder="arjun@example.com"
            className="w-full border border-border rounded-sm px-4 py-2.5 text-sm bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5" htmlFor="lp-phone">Phone Number *</label>
        <input
          id="lp-phone"
          name="phone"
          type="tel"
          required
          placeholder="+91 98765 43210"
          className="w-full border border-border rounded-sm px-4 py-2.5 text-sm bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      {/* Property details */}
      <p className="text-xs uppercase tracking-widest text-muted-foreground border-b border-border pb-2 mt-2">Property Details</p>

      <div>
        <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5" htmlFor="lp-propname">Property Name</label>
        <input
          id="lp-propname"
          name="propertyName"
          type="text"
          placeholder="e.g. The Hilltop Cottage"
          className="w-full border border-border rounded-sm px-4 py-2.5 text-sm bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      <div>
        <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5" htmlFor="lp-location">Location *</label>
        <input
          id="lp-location"
          name="location"
          type="text"
          required
          placeholder="e.g. Kasol, Himachal Pradesh"
          className="w-full border border-border rounded-sm px-4 py-2.5 text-sm bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5" htmlFor="lp-type">Property Type</label>
          <select
            id="lp-type"
            name="propertyType"
            className="w-full border border-border rounded-sm px-4 py-2.5 text-sm bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="">Select type</option>
            <option>Villa</option>
            <option>Cottage</option>
            <option>Heritage / Haveli</option>
            <option>Houseboat</option>
            <option>Chalet</option>
            <option>Apartment</option>
            <option>Other</option>
          </select>
        </div>
        <div>
          <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5" htmlFor="lp-bedrooms">Bedrooms</label>
          <select
            id="lp-bedrooms"
            name="bedrooms"
            className="w-full border border-border rounded-sm px-4 py-2.5 text-sm bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          >
            <option value="">Select</option>
            {[1,2,3,4,5,6].map((n) => (
              <option key={n} value={String(n)}>{n} {n === 1 ? 'bedroom' : 'bedrooms'}</option>
            ))}
            <option value="7+">7+ bedrooms</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5" htmlFor="lp-message">Tell Us More</label>
        <textarea
          id="lp-message"
          name="message"
          rows={4}
          placeholder="Anything else about your property — unique features, current occupancy, or questions for our team…"
          className="w-full border border-border rounded-sm px-4 py-2.5 text-sm bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary resize-none"
        />
      </div>

      {status === 'error' && (
        <p role="alert" className="text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-sm px-4 py-3">
          {errorMsg}
        </p>
      )}

      <button
        type="submit"
        disabled={status === 'sending'}
        className="flex items-center justify-center gap-2 w-full px-6 py-3.5 bg-primary text-primary-foreground text-sm font-medium rounded-sm hover:bg-primary/90 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {status === 'sending' ? (
          <><Loader2 size={15} className="animate-spin" /> Sending…</>
        ) : (
          'Submit Enquiry'
        )}
      </button>
    </form>
  );
}
