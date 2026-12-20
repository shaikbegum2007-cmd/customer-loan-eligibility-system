import { createContext, lazy, Suspense, useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, BadgeCheck, Bell, BriefcaseBusiness, Check,
  ChevronDown, ChevronLeft, ChevronRight, CircleHelp, Clock3, FileCheck2, FilePlus2,
  Eye, EyeOff, HandCoins, Home, KeyRound, Landmark, LayoutDashboard, LogOut, Mail,
  Menu, Search, ShieldCheck, Sparkles, UserRound, WalletCards, X,
} from "lucide-react";
import { api, currency, dateLabel } from "./api.js";

const AuthContext = createContext(null);
const useAuth = () => useContext(AuthContext);
const AdminAnalytics = lazy(() => import("./AdminCharts.jsx"));

function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  useEffect(() => {
    localStorage.removeItem("loan-token");
    localStorage.removeItem("loan-user");
    let active = true;
    function handleUnauthorized() {
      if (active) {
        setUser(null);
        setChecking(false);
      }
    }
    window.addEventListener("auth:unauthorized", handleUnauthorized);
    api("/auth/me")
      .then((profile) => { if (active) setUser(profile); })
      .catch(() => { if (active) setUser(null); })
      .finally(() => { if (active) setChecking(false); });
    return () => {
      active = false;
      window.removeEventListener("auth:unauthorized", handleUnauthorized);
    };
  }, []);
  const value = useMemo(() => ({
    user,
    checking,
    async signIn(credentials, admin = false) {
      const result = await api(admin ? "/auth/admin/login" : "/auth/login", {
        method: "POST", body: JSON.stringify(credentials),
      });
      setUser(result.user);
      return result.user;
    },
    async register(values) {
      const result = await api("/auth/register", { method: "POST", body: JSON.stringify(values) });
      setUser(result.user);
      return result.user;
    },
    async signOut() {
      await api("/auth/logout", { method: "POST" });
      setUser(null);
    },
  }), [user, checking]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function Guard({ role }) {
  const { user, checking } = useAuth();
  const location = useLocation();
  if (checking) return <div className="screen-loader"><span className="loader" /> Securing your workspace…</div>;
  if (!user) return <Navigate to="/login" state={{ from: location }} replace />;
  if (role && user.role !== role) return <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} replace />;
  return <Outlet />;
}

function App() {
  return <AuthProvider><Routes>
    <Route path="/" element={<HomePage />} />
    <Route path="/login" element={<AuthPage />} />
    <Route path="/register" element={<AuthPage register />} />
    <Route path="/admin/login" element={<AuthPage admin />} />
    <Route path="/forgot-password" element={<ForgotPasswordPage />} />
    <Route path="/reset-password" element={<ResetPasswordPage />} />
    <Route element={<Guard />}>
      <Route element={<Shell />}>
        <Route path="/profile" element={<ProfilePage />} />
        <Route path="/settings/notifications" element={<NotificationSettingsPage />} />
      </Route>
    </Route>
    <Route element={<Guard role="customer" />}>
      <Route element={<Shell />}><Route path="/dashboard" element={<CustomerDashboard />} />
        <Route path="/applications/new" element={<ApplicationForm />} />
        <Route path="/applications/:id" element={<ApplicationDetail />} />
      </Route>
    </Route>
    <Route element={<Guard role="admin" />}>
      <Route element={<Shell />}><Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/applications" element={<AdminApplications />} />
        <Route path="/admin/customers" element={<AdminCustomers />} />
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/" replace />} />
  </Routes></AuthProvider>;
}

function HomePage() {
  const { user } = useAuth();
  return <div className="home-page">
    <header className="public-nav">
      <Link to="/" className="brand"><span className="brand-mark"><Landmark size={21} /></span><span>clearpath<span className="brand-dot">.</span></span></Link>
      <nav className="public-links"><a href="#how-it-works">How it works</a><a href="#services">Loan options</a><a href="#why-clearpath">About</a><a href="#contact">Contact</a></nav>
      <div className="public-actions">
        {user ? <Link to={user.role === "admin" ? "/admin" : "/dashboard"} className="btn btn-primary btn-small">My workspace <ArrowRight size={15} /></Link> : <>
          <Link className="login-link" to="/login">Log in</Link><Link className="btn btn-primary btn-small" to="/register">Get started <ArrowRight size={15} /></Link>
        </>}
      </div>
    </header>
    <main>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> A clearer way to move forward</div>
          <h1>Your next chapter<br />starts <span>with clarity.</span></h1>
          <p>Understand your loan eligibility before you apply. A simple, transparent assessment puts your plans — and the reasons behind your result — in focus.</p>
          <div className="hero-actions"><Link to={user ? "/applications/new" : "/register"} className="btn btn-primary">Check my eligibility <ArrowRight size={17} /></Link><a className="text-button" href="#how-it-works">See how it works <ChevronRight size={16} /></a></div>
          <div className="trust-row"><div className="avatar-stack"><span>R</span><span>P</span><span>A</span><span>+</span></div><div><strong>Built around your best interests</strong><small>Transparent. Thoughtful. Always yours.</small></div></div>
        </div>
        <div className="hero-art">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="hero-card">
            <div className="hero-card-top"><div><small>HOW THE ESTIMATE WORKS</small><span className="live-tag"><i /> SAMPLE RULES</span></div><span className="card-icon"><Sparkles size={18} /></span></div>
              <div className="hero-loan"><span>A clearer estimate, built around you</span></div>
              <div className="hero-progress"><span style={{ width: "40%" }} /></div>
              <div className="hero-metrics"><div><span>Debt-to-income cap</span><strong>40% <small>of income</small></strong></div><div><span>Interest rates</span><strong className="good-label">Loan-type based</strong></div></div>
            <div className="hero-divider" />
            <div className="hero-note"><span className="note-icon"><Check size={15} /></span><span>Every estimate includes the sample rules and reasons behind it.</span></div>
          </div>
          <span className="hero-sparkle sparkle-a">✳</span><span className="hero-sparkle sparkle-b">✳</span>
        </div>
        <div className="hero-footnote"><span><ShieldCheck size={14} /> Your information stays yours</span><span><i /> An academic assessment — not a lending decision</span></div>
      </section>
      <section className="value-strip"><div><span className="strip-icon"><Clock3 size={18} /></span><span><strong>A few minutes</strong><small>Simple guided application</small></span></div><div><span className="strip-icon"><FileCheck2 size={18} /></span><span><strong>Clear answers</strong><small>Know what shaped your result</small></span></div><div><span className="strip-icon"><ShieldCheck size={18} /></span><span><strong>Private by design</strong><small>Your details stay protected</small></span></div></section>
      <section className="how-section" id="how-it-works">
        <div className="section-heading"><span className="section-kicker">A little more certainty</span><h2>Good decisions start<br />with <span>good information.</span></h2><p>No guesswork, no complicated jargon. Just a clear path from your plans to a better understanding of your options.</p></div>
        <div className="steps-grid"><article className="step-card"><span className="step-number">01</span><div className="step-icon"><FilePlus2 /></div><h3>Tell us about your plans</h3><p>Share a few details about your income, commitments, and the loan you have in mind.</p><span className="step-bottom">A guided, secure form <ArrowRight size={15} /></span></article><article className="step-card"><span className="step-number">02</span><div className="step-icon"><Sparkles /></div><h3>Get a clear assessment</h3><p>Our sample rules look at affordability and eligibility factors — and explain the result.</p><span className="step-bottom">Transparent by design <ArrowRight size={15} /></span></article><article className="step-card"><span className="step-number">03</span><div className="step-icon"><HandCoins /></div><h3>Move ahead with confidence</h3><p>Track your application and, where applicable, see review updates in one place.</p><span className="step-bottom">Your own dashboard <ArrowRight size={15} /></span></article></div>
      </section>
      <section className="services-section" id="services"><div className="section-heading"><span className="section-kicker">Explore your options</span><h2>One platform for<br /><span>what comes next.</span></h2><p>Choose the kind of loan you’re exploring. Every option uses a clearly labeled sample rate in the academic assessment.</p></div><div className="services-grid">{[{ name: "Personal", text: "Everyday plans", icon: WalletCards }, { name: "Home", text: "A place of your own", icon: Home }, { name: "Education", text: "Invest in learning", icon: Landmark }, { name: "Vehicle", text: "Get where you’re going", icon: HandCoins }, { name: "Business", text: "Build your next idea", icon: BriefcaseBusiness }].map(({ name, text, icon: Icon }) => <Link className="service-card" to={user ? "/applications/new" : "/register"} key={name}><span className="service-icon"><Icon size={18} /></span><strong>{name}</strong><small>{text}</small><ArrowRight size={14} className="service-arrow" /></Link>)}</div></section>
      <section className="about-band" id="why-clearpath"><div className="about-mark"><Landmark size={27} /></div><div><span className="section-kicker">Created for clearer choices</span><h2>Finance should feel<br />understandable.</h2><p>Clearpath is a student-built academic project exploring how thoughtful technology can make a complex process easier to understand. Our sample eligibility rules are transparent, configurable, and designed for learning.</p></div><div className="about-stats"><div><strong>Clear criteria</strong><small>Sample rules are documented</small></div><div><strong>Reasons included</strong><small>Understand each result</small></div></div></section>
      <section className="cta-section"><div className="cta-glow" /><div className="cta-content"><span className="section-kicker">Your next step, made simpler</span><h2>See where you stand.</h2><p>Start your free academic eligibility assessment today.</p><Link to={user ? "/applications/new" : "/register"} className="btn btn-white">Start my assessment <ArrowRight size={16} /></Link><small>No commitment. Just a clearer picture.</small></div></section>
      <section className="disclaimer-band"><ShieldCheck size={19} /><p><strong>A note on this assessment</strong><br />Clearpath is an academic demonstration. Results are generated using sample rules for educational purposes only and do not represent a bank offer, credit decision, or financial advice.</p></section>
    </main>
    <footer className="public-footer" id="contact"><div><Link to="/" className="brand brand-footer"><span className="brand-mark"><Landmark size={19} /></span><span>clearpath<span className="brand-dot">.</span></span></Link><p>A student project for making financial decisions feel a little clearer.</p></div><div className="footer-school"><strong>II Year B.Tech — I Semester</strong><span>CSE (AIML) · VVIT University, Nambur</span><span>Software Engineering Project</span></div><span className="footer-copy">© 2026 Clearpath · Academic project</span></footer>
  </div>;
}

