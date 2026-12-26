import AdminClinicalManager from '@/components/admin-clinical-manager';
import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { QueryClient, QueryClientProvider, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, Route, Switch, useLocation, useParams, Router as WouterRouter } from 'wouter';
import {
  Activity, ArrowDownRight, ArrowLeft, ArrowRight, BadgeCheck, BookOpen, Check, ChevronDown, ChevronRight,
  CircleAlert, CalendarDays, ClipboardCheck, Clock3, HeartHandshake, History, Info, Leaf, LockKeyhole, LogIn, MapPin,
  LogOut, Menu, Pill, Plus, Settings, Shield, ShieldCheck, Stethoscope, UserRound, Users, X,
} from 'lucide-react';
import {
  getGetAnalyticsApiAdminAnalyticsGetQueryKey as getGetAdminAnalyticsQueryKey, getGetPharmacyMedicinesApiPharmacyMedicinesGetQueryKey as getGetPharmacyMedicinesQueryKey, getGetConsultationApiConsultationsConsultationIdGetQueryKey, getGetConsultationsApiConsultationsGetQueryKey,
  getGetCurrentUserApiAuthMeGetQueryKey, getGetDoctorProfileQueryKey, getGetPatientDoctorRequestsApiPatientDoctorRequestsGetQueryKey as getGetPatientDoctorRequestsQueryKey, getGetDoctorPatientsApiDoctorPatientsGetQueryKey as getGetDoctorPatientsQueryKey, getGetEmergencyAlertsQueryKey, getGetInventoryApiPharmacyInventoryGetQueryKey as getGetInventoryQueryKey,
  getGetKnowledgeBaseApiAdminKnowledgeGetQueryKey as getGetKnowledgeBaseQueryKey, getGetModelMetricsApiAdminModelGetQueryKey as getGetModelMetricsQueryKey, getGetPharmacistsQueryKey, getGetDoctorsQueryKey,
  getGetPharmacyProfileApiPharmacyProfileGetQueryKey as getGetPharmacyProfileQueryKey, getGetDoctorApplicationHistoryQueryKey, getGetPrescriptionsApiPharmacyPrescriptionsGetQueryKey as getGetPrescriptionChecksQueryKey, getGetStockMovementsApiPharmacyInventoryItemIdMovementsGetQueryKey as getGetStockMovementsQueryKey,
  getGetSymptomsApiSymptomsGetQueryKey, getHealthCheckApiHealthzGetQueryKey, useChangeAdminPasswordApiAuthChangePasswordPost as useChangeAdminPassword, useInteractionsApiInteractionsCheckPost as useCheckInteractions, useDiagnoseApiConsultationsDiagnosePost as useDiagnoseSymptoms,
  useGetAnalyticsApiAdminAnalyticsGet as useGetAdminAnalytics, useAdminGetMedicinesApiAdminMedicinesGet as useGetAdminMedicines, getAdminGetMedicinesApiAdminMedicinesGetQueryKey as getGetAdminMedicinesQueryKey, useGetConsultationApiConsultationsConsultationIdGet as useGetConsultation, useGetConsultationsApiConsultationsGet, useGetCurrentUserApiAuthMeGet, useGetDoctorProfile, useGetPatientDoctorRequestsApiPatientDoctorRequestsGet as useGetPatientDoctorRequests, useRespondToDoctorRequestApiPatientDoctorRequestsAssignmentIdRespondPost as useRespondToDoctorRequest, useRevokeDoctorConnectionApiPatientDoctorRequestsAssignmentIdRevokePost as useRevokeDoctorConnection, useGetDoctorPatients, useGetDoctorPatientHistory, useGetDoctorCareRecommendations, useCreateDoctorCareRecommendation, useGetPatientCareRecommendationsApiPatientRecommendationsGet as useGetPatientCareRecommendations, useAcknowledgePatientCareRecommendationApiPatientRecommendationsRecommendationIdReadPatch as useAcknowledgePatientCareRecommendation, useRequestPatientConnection, getGetDoctorPatientHistoryQueryKey, getGetDoctorCareRecommendationsQueryKey, getGetPatientCareRecommendationsApiPatientRecommendationsGetQueryKey as getGetPatientCareRecommendationsQueryKey, getGetPatientReferralsApiPatientReferralsGetQueryKey as getGetPatientReferralsQueryKey, getGetPatientIssuedPrescriptionsApiPatientPrescriptionsGetQueryKey as getGetPatientIssuedPrescriptionsQueryKey, getGetDoctorIssuedPrescriptionsApiDoctorPatientsPatientUserIdPrescriptionsGetQueryKey as getGetDoctorIssuedPrescriptionsQueryKey, getGetDoctorReferralsQueryKey as getGetDoctorPatientReferralsQueryKey, getGetDoctorReferralQueryKey as getGetDoctorPatientReferralQueryKey, getGetDoctorReferralHistoryQueryKey as getGetDoctorPatientReferralHistoryQueryKey, useGetPatientReferralsApiPatientReferralsGet as useGetPatientReferrals, useGetPatientIssuedPrescriptionsApiPatientPrescriptionsGet as useGetPatientIssuedPrescriptions, useGetDoctorIssuedPrescriptionsApiDoctorPatientsPatientUserIdPrescriptionsGet as useGetDoctorIssuedPrescriptions, useIssueDoctorPrescription, useGetDoctorReferrals as useGetDoctorPatientReferrals, useCreateDoctorReferral as useCreateDoctorPatientReferral, useGetDoctorReferral as useGetDoctorPatientReferral, useUpdateDoctorReferralStatus as useUpdateDoctorPatientReferralStatus, useGetDoctorReferralHistory as useGetDoctorPatientReferralHistory, useGetDoctorClinicalNotes, useCreateDoctorClinicalNote, useUpdateDoctorClinicalNote, useCompleteDoctorClinicalNote, useShareDoctorClinicalNote as useShareDoctorClinicalNoteApiDoctorClinicalNotesNoteIdSharePost, useGetPatientSharedClinicalNotesApiPatientSharedClinicalNotesGet, getGetDoctorClinicalNotesQueryKey, getGetPatientSharedClinicalNotesApiPatientSharedClinicalNotesGetQueryKey,
  getAdminGetEmergencyAlertsApiAdminAlertsGetQueryKey, useAdminGetEmergencyAlertsApiAdminAlertsGet,
  getAdminGetEmergencyPatientHistoryApiAdminAlertsAlertIdPatientHistoryGetQueryKey as getAdminGetEmergencyPatientHistoryQueryKey, useAdminGetEmergencyPatientHistoryApiAdminAlertsAlertIdPatientHistoryGet as useAdminGetEmergencyPatientHistory,
  useGetEmergencyAlerts, useGetInventoryApiPharmacyInventoryGet as useGetInventory, useGetKnowledgeBaseApiAdminKnowledgeGet as useGetKnowledgeBase, useGetModelMetricsApiAdminModelGet as useGetModelMetrics,
  useGetPharmacists, useGetDoctors, useGetDoctorApplicationHistory, useGetPharmacyMedicinesApiPharmacyMedicinesGet as useGetPharmacyMedicines, useGetPharmacyProfileApiPharmacyProfileGet as useGetPharmacyProfile, useGetPrescriptionsApiPharmacyPrescriptionsGet as useGetPrescriptionChecks, useGetStockMovementsApiPharmacyInventoryItemIdMovementsGet as useGetStockMovements,
  useGetSymptomsApiSymptomsGet, useHealthCheckApiHealthzGet, useLoginApiAuthLoginPost as useLoginUser, useParseSymptomTextApiSymptomsParsePost as useParseSymptoms, useRegisterApiAuthRegisterPost as useRegisterUser, useUpdateDoctorProfile,
  useGetPatientDoctorDirectoryApiPatientDoctorsGet,
  useGetPatientAppointmentsApiPatientAppointmentsGet,
  useCreatePatientAppointmentApiPatientAppointmentsPost,
  useCancelPatientAppointmentApiPatientAppointmentsAppointmentIdCancelPost,
  useGetDoctorAppointments as useGetDoctorAppointmentsApiDoctorAppointmentsGet,
  useRespondToAppointment as useRespondToAppointmentApiDoctorAppointmentsAppointmentIdRespondPost,
  useProposeAppointmentReschedule as useProposeAppointmentRescheduleApiDoctorAppointmentsAppointmentIdReschedulePost,
  useRespondToRescheduleProposalApiPatientAppointmentsAppointmentIdRescheduleResponsePost,
  getGetPatientDoctorDirectoryApiPatientDoctorsGetQueryKey,
  getGetPatientAppointmentsApiPatientAppointmentsGetQueryKey,
  getGetDoctorAppointmentsQueryKey as getGetDoctorAppointmentsApiDoctorAppointmentsGetQueryKey,
  useSubmitFeedbackApiConsultationsConsultationIdFeedbackPost as useSubmitFeedback, setAuthTokenGetter, customFetch,
  getAdminAcknowledgeEmergencyAlertApiAdminAlertsAlertIdAcknowledgePostMutationOptions,
  getAcknowledgeAlertMutationOptions, getAdminAddMedicineApiAdminMedicinesPostMutationOptions, getAddInventoryApiPharmacyInventoryPostMutationOptions as getAddInventoryItemMutationOptions, getAddKnowledgeApiAdminKnowledgePostMutationOptions as getAddKnowledgeMutationOptions,
  getApprovePharmacistMutationOptions, getRejectPharmacistMutationOptions, getApproveDoctorMutationOptions, getRejectDoctorMutationOptions, getRetrainModelMutationOptions,
  getUpdatePharmacyProfileApiPharmacyProfilePutMutationOptions as getUpdatePharmacyProfileMutationOptions, getUpdateStockApiPharmacyInventoryItemIdStockPostMutationOptions as getUpdateStockMutationOptions, getVerifyPrescriptionApiPharmacyPrescriptionsVerifyPostMutationOptions as getVerifyPrescriptionMutationOptions,
} from '@workspace/api-client-react';
import type { AdminDiseaseMedicineView, AdminMedicineInput, DiagnoseInput, DiagnoseResult, FeedbackInputValue, InventoryInput, KnowledgeInput, PharmacyProfileInput, PrescriptionInput, RegisterInput, StockMovementInput } from '@workspace/api-client-react';
import NotFound from '@/pages/not-found';

const queryClient = new QueryClient();
if (typeof window !== 'undefined') {
  setAuthTokenGetter(() => window.localStorage.getItem('carepath_access_token'));
}

function IconMark({ compact = false }: { compact?: boolean }) {
  return <div className={`brand-mark ${compact ? 'brand-mark-small' : ''}`} aria-hidden="true"><HeartHandshake size={compact ? 18 : 21} strokeWidth={1.8} /></div>;
}

function Button({ children, onClick, type = 'button', variant = 'primary', disabled = false, className = '', testId }: {
  children: ReactNode; onClick?: () => void; type?: 'button' | 'submit'; variant?: 'primary' | 'quiet' | 'outline' | 'danger';
  disabled?: boolean; className?: string; testId: string;
}) {
  return <button type={type} onClick={onClick} disabled={disabled} data-testid={testId} className={`button button-${variant} ${className}`}>
    {children}
  </button>;
}

function LoadingBlock({ label = 'Loading information' }: { label?: string }) {
  return <div className="loading-panel" role="status" aria-label={label} data-testid="status-loading">
    <span className="skeleton skeleton-line" /><span className="skeleton skeleton-line short" /><span className="skeleton skeleton-card" />
  </div>;
}

function ErrorPanel({ retry, message = 'We could not load this information right now.' }: { retry?: () => void; message?: string }) {
  return <div className="notice notice-warm" role="alert" data-testid="status-error"><CircleAlert size={19} />
    <div><strong>Let’s try that again</strong><p>{message}</p>{retry && <button className="text-action" onClick={retry} data-testid="button-retry">Try again</button>}</div>
  </div>;
}

function PageHeading({ eyebrow, title, description, action }: { eyebrow?: string; title: string; description?: string; action?: ReactNode }) {
  return <div className="page-heading fade-up">
    <div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h1 className="brand-serif">{title}</h1>{description && <p>{description}</p>}</div>{action}
  </div>;
}


