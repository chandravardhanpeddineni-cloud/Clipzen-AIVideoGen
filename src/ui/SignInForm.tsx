'use client';

import {useState, type FormEvent} from 'react';
import {useRouter} from 'next/navigation';
import {authClient} from '../auth/client';

export function SignInForm() {
  const router = useRouter();
  const [mode, setMode] = useState<'sign-in' | 'sign-up'>('sign-in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      const result = mode === 'sign-in'
        ? await authClient.signIn.email({email, password})
        : await authClient.signUp.email({name, email, password});
      if (result.error) throw new Error(mode === 'sign-in' ? 'Email or password is incorrect.' : 'This email is not approved, or the account could not be created.');
      router.replace('/dashboard'); router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Sign in is unavailable. Try again.');
    } finally {setBusy(false);}
  }

  return <main className="auth-page">
    <section className="auth-card">
      <p className="eyebrow">CLIPZEN STUDIO</p>
      <h1>{mode === 'sign-in' ? 'Welcome back' : 'Create your account'}</h1>
      <p className="subtle">Sign in to open your private video workspace.</p>
      <div className="auth-tabs" role="tablist" aria-label="Account access">
        <button type="button" role="tab" aria-selected={mode === 'sign-in'} onClick={() => {setMode('sign-in'); setMessage('');}}>Sign in</button>
        <button type="button" role="tab" aria-selected={mode === 'sign-up'} onClick={() => {setMode('sign-up'); setMessage('');}}>Create account</button>
      </div>
      <form className="auth-form" onSubmit={submit}>
        {mode === 'sign-up' && <label>Your name<input autoComplete="name" required maxLength={80} value={name} onChange={event => setName(event.target.value)}/></label>}
        <label>Email<input type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)}/></label>
        <label>Password<input type="password" autoComplete={mode === 'sign-in' ? 'current-password' : 'new-password'}
          minLength={mode === 'sign-up' ? 12 : 1} required value={password} onChange={event => setPassword(event.target.value)}/></label>
        {message && <p className="form-error" role="alert">{message}</p>}
        <button className="button primary" disabled={busy} type="submit">{busy ? 'Please wait…' : mode === 'sign-in' ? 'Sign in' : 'Create account'}</button>
      </form>
      <p className="auth-note">The first account becomes workspace owner. New team accounts require approval.</p>
    </section>
  </main>;
}