function AuthPage({ register = false, admin = false }) {
  const { signIn, register: signUp } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ full_name: "", email: "", mobile: "", password: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function change(event) { setForm({ ...form, [event.target.name]: event.target.value }); }
  async function submit(event) {
    event.preventDefault(); setError("");
    if (register && form.password !== form.confirm) { setError("Your passwords do not match."); return; }
    setBusy(true);
    try {
      const user = register
        ? await signUp({ full_name: form.full_name, email: form.email, mobile: form.mobile, password: form.password })
        : await signIn({ email: form.email, password: form.password }, admin);
      navigate(location.state?.from?.pathname || (user.role === "admin" ? "/admin" : "/dashboard"), { replace: true });
    } catch (issue) { setError(issue.message); } finally { setBusy(false); }
  }
  return <div className="auth-page">
    <aside className="auth-aside"><Link to="/" className="brand"><span className="brand-mark"><Landmark size={21} /></span><span>clearpath<span className="brand-dot">.</span></span></Link><div className="auth-aside-content"><div className="auth-illustration"><div className="auth-orbit" /><div className="auth-illustration-icon"><Landmark size={36} /></div><div className="auth-float-card"><Check size={15} /><span>Clarity at every step</span></div></div><span className="section-kicker">A clearer path forward</span><h2>Your goals deserve<br />a clearer picture.</h2><p>Understand your options with a transparent assessment and a personal dashboard that keeps everything in one place.</p><div className="auth-quote"><span>“</span><p>Good financial decisions begin with understanding.</p></div></div><span className="auth-aside-bottom">II Year B.Tech · CSE (AIML) · VVIT University</span></aside>
    <main className="auth-main"><Link to="/" className="back-home"><ChevronLeft size={16} /> Back to home</Link><div className="auth-form-wrap"><div className="auth-mobile-brand"><Link to="/" className="brand"><span className="brand-mark"><Landmark size={19} /></span><span>clearpath<span className="brand-dot">.</span></span></Link></div><span className="section-kicker">{admin ? "Administration" : register ? "A more informed start" : "Welcome back"}</span><h1>{admin ? "Admin sign in" : register ? "Create your account" : "Sign in to Clearpath"}</h1><p className="auth-lead">{admin ? "Access application reviews and platform analytics." : register ? "Create your secure account to begin your assessment." : "Your applications and updates are right where you left them."}</p>
      {location.state?.passwordReset && <div className="success-notice"><Check size={16} />Your password was reset. Sign in with your new password.</div>}
      <form className="form-stack" onSubmit={submit}>
        {register && <Field label="Full name" name="full_name" value={form.full_name} onChange={change} placeholder="e.g. Ananya Rao" required minLength={2} autoComplete="name" />}
        <Field label="Email address" name="email" type="email" value={form.email} onChange={change} placeholder="you@example.com" required autoComplete="email" />
        {register && <Field label="Mobile number" name="mobile" type="tel" value={form.mobile} onChange={change} placeholder="+91 98765 43210" required pattern="[+]?[0-9\s\x2d]{8,20}" autoComplete="tel" />}
        <Field label="Password" name="password" type="password" value={form.password} onChange={change} placeholder={register ? "At least 10 characters" : "Enter your password"} required minLength={register ? 10 : 1} maxLength={72} autoComplete={register ? "new-password" : "current-password"} />
        {register && <Field label="Confirm password" name="confirm" type="password" value={form.confirm} onChange={change} placeholder="Enter your password again" required minLength={10} autoComplete="new-password" />}
        {error && <div className="inline-error" role="alert">{error}</div>}
        <button className="btn btn-primary auth-submit" disabled={busy}>{busy ? <><span className="mini-loader" /> Please wait…</> : <>{admin ? "Sign in to admin" : register ? "Create my account" : "Sign in"} <ArrowRight size={16} /></>}</button>
      </form>
      <div className="auth-switch">{register ? <>Already have an account? <Link to="/login">Sign in</Link></> : <>New to Clearpath? <Link to="/register">Create an account</Link></>}</div>
      {!register && !admin && <Link to="/forgot-password" className="forgot-password-link">Forgot your password?</Link>}
      {!register && !admin && <Link to="/admin/login" className="admin-entry">Administrator sign in <ArrowRight size={14} /></Link>}
      <div className="auth-security"><ShieldCheck size={16} /><span>Your information is secured and only used for this academic assessment.</span></div>
    </div><span className="auth-footer-copy">A student-built academic project · VVIT University</span></main>
  </div>;
}

