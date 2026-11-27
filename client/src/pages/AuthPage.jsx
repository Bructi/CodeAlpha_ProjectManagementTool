import React, { useState } from 'react';
import { FolderKanban, ArrowRight, ShieldCheck, Zap, Radio } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { login, register } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isRegister) {
        await register(name, email, password);
      } else {
        await login(email, password);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Authentication failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('password123');
    setIsRegister(false);
  };

  return (
    <div className="min-h-screen bg-canvas flex flex-col justify-center items-center p-4 select-none relative overflow-hidden">
      {/* Subtle Linear radial background accent */}
      <div className="absolute top-1/4 w-[500px] h-[500px] bg-brand/10 rounded-full blur-[140px] pointer-events-none" />

      {/* Brand Header */}
      <div className="text-center mb-8 relative z-10">
        <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-surface-1 border border-hairline-strong shadow-glow mb-4">
          <FolderKanban className="w-6 h-6 text-brand" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-ink font-sans">
          Pulse
        </h1>
        <p className="text-xs text-ink-subtle mt-1.5 max-w-sm">
          Collaborative project management built for high-craft teams with real-time multiplayer sync.
        </p>
      </div>

      {/* Auth Card */}
      <div className="w-full max-w-sm bg-surface-1 border border-hairline-strong rounded-xl p-6 shadow-elevated relative z-10">
        {/* Tab Switcher */}
        <div className="flex border-b border-hairline mb-5">
          <button
            onClick={() => { setIsRegister(false); setError(''); }}
            className={`flex-1 pb-2 text-xs font-semibold tracking-wide transition border-b-2 ${
              !isRegister ? 'border-brand text-ink' : 'border-transparent text-ink-subtle hover:text-ink'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setIsRegister(true); setError(''); }}
            className={`flex-1 pb-2 text-xs font-semibold tracking-wide transition border-b-2 ${
              isRegister ? 'border-brand text-ink' : 'border-transparent text-ink-subtle hover:text-ink'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="mb-4 p-2.5 rounded-lg bg-semantic-danger/10 border border-semantic-danger/30 text-semantic-danger text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {isRegister && (
            <div>
              <label className="block text-[11px] font-medium text-ink-subtle mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full bg-surface-2 border border-hairline rounded-md px-3 py-2 text-xs text-ink placeholder:text-ink-tertiary focus:border-brand outline-none transition"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-medium text-ink-subtle mb-1">Work Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@pulse.dev"
              className="w-full bg-surface-2 border border-hairline rounded-md px-3 py-2 text-xs text-ink placeholder:text-ink-tertiary focus:border-brand outline-none transition"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-ink-subtle mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-surface-2 border border-hairline rounded-md px-3 py-2 text-xs text-ink placeholder:text-ink-tertiary focus:border-brand outline-none transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 bg-brand hover:bg-brand-hover active:bg-brand-focus disabled:opacity-50 text-white font-medium py-2 rounded-md text-xs flex items-center justify-center space-x-1.5 transition shadow-sm"
          >
            <span>{isRegister ? 'Join Workspace' : 'Continue to Projects'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Quick Demo Switcher */}
        <div className="mt-6 pt-4 border-t border-hairline">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-ink-tertiary text-center mb-2">
            Quick 1-Click Demo Profiles
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              onClick={() => handleQuickLogin('alex@pulse.dev')}
              className="p-1.5 rounded bg-surface-2 hover:bg-surface-3 border border-hairline text-center transition"
            >
              <div className="text-[11px] font-medium text-ink truncate">Alex</div>
              <div className="text-[9px] text-ink-subtle">Admin</div>
            </button>
            <button
              onClick={() => handleQuickLogin('sarah@pulse.dev')}
              className="p-1.5 rounded bg-surface-2 hover:bg-surface-3 border border-hairline text-center transition"
            >
              <div className="text-[11px] font-medium text-ink truncate">Sarah</div>
              <div className="text-[9px] text-ink-subtle">Member</div>
            </button>
            <button
              onClick={() => handleQuickLogin('david@pulse.dev')}
              className="p-1.5 rounded bg-surface-2 hover:bg-surface-3 border border-hairline text-center transition"
            >
              <div className="text-[11px] font-medium text-ink truncate">David</div>
              <div className="text-[9px] text-ink-subtle">Member</div>
            </button>
          </div>
          <div className="text-center text-[10px] text-ink-subtle mt-2">
            Password: <span className="font-mono text-ink">password123</span>
          </div>
        </div>
      </div>
    </div>
  );
}
