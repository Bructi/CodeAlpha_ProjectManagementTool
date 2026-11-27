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
  AlertCircle,
  Users,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import api from '../api/client';

export default function AiCopilotModal({ 
  currentProject, 
  columns, 
  allUsers, 
  onClose, 
  onTasksBatchCreated 
}) {
  // Tabs: 'magic' | 'briefing' | 'chat' | 'workload'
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
      text: `Hello! I'm Pulse AI Copilot powered live by **Gemini 2.5 Flash**.\n\nI have full contextual awareness of **${currentProject?.name || 'Pulse Workspace'}**, including all ${columns?.length || 0} workflow columns, current active tasks, task assignments, and our team of ${allUsers?.length || 14} companions.\n\nTry asking me:\n• *"How is the work divided among my companions?"*\n• *"Who has available bandwidth to take on new tasks?"*\n• *"What are our highest priority tasks and blockers?"*`
    }
  ]);
  const [sendingChat, setSendingChat] = useState(false);

  // Suggested prompt chips
  const suggestedPrompts = [
    "How is the work divided among my companions?",
    "Who has available bandwidth for new tasks?",
    "What are our highest priority blockers?",
    "Summarize current sprint velocity"
  ];

  // 1. Generate Magic Tasks
  const handleGenerateMagicTasks = async (e) => {
    e.preventDefault();
    if (!magicPrompt.trim() || generatingTasks) return;

    setGeneratingTasks(true);
    setGeneratedTasks([]);
    try {
      const res = await api.post('/ai/magic-tasks', {
        projectId: currentProject.id,
        prompt: magicPrompt.trim()
      });
      setGeneratedTasks(res.data.tasks || []);
    } catch (err) {
      console.error(err);
      alert('Failed to generate tasks via AI.');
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
        const targetCol = columns.find(c => c.name.toLowerCase() === (t.columnName || 'to do').toLowerCase()) || columns[0];
        const res = await api.post('/tasks', {
          projectId: currentProject.id,
          columnId: targetCol.id,
          title: t.title,
          description: t.description,
          priority: t.priority || 'MEDIUM'
        });
        created.push(res.data.task);
      }
      onTasksBatchCreated(created);
      onClose();
    } catch (err) {
      console.error(err);
      alert('Failed to insert tasks into the project.');
    } finally {
      setAddingTasks(false);
    }
  };

  // 2. Fetch Executive Project Briefing
  const handleFetchBriefing = async () => {
    setLoadingBriefing(true);
    setBriefing('');
    try {
      const res = await api.post('/ai/project-briefing', {
        projectId: currentProject.id
      });
      setBriefing(res.data.briefing);
    } catch (err) {
      console.error(err);
      alert('Failed to generate briefing.');
    } finally {
      setLoadingBriefing(false);
    }
  };

  const handleCopyBriefing = () => {
    navigator.clipboard.writeText(briefing);
    setCopiedBriefing(true);
    setTimeout(() => setCopiedBriefing(false), 2000);
  };

  // 3. Fetch Workload Distribution Analysis
  const handleFetchWorkloadAnalysis = async () => {
    setLoadingWorkload(true);
    try {
      const res = await api.post('/ai/workload-analysis', {
        projectId: currentProject.id
      });
      setWorkloadAnalysis(res.data.analysis);
    } catch (err) {
      console.error(err);
      alert('Failed to analyze workload distribution.');
    } finally {
      setLoadingWorkload(false);
    }
  };

  // 4. Chat with Copilot
  const submitChatQuery = async (queryText) => {
    const userMsg = queryText.trim();
    if (!userMsg || sendingChat) return;

    setChatMessages(prev => [...prev, { sender: 'user', text: userMsg }]);
    setSendingChat(true);

    try {
      const res = await api.post('/ai/chat', {
        projectId: currentProject.id,
        message: userMsg
      });
      setChatMessages(prev => [...prev, { sender: 'ai', text: res.data.reply }]);
    } catch (err) {
      console.error(err);
      setChatMessages(prev => [...prev, { 
        sender: 'ai', 
        text: 'I encountered an issue processing that query. Please verify your network connection and try again.' 
      }]);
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

  // Compute Companion Workload Matrix from local state
  const companionWorkload = {};
  allUsers.forEach(u => {
    companionWorkload[u.id] = { user: u, tasks: [] };
  });

  columns.forEach(col => {
    (col.tasks || []).forEach(t => {
      (t.assignees || []).forEach(a => {
        const uid = a.userId || a.user?.id;
        if (uid && companionWorkload[uid]) {
          companionWorkload[uid].tasks.push({
            id: t.id,
            taskNumber: t.taskNumber,
            title: t.title,
            columnName: col.name,
            priority: t.priority
          });
        }
      });
    });
  });

  const activeCompanions = Object.values(companionWorkload).filter(c => c.tasks.length > 0);
  const availableCompanions = Object.values(companionWorkload).filter(c => c.tasks.length === 0);

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl shadow-elevated flex flex-col h-[680px] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 flex items-center space-x-2">
                <span>Pulse AI Copilot</span>
                <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-semibold flex items-center gap-1.5 shadow-2xs">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  Gemini 2.5 Flash
                </span>
              </h3>
              <p className="text-[11px] text-slate-500">Deeply integrated workspace intelligence for {currentProject?.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-white px-6">
          <button
            onClick={() => setActiveTab('chat')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition flex items-center space-x-1.5 ${
              activeTab === 'chat'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Bot className="w-3.5 h-3.5" />
            <span>Copilot Chat</span>
          </button>

          <button
            onClick={() => setActiveTab('workload')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition flex items-center space-x-1.5 ${
              activeTab === 'workload'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Companions & Work Division</span>
          </button>

          <button
            onClick={() => setActiveTab('magic')}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition flex items-center space-x-1.5 ${
              activeTab === 'magic'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Magic Sprint Creator</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('briefing');
              if (!briefing && !loadingBriefing) handleFetchBriefing();
            }}
            className={`py-3 px-4 text-xs font-bold border-b-2 transition flex items-center space-x-1.5 ${
              activeTab === 'briefing'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Executive Briefing</span>
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
          {/* TAB 1: COPILOT CHAT */}
          {activeTab === 'chat' && (
            <div className="flex flex-col h-full">
              <div className="flex-1 overflow-y-auto space-y-3 mb-3 pr-1">
                {chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] p-3.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                        msg.sender === 'user'
                          ? 'bg-indigo-600 text-white rounded-br-none shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none shadow-xs'
                      }`}
                    >
                      {msg.text}
                    </div>
                  </div>
                ))}
                {sendingChat && (
                  <div className="flex justify-start">
                    <div className="bg-white border border-slate-200 p-3 rounded-2xl text-xs text-slate-500 flex items-center space-x-2">
                      <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-600" />
                      <span>Gemini 2.5 is synthesizing workspace data...</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Prompt Suggestion Chips */}
              <div className="flex flex-wrap gap-1.5 mb-2.5">
                {suggestedPrompts.map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => submitChatQuery(p)}
                    disabled={sendingChat}
                    className="text-[11px] bg-white border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/50 text-slate-600 hover:text-indigo-700 px-2.5 py-1 rounded-full transition shadow-2xs text-left"
                  >
                    ✨ {p}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSendChat} className="flex space-x-2 mt-auto">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask anything about tasks, companion assignments, sprint velocity..."
                  className="flex-1 bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 focus:border-indigo-600 outline-none shadow-xs"
                />
                <button
                  type="submit"
                  disabled={sendingChat || !chatInput.trim()}
                  className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send</span>
                </button>
              </form>
            </div>
          )}

          {/* TAB 2: COMPANIONS & WORK DIVISION */}
          {activeTab === 'workload' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Sprint Work Division & Companions</h4>
                  <p className="text-[11px] text-slate-500">Live breakdown of assigned tasks and bandwidth across all {allUsers.length} companions.</p>
                </div>
                <button
                  onClick={handleFetchWorkloadAnalysis}
                  disabled={loadingWorkload}
                  className="px-3 py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition"
                >
                  {loadingWorkload ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                  <span>{workloadAnalysis ? 'Re-run AI Analysis' : '✨ AI Workload Audit'}</span>
                </button>
              </div>

              {workloadAnalysis && (
                <div className="bg-indigo-50/50 border border-indigo-100 p-4 rounded-xl text-xs text-slate-800 leading-relaxed whitespace-pre-wrap font-sans">
                  {workloadAnalysis}
                </div>
              )}

              {/* Active Assigned Companions */}
              <div className="space-y-2">
                <h5 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Companions with Active Work ({activeCompanions.length})</h5>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {activeCompanions.map(c => (
                    <div key={c.user.id} className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs flex flex-col justify-between">
                      <div className="flex items-center space-x-2.5 mb-2">
                        {c.user.avatarUrl ? (
                          <img src={c.user.avatarUrl} alt={c.user.name} className="w-7 h-7 rounded-full object-cover ring-1 ring-slate-200" />
                        ) : (
                          <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs">
                            {c.user.name[0]}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-900 truncate">{c.user.name}</div>
                          <div className="text-[10px] text-slate-400 truncate">{c.user.email}</div>
                        </div>
                        <span className="text-[10px] bg-indigo-50 text-indigo-700 font-bold px-2 py-0.5 rounded-full border border-indigo-200">
                          {c.tasks.length} task{c.tasks.length > 1 ? 's' : ''}
                        </span>
                      </div>
                      <div className="space-y-1 border-t border-slate-100 pt-2">
                        {c.tasks.map(t => (
                          <div key={t.id} className="text-[11px] text-slate-700 flex items-center justify-between">
                            <span className="truncate pr-2">#{currentProject?.key}-{t.taskNumber} {t.title}</span>
                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 whitespace-nowrap">
                              {t.columnName}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Available Companions with bandwidth */}
              <div className="space-y-2 pt-2">
                <h5 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Companions with Available Capacity ({availableCompanions.length})</h5>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {availableCompanions.map(c => (
                    <div key={c.user.id} className="bg-white border border-slate-200 rounded-xl p-2.5 shadow-2xs flex items-center space-x-2">
                      {c.user.avatarUrl ? (
                        <img src={c.user.avatarUrl} alt={c.user.name} className="w-6 h-6 rounded-full object-cover ring-1 ring-slate-200" />
                      ) : (
                        <div className="w-6 h-6 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center font-bold text-[10px]">
                          {c.user.name[0]}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-semibold text-slate-800 truncate">{c.user.name}</div>
                        <div className="text-[9px] text-emerald-600 font-medium">Available for sprint</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MAGIC SPRINT TASK GENERATOR */}
          {activeTab === 'magic' && (
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 p-4 rounded-xl shadow-xs">
                <label className="block text-xs font-bold text-slate-800 mb-1">
                  Describe what your team needs to build or achieve:
                </label>
                <p className="text-[11px] text-slate-500 mb-3">
                  AI will automatically break your goal down into actionable tasks, assign appropriate team members, set priorities, and organize columns.
                </p>

                <form onSubmit={handleGenerateMagicTasks} className="space-y-3">
                  <textarea
                    rows={3}
                    value={magicPrompt}
                    onChange={(e) => setMagicPrompt(e.target.value)}
                    placeholder="e.g. Implement social OAuth login with Google and GitHub, secure JWT refresh tokens in HTTP-only cookies, and update user profile settings."
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-600 outline-none"
                  />
                  <div className="flex justify-between items-center">
                    <div className="text-[10px] text-slate-400">
                      Supports natural language feature specs & user stories
                    </div>
                    <button
                      type="submit"
                      disabled={generatingTasks || !magicPrompt.trim()}
                      className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-4 py-2 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition shadow-xs"
                    >
                      {generatingTasks ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                      <span>{generatingTasks ? 'Synthesizing...' : 'Generate Sprint Tasks'}</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Generated Task Preview Cards */}
              {generatedTasks.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-800">
                      Generated {generatedTasks.length} Suggested Tasks
                    </span>
                    <button
                      onClick={handleAddGeneratedTasks}
                      disabled={addingTasks}
                      className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition shadow-xs"
                    >
                      {addingTasks ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                      <span>{addingTasks ? 'Adding to Board...' : 'Insert All to Board'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 max-h-72 overflow-y-auto pr-1">
                    {generatedTasks.map((t, idx) => (
                      <div key={idx} className="bg-white border border-slate-200 p-3 rounded-xl shadow-xs flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold text-xs text-slate-900">{t.title}</span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded uppercase bg-indigo-50 text-indigo-700 border border-indigo-200">
                              {t.priority}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 line-clamp-2">{t.description}</p>
                        </div>
                        <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                          <span>Target Column: <strong className="text-slate-800">{t.columnName || 'To Do'}</strong></span>
                          <span>Suggested Assignee: <strong className="text-slate-800">{t.suggestedAssigneeName || 'Available Engineer'}</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 4: EXECUTIVE BRIEFING */}
          {activeTab === 'briefing' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-900">Executive Standup Briefing</h4>
                  <p className="text-[11px] text-slate-500">Autonomous synthesis of sprint velocity, completed milestones, and blockers.</p>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleFetchBriefing}
                    disabled={loadingBriefing}
                    className="text-xs text-indigo-600 hover:text-indigo-800 font-semibold"
                  >
                    Refresh Briefing
                  </button>
                  {briefing && (
                    <button
                      onClick={handleCopyBriefing}
                      className="text-xs text-slate-500 hover:text-slate-800 flex items-center space-x-1"
                    >
                      {copiedBriefing ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedBriefing ? 'Copied!' : 'Copy'}</span>
                    </button>
                  )}
                </div>
              </div>

              {loadingBriefing ? (
                <div className="h-64 flex flex-col items-center justify-center text-xs text-slate-500 space-y-2">
                  <Loader2 className="w-6 h-6 animate-spin text-indigo-600" />
                  <span>Analyzing board tasks, sprint velocity, and blocker reports...</span>
                </div>
              ) : (
                <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-xs text-xs text-slate-800 leading-relaxed whitespace-pre-wrap font-sans">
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