export interface BookingPriceLine {
  name: string;
  amount: number;
}

export interface BookingState {
  id: string;
  guestId: string;
  listingId: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  price: number;
  priceLines: BookingPriceLine[];
  state: 'requested' | 'countered' | 'confirmed' | 'paid' | 'checked-in' | 'completed' | 'declined' | 'cancelled' | 'refunded';
  holdEnd: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBookingInput {
  listingId: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  offeredPrice?: number;
}

export interface BookingService {
  createBooking: (input: CreateBookingInput) => Promise<BookingState>;
  getBooking: (bookingId: string) => Promise<BookingState | null>;
  updateState: (bookingId: string, newState: BookingState['state']) => Promise<void>;
  getBookingsByGuest: (guestId: string) => Promise<BookingState[]>;
  getBookingsByListing: (listingId: string) => Promise<BookingState[]>;
}

export class BookingServiceImpl implements BookingService {
  private bookings: Map<string, BookingState> = new Map();

  async createBooking(input: CreateBookingInput): Promise<BookingState> {
    const bookingId = `booking-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
    const basePrice = 800; // Mock base price per night
    const serviceFee = Math.round(basePrice * input.nights * 0.05);
    const gst = Math.round(basePrice * input.nights * 0.18);
    const total = basePrice * input.nights + serviceFee + gst;

    const booking: BookingState = {
      id: bookingId,
      guestId: 'guest-mock',
      listingId: input.listingId,
      checkIn: input.checkIn,
      checkOut: input.checkOut,
      nights: Math.max(1, Math.round(input.nights)),
      price: total,
      priceLines: [
        { name: 'Base price', amount: basePrice * input.nights },
        { name: 'Service fee (5%)', amount: serviceFee },
        { name: 'GST (18%)', amount: gst },
        { name: 'Total', amount: total },
      ],
      state: 'requested',
      holdEnd: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.bookings.set(bookingId, booking);
    return booking;
  }

  async getBooking(bookingId: string): Promise<BookingState | null> {
    return this.bookings.get(bookingId) ?? null;
  }

  async updateState(bookingId: string, newState: BookingState['state']): Promise<void> {
    const booking = this.bookings.get(bookingId);
    if (booking) {
      booking.state = newState;
      booking.updatedAt = new Date().toISOString();
      this.bookings.set(bookingId, booking);
    }
  }

  async cancelBooking(bookingId: string): Promise<void> {
    await this.updateState(bookingId, 'cancelled');
  }

  async getBookingsByGuest(guestId: string): Promise<BookingState[]> {
    return Array.from(this.bookings.values()).filter((b) => b.guestId === guestId);
  }

  async getBookingsByListing(listingId: string): Promise<BookingState[]> {
    return Array.from(this.bookings.values()).filter((b) => b.listingId === listingId);
  }
}

export const bookingService = new BookingServiceImpl();