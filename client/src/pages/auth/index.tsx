import { FormEvent, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import AuthLayout from '@/components/layout/AuthLayout';
import { Button } from '@/components/ui/button';
import { Field, Input, Select } from '@/components/ui/input';
import { authApi } from '@/api/endpoints';
import { errMsg, setAccessToken } from '@/api/client';
import { useAppDispatch } from '@/store';
import { setSession } from '@/store/authSlice';
import { useEffect } from 'react';

export function Login() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { accessToken, user } = await authApi.login({ email, password });
      setAccessToken(accessToken);
      dispatch(setSession({ token: accessToken, user }));
      navigate('/app');
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <AuthLayout title={t('auth.welcome')} subtitle="Log in to continue your journey">
      <form onSubmit={submit} className="space-y-4">
        <Field label={t('auth.email')}><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" /></Field>
        <Field label={t('auth.password')}><Input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" /></Field>
        <div className="text-right text-xs"><Link to="/forgot-password" className="text-primary hover:underline">{t('auth.forgot')}</Link></div>
        <Button className="w-full" disabled={busy}>{busy ? t('common.loading') : t('auth.login')}</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">New here? <Link to="/signup" className="font-semibold text-primary">{t('auth.signup')}</Link></p>
    </AuthLayout>
  );
}

export function Signup() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [f, setF] = useState({ name: '', email: '', password: '', role: 'candidate', companyName: '', industry: '', companySize: '11-50' });
  const [busy, setBusy] = useState(false);
  const set = (k: string) => (e: { target: { value: string } }) => setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body: Record<string, unknown> = { name: f.name, email: f.email, password: f.password, role: f.role };
      if (f.role === 'recruiter') Object.assign(body, { companyName: f.companyName, industry: f.industry || undefined, companySize: f.companySize });
      await authApi.register(body);
      toast.success('Account created! Check your email to verify.');
      navigate('/verify-email', { state: { email: f.email } });
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <AuthLayout title={t('auth.signup')} subtitle="Join TalentAI as a candidate or recruiter">
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2 rounded-md bg-muted p-1">
          {(['candidate', 'recruiter'] as const).map((r) => (
            <button type="button" key={r} onClick={() => setF((p) => ({ ...p, role: r }))} className={`rounded-sm py-2 text-sm font-semibold capitalize transition ${f.role === r ? 'bg-gradient-to-r from-primary to-accent text-white shadow' : 'text-muted-foreground'}`}>{r}</button>
          ))}
        </div>
        <Field label={t('auth.name')}><Input required minLength={2} value={f.name} onChange={set('name')} /></Field>
        <Field label={t('auth.email')}><Input type="email" required value={f.email} onChange={set('email')} /></Field>
        <Field label={`${t('auth.password')} (8+ chars, 1 uppercase, 1 number)`}><Input type="password" required minLength={8} value={f.password} onChange={set('password')} autoComplete="new-password" /></Field>
        {f.role === 'recruiter' && (
          <>
            <Field label={t('auth.company')}><Input required value={f.companyName} onChange={set('companyName')} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Industry"><Input value={f.industry} onChange={set('industry')} /></Field>
              <Field label="Company size"><Select value={f.companySize} onChange={set('companySize')}>{['1-10', '11-50', '51-200', '201-1000', '1000+'].map((s) => <option key={s}>{s}</option>)}</Select></Field>
            </div>
          </>
        )}
        <Button className="w-full" disabled={busy}>{busy ? t('common.loading') : t('auth.signup')}</Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">Already registered? <Link to="/login" className="font-semibold text-primary">{t('auth.login')}</Link></p>
    </AuthLayout>
  );
}

export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try { await authApi.forgot(email); setSent(true); } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };
  return (
    <AuthLayout title="Forgot password" subtitle="We'll email you a reset link">
      {sent ? <p className="rounded-md bg-success/10 p-4 text-sm text-success">If an account exists for {email}, a reset link is on its way.</p> : (
        <form onSubmit={submit} className="space-y-4">
          <Field label="Email"><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Button className="w-full" disabled={busy}>Send reset link</Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm"><Link to="/login" className="text-primary">Back to login</Link></p>
    </AuthLayout>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try { await authApi.reset(params.get('token') ?? '', password); toast.success('Password updated'); navigate('/login'); } catch (err) { toast.error(errMsg(err)); }
  };
  return (
    <AuthLayout title="Reset password">
      <form onSubmit={submit} className="space-y-4">
        <Field label="New password"><Input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} /></Field>
        <Button className="w-full">Update password</Button>
      </form>
    </AuthLayout>
  );
}

export function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [state, setState] = useState<'idle' | 'loading' | 'ok' | 'error'>(token ? 'loading' : 'idle');
  const [email, setEmail] = useState('');

  useEffect(() => {
    if (!token) return;
    authApi.verify(token).then(() => setState('ok')).catch(() => setState('error'));
  }, [token]);

  return (
    <AuthLayout title="Verify your email">
      {state === 'loading' && <p className="text-sm text-muted-foreground">Verifying…</p>}
      {state === 'ok' && <div className="space-y-4"><p className="rounded-md bg-success/10 p-4 text-sm text-success">Email verified! You can now log in.</p><Button asChild className="w-full"><Link to="/login">Go to login</Link></Button></div>}
      {(state === 'idle' || state === 'error') && (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">{state === 'error' ? 'This link is invalid or expired.' : 'We sent you a verification link. Check your inbox.'} You can request a new one:</p>
          <Field label="Email"><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <Button className="w-full" variant="outline" onClick={async () => { try { await authApi.resend(email); toast.success('If the account exists, an email was sent'); } catch (e) { toast.error(errMsg(e)); } }}>Resend verification email</Button>
        </div>
      )}
    </AuthLayout>
  );
}
