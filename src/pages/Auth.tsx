import { Helmet } from '@dr.pogodin/react-helmet';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  ShieldCheck,
  Lock,
  Phone,
  CheckCircle2,
  Briefcase,
  Users,
  ArrowRight,
  User,
  Building2,
  ShieldAlert,
} from 'lucide-react';
import { toast } from 'sonner';
import { useCurrentUser, useNestStore } from '@/lib/nest-store';
import { type VerifiedGender } from '@/lib/nest-types';
import { en } from '@/locales/en';

type LoginRole = 'guest' | 'host' | 'admin';

const ROLE_OPTIONS: {
  id: LoginRole;
  label: string;
  subtitle: string;
  icon: typeof User;
}[] = [
  {
    id: 'guest',
    label: 'Guest',
    subtitle: 'Search, swipe & book stays',
    icon: User,
  },
  {
    id: 'host',
    label: 'Host',
    subtitle: 'List spaces & manage offers',
    icon: Building2,
  },
  {
    id: 'admin',
    label: 'Admin',
    subtitle: 'Review, disputes & rules',
    icon: ShieldAlert,
  },
];

export default function AuthPage() {
  const navigate = useNavigate();
  const user = useCurrentUser();
  const snapshot = useNestStore((s) => s.snapshot);
  const sendOtp = useNestStore((s) => s.sendOtp);
  const verifyOtp = useNestStore((s) => s.verifyOtp);
  const completeKyc = useNestStore((s) => s.completeKyc);
  const setCurrentUser = useNestStore((s) => s.setCurrentUser);

  const [step, setStep] = useState<'phone' | 'otp' | 'kyc'>(
    user && !user.verified ? 'kyc' : 'phone'
  );
  const [selectedRole, setSelectedRole] = useState<LoginRole>('guest');
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [demoHint, setDemoHint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // KYC fields (FR-02, FR-03, FR-04)
  const [fullName, setFullName] = useState(user?.name || '');
  const [idLast4, setIdLast4] = useState('');
  const [verifiedAttribute, setVerifiedAttribute] = useState<VerifiedGender>('female');
  const [professionalUrl, setProfessionalUrl] = useState('');

  function handleSelectRole(role: LoginRole) {
    setSelectedRole(role);
  }

  function destinationForRole(role: LoginRole): string {
    if (role === 'admin') return '/admin';
    if (role === 'host') return '/host';
    return '/profile';
  }

  async function handleSendOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await sendOtp(phone);
      setDemoHint(res.demoCode);
      setStep('otp');
      toast.success(`OTP sent to ${phone}. (Demo code: ${res.demoCode})`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send OTP');
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const loggedIn = await verifyOtp(phone, otpCode, name, selectedRole);
      setFullName(loggedIn.name);
      if (loggedIn.verified || selectedRole === 'admin') {
        toast.success(`Signed in as ${loggedIn.name} (${selectedRole.toUpperCase()})`);
        navigate(destinationForRole(selectedRole));
      } else {
        toast.success('Phone verified! Complete licensed KYC to unlock booking and hosting.');
        setStep('kyc');
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleCompleteKyc(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await completeKyc({
        fullName,
        idLast4,
        verifiedAttribute,
        professionalProfileUrl: professionalUrl || undefined,
      });
      toast.success('Identity verified via DigiLocker KYC! Only provider reference & last 4 digits stored.');
      navigate(destinationForRole(selectedRole));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'KYC verification failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Helmet>
        <title>Sign In & Identity Verification — BASA</title>
      </Helmet>

      <main className="max-w-5xl mx-auto px-4 md:px-6 py-10 md:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Phone + OTP + KYC Onboarding */}
          <div className="lg:col-span-7 bg-card border border-border rounded-2xl p-6 sm:p-8 shadow-sm">
            {/* Step indicator */}
            <div className="flex items-center gap-2 text-xs font-semibold mb-6">
              <span className={`px-2.5 py-1 rounded-full ${step === 'phone' ? 'bg-primary text-primary-foreground' : 'bg-primary/15 text-primary'}`}>
                1. Role & Phone
              </span>
              <span className="text-muted-foreground">→</span>
              <span className={`px-2.5 py-1 rounded-full ${step === 'otp' ? 'bg-primary text-primary-foreground' : step === 'kyc' ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'}`}>
                2. OTP
              </span>
              <span className="text-muted-foreground">→</span>
              <span className={`px-2.5 py-1 rounded-full ${step === 'kyc' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                3. Licensed KYC
              </span>
            </div>

            {step === 'phone' && (
              <form onSubmit={handleSendOtp} className="space-y-5">
                <div>
                  <h1 className="text-2xl font-bold text-foreground">Sign in to BASA</h1>
                  <p className="text-sm text-muted-foreground mt-1">
                    Choose whether you’re signing in as a Guest, Host, or Admin, then verify with your mobile OTP (FR-01).
                  </p>
                </div>

                {/* Role Selector Cards + Dropdown (Guest / Host / Admin) */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label htmlFor="auth-role-select" className="text-sm font-semibold text-foreground">
                      Select Login Role
                    </label>
                    <select
                      id="auth-role-select"
                      aria-label="Select login role"
                      value={selectedRole}
                      onChange={(e) => handleSelectRole(e.target.value as LoginRole)}
                      className="min-h-[36px] px-3 rounded-lg border border-border bg-background text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
                    >
                      <option value="guest">Guest</option>
                      <option value="host">Host</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-3 gap-2.5">
                    {ROLE_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const active = selectedRole === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => handleSelectRole(opt.id)}
                          className={`p-3 rounded-xl border text-left transition-all min-h-[76px] flex flex-col justify-between ${
                            active
                              ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                              : 'border-border bg-background text-foreground hover:bg-muted/70'
                          }`}
                        >
                          <Icon size={18} className={active ? 'text-primary-foreground' : 'text-primary'} />
                          <div>
                            <p className="text-sm font-bold leading-tight">{opt.label}</p>
                            <p className={`text-[10px] mt-0.5 leading-tight ${active ? 'text-primary-foreground/85' : 'text-muted-foreground'}`}>
                              {opt.subtitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-phone" className="block text-sm font-medium text-foreground mb-1.5">
                    Mobile number
                  </label>
                  <div className="flex items-center gap-2 border border-border rounded-xl px-3.5 bg-background min-h-[48px] focus-within:ring-2 focus-within:ring-primary/30">
                    <Phone size={16} className="text-primary shrink-0" />
                    <input
                      id="auth-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="e.g., +91 9876543210"
                      className="w-full bg-transparent text-sm focus:outline-none tabular-nums"
                    />
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Enter your own 10-digit mobile number to create a fresh {selectedRole} account or sign back in.
                  </p>
                </div>

                <div>
                  <label htmlFor="auth-name" className="block text-sm font-medium text-foreground mb-1.5">
                    Your name <span className="text-xs text-muted-foreground font-normal">(only needed for new accounts)</span>
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Kavya Sharma"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy || phone.trim().length < 10}
                  className="w-full min-h-[48px] rounded-[var(--radius-button)] bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                >
                  {busy
                    ? 'Sending code...'
                    : `Continue as ${selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)} · Send OTP`}
                  <ArrowRight size={16} />
                </button>
              </form>
            )}

            {step === 'otp' && (
              <form onSubmit={handleVerifyOtp} className="space-y-4">
                <div>
                  <h1 className="text-2xl font-bold text-foreground">Enter one-time code</h1>
                  <p className="text-sm text-muted-foreground mt-1">
                    Signing in as <strong className="capitalize text-foreground">{selectedRole}</strong> ({phone}).
                    {demoHint && (
                      <span className="ml-1 text-primary font-semibold">(Demo OTP: {demoHint})</span>
                    )}
                  </p>
                </div>

                <div>
                  <label htmlFor="auth-otp" className="block text-sm font-medium text-foreground mb-1.5">
                    6-digit OTP
                  </label>
                  <input
                    id="auth-otp"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="123456"
                    className="w-full min-h-[52px] px-4 rounded-xl border border-border bg-background text-center text-xl tracking-[0.4em] font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setStep('phone')}
                    className="px-4 min-h-[48px] rounded-[var(--radius-button)] border border-border text-sm font-medium hover:bg-muted"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={busy || otpCode.length !== 6}
                    className="flex-1 min-h-[48px] rounded-[var(--radius-button)] bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-50"
                  >
                    {busy ? 'Verifying...' : `Verify OTP & Sign In as ${selectedRole.charAt(0).toUpperCase() + selectedRole.slice(1)}`}
                  </button>
                </div>
              </form>
            )}

            {step === 'kyc' && (
              <form onSubmit={handleCompleteKyc} className="space-y-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary bg-primary/10 px-2.5 py-1 rounded-full mb-2">
                    <ShieldCheck size={13} /> DigiLocker / Licensed KYC (FR-02 & FR-03)
                  </span>
                  <h1 className="text-2xl font-bold text-foreground">Verify your identity</h1>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    {en.trust.kycPrivacyNote}
                  </p>
                </div>

                <div>
                  <label htmlFor="kyc-name" className="block text-sm font-medium text-foreground mb-1.5">
                    Legal name (from ID)
                  </label>
                  <input
                    id="kyc-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="As shown on Aadhaar / DigiLocker"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-border bg-background text-sm"
                  />
                </div>

                <div>
                  <label htmlFor="kyc-last4" className="block text-sm font-medium text-foreground mb-1.5">
                    Last 4 digits of ID (never enter full ID number)
                  </label>
                  <input
                    id="kyc-last4"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={idLast4}
                    onChange={(e) => setIdLast4(e.target.value.replace(/\D/g, ''))}
                    placeholder="e.g., 4821"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-border bg-background text-sm tabular-nums"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">
                    Verified gender / attribute from ID <span className="text-xs text-accent font-normal">(locked after KYC — FR-03)</span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {([
                      { id: 'female', label: 'Female' },
                      { id: 'male', label: 'Male' },
                      { id: 'non_binary', label: 'Non-binary' },
                    ] as const).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setVerifiedAttribute(opt.id)}
                        className={`min-h-[44px] rounded-xl border text-sm font-medium transition-colors ${
                          verifiedAttribute === opt.id
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-border bg-background text-foreground hover:bg-muted'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label htmlFor="kyc-prof" className="block text-sm font-medium text-foreground mb-1.5 flex items-center gap-1.5">
                    <Briefcase size={14} className="text-primary" />
                    Optional professional profile link (+10 trust score — FR-04)
                  </label>
                  <input
                    id="kyc-prof"
                    type="url"
                    value={professionalUrl}
                    onChange={(e) => setProfessionalUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/your-profile"
                    className="w-full min-h-[44px] px-3.5 rounded-xl border border-border bg-background text-sm"
                  />
                </div>

                <div className="flex items-start gap-2 rounded-xl bg-muted/70 p-3 text-xs text-muted-foreground">
                  <Lock size={14} className="text-primary shrink-0 mt-0.5" />
                  <span>
                    Once verified, your gender attribute is stored as a protected read-only field used strictly to enforce women-only and men-only safety rules.
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={busy || idLast4.length !== 4 || !fullName.trim()}
                  className="w-full min-h-[48px] rounded-[var(--radius-button)] bg-primary text-primary-foreground text-sm font-semibold hover:bg-primary/90 disabled:opacity-50"
                >
                  {busy ? 'Completing DigiLocker KYC...' : 'Complete KYC Verification'}
                </button>
              </form>
            )}
          </div>

          {/* Right: Quick Demo Personas for testing every role */}
          <div className="lg:col-span-5 bg-card border border-border rounded-2xl p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Users size={18} className="text-primary" />
              <h2 className="text-base font-bold text-foreground">Quick Role Switcher (Demo)</h2>
            </div>
            <p className="text-xs text-muted-foreground mb-4 leading-relaxed">
              Test every PRD role and audience-rule constraint immediately — notice how Unverified, Female, and Male accounts see different stays!
            </p>

            <div className="space-y-2">
              {snapshot?.users.map((u) => {
                const isCurrent = user?.id === u.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={async () => {
                      await setCurrentUser(u.id);
                      toast.success(`Switched to ${u.name}`);
                      if (u.roles.includes('admin')) navigate('/admin');
                      else if (u.roles.includes('verifier')) navigate('/verifier');
                      else if (u.roles.includes('approver') && !u.roles.includes('guest')) navigate('/approver');
                      else if (u.roles.includes('host') && u.id === 'u-host') navigate('/host');
                      else navigate('/profile');
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-colors min-h-[44px] flex items-center justify-between gap-2 ${
                      isCurrent
                        ? 'border-primary bg-primary/10'
                        : 'border-border hover:bg-muted/60'
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                        {u.name}
                        {u.verified && <CheckCircle2 size={13} className="text-primary" />}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        Roles: {u.roles.join(', ')} ·{' '}
                        {u.verified ? `KYC ${u.verifiedAttribute} (••••${u.kycLast4})` : 'Unverified'}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-primary shrink-0">
                      {isCurrent ? 'Active' : 'Use →'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