function RecoveryLayout({ eyebrow, title, description, children }) {
  return <div className="auth-page">
    <aside className="auth-aside"><Link to="/" className="brand"><span className="brand-mark"><Landmark size={21} /></span><span>clearpath<span className="brand-dot">.</span></span></Link><div className="auth-aside-content"><div className="auth-illustration"><div className="auth-orbit" /><div className="auth-illustration-icon"><KeyRound size={34} /></div><div className="auth-float-card"><ShieldCheck size={15} /><span>Account security</span></div></div><span className="section-kicker">A clearer path forward</span><h2>Your account,<br />securely yours.</h2><p>We use secure, expiring links to help you regain access without sharing or storing your password in plain text.</p><div className="auth-quote"><span><ShieldCheck size={18} /></span><p>Your password stays private, even during recovery.</p></div></div><span className="auth-aside-bottom">II Year B.Tech · CSE (AIML) · VVIT University</span></aside>
    <main className="auth-main"><Link to="/login" className="back-home"><ChevronLeft size={16} /> Back to sign in</Link><div className="auth-form-wrap"><div className="auth-mobile-brand"><Link to="/" className="brand"><span className="brand-mark"><Landmark size={19} /></span><span>clearpath<span className="brand-dot">.</span></span></Link></div><span className="section-kicker">{eyebrow}</span><h1>{title}</h1><p className="auth-lead">{description}</p>{children}</div><span className="auth-footer-copy">A student-built academic project · VVIT University</span></main>
  </div>;
}

function ForgotPasswordPage() {
  const { user } = useAuth();
  const [email, setEmail] = useState(user?.email || "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const result = await api("/auth/password-reset/request", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      setMessage(result.message);
    } catch (issue) {
      setError(issue.message);
    } finally {
      setBusy(false);
    }
  }
  return <RecoveryLayout eyebrow="ACCOUNT RECOVERY" title="Reset your password" description="Enter the email address linked to your account. We’ll send a secure, time-limited reset link if it’s registered.">
    <form className="form-stack" onSubmit={submit}>
      <Field label="Email address" name="email" type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required autoComplete="email" maxLength={254} />
      {message && <div className="success-notice" role="status"><Mail size={16} />{message}</div>}
      {error && <div className="inline-error" role="alert">{error}</div>}
      <button className="btn btn-primary auth-submit" disabled={busy}>{busy ? <><span className="mini-loader" /> Sending link…</> : <>Send reset link <ArrowRight size={16} /></>}</button>
    </form>
    <div className="auth-switch">Remembered your password? <Link to="/login">Sign in</Link></div>
  </RecoveryLayout>;
}

function ResetPasswordPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const token = useMemo(() => {
    const fragment = new URLSearchParams(location.hash.slice(1));
    return fragment.get("token") || new URLSearchParams(location.search).get("token") || "";
  }, [location.hash, location.search]);
  const [form, setForm] = useState({ new_password: "", confirm_password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function change(event) { setForm({ ...form, [event.target.name]: event.target.value }); }
  async function submit(event) {
    event.preventDefault();
    setError("");
    if (!token) {
      setError("This reset link is invalid or has expired. Request a new link to continue.");
      return;
    }
    if (form.new_password !== form.confirm_password) {
      setError("Your new passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await api("/auth/password-reset/confirm", {
        method: "POST",
        body: JSON.stringify({ token, ...form }),
      });
      window.dispatchEvent(new Event("auth:unauthorized"));
      navigate("/login", { replace: true, state: { passwordReset: true } });
    } catch (issue) {
      setError(issue.message);
    } finally {
      setBusy(false);
    }
  }
  return <RecoveryLayout eyebrow="SECURE RESET" title="Choose a new password" description="Create a strong password you haven’t used for this account before.">
    <form className="form-stack" onSubmit={submit}>
      <PasswordField label="New password" name="new_password" value={form.new_password} onChange={change} autoComplete="new-password" />
      <PasswordField label="Confirm new password" name="confirm_password" value={form.confirm_password} onChange={change} autoComplete="new-password" />
      {!token && <div className="inline-error" role="alert">This reset link is invalid or has expired. Request a new link to continue.</div>}
      {error && <div className="inline-error" role="alert">{error}</div>}
      <button className="btn btn-primary auth-submit" disabled={busy || !token}>{busy ? <><span className="mini-loader" /> Updating password…</> : <>Set new password <ArrowRight size={16} /></>}</button>
      {!token && <Link className="forgot-password-link" to="/forgot-password">Request another reset link</Link>}
    </form>
  </RecoveryLayout>;
}

function ProfilePage() {
  const { user } = useAuth();
  const [passwordOpen, setPasswordOpen] = useState(false);
  const [notice, setNotice] = useState("");
  return <>
    <PageIntro eyebrow="ACCOUNT SETTINGS" title="Your profile" description="Review your account details and keep your sign-in secure." />
    {notice && <div className="success-notice"><Check size={16} />{notice}</div>}
    <section className="panel profile-card">
      <div className="profile-identity"><span className="profile-large-avatar">{user?.name?.trim()?.[0]?.toUpperCase() || "U"}</span><div><h2>{user?.name}</h2><p>{user?.email}</p></div><span className="profile-role">{user?.role === "admin" ? "Administrator" : "Customer"}</span></div>
      <div className="profile-details"><div><span>Full name</span><strong>{user?.name}</strong></div><div><span>Email address</span><strong>{user?.email}</strong></div><div><span>Account type</span><strong>{user?.role === "admin" ? "Administrator" : "Customer account"}</strong></div></div>
      <div className="profile-security"><span className="profile-security-icon"><KeyRound size={17} /></span><div><strong>Password & security</strong><p>Change your password to keep your account protected.</p></div><button className="btn btn-outline" onClick={() => setPasswordOpen(true)}>Update password</button></div>
    </section>
    {passwordOpen && <UpdatePasswordModal onClose={() => setPasswordOpen(false)} onSuccess={(message) => { setNotice(message); setPasswordOpen(false); }} />}
  </>;
}

