import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import './LoginPage.css';

const BuildingIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="2"/>
    <path d="M9 22V12h6v10M9 7h1M14 7h1M9 11h1M14 11h1"/>
  </svg>
);

const EMPTY_LOGIN    = { email: '', password: '' };
const EMPTY_REGISTER = { email: '', password: '', confirmPassword: '' };

export default function LoginPage() {
  const { login } = useAuth();
  const [tab, setTab]         = useState('login');
  const [form, setForm]       = useState(EMPTY_LOGIN);
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  const switchTab = t => { setTab(t); setError(''); setForm(t === 'login' ? EMPTY_LOGIN : EMPTY_REGISTER); };
  const set = field => e => setForm(f => ({ ...f, [field]: e.target.value }));

  const handleSubmit = async e => {
    e.preventDefault();
    setError('');
    if (tab === 'register' && form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const endpoint = tab === 'login' ? '/api/auth/login' : '/api/auth/register';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) { setError(data.error || 'Something went wrong.'); return; }
      login(data.token, data.resident);
    } catch {
      setError('Unable to connect. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <div className="auth-logo-icon"><BuildingIcon /></div>
          <h1>Resident Portal</h1>
          <p>Cleaning &amp; Home Services</p>
          <div className="auth-gold-line" />
        </div>

        <div className="auth-tabs">
          <button className={`auth-tab${tab === 'login' ? ' active' : ''}`} onClick={() => switchTab('login')}>Sign in</button>
          <button className={`auth-tab${tab === 'register' ? ' active' : ''}`} onClick={() => switchTab('register')}>Register</button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="auth-field">
            <label>Email address</label>
            <input type="email" value={form.email} onChange={set('email')} required autoComplete="email" />
          </div>
          <div className="auth-field">
            <label>Password</label>
            <input type="password" value={form.password} onChange={set('password')} required autoComplete={tab === 'login' ? 'current-password' : 'new-password'} />
          </div>
          {tab === 'register' && (
            <div className="auth-field">
              <label>Confirm password</label>
              <input type="password" value={form.confirmPassword} onChange={set('confirmPassword')} required autoComplete="new-password" />
            </div>
          )}

          {error && <div className="auth-error" role="alert">{error}</div>}

          <button type="submit" className="auth-submit" disabled={loading}>
            {loading ? 'Please wait…' : tab === 'login' ? 'Sign in' : 'Activate account'}
          </button>
        </form>

        <div className="auth-footer">
          {tab === 'login'
            ? 'First time here? Click Register to activate your account.'
            : 'Use the email address on file with the leasing office to activate your account.'}
        </div>
      </div>
    </div>
  );
}
