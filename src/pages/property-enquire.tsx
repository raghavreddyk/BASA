import { Helmet } from '@dr.pogodin/react-helmet';
import { Link, useParams } from 'react-router';
import { ArrowLeft, MapPin, BedDouble, Users, Star } from 'lucide-react';
import { motion } from 'motion/react';
import BookingEnquiryForm from '@/components/BookingEnquiryForm';
import { properties } from 'virtual:content';

const SLOT_MAP: Record<string, string> = {
  'pages/home/property-large': '/airo-assets/images/pages/home/property-large',
  'pages/home/property-hill': '/airo-assets/images/pages/home/property-hill',
  'pages/properties/rajasthan-palace': '/airo-assets/images/pages/properties/rajasthan-palace',
  'pages/properties/kerala-houseboat': '/airo-assets/images/pages/properties/kerala-houseboat',
  'pages/properties/coorg-cottage': '/airo-assets/images/pages/properties/coorg-cottage',
  'pages/properties/manali-chalet': '/airo-assets/images/pages/properties/manali-chalet',
};

export default function PropertyEnquirePage() {
  const { id } = useParams<{ id: string }>();
  const listing = properties.properties.find((p) => p.id === id);

  return (
    <>
      <Helmet>
        <title>{listing ? `Enquire — ${listing.name} | Basa Stays` : 'Book a Stay — Basa Stays'}</title>
        <meta name="description" content="Send a booking enquiry for your chosen Basa Stays property. Our team will confirm availability and get back to you within a few hours." />
      </Helmet>

      <main>
        <div className="max-w-5xl mx-auto px-6 pt-8 pb-2">
          <Link
            to={listing ? `/properties/${id}` : '/properties'}
            className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft size={14} /> {listing ? `Back to ${listing.name}` : 'Back to properties'}
          </Link>
        </div>

        <section className="max-w-5xl mx-auto px-6 py-10">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-12">
            {/* Left — form */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              className="lg:col-span-3"
            >
              <p className="text-xs uppercase tracking-widest text-primary mb-3">Booking Enquiry</p>
              <h1
                className="text-4xl font-semibold text-foreground mb-2"
                style={{ fontFamily: 'var(--font-heading)' }}
              >
                {listing ? `Request to Book ${listing.name}` : 'Request a Stay'}
              </h1>
              <p className="text-muted-foreground text-sm mb-8">
                Fill in your details and we'll confirm availability within a few hours. No payment is taken at this stage.
              </p>

              <div className="bg-card border border-border rounded-sm p-6 md:p-8">
                <BookingEnquiryForm
                  propertyName={listing?.name ?? ''}
                  propertyId={id ?? ''}
                />
              </div>
            </motion.div>

            {/* Right — property summary */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15, ease: 'easeOut' }}
              className="lg:col-span-2"
            >
              {listing && (
                <div className="sticky top-24">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Your Selected Stay</p>
                  <div className="bg-card border border-border rounded-sm overflow-hidden">
                    <div className="h-48 overflow-hidden">
                      <img
                        src={SLOT_MAP[listing.slot] ?? listing.slot}
                        alt={listing.name}
                        className="w-full h-full object-cover"
                        loading="lazy"
                      />
                    </div>
                    <div className="p-5">
                      <span className="text-xs bg-muted text-muted-foreground px-2 py-0.5 rounded-sm">{listing.tag}</span>
                      <h2
                        className="text-xl font-semibold text-foreground mt-2 mb-1"
                        style={{ fontFamily: 'var(--font-heading)' }}
                      >
                        {listing.name}
                      </h2>
                      <p className="text-sm text-muted-foreground flex items-center gap-1 mb-3">
                        <MapPin size={12} /> {listing.location}
                      </p>
                      <div className="flex items-center gap-4 text-xs text-muted-foreground mb-4">
                        <span className="flex items-center gap-1"><BedDouble size={12} /> {listing.bedrooms} beds</span>
                        <span className="flex items-center gap-1"><Users size={12} /> {listing.guests} guests</span>
                        <span className="flex items-center gap-1"><Star size={12} className="text-warning fill-warning" /> {listing.rating}</span>
                      </div>
                      <div className="border-t border-border pt-4">
                        <span className="text-xl font-semibold text-foreground" style={{ fontFamily: 'var(--font-heading)' }}>
                          {listing.priceDisplay}
                        </span>
                        <span className="text-xs text-muted-foreground"> / night</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {!listing && (
                <div className="sticky top-24 bg-muted border border-border rounded-sm p-6">
                  <p className="text-sm text-muted-foreground">
                    Not sure which property? <Link to="/properties" className="text-primary underline underline-offset-2">Browse all stays</Link> and come back to enquire.
                  </p>
                </div>
              )}
            </motion.div>
          </div>
        </section>
      </main>
    </>
  );
}