function NotificationSettingsPage() {
  const [preferences, setPreferences] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    api("/auth/notifications")
      .then((result) => { if (active) setPreferences(result.preferences); })
      .catch((issue) => { if (active) setError(issue.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadAttempt]);

  const options = [
    { key: "email_notifications", title: "Email Notifications", description: "Receive account and application messages by email.", icon: Mail },
    { key: "push_notifications", title: "Push Notifications", description: "Receive timely updates in your browser or device.", icon: Bell },
    { key: "important_updates", title: "Important Updates", description: "Hear about significant changes to your applications.", icon: BadgeCheck },
    { key: "account_security_alerts", title: "Account Security Alerts", description: "Get notified about important account security events.", icon: ShieldCheck },
  ];
  function toggle(key) {
    setPreferences((current) => ({ ...current, [key]: !current[key] }));
    setNotice("");
  }
  async function save() {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const result = await api("/auth/notifications", {
        method: "PUT",
        body: JSON.stringify(preferences),
      });
      setPreferences(result.preferences);
      setNotice(result.message);
    } catch (issue) {
      setError(issue.message);
    } finally {
      setSaving(false);
    }
  }
  return <>
    <PageIntro eyebrow="PREFERENCES" title="Notification settings" description="Choose which updates you’d like to receive." action={<Link className="btn btn-outline" to="/profile"><UserRound size={15} /> View profile</Link>} />
    {notice && <div className="success-notice" role="status"><Check size={16} />{notice}</div>}
    {error && !loading && !preferences && <div className="inline-error settings-error" role="alert">{error}<button className="settings-retry" onClick={() => setLoadAttempt((attempt) => attempt + 1)}>Try again</button></div>}
    {loading ? <LoadingState /> : preferences && <section className="panel notification-settings-panel">
      <div className="panel-heading"><div><h2>Your preferences</h2><p>These settings are saved to your account.</p></div><span className="settings-lock"><ShieldCheck size={14} /> Private</span></div>
      <div className="notification-preference-list">
        {options.map(({ key, title, description, icon: Icon }) => <div className="notification-preference-row" key={key}>
          <span className="preference-icon"><Icon size={17} /></span>
          <span className="preference-copy"><strong>{title}</strong><small>{description}</small></span>
          <button type="button" className={`settings-toggle ${preferences[key] ? "settings-toggle-on" : ""}`} role="switch" aria-checked={preferences[key]} aria-label={`${title}: ${preferences[key] ? "On" : "Off"}`} onClick={() => toggle(key)} disabled={saving}><span /></button>
        </div>)}
      </div>
      {error && <div className="inline-error settings-error" role="alert">{error}</div>}
      <div className="settings-footer"><span>Your changes take effect after saving.</span><button className="btn btn-primary" onClick={save} disabled={saving}>{saving ? <><span className="mini-loader" /> Saving…</> : <>Save Settings <Check size={15} /></>}</button></div>
    </section>}
  </>;
}

function UpdatePasswordModal({ onClose, onSuccess }) {
  const [form, setForm] = useState({ current_password: "", new_password: "", confirm_password: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  function change(event) { setForm({ ...form, [event.target.name]: event.target.value }); }
  async function submit(event) {
    event.preventDefault();
    setError("");
    if (form.new_password !== form.confirm_password) {
      setError("Your new passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      const result = await api("/auth/password/update", {
        method: "POST",
        body: JSON.stringify(form),
      });
      onSuccess(result.message || "Your password was updated.");
    } catch (issue) {
      setError(issue.message);
    } finally {
      setBusy(false);
    }
  }
  return <div className="modal-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
    <section className="review-modal password-modal" role="dialog" aria-modal="true" aria-labelledby="password-modal-title">
      <div className="modal-head"><div><span className="section-kicker">ACCOUNT SECURITY</span><h2 id="password-modal-title">Update password</h2></div><button className="icon-btn" onClick={onClose} aria-label="Close password dialog"><X size={19} /></button></div>
      <form className="password-modal-form" onSubmit={submit}>
        <PasswordField label="Current password" name="current_password" value={form.current_password} onChange={change} autoComplete="current-password" />
        <PasswordField label="New password" name="new_password" value={form.new_password} onChange={change} autoComplete="new-password" />
        <PasswordField label="Confirm new password" name="confirm_password" value={form.confirm_password} onChange={change} autoComplete="new-password" />
        <p className="password-guidance">Use at least 10 characters, including a letter and a number.</p>
        {error && <div className="inline-error" role="alert">{error}</div>}
        <div className="modal-actions"><button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? "Updating…" : "Save password"} <Check size={15} /></button></div>
      </form>
    </section>
  </div>;
}

