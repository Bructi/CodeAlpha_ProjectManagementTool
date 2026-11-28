import React, { useState } from 'react';
import { ArrowRight, Layers, Command, Activity, CheckSquare } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const demoProfiles = [
  { name: 'Elena', role: 'CEO', email: 'elena@pulse.dev' },
  { name: 'Priya', role: 'CTO', email: 'priya@pulse.dev' },
  { name: 'Alex', role: 'Architect', email: 'alex@pulse.dev' },
  { name: 'Sarah', role: 'Frontend', email: 'sarah@pulse.dev' },
];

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
      setError(err.response?.data?.error || 'Authentication failed. Verify your email and password.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('password123');
    setIsRegister(false);
    setError('');
  };

  return (
    <div className="min-h-screen bg-canvas text-ink-primary flex flex-col lg:flex-row">
      {/* Left Architectural Spec Panel */}
      <div className="lg:w-[46%] bg-subtle drafting-grid border-b lg:border-b-0 lg:border-r border-hairline p-8 lg:p-14 flex flex-col justify-between">
        <div>
          {/* Studio Mark */}
          <div className="inline-flex items-center gap-3 mb-12">
            <div className="w-8 h-8 rounded bg-ink-primary flex items-center justify-center">
              <div className="w-3.5 h-3.5 border-2 border-surface rounded-[2px]" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-ink-primary block leading-none">
                Pulse
              </span>
              <span className="font-mono text-[10px] text-ink-muted tracking-wide">
                WORKSPACE_OS v2.0
              </span>
            </div>
          </div>

          <h1 className="text-3xl lg:text-4xl font-bold tracking-tight text-ink-primary leading-[1.12] max-w-md mb-4">
            Precision project control for engineering teams.
          </h1>
          <p className="text-sm text-ink-secondary leading-relaxed max-w-md mb-10">
            Structured cycles, real-time multiplayer boards, subtask checklists, and keyboard-first navigation in a single calm workspace.
          </p>

          {/* Architectural Spec Grid */}
          <div className="border border-hairline bg-surface rounded-md divide-y divide-hairline max-w-md">
            <div className="p-3.5 flex items-start gap-3">
              <Layers className="w-4 h-4 text-signal mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-ink-primary">Board, List & Priority Matrix</div>
                <div className="text-[11px] text-ink-secondary mt-0.5">
                  Switch seamlessly between Kanban columns, tabular lists, and 2x2 urgency quadrants.
                </div>
              </div>
            </div>
            <div className="p-3.5 flex items-start gap-3">
              <Command className="w-4 h-4 text-status-progress mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-ink-primary">Command Palette & Inspector Drawer</div>
                <div className="text-[11px] text-ink-secondary mt-0.5">
                  Press <kbd className="font-mono text-[10px] bg-subtle border border-hairline px-1 rounded">⌘K</kbd> to jump anywhere, or inspect tasks side-by-side without losing board context.
                </div>
              </div>
            </div>
            <div className="p-3.5 flex items-start gap-3">
              <CheckSquare className="w-4 h-4 text-status-done mt-0.5 shrink-0" />
              <div>
                <div className="text-xs font-semibold text-ink-primary">Cycles, Labels & Audit Trail</div>
                <div className="text-[11px] text-ink-secondary mt-0.5">
                  Track story points per sprint, nested subtasks, and live Socket.io activity logs.
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-hairline flex items-center justify-between text-[11px] font-mono text-ink-muted">
          <span>SWISS_DRAFTING_SYSTEM</span>
          <span className="flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5 text-status-done" />
            <span>REALTIME_SYNC_READY</span>
          </span>
        </div>
      </div>

      {/* Right Sign-In Panel */}
      <div className="flex-1 bg-surface flex flex-col justify-center items-center p-6 sm:p-12">
        <div className="w-full max-w-sm">
          {/* Tab Switcher */}
          <div className="flex border-b border-hairline mb-7">
            <button
              type="button"
              onClick={() => { setIsRegister(false); setError(''); }}
              className={`flex-1 pb-3 text-xs font-semibold tracking-wide transition-colors border-b-2 ${
                !isRegister
                  ? 'border-signal text-ink-primary'
                  : 'border-transparent text-ink-muted hover:text-ink-primary'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => { setIsRegister(true); setError(''); }}
              className={`flex-1 pb-3 text-xs font-semibold tracking-wide transition-colors border-b-2 ${
                isRegister
                  ? 'border-signal text-ink-primary'
                  : 'border-transparent text-ink-muted hover:text-ink-primary'
              }`}
            >
              Create account
            </button>
          </div>

          {error && (
            <div role="alert" className="mb-5 p-3 rounded bg-signal-tint border border-signal/30 text-signal text-xs font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label htmlFor="auth-name" className="block text-xs font-semibold text-ink-primary mb-1.5">
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full bg-canvas border border-hairline rounded px-3 py-2 text-xs text-ink-primary placeholder:text-ink-muted focus:border-ink-primary focus:bg-surface outline-none transition-colors"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-semibold text-ink-primary mb-1.5">
                Work email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alex@pulse.dev"
                className="w-full bg-canvas border border-hairline rounded px-3 py-2 text-xs text-ink-primary placeholder:text-ink-muted focus:border-ink-primary focus:bg-surface outline-none transition-colors"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-xs font-semibold text-ink-primary mb-1.5">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-canvas border border-hairline rounded px-3 py-2 text-xs text-ink-primary placeholder:text-ink-muted focus:border-ink-primary focus:bg-surface outline-none transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 bg-signal hover:bg-signal-hover active:scale-[0.98] disabled:opacity-50 text-white font-semibold py-2.5 rounded text-xs flex items-center justify-center gap-2 transition-colors transition-transform duration-150"
            >
              <span>{loading ? 'Authenticating...' : isRegister ? 'Create workspace account' : 'Continue to workspace'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </form>

          {/* Quick Demo Profiles */}
          <div className="mt-8 pt-6 border-t border-hairline">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[11px] font-semibold text-ink-secondary">Demo team profiles</span>
              <span className="font-mono text-[10px] text-ink-muted">pass: password123</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {demoProfiles.map((profile) => (
                <button
                  key={profile.email}
                  type="button"
                  onClick={() => handleQuickLogin(profile.email)}
                  className="p-2 rounded bg-canvas hover:bg-subtle border border-hairline hover:border-border-strong text-left transition-colors"
                >
                  <div className="text-xs font-semibold text-ink-primary truncate">{profile.name}</div>
                  <div className="font-mono text-[10px] text-signal font-medium">{profile.role}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
