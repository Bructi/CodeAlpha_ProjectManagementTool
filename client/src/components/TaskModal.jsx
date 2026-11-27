import React, { useState, useEffect } from 'react';
import { 
  X, 
  Trash2, 
  MessageSquare, 
  Send, 
  Calendar, 
  User, 
  AlertCircle,
  Sparkles,
  Loader2,
  Bot
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { formatDistanceToNow } from 'date-fns';

export default function TaskModal({ 
  taskId, 
  projectKey, 
  columns, 
  allUsers, 
  onClose, 
  onTaskUpdated, 
  onTaskDeleted 
}) {
  const { user } = useAuth();
  const { socket } = useSocket();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [generatingAiBreakdown, setGeneratingAiBreakdown] = useState(false);
  const [askingAiAssistant, setAskingAiAssistant] = useState(false);
  const [smartAssigning, setSmartAssigning] = useState(false);
  const [smartAssignRationale, setSmartAssignRationale] = useState(null);

  const handleSmartAssign = async () => {
    if (smartAssigning) return;
    setSmartAssigning(true);
    setSmartAssignRationale(null);
    try {
      const res = await api.post('/ai/smart-assign', {
        taskId: task.id,
        title: task.title,
        description: task.description,
        projectId: task.projectId
      });
      const rec = res.data.recommendation;
      if (rec && rec.recommendedUserId) {
        setSmartAssignRationale(rec);
        const currentAssigneeIds = (task.assignees || []).map(a => a.userId);
        if (!currentAssigneeIds.includes(rec.recommendedUserId)) {
          await handleToggleAssignee(rec.recommendedUserId);
        }
        if (rec.suggestedPriority && rec.suggestedPriority !== task.priority) {
          handleUpdate('priority', rec.suggestedPriority);
        }
      }
    } catch (e) {
      console.error(e);
      alert('Failed to get AI assignment recommendation.');
    } finally {
      setSmartAssigning(false);
    }
  };

  const fetchTaskDetails = async () => {
    try {
      const res = await api.get(`/tasks/${taskId}`);
      setTask(res.data.task);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (taskId) {
      fetchTaskDetails();
    }
  }, [taskId]);

  useEffect(() => {
    if (!socket || !taskId) return;

    socket.emit('join_task', { taskId });

    socket.on('comment_added', (data) => {
      if (data.taskId === taskId) {
        setTask(prev => {
          if (!prev) return prev;
          if (prev.comments.some(c => c.id === data.comment.id)) return prev;
          return {
            ...prev,
            comments: [...prev.comments, data.comment]
          };
        });
      }
    });

    return () => {
      socket.emit('leave_task', { taskId });
      socket.off('comment_added');
    };
  }, [socket, taskId]);

  const handleUpdate = async (field, value) => {
    try {
      const res = await api.patch(`/tasks/${taskId}`, { [field]: value });
      setTask(prev => ({ ...prev, ...res.data.task }));
      onTaskUpdated(res.data.task);
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleAssignee = async (userId) => {
    const currentAssigneeIds = task.assignees.map(a => a.userId);
    const newAssigneeIds = currentAssigneeIds.includes(userId)
      ? currentAssigneeIds.filter(id => id !== userId)
      : [...currentAssigneeIds, userId];

    try {
      const res = await api.patch(`/tasks/${taskId}`, { assigneeIds: newAssigneeIds });
      setTask(prev => ({ ...prev, assignees: res.data.task.assignees }));
      onTaskUpdated(res.data.task);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddComment = async (e) => {
    if (e) e.preventDefault();
    if (!newComment.trim() || submittingComment) return;

    setSubmittingComment(true);
    try {
      const res = await api.post('/comments', {
        taskId,
        content: newComment.trim()
      });
      setTask(prev => ({
        ...prev,
        comments: [...prev.comments, res.data.comment]
      }));
      setNewComment('');
    } catch (e) {
      console.error(e);
    } finally {
      setSubmittingComment(false);
    }
  };

  // 1. AI Task Breakdown & Subtasks Generator
  const handleGenerateAiBreakdown = async () => {
    if (generatingAiBreakdown) return;
    setGeneratingAiBreakdown(true);

    try {
      const res = await api.post('/ai/task-breakdown', {
        title: task.title,
        description: task.description || ''
      });

      const updatedDesc = task.description 
        ? `${task.description}\n\n${res.data.breakdown}`
        : res.data.breakdown;

      await handleUpdate('description', updatedDesc);
    } catch (err) {
      console.error(err);
      alert('Failed to generate AI breakdown.');
    } finally {
      setGeneratingAiBreakdown(false);
    }
  };

  // 2. AI In-Task Discussion Assistant
  const handleAskAiAssistant = async (prompt) => {
    if (askingAiAssistant) return;
    setAskingAiAssistant(true);

    try {
      const res = await api.post('/ai/task-assistant', {
        taskId,
        userPrompt: prompt
      });

      // Automatically post AI reply to the comment stream
      const commentRes = await api.post('/comments', {
        taskId,
        content: res.data.reply
      });

      setTask(prev => ({
        ...prev,
        comments: [...prev.comments, commentRes.data.comment]
      }));
    } catch (err) {
      console.error(err);
      alert('Failed to get AI assistant advice.');
    } finally {
      setAskingAiAssistant(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await api.delete(`/tasks/${taskId}`);
      onTaskDeleted(taskId);
      onClose();
    } catch (e) {
      console.error(e);
    }
  };

  if (!task && loading) {
    return (
      <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-sm z-50 flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!task) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex justify-end">
      <div className="flex-1" onClick={onClose} />

      <div className="w-full max-w-2xl bg-white border-l border-slate-200 h-full shadow-elevated flex flex-col animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center space-x-2.5">
            <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
              {projectKey}-{task.taskNumber}
            </span>
            <span className="text-xs text-slate-500 font-medium">in</span>
            <select
              value={task.columnId}
              onChange={(e) => handleUpdate('columnId', e.target.value)}
              className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-800 focus:border-indigo-600 outline-none"
            >
              {columns.map(col => (
                <option key={col.id} value={col.id}>{col.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-2">
            {/* Quick AI Breakdown Action */}
            <button
              onClick={handleGenerateAiBreakdown}
              disabled={generatingAiBreakdown}
              className="flex items-center space-x-1.5 px-3 py-1 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg text-xs font-semibold shadow-xs hover:opacity-90 transition disabled:opacity-50"
              title="Generate subtasks & acceptance criteria"
            >
              {generatingAiBreakdown ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>AI Breakdown</span>
            </button>

            <button
              onClick={handleDelete}
              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
              title="Delete task"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* Title Editor */}
          <input
            type="text"
            value={task.title}
            onChange={(e) => setTask({ ...task, title: e.target.value })}
            onBlur={(e) => handleUpdate('title', e.target.value)}
            className="w-full bg-transparent text-xl font-bold text-slate-900 border-b border-transparent hover:border-slate-200 focus:border-indigo-600 outline-none pb-1 transition"
          />

          {/* Properties Grid */}
          <div className="grid grid-cols-2 gap-4 bg-slate-50 border border-slate-200 p-4 rounded-xl text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 font-semibold flex items-center space-x-1.5">
                <AlertCircle className="w-3.5 h-3.5 text-slate-400" />
                <span>Priority</span>
              </span>
              <select
                value={task.priority}
                onChange={(e) => handleUpdate('priority', e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-slate-900 font-bold focus:border-indigo-600 outline-none"
              >
                <option value="URGENT">Urgent</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-600 font-semibold flex items-center space-x-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Due Date</span>
              </span>
              <input
                type="date"
                value={task.dueDate ? task.dueDate.split('T')[0] : ''}
                onChange={(e) => handleUpdate('dueDate', e.target.value)}
                className="bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-slate-900 font-medium focus:border-indigo-600 outline-none"
              />
            </div>
          </div>

          {/* Assignees Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-700 flex items-center space-x-1.5">
                <User className="w-3.5 h-3.5" />
                <span>Assignees ({task.assignees?.length || 0})</span>
              </label>
              <button
                type="button"
                onClick={handleSmartAssign}
                disabled={smartAssigning}
                className="text-[11px] px-2.5 py-1 bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 text-indigo-700 hover:bg-indigo-100 rounded-lg font-semibold flex items-center space-x-1.5 transition shadow-2xs"
                title="AI analyzes task skills & companion workload"
              >
                {smartAssigning ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3 text-indigo-600" />}
                <span>✨ AI Smart Assign</span>
              </button>
            </div>

            {smartAssignRationale && (
              <div className="mb-2.5 p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] text-emerald-800 flex items-start space-x-2 animate-in fade-in">
                <Sparkles className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <div className="font-bold">AI Recommended: {smartAssignRationale.recommendedName}</div>
                  <p className="text-[10px] text-emerald-700 mt-0.5">{smartAssignRationale.rationale}</p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {allUsers.map((u) => {
                const isAssigned = task.assignees?.some(a => a.userId === u.id);
                return (
                  <button
                    key={u.id}
                    onClick={() => handleToggleAssignee(u.id)}
                    className={`flex items-center space-x-2 px-3 py-1.5 rounded-full text-xs border transition ${
                      isAssigned 
                        ? 'border-indigo-300 bg-indigo-50 text-indigo-700 font-bold shadow-xs' 
                        : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                    }`}
                  >
                    <img
                      src={u.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${u.name}`}
                      alt={u.name}
                      className="w-5 h-5 rounded-full object-cover"
                    />
                    <span>{u.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Description */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-bold text-slate-700">Description & Acceptance Criteria</label>
              <button
                onClick={handleGenerateAiBreakdown}
                disabled={generatingAiBreakdown}
                className="text-xs text-indigo-600 hover:underline flex items-center space-x-1 font-semibold"
              >
                <Sparkles className="w-3 h-3 text-indigo-600" />
                <span>Auto-generate with AI</span>
              </button>
            </div>
            <textarea
              rows={6}
              value={task.description || ''}
              onChange={(e) => setTask({ ...task, description: e.target.value })}
              onBlur={(e) => handleUpdate('description', e.target.value)}
              placeholder="Add task context, engineering steps, or click 'Auto-generate with AI'..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white outline-none transition font-sans leading-relaxed"
            />
          </div>

          {/* Comments & Discussion */}
          <div className="pt-4 border-t border-slate-200">
            <h4 className="text-xs font-bold text-slate-900 flex items-center space-x-2 mb-3">
              <MessageSquare className="w-4 h-4 text-indigo-600" />
              <span>Discussion & Team Activity ({task.comments?.length || 0})</span>
            </h4>

            {/* AI Copilot Quick Assistant Chips */}
            <div className="mb-4 p-2.5 rounded-xl bg-indigo-50/60 border border-indigo-100 flex flex-wrap items-center gap-1.5">
              <span className="text-[10px] font-bold text-indigo-900 flex items-center space-x-1 mr-1">
                <Bot className="w-3 h-3 text-indigo-600" />
                <span>AI Copilot:</span>
              </span>
              <button
                onClick={() => handleAskAiAssistant('Suggest technical next steps and best practices for completing this task.')}
                disabled={askingAiAssistant}
                className="text-[10px] font-semibold bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-md transition"
              >
                💡 Suggest Next Steps
              </button>
              <button
                onClick={() => handleAskAiAssistant('Analyze potential edge cases, security considerations, and failure modes.')}
                disabled={askingAiAssistant}
                className="text-[10px] font-semibold bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-md transition"
              >
                ⚠️ Analyze Risks
              </button>
              <button
                onClick={() => handleAskAiAssistant('Summarize the previous team discussion and key decisions made.')}
                disabled={askingAiAssistant}
                className="text-[10px] font-semibold bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-md transition"
              >
                📝 Summarize Thread
              </button>
            </div>

            {/* Comment List */}
            <div className="space-y-3 mb-4">
              {task.comments?.length === 0 ? (
                <div className="text-xs text-slate-400 py-4 text-center border border-dashed border-slate-200 rounded-xl">
                  No comments yet. Start the conversation below.
                </div>
              ) : (
                task.comments?.map((c) => (
                  <div key={c.id} className="flex space-x-3 text-xs bg-slate-50 border border-slate-200 p-3.5 rounded-xl">
                    <img
                      src={c.author.avatarUrl}
                      alt={c.author.name}
                      className="w-7 h-7 rounded-full object-cover flex-shrink-0 mt-0.5 ring-1 ring-white"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-slate-900">{c.author.name}</span>
                        <span className="text-[10px] text-slate-400">
                          {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                      <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">{c.content}</p>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* New Comment Input */}
            <form onSubmit={handleAddComment} className="flex space-x-2">
              <input
                type="text"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder="Write a comment..."
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white outline-none"
              />
              <button
                type="submit"
                disabled={submittingComment || !newComment.trim()}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center space-x-1.5 transition shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Post</span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