function PasswordField({ label, name, value, onChange, autoComplete }) {
  const [visible, setVisible] = useState(false);
  return <label className="field password-field"><span>{label} <b>*</b></span><div className="password-input-wrap"><input type={visible ? "text" : "password"} name={name} value={value} onChange={onChange} required minLength={name === "current_password" ? 1 : 10} maxLength={72} autoComplete={autoComplete} /><button type="button" className="password-visibility" onClick={() => setVisible(!visible)} aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`} aria-pressed={visible}>{visible ? <EyeOff size={16} /> : <Eye size={16} />}</button></div></label>;
}

function ProfileMenu({ user, onUpdatePassword, onLogout }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    function closeOutside(event) {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    }
    function closeOnEscape(event) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);
  function close() { setOpen(false); }
  const initial = user?.name?.trim()?.[0]?.toUpperCase() || "U";
  return <div
    className={`profile-menu-wrap ${open ? "profile-menu-open" : ""}`}
    ref={menuRef}
    onMouseEnter={() => setOpen(true)}
    onMouseLeave={close}
    onFocus={() => setOpen(true)}
    onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) close();
    }}
  >
    <button className="profile-trigger" aria-label="Open profile menu" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}>
      <span className="topbar-avatar">{initial}</span>
      <ChevronDown size={14} className="profile-trigger-chevron" />
    </button>
    {open && <div className="profile-dropdown" role="menu" aria-label="Profile menu">
      <div className="profile-dropdown-identity">
        <span className="profile-dropdown-avatar">{initial}</span>
        <span><strong>{user?.name}</strong><small>{user?.email}</small></span>
      </div>
      <div className="profile-menu-divider" />
      <Link to="/profile" role="menuitem" className="profile-menu-item" onClick={close}><UserRound size={16} /><span>View Profile</span><ChevronRight size={14} /></Link>
      <button role="menuitem" className="profile-menu-item" onClick={() => { close(); onUpdatePassword(); }}><KeyRound size={16} /><span>Update Password</span><ChevronRight size={14} /></button>
      <Link to="/forgot-password" role="menuitem" className="profile-menu-item" onClick={close}><Mail size={16} /><span>Reset Password</span><ChevronRight size={14} /></Link>
      <Link to="/settings/notifications" role="menuitem" className="profile-menu-item" onClick={close}><Bell size={16} /><span>Notification Settings</span><ChevronRight size={14} /></Link>
      <div className="profile-menu-divider" />
      <button role="menuitem" className="profile-menu-item profile-menu-logout" onClick={() => { close(); onLogout(); }}><LogOut size={16} /><span>Logout</span></button>
    </div>}
  </div>;
}

function Shell() {
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [securityNotice, setSecurityNotice] = useState("");
  const [passwordOpen, setPasswordOpen] = useState(false);
  const admin = user?.role === "admin";
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const nav = admin
    ? [{ to: "/admin", label: "Overview", icon: LayoutDashboard }, { to: "/admin/applications", label: "Applications", icon: FileCheck2 }, { to: "/admin/customers", label: "Customers", icon: BriefcaseBusiness }]
    : [{ to: "/dashboard", label: "Overview", icon: LayoutDashboard }, { to: "/applications/new", label: "New application", icon: FilePlus2 }];
  const pageTitle = nav.find((item) => item.to === location.pathname)?.label || (location.pathname === "/profile" ? "My profile" : location.pathname === "/settings/notifications" ? "Notification settings" : location.pathname.includes("/applications/") ? "Application details" : "Workspace");
  async function handleSignOut() {
    setLogoutError("");
    try { await signOut(); navigate("/login", { replace: true }); }
    catch (issue) { setLogoutError(issue.message); }
  }
  return <>
  <div className="workspace">
    {mobileOpen && <button className="mobile-scrim" onClick={() => setMobileOpen(false)} aria-label="Close menu" />}
    <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
      <Link to="/" className="brand sidebar-brand"><span className="brand-mark"><Landmark size={20} /></span><span>clearpath<span className="brand-dot">.</span></span></Link>
      <div className="sidebar-label">WORKSPACE</div>
      <nav className="side-nav">{nav.map(({ to, label, icon: Icon }) => <Link key={to} to={to} onClick={() => setMobileOpen(false)} className={`side-link ${location.pathname === to ? "active" : ""}`}><Icon size={18} /><span>{label}</span>{label === "New application" && <span className="side-plus">+</span>}</Link>)}</nav>
      <div className="sidebar-help"><div className="help-icon"><CircleHelp size={17} /></div><strong>Need a hand?</strong><p>We're here to help you understand your assessment.</p><a href="/#contact">Project information <ArrowRight size={13} /></a></div>
      {logoutError && <div className="inline-error" role="alert">{logoutError}</div>}
      <div className="sidebar-bottom"><div className="user-avatar">{user?.name?.trim()?.[0]?.toUpperCase() || "U"}</div><div className="sidebar-user"><strong>{user?.name}</strong><span>{admin ? "Administrator" : "Customer account"}</span></div><button className="icon-btn logout-btn" onClick={handleSignOut} title="Sign out"><LogOut size={17} /></button></div>
    </aside>
    <main className="workspace-main"><header className="workspace-topbar"><div className="topbar-left"><button className="icon-btn menu-toggle" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={19} /></button><div className="breadcrumbs"><span>{admin ? "Administration" : "My workspace"}</span><ChevronRight size={14} /><strong>{pageTitle}</strong></div></div><div className="topbar-right"><span className="workspace-date">{new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short" }).format(new Date())}</span><span className="topbar-divider" /><div className="notification-wrap"><button className="icon-btn notification-btn" aria-label="Notifications" aria-expanded={notificationsOpen} onClick={() => setNotificationsOpen(!notificationsOpen)}><Bell size={18} /></button>{notificationsOpen && <div className="notification-popover"><strong>You’re all caught up</strong><p>Application updates and review notes appear in your application timeline.</p><Link to={admin ? "/admin/applications" : "/dashboard"} onClick={() => setNotificationsOpen(false)}>View activity <ArrowRight size={13} /></Link></div>}</div><ProfileMenu user={user} onUpdatePassword={() => setPasswordOpen(true)} onLogout={handleSignOut} /></div></header><section className="page-container">{securityNotice && <div className="success-notice"><Check size={16} />{securityNotice}</div>}<Outlet /></section><footer className="workspace-footer"><span>Clearpath <span>·</span> Academic assessment platform</span><span>For educational purposes only</span></footer></main>
  </div>
  {passwordOpen && <UpdatePasswordModal onClose={() => setPasswordOpen(false)} onSuccess={(message) => { setSecurityNotice(message); setPasswordOpen(false); }} />}
  </>;
}

function PageIntro({ eyebrow, title, description, action }) {
  return <div className="page-intro"><div><span className="section-kicker">{eyebrow}</span><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

function MetricCard({ label, value, icon: Icon, tone = "blue", note, trend }) {
  return <article className="metric-card"><div className="metric-head"><span>{label}</span><span className={`metric-icon ${tone}`}><Icon size={18} /></span></div><div className="metric-value">{value}</div><div className="metric-note">{trend && <span className="metric-trend"><ArrowUpRight size={13} />{trend}</span>}{note}</div></article>;
}

function StatusBadge({ status }) {
  const key = (status || "Submitted").toLowerCase().replace(" ", "-");
  return <span className={`status-badge status-${key}`}><i />{status}</span>;
}

function CustomerDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { api("/customer/dashboard").then(setData).catch((issue) => setError(issue.message)); }, []);
  if (error) return <ErrorState message={error} />;
  if (!data) return <LoadingState />;
  const counts = data.counts;
  return <>
    <PageIntro eyebrow="YOUR FINANCIAL SNAPSHOT" title={`Good ${greeting()}, ${user?.name?.split(" ")[0] || "there"}.`} description="A clear view of your applications, progress, and what comes next." action={<Link className="btn btn-primary" to="/applications/new"><FilePlus2 size={16} /> Start an application</Link>} />
    <div className="customer-banner"><div className="banner-symbol"><Sparkles size={20} /></div><div><strong>Make your next move with more confidence.</strong><p>Start with a transparent eligibility assessment and see exactly how your details shape the result.</p></div><Link to="/applications/new" className="banner-link">Check eligibility <ArrowRight size={15} /></Link></div>
    <div className="metrics-grid"><MetricCard label="Total applications" value={counts.total} icon={FileCheck2} note="Across all time" /><MetricCard label="Approved" value={counts.approved} icon={BadgeCheck} tone="green" note="Ready for the next step" /><MetricCard label="In progress" value={counts.pending} icon={Clock3} tone="amber" note="Being reviewed" /><MetricCard label="Not approved" value={counts.rejected} icon={ArrowDownRight} tone="rose" note="See your assessment details" /></div>
    <section className="panel recent-panel"><div className="panel-heading"><div><h2>Recent applications</h2><p>Track your latest assessment activity</p></div><span className="record-count">{data.applications.length} records</span></div>
      {data.applications.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Application</th><th>Loan type</th><th>Requested amount</th><th>Submitted</th><th>Status</th><th /></tr></thead><tbody>{data.applications.map((app) => <tr key={app.id}><td><Link className="table-reference" to={`/applications/${app.id}`}>{app.reference}</Link><span className="table-subtext">{app.applicant_name}</span></td><td>{app.loan_type}</td><td>{currency(app.requested_amount)}</td><td>{dateLabel(app.created_at)}</td><td><StatusBadge status={app.status} /></td><td><Link to={`/applications/${app.id}`} className="table-action" aria-label={`View ${app.reference}`}><ChevronRight size={17} /></Link></td></tr>)}</tbody></table></div> : <EmptyState title="Your journey starts here" text="Submit an application to see your assessment and status updates here." action={<Link className="btn btn-primary btn-small" to="/applications/new">Create application <ArrowRight size={15} /></Link>} />}
    </section>
    <div className="disclaimer-inline"><ShieldCheck size={16} /><span>Your assessment uses transparent sample rules for academic purposes only — it is not an actual lending decision.</span><Link to="/">Learn more</Link></div>
  </>;
}

function greeting() {
  const hour = new Date().getHours();
  return hour < 12 ? "morning" : hour < 18 ? "afternoon" : "evening";
}

const emptyApplication = {
  full_name: "", email: "", mobile: "", date_of_birth: "", gender: "",
  address: "", employment_type: "", company_name: "", monthly_income: "",
  monthly_expenses: "", existing_loan_amount: "0", existing_emi: "0",
  credit_score: "", work_experience_years: "", loan_type: "", requested_amount: "",
  tenure_months: "36", purpose: "",
};

function ApplicationForm() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ ...emptyApplication, full_name: user?.name || "", email: user?.email || "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [step, setStep] = useState(1);
  function change(event) { setValues({ ...values, [event.target.name]: event.target.value }); }
  function next(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (form.reportValidity()) { setError(""); setStep(2); window.scrollTo({ top: 0, behavior: "smooth" }); }
  }
  async function submit(event) {
    event.preventDefault(); setError(""); setBusy(true);
    try {
      const app = await api("/applications", { method: "POST", body: JSON.stringify(values) });
      navigate(`/applications/${app.id}`, { state: { newlySubmitted: true } });
    } catch (issue) { setError(issue.message); setBusy(false); }
  }
  return <>
    <PageIntro eyebrow="A FEW DETAILS, A CLEARER PICTURE" title="Start your assessment" description="Share your information to receive a transparent academic eligibility estimate." />
    <div className="assessment-disclaimer"><ShieldCheck size={17} /><span><strong>Academic assessment only.</strong> Results use sample rules, not a bank's underwriting model, and are not a credit or lending decision.</span></div>
    <div className="form-layout"><div className="form-main"><div className="stepper"><div className={`stepper-item ${step >= 1 ? "active" : ""}`}><span>{step > 1 ? <Check size={14} /> : "1"}</span><div><strong>Your details</strong><small>Personal, work & finances</small></div></div><div className={`stepper-line ${step > 1 ? "complete" : ""}`} /><div className={`stepper-item ${step >= 2 ? "active" : ""}`}><span>2</span><div><strong>Loan request</strong><small>Amount & purpose</small></div></div></div>
      <form onSubmit={step === 1 ? next : submit} className="application-card">
        {step === 1 ? <>
          <div className="form-section-title"><span className="form-section-icon"><BriefcaseBusiness size={17} /></span><div><h2>Personal information</h2><p>Tell us a little about yourself.</p></div></div>
          <div className="field-grid"><Field label="Full name" name="full_name" value={values.full_name} onChange={change} required autoComplete="name" /><Field label="Date of birth" name="date_of_birth" type="date" value={values.date_of_birth} onChange={change} required max={new Date().toISOString().slice(0, 10)} /><SelectField label="Gender" name="gender" value={values.gender} onChange={change} required options={["Female", "Male", "Non-binary", "Prefer not to say"]} placeholder="Choose an option" /><Field label="Mobile number" name="mobile" type="tel" value={values.mobile} onChange={change} required pattern="[+]?[0-9\s\x2d]{8,20}" placeholder="+91 98765 43210" /><Field label="Email address" name="email" type="email" value={values.email} onChange={change} required readOnly /><Field label="Residential address" name="address" value={values.address} onChange={change} required maxLength={500} placeholder="Street, city, state, PIN code" wide /></div>
          <div className="form-section-title section-spaced"><span className="form-section-icon mint"><BriefcaseBusiness size={17} /></span><div><h2>Employment & finances</h2><p>These details help us estimate affordability.</p></div></div>
          <div className="field-grid"><SelectField label="Employment type" name="employment_type" value={values.employment_type} onChange={change} required options={["Salaried", "Self-employed", "Business owner", "Unemployed"]} placeholder="Choose an option" /><Field label="Company / employer name" name="company_name" value={values.company_name} onChange={change} required={values.employment_type !== "Unemployed"} placeholder="Your employer or business" /><Field label="Work experience (years)" name="work_experience_years" type="number" value={values.work_experience_years} onChange={change} min="0" max="60" step="0.5" required placeholder="e.g. 3" /><Field label="Monthly take-home income" name="monthly_income" type="number" value={values.monthly_income} onChange={change} min="1" max="100000000" required prefix="₹" placeholder="75,000" /><Field label="Monthly expenses" name="monthly_expenses" type="number" value={values.monthly_expenses} onChange={change} min="0" max="100000000" required prefix="₹" placeholder="25,000" /><Field label="Existing loan balance" name="existing_loan_amount" type="number" value={values.existing_loan_amount} onChange={change} min="0" max="100000000" required prefix="₹" /><Field label="Existing monthly EMI" name="existing_emi" type="number" value={values.existing_emi} onChange={change} min="0" max="100000000" required prefix="₹" /><Field label="Credit score" name="credit_score" type="number" value={values.credit_score} onChange={change} min="300" max="900" required hint="Usually between 300 and 900" /></div>
          <div className="form-actions"><span className="required-note">* Required fields</span><button className="btn btn-primary">Continue to loan details <ArrowRight size={16} /></button></div>
        </> : <>
          <div className="form-section-title"><span className="form-section-icon"><WalletCards size={17} /></span><div><h2>Your loan request</h2><p>Tell us what you’re planning for.</p></div></div>
          <div className="field-grid"><SelectField label="Loan type" name="loan_type" value={values.loan_type} onChange={change} required options={["Personal", "Home", "Education", "Vehicle", "Business"]} placeholder="Choose a loan type" /><Field label="Requested amount" name="requested_amount" type="number" value={values.requested_amount} onChange={change} min="10000" max="100000000" required prefix="₹" placeholder="5,00,000" /><SelectField label="Repayment tenure" name="tenure_months" value={values.tenure_months} onChange={change} required options={[6, 12, 18, 24, 36, 48, 60, 84, 120, 180, 240, 360].map((n) => ({ value: n, label: `${n} months${n % 12 === 0 ? ` (${n / 12} yr${n > 12 ? "s" : ""})` : ""}` }))} /><Field label="Loan purpose" name="purpose" value={values.purpose} onChange={change} required maxLength={300} placeholder="e.g. Higher education tuition" wide /></div>
          <div className="review-summary"><span className="review-icon"><Check size={17} /></span><div><strong>Your assessment is ready to run</strong><p>We’ll estimate repayment capacity using your details, sample interest rates, and the requested tenure. You can review the result and its explanation immediately.</p></div></div>
          {error && <div className="inline-error" role="alert">{error}</div>}
          <div className="form-actions"><button type="button" className="btn btn-outline" onClick={() => setStep(1)}><ChevronLeft size={16} /> Back</button><button className="btn btn-primary" disabled={busy}>{busy ? <><span className="mini-loader" /> Submitting…</> : <>Submit & see assessment <ArrowRight size={16} /></>}</button></div>
        </>}
      </form></div><aside className="form-aside"><div className="aside-tip"><span className="tip-icon"><Sparkles size={18} /></span><h3>What we look at</h3><ul><li><Check size={14} /> Monthly income and expenses</li><li><Check size={14} /> Existing EMI commitments</li><li><Check size={14} /> Credit score and work history</li><li><Check size={14} /> Requested amount and tenure</li></ul></div><div className="aside-security"><ShieldCheck size={18} /><div><strong>Your information is private</strong><p>Only you and authorized administrators can view application details.</p></div></div><div className="aside-help"><CircleHelp size={17} /><span>Questions? <a href="/#contact">Project information</a></span></div></aside></div>
  </>;
}

function ApplicationDetail() {
  const { id } = useParams();
  const [application, setApplication] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    api(`/applications/${id}`).then(setApplication).catch((issue) => setError(issue.message));
  }, [id]);
  if (error) return <ErrorState message={error} />;
  if (!application) return <LoadingState />;
  const result = application.eligibility;
  return <>
    <PageIntro eyebrow={`APPLICATION ${application.reference}`} title="Your assessment" description="Review your eligibility estimate, the details behind it, and any status updates." action={<Link className="btn btn-outline" to="/dashboard"><ChevronLeft size={16} /> Back to overview</Link>} />
    <div className={`result-banner ${result.eligible ? "result-positive" : "result-caution"}`}><div className="result-symbol">{result.eligible ? <BadgeCheck size={24} /> : <CircleHelp size={24} />}</div><div><span className="result-overline">ACADEMIC ELIGIBILITY ESTIMATE</span><h2>{result.eligible ? "Your request is within the sample criteria" : "Your request needs a closer look"}</h2><p>{result.eligible ? "The information you provided meets the sample rules. This is not a loan approval." : "One or more sample criteria were not met. Review the reasons below for more context."}</p></div><StatusBadge status={application.status} /></div>
    <div className="result-grid"><MetricCard label="Estimated eligible amount" value={currency(result.eligible_amount)} icon={HandCoins} tone="green" note="Sample-rule estimate" /><MetricCard label="Indicative monthly EMI" value={currency(result.estimated_emi)} icon={WalletCards} tone="blue" note={`${result.interest_rate}% illustrative annual rate`} /><MetricCard label="Sample eligibility score" value={`${Math.round(result.eligibility_percentage)}%`} icon={BadgeCheck} tone="violet" note="Not a credit score" /></div>
    <div className="detail-columns"><section className="panel"><div className="panel-heading"><div><h2>What shaped your result</h2><p>Transparent reasons from the sample assessment</p></div><span className="reason-count">{result.reasons.length} factors</span></div><div className="reasons-list">{result.reasons.map((reason, index) => <div key={reason} className="reason-item"><span className={`reason-check ${reason.toLowerCase().includes("below") || reason.toLowerCase().includes("exceeds") || reason.toLowerCase().includes("no repayment") || reason.toLowerCase().includes("does not") ? "reason-warn" : ""}`}>{reason.toLowerCase().includes("below") || reason.toLowerCase().includes("exceeds") || reason.toLowerCase().includes("no repayment") || reason.toLowerCase().includes("does not") ? <ArrowDownRight size={15} /> : <Check size={15} />}</span><p>{reason}</p></div>)}</div></section>
      <section className="panel application-summary"><div className="panel-heading"><div><h2>Application summary</h2><p>Submitted {dateLabel(application.created_at)}</p></div></div><SummaryLine label="Reference" value={application.reference} /><SummaryLine label="Loan type" value={application.loan_type} /><SummaryLine label="Requested" value={currency(application.requested_amount)} /><SummaryLine label="Tenure" value={`${application.tenure_months} months`} /><SummaryLine label="Purpose" value={application.purpose} /><div className="summary-status"><span>Current status</span><StatusBadge status={application.status} /></div></section></div>
    <section className="panel timeline-panel"><div className="panel-heading"><div><h2>Application timeline</h2><p>Stay up to date as your application progresses</p></div></div><div className="timeline">{application.status_history.map((item, index) => <div key={`${item.status}-${index}`} className="timeline-item"><span className={`timeline-dot ${index === 0 ? "timeline-dot-active" : ""}`} /><div><div className="timeline-title"><strong>{item.status}</strong><time>{dateLabel(item.created_at)}</time></div><p>{item.remarks || "Application status updated."}</p></div></div>)}</div></section>
    <div className="disclaimer-inline"><ShieldCheck size={16} /><span>Sample academic assessment only. A financial institution would use its own verification, policies, and credit evaluation.</span><Link to="/">Learn more</Link></div>
  </>;
}

function SummaryLine({ label, value }) { return <div className="summary-line"><span>{label}</span><strong>{value}</strong></div>; }

function AdminDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => { api("/admin/dashboard").then(setData).catch((issue) => setError(issue.message)); }, []);
  if (error) return <ErrorState message={error} />;
  if (!data) return <LoadingState />;
  const doughnutData = [
    { name: "Approved", value: data.counts.approved || 0, color: "#6f9584" },
    { name: "Rejected", value: data.counts.rejected || 0, color: "#d49a9a" },
    { name: "Under review", value: data.counts.under_review || 0, color: "#c5a16e" },
    { name: "Submitted", value: data.counts.submitted || 0, color: "#9db2bf" },
  ].filter((item) => item.value > 0);
  const monthly = data.monthly.map((item) => ({ ...item, shortMonth: new Intl.DateTimeFormat("en", { month: "short" }).format(new Date(`${item.month}-01T00:00:00`)) }));
  return <>
    <PageIntro eyebrow="PLATFORM OVERVIEW" title="Good day, Administrator." description="A live snapshot of applications, customers, and review activity." action={<Link to="/admin/applications" className="btn btn-primary"><Search size={16} /> Review applications</Link>} />
    <div className="metrics-grid admin-metrics"><MetricCard label="Total applications" value={data.total} icon={FileCheck2} note="All submitted requests" /><MetricCard label="Awaiting review" value={(data.counts.submitted || 0) + (data.counts.under_review || 0)} icon={Clock3} tone="amber" note="Submitted + under review" /><MetricCard label="Approved" value={data.counts.approved || 0} icon={BadgeCheck} tone="green" note="Reviewed applications" /><MetricCard label="Registered customers" value={data.customers} icon={BriefcaseBusiness} tone="violet" note="Customer accounts" /></div>
    <Suspense fallback={<div className="charts-loading"><span className="loader" /> Loading analytics…</div>}>
      <AdminAnalytics data={data} monthly={monthly} doughnutData={doughnutData} />
    </Suspense>
    <section className="panel recent-panel admin-recent"><div className="panel-heading"><div><h2>Latest applications</h2><p>Most recently submitted requests</p></div><Link className="subtle-link" to="/admin/applications">All applications <ArrowRight size={14} /></Link></div><AdminApplicationTable apps={data.recent} /></section>
  </>;
}

function AdminApplications() {
  const [apps, setApps] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loanType, setLoanType] = useState("");
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState("");
  async function load() {
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (status) params.set("status", status);
      if (loanType) params.set("loan_type", loanType);
      setApps(await api(`/admin/applications?${params.toString()}`));
      setError("");
    } catch (issue) { setError(issue.message); }
  }
  useEffect(() => { load(); }, [status, loanType]);
  useEffect(() => { const timer = setTimeout(load, 260); return () => clearTimeout(timer); }, [search]);
  async function saveReview(id, payload) {
    const updated = await api(`/admin/applications/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    setSelected(updated); setNotice(`Application ${updated.reference} updated.`); load();
    setTimeout(() => setNotice(""), 3200);
  }
  return <>
    <PageIntro eyebrow="APPLICATION MANAGEMENT" title="Application review" description="Search requests, review applicant details, and record a clear decision." />
    {notice && <div className="success-notice"><Check size={16} />{notice}<button onClick={() => setNotice("")}><X size={15} /></button></div>}
    <section className="panel admin-list-panel"><div className="filter-toolbar"><label className="search-field"><Search size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search reference, applicant, or email" /></label><select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status"><option value="">All statuses</option>{["Submitted", "Under Review", "Approved", "Rejected"].map((item) => <option key={item}>{item}</option>)}</select><select value={loanType} onChange={(e) => setLoanType(e.target.value)} aria-label="Filter by loan type"><option value="">All loan types</option>{["Personal", "Home", "Education", "Vehicle", "Business"].map((item) => <option key={item}>{item}</option>)}</select></div>{error ? <ErrorState message={error} /> : apps ? <><AdminApplicationTable apps={apps} onSelect={setSelected} /><div className="list-footer">{apps.length} application{apps.length === 1 ? "" : "s"} found <span>Showing latest 250</span></div></> : <LoadingState />}</section>
    {selected && <ReviewModal application={selected} onClose={() => setSelected(null)} onSave={saveReview} />}
  </>;
}

