import { useState, type FormEvent } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';

type FormStatus = 'idle' | 'sending' | 'success' | 'error';

interface BookingEnquiryFormProps {
  propertyName?: string;
  propertyId?: string;
}

export default function BookingEnquiryForm({ propertyName = '', propertyId = '' }: BookingEnquiryFormProps) {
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
    const checkin = String(formData.get('checkin') ?? '').trim();
    const checkout = String(formData.get('checkout') ?? '').trim();
    const guests = String(formData.get('guests') ?? '').trim();
    const message = String(formData.get('message') ?? '').trim();

    setStatus('sending');
    setErrorMsg('');

    try {
      const res = await fetch('/api/contact/booking-enquiry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversation: {
            messages_attributes: [{ body: message || 'New booking enquiry' }],
            data: {
              __gd_contact_form_title: 'Booking Enquiry',
              'Property': propertyName || 'Not specified',
              'Property ID': propertyId || 'Not specified',
              'Check-in Date': checkin,
              'Check-out Date': checkout,
              'Number of Guests': guests,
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
          Enquiry Received!
        </h3>
        <p className="text-muted-foreground text-sm max-w-xs">
          Thanks for reaching out. Our team will confirm availability and get back to you within a few hours.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {/* Honeypot */}
      <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" style={{ position: 'absolute', left: '-9999px' }} aria-hidden="true" />

      {/* Name + Email */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5" htmlFor="enq-name">Full Name *</label>
          <input
            id="enq-name"
            name="name"
            type="text"
            required
            placeholder="Priya Sharma"
            className="w-full border border-border rounded-sm px-4 py-2.5 text-sm bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5" htmlFor="enq-email">Email Address *</label>
          <input
            id="enq-email"
            name="email"
            type="email"
            required
            placeholder="priya@example.com"
            className="w-full border border-border rounded-sm px-4 py-2.5 text-sm bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
      </div>

      {/* Phone */}
      <div>
        <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5" htmlFor="enq-phone">Phone Number</label>
        <input
          id="enq-phone"
          name="phone"
          type="tel"
          placeholder="+91 98765 43210"
          className="w-full border border-border rounded-sm px-4 py-2.5 text-sm bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      {/* Dates */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5" htmlFor="enq-checkin">Check-in Date</label>
          <input
            id="enq-checkin"
            name="checkin"
            type="date"
            className="w-full border border-border rounded-sm px-4 py-2.5 text-sm bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5" htmlFor="enq-checkout">Check-out Date</label>
          <input
            id="enq-checkout"
            name="checkout"
            type="date"
            className="w-full border border-border rounded-sm px-4 py-2.5 text-sm bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
          />
        </div>
      </div>

      {/* Guests */}
      <div>
        <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5" htmlFor="enq-guests">Number of Guests</label>
        <select
          id="enq-guests"
          name="guests"
          className="w-full border border-border rounded-sm px-4 py-2.5 text-sm bg-background text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
        >
          <option value="">Select guests</option>
          {[1,2,3,4,5,6,7,8,9,10].map((n) => (
            <option key={n} value={String(n)}>{n} {n === 1 ? 'guest' : 'guests'}</option>
          ))}
          <option value="10+">10+ guests</option>
        </select>
      </div>

      {/* Message */}
      <div>
        <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-1.5" htmlFor="enq-message">Additional Requests</label>
        <textarea
          id="enq-message"
          name="message"
          rows={4}
          placeholder="Any special requirements, questions about the property, or anything else we should know…"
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
          'Send Enquiry'
        )}
      </button>

      <p className="text-xs text-muted-foreground text-center">No payment is taken at this stage. We'll confirm availability first.</p>
    </form>
  );
}
