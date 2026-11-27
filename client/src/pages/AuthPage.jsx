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
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-4 select-none relative overflow-hidden">
      {/* Background radial gradients */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-indigo-100/60 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-emerald-100/60 rounded-full blur-3xl pointer-events-none" />

      {/* Brand Header */}
      <div className="text-center mb-8 relative z-10">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-white border border-slate-200 shadow-card mb-4">
          <FolderKanban className="w-7 h-7 text-indigo-600" />
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 font-sans">
          Pulse
        </h1>
        <p className="text-xs text-slate-500 mt-2 max-w-sm font-medium">
          Collaborative workspace tool with real-time multiplayer updates.
        </p>
      </div>

      {/* Auth Card */}
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 shadow-elevated relative z-10">
        {/* Tab Switcher */}
        <div className="flex border-b border-slate-200 mb-6">
          <button
            onClick={() => { setIsRegister(false); setError(''); }}
            className={`flex-1 pb-3 text-xs font-bold tracking-wide transition border-b-2 ${
              !isRegister ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Sign In
          </button>
          <button
            onClick={() => { setIsRegister(true); setError(''); }}
            className={`flex-1 pb-3 text-xs font-bold tracking-wide transition border-b-2 ${
              isRegister ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-bold text-slate-800 mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Rivera"
                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white outline-none transition"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="alex@pulse.dev"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white outline-none transition"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white outline-none transition"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-3 bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 disabled:opacity-50 text-white font-semibold py-2.5 rounded-xl text-xs flex items-center justify-center space-x-2 transition shadow-xs"
          >
            <span>{isRegister ? 'Create Workspace Account' : 'Continue to Projects'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Quick Demo Switcher */}
        <div className="mt-8 pt-6 border-t border-slate-100">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 text-center mb-3">
            Quick 1-Click Leadership & Team Profiles
          </div>
          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={() => handleQuickLogin('elena@pulse.dev')}
              className="p-2 rounded-xl bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 border border-slate-200 text-center transition"
            >
              <div className="text-xs font-bold text-slate-900 truncate">Elena</div>
              <div className="text-[10px] text-indigo-600 font-semibold">CEO</div>
            </button>
            <button
              onClick={() => handleQuickLogin('priya@pulse.dev')}
              className="p-2 rounded-xl bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 border border-slate-200 text-center transition"
            >
              <div className="text-xs font-bold text-slate-900 truncate">Priya</div>
              <div className="text-[10px] text-indigo-600 font-semibold">CTO</div>
            </button>
            <button
              onClick={() => handleQuickLogin('alex@pulse.dev')}
              className="p-2 rounded-xl bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 border border-slate-200 text-center transition"
            >
              <div className="text-xs font-bold text-slate-900 truncate">Alex</div>
              <div className="text-[10px] text-indigo-600 font-semibold">Architect</div>
            </button>
            <button
              onClick={() => handleQuickLogin('sarah@pulse.dev')}
              className="p-2 rounded-xl bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 border border-slate-200 text-center transition"
            >
              <div className="text-xs font-bold text-slate-900 truncate">Sarah</div>
              <div className="text-[10px] text-indigo-600 font-semibold">Frontend</div>
            </button>
          </div>
          <div className="text-center text-[11px] text-slate-500 mt-3">
            Password for all profiles: <span className="font-mono font-semibold text-slate-800">password123</span>
          </div>
        </div>
      </div>
    </div>
  );
}