function AdminApplicationTable({ apps = [], onSelect }) {
  if (!apps.length) return <EmptyState title="No applications yet" text="New customer applications will appear here." />;
  return <div className="table-scroll"><table className="data-table admin-table"><thead><tr><th>Applicant</th><th>Application</th><th>Loan type</th><th>Requested</th><th>Submitted</th><th>Status</th>{onSelect && <th />}</tr></thead><tbody>{apps.map((app) => <tr key={app.id} onClick={onSelect ? () => onSelect(app) : undefined} className={onSelect ? "clickable-row" : ""}><td><span className="applicant-cell"><span className="table-avatar">{app.applicant_name?.[0] || "?"}</span><span><strong>{app.applicant_name}</strong><small>{app.email || app.reference}</small></span></span></td><td><span className="table-reference">{app.reference}</span></td><td>{app.loan_type}</td><td>{currency(app.requested_amount)}</td><td>{dateLabel(app.created_at)}</td><td><StatusBadge status={app.status} /></td>{onSelect && <td><button className="table-action" aria-label="Review application"><ChevronRight size={17} /></button></td>}</tr>)}</tbody></table></div>;
}

function ReviewModal({ application, onClose, onSave }) {
  const [status, setStatus] = useState(application.status);
  const [remarks, setRemarks] = useState(application.admin_remarks || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function save(event) {
    event.preventDefault(); setError(""); setBusy(true);
    try { await onSave(application.id, { status, remarks }); onClose(); }
    catch (issue) { setError(issue.message); }
    finally { setBusy(false); }
  }
  const financial = application.financial || {};
  return <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}><section className="review-modal" role="dialog" aria-modal="true" aria-labelledby="review-title"><div className="modal-head"><div><span className="section-kicker">APPLICATION REVIEW</span><h2 id="review-title">{application.reference}</h2></div><button className="icon-btn" onClick={onClose} aria-label="Close review"><X size={19} /></button></div><div className="review-scroll"><div className="modal-applicant"><span className="table-avatar large">{application.applicant_name?.[0] || "?"}</span><div><strong>{application.applicant_name}</strong><span>{application.email} · {application.mobile}</span></div><StatusBadge status={application.status} /></div><div className="review-detail-grid"><SummaryLine label="Date of birth" value={dateLabel(application.date_of_birth)} /><SummaryLine label="Gender" value={application.gender} /><SummaryLine label="Address" value={application.address} /><SummaryLine label="Employment" value={application.employment_type} /><SummaryLine label="Company / employer" value={application.company_name} /><SummaryLine label="Work experience" value={`${application.work_experience_years || 0} years`} /><SummaryLine label="Loan type" value={application.loan_type} /><SummaryLine label="Requested amount" value={currency(application.requested_amount)} /><SummaryLine label="Tenure" value={`${application.tenure_months} months`} /><SummaryLine label="Purpose" value={application.purpose} /><SummaryLine label="Monthly income" value={currency(financial.monthly_income)} /><SummaryLine label="Monthly expenses" value={currency(financial.monthly_expenses)} /><SummaryLine label="Existing loan balance" value={currency(financial.existing_loan_amount)} /><SummaryLine label="Existing EMI" value={currency(financial.existing_emi)} /><SummaryLine label="Credit score" value={financial.credit_score || "—"} /></div>{application.eligibility && <div className="review-assessment"><span><Sparkles size={16} /> Sample assessment</span><strong>{application.eligibility.eligible ? "Within sample criteria" : "Needs closer review"} · {currency(application.eligibility.eligible_amount)} estimated eligibility</strong></div>}<form onSubmit={save} className="review-form"><label className="field"><span>Update application status <b>*</b></span><select value={status} onChange={(e) => setStatus(e.target.value)}>{["Submitted", "Under Review", "Approved", "Rejected"].map((item) => <option key={item}>{item}</option>)}</select></label><label className="field"><span>Review remarks {["Approved", "Rejected"].includes(status) && <b>*</b>}</span><textarea rows="3" maxLength="1000" value={remarks} onChange={(e) => setRemarks(e.target.value)} placeholder="Add a short, clear update for the applicant…" /></label>{error && <div className="inline-error" role="alert">{error}</div>}<div className="modal-actions"><button type="button" className="btn btn-outline" onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save review update"} <Check size={15} /></button></div></form></div></section></div>;
}

