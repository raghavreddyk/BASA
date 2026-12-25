function writable<T>(initial: T) {
  let value = initial;
  const listeners = new Set<(val: T) => void>();

  return {
    subscribe(fn: (val: T) => void) {
      listeners.add(fn);
      fn(value);
      return () => {
        listeners.delete(fn);
      };
    },
    set(next: T) {
      value = next;
      listeners.forEach((fn) => fn(value));
    },
    update(updater: (current: T) => T) {
      value = updater(value);
      listeners.forEach((fn) => fn(value));
    },
  };
}

// Auth store - shared auth state across the app
export interface User {
  id: string;
  phone: string;
  verified: boolean;
  last4Digits?: string;
  role: 'guest' | 'host' | 'admin';
  trustScore: number;
  completedStays: number;
  onTimeStreak: number;
  tier: 'bronze' | 'silver' | 'gold' | null;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  otpSent: boolean;
  otpVerified: boolean;
  phone?: string;
}

const initialState: AuthState = {
  user: null,
  isAuthenticated: false,
  isLoading: false,
  otpSent: false,
  otpVerified: false,
};

export function createAuthStore() {
  const { subscribe, set, update } = writable<AuthState>(initialState);

  return {
    subscribe,
    sendOTP: async (phone: string) => {
      update((s) => ({ ...s, isLoading: true }));
      // Simulate OTP sending via Twilio/SNS
      await new Promise((resolve) => setTimeout(resolve, 800));
      update((s) => ({
        ...s,
        isLoading: false,
        otpSent: true,
        phone,
      }));
    },
    verifyOTP: async (code: string) => {
      update((s) => ({ ...s, isLoading: true }));
      await new Promise((resolve) => setTimeout(resolve, 600));
      // In production, validate against Twilio/SNS
      update((s) => ({
        ...s,
        isLoading: false,
        otpVerified: true,
      }));
    },
    completeKYC: async (verificationData: { last4Digits: string; providerRef: string }) => {
      update((s) => ({ ...s, isLoading: true }));
      await new Promise((resolve) => setTimeout(resolve, 1000));
      update((s) => ({
        ...s,
        isLoading: false,
        user: {
          id: crypto.randomUUID(),
          phone: s.phone!,
          verified: true,
          last4Digits: verificationData.last4Digits,
          role: 'guest',
          trustScore: 50,
          completedStays: 0,
          onTimeStreak: 0,
          tier: 'bronze',
        },
        isAuthenticated: true,
      }));
    },
    signOut: () => {
      set(initialState);
    },
  };
}

export const auth = createAuthStore();
