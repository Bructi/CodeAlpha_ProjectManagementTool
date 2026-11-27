import React, { useState } from 'react';
import { FolderKanban, ArrowRight } from 'lucide-react';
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
      {/* Subtle modern light gradient blur */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-indigo-100/70 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-teal-100/70 rounded-full blur-3xl pointer-events-none" />

      {/* Brand Header */}
      <div className="text-center mb-8 relative z-10">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white border border-hairline shadow-subtle mb-4">
          <FolderKanban className="w-7 h-7 text-brand" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-ink font-sans">
          Pulse
        </h1>
        <p className="text-xs text-ink-subtle mt-2 max-w-sm font-medium">
          Collaborative workspace tool with real-time multiplayer updates.
        </p>
      </div>

      {/* Auth Card */}
      <div className="w-full max-w-md bg-white border border-hairline rounded-2xl p-8 shadow-elevated relative z-10">
        {/* Tab Switcher */}
        <div className="flex border-b border-hairline mb-6">
          <button
            onClick={() => { setIsRegister(false); setError(''); }}
            className={`flex-1 pb-3 text-xs font-bold tracking-wide transition border-b-2 ${
              !isRegister ? 'border-brand text-brand' : 'border-transparent text-ink-subtle hover:text-ink'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setIsRegister(true); setError(''); }}
            className={`flex-1 pb-3 text-xs font-bold tracking-wide transition border-b-2 ${
              isRegister ? 'border-brand text-brand' : 'border-transparent text-ink-subtle hover:text-ink'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full bg-surface-3/50 border border-hairline rounded-xl px-3.5 py-2.5 text-xs text-ink placeholder:text-ink-tertiary focus:border-brand focus:bg-white outline-none transition"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@pulse.dev"
              className="w-full bg-surface-3/50 border border-hairline rounded-xl px-3.5 py-2.5 text-xs text-ink placeholder:text-ink-tertiary focus:border-brand focus:bg-white outline-none transition"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-surface-3/50 border border-hairline rounded-xl px-3.5 py-2.5 text-xs text-ink placeholder:text-ink-tertiary focus:border-brand focus:bg-white outline-none transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-3 bg-brand hover:bg-brand-hover active:bg-brand-focus disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-xs flex items-center justify-center space-x-2 transition shadow-sm"
          >
            <span>{isRegister ? 'Create Workspace Account' : 'Continue to Projects'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick Demo Switcher */}
        <div className="mt-8 pt-6 border-t border-hairline">
          <div className="text-[11px] font-bold uppercase tracking-wider text-ink-subtle text-center mb-3">
            Quick 1-Click Demo Profiles
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => handleQuickLogin('alex@pulse.dev')}
              className="p-2.5 rounded-xl bg-surface-3/70 hover:bg-indigo-50 hover:border-brand/40 border border-hairline text-center transition"
            >
              <div className="text-xs font-bold text-ink truncate">Alex</div>
              <div className="text-[10px] text-brand font-medium">Admin</div>
            </button>
            <button
              onClick={() => handleQuickLogin('sarah@pulse.dev')}
              className="p-2.5 rounded-xl bg-surface-3/70 hover:bg-indigo-50 hover:border-brand/40 border border-hairline text-center transition"
            >
              <div className="text-xs font-bold text-ink truncate">Sarah</div>
              <div className="text-[10px] text-brand font-medium">Lead</div>
            </button>
            <button
              onClick={() => handleQuickLogin('david@pulse.dev')}
              className="p-2.5 rounded-xl bg-surface-3/70 hover:bg-indigo-50 hover:border-brand/40 border border-hairline text-center transition"
            >
              <div className="text-xs font-bold text-ink truncate">David</div>
              <div className="text-[10px] text-brand font-medium">Engineer</div>
            </button>
          </div>
          <div className="text-center text-[11px] text-ink-subtle mt-3">
            Password: <span className="font-mono font-semibold text-ink">password123</span>
          </div>
        </div>
      </div>
    </div>
  );
}
