import React, { useState } from 'react';
import {
  Sparkles,
  X,
  Send,
  Bot,
  FileText,
  Zap,
  Plus,
  Check,
  Copy,
  Loader2,
  Users,
} from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';

export default function AiCopilotModal({
  currentProject,
  columns,
  allUsers,
  onClose,
  onTasksBatchCreated,
}) {
  const { addToast } = useToast();
  const [activeTab, setActiveTab] = useState('chat');

  // Magic Task State
  const [magicPrompt, setMagicPrompt] = useState('');
  const [generatingTasks, setGeneratingTasks] = useState(false);
  const [generatedTasks, setGeneratedTasks] = useState([]);
  const [addingTasks, setAddingTasks] = useState(false);

  // Briefing State
  const [briefing, setBriefing] = useState('');
  const [loadingBriefing, setLoadingBriefing] = useState(false);
  const [copiedBriefing, setCopiedBriefing] = useState(false);

  // Workload Analysis State
  const [workloadAnalysis, setWorkloadAnalysis] = useState('');
  const [loadingWorkload, setLoadingWorkload] = useState(false);

  // Chat State
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    {
      sender: 'ai',
      text: `Pulse AI Copilot ready for ${currentProject?.name || 'your workspace'} (${columns?.length || 0} columns, ${allUsers?.length || 0} team members). Ask about workload, blockers, or sprint velocity.`,
    },
  ]);
  const [sendingChat, setSendingChat] = useState(false);

  const suggestedPrompts = [
    'How is the work divided among my team?',
    'Who has available bandwidth for new tasks?',
    'What are our highest priority blockers?',
    'Summarize current sprint velocity',
  ];

  const handleGenerateMagicTasks = async (e) => {
    e.preventDefault();
    if (!magicPrompt.trim() || generatingTasks) return;

    setGeneratingTasks(true);
    setGeneratedTasks([]);
    try {
      const res = await api.post('/ai/magic-tasks', {
        projectId: currentProject.id,
        prompt: magicPrompt.trim(),
      });
      setGeneratedTasks(res.data.tasks || []);
    } catch (err) {
      console.error(err);
      addToast('Failed to generate tasks via AI.', 'error');
    } finally {
      setGeneratingTasks(false);
    }
  };

  const handleAddGeneratedTasks = async () => {
    if (generatedTasks.length === 0 || addingTasks) return;
    setAddingTasks(true);
    try {
      const created = [];
      for (const t of generatedTasks) {
        const targetCol =
          columns.find((c) => c.name.toLowerCase() === (t.columnName || 'to do').toLowerCase()) ||
          columns[0];
        const res = await api.post('/tasks', {
          projectId: currentProject.id,
          columnId: targetCol.id,
          title: t.title,
          description: t.description,
          priority: t.priority || 'MEDIUM',
        });
        created.push({ task: res.data.task, columnId: targetCol.id });
      }
      onTasksBatchCreated(created);
      addToast(`Added ${created.length} tasks to board.`, 'success');
      onClose();
    } catch (err) {
      console.error(err);
      addToast('Failed to insert tasks into the project.', 'error');
    } finally {
      setAddingTasks(false);
    }
  };

  const handleFetchBriefing = async () => {
    setLoadingBriefing(true);
    setBriefing('');
    try {
      const res = await api.post('/ai/project-briefing', {
        projectId: currentProject.id,
      });
      setBriefing(res.data.briefing);
    } catch (err) {
      console.error(err);
      addToast('Failed to generate briefing.', 'error');
    } finally {
      setLoadingBriefing(false);
    }
  };

  const handleCopyBriefing = () => {
    navigator.clipboard.writeText(briefing);
    setCopiedBriefing(true);
    setTimeout(() => setCopiedBriefing(false), 2000);
  };

  const handleFetchWorkloadAnalysis = async () => {
    setLoadingWorkload(true);
    try {
      const res = await api.post('/ai/workload-analysis', {
        projectId: currentProject.id,
      });
      setWorkloadAnalysis(res.data.analysis);
    } catch (err) {
      console.error(err);
      addToast('Failed to analyze workload distribution.', 'error');
    } finally {
      setLoadingWorkload(false);
    }
  };

  const submitChatQuery = async (queryText) => {
    const userMsg = queryText.trim();
    if (!userMsg || sendingChat) return;

    setChatMessages((prev) => [...prev, { sender: 'user', text: userMsg }]);
    setSendingChat(true);

    try {
      const res = await api.post('/ai/chat', {
        projectId: currentProject.id,
        message: userMsg,
      });
      setChatMessages((prev) => [...prev, { sender: 'ai', text: res.data.reply }]);
    } catch (err) {
      console.error(err);
      setChatMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: 'Could not reach AI service. Please verify your connection and try again.',
        },
      ]);
    } finally {
      setSendingChat(false);
    }
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const msg = chatInput;
    setChatInput('');
    submitChatQuery(msg);
  };

  const companionWorkload = {};
  allUsers.forEach((u) => {
    companionWorkload[u.id] = { user: u, tasks: [] };
  });

  columns.forEach((col) => {
    (col.tasks || []).forEach((t) => {
      (t.assignees || []).forEach((a) => {
        const uid = a.userId || a.user?.id;
        if (uid && companionWorkload[uid]) {
          companionWorkload[uid].tasks.push({
            id: t.id,
            taskNumber: t.taskNumber,
            title: t.title,
            columnName: col.name,
            priority: t.priority,
          });
        }
      });
    });
  });

  const activeCompanions = Object.values(companionWorkload).filter((c) => c.tasks.length > 0);
  const availableCompanions = Object.values(companionWorkload).filter((c) => c.tasks.length === 0);

  const tabs = [
    { id: 'chat', label: 'Copilot Chat', icon: Bot },
    { id: 'workload', label: 'Team Workload', icon: Users },
    { id: 'magic', label: 'Sprint Generator', icon: Zap },
    { id: 'briefing', label: 'Executive Briefing', icon: FileText },
  ];

  return (
    <div className="fixed inset-0 bg-ink-primary/45 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
      <div className="bg-surface border border-border-strong rounded-md w-full max-w-3xl shadow-popover flex flex-col h-[640px] max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between bg-subtle">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded bg-ink-primary flex items-center justify-center text-surface">
              <Sparkles className="w-3.5 h-3.5 text-signal" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-ink-primary">Pulse AI Copilot</h3>
                <span className="font-mono text-[10px] bg-surface text-ink-secondary border border-hairline px-1.5 py-0.5 rounded">
                  Gemini 2.5 Flash
                </span>
              </div>
              <p className="text-[11px] text-ink-secondary">
                Workspace intelligence for {currentProject?.name}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close AI Copilot"
            className="p-1.5 text-ink-muted hover:text-ink-primary rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-hairline bg-surface px-5 overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id === 'briefing' && !briefing && !loadingBriefing) {
                    handleFetchBriefing();
                  }
                }}
                className={`py-2.5 px-3 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                  isActive
                    ? 'border-signal text-ink-primary'
                    : 'border-transparent text-ink-muted hover:text-ink-primary'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5 bg-canvas">
          {activeTab === 'chat' && (
            <div className="flex flex-col h-full">
              <div className="flex-1 overflow-y-auto space-y-2.5 mb-3 pr-1">
                {chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] px-3.5 py-2.5 rounded-md text-xs leading-relaxed whitespace-pre-wrap ${
                        msg.sender === 'user'
                          ? 'bg-ink-primary text-surface'
                          : 'bg-surface border border-hairline text-ink-primary'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))}
                {sendingChat && (
                  <div className="flex justify-start">
                    <div className="bg-surface border border-hairline px-3 py-2 rounded-md text-xs text-ink-secondary flex items-center gap-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-signal" />
                      <span>Synthesizing workspace data...</span>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5 mb-2.5">
                {suggestedPrompts.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => submitChatQuery(p)}
                    disabled={sendingChat}
                    className="text-[11px] bg-surface border border-hairline hover:border-border-strong text-ink-secondary hover:text-ink-primary px-2.5 py-1 rounded transition-colors text-left"
                  >
                    {p}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSendChat} className="flex gap-2 mt-auto">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask about tasks, assignments, or velocity..."
                  className="flex-1 bg-surface border border-hairline rounded px-3 py-2 text-xs text-ink-primary focus:border-ink-primary outline-none"
                />
                <button
                  type="submit"
                  disabled={sendingChat || !chatInput.trim()}
                  className="bg-signal hover:bg-signal-hover disabled:opacity-50 text-white px-4 py-2 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          )}

          {activeTab === 'workload' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-surface border border-hairline p-4 rounded-md">
                <div>
                  <h4 className="text-xs font-semibold text-ink-primary">Team Workload & Capacity</h4>
                  <p className="text-[11px] text-ink-secondary">
                    Live breakdown across {allUsers.length} workspace members.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleFetchWorkloadAnalysis}
                  disabled={loadingWorkload}
                  className="px-3 py-1.5 bg-surface border border-border-strong hover:bg-subtle text-ink-primary rounded text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  {loadingWorkload ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-signal" />
                  )}
                  <span>{workloadAnalysis ? 'Re-run Audit' : 'AI Workload Audit'}</span>
                </button>
              </div>

              {workloadAnalysis && (
                <div className="bg-surface border border-hairline p-4 rounded-md text-xs text-ink-primary leading-relaxed whitespace-pre-wrap">
                  {workloadAnalysis}
                </div>
              )}

              <div className="space-y-2">
                <h5 className="text-[11px] font-semibold text-ink-secondary">
                  Assigned ({activeCompanions.length})
                </h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {activeCompanions.map((c) => (
                    <div key={c.user.id} className="bg-surface border border-hairline rounded-md p-3">
                      <div className="flex items-center gap-2.5 mb-2">
                        <img
                          src={c.user.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${c.user.name}`}
                          alt={c.user.name}
                          className="w-6 h-6 rounded-full object-cover border border-hairline"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-ink-primary truncate">{c.user.name}</div>
                          <div className="font-mono text-[10px] text-ink-muted truncate">{c.user.email}</div>
                        </div>
                        <span className="font-mono text-[10px] bg-subtle text-ink-primary font-semibold px-2 py-0.5 rounded border border-hairline tabular-nums">
                          {c.tasks.length}
                        </span>
                      </div>
                      <div className="space-y-1 border-t border-hairline pt-2">
                        {c.tasks.map((t) => (
                          <div key={t.id} className="text-[11px] text-ink-secondary flex items-center justify-between gap-2">
                            <span className="truncate">
                              <span className="font-mono text-[10px] text-ink-muted mr-1">
                                {currentProject?.key}-{t.taskNumber}
                              </span>
                              {t.title}
                            </span>
                            <span className="text-[10px] px-1.5 py-0.2 rounded bg-subtle text-ink-secondary shrink-0">
                              {t.columnName}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {availableCompanions.length > 0 && (
                <div className="space-y-2 pt-1">
                  <h5 className="text-[11px] font-semibold text-ink-secondary">
                    Available Capacity ({availableCompanions.length})
                  </h5>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {availableCompanions.map((c) => (
                      <div key={c.user.id} className="bg-surface border border-hairline rounded p-2.5 flex items-center gap-2">
                        <img
                          src={c.user.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${c.user.name}`}
                          alt={c.user.name}
                          className="w-5 h-5 rounded-full object-cover"
                        />
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-ink-primary truncate">{c.user.name}</div>
                          <div className="text-[10px] text-status-done">Available</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'magic' && (
            <div className="space-y-4">
              <div className="bg-surface border border-hairline p-4 rounded-md">
                <label className="block text-xs font-semibold text-ink-primary mb-1">
                  Feature or Sprint Goal
                </label>
                <p className="text-[11px] text-ink-secondary mb-3">
                  Describe what your team needs to build. AI will generate structured tasks with priorities and target columns.
                </p>

                <form onSubmit={handleGenerateMagicTasks} className="space-y-3">
                  <textarea
                    rows={3}
                    value={magicPrompt}
                    onChange={(e) => setMagicPrompt(e.target.value)}
                    placeholder="e.g. Implement OAuth login with Google and GitHub, refresh tokens, and profile settings."
                    className="w-full bg-canvas border border-hairline rounded p-3 text-xs text-ink-primary focus:bg-surface focus:border-ink-primary outline-none"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={generatingTasks || !magicPrompt.trim()}
                      className="bg-signal hover:bg-signal-hover disabled:opacity-50 text-white px-4 py-2 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors"
                    >
                      {generatingTasks ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                      <span>{generatingTasks ? 'Generating...' : 'Generate tasks'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {generatedTasks.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink-primary">
                      Suggested Tasks ({generatedTasks.length})
                    </span>
                    <button
                      type="button"
                      onClick={handleAddGeneratedTasks}
                      disabled={addingTasks}
                      className="bg-status-done hover:opacity-90 disabled:opacity-50 text-white px-3 py-1.5 rounded text-xs font-semibold flex items-center gap-1.5"
                    >
                      {addingTasks ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>{addingTasks ? 'Inserting...' : 'Insert all to board'}</span>
                    </button>
                  </div>

                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {generatedTasks.map((t, idx) => (
                      <div key={idx} className="bg-surface border border-hairline p-3 rounded-md">
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-xs text-ink-primary">{t.title}</span>
                          <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-subtle text-ink-secondary border border-hairline">
                            {t.priority}
                          </span>
                        </div>
                        <p className="text-[11px] text-ink-secondary line-clamp-2">{t.description}</p>
                        <div className="mt-2 pt-2 border-t border-hairline flex items-center justify-between text-[10px] text-ink-muted">
                          <span>Column: {t.columnName || 'To Do'}</span>
                          <span>Suggested: {t.suggestedAssigneeName || 'Unassigned'}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'briefing' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-semibold text-ink-primary">Executive Standup Briefing</h4>
                  <p className="text-[11px] text-ink-secondary">
                    Synthesis of sprint velocity, milestones, and blockers.
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleFetchBriefing}
                    disabled={loadingBriefing}
                    className="text-xs text-signal hover:underline font-semibold"
                  >
                    Refresh
                  </button>
                  {briefing && (
                    <button
                      type="button"
                      onClick={handleCopyBriefing}
                      className="text-xs text-ink-secondary hover:text-ink-primary flex items-center gap-1"
                    >
                      {copiedBriefing ? <Check className="w-3.5 h-3.5 text-status-done" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedBriefing ? 'Copied' : 'Copy'}</span>
                    </button>
                  )}
                </div>
              </div>

              {loadingBriefing ? (
                <div className="h-56 flex flex-col items-center justify-center text-xs text-ink-secondary gap-2">
                  <Loader2 className="w-5 h-5 animate-spin text-signal" />
                  <span>Analyzing board tasks and blockers...</span>
                </div>
              ) : (
                <div className="bg-surface border border-hairline p-5 rounded-md text-xs text-ink-primary leading-relaxed whitespace-pre-wrap">
                  {briefing}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