function AdminCustomers() {
  const [customers, setCustomers] = useState(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  useEffect(() => { api("/admin/customers").then(setCustomers).catch((issue) => setError(issue.message)); }, []);
  const filtered = (customers || []).filter((item) => `${item.name} ${item.email} ${item.mobile}`.toLowerCase().includes(search.toLowerCase()));
  return <>
    <PageIntro eyebrow="CUSTOMER DIRECTORY" title="Your customers" description="Registered accounts and their application activity." action={<span className="record-count">{customers?.length ?? "—"} customers</span>} />
    <section className="panel admin-list-panel"><div className="filter-toolbar"><label className="search-field"><Search size={17} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, email, or mobile" /></label></div>{error ? <ErrorState message={error} /> : !customers ? <LoadingState /> : filtered.length ? <div className="table-scroll"><table className="data-table"><thead><tr><th>Customer</th><th>Mobile</th><th>Joined</th><th>Applications</th></tr></thead><tbody>{filtered.map((customer) => <tr key={customer.id}><td><span className="applicant-cell"><span className="table-avatar">{customer.name[0]}</span><span><strong>{customer.name}</strong><small>{customer.email}</small></span></span></td><td>{customer.mobile}</td><td>{dateLabel(customer.joined_at)}</td><td><span className="customer-count-pill">{customer.application_count}</span></td></tr>)}</tbody></table></div> : <EmptyState title="No matching customers" text="Try changing your search." />}</section>
  </>;
}

function Field({ label, name, value, onChange, type = "text", required = false, placeholder = "", min, max, maxLength, minLength, step, pattern, autoComplete, readOnly = false, prefix, hint, wide = false }) {
  return <label className={`field ${wide ? "field-wide" : ""}`}><span>{label}{required && <b> *</b>}</span><div className={`input-wrap ${prefix ? "has-prefix" : ""}`}>{prefix && <i>{prefix}</i>}<input type={type} name={name} value={value ?? ""} onChange={onChange} required={required} placeholder={placeholder} min={min} max={max} maxLength={maxLength} minLength={minLength} step={step} pattern={pattern} autoComplete={autoComplete} readOnly={readOnly} /></div>{hint && <small className="field-hint">{hint}</small>}</label>;
}

function SelectField({ label, name, value, onChange, options, placeholder, required = false }) {
  return <label className="field"><span>{label}{required && <b> *</b>}</span><select name={name} value={value} onChange={onChange} required={required}><option value="">{placeholder || "Select an option"}</option>{options.map((option) => typeof option === "string" ? <option key={option} value={option}>{option}</option> : <option key={option.value} value={option.value}>{option.label}</option>)}</select><ChevronDown size={15} className="select-chevron" /></label>;
}

function LoadingState() { return <div className="loading-state"><span className="loader" /><span>Loading your workspace…</span></div>; }
function ErrorState({ message }) { return <div className="error-state"><CircleHelp size={20} /><div><strong>We couldn’t load this information</strong><p>{message}</p></div></div>; }
function EmptyState({ title, text, action }) { return <div className="empty-state"><span className="empty-icon"><FileCheck2 size={23} /></span><strong>{title}</strong><p>{text}</p>{action}</div>; }

export default App;
