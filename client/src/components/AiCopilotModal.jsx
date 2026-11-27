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
  AlertCircle
} from 'lucide-react';
import api from '../api/client';

export default function AiCopilotModal({ 
  currentProject, 
  columns, 
  allUsers, 
  onClose, 
  onTasksBatchCreated 
}) {
  // Tabs: 'magic' | 'briefing' | 'chat'
  const [activeTab, setActiveTab] = useState('magic');

  // Magic Task State
  const [magicPrompt, setMagicPrompt] = useState('');
  const [generatingTasks, setGeneratingTasks] = useState(false);
  const [generatedTasks, setGeneratedTasks] = useState([]);
  const [addingTasks, setAddingTasks] = useState(false);

  // Briefing State
  const [briefing, setBriefing] = useState('');
  const [loadingBriefing, setLoadingBriefing] = useState(false);
  const [copiedBriefing, setCopiedBriefing] = useState(false);

  // Chat State
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([
    {
      sender: 'ai',
      text: `Hello! I'm Pulse AI Copilot powered live by **Gemini 2.5 Flash**.\n\nI have full contextual awareness of **${currentProject?.name || 'Pulse Workspace'}**, including all ${columns?.length || 0} workflow columns, current active tasks, and our team of ${allUsers?.length || 14} members.\n\nAsk me anything — such as team member roles, sprint velocity, blockers, or to generate new engineering plans!`
    }
  ]);
  const [sendingChat, setSendingChat] = useState(false);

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
      alert('Failed to generate tasks. Please try again.');
    } finally {
      setGeneratingTasks(false);
    }
  };

  // Add all generated tasks to project board
  const handleAddAllTasks = async () => {
    if (generatedTasks.length === 0 || addingTasks) return;
    setAddingTasks(true);

    try {
      const created = [];
      for (const t of generatedTasks) {
        // Find matching column or default to first/second column
        const targetCol = columns.find(c => c.name.toLowerCase() === (t.columnName || '').toLowerCase()) || columns[1] || columns[0];
        
        // Find suggested assignee user ID
        const matchedUser = allUsers.find(u => 
          t.suggestedAssigneeName && u.name.toLowerCase().includes(t.suggestedAssigneeName.toLowerCase())
        );

        const res = await api.post('/tasks', {
          projectId: currentProject.id,
          columnId: targetCol.id,
          title: t.title,
          description: t.description,
          priority: t.priority || 'MEDIUM',
          assigneeIds: matchedUser ? [matchedUser.id] : []
        });
        created.push({ task: res.data.task, columnId: targetCol.id });
      }

      onTasksBatchCreated(created);
      alert(`🎉 Successfully added ${created.length} AI-generated tasks to the board!`);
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

  // 3. Chat with Copilot
  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!chatInput.trim() || sendingChat) return;

    const userMsg = chatInput.trim();
    setChatInput('');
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

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl shadow-elevated flex flex-col h-[640px] overflow-hidden animate-in fade-in zoom-in-95 duration-150">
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
              <p className="text-[11px] text-slate-500">Autonomous sprint intelligence for {currentProject?.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 bg-white px-6">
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
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-50/50">
          {/* TAB 1: MAGIC SPRINT TASK GENERATOR */}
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
                      {generatingTasks ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Synthesizing Tasks...</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Generate Sprint Tasks</span>
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>

              {/* Generated Task List */}
              {generatedTasks.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-800">
                      Generated Tasks ({generatedTasks.length})
                    </h4>
                    <button
                      onClick={handleAddAllTasks}
                      disabled={addingTasks}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition shadow-xs"
                    >
                      {addingTasks ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                      <span>Add All to Board</span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {generatedTasks.map((t, i) => (
                      <div key={i} className="bg-white border border-slate-200 p-3.5 rounded-xl shadow-xs">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-bold text-xs text-slate-900">{t.title}</span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                            {t.priority}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 mb-2 leading-relaxed">{t.description}</p>
                        <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1.5 border-t border-slate-100">
                          <span>Column: <strong className="text-slate-700">{t.columnName || 'To Do'}</strong></span>
                          <span>Assignee: <strong className="text-slate-700">{t.suggestedAssigneeName || 'Auto-assign'}</strong></span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: EXECUTIVE PROJECT BRIEFING */}
          {activeTab === 'briefing' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">Live Sprint Standup & Risk Analysis</span>
                <div className="flex space-x-2">
                  <button
                    onClick={handleFetchBriefing}
                    disabled={loadingBriefing}
                    className="text-xs text-indigo-600 hover:underline font-semibold"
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

          {/* TAB 3: COPILOT CHAT */}
          {activeTab === 'chat' && (
            <div className="flex flex-col h-full">
              <div className="flex-1 overflow-y-auto space-y-3 mb-4 pr-1">
                {chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] p-3.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap ${
                        msg.sender === 'user'
                          ? 'bg-indigo-600 text-white rounded-br-none'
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
                      <span>Thinking...</span>
                    </div>
                  </div>
                )}
              </div>

              <form onSubmit={handleSendChat} className="flex space-x-2 mt-auto">
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask anything about this project or tasks..."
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
        </div>
      </div>
    </div>
  );
}
