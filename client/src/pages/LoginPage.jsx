import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Activity, ShieldCheck, ArrowRight, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { extractErrorMessage } from '../utils/format.js';

export function LoginPage() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', title: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const { login, register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await login({ email: form.email.trim(), password: form.password });
        toast.success('Signed in to OpsPulse.');
      } else {
        await register({
          name: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
          title: form.title.trim() || undefined,
        });
        toast.success('Account created. Welcome to OpsPulse!');
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setBusy(true);
    try {
      await login({ email: 'demo@opspulse.dev', password: 'DemoPass123!' });
      toast.success('Signed in with demo SRE workspace.');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div className="grid w-full max-w-5xl items-center gap-10 lg:grid-cols-2">
        {/* Left brand / value panel */}
        <div className="space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
            <Activity className="h-3.5 w-3.5" />
            OpsPulse • Cloud Operations Tracker
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-50 sm:text-4xl">
            Coordinate incidents, monitor services, and ship runbooks faster.
          </h1>
          <p className="text-sm leading-relaxed text-slate-400 sm:text-base">
            A full-stack MERN incident response workspace built for small DevOps and SRE teams.
            Track severity workflows, compute real-time MTTR, link diagnostic playbooks, and keep
            every timeline update audited in MongoDB.
          </p>

          <div className="grid gap-3 pt-2 sm:grid-cols-2">
            {[
              { title: 'Lifecycle Auditing', desc: 'Open → Investigating → Mitigated → Resolved with automatic timestamps.' },
              { title: 'MTTR & Health KPIs', desc: 'Live aggregation metrics calculated directly from MongoDB records.' },
              { title: 'Executable Runbooks', desc: 'Structured recovery checklists with one-click copy CLI commands.' },
              { title: 'Secure REST API', desc: 'JWT auth, Zod validation, Helmet, CORS, and central error handling.' },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-borderSubtle bg-surface/60 p-4"
              >
                <p className="text-xs font-semibold text-slate-100">{item.title}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Right auth card */}
        <div className="card mx-auto w-full max-w-md p-6 shadow-glow sm:p-8">
          <div className="mb-6 flex rounded-lg border border-borderSubtle bg-slate-950/70 p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 rounded-md py-2 text-xs font-medium transition ${
                mode === 'login'
                  ? 'bg-indigo-500 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 rounded-md py-2 text-xs font-medium transition ${
                mode === 'register'
                  ? 'bg-indigo-500 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Create account
            </button>
          </div>

          <h2 className="text-lg font-semibold text-slate-50">
            {mode === 'login' ? 'Welcome back' : 'Create engineer account'}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            {mode === 'login'
              ? 'Sign in to manage incidents, services, and runbooks.'
              : 'Join the workspace with a fresh email and strong password.'}
          </p>

          {error && (
            <div className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="label-text" htmlFor="auth-name">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    className="input-field"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Aditya Yande"
                    required
                  />
                </div>
                <div>
                  <label className="label-text" htmlFor="auth-title">
                    Role / Title (optional)
                  </label>
                  <input
                    id="auth-title"
                    className="input-field"
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    placeholder="Site Reliability Engineer"
                  />
                </div>
              </>
            )}

            <div>
              <label className="label-text" htmlFor="auth-email">
                Work Email
              </label>
              <input
                id="auth-email"
                type="email"
                className="input-field"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@company.dev"
                autoComplete="email"
                required
              />
            </div>

            <div>
              <label className="label-text" htmlFor="auth-password">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                className="input-field"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={mode === 'register' ? 'At least 8 characters' : '••••••••'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                minLength={mode === 'register' ? 8 : 1}
                required
              />
            </div>

            <button type="submit" className="btn-primary w-full py-2.5" disabled={busy}>
              {busy ? 'Please wait...' : mode === 'login' ? 'Sign in' : 'Create account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="my-5 flex items-center gap-3">
            <span className="h-px flex-1 bg-borderSubtle" />
            <span className="text-[11px] uppercase tracking-wider text-slate-500">or evaluate instantly</span>
            <span className="h-px flex-1 bg-borderSubtle" />
          </div>

          <button
            type="button"
            onClick={handleDemoLogin}
            disabled={busy}
            className="btn-secondary w-full py-2.5"
          >
            <Sparkles className="h-4 w-4 text-indigo-400" />
            Try Demo SRE Account
          </button>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
            Demo: <code className="font-mono text-slate-400">demo@opspulse.dev</code> /{' '}
            <code className="font-mono text-slate-400">DemoPass123!</code>
          </p>
        </div>
      </div>
    </div>
  );
}