function AppShell({ children, user }: { children: ReactNode; user?: { full_name?: string | null; username: string; role: string } }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [location] = useLocation();

  // AI Health Community Assistant theme preference: light, dark, or system
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>(() => {
    if (typeof window === 'undefined') return 'system';

    const savedTheme = window.localStorage.getItem('carepath_theme');

    return savedTheme === 'light' ||
      savedTheme === 'dark' ||
      savedTheme === 'system'
      ? savedTheme
      : 'system';
  });

  // Apply the selected theme to the entire website
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const isDark =
        theme === 'dark' ||
        (theme === 'system' && media.matches);

      root.classList.toggle('dark', isDark);
      root.style.colorScheme = isDark ? 'dark' : 'light';
    };

    applyTheme();

    if (theme === 'system') {
      media.addEventListener('change', applyTheme);
    }

    window.localStorage.setItem('carepath_theme', theme);

    return () => {
      media.removeEventListener('change', applyTheme);
    };
  }, [theme]);

  useEffect(() => {
    const handleAdminThemeChange = (event: Event) => {
      const nextTheme = (event as CustomEvent<'light' | 'dark' | 'system'>).detail;

      if (nextTheme === 'light' || nextTheme === 'dark' || nextTheme === 'system') {
        setTheme(nextTheme);
      }
    };

    window.addEventListener('admin-theme-change', handleAdminThemeChange);
    return () => window.removeEventListener('admin-theme-change', handleAdminThemeChange);
  }, []);

  const primaryLinks = [
    { href: '/', label: 'Check symptoms', icon: Stethoscope },
    { href: '/history', label: 'My visits', icon: History },
    ...(user?.role === 'patient' ? [{ href: '/appointments', label: 'Appointments', icon: CalendarDays }] : []),
    { href: '/about', label: 'How it works', icon: BookOpen },
  ];

  const workspaceLink =
    user?.role === 'pharmacist'
      ? { href: '/pharmacy', label: 'Pharmacy workspace', icon: Pill }
      : user?.role === 'admin'
        ? { href: '/admin', label: 'Administration', icon: ShieldCheck }
        : user?.role === 'doctor'
          ? { href: '/doctor', label: 'Doctor workspace', icon: Stethoscope }
          : null;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <Link href="/" className="brand" data-testid="link-home">
            <IconMark />
            <span className="brand-name">
              <span className="brand-line-primary">AI Health</span><span className="brand-line-secondary">Community Assistant</span>
            </span>
          </Link>

          <nav
            className={`main-nav ${menuOpen ? 'nav-open' : ''}`}
            aria-label="Main navigation"
          >
            {primaryLinks.map(item => (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link ${location === item.href ? 'nav-active' : ''}`}
                data-testid={`link-nav-${item.href.slice(1) || 'check'}`}
                onClick={() => setMenuOpen(false)}
              >
                <item.icon size={17} />
                {item.label}
              </Link>
            ))}

            {workspaceLink && (
              <Link
                href={workspaceLink.href}
                className={`nav-link ${location === workspaceLink.href ? 'nav-active' : ''}`}
                data-testid="link-workspace"
              >
                <workspaceLink.icon size={17} />
                {workspaceLink.label}
              </Link>
            )}
          </nav>

          <div className="topbar-actions">
            <label className="theme-control">
              <span className="sr-only">Choose color theme</span>
              <select
                value={theme}
                onChange={event =>
                  setTheme(event.target.value as 'light' | 'dark' | 'system')
                }
                aria-label="Choose color theme"
                data-testid="select-theme"
              >
                <option value="system">System theme</option>
                <option value="light">Light mode</option>
                <option value="dark">Dark mode</option>
              </select>
            </label>

            {user ? (
              <Link
                href="/profile"
                className="user-chip"
                data-testid="link-profile"
              >
                <span className="user-initial">
                  {(user.full_name ?? user.username ?? '?')
                    .slice(0, 1)
                    .toUpperCase()}
                </span>
                <span className="user-chip-name">
                  {user.full_name || user.username}
                </span>
                <ChevronDown size={14} />
              </Link>
            ) : (
              <Link
                href="/login"
                className="login-link"
                data-testid="link-login"
              >
                <LogIn size={16} />
                Sign in
              </Link>
            )}

            <button
              className="menu-toggle"
              aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
              onClick={() => setMenuOpen(!menuOpen)}
              data-testid="button-menu"
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
      </header>

      <main className="main-content">{children}</main>

      <footer className="app-footer">
        <Link href="/" className="footer-brand">
          <IconMark compact />
          <span>AI Health Community Assistant</span>
        </Link>
        <p>Information to help you decide what to do next.</p>
        <Link href="/about" data-testid="link-footer-about">
          About this assistant <ArrowRight size={14} />
        </Link>
      </footer>

      <div className="mobile-safe-note">
        <Shield size={14} />
        For information only, not a diagnosis.
      </div>
    </div>
  );
}


function RootRouter() {
  const currentUser = useGetCurrentUserApiAuthMeGet({ query: { queryKey: getGetCurrentUserApiAuthMeGetQueryKey(), retry: false } });
  const user = currentUser.data;

  return <Switch>
    {/* Admin workspace uses its own full-screen layout. */}
    <Route path="/admin" component={AdminPage} />

    {/* All other pages retain the shared application layout. */}
    <Route>
      <AppShell user={user}>
        <Switch>
          <Route path="/" component={SymptomChecker} />
          <Route path="/login" component={LoginPage} />
          <Route path="/register" component={RegisterPage} />
          <Route path="/results/:id" component={ResultsPage} />
          <Route path="/history" component={HistoryPage} />
          <Route path="/appointments" component={AppointmentsPage} />
          <Route path="/profile" component={ProfilePage} />
          <Route path="/pharmacy" component={PharmacyPage} />
          <Route path="/doctor" component={DoctorPage} />
          <Route path="/about" component={AboutPage} />
          <Route component={NotFound} />
        </Switch>
      </AppShell>
    </Route>
  </Switch>;
}

function SymptomChecker() {
  const [, setLocation] = useLocation();
  const [activeAdminSection, setActiveAdminSection] = useState<'dashboard' | 'clinical' | 'medicines' | 'pharmacists' | 'alerts' | 'knowledge' | 'model' | 'settings'>('dashboard');
  const symptomsQuery = useGetSymptomsApiSymptomsGet(undefined, { query: { queryKey: getGetSymptomsApiSymptomsGetQueryKey(), staleTime: 60_000 } });
  const health = useHealthCheckApiHealthzGet({ query: { queryKey: getHealthCheckApiHealthzGetQueryKey(), staleTime: 60_000, retry: false } });
  const queryClient = useQueryClient();
  const parse = useParseSymptoms();
  const diagnose = useDiagnoseSymptoms();
  const [text, setText] = useState('');
  const [ageYears, setAgeYears] = useState('');
  const [ageGateMessage, setAgeGateMessage] = useState('');
  const [area, setArea] = useState('');
  const [allergies, setAllergies] = useState('');
  const [medications, setMedications] = useState('');
  const [parsed, setParsed] = useState<{ symptoms: { id: string; name: string; category: string; emergency_level: number }[]; unrecognized: string[]; emergency: boolean } | null>(null);
  const [parseError, setParseError] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const onParse = () => {
    if (!text.trim()) return;
    setParseError('');
    parse.mutate({ data: { text: text.trim() } }, {
      onSuccess: result => setParsed(result),
      onError: () => setParseError('We could not prepare your symptom list. You can still continue with your own words.'),
    });
  };
  const onDiagnose = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!text.trim()) return;
    const years = Number(ageYears);
    if (!Number.isFinite(years) || years < 18 || years > 120) {
      setAgeGateMessage('This symptom check is designed for adults aged 18 and over. If you are under 18, please ask a trusted adult or health professional for help.');
      return;
    }
    setAgeGateMessage('');
    const payload: DiagnoseInput = {
      text: text.trim(),
      age_years: years,
      age_group: years >= 65 ? 'elderly' : 'adult',
      area: area.trim() || undefined,
      allergies: allergies.split(',').map(value => value.trim()).filter(Boolean),
      current_medications: medications.split(',').map(value => value.trim()).filter(Boolean),
    };
    diagnose.mutate({ data: payload }, { onSuccess: result => {
      queryClient.invalidateQueries({ queryKey: getGetConsultationsApiConsultationsGetQueryKey() });
      setLocation(`/results/${result.id}`);
    } });
  };
  return <div className="home-grid">
    <section className="checker-column">
      <div className="welcome-copy fade-up">
        <div className="eyebrow"><span className="eyebrow-dot" /> A calm place to start</div>
        <h1 className="brand-serif">Not feeling like<br className="desktop-break" /> yourself?</h1>
        <p className="welcome-subtitle">Tell us what’s going on. We’ll help you think through a sensible next step.</p>
      </div>
      <div className="trust-strip fade-up-delay">
        <span className="trust-icon"><ShieldCheck size={19} /></span>
        <div><strong>Your health details stay yours</strong><span>You can use this without creating an account.</span></div>
        <span className="privacy-pill"><LockKeyhole size={12} /> Private</span>
      </div>
      <form className="checker-card surface fade-up-delay" onSubmit={onDiagnose} data-testid="form-symptom-checker">
        <div className="form-step"><span>01</span><div><h2>What are you experiencing?</h2><p>Use your own words. Include when it started and anything that makes it better or worse.</p></div></div>
        <label className="field-label" htmlFor="symptom-text">Your symptoms</label>
        <textarea id="symptom-text" value={text} onChange={event => setText(event.target.value.slice(0, 500))} rows={5} maxLength={500} placeholder="For example: I have had a headache since yesterday, and feel a little feverish…" data-testid="input-symptoms" required />
        <div className="textarea-meta"><span>Be as specific as feels comfortable.</span><span>{text.length}/500</span></div>
        <div className="quick-fields">
          <div><label className="field-label" htmlFor="age-years">Age <span className="optional-label">adults 18 and over</span></label><input id="age-years" type="number" min={18} max={120} inputMode="numeric" value={ageYears} onChange={event => { const value = event.target.value; setAgeYears(value); setAgeGateMessage(value && (Number(value) < 18 || Number(value) > 120) ? 'This check is available to adults aged 18 and over.' : ''); }} placeholder="Your age in years" data-testid="input-age-years" required /></div>
          <div><label className="field-label" htmlFor="area">Your area <span className="optional-label">optional</span></label><input id="area" value={area} onChange={event => setArea(event.target.value)} placeholder="Town or village" data-testid="input-area" /></div>
        </div>
        <button type="button" className="detail-toggle" onClick={() => setShowDetails(!showDetails)} aria-expanded={showDetails} data-testid="button-health-details">
          <span><Plus size={16} /> Add health details <small>Allergies and medicines can matter</small></span><ChevronDown className={showDetails ? 'rotate-icon' : ''} size={17} />
        </button>
        {showDetails && <div className="details-fields fade-up">
          <div><label className="field-label" htmlFor="allergies">Known allergies <span className="optional-label">comma separated</span></label><input id="allergies" value={allergies} onChange={event => setAllergies(event.target.value)} placeholder="List any known allergies" data-testid="input-allergies" /></div>
          <div><label className="field-label" htmlFor="medications">Medicines you currently take <span className="optional-label">comma separated</span></label><input id="medications" value={medications} onChange={event => setMedications(event.target.value)} placeholder="Include regular medicines" data-testid="input-medications" /></div>
        </div>}
        <div className="form-actions">
          <Button type="submit" disabled={!text.trim() || Number(ageYears) < 18 || diagnose.isPending} testId="button-get-guidance" className="submit-guidance">
            {diagnose.isPending ? 'Putting your information together…' : 'Help me think it through'} <ArrowRight size={18} />
          </Button>
          <button type="button" className="text-action parse-action" onClick={onParse} disabled={!text.trim() || parse.isPending} data-testid="button-review-symptoms">
            {parse.isPending ? 'Reviewing…' : 'Review symptoms first'} <ChevronRight size={15} />
          </button>
        </div>
        {ageGateMessage && <div className="inline-error" role="alert" data-testid="status-adult-age-gate">{ageGateMessage}</div>}
        {diagnose.isError && <div className="inline-error" role="alert" data-testid="status-diagnose-error">We couldn’t complete the check. Please try once more, or seek help directly if you are worried.</div>}
        {parseError && <div className="inline-error" role="alert" data-testid="status-parse-error">{parseError}</div>}
        {parsed && <div className={`parsed-panel ${parsed.emergency ? 'parsed-alert' : ''}`} data-testid="content-parsed-symptoms">
          <div className="parsed-title">{parsed.emergency ? <CircleAlert size={17} /> : <Check size={17} />}{parsed.emergency ? 'Some details may need urgent attention' : 'Here’s what we understood'}</div>
          {parsed.symptoms.length ? <div className="symptom-pills">{parsed.symptoms.map(symptom => <span className="symptom-pill" key={symptom.id}>{symptom.name}</span>)}</div> : <p>No matching terms were identified yet. Your own description will still be included.</p>}
          {parsed.unrecognized.length > 0 && <p className="unrecognized-copy">Not matched: {parsed.unrecognized.join(', ')}</p>}
          {parsed.emergency && <p>If symptoms feel severe or life-threatening, seek local emergency help now. Do not wait for this tool.</p>}
        </div>}
        {symptomsQuery.isError && <div className="small-muted" data-testid="status-symptoms-unavailable">The symptom reference list is unavailable; you can still describe symptoms in your own words.</div>}
      </form>
      <div className="disclaimer-inline"><Info size={15} /> AI Health Community Assistant shares general health information, not a diagnosis or substitute for a health professional.</div>
    </section>
    <aside className="home-aside">
      <div className="aside-art" aria-hidden="true">
        <div className="sun-disc" /><div className="art-line art-line-one" /><div className="art-line art-line-two" />
        <div className="leaf-orbit"><Leaf size={42} strokeWidth={1.2} /></div>
        <div className="art-caption">A little clarity<br />for the next step.</div>
      </div>
      <div className="aside-card surface">
        <div className="aside-card-head"><span className="small-icon"><Activity size={17} /></span><div><strong>Here when you need a starting point</strong><p>A few thoughtful questions can make your next conversation easier.</p></div></div>
        <div className="aside-divider" />
        <div className="how-row"><span className="step-index">1</span><p>Describe what you notice</p></div>
        <div className="how-row"><span className="step-index">2</span><p>Review possible explanations</p></div>
        <div className="how-row"><span className="step-index">3</span><p>Choose a safe next step</p></div>
        <Link href="/about" className="aside-link" data-testid="link-how-it-works">How this assistant works <ArrowRight size={15} /></Link>
      </div>
      <div className="service-status" data-testid="status-service">
        <span className={`status-dot ${health.isError ? 'status-dot-muted' : ''}`} />
        <span>{health.data?.status === 'ok' ? 'Information service ready' : health.isLoading ? 'Checking service' : health.isError ? 'Service status unavailable' : 'Information service'}</span>
      </div>
    </aside>
  </div>;
}

function LoginPage() {
  const [, setLocation] = useLocation();
  const [activeAdminSection, setActiveAdminSection] = useState<'dashboard' | 'clinical' | 'medicines' | 'pharmacists' | 'alerts' | 'knowledge' | 'model' | 'settings'>('dashboard');
  const queryClient = useQueryClient();
  const login = useLoginUser();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError('');
    login.mutate({ data: { username: username.trim(), password } }, {
      onSuccess: auth => {
        window.localStorage.setItem('carepath_access_token', auth.access_token);
        queryClient.setQueryData(getGetCurrentUserApiAuthMeGetQueryKey(), auth.user);
        setLocation(auth.user.role === 'pharmacist' ? '/pharmacy' : auth.user.role === 'admin' ? '/admin' : auth.user.role === 'doctor' ? '/doctor' : '/');
      },
      onError: () => setError('Those details could not be confirmed. Check them and try again.'),
    });
  };
  return <div className="auth-layout">
    <section className="auth-story"><div className="auth-story-inner"><div className="auth-kicker"><IconMark /> A steadier next step</div><h1 className="brand-serif">Health questions<br />can feel heavy.<br /><em>You don’t have<br />to start alone.</em></h1><p>AI Health Community Assistant helps you organize what you’re noticing and understand where to turn next.</p><div className="auth-story-note"><ShieldCheck size={18} /><span>Designed to inform, never to replace a health professional.</span></div></div></section>
    <section className="auth-form-wrap"><div className="auth-form-card surface">
      <Link href="/" className="back-link" data-testid="link-back-home"><ArrowLeft size={15} /> Back to symptom check</Link>
      <div className="eyebrow">Welcome back</div><h2 className="brand-serif">Sign in to AI Health Community Assistant</h2><p className="auth-intro">Your past visits and saved details will be here.</p>
      <form onSubmit={submit} className="stack-form" data-testid="form-login">
        <div><label className="field-label" htmlFor="username">Username</label><input id="username" autoComplete="username" value={username} onChange={event => setUsername(event.target.value)} required data-testid="input-username" /></div>
        <div><label className="field-label" htmlFor="password">Password</label><input id="password" type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required data-testid="input-password" /></div>
        {error && <div className="inline-error" role="alert" data-testid="status-login-error">{error}</div>}
        <Button type="submit" disabled={login.isPending} testId="button-sign-in" className="full-width">{login.isPending ? 'Signing you in…' : 'Sign in'} <ArrowRight size={17} /></Button>
      </form>
      <div className="auth-switch">New to AI Health Community Assistant? <Link href="/register" data-testid="link-register">Create an account</Link></div>
      <p className="auth-footnote"><LockKeyhole size={13} /> Your sign-in is handled securely.</p>
    </div></section>
  </div>;
}

function RegisterPage() {
  const [, setLocation] = useLocation();
  const [activeAdminSection, setActiveAdminSection] = useState<'dashboard' | 'clinical' | 'medicines' | 'pharmacists' | 'alerts' | 'knowledge' | 'model' | 'settings'>('dashboard');
  const queryClient = useQueryClient();
  const register = useRegisterUser();
  const [role, setRole] = useState<'patient' | 'pharmacist' | 'doctor'>('patient');
  const [fields, setFields] = useState({ username: '', password: '', full_name: '', area: '', phone: '', pharmacy_name: '', license_number: '', medical_license_number: '', specialty: '' });
  const [error, setError] = useState('');
  const update = (key: keyof typeof fields, value: string) => setFields(current => ({ ...current, [key]: value }));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); setError('');
    const payload: RegisterInput = { username: fields.username.trim(), password: fields.password, full_name: fields.full_name.trim() || undefined, role, area: fields.area.trim() || undefined, phone: fields.phone.trim() || undefined,
      ...(role === 'pharmacist' ? { pharmacy_name: fields.pharmacy_name.trim(), license_number: fields.license_number.trim() } : {}),
      ...(role === 'doctor' ? { medical_license_number: fields.medical_license_number.trim(), specialty: fields.specialty.trim() } : {}) };
    register.mutate({ data: payload }, { onSuccess: auth => {
      window.localStorage.setItem('carepath_access_token', auth.access_token);
      queryClient.setQueryData(getGetCurrentUserApiAuthMeGetQueryKey(), auth.user);
      setLocation(auth.user.role === 'pharmacist' ? '/pharmacy' : auth.user.role === 'doctor' ? '/doctor' : '/');
    }, onError: (error) => setError(error instanceof Error ? error.message : 'Registration failed. Please check your information and try again.') });
  };
  return <div className="auth-layout">
    <section className="auth-story"><div className="auth-story-inner"><div className="auth-kicker"><IconMark /> AI Health Community Assistant community</div><h1 className="brand-serif">A more useful<br />health conversation<br /><em>starts here.</em></h1><p>Create a patient account or apply to support your community as a pharmacist or doctor.</p><div className="auth-story-note"><HeartHandshake size={18} /><span>Built for real-life questions, with local care in mind.</span></div></div></section>
    <section className="auth-form-wrap"><div className="auth-form-card surface register-card">
      <Link href="/" className="back-link" data-testid="link-back-home"><ArrowLeft size={15} /> Back to symptom check</Link>
      <div className="eyebrow">Join the community</div><h2 className="brand-serif">Create an account</h2><p className="auth-intro">A patient account lets you revisit your consultation history.</p>
      <div className="role-switch" role="group" aria-label="Account type" data-testid="control-account-role">
        <button type="button" className={role === 'patient' ? 'role-selected' : ''} onClick={() => setRole('patient')} data-testid="button-role-patient"><UserRound size={16} /> Patient</button>
        <button type="button" className={role === 'pharmacist' ? 'role-selected' : ''} onClick={() => setRole('pharmacist')} data-testid="button-role-pharmacist"><Pill size={16} /> Pharmacist</button>
        <button type="button" className={role === 'doctor' ? 'role-selected' : ''} onClick={() => setRole('doctor')} data-testid="button-role-doctor"><Stethoscope size={16} /> Doctor</button>
      </div>
      <form onSubmit={submit} className="stack-form" data-testid="form-register">
        <div><label className="field-label" htmlFor="full-name">Full name <span className="optional-label">optional</span></label><input id="full-name" value={fields.full_name} onChange={event => update('full_name', event.target.value)} data-testid="input-full-name" /></div>
        <div><label className="field-label" htmlFor="reg-username">Username</label><input id="reg-username" value={fields.username} onChange={event => update('username', event.target.value)} minLength={3} maxLength={40} autoComplete="username" required data-testid="input-register-username" /></div>
        <div><label className="field-label" htmlFor="reg-password">Password</label><input id="reg-password" type="password" value={fields.password} onChange={event => update('password', event.target.value)} minLength={8} autoComplete="new-password" required data-testid="input-register-password" /><span className="field-hint">At least 8 characters.</span></div>
        <div><label className="field-label" htmlFor="reg-area">Community or area</label><input id="reg-area" value={fields.area} onChange={event => update('area', event.target.value)} required={role !== 'patient'} data-testid="input-register-area" /></div>
        {role === 'pharmacist' && <div className="pharmacist-fields fade-up">
          <div className="review-explainer"><Info size={16} /><p>Pharmacist access needs review before the workspace is available. Please enter your professional details.</p></div>
          <div><label className="field-label" htmlFor="pharmacy-name">Pharmacy name</label><input id="pharmacy-name" value={fields.pharmacy_name} onChange={event => update('pharmacy_name', event.target.value)} required data-testid="input-pharmacy-name" /></div>
          <div><label className="field-label" htmlFor="license-number">License number</label><input id="license-number" value={fields.license_number} onChange={event => update('license_number', event.target.value)} required data-testid="input-license-number" /></div>
          <div><label className="field-label" htmlFor="phone">Contact phone</label><input id="phone" type="tel" value={fields.phone} onChange={event => update('phone', event.target.value)} required data-testid="input-register-phone" /></div>
        </div>}
        {role === 'doctor' && <div className="pharmacist-fields fade-up">
          <div className="review-explainer"><Info size={16} /><p>Doctor accounts require administrator verification before clinical workspace access is granted. Enter your professional details.</p></div>
          <div><label className="field-label" htmlFor="doctor-license">Medical license number</label><input id="doctor-license" value={fields.medical_license_number} onChange={event => update('medical_license_number', event.target.value)} required data-testid="input-doctor-license" /></div>
          <div><label className="field-label" htmlFor="doctor-specialty">Medical specialty</label><input id="doctor-specialty" value={fields.specialty} onChange={event => update('specialty', event.target.value)} required data-testid="input-doctor-specialty" /></div>
          <div><label className="field-label" htmlFor="doctor-phone">Contact phone</label><input id="doctor-phone" type="tel" value={fields.phone} onChange={event => update('phone', event.target.value)} required data-testid="input-doctor-phone" /></div>
        </div>}
        {error && <div className="inline-error" role="alert" data-testid="status-register-error">{error}</div>}
        <Button type="submit" disabled={register.isPending} testId="button-create-account" className="full-width">{register.isPending ? 'Creating your account…' : role === 'patient' ? 'Create patient account' : 'Submit application'} <ArrowRight size={17} /></Button>
      </form>
      <div className="auth-switch">Already have an account? <Link href="/login" data-testid="link-login-from-register">Sign in</Link></div>
    </div></section>
  </div>;
}

function ResultsPage() {
  const params = useParams<{ id: string }>();
  const id = params.id || '';
  const query = useGetConsultation(id, { query: { enabled: !!id, queryKey: getGetConsultationApiConsultationsConsultationIdGetQueryKey(id), retry: false } });
  const feedback = useSubmitFeedback();
  const [feedbackValue, setFeedbackValue] = useState<FeedbackInputValue | null>(null);
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  if (query.isLoading) return <div className="page-wrap narrow"><LoadingBlock label="Loading your guidance" /></div>;
  if (query.isError || !query.data) return <div className="page-wrap narrow"><PageHeading eyebrow="Your visit" title="We can’t find this result" description="It may have expired or the connection may have been interrupted." /><ErrorPanel retry={() => query.refetch()} message="Please try reloading this result, or start a new symptom check." /><Link className="button button-primary" href="/" data-testid="link-new-check">Start a new check <ArrowRight size={17} /></Link></div>;
  const result = query.data;
  const isUrgent = result.emergency.triggered;
  const submitFeedback = (value: FeedbackInputValue) => {
    setFeedbackValue(value);
    feedback.mutate({ consultationId: result.id, data: { value } }, { onSuccess: () => setFeedbackSaved(true) });
  };
  return <div className="page-wrap results-wrap">
    <div className="results-top"><Link href="/" className="back-link" data-testid="link-new-consultation"><ArrowLeft size={15} /> New symptom check</Link><span className="result-time"><Clock3 size={14} /> Information prepared in {result.response_time_ms} ms</span></div>
    {isUrgent && <div className="urgent-banner" role="alert" data-testid="status-emergency"><div className="urgent-icon"><CircleAlert size={24} /></div><div><strong>Please seek urgent help now</strong><p>This information suggests that prompt in-person help may be needed. Call your local emergency number or go to the nearest emergency service. Do not wait for an online result.</p>{result.emergency.number && <p className="emergency-number">Local emergency number: <strong>{result.emergency.number}</strong></p>}</div></div>}
    <PageHeading eyebrow="Your information summary" title={isUrgent ? 'Your safety comes first' : 'A few possibilities to consider'} description="These are possible explanations, not a diagnosis. A health professional can assess what is happening." />
    {result.low_confidence && <div className="notice notice-warm" data-testid="status-low-confidence"><Info size={19} /><div><strong>There isn’t enough information to be confident</strong><p>These possibilities may not fit your situation. Consider speaking with a health professional, especially if symptoms persist or worsen.</p></div></div>}
    {result.diagnoses.length > 0 && <section className="result-section">
      <div className="section-title"><span className="section-symbol"><Activity size={18} /></span><div><h2>Possible explanations</h2><p>Shown as estimates, not certainty.</p></div></div>
      <div className="diagnosis-list">{result.diagnoses.map((diagnosis, index) => <article className="diagnosis-card surface" key={`${diagnosis.disease}-${index}`} data-testid={`card-diagnosis-${index}`}>
        <div className="diagnosis-heading"><div><span className="possibility-label">{index === 0 ? 'Most likely possibility' : `Possibility ${index + 1}`}</span><h3>{diagnosis.disease}</h3></div><div className="probability"><strong>{Math.round(diagnosis.probability * (diagnosis.probability <= 1 ? 100 : 1))}%</strong><span>estimate</span></div></div>
        <p>{diagnosis.description}</p>
        <div className="diagnosis-meta">{diagnosis.requires_doctor && <span className="meta-tag"><Stethoscope size={14} /> Consider a health professional</span>}{diagnosis.severity > 0 && <span className="meta-tag">Severity indicator: {diagnosis.severity}</span>}</div>
        {diagnosis.home_care_advice && <div className="home-care"><span>At-home care information</span><p>{diagnosis.home_care_advice}</p></div>}
      </article>)}</div>
    </section>}
    {result.advice && <div className="advice-card"><div className="advice-heading"><span><HeartHandshake size={18} /></span><div><h2>What you can do next</h2><p>Use your judgment and seek care if you are concerned.</p></div></div><p>{result.advice}</p></div>}
    {result.safety_notes.length > 0 && <section className="result-section safety-section"><div className="section-title"><span className="section-symbol safety-symbol"><ShieldCheck size={18} /></span><div><h2>Keep an eye on your safety</h2><p>Seek urgent care if you feel seriously unwell.</p></div></div><ul className="safety-list">{result.safety_notes.map((note, index) => <li key={`${index}-${note}`} data-testid={`text-safety-note-${index}`}><Check size={16} />{note}</li>)}</ul></section>}
    {result.medicines.length > 0 && <section className="result-section">
      <div className="section-title"><span className="section-symbol"><Pill size={18} /></span><div><h2>Medicine information</h2><p>Discuss medicines with a pharmacist or clinician before use.</p></div></div>
      <div className="medicine-list">{result.medicines.map((medicine, index) => <details className="medicine-card surface" key={`${medicine.name}-${index}`} data-testid={`card-medicine-${index}`}><summary><div><strong>{medicine.name}</strong><span>{medicine.form} | Evidence: {medicine.evidence_level}</span></div><ChevronDown size={17} /></summary><div className="medicine-details"><p><strong>Dosage information</strong>{medicine.dosage}</p><p><strong>How it is used</strong>{medicine.usage}</p><p><strong>Precautions</strong>{medicine.precautions}</p>{medicine.side_effects.length > 0 && <p><strong>Possible side effects</strong>{medicine.side_effects.join(', ')}</p>}</div></details>)}</div>
    </section>}
    {result.interactions.length > 0 && <section className="result-section"><div className="section-title"><span className="section-symbol warning-symbol"><CircleAlert size={18} /></span><div><h2>Medicine interactions to note</h2><p>Confirm these with a pharmacist or clinician.</p></div></div><div className="interaction-list">{result.interactions.map((interaction, index) => <article className="interaction-card" key={`${interaction.a}-${interaction.b}-${index}`} data-testid={`card-interaction-${index}`}><strong>{interaction.a} + {interaction.b}</strong><span className="interaction-severity">{interaction.severity} interaction</span><p>{interaction.description}</p><p><strong>What to do:</strong> {interaction.management}</p></article>)}</div></section>}
    {result.nearby_pharmacies.length > 0 && <section className="result-section"><div className="section-title"><span className="section-symbol"><MapPin size={18} /></span><div><h2>Nearby pharmacy information</h2><p>Contact directly to confirm opening hours and availability.</p></div></div><div className="pharmacy-list">{result.nearby_pharmacies.map((pharmacy, index) => <article className="pharmacy-card surface" key={`${pharmacy.name}-${index}`} data-testid={`card-nearby-pharmacy-${index}`}><strong>{pharmacy.name}</strong><span><MapPin size={14} />{pharmacy.area}</span><a href={`tel:${pharmacy.phone}`} data-testid={`link-pharmacy-phone-${index}`}>{pharmacy.phone}</a></article>)}</div></section>}
    {result.explanation && <details className="explanation-details"><summary>How this information was prepared <ChevronDown size={16} /></summary><p>{result.explanation}</p><p className="small-muted">Automated language support used: {result.llm_used ? 'Yes' : 'No'}.</p></details>}
    <div className="result-disclaimer"><ShieldCheck size={17} /><p>{result.disclaimer || 'This information is educational and does not replace professional medical advice.'}</p></div>
    <section className="feedback-card surface" data-testid="content-feedback"><div><strong>Was this information useful?</strong><p>Your feedback helps us evaluate this prototype.</p></div><div className="feedback-actions">
      {(['helpful', 'not_helpful', 'skip'] as FeedbackInputValue[]).map(value => <button key={value} onClick={() => submitFeedback(value)} disabled={feedback.isPending || feedbackSaved} className={feedbackValue === value ? 'feedback-selected' : ''} data-testid={`button-feedback-${value}`}>{value === 'helpful' ? 'Yes, helpful' : value === 'not_helpful' ? 'Not really' : 'Skip'}</button>)}
    </div>{feedbackSaved && <span className="feedback-confirm" role="status" data-testid="status-feedback-saved"><Check size={14} /> Thank you. Your response was recorded.</span>}{feedback.isError && <span className="feedback-confirm error-copy" role="alert">We could not save your response.</span>}</section>
  </div>;
}

function AppointmentsPage() {
  const queryClient = useQueryClient();
  const doctors = useGetPatientDoctorDirectoryApiPatientDoctorsGet({
    query: { queryKey: getGetPatientDoctorDirectoryApiPatientDoctorsGetQueryKey(), retry: false }
  });
  const appointments = useGetPatientAppointmentsApiPatientAppointmentsGet({
    query: { queryKey: getGetPatientAppointmentsApiPatientAppointmentsGetQueryKey(), retry: false }
  });

  const createAppointment = useCreatePatientAppointmentApiPatientAppointmentsPost();
  const cancelAppointment = useCancelPatientAppointmentApiPatientAppointmentsAppointmentIdCancelPost();
  const respondReschedule = useRespondToRescheduleProposalApiPatientAppointmentsAppointmentIdRescheduleResponsePost();

  const [doctorId, setDoctorId] = useState('');
  const [startAt, setStartAt] = useState('');
  const [reason, setReason] = useState('');
  const [formMessage, setFormMessage] = useState('');

  const localDateTime = () => {
    const now = new Date();
    const offset = now.getTimezoneOffset() * 60000;
    return new Date(now.getTime() - offset).toISOString().slice(0, 16);
  };

  const submitAppointment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormMessage('');

    if (!doctorId || !startAt) {
      setFormMessage('Please select a doctor and appointment date and time.');
      return;
    }
    if (new Date(startAt).getTime() <= Date.now()) {
      setFormMessage('Please choose a future date and time.');
      return;
    }

    createAppointment.mutate({
      data: {
        doctor_profile_id: doctorId,
        start_at: new Date(startAt).toISOString(),
        reason: reason.trim()
      }
    }, {
      onSuccess: () => {
        setDoctorId('');
        setStartAt('');
        setReason('');
        setFormMessage('Your appointment request has been sent.');
        queryClient.invalidateQueries({ queryKey: getGetPatientAppointmentsApiPatientAppointmentsGetQueryKey() });
      },
      onError: () => setFormMessage('We could not submit your request. Please check the details and try again.')
    });
  };

  const cancel = (appointmentId: string) => {
    if (!window.confirm('Cancel this appointment request?')) return;
    cancelAppointment.mutate({ appointmentId }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetPatientAppointmentsApiPatientAppointmentsGetQueryKey() })
    });
  };

  const answerReschedule = (appointmentId: string, action: 'accept' | 'decline') => {
    respondReschedule.mutate({ appointmentId, data: { action } }, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetPatientAppointmentsApiPatientAppointmentsGetQueryKey() })
    });
  };

  const doctorList = doctors.data ?? [];
  const appointmentList = appointments.data ?? [];

  const formatDate = (value: string) => new Date(value).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  const statusLabel = (status: string) => ({
    pending: 'Awaiting doctor',
    confirmed: 'Confirmed',
    reschedule_pending: 'Reschedule proposed',
    declined: 'Declined',
    cancelled: 'Cancelled',
    completed: 'Completed'
  }[status] ?? status);

  return <div className="page-wrap">
    <PageHeading
      eyebrow="Your care, connected"
      title="Appointments"
      description="Find a doctor, request a visit, and keep track of your appointment updates."
    />

    <section className="dashboard-section">
      <div className="dashboard-section-heading">
        <div><div className="eyebrow">Find care</div><h2>Available doctors</h2></div>
      </div>

      {doctors.isLoading && <LoadingBlock label="Loading doctors" />}
      {doctors.isError && <ErrorPanel retry={() => doctors.refetch()} message="The doctor directory could not be loaded." />}
      {!doctors.isLoading && !doctors.isError && doctorList.length === 0 &&
        <div className="notice notice-soft"><Info size={18} /><p>No approved doctors are available in the directory right now. Please check again later.</p></div>}

      {doctorList.length > 0 && <div className="history-list">
        {doctorList.map(doctor => <article className="history-card surface" key={doctor.id}>
          <div className="history-status"><Stethoscope size={19} /></div>
          <div className="history-main">
            <strong>{doctor.name}</strong>
            <span>{doctor.specialty}</span>
            <span><MapPin size={12} /> {doctor.area}</span>
          </div>
          <button type="button" className="button button-outline" onClick={() => setDoctorId(doctor.id)} data-testid={`button-select-doctor-${doctor.id}`}>
            Select
          </button>
        </article>)}
      </div>}
    </section>

    <section className="dashboard-section">
      <div className="dashboard-section-heading">
        <div><div className="eyebrow">Book a visit</div><h2>Request an appointment</h2></div>
      </div>
      <form className="checker-card surface stack-form" onSubmit={submitAppointment} data-testid="form-request-appointment">
        <div>
          <label className="field-label" htmlFor="appointment-doctor">Choose a doctor</label>
          <select id="appointment-doctor" value={doctorId} onChange={event => setDoctorId(event.target.value)} required data-testid="select-appointment-doctor">
            <option value="">Select a doctor</option>
            {doctorList.map(doctor => <option key={doctor.id} value={doctor.id}>{doctor.name} -- {doctor.specialty}</option>)}
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="appointment-date">Preferred date and time</label>
          <input id="appointment-date" type="datetime-local" min={localDateTime()} value={startAt} onChange={event => setStartAt(event.target.value)} required data-testid="input-appointment-date" />
        </div>
        <div>
          <label className="field-label" htmlFor="appointment-reason">Reason for visit <span className="optional-label">optional</span></label>
          <textarea id="appointment-reason" rows={3} maxLength={1000} value={reason} onChange={event => setReason(event.target.value)} placeholder="Briefly describe why you would like to see the doctor." data-testid="input-appointment-reason" />
        </div>
        {formMessage && <div className="notice notice-soft" role="status"><Info size={17} /><p>{formMessage}</p></div>}
        <Button type="submit" disabled={createAppointment.isPending || doctorList.length === 0} testId="button-submit-appointment">
          {createAppointment.isPending ? 'Sending request…' : 'Request appointment'} <CalendarDays size={16} />
        </Button>
      </form>
    </section>

    <section className="dashboard-section patient-appointments-section">
      <div className="dashboard-section-heading">
        <div><div className="eyebrow">Your schedule</div><h2>My appointments</h2></div>
      </div>
      {appointments.isLoading && <LoadingBlock label="Loading your appointments" />}
      {appointments.isError && <ErrorPanel retry={() => appointments.refetch()} message="Your appointments could not be loaded." />}
      {!appointments.isLoading && !appointments.isError && appointmentList.length === 0 &&
        <div className="empty-state surface">
          <div className="empty-icon"><CalendarDays size={22} /></div>
          <h2>No appointments yet</h2>
          <p>Your appointment requests and doctor updates will appear here.</p>
        </div>}
      {appointmentList.length > 0 && <div className="history-list">
        {appointmentList.map(appointment => <article className="history-card surface" key={appointment.id}>
          <div className="history-status"><CalendarDays size={19} /></div>
          <div className="history-main">
            <strong>{appointment.doctor_name}</strong>
            <span>{appointment.specialty}</span>
            <span><Clock3 size={12} /> {formatDate(appointment.start_at)}</span>
            {appointment.reason && <span>Reason: {appointment.reason}</span>}
            <span className="table-status">{statusLabel(appointment.status)}</span>
            {appointment.doctor_response_note && <span>Doctor's note: {appointment.doctor_response_note}</span>}
            {appointment.status === 'reschedule_pending' && appointment.proposed_start_at &&
              <span>Proposed time: {formatDate(appointment.proposed_start_at)}</span>}
            {appointment.status === 'reschedule_pending' && appointment.proposed_start_at &&
              <div className="form-actions">
                <Button onClick={() => answerReschedule(appointment.id, 'accept')} disabled={respondReschedule.isPending} testId={`button-accept-reschedule-${appointment.id}`}>Accept new time <Check size={15} /></Button>
                <Button variant="outline" onClick={() => answerReschedule(appointment.id, 'decline')} disabled={respondReschedule.isPending} testId={`button-decline-reschedule-${appointment.id}`}>Decline <X size={15} /></Button>
              </div>}
            {(appointment.status === 'pending' || appointment.status === 'confirmed') &&
              <div className="form-actions">
                <Button variant="danger" onClick={() => cancel(appointment.id)} disabled={cancelAppointment.isPending} testId={`button-cancel-appointment-${appointment.id}`}>Cancel appointment</Button>
              </div>}
          </div>
        </article>)}
      </div>}
    </section>
  </div>;
}
function HistoryPage() {
  const current = useGetCurrentUserApiAuthMeGet({ query: { queryKey: getGetCurrentUserApiAuthMeGetQueryKey(), retry: false } });
  const queryClient = useQueryClient();
  const doctorRequests = useGetPatientDoctorRequests({
    query: {
      queryKey: getGetPatientDoctorRequestsQueryKey(),
      enabled: current.data?.role === 'patient',
      retry: false,
    },
  });
  const respondToDoctor = useRespondToDoctorRequest();
  const revokeDoctor = useRevokeDoctorConnection();
  const patientRecommendations = useGetPatientCareRecommendations({
    query: {
      queryKey: getGetPatientCareRecommendationsQueryKey(),
      enabled: current.data?.role === 'patient',
      retry: false,
    },
  });
  const patientPrescriptions = useGetPatientIssuedPrescriptions({
    query: {
      queryKey: getGetPatientIssuedPrescriptionsQueryKey(),
      enabled: current.data?.role === 'patient',
      retry: false,
    },
  });

  const patientReferrals = useGetPatientReferrals({
    query: {
      queryKey: getGetPatientReferralsQueryKey(),
      enabled: current.data?.role === 'patient',
      retry: false,
    },
  });

  const sharedClinicalNotes = useGetPatientSharedClinicalNotesApiPatientSharedClinicalNotesGet({
    query: {
      queryKey: getGetPatientSharedClinicalNotesApiPatientSharedClinicalNotesGetQueryKey(),
      enabled: current.data?.role === 'patient',
      retry: false,
    },
  });
  const acknowledgeRecommendation = useAcknowledgePatientCareRecommendation();
  const refreshConnectionData = () => {
    queryClient.invalidateQueries({ queryKey: getGetPatientDoctorRequestsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetDoctorPatientsQueryKey() });
  };
  const query = useGetConsultationsApiConsultationsGet({ query: { queryKey: getGetConsultationsApiConsultationsGetQueryKey(), retry: false } });
  return <div className="page-wrap consultation-history-section">
    <PageHeading eyebrow="Your health community" title="Past consultations" description="Revisit the information from earlier symptom checks." action={<Link className="button button-primary" href="/" data-testid="link-start-check"><Plus size={16} /> New check</Link>} />
    {current.data?.role === 'patient' && (
      <section className="dashboard-section surface patient-doctor-connections" data-testid="section-doctor-connections">
        <PageHeading
          eyebrow="Your consent and privacy"
          title="Doctor connection requests"
          description="Review requests from doctors. Only doctors you approve can connect with you."
        />

        <button
          type="button"
          className="button button-secondary"
          onClick={() => doctorRequests.refetch()}
          disabled={doctorRequests.isFetching}
        >
          {doctorRequests.isFetching ? 'Refreshing...' : 'Refresh requests'}
        </button>

        {doctorRequests.isLoading && <p>Loading doctor requests...</p>}
        {doctorRequests.isError && (
          <div className="notice notice-soft" role="alert">
            <CircleAlert size={18} />
            <p>Doctor requests could not be loaded. Please try refreshing.</p>
          </div>
        )}

        {respondToDoctor.isError && (
          <div className="notice notice-soft" role="alert">
            <CircleAlert size={18} />
            <p>Your response could not be saved. Please try again.</p>
          </div>
        )}
        {revokeDoctor.isError && (
          <div className="notice notice-soft" role="alert">
            <CircleAlert size={18} />
            <p>The connection could not be revoked. Please try again.</p>
          </div>
        )}

        {!doctorRequests.isLoading && !doctorRequests.isError && (
          <>
            {(doctorRequests.data ?? []).filter(request => request.status === 'pending').length === 0 &&
             (doctorRequests.data ?? []).filter(request => request.status === 'approved').length === 0 && (
              <div className="empty-state">
                <span className="empty-icon"><Stethoscope size={22} /></span>
                <h3>No active doctor requests</h3>
                <p>New doctor connection requests will appear here for your review.</p>
              </div>
            )}

            {(doctorRequests.data ?? []).filter(request => request.status === 'pending').map(request => (
              <article className="surface" key={request.id} style={{ padding: '1rem', marginTop: '1rem' }}>
                <h3>{request.doctor_name}</h3>
                <p>{request.specialty} | {request.area}</p>
                <p>Requested {new Date(request.created_at).toLocaleDateString()}</p>
                <p>You decide whether to approve this connection.</p>
                <div className="pharmacy-quick-actions">
                  <button
                    type="button"
                    className="button button-primary"
                    disabled={respondToDoctor.isPending}
                    onClick={() => respondToDoctor.mutate(
                      { assignmentId: request.id, data: { action: 'approve' } },
                      { onSuccess: refreshConnectionData }
                    )}
                  >
                    <Check size={16} /> Approve
                  </button>
                  <button
                    type="button"
                    className="button button-danger"
                    disabled={respondToDoctor.isPending}
                    onClick={() => respondToDoctor.mutate(
                      { assignmentId: request.id, data: { action: 'reject' } },
                      { onSuccess: refreshConnectionData }
                    )}
                  >
                    <X size={16} /> Reject
                  </button>
                </div>
              </article>
            ))}

            {(doctorRequests.data ?? []).filter(request => request.status === 'approved').map(request => (
              <article className="surface" key={request.id} style={{ padding: '1rem', marginTop: '1rem' }}>
                <h3>{request.doctor_name}</h3>
                <p>{request.specialty} | {request.area}</p>
                <p><ShieldCheck size={15} /> Connected -- you approved this doctor.</p>
                <button
                  type="button"
                  className="button button-danger"
                  disabled={revokeDoctor.isPending}
                  onClick={() => revokeDoctor.mutate(
                    { assignmentId: request.id },
                    { onSuccess: refreshConnectionData }
                  )}
                >
                  Revoke connection
                </button>
              </article>
            ))}
          </>
        )}
      </section>
    )}
    {current.data?.role === 'patient' && (
      <section className="dashboard-section surface patient-doctor-recommendations" data-testid="section-doctor-recommendations">
        <PageHeading
          eyebrow="Your care plan"
          title="Doctor-authored care recommendations"
          description="These recommendations were written by your connected doctor. They are separate from AI-generated suggestions."
        />
        <button
          type="button"
          className="button button-secondary"
          onClick={() => patientRecommendations.refetch()}
          disabled={patientRecommendations.isFetching}
        >
          {patientRecommendations.isFetching ? 'Refreshing...' : 'Refresh recommendations'}
        </button>
        {patientRecommendations.isLoading && <p>Loading care recommendations...</p>}
        {patientRecommendations.isError && (
          <div className="notice notice-soft" role="alert">
            <CircleAlert size={18} />
            <p>Care recommendations could not be loaded. Please try refreshing.</p>
          </div>
        )}
        {acknowledgeRecommendation.isError && (
          <div className="notice notice-soft" role="alert">
            <CircleAlert size={18} />
            <p>Your acknowledgment could not be saved. Please try again.</p>
          </div>
        )}
        {!patientRecommendations.isLoading && !patientRecommendations.isError && (
          (patientRecommendations.data ?? []).length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon"><Stethoscope size={22} /></span>
              <h3>No doctor recommendations yet</h3>
              <p>Recommendations from your approved doctors will appear here.</p>
            </div>
          ) : (
            (patientRecommendations.data ?? []).map(recommendation => (
              <article className="surface" key={recommendation.id} style={{ padding: '1rem', marginTop: '1rem' }}>
                <div className="dashboard-section-heading">
                  <div>
                    <span className="eyebrow">Doctor-authored recommendation</span>
                    <h3>{recommendation.title}</h3>
                    <p>{recommendation.doctor_name} ? {recommendation.specialty}</p>
                  </div>
                  <span className="status-badge">
                    {recommendation.read_at ? 'Acknowledged' : 'Unread'}
                  </span>
                </div>
                <p style={{ whiteSpace: 'pre-wrap' }}>{recommendation.content}</p>
                <small>Created {new Date(recommendation.created_at).toLocaleString()}</small>
                {recommendation.follow_up_date && (
                  <p><strong>Suggested follow-up:</strong> {new Date(recommendation.follow_up_date).toLocaleDateString()}</p>
                )}
                {!recommendation.read_at && (
                  <button
                    type="button"
                    className="button button-primary"
                    disabled={acknowledgeRecommendation.isPending}
                    onClick={() => acknowledgeRecommendation.mutate(
                      { recommendationId: recommendation.id },
                      { onSuccess: () => patientRecommendations.refetch() }
                    )}
                  >
                    <Check size={16} /> Acknowledge recommendation
                  </button>
                )}
              </article>
            ))
          )
        )}
      </section>
    )}
    {current.data?.role === 'patient' && (
      <section className="dashboard-section surface patient-prescriptions-section" aria-label="Patient prescription records">
        <PageHeading
          eyebrow="PATIENT MEDICAL RECORD"
          title="Prescription"
          description="Prescriptions issued by your authorized healthcare professionals."
        />
        <div className="prescription-draft-actions">
          <button
            type="button"
            className="button button-secondary"
            onClick={() => patientPrescriptions.refetch()}
            disabled={patientPrescriptions.isFetching}
          >
            {patientPrescriptions.isFetching ? 'Refreshing prescriptions...' : 'Refresh prescription records'}
          </button>
          {(patientPrescriptions.data ?? []).length > 0 && (
            <button
              type="button"
              className="button button-primary patient-prescription-print-action"
              onClick={() => window.print()}
            >
              Print / Save PDF
            </button>
          )}
        </div>
        {patientPrescriptions.isLoading && <p>Loading your prescriptions...</p>}
        {patientPrescriptions.isError && (
          <div className="notice notice-soft" role="alert">
            <CircleAlert size={18} />
            <p>Prescriptions could not be loaded. Please refresh and try again.</p>
          </div>
        )}
        {!patientPrescriptions.isLoading && !patientPrescriptions.isError && (
          (patientPrescriptions.data ?? []).length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon"><ClipboardCheck size={22} /></span>
              <h3>No prescription records available</h3>
              <p>Prescriptions issued by your healthcare professionals will appear here.</p>
            </div>
          ) : (
            (patientPrescriptions.data ?? []).map(prescription => (
              <article className="surface patient-prescription-card" key={prescription.id}>
  <div className="patient-rx-sheet">
    <header className="patient-rx-letterhead">
      <div className="patient-rx-brand">
        <span className="patient-rx-symbol">+</span>
        <div>
          <h2>AI Health Community Assistant</h2>
          <p>COMMUNITY HEALTH SERVICES</p>
        </div>
      </div>
      <div className="patient-rx-document-label">
        <strong>MEDICAL PRESCRIPTION</strong>
        <span>Prescription No. {prescription.prescription_code}</span>
      </div>
    </header>

    <div className="patient-rx-doctor">
      <div>
        <span className="patient-rx-label">PRESCRIBING DOCTOR</span>
        <h3>{prescription.doctor_name}</h3>
        <p>Specialty: {prescription.specialty || 'Not provided'}</p>
      </div>
      <span className="status-badge">Status: {prescription.status}</span>
    </div>

    <section className="patient-rx-patient-details">
      <h4>Patient information</h4>
      <div className="patient-rx-details-grid">
        <div><span>Patient name</span><strong>{current.data?.full_name || current.data?.username || 'Not available'}</strong></div>
        <div><span>Username</span><strong>{current.data?.username || 'Not available'}</strong></div>
        <div><span>Area</span><strong>{current.data?.area || 'Not provided'}</strong></div>
        <div><span>Date issued</span><strong>{new Date(prescription.issued_at).toLocaleDateString()}</strong></div>
      </div>
    </section>

    {prescription.diagnosis && (
      <section className="patient-rx-diagnosis">
        <strong>Clinical diagnosis:</strong> {prescription.diagnosis}
      </section>
    )}

    <section className="patient-rx-medications">
      <div className="patient-rx-section-title">
        <h4>Medication order</h4>
        <span className="patient-rx-symbol-small">℞</span>
      </div>
      <div className="patient-rx-table-wrap">
        <table className="patient-rx-table">
          <thead>
            <tr>
              <th>No.</th>
              <th>Medicine</th>
              <th>Strength / Dose / Route</th>
              <th>Frequency / Duration</th>
              <th>Quantity</th>
            </tr>
          </thead>
          <tbody>
            {prescription.medications.map((medication, index) => (
              <tr key={`${prescription.id}-medication-${index}`}>
                <td>{index + 1}</td>
                <td><strong>{medication.medication}</strong>
                  {medication.instructions && <small>Directions: {medication.instructions}</small>}
                </td>
                <td>{medication.dosage}<small>Route: {medication.route}</small></td>
                <td>{medication.frequency}<small>Duration: {medication.duration}</small></td>
                <td>{medication.quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>

    {prescription.instructions && (
      <section className="patient-rx-notes">
        <strong>Prescriber's notes</strong>
        <p>{prescription.instructions}</p>
      </section>
    )}

    <footer className="patient-rx-signature">
      <div className="patient-rx-signature-space"></div>
      <div className="patient-rx-signature-line">
        <strong>{prescription.doctor_name}</strong>
        <span>Prescribing doctor's signature</span>
        <span>Official stamp</span>
      </div>
    </footer>

    <div className="patient-rx-footer-note">
      Please consult your prescribing clinician or pharmacist if any instruction is unclear.
    </div>
  </div>
</article>
            ))
          )
        )}
        <div className="notice notice-soft">
          <Info size={17} />
          <p>Please follow the directions specified in this prescription. If any medication instruction or prescription detail is unclear, consult your prescribing clinician or pharmacist before use.</p>
        </div>
      </section>
    )}
    {current.data?.role === 'patient' && (
      <>
      <section className="dashboard-section surface patient-referrals" aria-label="Referrals from your doctor" data-testid="section-patient-referrals">
        <div className="dashboard-section-heading">
          <div>
            <span className="eyebrow">YOUR CARE JOURNEY</span>
            <h2>Referrals from your doctor</h2>
            <p>Referral instructions and specialist or hospital recommendations sent by your connected doctor.</p>
          </div>
          <div className="patient-referral-actions">
            <button
              type="button"
              className="button button-primary patient-referral-print-action"
              onClick={() => {
                const referrals = patientReferrals.data ?? [];
                const printWindow = window.open('', '_blank', 'width=950,height=750');

                if (!printWindow) {
                  window.alert('Please allow pop-ups for AI Health to print or save your referrals.');
                  return;
                }

                const escapeHtml = (value: unknown) =>
                  String(value ?? '').replace(/[&<>"']/g, (character) => {
                    switch (character) {
                      case '&': return '&amp;';
                      case '<': return '&lt;';
                      case '>': return '&gt;';
                      case '"': return '&quot;';
                      case "'": return '&#39;';
                      default: return character;
                    }
                  });

                const formatDate = (value?: string | null) =>
                  value ? escapeHtml(new Date(value).toLocaleString()) : 'Not specified';

                const patientName = escapeHtml(
                  current.data?.full_name || current.data?.username || 'Patient'
                );

                const referralDocuments = referrals.map((referral, index) => `
                  <article class="referral">
                    <div class="document-topline">
                      <span>MEDICAL REFERRAL</span>
                      <span>REFERRAL ${index + 1}</span>
                    </div>
                    <div class="destination">
                      <h2>${escapeHtml(referral.destination_name)}</h2>
                      <p>${escapeHtml(referral.destination_type.replace(/_/g, ' '))} ? ${escapeHtml(referral.specialty)}</p>
                    </div>
                    <div class="status-row">
                      <span class="status">${escapeHtml(referral.status.replace(/_/g, ' ').toUpperCase())}</span>
                      <span class="urgency">Urgency: ${escapeHtml(referral.urgency.toUpperCase())}</span>
                    </div>
                    <div class="details">
                      <div><span>Patient</span><strong>${patientName}</strong></div>
                      <div><span>Referring doctor</span><strong>${escapeHtml(referral.doctor_name)}</strong></div>
                      <div><span>Date sent</span><strong>${formatDate(referral.created_at)}</strong></div>
                      <div><span>Follow-up date</span><strong>${formatDate(referral.follow_up_date)}</strong></div>
                    </div>
                    <section class="clinical-field">
                      <h3>Reason for referral</h3>
                      <p>${escapeHtml(referral.reason)}</p>
                    </section>
                    ${referral.clinical_notes ? `
                      <section class="clinical-field">
                        <h3>Clinical notes</h3>
                        <p>${escapeHtml(referral.clinical_notes)}</p>
                      </section>
                    ` : ''}
                    <footer>
                      <span>AI Health ? Community Assistant</span>
                      <span>Confidential patient document</span>
                    </footer>
                  </article>
                `).join('');

                const documentHtml = `<!DOCTYPE html>
                  <html lang="en">
                  <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1">
                    <title>Patient Referrals - AI Health</title>
                    <style>
                      * { box-sizing: border-box; }
                      body {
                        margin: 0;
                        padding: 32px;
                        background: #eef3f5;
                        color: #203541;
                        font-family: Arial, Helvetica, sans-serif;
                        font-size: 13px;
                        line-height: 1.6;
                      }
                      .toolbar {
                        max-width: 850px;
                        margin: 0 auto 20px;
                        display: flex;
                        justify-content: flex-end;
                        gap: 10px;
                      }
                      .toolbar button {
                        padding: 11px 19px;
                        border: 0;
                        border-radius: 7px;
                        background: #176b69;
                        color: white;
                        font-size: 13px;
                        font-weight: 700;
                        cursor: pointer;
                      }
                      .toolbar button.secondary { background: #526773; }
                      .referral {
                        max-width: 850px;
                        margin: 0 auto 25px;
                        padding: 38px 42px;
                        background: white;
                        border: 1px solid #dce5e9;
                        border-radius: 10px;
                        box-shadow: 0 5px 22px rgba(24, 52, 65, .07);
                        break-after: page;
                        page-break-after: always;
                      }
                      .referral:last-child {
                        break-after: auto;
                        page-break-after: auto;
                      }
                      .brand {
                        padding-bottom: 22px;
                        border-bottom: 2px solid #176b69;
                        margin-bottom: 28px;
                      }
                      .brand strong { color: #155e60; font-size: 24px; letter-spacing: -.7px; }
                      .brand p { margin: 2px 0 0; color: #71818a; font-size: 12px; }
                      .document-topline {
                        display: flex;
                        justify-content: space-between;
                        color: #66808a;
                        font-size: 10px;
                        font-weight: 700;
                        letter-spacing: 1.3px;
                      }
                      .destination { margin: 20px 0; }
                      .destination h2 { margin: 0; color: #173b4b; font-size: 25px; line-height: 1.25; }
                      .destination p { margin: 7px 0 0; color: #627681; text-transform: capitalize; }
                      .status-row { display: flex; flex-wrap: wrap; gap: 10px; margin: 18px 0 22px; }
                      .status, .urgency {
                        display: inline-block;
                        padding: 6px 11px;
                        border: 1px solid #d5e2e4;
                        border-radius: 5px;
                        color: #285d60;
                        background: #f1f7f6;
                        font-size: 10px;
                        font-weight: 700;
                        letter-spacing: .5px;
                      }
                      .urgency { color: #81521c; background: #fff8eb; border-color: #eadcc2; }
                      .details {
                        display: grid;
                        grid-template-columns: 1fr 1fr;
                        gap: 15px 25px;
                        padding: 19px;
                        border: 1px solid #e2e9ec;
                        border-radius: 7px;
                        background: #f8fafb;
                      }
                      .details div { min-width: 0; }
                      .details span {
                        display: block;
                        margin-bottom: 3px;
                        color: #71838d;
                        font-size: 10px;
                        text-transform: uppercase;
                        letter-spacing: .6px;
                      }
                      .details strong { color: #243e4b; overflow-wrap: anywhere; }
                      .clinical-field { margin-top: 25px; }
                      .clinical-field h3 {
                        margin: 0 0 8px;
                        color: #1b5960;
                        font-size: 13px;
                      }
                      .clinical-field p {
                        margin: 0;
                        color: #354d59;
                        white-space: pre-wrap;
                        overflow-wrap: anywhere;
                      }
                      footer {
                        display: flex;
                        justify-content: space-between;
                        gap: 12px;
                        margin-top: 38px;
                        padding-top: 13px;
                        border-top: 1px solid #e2e9ec;
                        color: #819099;
                        font-size: 10px;
                      }
                      @page { size: A4; margin: 14mm; }
                      @media print {
                        body { padding: 0; background: white; }
                        .toolbar { display: none !important; }
                        .referral {
                          width: 100%;
                          max-width: none;
                          min-height: 0;
                          margin: 0;
                          padding: 8mm 5mm;
                          border: 0;
                          border-radius: 0;
                          box-shadow: none;
                        }
                      }
                      @media screen and (max-width: 600px) {
                        body { padding: 12px; }
                        .referral { padding: 22px; }
                        .details { grid-template-columns: 1fr; }
                        footer { flex-direction: column; }
                      }
                    </style>
                  </head>
                  <body>
                    <div class="toolbar">
                      <button class="secondary" onclick="window.close()">Close</button>
                      <button onclick="window.print()">Print / Save as PDF</button>
                    </div>
                    ${referralDocuments}
                    <script>
                      window.addEventListener('load', () => {
                        setTimeout(() => window.print(), 350);
                      });
                    </script>
                  </body>
                  </html>`;

                printWindow.document.open();
                printWindow.document.write(documentHtml);
                printWindow.document.close();
              }}
              disabled={patientReferrals.isLoading || patientReferrals.isError || (patientReferrals.data ?? []).length === 0}
            >
              Print / Download PDF
            </button>
            <button
              type="button"
              className="button button-secondary"
              onClick={() => patientReferrals.refetch()}
              disabled={patientReferrals.isFetching}
            >
              {patientReferrals.isFetching ? 'Refreshing...' : 'Refresh referrals'}
            </button>
          </div>
        </div>

        {patientReferrals.isLoading && <LoadingBlock label="Loading referrals from your doctor" />}

        {patientReferrals.isError && (
          <div className="notice notice-soft" role="alert">
            <CircleAlert size={18} />
            <p>Your referrals could not be loaded. Please refresh and try again.</p>
          </div>
        )}

        {!patientReferrals.isLoading && !patientReferrals.isError && (
          (patientReferrals.data ?? []).length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon"><HeartHandshake size={22} /></span>
              <h3>No referrals yet</h3>
              <p>When your connected doctor sends you a referral, its details and status will appear here.</p>
            </div>
          ) : (
            <div className="patient-referral-list">
              {(patientReferrals.data ?? []).map(referral => (
                <article className="patient-referral-card" key={referral.id} data-testid={`card-patient-referral-${referral.id}`}>
                  <header className="patient-referral-header">
                    <div>
                      <span className="eyebrow">MEDICAL REFERRAL</span>
                      <h3>{referral.destination_name}</h3>
                      <p>{referral.destination_type.replace(/_/g, ' ')} ? {referral.specialty}</p>
                    </div>
                    <span className={`patient-referral-status patient-referral-status-${referral.status}`}>
                      {referral.status.replace(/_/g, ' ')}
                    </span>
                  </header>

                  <div className="patient-referral-meta">
                    <span><strong>Referred by:</strong> {referral.doctor_name}</span>
                    <span><strong>Urgency:</strong> {referral.urgency}</span>
                    <span><strong>Sent:</strong> {new Date(referral.created_at).toLocaleString()}</span>
                    {referral.follow_up_date && (
                      <span><strong>Follow-up:</strong> {new Date(referral.follow_up_date).toLocaleDateString()}</span>
                    )}
                  </div>

                  <div className="patient-referral-field">
                    <h4>Reason for referral</h4>
                    <p>{referral.reason}</p>
                  </div>

                  {referral.clinical_notes && (
                    <div className="patient-referral-field">
                      <h4>Clinical notes</h4>
                      <p>{referral.clinical_notes}</p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )
        )}
      </section>

      <section className="dashboard-section surface patient-shared-consultations" aria-label="Consultations shared by your doctor">
        <div className="dashboard-section-heading">
          <div>
            <span className="eyebrow">YOUR MEDICAL RECORD</span>
            <h2>Consultations shared by your doctor</h2>
            <p>Completed consultations your doctor has chosen to share with you. These records are separate from AI symptom-check history.</p>
          </div>
          <button
            type="button"
            className="button button-secondary"
            onClick={() => sharedClinicalNotes.refetch()}
            disabled={sharedClinicalNotes.isFetching}
          >
            {sharedClinicalNotes.isFetching ? 'Refreshing...' : 'Refresh records'}
          </button>
        </div>

        {sharedClinicalNotes.isLoading && <LoadingBlock label="Loading consultations shared by your doctor" />}
        {sharedClinicalNotes.isError && (
          <div className="notice notice-soft" role="alert">
            <CircleAlert size={18} />
            <p>Shared consultations could not be loaded. Please refresh and try again.</p>
          </div>
        )}
        {!sharedClinicalNotes.isLoading && !sharedClinicalNotes.isError && (
          (sharedClinicalNotes.data ?? []).length === 0 ? (
            <div className="empty-state">
              <span className="empty-icon"><ClipboardCheck size={22} /></span>
              <h3>No shared consultations yet</h3>
              <p>When your doctor completes a consultation and shares it with you, the record will appear here.</p>
            </div>
          ) : (
            <div className="patient-shared-consultation-list">
              {(sharedClinicalNotes.data ?? []).map(note => (
                <article className="patient-shared-consultation-card" key={note.id}>
                  <header className="patient-shared-consultation-header">
                    <div>
                      <span className="eyebrow">DOCTOR CONSULTATION</span>
                      <h3>{note.doctor_name}</h3>
                      <p>{note.specialty || 'Healthcare professional'}</p>
                    </div>
                    <span className="status-badge">Shared with you</span>
                  </header>

                  <div className="patient-shared-consultation-dates">
                    <span><strong>Shared:</strong> {new Date(note.shared_at).toLocaleString()}</span>
                    {note.completed_at && (
                      <span><strong>Completed:</strong> {new Date(note.completed_at).toLocaleDateString()}</span>
                    )}
                  </div>

                  {note.symptoms && <div className="patient-shared-note-field"><h4>Symptoms</h4><p>{note.symptoms}</p></div>}
                  {note.observations && <div className="patient-shared-note-field"><h4>Clinical observations</h4><p>{note.observations}</p></div>}
                  {note.assessment && <div className="patient-shared-note-field"><h4>Doctor's assessment</h4><p>{note.assessment}</p></div>}
                  {note.treatment_plan && <div className="patient-shared-note-field"><h4>Treatment plan</h4><p>{note.treatment_plan}</p></div>}
                  {note.follow_up_date && (
                    <div className="patient-shared-note-followup">
                      <strong>Follow-up date:</strong> {new Date(note.follow_up_date).toLocaleDateString()}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )
        )}
      </section>
      </>
    )}

    {query.isLoading ? <LoadingBlock label="Loading your consultations" /> : query.isError ? <ErrorPanel retry={() => query.refetch()} message="Your consultation history is not available at the moment." /> : query.data?.length ? <div className="history-list">{query.data.map(item => <Link href={`/results/${item.id}`} className="history-card surface" key={item.id} data-testid={`card-consultation-${item.id}`}>
      <span className={`history-status ${item.emergency ? 'history-status-alert' : ''}`}>{item.emergency ? <CircleAlert size={16} /> : <ClipboardCheck size={16} />}</span>
      <div className="history-main"><div className="history-date">{new Date(item.created_at).toLocaleDateString(undefined, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' })}</div><strong>{item.top_diagnosis || 'Symptom consultation'}</strong><span>{item.symptoms.length ? item.symptoms.join(' | ') : 'No symptoms listed'}</span></div>
      <div className="history-confidence"><span>Estimate</span><strong>{Math.round(item.confidence * (item.confidence <= 1 ? 100 : 1))}%</strong></div><ChevronRight className="history-arrow" size={18} />
    </Link>)}</div> : <div className="empty-state surface" data-testid="status-history-empty"><span className="empty-icon"><History size={22} /></span><h2>No consultations yet</h2><p>When you use the symptom checker while signed in, your past visits will appear here.</p><Link href="/" className="button button-primary" data-testid="link-empty-history-check">Start a symptom check <ArrowRight size={16} /></Link></div>}
    <div className="notice notice-soft"><Info size={17} /><p>Consultation history is not a medical record. If you need ongoing care, speak with a health professional.</p></div>
  </div>;
}

function ProfilePage() {
  const current = useGetCurrentUserApiAuthMeGet({ query: { queryKey: getGetCurrentUserApiAuthMeGetQueryKey(), retry: false } });
  const passwordChange = useChangeAdminPassword();
  const [passwordFields, setPasswordFields] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  if (current.isLoading) return <div className="page-wrap narrow"><LoadingBlock /></div>;
  if (current.isError || !current.data) return <div className="page-wrap narrow"><PageHeading eyebrow="Your account" title="Your profile" description="Sign in to view your account details." /><div className="empty-state surface"><span className="empty-icon"><UserRound size={22} /></span><p>Your profile details are available after you sign in.</p><Link href="/login" className="button button-primary" data-testid="link-profile-sign-in">Sign in <ArrowRight size={16} /></Link></div></div>;
  const user = current.data;
  return <div className="page-wrap narrow">
    <PageHeading eyebrow="Your account" title="Your profile" description="A quick look at the information connected to your account." />
    <section className="profile-card surface" data-testid="content-profile">
      <div className="profile-avatar">{(user.full_name || user.username).slice(0, 1).toUpperCase()}</div><div className="profile-name"><h2>{user.full_name || user.username}</h2><span className="status-badge"><span className="status-dot" /> {user.status}</span></div>
      <div className="profile-details">
        <div><span>Username</span><strong data-testid="text-profile-username">{user.username}</strong></div>
        <div><span>Account type</span><strong>{user.role.charAt(0).toUpperCase() + user.role.slice(1)}</strong></div>
        <div><span>Community or area</span><strong>{user.area || 'Not provided'}</strong></div>
        <div><span>Account status</span><strong>{user.status}</strong></div>
      </div>
    </section>
    <div className="profile-safety surface"><div className="safety-icon"><ShieldCheck size={20} /></div><div><strong>Your safety information</strong><p>Allergies and medicines are only included when you enter them for a symptom check. Keep your information up to date with your care team.</p></div></div>
    <div className="notice notice-soft"><LockKeyhole size={17} /><p>Profile editing and account deletion are not available in this prototype. No information has been changed.</p></div>
  </div>;
}

function PharmacyPage() {
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [activePharmacySection, setActivePharmacySection] = useState<'dashboard' | 'inventory' | 'medicines' | 'prescriptions' | 'stock' | 'settings'>('dashboard');
  const current = useGetCurrentUserApiAuthMeGet({ query: { queryKey: getGetCurrentUserApiAuthMeGetQueryKey(), retry: false } });
  const passwordChange = useChangeAdminPassword();
  const [passwordFields, setPasswordFields] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const profile = useGetPharmacyProfile({ query: { queryKey: getGetPharmacyProfileQueryKey(), enabled: current.data?.role === 'pharmacist', retry: false } });
  const medicinesQuery = useGetPharmacyMedicines({ query: { queryKey: ['/api/pharmacy/medicines'], enabled: current.data?.role === 'pharmacist' && profile.data?.status === 'approved', retry: false } });
  const inventory = useGetInventory(undefined, { query: { queryKey: getGetInventoryQueryKey(), enabled: current.data?.role === 'pharmacist' && profile.data?.status === 'approved', retry: false } });
  const checks = useGetPrescriptionChecks({ query: { queryKey: getGetPrescriptionChecksQueryKey(), enabled: current.data?.role === 'pharmacist' && profile.data?.status === 'approved', retry: false } });
  const firstInventoryId = inventory.data?.[0]?.id || '';
  const movements = useGetStockMovements(firstInventoryId, { query: { queryKey: getGetStockMovementsQueryKey(firstInventoryId), enabled: !!firstInventoryId && profile.data?.status === 'approved', retry: false } });
  const interactionCheck = useCheckInteractions();
  const updateProfile = useMutation(getUpdatePharmacyProfileMutationOptions({ mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetPharmacyProfileQueryKey() }) } }));
  const addInventory = useMutation(getAddInventoryItemMutationOptions({ mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetInventoryQueryKey() }) } }));
  const updateStock = useMutation(getUpdateStockMutationOptions({ mutation: { onSuccess: (_result, variables) => {
    queryClient.invalidateQueries({ queryKey: getGetInventoryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetStockMovementsQueryKey(variables.itemId) });
  } } }));
  const verifyPrescription = useMutation(getVerifyPrescriptionMutationOptions({ mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetPrescriptionChecksQueryKey() }) } }));
  const [medicineIds, setMedicineIds] = useState('');
  const [medicineSearch, setMedicineSearch] = useState('');
  const medicineSearchTerm = medicineSearch.trim().toLowerCase();
  const filteredMedicines = (medicinesQuery.data ?? []).filter(item =>
    [item.generic_name, item.code, item.form, item.medicine_type, ...item.brand_names]
      .some(value => value.toLowerCase().includes(medicineSearchTerm))
  );
  const [interactionResult, setInteractionResult] = useState<unknown>(null);
  const submitInventory = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload: InventoryInput = { medicine_id: String(form.get('medicine_id')).trim(), quantity: Number(form.get('quantity')), low_stock_threshold: Number(form.get('low_stock_threshold')), unit_price: form.get('unit_price') ? Number(form.get('unit_price')) : undefined };
    addInventory.mutate({ data: payload }, { onSuccess: () => formElement.reset() });
  };
  const recordMovement = (id: string, change: number, reason: StockMovementInput['reason']) => updateStock.mutate({ itemId: id, data: { change, reason } });
  const submitProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const payload: PharmacyProfileInput = { pharmacy_name: String(form.get('pharmacy_name')).trim(), license_number: String(form.get('license_number')).trim(), area: String(form.get('area')).trim(), address: String(form.get('address')).trim(), phone: String(form.get('phone')).trim() };
    updateProfile.mutate({ data: payload });
  };
  const submitPrescription = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload: PrescriptionInput = { prescription_code: String(form.get('prescription_code')).trim(), prescriber_name: String(form.get('prescriber_name')).trim(), patient_name: String(form.get('patient_name')).trim(), medicines: String(form.get('medicines')).split(',').map(value => value.trim()).filter(Boolean), notes: String(form.get('notes') || '').trim() || undefined };
    verifyPrescription.mutate({ data: payload }, { onSuccess: () => formElement.reset() });
  };
  const submitPasswordChange = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError('');
    setPasswordMessage('');

    if (passwordFields.newPassword.length < 8) {
      setPasswordError('Your new password must contain at least 8 characters.');
      return;
    }

    if (passwordFields.newPassword !== passwordFields.confirmPassword) {
      setPasswordError('The new password and confirmation do not match.');
      return;
    }

    if (passwordFields.newPassword === passwordFields.currentPassword) {
      setPasswordError('Choose a password different from your current password.');
      return;
    }

    passwordChange.mutate(
      {
        data: {
          current_password: passwordFields.currentPassword,
          new_password: passwordFields.newPassword,
        },
      },
      {
        onSuccess: (result) => {
          setPasswordMessage(result.message || 'Password updated successfully.');
          setPasswordFields({
            currentPassword: '',
            newPassword: '',
            confirmPassword: '',
          });
        },
        onError: (error) => {
          setPasswordError(
            error instanceof Error
              ? error.message
              : 'Unable to update your password. Check your current password and try again.'
          );
        },
      }
    );
  };

  if (current.isLoading) return <div className="page-wrap"><LoadingBlock /></div>;
  if (current.isError || !current.data) return <WorkspaceSignIn kind="pharmacist" />;
  if (current.data.role !== 'pharmacist') return <WorkspaceSignIn kind="pharmacist" message="This workspace is for approved pharmacy accounts." />;
  return <div className="pharmacy-layout" data-pharmacy-view={activePharmacySection}>
    <aside className="pharmacy-sidebar">
      <div className="pharmacy-brand"><IconMark /><div><strong>AI Health</strong><span>Pharmacy Portal</span></div></div>
      <div className="pharmacy-sidebar-label">WORKSPACE</div>
      <nav className="pharmacy-nav" aria-label="Pharmacy navigation">
        <button className={activePharmacySection === 'dashboard' ? 'active' : ''} onClick={() => setActivePharmacySection('dashboard')}><Activity size={18} /> Dashboard</button>
        <button className={activePharmacySection === 'inventory' ? 'active' : ''} onClick={() => setActivePharmacySection('inventory')}><Pill size={18} /> Inventory</button>
        <button className={activePharmacySection === 'medicines' ? 'active' : ''} onClick={() => setActivePharmacySection('medicines')}><BookOpen size={18} /> Medicine catalogue</button>
        <button className={activePharmacySection === 'prescriptions' ? 'active' : ''} onClick={() => setActivePharmacySection('prescriptions')}><ClipboardCheck size={18} /> Prescriptions</button>
        <button className={activePharmacySection === 'stock' ? 'active' : ''} onClick={() => setActivePharmacySection('stock')}><History size={18} /> Stock activity</button>
        <button className={activePharmacySection === 'settings' ? 'active' : ''} onClick={() => setActivePharmacySection('settings')}><Settings size={18} /> Settings</button>
      </nav>
      <div className="pharmacy-sidebar-bottom">
        <div><ShieldCheck size={16} /><strong>Approved pharmacy</strong></div>
        <span>Manage your pharmacy workspace securely.</span>
      </div>
      <button type="button" className="pharmacy-logout" onClick={() => {
        window.localStorage.removeItem('carepath_access_token');
        queryClient.clear();
        setLocation('/login');
      }}><LogOut size={18} /> Logout</button>
    </aside>
    <main className="pharmacy-main">
      <header className="pharmacy-topbar">
        <div><span className="pharmacy-topbar-eyebrow">PHARMACY MANAGEMENT</span><h1>Pharmacy workspace</h1></div>
        <div className="pharmacy-user"><span className="pharmacy-user-avatar"><UserRound size={18} /></span><span><strong>Pharmacy team</strong><small>Pharmacist account</small></span></div>
      </header>
      <div className="pharmacy-content">
    {profile.isLoading ? <LoadingBlock /> : profile.isError ? <ErrorPanel retry={() => profile.refetch()} message="We could not retrieve your pharmacy approval status." /> : profile.data?.status !== 'approved' ? <div className="pending-card surface" data-testid="status-pharmacy-pending">
      <span className="pending-icon"><Clock3 size={23} /></span><div><span className="eyebrow">Application status</span><h2 className="brand-serif">{profile.data?.status === 'rejected' ? 'Application needs attention' : 'Your application is under review'}</h2><p>{profile.data?.status === 'rejected' ? 'Please contact the programme administrator for information about your application.' : 'A programme administrator needs to review your pharmacy details before workspace access is available.'}</p>{profile.data && <div className="pending-meta"><span>{profile.data.pharmacy_name}</span><span>{profile.data.area}</span></div>}</div>
    </div> : <>
      {profile.data && <div className="workspace-banner surface"><span className="approved-mark"><BadgeCheck size={21} /></span><div><strong>{profile.data.pharmacy_name}</strong><span>{profile.data.address} | {profile.data.area}</span></div><span className="status-badge"><span className="status-dot" /> Approved</span></div>}
      <section className="pharmacy-section pharmacy-section-dashboard">
        <div className="pharmacy-welcome">
          <div><span className="eyebrow">OVERVIEW</span><h2>Welcome to your pharmacy</h2><p>Here is a quick view of your pharmacy operations.</p></div>
          <span className="pharmacy-date">{new Date().toLocaleDateString()}</span>
        </div>
        <div className="pharmacy-stat-grid">
          <article className="pharmacy-stat-card"><span><Pill size={19} /></span><small>Inventory items</small><strong>{inventory.data?.length ?? 0}</strong><em>Registered stock items</em></article>
          <article className="pharmacy-stat-card"><span><CircleAlert size={19} /></span><small>Low stock items</small><strong>{inventory.data?.filter(item => item.low_stock).length ?? 0}</strong><em>Items needing attention</em></article>
          <article className="pharmacy-stat-card"><span><ClipboardCheck size={19} /></span><small>Prescription checks</small><strong>{checks.data?.length ?? 0}</strong><em>Recorded verification checks</em></article>
          <article className="pharmacy-stat-card"><span><Activity size={19} /></span><small>Stock movements</small><strong>{movements.data?.length ?? 0}</strong><em>Recent recorded movements</em></article>
        </div>
        <div className="pharmacy-quick-actions">
          <button onClick={() => setActivePharmacySection('inventory')}><Pill size={17} /> Manage inventory <ArrowRight size={16} /></button>
          <button onClick={() => setActivePharmacySection('prescriptions')}><ClipboardCheck size={17} /> Review prescriptions <ArrowRight size={16} /></button>
          <button onClick={() => setActivePharmacySection('settings')}><Settings size={17} /> Pharmacy settings <ArrowRight size={16} /></button>
        </div>
      </section>      {profile.data && <details className="workspace-edit surface pharmacy-section pharmacy-section-settings"><summary><span><Plus size={16} /> Update pharmacy details</span><ChevronDown size={16} /></summary>
        <form className="workspace-form" onSubmit={submitProfile} data-testid="form-update-pharmacy">
          <div><label className="field-label" htmlFor="edit-pharmacy-name">Pharmacy name</label><input id="edit-pharmacy-name" name="pharmacy_name" defaultValue={profile.data.pharmacy_name} required data-testid="input-edit-pharmacy-name" /></div>
          <div><label className="field-label" htmlFor="edit-license">License number</label><input id="edit-license" name="license_number" defaultValue={profile.data.license_number} required data-testid="input-edit-license" /></div>
          <div><label className="field-label" htmlFor="edit-area">Area</label><input id="edit-area" name="area" defaultValue={profile.data.area} required data-testid="input-edit-area" /></div>
          <div><label className="field-label" htmlFor="edit-address">Address</label><input id="edit-address" name="address" defaultValue={profile.data.address} required data-testid="input-edit-address" /></div>
          <div><label className="field-label" htmlFor="edit-phone">Phone</label><input id="edit-phone" name="phone" type="tel" defaultValue={profile.data.phone} required data-testid="input-edit-phone" /></div>
          <Button type="submit" disabled={updateProfile.isPending} testId="button-save-pharmacy">{updateProfile.isPending ? 'Saving…' : 'Save pharmacy details'} <Check size={15} /></Button>
        </form>
        {updateProfile.isError && <p className="inline-error" role="alert" data-testid="status-pharmacy-update-error">Pharmacy details could not be saved.</p>}
        {updateProfile.isSuccess && <p className="mutation-success" role="status" data-testid="status-pharmacy-update-success">Pharmacy details were saved.</p>}
      </details>}
      <section className="pharmacy-section pharmacy-section-settings pharmacy-password-settings">
        <div className="dashboard-section-heading"><div><span className="eyebrow">ACCOUNT SECURITY</span><h2>Change password</h2><p>Choose a strong password with at least 8 characters.</p></div></div>
        <form className="workspace-form pharmacy-password-form" onSubmit={submitPasswordChange}>
          <div><label className="field-label" htmlFor="pharmacy-current-password">Current password</label><input id="pharmacy-current-password" type="password" autoComplete="current-password" value={passwordFields.currentPassword} onChange={event => setPasswordFields(value => ({ ...value, currentPassword: event.target.value }))} required /></div>
          <div><label className="field-label" htmlFor="pharmacy-new-password">New password</label><input id="pharmacy-new-password" type="password" autoComplete="new-password" value={passwordFields.newPassword} onChange={event => setPasswordFields(value => ({ ...value, newPassword: event.target.value }))} required minLength={8} /></div>
          <div><label className="field-label" htmlFor="pharmacy-confirm-password">Confirm new password</label><input id="pharmacy-confirm-password" type="password" autoComplete="new-password" value={passwordFields.confirmPassword} onChange={event => setPasswordFields(value => ({ ...value, confirmPassword: event.target.value }))} required minLength={8} /></div>
          <Button type="submit" testId="pharmacy-password-submit" disabled={passwordChange.isPending}>{passwordChange.isPending ? 'Updating...' : 'Update password'} <ShieldCheck size={16} /></Button>
        </form>
        {passwordError && <p className="inline-error" role="alert">{passwordError}</p>}
        {passwordMessage && <p className="mutation-success" role="status">{passwordMessage}</p>}
      </section>
      <section className="dashboard-section pharmacy-section pharmacy-section-inventory"><div className="dashboard-section-heading"><div><span className="eyebrow">Your shelves</span><h2>Inventory overview</h2></div><span className="data-label">Live account data</span></div>
        {inventory.isLoading ? <LoadingBlock /> : inventory.isError ? <ErrorPanel retry={() => inventory.refetch()} message="Inventory information could not be loaded." /> : inventory.data?.length ? <div className="table-wrap surface"><table><thead><tr><th>Medicine</th><th>Form</th><th>Quantity</th><th>Threshold</th><th>Last updated</th><th>Status</th><th>Record movement</th></tr></thead><tbody>{inventory.data.map(item => <tr key={item.id} data-testid={`row-inventory-${item.id}`}><td><strong>{item.medicine_name}</strong><span className="table-sub">{item.medicine_id}</span></td><td>{item.form}</td><td>{item.quantity}</td><td>{item.low_stock_threshold}</td><td>{new Date(item.updated_at).toLocaleDateString()}</td><td><span className={`table-status ${item.low_stock ? 'table-status-low' : ''}`}>{item.low_stock ? 'Low stock' : 'In stock'}</span></td><td><div className="stock-actions"><button onClick={() => recordMovement(item.id, 1, 'restock')} disabled={updateStock.isPending} data-testid={`button-restock-${item.id}`}>+1</button><button onClick={() => recordMovement(item.id, -1, 'sale')} disabled={updateStock.isPending || item.quantity < 1} data-testid={`button-sale-${item.id}`}>-1</button></div></td></tr>)}</tbody></table></div> : <div className="empty-compact surface" data-testid="status-inventory-empty"><Pill size={19} /><div><strong>No inventory records</strong><p>Add an item using an existing medicine identifier.</p></div></div>}
        {updateStock.isError && <p className="inline-error" role="alert" data-testid="status-stock-error">Stock movement could not be recorded. Please review the current quantity.</p>}
        <details className="workspace-edit surface"><summary><span><Plus size={16} /> Add inventory item</span><ChevronDown size={16} /></summary>
          <form className="workspace-form" onSubmit={submitInventory} data-testid="form-add-inventory">
                        <div className="workspace-form-wide">
              <label className="field-label" htmlFor="new-medicine-search">Search medicines</label>
              <input id="new-medicine-search" value={medicineSearch} onChange={event => setMedicineSearch(event.target.value)} placeholder="Search generic name, brand, form or code" data-testid="input-medicine-search" />
              <label className="field-label" htmlFor="new-medicine-id">Select medicine</label>
              <select id="new-medicine-id" name="medicine_id" required defaultValue="" disabled={medicinesQuery.isLoading || medicinesQuery.isError || filteredMedicines.length === 0} data-testid="select-new-medicine">
                <option value="" disabled>Choose a medicine</option>
                {filteredMedicines.map(item => <option key={item.id} value={item.id}>{item.generic_name}{item.brand_names.length ? ` -- ${item.brand_names.join(', ')}` : ''} | {item.form} ({item.code})</option>)}
              </select>
              {medicinesQuery.isLoading && <p className="field-hint">Loading medicine list…</p>}
              {medicinesQuery.isError && <p className="inline-error" role="alert">The medicine list could not be loaded. Please try again later.</p>}
              {!medicinesQuery.isLoading && !medicinesQuery.isError && medicinesQuery.data?.length === 0 && <p className="field-hint">No medicines are available in the medicine catalogue.</p>}
              {!medicinesQuery.isLoading && medicinesQuery.data?.length && filteredMedicines.length === 0 && <p className="field-hint">No medicines match your search.</p>}
            </div>
            <div><label className="field-label" htmlFor="new-quantity">Quantity</label><input id="new-quantity" name="quantity" type="number" min="0" step="1" required data-testid="input-new-quantity" /></div>
            <div><label className="field-label" htmlFor="new-threshold">Low stock threshold</label><input id="new-threshold" name="low_stock_threshold" type="number" min="0" step="1" defaultValue="0" data-testid="input-new-threshold" /></div>
            <div><label className="field-label" htmlFor="new-price">Unit price <span className="optional-label">optional</span></label><input id="new-price" name="unit_price" type="number" min="0" step="0.01" data-testid="input-new-price" /></div>
            <Button type="submit" disabled={addInventory.isPending} testId="button-add-inventory">{addInventory.isPending ? 'Adding…' : 'Add to inventory'} <Plus size={15} /></Button>
          </form>
          {addInventory.isError && <p className="inline-error" role="alert" data-testid="status-add-inventory-error">The inventory item could not be added. Confirm the medicine identifier.</p>}
        </details>
      </section>
      <section className="pharmacy-section pharmacy-section-medicines dashboard-section">
        <div className="dashboard-section-heading"><div><span className="eyebrow">REFERENCE</span><h2>Medicine catalogue</h2><p>Search the available medicine reference list.</p></div></div>
        <div className="pharmacy-catalogue-search"><Pill size={18} /><input value={medicineSearch} onChange={event => setMedicineSearch(event.target.value)} placeholder="Search medicine name, brand, form or code..." /></div>
        {medicinesQuery.isLoading ? <LoadingBlock /> : medicinesQuery.isError ? <ErrorPanel retry={() => medicinesQuery.refetch()} message="The medicine catalogue could not be loaded." /> : <div className="table-wrap surface"><table><thead><tr><th>Generic name</th><th>Brand names</th><th>Form</th><th>Type</th><th>Code</th></tr></thead><tbody>
          {filteredMedicines.map(item => <tr key={item.id}><td><strong>{item.generic_name}</strong></td><td>{item.brand_names.join(', ') || '--'}</td><td>{item.form}</td><td>{item.medicine_type}</td><td>{item.code}</td></tr>)}
        </tbody></table>{filteredMedicines.length === 0 && <div className="empty-compact">No matching medicines found.</div>}</div>}
      </section>
      <details className="workspace-edit surface pharmacy-section pharmacy-section-prescriptions"><summary><span><ClipboardCheck size={16} /> Check a prescription</span><ChevronDown size={16} /></summary>
        <form className="workspace-form" onSubmit={submitPrescription} data-testid="form-verify-prescription">
          <div><label className="field-label" htmlFor="prescription-code">Prescription code</label><input id="prescription-code" name="prescription_code" required data-testid="input-prescription-code" /></div>
          <div><label className="field-label" htmlFor="prescriber-name">Prescriber name</label><input id="prescriber-name" name="prescriber_name" required data-testid="input-prescriber-name" /></div>
          <div><label className="field-label" htmlFor="patient-name">Patient name</label><input id="patient-name" name="patient_name" required data-testid="input-patient-name" /></div>
          <div><label className="field-label" htmlFor="prescription-medicines">Medicines <span className="optional-label">comma separated</span></label><input id="prescription-medicines" name="medicines" required data-testid="input-prescription-medicines" /></div>
          <div className="workspace-form-wide"><label className="field-label" htmlFor="prescription-notes">Notes <span className="optional-label">optional</span></label><input id="prescription-notes" name="notes" data-testid="input-prescription-notes" /></div>
          <Button type="submit" disabled={verifyPrescription.isPending} testId="button-verify-prescription">{verifyPrescription.isPending ? 'Reviewing…' : 'Submit for verification'} <ArrowRight size={15} /></Button>
        </form>
        {verifyPrescription.isError && <p className="inline-error" role="alert" data-testid="status-prescription-error">This prescription could not be submitted for review.</p>}
      </details>
      <div className="workspace-two-col pharmacy-section pharmacy-section-stock">
        <section className="dashboard-section"><div className="dashboard-section-heading"><div><span className="eyebrow">Prescription review</span><h2>Recent checks</h2></div></div>
          {checks.isLoading ? <LoadingBlock /> : checks.isError ? <ErrorPanel retry={() => checks.refetch()} /> : checks.data?.length ? <div className="check-list surface">{checks.data.map(check => <article className="check-row" key={check.id} data-testid={`row-prescription-${check.id}`}><span className={`check-indicator check-${check.status}`}><ClipboardCheck size={17} /></span><div><strong>{check.prescription_code}</strong><p>{check.notes || check.findings.join(' | ') || 'No additional notes'}</p><span>{new Date(check.checked_at).toLocaleString()}</span></div><span className="status-badge">{check.status.replace('_', ' ')}</span></article>)}</div> : <div className="empty-compact surface"><ClipboardCheck size={19} /><div><strong>No prescription checks yet</strong><p>Completed checks will appear here.</p></div></div>}
        </section>
        <section className="dashboard-section"><div className="dashboard-section-heading"><div><span className="eyebrow">Stock activity</span><h2>Recent movements</h2></div></div>
          {movements.isLoading && firstInventoryId ? <LoadingBlock /> : movements.isError ? <ErrorPanel retry={() => movements.refetch()} /> : movements.data?.length ? <div className="movement-list surface">{movements.data.map(item => <div className="movement-row" key={item.id} data-testid={`row-stock-movement-${item.id}`}><span className={`movement-icon ${item.change < 0 ? 'movement-down' : ''}`}>{item.change < 0 ? <ArrowDownRight size={16} /> : <Plus size={16} />}</span><div><strong>{item.reason}</strong><span>{new Date(item.created_at).toLocaleString()}</span></div><b>{item.change > 0 ? '+' : ''}{item.change}</b></div>)}</div> : <div className="empty-compact surface"><Activity size={19} /><div><strong>No recent movement data</strong><p>Stock activity appears when recorded.</p></div></div>}
        </section>
      </div>
      <section className="interaction-tool surface pharmacy-section pharmacy-section-stock"><div className="section-title"><span className="section-symbol"><ShieldCheck size={18} /></span><div><h2>Check medicine interactions</h2><p>Enter medicine identifiers from your pharmacy reference.</p></div></div>
        <form className="interaction-form" onSubmit={event => { event.preventDefault(); const ids = medicineIds.split(',').map(value => value.trim()).filter(Boolean); if (ids.length < 2 || ids.length > 10) return; interactionCheck.mutate({ data: { medicine_ids: ids } }, { onSuccess: result => setInteractionResult(result) }); }} data-testid="form-interaction-check">
          <label className="sr-only" htmlFor="medicine-ids">Medicine identifiers</label><input id="medicine-ids" value={medicineIds} onChange={event => setMedicineIds(event.target.value)} placeholder="Enter 2–10 medicine IDs, separated by commas" data-testid="input-medicine-ids" />
          <Button type="submit" disabled={interactionCheck.isPending || medicineIds.split(',').filter(value => value.trim()).length < 2} testId="button-check-interactions">{interactionCheck.isPending ? 'Checking…' : 'Check interactions'} <ArrowRight size={16} /></Button>
        </form>
        {interactionCheck.isError && <p className="inline-error" role="alert" data-testid="status-interaction-error">The interaction service could not complete this check. Confirm medicines with a pharmacist.</p>}
        {interactionResult !== null && <pre className="interaction-output" data-testid="content-interaction-result">{JSON.stringify(interactionResult, null, 2)}</pre>}
      </section>
    </>}
      </div>
    </main>
  </div>;
}

function AdminPage() {
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [activeAdminSection, setActiveAdminSection] = useState<'dashboard' | 'clinical' | 'medicines' | 'pharmacists' | 'doctors' | 'doctor-management' | 'alerts' | 'knowledge' | 'model' | 'settings'>('dashboard');
  const current = useGetCurrentUserApiAuthMeGet({ query: { queryKey: getGetCurrentUserApiAuthMeGetQueryKey(), retry: false } });
  const passwordChange = useChangeAdminPassword();
  const [passwordFields, setPasswordFields] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const analytics = useGetAdminAnalytics({ query: { queryKey: getGetAdminAnalyticsQueryKey(), enabled: current.data?.role === 'admin', retry: false } });
  const metrics = useGetModelMetrics({ query: { queryKey: getGetModelMetricsQueryKey(), enabled: current.data?.role === 'admin', retry: false } });
  const knowledge = useGetKnowledgeBase({ query: { queryKey: getGetKnowledgeBaseQueryKey(), enabled: current.data?.role === 'admin', retry: false } });
  const adminMedicines = useGetAdminMedicines({ query: { queryKey: getGetAdminMedicinesQueryKey(), enabled: current.data?.role === 'admin', retry: false } });
  const addMedicine = useMutation(getAdminAddMedicineApiAdminMedicinesPostMutationOptions({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetAdminMedicinesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetPharmacyMedicinesQueryKey() });
      },
    },
  }));
  const alerts = useAdminGetEmergencyAlertsApiAdminAlertsGet(undefined, { query: { queryKey: getAdminGetEmergencyAlertsApiAdminAlertsGetQueryKey(), enabled: current.data?.role === 'admin', retry: false } });
  const [selectedEmergencyAlertId, setSelectedEmergencyAlertId] = useState<string | null>(null);
  const emergencyPatientHistory = useAdminGetEmergencyPatientHistory(selectedEmergencyAlertId ?? '', { query: { queryKey: getAdminGetEmergencyPatientHistoryQueryKey(selectedEmergencyAlertId ?? ''), enabled: current.data?.role === 'admin' && !!selectedEmergencyAlertId, retry: false } });
  const pharmacists = useGetPharmacists(undefined, { query: { queryKey: getGetPharmacistsQueryKey(), enabled: current.data?.role === 'admin', retry: false } });
  const approve = useMutation(getApprovePharmacistMutationOptions({ mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetPharmacistsQueryKey() }) } }));
  const reject = useMutation(getRejectPharmacistMutationOptions({ mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetPharmacistsQueryKey() }) } }));
  const [selectedDoctorHistoryId, setSelectedDoctorHistoryId] = useState<string | null>(null);
  const [selectedDoctorProfileId, setSelectedDoctorProfileId] = useState<string | null>(null);
  const [doctorSearch, setDoctorSearch] = useState('');
  const [doctorStatusFilter, setDoctorStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const doctors = useGetDoctors(undefined, { query: { queryKey: getGetDoctorsQueryKey(), enabled: current.data?.role === 'admin', retry: false } });
  const doctorApplicationHistory = useGetDoctorApplicationHistory(selectedDoctorHistoryId ?? '', { query: { queryKey: getGetDoctorApplicationHistoryQueryKey(selectedDoctorHistoryId ?? ''), enabled: current.data?.role === 'admin' && !!selectedDoctorHistoryId, retry: false } });
  const doctorProfileHistory = useGetDoctorApplicationHistory(selectedDoctorProfileId ?? '', { query: { queryKey: getGetDoctorApplicationHistoryQueryKey(selectedDoctorProfileId ?? ''), enabled: current.data?.role === 'admin' && !!selectedDoctorProfileId, retry: false } });
  const approveDoctor = useMutation(getApproveDoctorMutationOptions({ mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetDoctorsQueryKey() }) } }));
  const rejectDoctor = useMutation(getRejectDoctorMutationOptions({ mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetDoctorsQueryKey() }) } }));
  const acknowledge = useMutation(getAdminAcknowledgeEmergencyAlertApiAdminAlertsAlertIdAcknowledgePostMutationOptions({ mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getAdminGetEmergencyAlertsApiAdminAlertsGetQueryKey() }) } }));
  const addKnowledge = useMutation(getAddKnowledgeMutationOptions({ mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetKnowledgeBaseQueryKey() }) } }));
  const retrain = useMutation(getRetrainModelMutationOptions({ mutation: { onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetModelMetricsQueryKey() }) } }));
  const submitKnowledge = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload: KnowledgeInput = {
      disease_name: String(form.get('disease_name')).trim(),
      symptoms: String(form.get('symptoms')).trim(),
      recommended_medicine: String(form.get('recommended_medicine')).trim(),
    };
    addKnowledge.mutate({ data: payload }, { onSuccess: () => formElement.reset() });
  };

  const submitMedicine = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload: AdminMedicineInput = {
      code: String(form.get('code')).trim().toUpperCase(),
      generic_name: String(form.get('generic_name')).trim(),
      brand_names: String(form.get('brand_names') || '')
        .split(',')
        .map((brand) => brand.trim())
        .filter(Boolean),
      medicine_type: String(form.get('medicine_type')) as AdminMedicineInput['medicine_type'],
      form: String(form.get('form')).trim().toLowerCase(),
    };
    addMedicine.mutate({ data: payload }, { onSuccess: () => formElement.reset() });
  };
  const submitPasswordChange = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError('');
    setPasswordMessage('');

    if (passwordFields.newPassword.length < 8) {
      setPasswordError('Your new password must contain at least 8 characters.');
      return;
    }

    if (passwordFields.newPassword !== passwordFields.confirmPassword) {
      setPasswordError('The new password and confirmation do not match.');
      return;
    }

    if (passwordFields.newPassword === passwordFields.currentPassword) {
      setPasswordError('Choose a password different from your current password.');
      return;
    }

    passwordChange.mutate(
      {
        data: {
          current_password: passwordFields.currentPassword,
          new_password: passwordFields.newPassword,
        },
      },
      {
        onSuccess: (result) => {
          setPasswordMessage(result.message || 'Password updated successfully.');
          setPasswordFields({
            currentPassword: '',
            newPassword: '',
            confirmPassword: '',
          });
        },
        onError: (error) => {
          setPasswordError(
            error instanceof Error
              ? error.message
              : 'Unable to update your password. Check your current password and try again.'
          );
        },
      }
    );
  };

  if (current.isLoading) return <div className="page-wrap"><LoadingBlock /></div>;
  if (current.isError || current.data?.role !== 'admin') return <WorkspaceSignIn kind="administrator" message={current.data ? 'Administrator access is required for this workspace.' : undefined} />;
  const a = analytics.data;
  const m = metrics.data;
  const pendingDoctors = (doctors.data ?? []).filter(person => person.status === 'pending');
  const managedDoctors = (doctors.data ?? []).filter(person => {
    const search = doctorSearch.trim().toLowerCase();
    const matchesSearch = !search || `${person.full_name ?? ""} ${person.username} ${person.specialty} ${person.medical_license_number} ${person.area}`.toLowerCase().includes(search);
    const matchesStatus = doctorStatusFilter === 'all' || person.status === doctorStatusFilter;
    return matchesSearch && matchesStatus;
  });
  const selectedDoctorProfile = (doctors.data ?? []).find(person => person.id === selectedDoctorProfileId) ?? null;

return <div className="admin-layout">
  <aside className="admin-sidebar">
    <div className="admin-sidebar-brand">
      <IconMark />
      <div><strong>AI Health</strong><span>Community Assistant</span></div>
    </div>
    <div className="admin-sidebar-label">Workspace</div>
    <nav className="admin-sidebar-nav" aria-label="Admin navigation">
      <a className={activeAdminSection === 'dashboard' ? 'active' : ''} href="#admin-overview" onClick={(event) => { event.preventDefault(); setActiveAdminSection('dashboard'); }}><Activity size={17} /> Dashboard</a>
      <a className={activeAdminSection === 'clinical' ? 'active' : ''} href="#admin-clinical" onClick={(event) => { event.preventDefault(); setActiveAdminSection('clinical'); }}><Stethoscope size={17} /> Clinical management</a>
      <a className={activeAdminSection === 'medicines' ? 'active' : ''} href="#admin-medicines" onClick={(event) => { event.preventDefault(); setActiveAdminSection('medicines'); }}><Pill size={17} /> Medicine catalogue</a>
      <a className={activeAdminSection === 'pharmacists' ? 'active' : ''} href="#admin-pharmacists" onClick={(event) => { event.preventDefault(); setActiveAdminSection('pharmacists'); }}><Users size={17} /> Pharmacist applications</a>
      <a className={activeAdminSection === 'doctors' ? 'active' : ''} href="#admin-doctors" onClick={(event) => { event.preventDefault(); setActiveAdminSection('doctors'); }}><Stethoscope size={17} /> Doctor applications</a>
      <a className={activeAdminSection === 'doctor-management' ? 'active' : ''} href="#admin-doctor-management" onClick={(event) => { event.preventDefault(); setActiveAdminSection('doctor-management'); }}><Users size={17} /> Doctor Management</a>
      <a className={activeAdminSection === 'alerts' ? 'active' : ''} href="#admin-alerts" onClick={(event) => { event.preventDefault(); setActiveAdminSection('alerts'); }}><CircleAlert size={17} /> Emergency alerts</a>
      <a className={activeAdminSection === 'knowledge' ? 'active' : ''} href="#admin-knowledge" onClick={(event) => { event.preventDefault(); setActiveAdminSection('knowledge'); }}><BookOpen size={17} /> Knowledge base</a>
      <a className={activeAdminSection === 'model' ? 'active' : ''} href="#admin-model" onClick={(event) => { event.preventDefault(); setActiveAdminSection('model'); }}><HeartHandshake size={17} /> AI model</a>
      <a className={activeAdminSection === 'settings' ? 'active' : ''} href="#admin-settings" onClick={(event) => { event.preventDefault(); setActiveAdminSection('settings'); }}><Settings size={17} /> Settings</a>
    </nav>
    <button
      type="button"
      className="admin-logout-button"
      onClick={() => {
        window.localStorage.removeItem('carepath_access_token');
        queryClient.clear();
        setLocation('/login');
      }}
      data-testid="button-admin-logout"
    >
      <LogOut size={17} /> Logout
    </button>
    <div className="admin-sidebar-bottom">
      <strong><ShieldCheck size={14} /> Administrator access</strong>
      Manage platform information and monitor healthcare services.
    </div>
  </aside>
  <div className="admin-main">
    <header className="admin-topbar">
      <div className="admin-topbar-title">
        <strong>Programme overview</strong>
        <span>AI Health Community Assistant / Administration</span>
      </div>
      <div className="admin-profile">
        <span className="admin-profile-avatar">{(current.data.full_name || current.data.username).slice(0, 1).toUpperCase()}</span>
        <span>{current.data.full_name || current.data.username}</span>
      </div>
    </header>
  <div className="page-wrap admin-wrap" data-admin-view={activeAdminSection}>
  <div id="admin-overview" className="admin-hero">
    <div>
      <span className="eyebrow">AI HEALTH COMMUNITY ASSISTANT | PROGRAMME OVERSIGHT</span>
      <h1>Administrator Dashboard</h1>
      <p>Monitor healthcare services, manage medicine information, review applications, and oversee platform activity.</p>
    </div>
    <div className="admin-hero-status">
      <span className="admin-live-dot" />
      Administrator workspace
    </div>
  </div>

  <div className="prototype-notice">
    <Info size={18} />
    <p>
      <strong>Prototype environment.</strong> Clinical content and model measures are provisional and require qualified review before any real-world use.
    </p>
  </div>

  {/* Manage symptoms, diseases and their relationships */}
  <div id="admin-clinical"><AdminClinicalManager /></div>

  <section id="admin-medicines" className="dashboard-section" data-testid="section-admin-medicine-catalogue">
    <div className="dashboard-section-heading">
      <div>
        <span className="eyebrow">Central reference</span>
        <h2>Medicine catalogue</h2>
      </div>
      <span className="data-label">{adminMedicines.data?.length ?? 0} medicines</span>
    </div>

    <p className="section-description">
      Manage the central list of medicines available for pharmacists to select when adding inventory.
    </p>

    <details className="workspace-edit surface">
      <summary><span><Plus size={16} /> Add new medicine</span><ChevronDown size={16} /></summary>
      <form className="workspace-form" onSubmit={submitMedicine} data-testid="form-add-admin-medicine">
        <div>
          <label className="field-label" htmlFor="admin-medicine-code">Medicine code</label>
          <input id="admin-medicine-code" name="code" required minLength={2} maxLength={30} placeholder="e.g. MED-010" data-testid="input-admin-medicine-code" />
        </div>
        <div>
          <label className="field-label" htmlFor="admin-medicine-name">Generic name</label>
          <input id="admin-medicine-name" name="generic_name" required minLength={2} maxLength={140} placeholder="e.g. Paracetamol" data-testid="input-admin-medicine-name" />
        </div>
        <div>
          <label className="field-label" htmlFor="admin-medicine-brands">Brand names</label>
          <input id="admin-medicine-brands" name="brand_names" placeholder="Comma-separated, e.g. Panadol, Calpol" data-testid="input-admin-medicine-brands" />
        </div>
        <div>
          <label className="field-label" htmlFor="admin-medicine-type">Medicine type</label>
          <select id="admin-medicine-type" name="medicine_type" defaultValue="OTC" data-testid="select-admin-medicine-type">
            <option value="OTC">Over the counter (OTC)</option>
            <option value="PRESCRIPTION_ONLY">Prescription only</option>
            <option value="HOME_REMEDY">Home remedy</option>
          </select>
        </div>
        <div>
          <label className="field-label" htmlFor="admin-medicine-form">Medicine form</label>
          <select id="admin-medicine-form" name="form" defaultValue="tablet" data-testid="select-admin-medicine-form">
            <option value="tablet">Tablet</option>
            <option value="capsule">Capsule</option>
            <option value="syrup">Syrup</option>
            <option value="injection">Injection</option>
            <option value="cream">Cream</option>
            <option value="gel">Gel</option>
            <option value="spray">Spray</option>
            <option value="sachets">Sachets</option>
            <option value="other">Other</option>
          </select>
        </div>
        <div className="workspace-form-wide">
          <button type="submit" disabled={addMedicine.isPending} data-testid="button-add-admin-medicine">
            {addMedicine.isPending ? 'Adding medicine...' : 'Add medicine to catalogue'}
          </button>
        </div>
      </form>
      {addMedicine.isError && <p className="inline-error" role="alert" data-testid="status-add-admin-medicine-error">The medicine could not be added. Check that its code and generic name are unique.</p>}
      {addMedicine.isSuccess && <p className="mutation-success" role="status" data-testid="status-add-admin-medicine-success">Medicine added to the central catalogue.</p>}
      <p className="form-note">Only catalogue details are entered here. Dosage, contraindications and other clinical guidance must be reviewed separately by qualified professionals.</p>
    </details>

    <div className="dashboard-section-heading">
      <div><h3>Existing medicines</h3></div>
    </div>
    {adminMedicines.isLoading ? <LoadingBlock /> : adminMedicines.isError ? <ErrorPanel retry={() => adminMedicines.refetch()} message="The medicine catalogue could not be loaded." /> : adminMedicines.data?.length ? (
      <div className="table-wrap surface">
        <table>
          <thead><tr><th>Code</th><th>Generic name</th><th>Brand names</th><th>Type</th><th>Form</th></tr></thead>
          <tbody>
            {adminMedicines.data.map(item => (
              <tr key={item.id} data-testid={`row-admin-medicine-${item.id}`}>
                <td><strong>{item.code}</strong></td>
                <td>{item.generic_name}</td>
                <td>{item.brand_names?.length ? item.brand_names.join(', ') : '--'}</td>
                <td>{item.medicine_type.replaceAll('_', ' ')}</td>
                <td>{item.form}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : <div className="empty-compact surface" data-testid="status-admin-medicines-empty">No medicines are in the catalogue yet.</div>}
  </section>



    <section id="admin-activity" className="dashboard-section"><div className="dashboard-section-heading"><div><span className="eyebrow">Service pulse</span><h2>Activity at a glance</h2></div></div>
      {analytics.isLoading ? <LoadingBlock /> : analytics.isError ? <ErrorPanel retry={() => analytics.refetch()} message="Analytics could not be loaded." /> : a ? <div className="metric-grid" data-testid="content-admin-analytics">
        <MetricCard label="Consultations" value={a.total_consultations.toLocaleString()} note="Total to date" icon={<Users size={18} />} />
        <MetricCard label="Urgent flags" value={a.emergency_count.toLocaleString()} note="Emergency signals raised" icon={<CircleAlert size={18} />} />
        <MetricCard label="Low-confidence rate" value={`${(a.low_confidence_rate * (a.low_confidence_rate <= 1 ? 100 : 1)).toFixed(1)}%`} note="Results flagged for caution" icon={<Info size={18} />} />
        <MetricCard label="Helpful feedback" value={`${(a.helpful_rate * (a.helpful_rate <= 1 ? 100 : 1)).toFixed(1)}%`} note="Based on submitted feedback" icon={<HeartHandshake size={18} />} />
        <MetricCard label="Average response" value={`${a.average_response_time_ms} ms`} note="Service response time" icon={<Clock3 size={18} />} />
      </div> : <div className="empty-compact surface">Analytics are not available.</div>}
      {a?.top_diseases?.length ? <div className="top-conditions surface"><strong>Most common result labels</strong><div>{a.top_diseases.map((disease, index) => <span key={`${disease}-${index}`}>{disease}</span>)}</div></div> : null}
    </section>
    <div className="workspace-two-col admin-panels">
      <section id="admin-pharmacists" className="dashboard-section"><div className="dashboard-section-heading"><div><span className="eyebrow">Needs attention</span><h2>Pharmacist applications</h2></div></div>
        {pharmacists.isLoading ? <LoadingBlock /> : pharmacists.isError ? <ErrorPanel retry={() => pharmacists.refetch()} /> : pharmacists.data?.length ? <div className="review-list surface">{pharmacists.data.map((person, index) => <article className="review-row review-row-action" key={person.id} data-testid={`row-pharmacist-${person.id}`}><div className="review-initial">{person.pharmacy_name.slice(0, 1).toUpperCase()}</div><div><strong>{person.pharmacy_name}</strong><span>{person.area || 'Area not provided'} | License {person.license_number}</span></div><span className={`status-badge ${person.status === 'pending' ? 'pending-badge' : ''}`}>{person.status}</span>
            <button className="row-action-button" onClick={() => setSelectedDoctorHistoryId(selectedDoctorHistoryId === person.id ? null : person.id)} aria-expanded={selectedDoctorHistoryId === person.id} data-testid={`button-doctor-history-${person.id}`}>{selectedDoctorHistoryId === person.id ? 'Hide history' : 'View history'}</button>{person.status === 'pending' && <div className="row-actions"><button onClick={() => approve.mutate({ profileId: person.id })} disabled={approve.isPending || reject.isPending} data-testid={`button-approve-pharmacist-${person.id}`}>Approve</button><button className="reject-action" onClick={() => { if (window.confirm('Reject this pharmacist application?')) reject.mutate({ profileId: person.id }); }} disabled={approve.isPending || reject.isPending} data-testid={`button-reject-pharmacist-${person.id}`}>Reject</button></div>}<span className="row-index">{String(index + 1).padStart(2, '0')}</span></article>)}</div> : <div className="empty-compact surface"><Users size={19} /><div><strong>No applications to review</strong><p>There are no pharmacist records to display.</p></div></div>}
        {(approve.isError || reject.isError) && <p className="inline-error" role="alert" data-testid="status-pharmacist-action-error">The application status could not be updated.</p>}
      </section>
      <section id="admin-doctors" className="dashboard-section">
        <div className="dashboard-section-heading">
          <div><span className="eyebrow">Medical team review</span><h2>Doctor applications</h2></div>
        </div>
        {doctors.isLoading ? <LoadingBlock /> : doctors.isError ? <ErrorPanel retry={() => doctors.refetch()} /> : pendingDoctors.length ? <div className="review-list surface">
          {pendingDoctors.map((person, index) => <article className="review-row review-row-action" key={person.id} data-testid={`row-doctor-${person.id}`}>
            <div className="review-initial">{(person.specialty || 'D').slice(0, 1).toUpperCase()}</div>
            <div>
              <strong>{person.specialty || 'Doctor'}</strong>
              <span>License {person.medical_license_number} | {person.area || 'Area not provided'}</span>
              <span>{person.phone || 'Phone not provided'}</span>
            </div>
            <span className={`status-badge ${person.status === 'pending' ? 'pending-badge' : ''}`}>{person.status}</span>
            <button className="row-action-button" onClick={() => setSelectedDoctorHistoryId(selectedDoctorHistoryId === person.id ? null : person.id)} aria-expanded={selectedDoctorHistoryId === person.id} data-testid={`button-doctor-history-${person.id}`}>{selectedDoctorHistoryId === person.id ? 'Hide history' : 'View history'}</button>
            {person.status === 'pending' && <div className="row-actions">
              <button onClick={() => approveDoctor.mutate({ profileId: person.id })} disabled={approveDoctor.isPending || rejectDoctor.isPending} data-testid={`button-approve-doctor-${person.id}`}>Approve</button>
              <button className="reject-action" onClick={() => { if (window.confirm('Reject this doctor application?')) rejectDoctor.mutate({ profileId: person.id }); }} disabled={approveDoctor.isPending || rejectDoctor.isPending} data-testid={`button-reject-doctor-${person.id}`}>Reject</button>
            </div>}
            <span className="row-index">{String(index + 1).padStart(2, '0')}</span>
          </article>)}
        </div> : <div className="empty-compact surface"><Stethoscope size={19} /><div><strong>No doctor applications to review</strong><p>There are no doctor records to display.</p></div></div>}
        {(approveDoctor.isError || rejectDoctor.isError) && <p className="inline-error" role="alert" data-testid="status-doctor-action-error">The doctor application status could not be updated.</p>}
        {selectedDoctorHistoryId && <section className="surface" style={{ padding: '1.25rem', marginTop: '1rem' }} data-testid="panel-doctor-application-history">
          <div className="dashboard-section-heading">
            <div><span className="eyebrow">Application audit trail</span><h3>Doctor application history</h3></div>
            <button className="row-action-button" onClick={() => setSelectedDoctorHistoryId(null)} data-testid="button-close-doctor-history">Close</button>
          </div>
          {doctorApplicationHistory.isLoading ? <LoadingBlock /> : doctorApplicationHistory.isError ? <ErrorPanel retry={() => doctorApplicationHistory.refetch()} message="Doctor application history could not be loaded." /> : doctorApplicationHistory.data?.length ? <div className="alert-list">
            {doctorApplicationHistory.data.map(event => <article className="alert-row" key={event.id}>
              <span className={`status-badge ${event.action === 'doctor.approved' ? '' : 'pending-badge'}`}>{event.action === 'doctor.approved' ? 'Approved' : 'Rejected'}</span>
              <div><strong>{event.action === 'doctor.approved' ? 'Application approved' : 'Application rejected'}</strong><p>Administrator: {event.administrator_full_name || event.administrator_username}</p><span>{new Date(event.created_at).toLocaleString()}</span></div>
            </article>)}
          </div> : <div className="empty-compact"><Stethoscope size={19} /><div><strong>No recorded approval or rejection events</strong><p>There are no administrator decision events recorded for this application.</p></div></div>}
        </section>}
      </section>

      <section id="admin-doctor-management" className="dashboard-section">
        <div className="dashboard-section-heading">
          <div><span className="eyebrow">Registered healthcare professionals</span><h2>Doctor Management</h2></div>
          <span className="data-label">{managedDoctors.length} doctors</span>
        </div>
        <div className="surface" style={{ padding: '16px', marginBottom: '16px' }}>
          <div className="form-grid">
            <label>Search doctors
              <input value={doctorSearch} onChange={event => setDoctorSearch(event.target.value)} placeholder="Name, username, specialty or license" aria-label="Search doctors" />
            </label>
            <label>Application status
              <select value={doctorStatusFilter} onChange={event => setDoctorStatusFilter(event.target.value as typeof doctorStatusFilter)} aria-label="Filter doctors by application status">
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </select>
            </label>
          </div>
          <p>Total: {(doctors.data ?? []).length} | Pending: {pendingDoctors.length} | Approved: {(doctors.data ?? []).filter(person => person.status === 'approved').length} | Rejected: {(doctors.data ?? []).filter(person => person.status === 'rejected').length}</p>
        </div>
        {doctors.isLoading ? <LoadingBlock /> : doctors.isError ? <ErrorPanel retry={() => doctors.refetch()} /> : managedDoctors.length ? <div className="table-wrap surface">
          <table>
            <thead><tr><th>Doctor</th><th>Username</th><th>Specialty</th><th>License</th><th>Area</th><th>Status</th><th>Account</th><th>Details</th></tr></thead>
            <tbody>{managedDoctors.map(person => <tr key={person.id}>
              <td>{person.full_name || person.username}</td>
              <td>{person.username}</td>
              <td>{person.specialty}</td>
              <td>{person.medical_license_number}</td>
              <td>{person.area}</td>
              <td><span className={`status-badge ${person.status === 'pending' ? 'pending-badge' : ''}`}>{person.status}</span></td>
              <td>{person.account_active ? 'Active' : 'Inactive'}</td>
              <td><button className="row-action-button" onClick={() => setSelectedDoctorProfileId(selectedDoctorProfileId === person.id ? null : person.id)}>{selectedDoctorProfileId === person.id ? 'Close profile' : 'View profile'}</button></td>
            </tr>)}</tbody>
          </table>
        </div> : <div className="empty-compact surface"><Stethoscope size={19} /><div><strong>No doctors found</strong><p>Try changing the search text or status filter.</p></div></div>}
        {selectedDoctorProfile && <section className="dashboard-section surface" style={{ marginTop: '20px', padding: '20px' }}>
          <div className="dashboard-section-heading"><div><span className="eyebrow">Complete registered profile</span><h2>{selectedDoctorProfile.full_name || selectedDoctorProfile.username}</h2></div></div>
          <div className="form-grid">
            <p><strong>Username:</strong> {selectedDoctorProfile.username}</p>
            <p><strong>User ID:</strong> {selectedDoctorProfile.user_id}</p>
            <p><strong>Specialty:</strong> {selectedDoctorProfile.specialty}</p>
            <p><strong>Medical license:</strong> {selectedDoctorProfile.medical_license_number}</p>
            <p><strong>Area:</strong> {selectedDoctorProfile.area}</p>
            <p><strong>Phone:</strong> {selectedDoctorProfile.phone || 'Not provided'}</p>
            <p><strong>Application status:</strong> {selectedDoctorProfile.status}</p>
            <p><strong>Account status:</strong> {selectedDoctorProfile.account_active ? 'Active' : 'Inactive'}</p>
            <p><strong>Registered:</strong> {new Date(selectedDoctorProfile.registered_at).toLocaleString()}</p>
          </div>
          <h3>Approval and rejection history</h3>
          {doctorProfileHistory.isLoading ? <LoadingBlock /> : doctorProfileHistory.isError ? <ErrorPanel retry={() => doctorProfileHistory.refetch()} /> : doctorProfileHistory.data?.length ? <div className="alert-list">{doctorProfileHistory.data.map(event => <article className="alert-row" key={event.id}>
            <span className={`status-badge ${event.action === 'doctor.approved' ? '' : 'pending-badge'}`}>{event.action === 'doctor.approved' ? 'Approved' : 'Rejected'}</span>
            <div><strong>{event.action === 'doctor.approved' ? 'Application approved' : 'Application rejected'}</strong><p>Administrator: {event.administrator_full_name || event.administrator_username}</p><span>{new Date(event.created_at).toLocaleString()}</span></div>
          </article>)}</div> : <div className="empty-compact"><strong>No recorded approval or rejection events</strong><p>No administrator decision events are recorded for this doctor.</p></div>}
        </section>}
      </section>

      <section id="admin-alerts" className="dashboard-section">
        <div className="dashboard-section-heading">
          <div><span className="eyebrow">Safety monitoring</span><h2>Emergency signals</h2></div>
        </div>
        {alerts.isLoading ? <LoadingBlock /> : alerts.isError ? <ErrorPanel retry={() => alerts.refetch()} /> : alerts.data?.length ? (
          <div className="alert-list surface">
            {alerts.data.map(alert => {
              const isHistoryOpen = selectedEmergencyAlertId === alert.id;
              const history = emergencyPatientHistory.data;
              return (
                <article className={`admin-emergency-alert ${isHistoryOpen ? 'history-expanded' : ''}`} key={alert.id} data-testid={`row-emergency-alert-${alert.id}`}>
                  <div className="alert-row">
                    <span className={`alert-severity severity-${alert.severity}`}><CircleAlert size={16} /></span>
                    <div>
                      <strong>{alert.area || 'Area not provided'}</strong>
                      <p>{alert.symptoms_summary}</p>
                      <span>{new Date(alert.created_at).toLocaleString()}</span>
                    </div>
                    <span className={`alert-state state-${alert.status}`}>{alert.status}</span>
                    {alert.status === 'open' && <button className="row-action-button" onClick={() => acknowledge.mutate({ alertId: alert.id })} disabled={acknowledge.isPending} data-testid={`button-acknowledge-alert-${alert.id}`}>Acknowledge</button>}
                  </div>
                  <div className="admin-emergency-actions">
                    <button
                      type="button"
                      className="row-action-button"
                      aria-expanded={isHistoryOpen}
                      onClick={() => setSelectedEmergencyAlertId(isHistoryOpen ? null : alert.id)}
                      data-testid={`button-patient-history-${alert.id}`}
                    >
                      {isHistoryOpen ? 'Hide patient history' : 'View patient history'}
                    </button>
                  </div>
                  {isHistoryOpen && (
                    <div className="admin-emergency-history" data-testid={`panel-patient-history-${alert.id}`}>
                      <div className="admin-emergency-history-heading">
                        <div><span className="eyebrow">Linked patient record</span><h3>Patient medical history</h3></div>
                        <span className="admin-history-readonly"><LockKeyhole size={13} /> Read only</span>
                      </div>
                      {emergencyPatientHistory.isLoading ? <LoadingBlock /> : emergencyPatientHistory.isError ? (
                        <ErrorPanel retry={() => emergencyPatientHistory.refetch()} />
                      ) : !history || history.alert_id !== alert.id || !history.patient_found ? (
                        <div className="empty-compact">
                          <Info size={18} />
                          <div><strong>No linked patient history available</strong><p>This alert may have been submitted anonymously, or its original consultation is no longer available.</p></div>
                        </div>
                      ) : (
                        <>
                          <div className="admin-patient-overview">
                            <div><span>Patient name</span><strong>{history.full_name || 'Name not provided'}</strong></div>
                            <div><span>Username</span><strong>{history.username || 'Not available'}</strong></div>
                            <div><span>Area</span><strong>{history.area || 'Not provided'}</strong></div>
                            <div><span>Age group</span><strong>{history.age_group || 'Not provided'}</strong></div>
                          </div>
                          <div className="admin-patient-history-title">
                            <h4>Previous consultations</h4>
                            <span>{history.consultations.length} records</span>
                          </div>
                          {history.consultations.length ? (
                            <div className="admin-consultation-history">
                              {history.consultations.map(record => (
                                <div className="admin-consultation-record" key={record.id}>
                                  <div className="admin-consultation-record-heading">
                                    <strong>{new Date(record.created_at).toLocaleString()}</strong>
                                    {record.emergency && <span className="alert-state state-open">Emergency</span>}
                                  </div>
                                  <p><strong>Symptoms:</strong> {record.symptoms.length ? record.symptoms.join(', ') : 'Not recorded'}</p>
                                  <p><strong>Top AI-generated suggestion:</strong> {record.top_diagnosis || 'No suggestion recorded'}</p>
                                  <p><strong>Model confidence:</strong> {Number.isFinite(record.confidence) ? `${Math.round(record.confidence * 100)}%` : 'Not available'}</p>
                                </div>
                              ))}
                            </div>
                          ) : <div className="empty-compact">No previous consultations are recorded for this patient.</div>}
                          <p className="admin-history-disclaimer"><Info size={14} /> Historical AI-generated suggestions are not clinician-confirmed diagnoses. This information is provided for authorized administrative review only.</p>
                        </>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : <div className="empty-compact surface"><ShieldCheck size={19} /><div><strong>No emergency alerts</strong><p>There are no alerts to display.</p></div></div>}
        {acknowledge.isError && <p className="inline-error" role="alert">The alert could not be acknowledged.</p>}
      </section>
    </div>
    <div className="workspace-two-col admin-panels">
      <section id="admin-knowledge" className="dashboard-section"><div className="dashboard-section-heading"><div><span className="eyebrow">Clinical reference</span><h2>Knowledge base</h2></div><span className="data-label">{knowledge.data?.length ?? "--"} records</span></div>
        {knowledge.isLoading ? <LoadingBlock /> : knowledge.isError ? <ErrorPanel retry={() => knowledge.refetch()} /> : knowledge.data?.length ? <div className="knowledge-list surface">{knowledge.data.map(record => <details key={record.id} className="knowledge-row" data-testid={`row-knowledge-${record.id}`}><summary><div><strong>{record.disease}</strong><span>{record.symptoms.join(' | ')}</span></div><ChevronDown size={16} /></summary><div className="knowledge-details"><p><strong>Medicine reference:</strong> {record.medicine || 'Not specified'}</p><p><strong>Severity indicator:</strong> {record.severity} | <strong>Requires doctor:</strong> {record.requires_doctor ? 'Yes' : 'No'}</p></div></details>)}</div> : <div className="empty-compact surface">No knowledge records are available.</div>}
        <details className="workspace-edit surface"><summary><span><Plus size={16} /> Add knowledge record</span><ChevronDown size={16} /></summary>
          <form className="workspace-form" onSubmit={submitKnowledge} data-testid="form-add-knowledge">
            <div><label className="field-label" htmlFor="knowledge-disease">Condition name</label><input id="knowledge-disease" name="disease_name" required data-testid="input-knowledge-disease" /></div>
            <div><label className="field-label" htmlFor="knowledge-symptoms">Symptoms</label><input id="knowledge-symptoms" name="symptoms" required data-testid="input-knowledge-symptoms" /></div>
            <div className="workspace-form-wide"><label className="field-label" htmlFor="knowledge-medicine">Recommended medicine reference</label><input id="knowledge-medicine" name="recommended_medicine" required data-testid="input-knowledge-medicine" /></div>
            <p className="workspace-warning"><Info size={14} /> Enter only reviewed reference content. This prototype has no clinician-review workflow.</p>
            <Button type="submit" disabled={addKnowledge.isPending} testId="button-add-knowledge">{addKnowledge.isPending ? 'Submitting…' : 'Add reference'} <Plus size={15} /></Button>
          </form>
          {addKnowledge.isError && <p className="inline-error" role="alert" data-testid="status-add-knowledge-error">The record could not be added.</p>}
        </details>
      </section>
      <section id="admin-model" className="dashboard-section"><div className="dashboard-section-heading"><div><span className="eyebrow">Model monitoring</span><h2>Current model metrics</h2></div></div>
        {metrics.isLoading ? <LoadingBlock /> : metrics.isError ? <ErrorPanel retry={() => metrics.refetch()} message="Model metrics are not available." /> : m ? <><div className="model-card surface" data-testid="content-model-metrics"><div className="model-heading"><div><strong>{m.version}</strong><span>{m.model_type}</span></div><span className={`model-mode ${m.is_limited_mode ? 'limited-mode' : ''}`}>{m.is_limited_mode ? 'Limited mode' : 'Standard mode'}</span></div><div className="model-metrics">{[['Accuracy', m.accuracy], ['Precision', m.precision], ['Recall', m.recall], ['F1 score', m.f1], ['Top-three accuracy', m.top3_accuracy]].map(([label, value]) => <div key={String(label)}><span>{label}</span><strong>{typeof value === 'number' ? `${(value * (value <= 1 ? 100 : 1)).toFixed(1)}%` : value}</strong></div>)}</div><p className="model-trained">Last trained {new Date(m.trained_at).toLocaleDateString()}</p><div className="model-caveat"><Info size={15} /> Evaluation measures are provisional and are not evidence of clinical effectiveness.</div></div><Button className="retrain-button" onClick={() => { if (window.confirm('Request model retraining using the configured training data?')) retrain.mutate(); }} disabled={retrain.isPending} variant="outline" testId="button-retrain-model">{retrain.isPending ? 'Retraining…' : 'Request model retraining'} <Activity size={15} /></Button>{retrain.isError && <p className="inline-error" role="alert" data-testid="status-retrain-error">Retraining could not be started.</p>}{retrain.isSuccess && <p className="mutation-success" role="status" data-testid="status-retrain-success">Model metrics refreshed from the service.</p>}</> : <div className="empty-compact surface">Model metrics are not available.</div>}
      </section>
    </div>
    <section id="admin-settings" className="dashboard-section admin-settings-section">
      <div className="dashboard-section-heading">
        <div>
          <span className="eyebrow">Account preferences</span>
          <h2>Administrator settings</h2>
        </div>
        <Settings size={21} />
      </div>

      <div className="admin-settings-grid">
        <div className="admin-setting-card surface">
          <span className="admin-setting-label">Administrator account</span>
          <strong>{current.data.full_name || current.data.username}</strong>
          <span>{current.data.username}</span>
          <span className="admin-role-label">Administrator</span>
        </div>

        <div className="admin-setting-card surface admin-password-card">
          <span className="admin-setting-label">Account security</span>
          <strong>Change password</strong>
          <p>Update your administrator password securely. Your current password is required.</p>

          {passwordMessage && (
            <div className="notice notice-soft admin-password-feedback" role="status" aria-live="polite">
              <ShieldCheck size={17} />
              <p>{passwordMessage}</p>
            </div>
          )}

          {passwordError && (
            <div className="notice notice-warm admin-password-feedback" role="alert" aria-live="assertive">
              <CircleAlert size={17} />
              <p>{passwordError}</p>
            </div>
          )}

          <form className="stack-form admin-password-form" onSubmit={submitPasswordChange}>
            <div>
              <label className="field-label" htmlFor="admin-current-password">Current password</label>
              <input
                id="admin-current-password"
                type="password"
                autoComplete="current-password"
                value={passwordFields.currentPassword}
                onChange={(event) => setPasswordFields((previous) => ({ ...previous, currentPassword: event.target.value }))}
                required
                maxLength={128}
              />
            </div>

            <div>
              <label className="field-label" htmlFor="admin-new-password">New password</label>
              <input
                id="admin-new-password"
                type="password"
                autoComplete="new-password"
                value={passwordFields.newPassword}
                onChange={(event) => setPasswordFields((previous) => ({ ...previous, newPassword: event.target.value }))}
                required
                minLength={8}
                maxLength={128}
              />
              <span className="field-hint">Use at least 8 characters.</span>
            </div>

            <div>
              <label className="field-label" htmlFor="admin-confirm-password">Confirm new password</label>
              <input
                id="admin-confirm-password"
                type="password"
                autoComplete="new-password"
                value={passwordFields.confirmPassword}
                onChange={(event) => setPasswordFields((previous) => ({ ...previous, confirmPassword: event.target.value }))}
                required
                minLength={8}
                maxLength={128}
              />
            </div>

            <button
              type="submit"
              className="button button-primary"
              disabled={passwordChange.isPending}
            >
              <LockKeyhole size={16} />
              {passwordChange.isPending ? 'Updating password...' : 'Update password'}
            </button>
          </form>
        </div>

        <div className="admin-setting-card surface">
          <label className="field-label" htmlFor="admin-theme-select">Appearance</label>
          <p>Choose how AI Health Community Assistant looks across the application.</p>
          <select
            id="admin-theme-select"
            defaultValue={window.localStorage.getItem('carepath_theme') || 'system'}
            onChange={event => {
              window.dispatchEvent(
                new CustomEvent('admin-theme-change', { detail: event.target.value })
              );
            }}
            data-testid="select-admin-theme"
          >
            <option value="system">System theme</option>
            <option value="light">Light mode</option>
            <option value="dark">Dark mode</option>
          </select>
        </div>
      </div>
    </section>

    <div className="admin-footer-note"><ShieldCheck size={16} /> Changes use the configured programme endpoints. Clinical content remains provisional until reviewed by qualified professionals.</div>
  </div>
</div>
</div>;
}

type DoctorSection =
  | 'overview'
  | 'patients'
  | 'appointments'
  | 'consultations'
  | 'ai'
  | 'prescriptions'
  | 'referrals'
  | 'profile'
  | 'settings';

function DoctorPage() {
  const queryClient = useQueryClient();
  const [, setLocation] = useLocation();
  const [activeSection, setActiveSection] = useState<DoctorSection>('overview');
  const passwordChange = useChangeAdminPassword();
  const [passwordFields, setPasswordFields] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordMessage, setPasswordMessage] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [patientSearch, setPatientSearch] = useState('');
  const [clinicalNoteId, setClinicalNoteId] = useState<string | null>(null);
  const [clinicalNoteAppointmentId, setClinicalNoteAppointmentId] = useState('');
  const [clinicalNoteSymptoms, setClinicalNoteSymptoms] = useState('');
  const [clinicalNoteObservations, setClinicalNoteObservations] = useState('');
  const [clinicalNoteAssessment, setClinicalNoteAssessment] = useState('');
  const [clinicalNoteTreatmentPlan, setClinicalNoteTreatmentPlan] = useState('');
  const [clinicalNoteFollowUpDate, setClinicalNoteFollowUpDate] = useState('');
  const [clinicalNoteFeedback, setClinicalNoteFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const [selectedReferralId, setSelectedReferralId] = useState<string | null>(null);
  const [referralStatusNote, setReferralStatusNote] = useState('');
  const [referralFeedback, setReferralFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [referralDraft, setReferralDraft] = useState({
    destination_name: '',
    destination_type: 'hospital' as 'hospital' | 'clinic' | 'specialist' | 'other',
    specialty: '',
    reason: '',
    clinical_notes: '',
    urgency: 'routine' as 'routine' | 'soon' | 'urgent' | 'emergency',
    follow_up_date: '',
  });
  const [prescriptionDraftRows, setPrescriptionDraftRows] = useState<Array<{
    id: number;
    medication: string;
    dosage: string;
    route: string;
    frequency: string;
    duration: string;
    quantity: string;
    instructions: string;
  }>>([{ id: 1, medication: '', dosage: '', route: 'Oral', frequency: '', duration: '', quantity: '', instructions: '' }]);
  const [prescriptionDraftReviewed, setPrescriptionDraftReviewed] = useState(false);
  const [prescriptionDraftFeedback, setPrescriptionDraftFeedback] = useState('');
  const [recommendationTitle, setRecommendationTitle] = useState('');
  const [recommendationContent, setRecommendationContent] = useState('');
  const [recommendationFollowUpDate, setRecommendationFollowUpDate] = useState('');
  const [appointmentActionFeedback, setAppointmentActionFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const doctorDiagnose = useDiagnoseSymptoms();
  const [doctorAssessmentText, setDoctorAssessmentText] = useState('');
  const [doctorAssessmentAge, setDoctorAssessmentAge] = useState('');
  const [doctorAssessmentPregnant, setDoctorAssessmentPregnant] = useState(false);
  const [doctorAssessmentAllergies, setDoctorAssessmentAllergies] = useState('');
  const [doctorAssessmentMeds, setDoctorAssessmentMeds] = useState('');
  const [doctorAssessmentArea, setDoctorAssessmentArea] = useState('');
  const [doctorAssessmentResult, setDoctorAssessmentResult] = useState<DiagnoseResult | null>(null);
  const [doctorAssessmentError, setDoctorAssessmentError] = useState('');

  const submitDoctorAssessment = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setDoctorAssessmentError('');
    setDoctorAssessmentResult(null);

    const text = doctorAssessmentText.trim();
    const age = Number(doctorAssessmentAge);

    if (text.length < 3) {
      setDoctorAssessmentError('Please enter the patient’s symptoms and relevant clinical details.');
      return;
    }

    if (!doctorAssessmentAge.trim() || !Number.isFinite(age) || age < 18 || age > 120) {
      setDoctorAssessmentError('Enter a valid patient age between 18 and 120 years.');
      return;
    }

    const payload: DiagnoseInput = {
      text,
      age_years: age,
      age_group: age >= 65 ? 'elderly' : 'adult',
      is_pregnant: doctorAssessmentPregnant,
      allergies: doctorAssessmentAllergies.split(',').map(value => value.trim()).filter(Boolean),
      current_medications: doctorAssessmentMeds.split(',').map(value => value.trim()).filter(Boolean),
      area: doctorAssessmentArea.trim() || undefined,
      continue_after_emergency: true,
      notify_pharmacies: false,
    };

    doctorDiagnose.mutate(
      { data: payload },
      {
        onSuccess: result => {
          setDoctorAssessmentResult(result);
          queryClient.invalidateQueries({ queryKey: getGetConsultationsApiConsultationsGetQueryKey() });
        },
        onError: error => {
          setDoctorAssessmentError(
            error instanceof Error ? error.message : 'Assessment request failed. Please try again.'
          );
        },
      }
    );
  };

  const current = useGetCurrentUserApiAuthMeGet({
    query: {
      queryKey: getGetCurrentUserApiAuthMeGetQueryKey(),
      retry: false,
    },
  });

  const doctorProfile = useGetDoctorProfile({
    query: {
      queryKey: getGetDoctorProfileQueryKey(),
      enabled: current.data?.role === 'doctor',
      retry: false,
    },
  });

  const user = current.data;
  const doctorStatus = doctorProfile.data?.status ?? user?.status;
  const isDoctorApproved = doctorStatus === 'approved' || doctorStatus === 'active';

  const [diseaseMedicineReviewNotes, setDiseaseMedicineReviewNotes] = useState<Record<string, string>>({});
  const [diseaseMedicineReviewFeedback, setDiseaseMedicineReviewFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const diseaseMedicineReviewQueue = useQuery<AdminDiseaseMedicineView[]>({
    queryKey: ['doctor', 'disease-medicine-review-queue'],
    queryFn: () => customFetch<AdminDiseaseMedicineView[]>(
      '/api/doctor/disease-medicine-mappings',
      { responseType: 'json' }
    ),
    enabled: user?.role === 'doctor' && isDoctorApproved,
    retry: false,
  });

  const diseaseMedicineReviewMutation = useMutation({
    mutationFn: ({
      mappingId,
      decision,
      review_notes,
    }: {
      mappingId: string;
      decision: 'approved' | 'rejected';
      review_notes: string;
    }) => customFetch<AdminDiseaseMedicineView>(
      `/api/doctor/disease-medicine-mappings/${encodeURIComponent(mappingId)}/review`,
      {
        method: 'POST',
        responseType: 'json',
        body: JSON.stringify({ decision, review_notes }),
      }
    ),
    onSuccess: (_data, variables) => {
      setDiseaseMedicineReviewNotes(previous => ({
        ...previous,
        [variables.mappingId]: '',
      }));
      setDiseaseMedicineReviewFeedback({
        type: 'success',
        message: variables.decision === 'approved'
          ? 'The disease?medicine relationship has been approved.'
          : 'The disease?medicine relationship has been rejected.',
      });
      queryClient.invalidateQueries({
        queryKey: ['doctor', 'disease-medicine-review-queue'],
      });
    },
    onError: (error: unknown) => {
      setDiseaseMedicineReviewFeedback({
        type: 'error',
        message: error instanceof Error
          ? error.message
          : 'The review could not be submitted. Please try again.',
      });
    },
  });
  const updateDoctorProfile = useUpdateDoctorProfile();
  const [profileFields, setProfileFields] = useState({
    full_name: '',
    area: '',
    phone: '',
  });
  const [profileMessage, setProfileMessage] = useState('');
  const [profileError, setProfileError] = useState('');
  const [profileInitialized, setProfileInitialized] = useState(false);

  useEffect(() => {
    if (!profileInitialized && doctorProfile.data && user) {
      setProfileFields({
        full_name: user.full_name || '',
        area: doctorProfile.data.area || user.area || '',
        phone: doctorProfile.data.phone || '',
      });
      setProfileInitialized(true);
    }
  }, [doctorProfile.data, user, profileInitialized]);
  const submitDoctorProfile = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileError('');
    setProfileMessage('');

    const full_name = profileFields.full_name.trim();
    const area = profileFields.area.trim();
    const phone = profileFields.phone.trim();

    if (full_name.length < 2) {
      setProfileError('Full name must contain at least 2 characters.');
      return;
    }
    if (area.length < 2) {
      setProfileError('Community / area must contain at least 2 characters.');
      return;
    }
    if (phone.length > 50) {
      setProfileError('Phone number must be 50 characters or fewer.');
      return;
    }

    updateDoctorProfile.mutate(
      { data: { full_name, area, phone } },
      {
        onSuccess: async () => {
          await Promise.all([
            queryClient.invalidateQueries({ queryKey: getGetDoctorProfileQueryKey() }),
            queryClient.invalidateQueries({ queryKey: getGetCurrentUserApiAuthMeGetQueryKey() }),
          ]);
          setProfileMessage('Your professional profile has been updated successfully.');
          setProfileFields({ full_name, area, phone });
        },
        onError: (error) => {
          setProfileError(
            error instanceof Error
              ? error.message
              : 'Unable to update your professional profile. Please try again.'
          );
        },
      }
    );
  };
  const doctorAppointments = useGetDoctorAppointmentsApiDoctorAppointmentsGet({
    query: {
      queryKey: getGetDoctorAppointmentsApiDoctorAppointmentsGetQueryKey(),
      enabled: user?.role === 'doctor' && isDoctorApproved,
      retry: false,
    },
  });

  const respondToAppointment = useRespondToAppointmentApiDoctorAppointmentsAppointmentIdRespondPost();

  const proposeAppointmentReschedule = useProposeAppointmentRescheduleApiDoctorAppointmentsAppointmentIdReschedulePost();

  const doctorPatients = useGetDoctorPatients({
    query: {
      queryKey: getGetDoctorPatientsQueryKey(),
      enabled: user?.role === 'doctor' && isDoctorApproved,
      retry: false,
    },
  });

  const patientHistory = useGetDoctorPatientHistory(selectedPatientId ?? '', {
    query: {
      queryKey: getGetDoctorPatientHistoryQueryKey(selectedPatientId ?? ''),
      enabled: user?.role === 'doctor' && isDoctorApproved && !!selectedPatientId,
      retry: false,
    },
  });

  const doctorClinicalNotes = useGetDoctorClinicalNotes(
    selectedPatientId ? { patient_user_id: selectedPatientId } : undefined,
    {
      query: {
        queryKey: getGetDoctorClinicalNotesQueryKey(
          selectedPatientId ? { patient_user_id: selectedPatientId } : undefined
        ),
        enabled: user?.role === 'doctor' && isDoctorApproved && !!selectedPatientId,
        retry: false,
      },
    },
  );

  const patientCareRecommendations = useGetDoctorCareRecommendations(selectedPatientId ?? '', {
    query: {
      queryKey: getGetDoctorCareRecommendationsQueryKey(selectedPatientId ?? ''),
      enabled: user?.role === 'doctor' && isDoctorApproved && !!selectedPatientId,
      retry: false,
    },
  });
  const doctorIssuedPrescriptions = useGetDoctorIssuedPrescriptions(selectedPatientId ?? '', {
    query: {
      queryKey: getGetDoctorIssuedPrescriptionsQueryKey(selectedPatientId ?? ''),
      enabled: user?.role === 'doctor' && isDoctorApproved && !!selectedPatientId,
      retry: false,
    },
  });
  const doctorReferrals = useGetDoctorPatientReferrals(selectedPatientId ?? '', {
    query: {
      queryKey: getGetDoctorPatientReferralsQueryKey(selectedPatientId ?? ''),
      enabled: user?.role === 'doctor' && isDoctorApproved && !!selectedPatientId,
      retry: false,
    },
  });
  const selectedDoctorReferral = useGetDoctorPatientReferral(
    selectedPatientId ?? '',
    selectedReferralId ?? '',
    {
      query: {
        queryKey: getGetDoctorPatientReferralQueryKey(selectedPatientId ?? '', selectedReferralId ?? ''),
        enabled: user?.role === 'doctor' && isDoctorApproved && !!selectedPatientId && !!selectedReferralId,
        retry: false,
      },
    },
  );
  const selectedDoctorReferralHistory = useGetDoctorPatientReferralHistory(
    selectedPatientId ?? '',
    selectedReferralId ?? '',
    {
      query: {
        queryKey: getGetDoctorPatientReferralHistoryQueryKey(selectedPatientId ?? '', selectedReferralId ?? ''),
        enabled: user?.role === 'doctor' && isDoctorApproved && !!selectedPatientId && !!selectedReferralId,
        retry: false,
      },
    },
  );
  const createDoctorReferral = useCreateDoctorPatientReferral();
  const updateDoctorReferralStatus = useUpdateDoctorPatientReferralStatus();

  const submitDoctorReferral = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedPatientId || createDoctorReferral.isPending) return;

    setReferralFeedback(null);
    createDoctorReferral.mutate(
      {
        patientUserId: selectedPatientId,
        data: {
          destination_name: referralDraft.destination_name.trim(),
          destination_type: referralDraft.destination_type,
          specialty: referralDraft.specialty.trim(),
          reason: referralDraft.reason.trim(),
          clinical_notes: referralDraft.clinical_notes.trim(),
          urgency: referralDraft.urgency,
          follow_up_date: referralDraft.follow_up_date
            ? new Date(`${referralDraft.follow_up_date}T00:00:00`).toISOString()
            : null,
        },
      },
      {
        onSuccess: async (result) => {
          setReferralDraft({
            destination_name: '',
            destination_type: 'hospital',
            specialty: '',
            reason: '',
            clinical_notes: '',
            urgency: 'routine',
            follow_up_date: '',
          });
          setSelectedReferralId(result.id);
          setReferralFeedback({ type: 'success', message: 'Referral sent to patient successfully.' });
          await queryClient.invalidateQueries({
            queryKey: getGetDoctorPatientReferralsQueryKey(selectedPatientId),
          });
        },
        onError: (error) => {
          setReferralFeedback({
            type: 'error',
            message: error instanceof Error ? error.message : 'Unable to create the referral. Please try again.',
          });
        },
      },
    );
  };

  const changeDoctorReferralStatus = (
    status: 'accepted' | 'declined' | 'completed' | 'cancelled',
  ) => {
    if (!selectedPatientId || !selectedReferralId || updateDoctorReferralStatus.isPending) return;

    updateDoctorReferralStatus.mutate(
      {
        patientUserId: selectedPatientId,
        referralId: selectedReferralId,
        data: { status, note: referralStatusNote.trim() },
      },
      {
        onSuccess: async () => {
          setReferralStatusNote('');
          setReferralFeedback({ type: 'success', message: `Referral status updated to ${status}.` });
          await Promise.all([
            queryClient.invalidateQueries({
              queryKey: getGetDoctorPatientReferralsQueryKey(selectedPatientId),
            }),
            queryClient.invalidateQueries({
              queryKey: getGetDoctorPatientReferralQueryKey(selectedPatientId, selectedReferralId),
            }),
            queryClient.invalidateQueries({
              queryKey: getGetDoctorPatientReferralHistoryQueryKey(selectedPatientId, selectedReferralId),
            }),
          ]);
        },
        onError: (error) => {
          setReferralFeedback({
            type: 'error',
            message: error instanceof Error ? error.message : 'Unable to update referral status. Please try again.',
          });
        },
      },
    );
  };

  const createClinicalNote = useCreateDoctorClinicalNote();
  const updateClinicalNote = useUpdateDoctorClinicalNote();
  const completeClinicalNote = useCompleteDoctorClinicalNote();
  const shareClinicalNote = useShareDoctorClinicalNoteApiDoctorClinicalNotesNoteIdSharePost();

  const resetClinicalNoteEditor = () => {
    setClinicalNoteId(null);
    setClinicalNoteAppointmentId('');
    setClinicalNoteSymptoms('');
    setClinicalNoteObservations('');
    setClinicalNoteAssessment('');
    setClinicalNoteTreatmentPlan('');
    setClinicalNoteFollowUpDate('');
    setClinicalNoteFeedback(null);
  };

  const refreshClinicalNotes = async () => {
    await queryClient.invalidateQueries({
      queryKey: getGetDoctorClinicalNotesQueryKey(
        selectedPatientId ? { patient_user_id: selectedPatientId } : undefined
      ),
    });
  };

  const saveClinicalNote = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selectedPatientId) {
      setClinicalNoteFeedback({ type: 'error', message: 'Select an approved patient first.' });
      return;
    }

    const data = {
      symptoms: clinicalNoteSymptoms.trim(),
      observations: clinicalNoteObservations.trim(),
      assessment: clinicalNoteAssessment.trim(),
      treatment_plan: clinicalNoteTreatmentPlan.trim(),
      follow_up_date: clinicalNoteFollowUpDate
        ? new Date(`${clinicalNoteFollowUpDate}T00:00:00`).toISOString()
        : null,
    };

    setClinicalNoteFeedback(null);

    const onSuccess = async (result: { id: string }) => {
      setClinicalNoteId(result.id);
      setClinicalNoteFeedback({ type: 'success', message: 'Clinical note draft saved successfully.' });
      await refreshClinicalNotes();
    };

    const onError = (error: unknown) => {
      setClinicalNoteFeedback({
        type: 'error',
        message: error instanceof Error ? error.message : 'Unable to save the clinical note. Please try again.',
      });
    };

    if (clinicalNoteId) {
      updateClinicalNote.mutate(
        { noteId: clinicalNoteId, data },
        { onSuccess, onError },
      );
    } else {
      createClinicalNote.mutate(
        {
          data: {
            patient_user_id: selectedPatientId,
            appointment_id: clinicalNoteAppointmentId || null,
            ...data,
          },
        },
        { onSuccess, onError },
      );
    }
  };

  const finishClinicalNote = (noteId: string) => {
    if (!clinicalNoteAssessment.trim() && !clinicalNoteTreatmentPlan.trim()) {
      setClinicalNoteFeedback({
        type: 'error',
        message: 'Add a clinical assessment or treatment plan before completing this note.',
      });
      return;
    }

    setClinicalNoteFeedback(null);
    completeClinicalNote.mutate(
      { noteId },
      {
        onSuccess: async () => {
          resetClinicalNoteEditor();
          setClinicalNoteFeedback({ type: 'success', message: 'Clinical note marked as completed.' });
          await refreshClinicalNotes();
        },
        onError: (error) => {
          setClinicalNoteFeedback({
            type: 'error',
            message: error instanceof Error ? error.message : 'Unable to complete the clinical note.',
          });
        },
      },
    );
  };
  const sendClinicalNoteToPatient = (noteId: string) => {
    setClinicalNoteFeedback(null);
    shareClinicalNote.mutate(
      { noteId },
      {
        onSuccess: async () => {
          setClinicalNoteFeedback({
            type: 'success',
            message: 'Consultation shared securely with the patient.',
          });
          await refreshClinicalNotes();
        },
        onError: (error) => {
          setClinicalNoteFeedback({
            type: 'error',
            message: error instanceof Error
              ? error.message
              : 'Unable to share this consultation with the patient.',
          });
        },
      },
    );
  };

  const createCareRecommendation = useCreateDoctorCareRecommendation();
  const issuePrescription = useIssueDoctorPrescription();

  const requestPatient = useRequestPatientConnection();
  const [patientUsername, setPatientUsername] = useState('');
  const [patientRequestMessage, setPatientRequestMessage] = useState('');
  const [patientRequestError, setPatientRequestError] = useState('');

  const submitPasswordChange = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPasswordError('');
    setPasswordMessage('');

    if (passwordFields.newPassword.length < 8) {
      setPasswordError('Your new password must contain at least 8 characters.');
      return;
    }

    if (passwordFields.newPassword !== passwordFields.confirmPassword) {
      setPasswordError('The new password and confirmation do not match.');
      return;
    }

    if (passwordFields.newPassword === passwordFields.currentPassword) {
      setPasswordError('Choose a password different from your current password.');
      return;
    }

    passwordChange.mutate(
      {
        data: {
          current_password: passwordFields.currentPassword,
          new_password: passwordFields.newPassword,
        },
      },
      {
        onSuccess: (result) => {
          setPasswordMessage(result.message || 'Password updated successfully.');
          setPasswordFields({
            currentPassword: '',
            newPassword: '',
            confirmPassword: '',
          });
        },
        onError: (error) => {
          setPasswordError(
            error instanceof Error
              ? error.message
              : 'Unable to update your password. Check your current password and try again.'
          );
        },
      }
    );
  };

  const handlePatientRequest = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const username = patientUsername.trim();

    if (!username) {
      setPatientRequestError('Enter the exact patient username.');
      return;
    }

    setPatientRequestMessage('');
    setPatientRequestError('');

    requestPatient.mutate(
      { data: { patient_username: username } },
      {
        onSuccess: () => {
          setPatientUsername('');
          setPatientRequestError('');
          setPatientRequestMessage('Request sent. The patient must approve before appearing in your patient list.');
          doctorPatients.refetch();
        },
        onError: (error: unknown) => {
          const apiError = error as {
            data?: unknown;
            status?: number;
          };
          const responseData = apiError.data;
          const detail =
            responseData &&
            typeof responseData === 'object' &&
            'detail' in responseData &&
            typeof responseData.detail === 'string'
              ? responseData.detail
              : '';

          const fallbackMessages: Record<number, string> = {
            401: 'Your session has expired. Please sign in again.',
            403: 'Your doctor account is awaiting admin approval or does not have permission.',
            404: 'Active patient account not found. Check the exact username.',
            409: 'A request is already pending or this patient is already connected.',
          };

          setPatientRequestError(
            detail ||
              fallbackMessages[apiError.status ?? 0] ||
              'The request could not be sent. Please try again.'
          );
        },
      }
    );
  };

  const logout = () => {
    window.localStorage.removeItem('carepath_access_token');
    queryClient.clear();
    setLocation('/login');
  };

  const navigation: { id: DoctorSection; label: string; icon: ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <Activity size={18} /> },
    { id: 'patients', label: 'My Patients', icon: <Users size={18} /> },
    { id: 'appointments', label: 'Appointments', icon: <CalendarDays size={18} /> },
    { id: 'consultations', label: 'Consultations', icon: <ClipboardCheck size={18} /> },
    { id: 'ai', label: 'AI Clinical Assistant', icon: <HeartHandshake size={18} /> },
    { id: 'prescriptions', label: 'Prescriptions', icon: <Pill size={18} /> },
    { id: 'referrals', label: 'Referrals', icon: <ArrowRight size={18} /> },
    { id: 'profile', label: 'Professional profile', icon: <UserRound size={18} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={18} /> },
  ];

  const sectionDetails: Record<Exclude<DoctorSection, 'overview' | 'profile' | 'settings'>, { title: string; description: string }> = {
    patients: {
      title: 'Patient management',
      description: 'Secure patient records and patient lists will appear here when the authorized backend endpoints are implemented.',
    },
    appointments: {
      title: 'Appointments',
      description: 'Appointment scheduling and availability will be connected to the secure clinical API.',
    },
    consultations: {
      title: 'Consultations',
      description: 'Clinical consultation records will be available after patient permissions, access controls, and audit logging are implemented.',
    },
    ai: {
      title: 'AI Clinical Assistant',
      description: 'This area is reserved for clinician-reviewed AI assistance. AI output must support--not replace--professional medical judgment.',
    },
    prescriptions: {
      title: 'Prescriptions',
      description: 'Prescription creation and management are not enabled until secure clinical workflows are connected.',
    },
    referrals: {
      title: 'Referrals',
      description: 'Create referrals for approved patients, send specialist and hospital instructions, and track referral status.',
    },
  };

  if (current.isLoading) {
    return <div className="page-wrap"><div className="surface">Checking doctor account access...</div></div>;
  }

  if (!user) {
    return <WorkspaceSignIn kind="doctor" message="Sign in with your doctor account to continue." />;
  }

  if (user.role !== 'doctor') {
    return <WorkspaceSignIn kind="doctor" message="This workspace is restricted to doctor accounts." />;
  }


  return (
    <div className="pharmacy-layout">
      <aside className="pharmacy-sidebar">
        <div className="pharmacy-brand">
          <span className="empty-icon"><Stethoscope size={22} /></span>
          <div>
            <strong>Doctor Workspace</strong>
            <small>Clinical portal</small>
          </div>
        </div>

        <nav className="pharmacy-nav" aria-label="Doctor workspace navigation">
          {navigation.map(item => (
            <button
              key={item.id}
              aria-current={activeSection === item.id ? 'page' : undefined}
              className={`pharmacy-nav-item ${activeSection === item.id ? 'active' : ''}`}
              disabled={!isDoctorApproved && item.id !== 'overview' && item.id !== 'profile' && item.id !== 'settings'}
              title={!isDoctorApproved && item.id !== 'overview' && item.id !== 'profile' && item.id !== 'settings' ? 'Available after administrator approval' : undefined}
              onClick={() => {
                if (isDoctorApproved || item.id === 'overview' || item.id === 'profile' || item.id === 'settings') {
                  setActiveSection(item.id);
                }
              }}
            >
              <span className="pharmacy-nav-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <button type="button" className="pharmacy-nav-item" onClick={logout}>
          <LogOut size={17} /> Sign out
        </button>
      </aside>

      <main className="pharmacy-main">
        <header className="pharmacy-topbar">
          <div>
            <span className="eyebrow">AI Health Community Assistant</span>
            <h1>Doctor Workspace</h1>
          </div>
          <span className={`status-badge ${doctorStatus === 'pending' ? 'pending-badge' : ''}`}><ShieldCheck size={14} /> {doctorStatus === 'approved' || doctorStatus === 'active' ? 'Verified doctor' : doctorStatus === 'rejected' ? 'Application rejected' : 'Application pending'}</span>
        </header>

        <div className="pharmacy-content">
          {activeSection === 'overview' && (
            <>
              <PageHeading
                eyebrow="Clinical workspace"
                title={`Welcome, ${user.full_name || user.username}`}
                description="Your professional workspace for organized, secure community healthcare."
              />

              <div className="pharmacy-stat-grid">
                <article className="pharmacy-stat-card">
                  <span>Connected patients</span>
                  <strong>{doctorPatients.isLoading ? '...' : doctorPatients.isError ? 'Unavailable' : (doctorPatients.data?.length ?? 0)}</strong>
                  <small>Patients who approved your connection</small>
                </article>
                <article className="pharmacy-stat-card">
                  <span>Total appointments</span>
                  <strong>{doctorAppointments.isLoading ? '...' : doctorAppointments.isError ? 'Unavailable' : (doctorAppointments.data?.length ?? 0)}</strong>
                  <small>Your appointment schedule</small>
                </article>
                <article className="pharmacy-stat-card">
                  <span>Pending appointments</span>
                  <strong>{doctorAppointments.isLoading ? '...' : doctorAppointments.isError ? 'Unavailable' : (doctorAppointments.data ?? []).filter(appointment => appointment.status === 'pending').length}</strong>
                  <small>Requests awaiting your response</small>
                </article>
                <article className="pharmacy-stat-card">
                  <span>Doctor verification</span>
                  <strong>{doctorProfile.isLoading ? 'Checking' : isDoctorApproved ? 'Approved' : doctorStatus === 'rejected' ? 'Rejected' : 'Pending'}</strong>
                  <small>{isDoctorApproved ? 'Clinical services enabled' : 'Clinical services restricted until approval'}</small>
                </article>
              </div>

              <section className="dashboard-section surface">
                <div className="dashboard-section-heading">
                  <div>
                    <span className="eyebrow">Workspace tools</span>
                    <h2>Clinical services</h2>
                  </div>
                </div>
                <div className="pharmacy-quick-actions">
                  {navigation.filter(item => item.id !== 'overview').map(item => (
                    <button
                      type="button"
                      key={item.id}
                      className="button button-secondary"
                      disabled={!isDoctorApproved && item.id !== 'profile' && item.id !== 'settings'}
                      onClick={() => {
                        if (isDoctorApproved || item.id === 'profile' || item.id === 'settings') {
                          setActiveSection(item.id);
                        }
                      }}
                    >
                      {item.label}
                      <ChevronRight size={15} />
                    </button>
                  ))}
                </div>
              </section>

              <div className="notice notice-soft">
                <ShieldCheck size={18} />
                <div>
                  <strong>Privacy and clinical safety</strong>
                  <p>Patient information must only be accessed through authorized, consent-aware clinical services. AI suggestions must be reviewed by a qualified clinician.</p>
                </div>
              </div>
            </>
          )}

          {activeSection === 'patients' && (
            <section className="dashboard-section surface" data-testid="doctor-patients-section">
              <PageHeading
                eyebrow="Consent-based patient access"
                title="My patients"
                description="Only patients who have approved your connection request appear in this list."
              />

              <div className="surface" style={{ padding: '1rem', marginBottom: '1.25rem' }}>
                <h3>Request a patient connection</h3>
                <p>Enter the patient's exact username. The patient must approve your request before they appear below.</p>

                <form onSubmit={handlePatientRequest} data-testid="doctor-patient-request-form">
                  <label htmlFor="doctor-patient-username">Patient username</label>
                  <input
                    id="doctor-patient-username"
                    type="text"
                    value={patientUsername}
                    onChange={event => setPatientUsername(event.target.value)}
                    placeholder="Enter exact patient username"
                    autoComplete="off"
                    required
                  />
                  <button
                    type="submit"
                    className="button button-primary"
                    disabled={requestPatient.isPending || !patientUsername.trim()}
                  >
                    {requestPatient.isPending ? 'Sending request...' : 'Send connection request'}
                  </button>
                </form>

                {patientRequestMessage && (
                  <p className="notice notice-soft" role="status">{patientRequestMessage}</p>
                )}
                {patientRequestError && (
                  <p className="notice notice-soft" role="alert">{patientRequestError}</p>
                )}
              </div>

              <div className="dashboard-section-heading">
                <div>
                  <h3>Approved patients</h3>
                  <p>{doctorPatients.data?.length ?? 0} approved connection(s)</p>
                </div>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => doctorPatients.refetch()}
                  disabled={doctorPatients.isFetching}
                >
                  {doctorPatients.isFetching ? 'Refreshing...' : 'Refresh'}
                </button>
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label htmlFor="doctor-patient-search">Search approved patients</label>
                <input
                  id="doctor-patient-search"
                  type="search"
                  value={patientSearch}
                  onChange={event => setPatientSearch(event.target.value)}
                  placeholder="Search by patient name, username, or area"
                  autoComplete="off"
                />
                <small>
                  Showing {(doctorPatients.data ?? []).filter(patient => {
                    const term = patientSearch.trim().toLowerCase();
                    return !term || [patient.full_name, patient.username, patient.area]
                      .some(value => value?.toLowerCase().includes(term));
                  }).length} of {doctorPatients.data?.length ?? 0} approved patients
                </small>
              </div>

              {doctorPatients.isLoading && <p>Loading approved patients...</p>}

              {doctorPatients.isError && (
                <div className="notice notice-soft" role="alert">
                  <CircleAlert size={18} />
                  <p>Patient list could not be loaded. Please refresh and try again.</p>
                </div>
              )}

              {!doctorPatients.isLoading && !doctorPatients.isError && (
                <>
                  {(doctorPatients.data ?? []).length === 0 && (
                    <div className="empty-state">
                      <span className="empty-icon"><Users size={22} /></span>
                      <h3>No approved patients yet</h3>
                      <p>Patients will appear here only after they approve your connection request.</p>
                    </div>
                  )}

                  {(doctorPatients.data ?? []).length > 0 &&
                    !((doctorPatients.data ?? []).some(patient => {
                      const term = patientSearch.trim().toLowerCase();
                      return !term || [patient.full_name, patient.username, patient.area]
                        .some(value => value?.toLowerCase().includes(term));
                    })) && (
                      <div className="empty-state">
                        <h3>No matching patients</h3>
                        <p>Try another name, username, or area.</p>
                      </div>
                    )}

                  {(doctorPatients.data ?? []).filter(patient => {
                    const term = patientSearch.trim().toLowerCase();
                    return !term || [patient.full_name, patient.username, patient.area]
                      .some(value => value?.toLowerCase().includes(term));
                  }).map(patient => (
                    <button
                      type="button"
                      className="surface"
                      key={patient.id}
                      aria-pressed={selectedPatientId === patient.patient_user_id}
                      onClick={() => setSelectedPatientId(patient.patient_user_id)}
                      style={{
                        display: 'block',
                        width: '100%',
                        padding: '1rem',
                        marginTop: '0.75rem',
                        textAlign: 'left',
                        cursor: 'pointer',
                        border: selectedPatientId === patient.patient_user_id
                          ? '2px solid var(--primary, currentColor)'
                          : undefined,
                      }}
                    >
                      <div className="dashboard-section-heading">
                        <div>
                          <h3>{patient.full_name || patient.username}</h3>
                          <p>Username: {patient.username}</p>
                          {patient.area && <p>Area: {patient.area}</p>}
                        </div>
                        <span className="status-badge">
                          <ShieldCheck size={14} /> Approved
                        </span>
                      </div>
                      <small>Connected {new Date(patient.created_at).toLocaleDateString()}</small>
                      <p style={{ marginBottom: 0, marginTop: '0.5rem' }}>
                        {selectedPatientId === patient.patient_user_id ? 'Viewing consultation history' : 'Select to view consultation history'}
                        <ChevronRight size={15} style={{ verticalAlign: 'middle', marginLeft: '0.35rem' }} />
                      </p>
                    </button>
                  ))}
                </>
              )}

            </section>
          )}

          {activeSection === 'consultations' && (
            <section className="dashboard-section surface" data-testid="doctor-consultations-section">
              <PageHeading
                eyebrow="Secure clinical documentation"
                title="Consultations"
                description="Create, review, and complete clinical notes for patients who have approved your connection."
              />

              <div className="notice notice-soft">
                <ShieldCheck size={18} />
                <p>Clinical notes are doctor-authored records. AI-generated suggestions remain separate and must not be treated as confirmed diagnoses.</p>
              </div>

              <div className="surface" style={{ padding: '1rem', marginBottom: '1.25rem' }}>
                <label htmlFor="consultation-patient-select">Select an approved patient</label>
                <select
                  id="consultation-patient-select"
                  value={selectedPatientId ?? ''}
                  onChange={event => {
                    setSelectedPatientId(event.target.value || null);
                    resetClinicalNoteEditor();
                  }}
                >
                  <option value="">Choose a patient</option>
                  {(doctorPatients.data ?? []).map(patient => (
                    <option key={patient.patient_user_id} value={patient.patient_user_id}>
                      {patient.full_name || patient.username} (@{patient.username})
                    </option>
                  ))}
                </select>
                {doctorPatients.isLoading && <p>Loading approved patients...</p>}
                {doctorPatients.isError && (
                  <p className="notice notice-soft" role="alert">The approved-patient list could not be loaded.</p>
                )}
                {(doctorPatients.data ?? []).length === 0 && !doctorPatients.isLoading && (
                  <p>No approved patients are available. A patient must approve your connection request before you can document a consultation.</p>
                )}
              </div>

              {selectedPatientId && (
                <section
                  className="surface"
                  aria-label="Selected patient consultation history"
                  style={{ padding: '1rem', marginTop: '1.5rem' }}
                >
                  <div className="dashboard-section-heading">
                    <div>
                      <span className="eyebrow">Patient record</span>
                      <h3>
                        {(doctorPatients.data ?? []).find(patient => patient.patient_user_id === selectedPatientId)?.full_name ||
                         (doctorPatients.data ?? []).find(patient => patient.patient_user_id === selectedPatientId)?.username ||
                         'Selected patient'}
                      </h3>
                      <p>Consultation history</p>
                    </div>
                    <button
                      type="button"
                      className="button button-secondary"
                      onClick={() => setSelectedPatientId(null)}
                    >
                      Close details
                    </button>
                  </div>

                  <div className="notice notice-soft">
                    <Info size={18} />
                    <p>AI-generated suggestions are not confirmed diagnoses. Review the original clinical context and use professional judgment.</p>
                  </div>

                  {patientHistory.isLoading && (
                    <p role="status">Loading consultation history...</p>
                  )}

                  {patientHistory.isError && (
                    <div className="notice notice-soft" role="alert">
                      <CircleAlert size={18} />
                      <div>
                        <p>Consultation history could not be loaded.</p>
                        <button
                          type="button"
                          className="button button-secondary"
                          onClick={() => patientHistory.refetch()}
                          disabled={patientHistory.isFetching}
                        >
                          {patientHistory.isFetching ? 'Retrying...' : 'Retry'}
                        </button>
                      </div>
                    </div>
                  )}

                  {!patientHistory.isLoading && !patientHistory.isError && (
                    <>
                      {(patientHistory.data ?? []).length === 0 && (
                        <div className="empty-state">
                          <span className="empty-icon"><History size={22} /></span>
                          <h3>No consultation history yet</h3>
                          <p>No consultation records are available for this connected patient.</p>
                        </div>
                      )}

                      {(patientHistory.data ?? []).map(record => (
                        <article
                          className="surface"
                          key={record.id}
                          style={{ padding: '1rem', marginTop: '0.75rem' }}
                        >
                          <div className="dashboard-section-heading">
                            <h4>{new Date(record.created_at).toLocaleString()}</h4>
                            {record.emergency && (
                              <span className="status-badge">
                                <CircleAlert size={14} /> Urgent symptom flag
                              </span>
                            )}
                          </div>

                          <div style={{ marginTop: '0.75rem' }}>
                            <strong>Recorded symptoms</strong>
                            {record.symptoms.length > 0 ? (
                              <ul>
                                {record.symptoms.map((symptom, index) => (
                                  <li key={`${record.id}-symptom-${index}`}>{symptom}</li>
                                ))}
                              </ul>
                            ) : (
                              <p>No symptoms recorded.</p>
                            )}
                          </div>

                          <div style={{ marginTop: '0.75rem' }}>
                            <strong>AI top suggestion</strong>
                            <p>{record.top_diagnosis || 'No AI suggestion recorded.'}</p>
                            <small>Recorded confidence: {(record.confidence * 100).toFixed(1)}%</small>
                          </div>
                        </article>
                      ))}
                    </>
                  )}

                  <div className="divider" />
                  <section aria-label="Doctor-authored care recommendations" style={{ marginTop: '1.5rem' }}>
                    <span className="eyebrow">Clinician guidance</span>
                    <h3>Doctor-authored care recommendations</h3>
                    <p>Write guidance for this approved patient. This is separate from AI-generated suggestions and consultation predictions.</p>

                    <form
                      onSubmit={event => {
                        event.preventDefault();
                        const title = recommendationTitle.trim();
                        const content = recommendationContent.trim();
                        if (title.length < 3 || content.length < 10 || !selectedPatientId) return;
                        createCareRecommendation.mutate(
                          {
                            patientUserId: selectedPatientId,
                            data: {
                              title,
                              content,
                              follow_up_date: recommendationFollowUpDate
                                ? new Date(`${recommendationFollowUpDate}T00:00:00`).toISOString()
                                : null,
                            },
                          },
                          {
                            onSuccess: () => {
                              setRecommendationTitle('');
                              setRecommendationContent('');
                              setRecommendationFollowUpDate('');
                              patientCareRecommendations.refetch();
                            },
                          }
                        );
                      }}
                      style={{ display: 'grid', gap: '0.75rem', marginTop: '1rem' }}
                    >
                      <label>
                        Recommendation title
                        <input
                          className="form-input"
                          value={recommendationTitle}
                          onChange={event => setRecommendationTitle(event.target.value)}
                          minLength={3}
                          maxLength={160}
                          required
                          placeholder="e.g. Follow-up and lifestyle guidance"
                        />
                      </label>
                      <label>
                        Guidance for the patient
                        <textarea
                          className="form-input"
                          value={recommendationContent}
                          onChange={event => setRecommendationContent(event.target.value)}
                          minLength={10}
                          maxLength={5000}
                          rows={5}
                          required
                          placeholder="Write clear, patient-specific guidance..."
                        />
                      </label>
                      <label>
                        Suggested follow-up date (optional)
                        <input
                          className="form-input"
                          type="date"
                          value={recommendationFollowUpDate}
                          onChange={event => setRecommendationFollowUpDate(event.target.value)}
                        />
                      </label>
                      {createCareRecommendation.isError && (
                        <div className="notice notice-soft" role="alert">
                          <CircleAlert size={18} />
                          <p>The recommendation could not be saved. Check your connection and try again.</p>
                        </div>
                      )}
                      <button
                        type="submit"
                        className="button button-primary"
                        disabled={createCareRecommendation.isPending || recommendationTitle.trim().length < 3 || recommendationContent.trim().length < 10}
                      >
                        {createCareRecommendation.isPending ? 'Saving...' : 'Save recommendation for patient'}
                      </button>
                    </form>

                    <h4 style={{ marginTop: '1.5rem' }}>Previously shared recommendations</h4>
                    {patientCareRecommendations.isLoading && <p>Loading recommendations...</p>}
                    {patientCareRecommendations.isError && (
                      <div className="notice notice-soft" role="alert">
                        <CircleAlert size={18} />
                        <p>Recommendations could not be loaded.</p>
                        <button type="button" className="button button-secondary" onClick={() => patientCareRecommendations.refetch()}>
                          Retry
                        </button>
                      </div>
                    )}
                    {!patientCareRecommendations.isLoading && !patientCareRecommendations.isError && (
                      (patientCareRecommendations.data ?? []).length === 0 ? (
                        <p>No care recommendations have been shared with this patient yet.</p>
                      ) : (
                        (patientCareRecommendations.data ?? []).map(recommendation => (
                          <article className="surface" key={recommendation.id} style={{ padding: '1rem', marginTop: '0.75rem' }}>
                            <div className="dashboard-section-heading">
                              <h4>{recommendation.title}</h4>
                              <span className="status-badge">{recommendation.read_at ? 'Patient acknowledged' : 'Not yet acknowledged'}</span>
                            </div>
                            <p style={{ whiteSpace: 'pre-wrap' }}>{recommendation.content}</p>
                            <small>Created {new Date(recommendation.created_at).toLocaleString()}</small>
                            {recommendation.follow_up_date && (
                              <p><strong>Suggested follow-up:</strong> {new Date(recommendation.follow_up_date).toLocaleDateString()}</p>
                            )}
                          </article>
                        ))
                      )
                    )}
                  </section>
                  <div className="divider" />
                  <section aria-label="Issued prescription history" className="doctor-issued-prescriptions" style={{ marginTop: '1.5rem' }}>
                    <span className="eyebrow">Prescription records</span>
                    <h3>Issued prescriptions</h3>
                    <p>Prescriptions successfully submitted for this patient.</p>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '0.75rem' }}>
                      <button
                        type="button"
                        className="button button-secondary"
                        onClick={() => doctorIssuedPrescriptions.refetch()}
                        disabled={doctorIssuedPrescriptions.isFetching}
                      >
                        {doctorIssuedPrescriptions.isFetching ? 'Refreshing...' : 'Refresh prescriptions'}
                      </button>
                    </div>

                    {doctorIssuedPrescriptions.isLoading && (
                      <p role="status">Loading issued prescriptions...</p>
                    )}

                    {doctorIssuedPrescriptions.isError && (
                      <div className="notice notice-soft" role="alert">
                        <CircleAlert size={18} />
                        <div>
                          <p>Issued prescription history could not be loaded.</p>
                          <button
                            type="button"
                            className="button button-secondary"
                            onClick={() => doctorIssuedPrescriptions.refetch()}
                            disabled={doctorIssuedPrescriptions.isFetching}
                          >
                            Retry
                          </button>
                        </div>
                      </div>
                    )}

                    {!doctorIssuedPrescriptions.isLoading && !doctorIssuedPrescriptions.isError && (
                      (doctorIssuedPrescriptions.data ?? []).length === 0 ? (
                        <div className="empty-state">
                          <span className="empty-icon"><ClipboardCheck size={22} /></span>
                          <h3>No prescriptions issued yet</h3>
                          <p>Prescriptions issued to this patient will appear here.</p>
                        </div>
                      ) : (
                        (doctorIssuedPrescriptions.data ?? []).map(prescription => (
                          <article
                            className="surface"
                            key={prescription.id}
                            style={{ padding: '1rem', marginTop: '0.75rem' }}
                          >
                            <div className="dashboard-section-heading">
                              <div>
                                <span className="eyebrow">{prescription.prescription_code}</span>
                                <h4>Issued prescription</h4>
                              </div>
                              <span className="status-badge">{prescription.status}</span>
                            </div>
                            <p><strong>Issued:</strong> {new Date(prescription.issued_at).toLocaleString()}</p>
                            {prescription.diagnosis && (
                              <p><strong>Diagnosis:</strong> {prescription.diagnosis}</p>
                            )}
                            <strong>Medications</strong>
                            <ul>
                              {prescription.medications.map((medication, index) => (
                                <li key={`${prescription.id}-medication-${index}`}>
                                  <strong>{medication.medication}</strong> — {medication.dosage}, {medication.route}, {medication.frequency}, {medication.duration}; quantity: {medication.quantity}
                                  {medication.instructions && <p>Instructions: {medication.instructions}</p>}
                                </li>
                              ))}
                            </ul>
                            {prescription.instructions && (
                              <p><strong>Doctor's instructions:</strong> {prescription.instructions}</p>
                            )}
                          </article>
                        ))
                      )
                    )}
                  </section>
                </section>
              )}

              {selectedPatientId && (
                <>
                  <div className="dashboard-section-heading">
                    <div>
                      <span className="eyebrow">Patient clinical record</span>
                      <h3>
                        {(doctorPatients.data ?? []).find(patient => patient.patient_user_id === selectedPatientId)?.full_name ||
                         (doctorPatients.data ?? []).find(patient => patient.patient_user_id === selectedPatientId)?.username ||
                         'Selected patient'}
                      </h3>
                      <p>Only records belonging to this approved patient are shown.</p>
                    </div>
                    <button
                      type="button"
                      className="button button-secondary"
                      onClick={() => doctorClinicalNotes.refetch()}
                      disabled={doctorClinicalNotes.isFetching}
                    >
                      {doctorClinicalNotes.isFetching ? 'Refreshing...' : 'Refresh notes'}
                    </button>
                  </div>

                  <section className="surface" style={{ padding: '1rem', marginBottom: '1.25rem' }}>
                    <div className="dashboard-section-heading">
                      <div>
                        <h3>{clinicalNoteId ? 'Edit clinical note draft' : 'New clinical note'}</h3>
                        <p>Record your own clinical findings and decisions.</p>
                      </div>
                      {clinicalNoteId && (
                        <button type="button" className="button button-secondary" onClick={resetClinicalNoteEditor}>
                          New note
                        </button>
                      )}
                    </div>

                    <form onSubmit={saveClinicalNote}>
                      <label htmlFor="clinical-note-appointment">Link appointment (optional)</label>
                      <select
                        id="clinical-note-appointment"
                        value={clinicalNoteAppointmentId}
                        onChange={event => setClinicalNoteAppointmentId(event.target.value)}
                        disabled={!!clinicalNoteId}
                      >
                        <option value="">No appointment linked</option>
                        {(doctorAppointments.data ?? [])
                          .filter(appointment => appointment.patient_user_id === selectedPatientId)
                          .map(appointment => (
                            <option key={appointment.id} value={appointment.id}>
                              {new Date(appointment.start_at).toLocaleString()} ? {appointment.status}
                            </option>
                          ))}
                      </select>

                      <label htmlFor="clinical-note-symptoms">Symptoms reported</label>
                      <textarea
                        id="clinical-note-symptoms"
                        rows={3}
                        value={clinicalNoteSymptoms}
                        onChange={event => setClinicalNoteSymptoms(event.target.value)}
                        placeholder="Document the symptoms reported by the patient..."
                      />

                      <label htmlFor="clinical-note-observations">Clinical observations</label>
                      <textarea
                        id="clinical-note-observations"
                        rows={3}
                        value={clinicalNoteObservations}
                        onChange={event => setClinicalNoteObservations(event.target.value)}
                        placeholder="Record examination findings and relevant observations..."
                      />

                      <label htmlFor="clinical-note-assessment">Clinical assessment</label>
                      <textarea
                        id="clinical-note-assessment"
                        rows={4}
                        value={clinicalNoteAssessment}
                        onChange={event => setClinicalNoteAssessment(event.target.value)}
                        placeholder="Enter your professional clinical assessment..."
                      />

                      <label htmlFor="clinical-note-treatment">Treatment and care plan</label>
                      <textarea
                        id="clinical-note-treatment"
                        rows={4}
                        value={clinicalNoteTreatmentPlan}
                        onChange={event => setClinicalNoteTreatmentPlan(event.target.value)}
                        placeholder="Document the treatment, advice, and care plan..."
                      />

                      <label htmlFor="clinical-note-follow-up">Follow-up date (optional)</label>
                      <input
                        id="clinical-note-follow-up"
                        type="date"
                        value={clinicalNoteFollowUpDate}
                        onChange={event => setClinicalNoteFollowUpDate(event.target.value)}
                      />

                      {clinicalNoteFeedback && (
                        <div className="notice notice-soft" role={clinicalNoteFeedback.type === 'error' ? 'alert' : 'status'}>
                          {clinicalNoteFeedback.message}
                        </div>
                      )}

                      <div className="pharmacy-quick-actions">
                        <button
                          type="submit"
                          className="button button-primary"
                          disabled={createClinicalNote.isPending || updateClinicalNote.isPending}
                        >
                          {createClinicalNote.isPending || updateClinicalNote.isPending
                            ? 'Saving...'
                            : clinicalNoteId ? 'Update draft' : 'Save clinical note draft'}
                        </button>
                        {clinicalNoteId && (
                          <button
                            type="button"
                            className="button button-secondary"
                            onClick={() => finishClinicalNote(clinicalNoteId)}
                            disabled={completeClinicalNote.isPending}
                          >
                            {completeClinicalNote.isPending ? 'Completing...' : 'Complete clinical note'}
                          </button>
                        )}
                      </div>
                    </form>
                  </section>

                  <section aria-label="Clinical note history">
                    <div className="dashboard-section-heading">
                      <div>
                        <h3>Clinical note history</h3>
                        <p>Doctor-authored notes for this patient.</p>
                      </div>
                      <span className="status-badge">{doctorClinicalNotes.data?.length ?? 0} record(s)</span>
                    </div>

                    {doctorClinicalNotes.isLoading && <p>Loading clinical notes...</p>}
                    {doctorClinicalNotes.isError && (
                      <div className="notice notice-soft" role="alert">
                        <CircleAlert size={18} />
                        <p>Clinical notes could not be loaded. Please refresh and try again.</p>
                      </div>
                    )}
                    {!doctorClinicalNotes.isLoading && !doctorClinicalNotes.isError &&
                      (doctorClinicalNotes.data ?? []).length === 0 && (
                        <div className="empty-state">
                          <span className="empty-icon"><ClipboardCheck size={22} /></span>
                          <h3>No clinical notes yet</h3>
                          <p>Create a draft above to begin this patient's clinical documentation.</p>
                        </div>
                      )}

                    {(doctorClinicalNotes.data ?? []).map(note => (
                      <article key={note.id} className="surface" style={{ padding: '1rem', marginTop: '0.75rem' }}>
                        <div className="dashboard-section-heading">
                          <div>
                            <h3>Clinical note</h3>
                            <small>Created {new Date(note.created_at).toLocaleString()}</small>
                            {note.completed_at && (
                              <p><small>Completed {new Date(note.completed_at).toLocaleString()}</small></p>
                            )}
                          </div>
                                                    <div className="clinical-note-status-group">
                            <span className={`status-badge ${note.status === 'completed' ? '' : 'pending-badge'}`}>
                              {note.status === 'completed' ? 'Completed' : 'Draft ? Private'}
                            </span>
                            {note.status === 'completed' && (
                              <span className={`clinical-note-sharing-status ${note.shared_at ? 'is-shared' : 'is-private'}`}>
                                {note.shared_at ? 'Shared with patient' : 'Not shared'}
                              </span>
                            )}
                          </div>
                        </div>

                        {note.symptoms && <p><strong>Symptoms:</strong> {note.symptoms}</p>}
                        {note.observations && <p><strong>Observations:</strong> {note.observations}</p>}
                        {note.assessment && <p><strong>Assessment:</strong> {note.assessment}</p>}
                        {note.treatment_plan && <p><strong>Treatment plan:</strong> {note.treatment_plan}</p>}
                        {note.follow_up_date && (
                          <p><strong>Follow-up:</strong> {new Date(note.follow_up_date).toLocaleDateString()}</p>
                        )}

                        {note.shared_at && (
                          <p className="clinical-note-shared-date">
                            Shared on {new Date(note.shared_at).toLocaleString()}
                          </p>
                        )}

                        <div className="clinical-note-card-actions">
                          {note.status === 'draft' && (
                            <button
                              type="button"
                              className="button button-secondary"
                              onClick={() => {
                                setClinicalNoteId(note.id);
                                setClinicalNoteAppointmentId(note.appointment_id ?? '');
                                setClinicalNoteSymptoms(note.symptoms);
                                setClinicalNoteObservations(note.observations);
                                setClinicalNoteAssessment(note.assessment);
                                setClinicalNoteTreatmentPlan(note.treatment_plan);
                                setClinicalNoteFollowUpDate(note.follow_up_date
                                  ? note.follow_up_date.slice(0, 10)
                                  : '');
                                setClinicalNoteFeedback(null);
                              }}
                            >
                              Edit this draft
                            </button>
                          )}

                          {note.status === 'completed' && !note.shared_at && (
                            <button
                              type="button"
                              className="button button-primary"
                              onClick={() => sendClinicalNoteToPatient(note.id)}
                              disabled={shareClinicalNote.isPending}
                            >
                              {shareClinicalNote.isPending ? 'Sending...' : 'Send to Patient'}
                            </button>
                          )}
                        </div>
                      </article>
                    ))}
                  </section>
                </>
              )}
            </section>
          )}

          {activeSection === 'appointments' && (
  <section className="dashboard-section surface doctor-appointments-section" data-testid="doctor-appointments-section">
    <PageHeading
      eyebrow="Doctor workspace"
      title="Appointments"
      description="Review requests, manage scheduled visits, and coordinate patient appointments."
    />

    {appointmentActionFeedback && (
      <div
        className={`notice doctor-appointments-feedback ${appointmentActionFeedback.type === 'error' ? 'doctor-appointments-feedback-error' : 'notice-soft'}`}
        role="status"
      >
        {appointmentActionFeedback.message}
      </div>
    )}

    {(() => {
      const appointments = doctorAppointments.data ?? [];
      const pending = appointments.filter((a) => a.status === 'pending');
      const confirmed = appointments.filter((a) => a.status === 'confirmed');
      const completed = appointments.filter((a) => a.status === 'completed');

      return (
        <>
          <div className="doctor-appointments-overview">
            <article className="doctor-appointments-overview-card">
              <div className="doctor-appointments-card-icon appointments-icon-blue">
                <Clock3 size={20} />
              </div>
              <div>
                <strong>Total appointments</strong>
                <p>{appointments.length} appointments</p>
              </div>
            </article>

            <article className="doctor-appointments-overview-card">
              <div className="doctor-appointments-card-icon appointments-icon-violet">
                <Users size={20} />
              </div>
              <div>
                <strong>Pending requests</strong>
                <p>{pending.length} awaiting response</p>
              </div>
            </article>

            <article className="doctor-appointments-overview-card">
              <div className="doctor-appointments-card-icon appointments-icon-teal">
                <ClipboardCheck size={20} />
              </div>
              <div>
                <strong>Confirmed</strong>
                <p>{confirmed.length} scheduled</p>
              </div>
            </article>
          </div>

          <div className="doctor-appointments-schedule-panel">
            <div className="doctor-appointments-schedule-header">
              <div>
                <span className="doctor-appointments-overline">SCHEDULING WORKSPACE</span>
                <h3>Patient appointments</h3>
                <p>Review and respond to appointment requests.</p>
              </div>
              <button
                type="button"
                className="button-secondary"
                onClick={() => doctorAppointments.refetch()}
                disabled={doctorAppointments.isFetching}
              >
                {doctorAppointments.isFetching ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>

            {doctorAppointments.isLoading && (
              <div className="doctor-appointments-empty-state">
                <h3>Loading appointments...</h3>
                <p>Retrieving your appointment schedule.</p>
              </div>
            )}

            {doctorAppointments.isError && (
              <div className="notice notice-soft">
                <Info size={17} />
                <span>Unable to load appointments. Please refresh or try again later.</span>
              </div>
            )}

            {!doctorAppointments.isLoading && !doctorAppointments.isError && appointments.length === 0 && (
              <div className="doctor-appointments-empty-state">
                <div className="doctor-appointments-empty-illustration">
                  <div className="doctor-appointments-calendar-icon">
                    <Clock3 size={34} />
                  </div>
                </div>
                <h3>No appointments yet</h3>
                <p>When patients book appointments with you, their requests will appear here for you to review and manage.</p>
              </div>
            )}

            {!doctorAppointments.isLoading && appointments.length > 0 && (
              <div className="doctor-appointments-list">
                {appointments.map((appointment) => (
                  <article className="doctor-appointments-overview-card" key={appointment.id}>
                    <div style={{ width: '100%' }}>
                      <div className="doctor-appointments-schedule-header">
                        <div>
                          <h3>{appointment.patient_name || appointment.patient_username}</h3>
                          <p>@{appointment.patient_username}</p>
                        </div>
                        <span className="doctor-appointments-schedule-label">
                          {appointment.status.replace(/_/g, ' ')}
                        </span>
                      </div>

                      <p><strong>Scheduled:</strong> {new Date(appointment.start_at).toLocaleString()}</p>
                      <p><strong>Reason:</strong> {appointment.reason || 'No reason provided'}</p>

                      {appointment.status === 'reschedule_pending' && appointment.proposed_start_at && (
                        <div className="notice notice-soft">
                          <Info size={17} />
                          <span>
                            Proposed new time: {new Date(appointment.proposed_start_at).toLocaleString()}
                          </span>
                        </div>
                      )}

                      {appointment.doctor_response_note && (
                        <p><strong>Response note:</strong> {appointment.doctor_response_note}</p>
                      )}

                      {appointment.status === 'pending' && (
                        <div className="doctor-appointments-overview">
                          <button
                            type="button"
                            className="button-primary"
                            disabled={respondToAppointment.isPending}
                            onClick={() => respondToAppointment.mutate(
                              { appointmentId: appointment.id, data: { action: 'approve' } },
                              {
  onSuccess: () => {
    setAppointmentActionFeedback({ type: 'success', message: 'Appointment confirmed successfully.' });
    queryClient.invalidateQueries({ queryKey: getGetDoctorAppointmentsApiDoctorAppointmentsGetQueryKey() });
  },
  onError: () => {
    setAppointmentActionFeedback({ type: 'error', message: 'Could not confirm this appointment. Please check its availability and try again.' });
  },
}
                            )}
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            className="button-secondary"
                            disabled={respondToAppointment.isPending}
                            onClick={() => respondToAppointment.mutate(
                              { appointmentId: appointment.id, data: { action: 'decline' } },
                              {
  onSuccess: () => {
    setAppointmentActionFeedback({ type: 'success', message: 'Appointment request declined.' });
    queryClient.invalidateQueries({ queryKey: getGetDoctorAppointmentsApiDoctorAppointmentsGetQueryKey() });
  },
  onError: () => {
    setAppointmentActionFeedback({ type: 'error', message: 'Could not decline this appointment request. Please try again.' });
  },
}
                            )}
                          >
                            Decline
                          </button>
                        </div>
                      )}

                      {appointment.status === 'confirmed' && (
                        <>
                          <button
                            type="button"
                            className="button-primary"
                            disabled={respondToAppointment.isPending}
                            onClick={() => respondToAppointment.mutate(
                              { appointmentId: appointment.id, data: { action: 'complete' } },
                              {
  onSuccess: () => {
    setAppointmentActionFeedback({ type: 'success', message: 'Appointment marked as completed.' });
    queryClient.invalidateQueries({ queryKey: getGetDoctorAppointmentsApiDoctorAppointmentsGetQueryKey() });
  },
  onError: () => {
    setAppointmentActionFeedback({ type: 'error', message: 'Could not mark this appointment as completed. Please try again.' });
  },
}
                            )}
                          >
                            Mark completed
                          </button>

                          <form
                            className="doctor-appointments-reschedule-form"
                            onSubmit={(event: FormEvent<HTMLFormElement>) => {
                              event.preventDefault();
                              setAppointmentActionFeedback(null);
                              const formData = new FormData(event.currentTarget);
                              const dateValue = String(formData.get('newStartAt') || '');
                              const note = String(formData.get('rescheduleNote') || '').trim();

                              if (!dateValue) {
                                setAppointmentActionFeedback({ type: 'error', message: 'Please select a new appointment date and time.' });
                                return;
                              }

                              const newDate = new Date(dateValue);
                              if (Number.isNaN(newDate.getTime()) || newDate <= new Date()) {
                                setAppointmentActionFeedback({ type: 'error', message: 'Choose a valid future date and time for the reschedule proposal.' });
                                return;
                              }

                              proposeAppointmentReschedule.mutate(
                                {
                                  appointmentId: appointment.id,
                                  data: {
                                    start_at: newDate.toISOString(),
                                    ...(note ? { note } : {}),
                                  },
                                },
                                {
                                  onSuccess: () => {
                                    setAppointmentActionFeedback({ type: 'success', message: 'Reschedule proposal sent. The patient must accept the new time.' });
                                    queryClient.invalidateQueries({
                                      queryKey: getGetDoctorAppointmentsApiDoctorAppointmentsGetQueryKey(),
                                    });
                                  },
                                  onError: () => {
                                    setAppointmentActionFeedback({ type: 'error', message: 'Could not send the reschedule proposal. Check the proposed time and availability.' });
                                  },
                                }
                              );
                            }}
                          >
                            <h4>Propose a new time</h4>
                            <label>
                              New date and time
                              <input type="datetime-local" name="newStartAt" required />
                            </label>
                            <label>
                              Note (optional)
                              <textarea name="rescheduleNote" rows={2} placeholder="Explain the proposed change..." />
                            </label>
                            <button
                              type="submit"
                              className="button-secondary"
                              disabled={proposeAppointmentReschedule.isPending}
                            >
                              {proposeAppointmentReschedule.isPending ? 'Sending proposal...' : 'Propose reschedule'}
                            </button>
                          </form>
                        </>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="doctor-appointments-footer-note">
            <ShieldCheck size={17} />
            <span>Patient appointment information is managed securely within your doctor workspace.</span>
          </div>
        </>
      );
    })()}
  </section>
)}

{activeSection !== 'overview' && activeSection !== 'profile' && activeSection !== 'patients' && activeSection !== 'consultations' && activeSection !== 'appointments' && activeSection !== 'settings' && (
            <section className="dashboard-section surface doctor-workflow-section">
              <PageHeading
                eyebrow="Doctor workspace"
                title={sectionDetails[activeSection].title}
                description={sectionDetails[activeSection].description}
              />

              {activeSection === 'ai' && (
                <div className="doctor-ai-workspace">
                  <section className="doctor-workflow-panel clinical-review-panel" aria-label="Clinical knowledge review">
                    <div className="doctor-workflow-panel-heading">
                      <div className="doctor-workflow-icon"><ClipboardCheck size={20} /></div>
                      <div>
                        <h3>Clinical knowledge review</h3>
                        <p>Evaluate disease?medicine relationships and their supporting clinical evidence before they enter the decision-support knowledge base.</p>
                      </div>
                      <span className="doctor-workflow-status">
                        {diseaseMedicineReviewQueue.data?.length ?? 0} pending
                      </span>
                    </div>

                    <div className="doctor-workflow-content">
                      <div className="notice notice-soft" role="note">
                        <ShieldCheck size={18} />
                        <div>
                          <strong>Professional clinical review</strong>
                          <p>
                            Review the evidence source and clinical rationale before making a decision.
                            Your decision and review notes are recorded for audit purposes.
                            Approval makes a relationship eligible for the existing clinical decision-support
                            safety checks; it does not create or issue a prescription.
                          </p>
                        </div>
                      </div>

                      {diseaseMedicineReviewFeedback && (
                        <div
                          className={`notice ${diseaseMedicineReviewFeedback.type === 'success' ? 'notice-soft' : 'notice-warm'}`}
                          role={diseaseMedicineReviewFeedback.type === 'error' ? 'alert' : 'status'}
                        >
                          {diseaseMedicineReviewFeedback.type === 'success'
                            ? <Check size={18} />
                            : <CircleAlert size={18} />}
                          <p>{diseaseMedicineReviewFeedback.message}</p>
                        </div>
                      )}

                      {diseaseMedicineReviewQueue.isLoading && (
                        <LoadingBlock label="Loading clinical knowledge review queue" />
                      )}

                      {diseaseMedicineReviewQueue.isError && (
                        <ErrorPanel
                          message="The clinical review queue could not be loaded."
                          retry={() => diseaseMedicineReviewQueue.refetch()}
                        />
                      )}

                      {diseaseMedicineReviewQueue.isSuccess &&
                        diseaseMedicineReviewQueue.data.length === 0 && (
                          <div className="empty-state">
                            <ClipboardCheck size={28} />
                            <h4>All caught up</h4>
                            <p>There are currently no disease?medicine relationships awaiting clinical review.</p>
                          </div>
                        )}

                      {diseaseMedicineReviewQueue.data?.map(mapping => {
                        const notes = diseaseMedicineReviewNotes[mapping.id] ?? '';
                        const validNotes = notes.trim().length >= 10;
                        const submitting = diseaseMedicineReviewMutation.isPending;

                        return (
                          <article
                            key={mapping.id}
                            className="clinical-review-card"
                          >
                            <div className="clinical-review-card-heading">
                              <div>
                                <span className="eyebrow">PENDING CLINICAL REVIEW</span>
                                <h4 className="clinical-review-relationship">
                                  <span>{mapping.disease_name}</span>
                                  <span className="clinical-review-relationship-arrow" aria-label="associated with">{"\u2192"}</span>
                                  <span>{mapping.medicine_name}</span>
                                </h4>
                              </div>
                              <span className="status-badge">Pending</span>
                            </div>

                            <div className="clinical-review-metadata">
                              <div>
                                <small>Priority</small>
                                <p style={{ margin: '0.2rem 0', fontWeight: 600 }}>{mapping.priority}</p>
                              </div>
                              <div>
                                <small>Evidence level</small>
                                <p style={{ margin: '0.2rem 0', fontWeight: 600 }}>{mapping.evidence_level || 'Not specified'}</p>
                              </div>
                            </div>

                            <div className="clinical-review-evidence">
                              <strong>Evidence source</strong>
                              <p style={{ margin: '0.3rem 0 0', overflowWrap: 'anywhere' }}>
                                {mapping.evidence_source || 'No evidence source supplied.'}
                              </p>
                            </div>

                            <div className="clinical-review-rationale">
                              <strong>Clinical rationale</strong>
                              <p style={{ margin: '0.3rem 0 0', whiteSpace: 'pre-wrap' }}>
                                {mapping.clinical_rationale || 'No clinical rationale supplied.'}
                              </p>
                            </div>

                            <label className="clinical-review-notes-field">
                              <strong>Clinical review notes <span aria-hidden="true">*</span></strong>
                              <textarea
                                className="form-input clinical-review-notes"
                                rows={4}
                                minLength={10}
                                maxLength={2000}
                                required
                                value={notes}
                                disabled={submitting}
                                onChange={event => setDiseaseMedicineReviewNotes(previous => ({
                                  ...previous,
                                  [mapping.id]: event.target.value,
                                }))}
                                placeholder="Explain your clinical reasoning, evidence assessment, and any limitations..."
                              />
                              <small>
                                At least 10 meaningful characters. {notes.length}/2000 characters.
                              </small>
                            </label>

                            <div className="clinical-review-actions">
                              <button
                                type="button"
                                className="button button-primary"
                                disabled={!validNotes || submitting}
                                onClick={() => {
                                  setDiseaseMedicineReviewFeedback(null);
                                  diseaseMedicineReviewMutation.mutate({
                                    mappingId: mapping.id,
                                    decision: 'approved',
                                    review_notes: notes.trim(),
                                  });
                                }}
                              >
                                <Check size={16} />
                                Approve relationship
                              </button>
                              <button
                                type="button"
                                className="button button-danger"
                                disabled={!validNotes || submitting}
                                onClick={() => {
                                  setDiseaseMedicineReviewFeedback(null);
                                  diseaseMedicineReviewMutation.mutate({
                                    mappingId: mapping.id,
                                    decision: 'rejected',
                                    review_notes: notes.trim(),
                                  });
                                }}
                              >
                                <X size={16} />
                                Reject relationship
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>

                  <div className="doctor-workflow-panel">
                  <div className="doctor-workflow-panel-heading">
                    <div className="doctor-workflow-icon"><Info size={20} /></div>
                    <div>
                      <h3>Clinical assessment support</h3>
                      <p>Review patient-provided symptoms and relevant clinical context.</p>
                    </div>
                    <span className="doctor-workflow-status">Prototype service</span>
                  </div>

                  <div className="doctor-workflow-content">
                    <div className="notice notice-soft" role="note">
                      <Info size={18} />
                      <div>
                        <strong>Clinical decision-support prototype</strong>
                        <p>This tool returns rule-based suggestions from the configured backend. It is not a validated AI diagnostic system and must not replace examination, clinical guidelines, or professional judgment. Do not enter patient names or other identifying information.</p>
                      </div>
                    </div>

                    <form
                      onSubmit={submitDoctorAssessment}
                      style={{ display: 'grid', gap: '1rem', marginTop: '1.25rem' }}
                    >
                      <label>
                        Patient symptoms and clinical details
                        <textarea
                          className="form-input"
                          value={doctorAssessmentText}
                          onChange={event => setDoctorAssessmentText(event.target.value)}
                          maxLength={500}
                          rows={5}
                          required
                          placeholder="Describe the symptoms, when they started, their severity, and other relevant clinical details..."
                        />
                        <small>{doctorAssessmentText.length}/500 characters</small>
                      </label>

                      <label>
                        Patient age
                        <input
                          className="form-input"
                          type="number"
                          min={18}
                          max={120}
                          value={doctorAssessmentAge}
                          onChange={event => setDoctorAssessmentAge(event.target.value)}
                          required
                          placeholder="Age in years"
                        />
                      </label>

                      <label>
                        Community / area (optional)
                        <input
                          className="form-input"
                          value={doctorAssessmentArea}
                          onChange={event => setDoctorAssessmentArea(event.target.value)}
                          maxLength={120}
                          placeholder="Patient's general area"
                        />
                      </label>

                      <label>
                        Known allergies (comma-separated)
                        <input
                          className="form-input"
                          value={doctorAssessmentAllergies}
                          onChange={event => setDoctorAssessmentAllergies(event.target.value)}
                          maxLength={500}
                          placeholder="e.g. penicillin, peanuts"
                        />
                      </label>

                      <label>
                        Current medications (comma-separated)
                        <input
                          className="form-input"
                          value={doctorAssessmentMeds}
                          onChange={event => setDoctorAssessmentMeds(event.target.value)}
                          maxLength={500}
                          placeholder="List current medicines, if known"
                        />
                      </label>

                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                        <input
                          type="checkbox"
                          checked={doctorAssessmentPregnant}
                          onChange={event => setDoctorAssessmentPregnant(event.target.checked)}
                        />
                        Patient is pregnant
                      </label>

                      {doctorAssessmentError && (
                        <div className="notice notice-soft" role="alert">
                          <CircleAlert size={18} />
                          <p>{doctorAssessmentError}</p>
                        </div>
                      )}

                      <button
                        type="submit"
                        className="button button-primary"
                        disabled={doctorDiagnose.isPending || doctorAssessmentText.trim().length < 3 || !doctorAssessmentAge.trim()}
                      >
                        {doctorDiagnose.isPending ? 'Assessing symptoms...' : 'Run clinical assessment'}
                      </button>
                    </form>

                    {doctorDiagnose.isPending && (
                      <p role="status" style={{ marginTop: '1rem' }}>
                        Processing the assessment. Please wait...
                      </p>
                    )}

                    {doctorAssessmentResult && (
                      <section
                        aria-label="Clinical assessment results"
                        style={{
                          marginTop: '2rem',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '1.25rem'
                        }}
                      >
                        <div style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '1rem',
                          padding: '1.25rem',
                          border: '1px solid var(--border)',
                          borderRadius: '14px',
                          background: 'var(--surface, #ffffff)'
                        }}>
                          <div>
                            <span className="eyebrow">CLINICAL DECISION SUPPORT</span>
                            <h3 style={{ margin: '0.35rem 0', fontSize: '1.35rem' }}>
                              Assessment results
                            </h3>
                            <p style={{ margin: 0, color: 'var(--muted-foreground)' }}>
                              Review the information before making clinical decisions.
                            </p>
                          </div>
                          <span className="status-badge">Prototype assessment</span>
                        </div>

                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                          gap: '0.85rem'
                        }}>
                          <div className="surface" style={{ padding: '1rem', borderRadius: '12px' }}>
                            <span className="eyebrow">POSSIBLE CONDITIONS</span>
                            <h3 style={{ fontSize: '1.7rem', margin: '0.5rem 0 0' }}>
                              {doctorAssessmentResult.diagnoses.length}
                            </h3>
                          </div>
                          <div className="surface" style={{ padding: '1rem', borderRadius: '12px' }}>
                            <span className="eyebrow">EMERGENCY STATUS</span>
                            <h3 style={{
                              fontSize: '1.1rem',
                              margin: '0.65rem 0 0',
                              color: doctorAssessmentResult.emergency.triggered ? '#b42318' : '#15803d'
                            }}>
                              {doctorAssessmentResult.emergency.triggered ? 'Urgent review' : 'No indicators returned'}
                            </h3>
                          </div>
                          <div className="surface" style={{ padding: '1rem', borderRadius: '12px' }}>
                            <span className="eyebrow">RESPONSE TIME</span>
                            <h3 style={{ fontSize: '1.4rem', margin: '0.5rem 0 0' }}>
                              {doctorAssessmentResult.response_time_ms} ms
                            </h3>
                          </div>
                        </div>

                        {doctorAssessmentResult.emergency.triggered && (
                          <div role="alert" style={{
                            padding: '1.25rem',
                            border: '1px solid #f3a6a0',
                            borderLeft: '5px solid #c62828',
                            borderRadius: '12px',
                            background: '#fff4f2',
                            color: '#7f1d1d'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                              <CircleAlert size={22} />
                              <strong style={{ fontSize: '1.05rem' }}>
                                Potential emergency indicators detected
                              </strong>
                            </div>
                            <p>
                              Arrange urgent medical evaluation. Do not delay emergency care while reviewing this assessment.
                            </p>
                            {doctorAssessmentResult.emergency.symptoms.length > 0 && (
                              <ul>
                                {doctorAssessmentResult.emergency.symptoms.map((symptom, index) => (
                                  <li key={`emergency-${index}`}>{symptom}</li>
                                ))}
                              </ul>
                            )}
                            {doctorAssessmentResult.emergency.number && (
                              <p>
                                <strong>Emergency contact returned by service:</strong>{' '}
                                {doctorAssessmentResult.emergency.number}
                              </p>
                            )}
                          </div>
                        )}

                        {doctorAssessmentResult.low_confidence && (
                          <div role="status" style={{
                            display: 'flex',
                            gap: '0.75rem',
                            padding: '1rem',
                            border: '1px solid #e7c77b',
                            borderRadius: '12px',
                            background: '#fffbeb',
                            color: '#854d0e'
                          }}>
                            <Info size={20} />
                            <div>
                              <strong>Low-confidence assessment</strong>
                              <p style={{ marginBottom: 0 }}>
                                Available information may be insufficient for reliable suggestions.
                                Further clinical assessment is required.
                              </p>
                            </div>
                          </div>
                        )}

                        <div>
                          <div className="dashboard-section-heading">
                            <div>
                              <span className="eyebrow">ASSESSMENT FINDINGS</span>
                              <h3>Possible clinical explanations</h3>
                            </div>
                          </div>

                          {doctorAssessmentResult.diagnoses.length === 0 ? (
                            <div className="surface" style={{ padding: '1.25rem', borderRadius: '12px' }}>
                              No possible explanations were returned. Use clinical assessment and appropriate investigations.
                            </div>
                          ) : (
                            <div style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                              gap: '1rem'
                            }}>
                              {doctorAssessmentResult.diagnoses.map((diagnosis, index) => (
                                <article
                                  className="surface"
                                  key={`diagnosis-${index}`}
                                  style={{
                                    padding: '1.25rem',
                                    borderRadius: '12px',
                                    border: '1px solid var(--border)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '0.75rem'
                                  }}
                                >
                                  <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'flex-start',
                                    gap: '0.75rem'
                                  }}>
                                    <div>
                                      <span className="eyebrow">POSSIBILITY {index + 1}</span>
                                      <h4 style={{ margin: '0.35rem 0', fontSize: '1.05rem' }}>
                                        {diagnosis.disease}
                                      </h4>
                                    </div>
                                    <span className="status-badge">
                                      {Math.round(diagnosis.probability * 100)}%
                                    </span>
                                  </div>

                                  <div>
                                    <div style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      fontSize: '0.82rem',
                                      marginBottom: '0.4rem'
                                    }}>
                                      <span>Returned probability</span>
                                      <strong>{Math.round(diagnosis.probability * 100)}%</strong>
                                    </div>
                                    <div style={{
                                      height: '8px',
                                      borderRadius: '20px',
                                      background: 'var(--muted, #e5e7eb)',
                                      overflow: 'hidden'
                                    }}>
                                      <div style={{
                                        height: '100%',
                                        width: `${Math.max(0, Math.min(100, diagnosis.probability * 100))}%`,
                                        borderRadius: '20px',
                                        background: '#25836d'
                                      }} />
                                    </div>
                                  </div>

                                  <p style={{ margin: 0 }}>{diagnosis.description}</p>

                                  <div style={{
                                    padding: '0.75rem',
                                    borderRadius: '8px',
                                    background: 'var(--muted, #f3f4f6)'
                                  }}>
                                    <strong>Severity indicator:</strong> {diagnosis.severity}
                                  </div>

                                  {diagnosis.requires_doctor && (
                                    <div style={{
                                      padding: '0.75rem',
                                      borderRadius: '8px',
                                      background: '#fff7ed',
                                      color: '#9a3412'
                                    }}>
                                      <strong>Professional review indicated</strong>
                                      <p style={{ marginBottom: 0 }}>
                                        This possibility requires further evaluation by a qualified healthcare professional.
                                      </p>
                                    </div>
                                  )}

                                  {diagnosis.home_care_advice && (
                                    <div>
                                      <strong>General care information</strong>
                                      <p style={{ marginBottom: 0 }}>{diagnosis.home_care_advice}</p>
                                    </div>
                                  )}
                                </article>
                              ))}
                            </div>
                          )}
                        </div>

                        {doctorAssessmentResult.explanation && (
                          <div className="surface" style={{ padding: '1.25rem', borderRadius: '12px' }}>
                            <span className="eyebrow">CLINICAL CONTEXT</span>
                            <h4 style={{ margin: '0.4rem 0 0.65rem' }}>Assessment explanation</h4>
                            <p style={{ margin: 0 }}>{doctorAssessmentResult.explanation}</p>
                          </div>
                        )}

                        {doctorAssessmentResult.advice && (
                          <div className="surface" style={{
                            padding: '1.25rem',
                            borderRadius: '12px',
                            borderLeft: '4px solid #25836d'
                          }}>
                            <span className="eyebrow">CARE GUIDANCE</span>
                            <h4 style={{ margin: '0.4rem 0 0.65rem' }}>General advice</h4>
                            <p style={{ margin: 0 }}>{doctorAssessmentResult.advice}</p>
                          </div>
                        )}

                        {doctorAssessmentResult.safety_notes.length > 0 && (
                          <div className="surface" style={{ padding: '1.25rem', borderRadius: '12px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <CircleAlert size={19} />
                              <h4 style={{ margin: 0 }}>Clinical safety notes</h4>
                            </div>
                            <ul style={{ paddingLeft: '1.25rem', marginBottom: 0 }}>
                              {doctorAssessmentResult.safety_notes.map((note, index) => (
                                <li key={`safety-${index}`} style={{ marginTop: '0.5rem' }}>{note}</li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {doctorAssessmentResult.interactions.length > 0 && (
                          <div>
                            <h3>Potential medication interactions</h3>
                            <div style={{ display: 'grid', gap: '0.85rem' }}>
                              {doctorAssessmentResult.interactions.map((interaction, index) => (
                                <article
                                  className="surface"
                                  key={`interaction-${index}`}
                                  style={{ padding: '1.1rem', borderRadius: '12px' }}
                                >
                                  <div style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    flexWrap: 'wrap',
                                    gap: '0.5rem'
                                  }}>
                                    <strong>{interaction.a} + {interaction.b}</strong>
                                    <span className="status-badge">
                                      {interaction.severity.toUpperCase()} severity
                                    </span>
                                  </div>
                                  <p>{interaction.description}</p>
                                  <strong>Management information</strong>
                                  <p style={{ marginBottom: 0 }}>{interaction.management}</p>
                                </article>
                              ))}
                            </div>
                          </div>
                        )}

                        {doctorAssessmentResult.medicines.length > 0 && (
                          <div>
                            <div style={{
                              padding: '1rem',
                              border: '1px solid #e7c77b',
                              borderRadius: '10px',
                              background: '#fffbeb',
                              color: '#854d0e',
                              marginBottom: '1rem'
                            }}>
                              <strong>Important medication safety notice</strong>
                              <p style={{ marginBottom: 0 }}>
                                The following is provisional educational information only.
                                It is not a prescription or a recommendation to administer medication.
                                Independently verify all treatment decisions.
                              </p>
                            </div>

                            <h3>Informational medicine data</h3>
                            <div style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                              gap: '1rem'
                            }}>
                              {doctorAssessmentResult.medicines.map((medicine, index) => (
                                <article
                                  className="surface"
                                  key={`medicine-${index}`}
                                  style={{ padding: '1.25rem', borderRadius: '12px' }}
                                >
                                  <span className="eyebrow">MEDICINE INFORMATION</span>
                                  <h4 style={{ margin: '0.4rem 0' }}>{medicine.name}</h4>
                                  <p>{medicine.form}</p>
                                  <div style={{ display: 'grid', gap: '0.75rem' }}>
                                    <div>
                                      <strong>Returned dosage information</strong>
                                      <p style={{ marginBottom: 0 }}>{medicine.dosage}</p>
                                    </div>
                                    <div>
                                      <strong>Usage information</strong>
                                      <p style={{ marginBottom: 0 }}>{medicine.usage}</p>
                                    </div>
                                    <div>
                                      <strong>Precautions</strong>
                                      <p style={{ marginBottom: 0 }}>{medicine.precautions}</p>
                                    </div>
                                    {medicine.side_effects.length > 0 && (
                                      <div>
                                        <strong>Reported side effects</strong>
                                        <p style={{ marginBottom: 0 }}>{medicine.side_effects.join(', ')}</p>
                                      </div>
                                    )}
                                    <small>Evidence label: {medicine.evidence_level}</small>
                                  </div>
                                </article>
                              ))}
                            </div>
                          </div>
                        )}

                        <div style={{
                          padding: '1.25rem',
                          border: '1px solid var(--border)',
                          borderRadius: '12px',
                          background: 'var(--muted, #f8fafc)'
                        }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Info size={19} />
                            <strong>Clinical disclaimer</strong>
                          </div>
                          <p>
                            {doctorAssessmentResult.disclaimer || 'This prototype output is not a confirmed diagnosis or treatment plan. A qualified clinician must make all clinical decisions.'}
                          </p>
                          <p style={{ marginBottom: 0 }}>
                            This assessment is decision-support information only. It must not replace examination, clinical judgment, or appropriate investigations.
                          </p>
                        </div>

                        <div style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '0.75rem',
                          padding: '0.85rem 0',
                          borderTop: '1px solid var(--border)',
                          color: 'var(--muted-foreground)',
                          fontSize: '0.82rem'
                        }}>
                          <span>Reference: {doctorAssessmentResult.id}</span>
                          <span>Response: {doctorAssessmentResult.response_time_ms} ms</span>
                          <span>Language model used: {doctorAssessmentResult.llm_used ? 'Yes' : 'No'}</span>
                        </div>
                      </section>
                    )}
                    </div>
                </div>
                    </div>
              )}
              {activeSection === 'prescriptions' && (
  <div className="doctor-workflow-panel">
    <div className="doctor-workflow-panel-heading">
      <div className="doctor-workflow-icon"><Pill size={20} /></div>
      <div>
        <h3>Prescription Draft Workspace</h3>
        <p>Prepare and review a medication draft for a selected patient.</p>
      </div>
      <span className="doctor-workflow-status">Draft only</span>
    </div>

    <div className="doctor-workflow-content">
      <div className="notice notice-soft">
        <Info size={18} />
        <div>
          <strong>Draft mode -- not a live prescription</strong>
          <p>Drafts are held in this page only. They are not saved, issued, or transmitted to a pharmacy.</p>
        </div>
      </div>

      <div className="surface" style={{ padding: 16, marginBottom: 16 }}>
        <h4>Patient</h4>
        <label htmlFor="prescription-patient">Select an authorized patient</label>
        <select
          id="prescription-patient"
          className="form-input"
          value={selectedPatientId ?? ''}
          onChange={(event) => {
            setSelectedPatientId(event.target.value || null);
            setPrescriptionDraftReviewed(false);
            setPrescriptionDraftFeedback('');
          }}
        >
          <option value="">Choose a patient...</option>
          {(doctorPatients.data ?? []).map(patient => (
            <option key={patient.id} value={patient.patient_user_id}>
              {patient.full_name || patient.username} ({patient.username})
            </option>
          ))}
        </select>
        {!selectedPatientId && (
          <p className="text-muted">Select a patient before adding prescription details.</p>
        )}
      </div>

      <h4>Medication details</h4>

      {prescriptionDraftRows.map((row, index) => (
        <div className="surface" key={row.id} style={{ padding: 16, marginBottom: 16 }}>
          <div className="dashboard-section-heading">
            <h4>Medication {index + 1}</h4>
            {prescriptionDraftRows.length > 1 && (
              <button
                type="button"
                className="button-secondary"
                onClick={() => {
                  setPrescriptionDraftRows(rows => rows.filter(item => item.id !== row.id));
                  setPrescriptionDraftReviewed(false);
                  setPrescriptionDraftFeedback('');
                }}
              >
                Remove
              </button>
            )}
          </div>

          <div className="form-grid">
            <div>
              <label>Medication name</label>
              <input
                className="form-input"
                value={row.medication}
                placeholder="Medication name"
                onChange={event => {
                  setPrescriptionDraftRows(rows => rows.map(item => item.id === row.id ? { ...item, medication: event.target.value } : item));
                  setPrescriptionDraftReviewed(false);
                }}
              />
            </div>
            <div>
              <label>Dose / strength</label>
              <input
                className="form-input"
                value={row.dosage}
                placeholder="Dose and strength"
                onChange={event => {
                  setPrescriptionDraftRows(rows => rows.map(item => item.id === row.id ? { ...item, dosage: event.target.value } : item));
                  setPrescriptionDraftReviewed(false);
                }}
              />
            </div>
            <div>
              <label>Route</label>
              <select
                className="form-input"
                value={row.route}
                onChange={event => {
                  setPrescriptionDraftRows(rows => rows.map(item => item.id === row.id ? { ...item, route: event.target.value } : item));
                  setPrescriptionDraftReviewed(false);
                }}
              >
                <option>Oral</option>
                <option>Topical</option>
                <option>Inhalation</option>
                <option>Injection</option>
                <option>Ophthalmic</option>
                <option>Otic</option>
                <option>Rectal</option>
                <option>Other</option>
              </select>
            </div>
            <div>
              <label>Frequency</label>
              <input
                className="form-input"
                value={row.frequency}
                placeholder="Frequency"
                onChange={event => {
                  setPrescriptionDraftRows(rows => rows.map(item => item.id === row.id ? { ...item, frequency: event.target.value } : item));
                  setPrescriptionDraftReviewed(false);
                }}
              />
            </div>
            <div>
              <label>Duration</label>
              <input
                className="form-input"
                value={row.duration}
                placeholder="Duration"
                onChange={event => {
                  setPrescriptionDraftRows(rows => rows.map(item => item.id === row.id ? { ...item, duration: event.target.value } : item));
                  setPrescriptionDraftReviewed(false);
                }}
              />
            </div>
            <div>
              <label>Quantity</label>
              <input
                className="form-input"
                value={row.quantity}
                placeholder="Quantity"
                onChange={event => {
                  setPrescriptionDraftRows(rows => rows.map(item => item.id === row.id ? { ...item, quantity: event.target.value } : item));
                  setPrescriptionDraftReviewed(false);
                }}
              />
            </div>
          </div>

          <div style={{ marginTop: 12 }}>
            <label>Instructions / notes</label>
            <textarea
              className="form-input"
              rows={3}
              value={row.instructions}
              placeholder="Additional instructions or precautions..."
              onChange={event => {
                setPrescriptionDraftRows(rows => rows.map(item => item.id === row.id ? { ...item, instructions: event.target.value } : item));
                setPrescriptionDraftReviewed(false);
              }}
            />
          </div>
        </div>
      ))}

      <div className="prescription-draft-actions" style={{ marginBottom: 16 }}>
        <button
          type="button"
          className="button-secondary"
          onClick={() => {
            setPrescriptionDraftRows(rows => [...rows, {
              id: Date.now(),
              medication: '',
              dosage: '',
              route: 'Oral',
              frequency: '',
              duration: '',
              quantity: '',
              instructions: '',
            }]);
            setPrescriptionDraftReviewed(false);
            setPrescriptionDraftFeedback('');
          }}
        >
          <Plus size={16} /> Add medication
        </button>

        <button
          type="button"
          className="button-primary"
          disabled={!selectedPatientId || prescriptionDraftRows.some(row =>
            !row.medication.trim() || !row.dosage.trim() || !row.frequency.trim() ||
            !row.duration.trim() || !row.quantity.trim()
          )}
          onClick={() => {
            setPrescriptionDraftReviewed(true);
            setPrescriptionDraftFeedback('Draft review prepared. Verify every detail clinically before use.');
          }}
        >
          Review draft
        </button>

        <button
          type="button"
          className="button-secondary"
          onClick={() => {
            setPrescriptionDraftRows([{
              id: Date.now(),
              medication: '',
              dosage: '',
              route: 'Oral',
              frequency: '',
              duration: '',
              quantity: '',
              instructions: '',
            }]);
            setPrescriptionDraftReviewed(false);
            setPrescriptionDraftFeedback('');
          }}
        >
          Reset
        </button>
      </div>

      {prescriptionDraftFeedback && (
        <div className="notice notice-soft">
          <Info size={18} />
          <p>{prescriptionDraftFeedback}</p>
        </div>
      )}

      {prescriptionDraftReviewed && (
        <div className="surface" style={{ padding: 16, marginTop: 16 }}>
          <h4>Draft review</h4>
          <p>
            Patient: {(doctorPatients.data ?? []).find(patient => patient.patient_user_id === selectedPatientId)?.full_name || 'Selected patient'}
          </p>
          {prescriptionDraftRows.map((row, index) => (
            <div key={row.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border-color, #ddd)' }}>
              <strong>{index + 1}. {row.medication}</strong>
              <p>Dose: {row.dosage} | Route: {row.route}</p>
              <p>Frequency: {row.frequency} | Duration: {row.duration} | Quantity: {row.quantity}</p>
              {row.instructions && <p>Instructions: {row.instructions}</p>}
            </div>
          ))}
          <div className="notice notice-soft" style={{ marginTop: 12 }}>
            <ShieldCheck size={18} />
            <div>
              <strong>Ready to issue</strong>
              <p>Issuing submits this prescription to the server and makes it available in the selected patient's portal.</p>
            </div>
          </div>
          <div className="prescription-draft-actions" style={{ marginTop: 12 }}>
            <button
              type="button"
              className="button button-primary"
              disabled={
                !selectedPatientId ||
                issuePrescription.isPending ||
                prescriptionDraftRows.some(row =>
                  !row.medication.trim() ||
                  !row.dosage.trim() ||
                  !row.route.trim() ||
                  !row.frequency.trim() ||
                  !row.duration.trim() ||
                  !row.quantity.trim()
                )
              }
              onClick={() => {
                if (!selectedPatientId || issuePrescription.isPending) return;
                setPrescriptionDraftFeedback('');
                issuePrescription.mutate(
                  {
                    data: {
                      patient_user_id: selectedPatientId,
                      medications: prescriptionDraftRows.map(({ id, ...medication }) => medication),
                      diagnosis: '',
                      instructions: '',
                    },
                  },
                  {
                    onSuccess: async result => {
                      setPrescriptionDraftFeedback(
                        `Prescription ${result.prescription_code} was issued successfully.`
                      );
                      setPrescriptionDraftReviewed(false);
                      setPrescriptionDraftRows([{
                        id: Date.now(),
                        medication: '',
                        dosage: '',
                        route: 'Oral',
                        frequency: '',
                        duration: '',
                        quantity: '',
                        instructions: '',
                      }]);
                      await Promise.all([
                        queryClient.invalidateQueries({
                          queryKey: getGetDoctorIssuedPrescriptionsQueryKey(selectedPatientId),
                        }),
                        queryClient.invalidateQueries({
                          queryKey: getGetPatientIssuedPrescriptionsQueryKey(),
                        }),
                      ]);
                    },
                    onError: error => {
                      setPrescriptionDraftFeedback(
                        error instanceof Error
                          ? `Prescription was not issued: ${error.message}`
                          : 'Prescription was not issued. Please try again.'
                      );
                    },
                  }
                );
              }}
            >
              {issuePrescription.isPending ? 'Issuing prescription...' : 'Issue prescription'}
            </button>
          </div>
        </div>
      )}
    </div>
  </div>
)}
              {activeSection === 'referrals' && (
  <div className="doctor-workflow-panel">
    <div className="doctor-workflow-panel-heading">
      <div className="doctor-workflow-icon"><HeartHandshake size={20} /></div>
      <div>
        <h3>Referral coordination</h3>
        <p>Create referrals, coordinate receiving facilities, and track follow-up.</p>
      </div>
      <span className="doctor-workflow-status">Connected</span>
    </div>

    <div className="doctor-workflow-content">
      {referralFeedback && (
        <div className="notice notice-soft" role={referralFeedback.type === 'error' ? 'alert' : 'status'}>
          {referralFeedback.type === 'error' ? <CircleAlert size={18} /> : <Check size={18} />}
          <p>{referralFeedback.message}</p>
        </div>
      )}

      <div className="form-group">
        <label htmlFor="referral-patient">Patient</label>
        <select
          id="referral-patient"
          className="form-input"
          value={selectedPatientId ?? ''}
          onChange={(event) => {
            setSelectedPatientId(event.target.value || null);
            setSelectedReferralId(null);
            setReferralFeedback(null);
          }}
        >
          <option value="">Choose an assigned patient...</option>
          {(doctorPatients.data ?? []).map(patient => (
            <option key={patient.id} value={patient.patient_user_id}>
              {patient.full_name || patient.username} ({patient.username})
            </option>
          ))}
        </select>
      </div>

      {!selectedPatientId && (
        <div className="empty-state">
          <Users size={24} />
          <p>Select an assigned patient to create or review referrals.</p>
        </div>
      )}

      {selectedPatientId && (
        <>
          <div className="surface" style={{ padding: 16, marginTop: 16 }}>
            <h4>Create a referral</h4>
            <p>Enter the receiving service and clinical reason. The referral will be saved to the patient's record.</p>

            <form onSubmit={submitDoctorReferral}>
              <div className="form-group">
                <label htmlFor="referral-destination">Receiving facility or specialist</label>
                <input
                  id="referral-destination"
                  className="form-input"
                  value={referralDraft.destination_name}
                  onChange={event => setReferralDraft(current => ({ ...current, destination_name: event.target.value }))}
                  placeholder="Hospital, clinic, or specialist name"
                  minLength={2}
                  maxLength={200}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="referral-destination-type">Destination type</label>
                <select
                  id="referral-destination-type"
                  className="form-input"
                  value={referralDraft.destination_type}
                  onChange={event => setReferralDraft(current => ({
                    ...current,
                    destination_type: event.target.value as 'hospital' | 'clinic' | 'specialist' | 'other',
                  }))}
                >
                  <option value="hospital">Hospital</option>
                  <option value="clinic">Clinic</option>
                  <option value="specialist">Specialist</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="referral-specialty">Specialty or department</label>
                <input
                  id="referral-specialty"
                  className="form-input"
                  value={referralDraft.specialty}
                  onChange={event => setReferralDraft(current => ({ ...current, specialty: event.target.value }))}
                  placeholder="e.g. Cardiology, Pediatrics"
                  minLength={2}
                  maxLength={120}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="referral-urgency">Urgency</label>
                <select
                  id="referral-urgency"
                  className="form-input"
                  value={referralDraft.urgency}
                  onChange={event => setReferralDraft(current => ({
                    ...current,
                    urgency: event.target.value as 'routine' | 'soon' | 'urgent' | 'emergency',
                  }))}
                >
                  <option value="routine">Routine</option>
                  <option value="soon">Soon</option>
                  <option value="urgent">Urgent</option>
                  <option value="emergency">Emergency</option>
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="referral-reason">Reason for referral</label>
                <textarea
                  id="referral-reason"
                  className="form-input"
                  value={referralDraft.reason}
                  onChange={event => setReferralDraft(current => ({ ...current, reason: event.target.value }))}
                  placeholder="Describe the clinical reason and requested assessment..."
                  rows={4}
                  minLength={5}
                  maxLength={3000}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="referral-clinical-notes">Relevant clinical details</label>
                <textarea
                  id="referral-clinical-notes"
                  className="form-input"
                  value={referralDraft.clinical_notes}
                  onChange={event => setReferralDraft(current => ({ ...current, clinical_notes: event.target.value }))}
                  placeholder="Relevant history, findings, investigations, and treatment..."
                  rows={4}
                  maxLength={10000}
                />
              </div>

              <div className="form-group">
                <label htmlFor="referral-follow-up">Suggested follow-up date</label>
                <input
                  id="referral-follow-up"
                  className="form-input"
                  type="date"
                  value={referralDraft.follow_up_date}
                  onChange={event => setReferralDraft(current => ({ ...current, follow_up_date: event.target.value }))}
                />
              </div>

              <button
                type="submit"
                className="button button-primary"
                disabled={
                  createDoctorReferral.isPending ||
                  !referralDraft.destination_name.trim() ||
                  !referralDraft.specialty.trim() ||
                  referralDraft.reason.trim().length < 5
                }
              >
                <Plus size={16} />
                {createDoctorReferral.isPending ? 'Saving referral...' : 'Create referral'}
              </button>
            </form>
          </div>

          <div className="surface" style={{ padding: 16, marginTop: 20 }}>
            <h4>Patient referrals</h4>
            {doctorReferrals.isLoading && <p>Loading referrals...</p>}
            {doctorReferrals.isError && (
              <div className="notice notice-soft" role="alert">
                <CircleAlert size={18} />
                <p>Unable to load referrals. Check the connection and try again.</p>
              </div>
            )}
            {!doctorReferrals.isLoading && !doctorReferrals.isError && (doctorReferrals.data ?? []).length === 0 && (
              <div className="empty-state">
                <Info size={22} />
                <p>No referrals have been recorded for this patient.</p>
              </div>
            )}

            {(doctorReferrals.data ?? []).map(referral => (
              <button
                key={referral.id}
                type="button"
                className="button-secondary"
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  padding: 14,
                  marginTop: 10,
                  border: selectedReferralId === referral.id ? '2px solid var(--primary-color, #2563eb)' : undefined,
                }}
                onClick={() => {
                  setSelectedReferralId(referral.id);
                  setReferralFeedback(null);
                }}
              >
                <strong>{referral.destination_name}</strong>
                <span style={{ display: 'block', marginTop: 4 }}>
                  {referral.specialty} ? {referral.urgency} ? {referral.status}
                </span>
                <span style={{ display: 'block', marginTop: 4, fontSize: 12 }}>
                  Created {new Date(referral.created_at).toLocaleString()}
                </span>
              </button>
            ))}
          </div>

          {selectedReferralId && (
            <div className="surface" style={{ padding: 16, marginTop: 20 }}>
              <h4>Referral details</h4>

              {selectedDoctorReferral.isLoading && <p>Loading referral details...</p>}
              {selectedDoctorReferral.isError && (
                <div className="notice notice-soft" role="alert">
                  <CircleAlert size={18} />
                  <p>Unable to load this referral. It may no longer be available for this patient.</p>
                </div>
              )}

              {selectedDoctorReferral.data && (
                <>
                  <p><strong>Destination:</strong> {selectedDoctorReferral.data.destination_name}</p>
                  <p><strong>Type:</strong> {selectedDoctorReferral.data.destination_type}</p>
                  <p><strong>Specialty:</strong> {selectedDoctorReferral.data.specialty}</p>
                  <p><strong>Urgency:</strong> {selectedDoctorReferral.data.urgency}</p>
                  <p><strong>Status:</strong> {selectedDoctorReferral.data.status}</p>
                  <p><strong>Reason:</strong> {selectedDoctorReferral.data.reason}</p>
                  {selectedDoctorReferral.data.clinical_notes && (
                    <p><strong>Clinical details:</strong> {selectedDoctorReferral.data.clinical_notes}</p>
                  )}
                  {selectedDoctorReferral.data.follow_up_date && (
                    <p><strong>Follow-up:</strong> {new Date(selectedDoctorReferral.data.follow_up_date).toLocaleDateString()}</p>
                  )}
                  <p><strong>Created:</strong> {new Date(selectedDoctorReferral.data.created_at).toLocaleString()}</p>

                  {selectedDoctorReferral.data.status !== 'completed' &&
                    selectedDoctorReferral.data.status !== 'declined' &&
                    selectedDoctorReferral.data.status !== 'cancelled' && (
                    <div style={{ marginTop: 18 }}>
                      <div className="form-group">
                        <label htmlFor="referral-status-note">Status update note</label>
                        <textarea
                          id="referral-status-note"
                          className="form-input"
                          value={referralStatusNote}
                          onChange={event => setReferralStatusNote(event.target.value)}
                          placeholder="Optional note explaining this status change"
                          rows={2}
                          maxLength={2000}
                        />
                      </div>
                      <div className="prescription-draft-actions">
                        {selectedDoctorReferral.data.status === 'sent' && (
                          <>
                            <button type="button" className="button button-primary" disabled={updateDoctorReferralStatus.isPending} onClick={() => changeDoctorReferralStatus('accepted')}>Mark accepted</button>
                            <button type="button" className="button-secondary" disabled={updateDoctorReferralStatus.isPending} onClick={() => changeDoctorReferralStatus('declined')}>Mark declined</button>
                          </>
                        )}
                        {selectedDoctorReferral.data.status === 'accepted' && (
                          <button type="button" className="button button-primary" disabled={updateDoctorReferralStatus.isPending} onClick={() => changeDoctorReferralStatus('completed')}>Mark completed</button>
                        )}
                        <button type="button" className="button-secondary" disabled={updateDoctorReferralStatus.isPending} onClick={() => changeDoctorReferralStatus('cancelled')}>Cancel referral</button>
                      </div>
                    </div>
                  )}
                </>
              )}

              <div style={{ marginTop: 22 }}>
                <h4>Referral status history</h4>
                {selectedDoctorReferralHistory.isLoading && <p>Loading status history...</p>}
                {selectedDoctorReferralHistory.isError && (
                  <p className="notice notice-soft" role="alert">Unable to load referral history.</p>
                )}
                {(selectedDoctorReferralHistory.data ?? []).map(item => (
                  <div key={item.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border-color, #ddd)' }}>
                    <strong>{item.previous_status ? `${item.previous_status} ? ` : ''}{item.new_status}</strong>
                    <p>{new Date(item.created_at).toLocaleString()}</p>
                    {item.note && <p>{item.note}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  </div>
)}
            </section>
          )}

          {activeSection === 'profile' && (
  <section className="dashboard-section surface">
    <PageHeading
      eyebrow="Professional account"
      title="Doctor profile"
      description="Update your contact and community details. Verified professional credentials remain read-only."
    />

    {doctorProfile.isLoading && (
      <p className="notice notice-soft">Loading professional profile...</p>
    )}

    {doctorProfile.isError && (
      <p className="notice notice-soft">
        Professional profile details could not be loaded. Please check that your doctor profile has been registered.
      </p>
    )}

    {profileMessage && <p className="notice notice-soft" role="status">{profileMessage}</p>}
    {profileError && <p className="notice notice-soft" role="alert">{profileError}</p>}

    {doctorProfile.data && (
      <>
        <form className="doctor-profile-form" onSubmit={submitDoctorProfile}>
          <div className="form-group">
            <label htmlFor="doctor-profile-full-name">Full name</label>
            <input
              id="doctor-profile-full-name"
              className="form-input"
              type="text"
              value={profileFields.full_name}
              onChange={(event) => setProfileFields((fields) => ({ ...fields, full_name: event.target.value }))}
              minLength={2}
              maxLength={120}
              autoComplete="name"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="doctor-profile-phone">Phone number</label>
            <input
              id="doctor-profile-phone"
              className="form-input"
              type="tel"
              value={profileFields.phone}
              onChange={(event) => setProfileFields((fields) => ({ ...fields, phone: event.target.value }))}
              maxLength={50}
              autoComplete="tel"
            />
          </div>

          <div className="form-group">
            <label htmlFor="doctor-profile-area">Community / area</label>
            <input
              id="doctor-profile-area"
              className="form-input"
              type="text"
              value={profileFields.area}
              onChange={(event) => setProfileFields((fields) => ({ ...fields, area: event.target.value }))}
              minLength={2}
              maxLength={120}
              required
            />
          </div>

          <button className="button-primary" type="submit" disabled={updateDoctorProfile.isPending}>
            {updateDoctorProfile.isPending ? 'Saving profile...' : 'Save profile changes'}
          </button>
        </form>

        <div className="profile-grid">
          <div><span>Username</span><strong>{user?.username || 'Not provided'}</strong></div>
          <div><span>Account role</span><strong>Doctor</strong></div>
          <div><span>Medical license number</span><strong>{doctorProfile.data.medical_license_number || 'Not provided'}</strong></div>
          <div><span>Specialty</span><strong>{doctorProfile.data.specialty || 'Not provided'}</strong></div>
          <div>
            <span>Application status</span>
            <strong>{doctorStatus === 'approved' || doctorStatus === 'active' ? 'Approved' : doctorStatus === 'rejected' ? 'Rejected' : 'Pending'}</strong>
          </div>
        </div>

        <p className="notice notice-soft">
          Your medical license, specialty, and application status are managed by the administrator and cannot be changed here.
        </p>
      </>
    )}
  </section>
)}{activeSection === 'settings' && (
            <section className="dashboard-section surface doctor-settings-section">
              <PageHeading
                eyebrow="Account preferences"
                title="Settings"
                description="Manage your account security and review your workspace access."
              />

              <div className="doctor-settings-grid">
                <article className="doctor-settings-card">
                  <div className="doctor-settings-card-heading">
                    <ShieldCheck size={20} />
                    <div>
                      <h3>Account security</h3>
                      <p>Change the password used to sign in to your doctor account.</p>
                    </div>
                  </div>

                  <form className="doctor-password-form" onSubmit={submitPasswordChange}>
                    <div>
                      <label className="field-label" htmlFor="doctor-current-password">Current password</label>
                      <input
                        id="doctor-current-password"
                        type="password"
                        autoComplete="current-password"
                        value={passwordFields.currentPassword}
                        onChange={event => setPasswordFields(value => ({ ...value, currentPassword: event.target.value }))}
                        required
                      />
                    </div>
                    <div>
                      <label className="field-label" htmlFor="doctor-new-password">New password</label>
                      <input
                        id="doctor-new-password"
                        type="password"
                        autoComplete="new-password"
                        value={passwordFields.newPassword}
                        onChange={event => setPasswordFields(value => ({ ...value, newPassword: event.target.value }))}
                        minLength={8}
                        required
                      />
                      <small>Use at least 8 characters.</small>
                    </div>
                    <div>
                      <label className="field-label" htmlFor="doctor-confirm-password">Confirm new password</label>
                      <input
                        id="doctor-confirm-password"
                        type="password"
                        autoComplete="new-password"
                        value={passwordFields.confirmPassword}
                        onChange={event => setPasswordFields(value => ({ ...value, confirmPassword: event.target.value }))}
                        minLength={8}
                        required
                      />
                    </div>

                    {passwordError && <p className="inline-error" role="alert">{passwordError}</p>}
                    {passwordMessage && <p className="mutation-success" role="status">{passwordMessage}</p>}

                    <button type="submit" className="button button-primary" disabled={passwordChange.isPending}>
                      {passwordChange.isPending ? 'Updating password...' : 'Update password'}
                      <ShieldCheck size={16} />
                    </button>
                  </form>
                </article>

                <article className="doctor-settings-card">
                  <div className="doctor-settings-card-heading">
                    <ShieldCheck size={20} />
                    <div>
                      <h3>Account information</h3>
                      <p>Your signed-in account and current workspace status.</p>
                    </div>
                  </div>

                  <dl className="doctor-settings-details">
                    <div><dt>Username</dt><dd>{user.username}</dd></div>
                    <div><dt>Account type</dt><dd>Doctor</dd></div>
                    <div>
                      <dt>Verification status</dt>
                      <dd>{doctorStatus === 'approved' || doctorStatus === 'active' ? 'Approved' : doctorStatus === 'rejected' ? 'Rejected' : 'Pending review'}</dd>
                    </div>
                    <div>
                      <dt>Clinical workspace</dt>
                      <dd>{isDoctorApproved ? 'Approval active' : 'Restricted until approval'}</dd>
                    </div>
                  </dl>

                  <p className="notice notice-soft">
                    Clinical tools remain restricted until administrator approval. Account security settings are available while your application is under review.
                  </p>
                </article>
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}
function MetricCard({ label, value, note, icon }: { label: string; value: string; note: string; icon: ReactNode }) {
  return <article className="metric-card surface"><span className="metric-icon">{icon}</span><span className="metric-label">{label}</span><strong data-testid={`text-metric-${label.toLowerCase().replaceAll(' ', '-')}`}>{value}</strong><small>{note}</small></article>;
}

function WorkspaceSignIn({ kind, message }: { kind: string; message?: string }) {
  return <div className="page-wrap narrow"><PageHeading eyebrow="Restricted workspace" title={kind === 'pharmacist' ? 'Pharmacy workspace' : kind === 'doctor' ? 'Doctor workspace' : 'Administrator workspace'} description={message || 'Sign in with the appropriate account to continue.'} /><div className="empty-state surface"><span className="empty-icon"><LockKeyhole size={22} /></span><h2>Access is protected</h2><p>This workspace is available only to approved accounts. Patient symptom checks remain open to everyone.</p><Link className="button button-primary" href="/login" data-testid="link-workspace-login">Sign in <ArrowRight size={16} /></Link></div><Link href="/" className="back-link" data-testid="link-workspace-home"><ArrowLeft size={15} /> Return to symptom check</Link></div>;
}

function AboutPage() {
  const health = useHealthCheckApiHealthzGet({ query: { queryKey: getHealthCheckApiHealthzGetQueryKey(), retry: false } });
  return <div className="page-wrap about-wrap">
    <div className="about-hero fade-up"><div className="eyebrow"><span className="eyebrow-dot" /> A guide, not a diagnosis</div><h1 className="brand-serif">Better questions.<br /><em>Clearer next steps.</em></h1><p>AI Health Community Assistant is a community health-information prototype designed to help adults make sense of symptoms and prepare for a conversation with a health professional.</p><div className="about-status"><span className={`status-dot ${health.isError ? 'status-dot-muted' : ''}`} /> Prototype service: {health.data?.status || (health.isLoading ? 'checking' : 'status unavailable')}</div></div>
    <div className="about-content">
      <section className="about-block"><div className="about-number">01</div><div><span className="eyebrow">The purpose</span><h2>A calmer first step</h2><p>When you feel unwell, it can be hard to know what details matter or where to turn. This assistant helps organize what you share and offers general information that may help you plan a next step.</p><p>It is made for adults in rural and underserved communities, where getting timely health information can be difficult.</p></div></section>
      <section className="about-block"><div className="about-number">02</div><div><span className="eyebrow">How it works</span><h2>Your words guide the conversation</h2><p>You can describe symptoms in your own words. The service may identify matching symptom terms and return possible explanations, safety guidance, and general care information.</p><div className="about-process"><div><span>1</span><strong>Describe</strong><small>Share what you notice</small></div><ArrowRight size={17} /><div><span>2</span><strong>Review</strong><small>Consider possible explanations</small></div><ArrowRight size={17} /><div><span>3</span><strong>Decide</strong><small>Choose a sensible next step</small></div></div></div></section>
      <section className="about-block"><div className="about-number">03</div><div><span className="eyebrow">Data and safeguards</span><h2>Transparent about what it can’t do</h2><p>Information is generated from the service’s configured symptom, knowledge, and model sources. The assistant may use automated language support, but it cannot examine you, verify every detail, or know your full medical history.</p><div className="limit-grid"><div className="limit-item"><ShieldCheck size={18} /><div><strong>Not a diagnosis</strong><span>Possible explanations are estimates, not clinical conclusions.</span></div></div><div className="limit-item"><Users size={18} /><div><strong>Not a substitute for care</strong><span>Only a qualified health professional can assess your needs.</span></div></div><div className="limit-item"><CircleAlert size={18} /><div><strong>Urgent symptoms need urgent help</strong><span>Do not wait for an online response if you feel seriously unwell.</span></div></div><div className="limit-item"><Info size={18} /><div><strong>Data may be incomplete</strong><span>Local services and medicine information may not be current.</span></div></div></div></div></section>
      <section className="prototype-status-block"><div className="prototype-seal"><Info size={20} /></div><div><span className="eyebrow">Bachelor project prototype</span><h2>Medical content is provisional</h2><p>Clinical and medicine information is pending review by qualified clinicians and pharmacists. This prototype is for evaluation and education only, and must not be relied on for diagnosis or treatment.</p></div></section>
      <div className="about-cta"><div><span className="eyebrow">Ready when you are</span><h2>Start with what you’re noticing.</h2></div><Link href="/" className="button button-primary" data-testid="link-about-start">Check symptoms <ArrowRight size={17} /></Link></div>
    </div>
  </div>;
}

function App() {
  return <QueryClientProvider client={queryClient}><WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}><RootRouter /></WouterRouter></QueryClientProvider>;
}

export default App;










