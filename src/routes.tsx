import { type RouteObject } from 'react-router';
import HomePage from './pages/index';
import PropertiesPage from './pages/properties';
import PropertyDetailPage from './pages/property-detail';
import PropertyEnquirePage from './pages/property-enquire';
import ListYourPropertyPage from './pages/list-your-property';
import AboutPage from './pages/about';
import AuthPage from './pages/Auth';
import ProfilePage from './pages/profile';
import DiscoverPage from './pages/discover';
import SavedPage from './pages/saved';
import TripsPage from './pages/trips';
import BookingDetailPage from './pages/booking-detail';
import HostDashboardPage from './pages/host-dashboard';
import ListingCreatePage from './pages/listing-create';
import ApproverPage from './pages/approver';
import VerifierPage from './pages/verifier';
import AdminConsolePage from './pages/admin';
import {
  ContactPage,
  FaqPage,
  HowItWorksPage,
  LegalPage,
  SafetyPage,
} from './pages/public-info';
import ProdNotFoundPage from './pages/_404';

const NotFoundPage = ProdNotFoundPage;

export const routes: RouteObject[] = [
  // Public Website (WEB-01 to WEB-06)
  { path: '/', element: <HomePage /> },
  { path: '/how-it-works', element: <HowItWorksPage /> },
  { path: '/safety', element: <SafetyPage /> },
  { path: '/faq', element: <FaqPage /> },
  { path: '/contact', element: <ContactPage /> },
  { path: '/about', element: <AboutPage /> },
  { path: '/terms', element: <LegalPage doc="terms" /> },
  { path: '/privacy', element: <LegalPage doc="privacy" /> },
  { path: '/refund-policy', element: <LegalPage doc="refund" /> },
  { path: '/host-rules', element: <LegalPage doc="host-rules" /> },
  { path: '/list-your-property', element: <ListYourPropertyPage /> },

  // Onboarding & Profile
  { path: '/auth', element: <AuthPage /> },
  { path: '/profile', element: <ProfilePage /> },

  // Guest Experience (APP-01: Home, Discover, Saved, Trips, Profile)
  { path: '/properties', element: <PropertiesPage /> },
  { path: '/properties/:id', element: <PropertyDetailPage /> },
  { path: '/properties/:id/enquire', element: <PropertyEnquirePage /> },
  { path: '/discover', element: <DiscoverPage /> },
  { path: '/saved', element: <SavedPage /> },
  { path: '/trips', element: <TripsPage /> },
  { path: '/bookings/:id', element: <BookingDetailPage /> },

  // Host, Property Approver, Co-occupant, Verifier, Admin
  { path: '/host', element: <HostDashboardPage /> },
  { path: '/host/create', element: <ListingCreatePage /> },
  { path: '/list-your-property/create', element: <ListingCreatePage /> },
  { path: '/approver', element: <ApproverPage /> },
  { path: '/verifier', element: <VerifierPage /> },
  { path: '/admin', element: <AdminConsolePage /> },

  // 404
  { id: 'airo-not-found', path: '*', element: <NotFoundPage /> },
];

export type Path =
  | '/'
  | '/properties'
  | '/properties/:id'
  | '/properties/:id/enquire'
  | '/discover'
  | '/saved'
  | '/trips'
  | '/bookings/:id'
  | '/list-your-property'
  | '/host'
  | '/host/create'
  | '/approver'
  | '/verifier'
  | '/admin'
  | '/auth'
  | '/profile'
  | '/how-it-works'
  | '/safety'
  | '/faq'
  | '/contact'
  | '/about'
  | '/terms'
  | '/privacy'
  | '/refund-policy'
  | '/host-rules';

export type Params = Record<string, string | undefined>;
