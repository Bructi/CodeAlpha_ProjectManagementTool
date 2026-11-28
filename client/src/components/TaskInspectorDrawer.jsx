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
  Bot,
  CheckSquare,
  Square,
  Plus,
  Layers,
  Tag,
  Activity,
  Hash,
  GitBranch,
  Ban,
  Clock,
  Play,
  Pause,
  Square as StopIcon,
} from 'lucide-react';
import api from '../api/client';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { formatDistanceToNow } from 'date-fns';

const STORY_POINTS = [1, 2, 3, 5, 8, 13];
const LABEL_COLORS = ['#E04E2A', '#1D4ED8', '#15803D', '#B45309', '#57554E', '#0F766E'];

export default function TaskInspectorDrawer({
  taskId,
  projectId,
  projectKey,
  columns,
  sprints,
  projectLabels,
  allUsers,
  allProjectTasks,
  onClose,
  onTaskUpdated,
  onTaskDeleted,
  onLabelCreated,
}) {
  const { socket } = useSocket();
  const { addToast } = useToast();
  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('comments'); // 'comments' | 'activity'

  // Comments
  const [newComment, setNewComment] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);

  // Subtasks
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [addingSubtask, setAddingSubtask] = useState(false);

  // Labels quick create
  const [creatingLabel, setCreatingLabel] = useState(false);
  const [newLabelName, setNewLabelName] = useState('');
  const [newLabelColor, setNewLabelColor] = useState(LABEL_COLORS[0]);

  // Dependencies
  const [selectedBlockerId, setSelectedBlockerId] = useState('');
  const [addingBlocker, setAddingBlocker] = useState(false);

  // Time Tracking & Live Timer
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [logMinutes, setLogMinutes] = useState('');
  const [logNote, setLogNote] = useState('');
  const [submittingTimeLog, setSubmittingTimeLog] = useState(false);

  // Delete confirmation popover
  const [confirmDelete, setConfirmDelete] = useState(false);

  // AI states
  const [generatingAiBreakdown, setGeneratingAiBreakdown] = useState(false);
  const [askingAiAssistant, setAskingAiAssistant] = useState(false);
  const [smartAssigning, setSmartAssigning] = useState(false);
  const [smartAssignRationale, setSmartAssignRationale] = useState(null);

  const fetchTaskDetails = async () => {
    setLoading(true);
    try {
      const res = await api.get(`/tasks/${taskId}`);
      setTask(res.data.task);
    } catch (e) {
      console.error(e);
      addToast('Failed to load task details.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (taskId) {
      setConfirmDelete(false);
      setSmartAssignRationale(null);
      setSelectedBlockerId('');
      setTimerRunning(false);
      setTimerSeconds(0);
      fetchTaskDetails();
    }
  }, [taskId]);

  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setTimerSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning]);

  useEffect(() => {
    if (!socket || !taskId) return;

    socket.emit('join_task', { taskId });

    const handleCommentAdded = (data) => {
      if (data.taskId === taskId) {
        setTask((prev) => {
          if (!prev) return prev;
          if ((prev.comments || []).some((c) => c.id === data.comment.id)) return prev;
          return { ...prev, comments: [...(prev.comments || []), data.comment] };
        });
      }
    };

    const handleSubtaskUpdated = (data) => {
      if (data.taskId === taskId) {
        setTask((prev) => (prev ? { ...prev, subtasks: data.subtasks } : prev));
      }
    };

    const handleActivityLogged = (activity) => {
      if (activity?.taskId === taskId) {
        setTask((prev) => {
          if (!prev) return prev;
          if ((prev.activities || []).some((a) => a.id === activity.id)) return prev;
          return { ...prev, activities: [activity, ...(prev.activities || [])].slice(0, 25) };
        });
      }
    };

    socket.on('comment_added', handleCommentAdded);
    socket.on('subtask_updated', handleSubtaskUpdated);
    socket.on('activity_logged', handleActivityLogged);

    return () => {
      socket.emit('leave_task', { taskId });
      socket.off('comment_added', handleCommentAdded);
      socket.off('subtask_updated', handleSubtaskUpdated);
      socket.off('activity_logged', handleActivityLogged);
    };
  }, [socket, taskId]);

  const handleUpdate = async (field, value) => {
    try {
      const res = await api.patch(`/tasks/${taskId}`, { [field]: value });
      setTask((prev) => ({ ...prev, ...res.data.task }));
      onTaskUpdated(res.data.task);
    } catch (e) {
      console.error(e);
      addToast(`Failed to update ${field}.`, 'error');
    }
  };

  const handleToggleAssignee = async (userId) => {
    const currentIds = (task.assignees || []).map((a) => a.userId);
    const nextIds = currentIds.includes(userId)
      ? currentIds.filter((id) => id !== userId)
      : [...currentIds, userId];

    try {
      const res = await api.patch(`/tasks/${taskId}`, { assigneeIds: nextIds });
      setTask((prev) => ({ ...prev, assignees: res.data.task.assignees }));
      onTaskUpdated(res.data.task);
    } catch (e) {
      console.error(e);
      addToast('Failed to update assignees.', 'error');
    }
  };

  const handleToggleLabel = async (labelId) => {
    const currentLabelIds = (task.labels || []).map((tl) => tl.labelId || tl.label?.id);
    const nextLabelIds = currentLabelIds.includes(labelId)
      ? currentLabelIds.filter((id) => id !== labelId)
      : [...currentLabelIds, labelId];

    try {
      const res = await api.patch(`/tasks/${taskId}`, { labelIds: nextLabelIds });
      setTask((prev) => ({ ...prev, labels: res.data.task.labels }));
      onTaskUpdated(res.data.task);
    } catch (e) {
      console.error(e);
      addToast('Failed to update labels.', 'error');
    }
  };

  const handleCreateLabel = async (e) => {
    e.preventDefault();
    if (!newLabelName.trim()) return;
    try {
      const res = await api.post(`/projects/${projectId}/labels`, {
        name: newLabelName.trim(),
        color: newLabelColor,
      });
      const created = res.data.label;
      if (onLabelCreated) onLabelCreated(created);
      setNewLabelName('');
      setCreatingLabel(false);
      await handleToggleLabel(created.id);
    } catch (err) {
      console.error(err);
      addToast(err.response?.data?.error || 'Failed to create label.', 'error');
    }
  };

  // Subtasks CRUD
  const handleAddSubtask = async (e) => {
    e.preventDefault();
    if (!newSubtaskTitle.trim() || addingSubtask) return;
    setAddingSubtask(true);
    try {
      const res = await api.post(`/tasks/${taskId}/subtasks`, {
        title: newSubtaskTitle.trim(),
      });
      const created = res.data.subtask;
      setTask((prev) => {
        const existing = prev.subtasks || [];
        if (existing.some((s) => s.id === created.id)) return prev;
        const nextSubtasks = [...existing, created];
        onTaskUpdated({ ...prev, subtasks: nextSubtasks });
        return { ...prev, subtasks: nextSubtasks };
      });
      setNewSubtaskTitle('');
    } catch (err) {
      console.error(err);
      addToast('Failed to add subtask.', 'error');
    } finally {
      setAddingSubtask(false);
    }
  };

  const handleToggleSubtask = async (subtask) => {
    try {
      const res = await api.patch(`/tasks/${taskId}/subtasks/${subtask.id}`, {
        completed: !subtask.completed,
      });
      const updated = res.data.subtask;
      setTask((prev) => {
        const nextSubtasks = (prev.subtasks || []).map((s) => (s.id === updated.id ? updated : s));
        onTaskUpdated({ ...prev, subtasks: nextSubtasks });
        return { ...prev, subtasks: nextSubtasks };
      });
    } catch (err) {
      console.error(err);
      addToast('Failed to toggle subtask.', 'error');
    }
  };

  const handleDeleteSubtask = async (subtaskId) => {
    try {
      await api.delete(`/tasks/${taskId}/subtasks/${subtaskId}`);
      setTask((prev) => {
        const nextSubtasks = (prev.subtasks || []).filter((s) => s.id !== subtaskId);
        onTaskUpdated({ ...prev, subtasks: nextSubtasks });
        return { ...prev, subtasks: nextSubtasks };
      });
    } catch (err) {
      console.error(err);
      addToast('Failed to delete subtask.', 'error');
    }
  };

  // Dependencies CRUD
  const handleAddBlocker = async (e) => {
    e.preventDefault();
    if (!selectedBlockerId || addingBlocker) return;
    setAddingBlocker(true);
    try {
      const res = await api.post(`/tasks/${taskId}/dependencies`, {
        blockerId: selectedBlockerId,
      });
      const updatedTask = res.data.task;
      if (updatedTask) {
        setTask((prev) => ({ ...prev, ...updatedTask }));
        onTaskUpdated(updatedTask);
      } else {
        await fetchTaskDetails();
      }
      setSelectedBlockerId('');
      addToast('Dependency added.', 'success');
    } catch (err) {
      console.error(err);
      addToast(err.response?.data?.error || 'Failed to add dependency.', 'error');
    } finally {
      setAddingBlocker(false);
    }
  };

  const handleRemoveDependency = async (depId) => {
    try {
      await api.delete(`/tasks/${taskId}/dependencies/${depId}`);
      setTask((prev) => {
        const nextBlockedBy = (prev.blockedBy || []).filter((d) => d.id !== depId);
        const nextBlocking = (prev.blocking || []).filter((d) => d.id !== depId);
        const updated = { ...prev, blockedBy: nextBlockedBy, blocking: nextBlocking };
        onTaskUpdated(updated);
        return updated;
      });
      addToast('Dependency removed.', 'info');
    } catch (err) {
      console.error(err);
      addToast('Failed to remove dependency.', 'error');
    }
  };

  // Time Tracking CRUD
  const handleCreateTimeLog = async (minutesToLog, noteText) => {
    const mins = parseInt(minutesToLog, 10);
    if (!mins || mins < 1 || mins > 10080) {
      addToast('Enter between 1 and 10080 minutes.', 'error');
      return false;
    }
    setSubmittingTimeLog(true);
    try {
      const res = await api.post(`/tasks/${taskId}/timelogs`, {
        minutes: mins,
        note: noteText?.trim() || null,
      });
      const createdLog = res.data.timeLog;
      setTask((prev) => {
        const nextLogs = [createdLog, ...(prev.timeLogs || [])];
        const updated = { ...prev, timeLogs: nextLogs };
        onTaskUpdated(updated);
        return updated;
      });
      addToast(`Logged ${mins}m.`, 'success');
      return true;
    } catch (err) {
      console.error(err);
      addToast(err.response?.data?.error || 'Failed to log time.', 'error');
      return false;
    } finally {
      setSubmittingTimeLog(false);
    }
  };

  const handleManualTimeSubmit = async (e) => {
    e.preventDefault();
    const ok = await handleCreateTimeLog(logMinutes, logNote);
    if (ok) {
      setLogMinutes('');
      setLogNote('');
    }
  };

  const handleStopAndLogTimer = async () => {
    setTimerRunning(false);
    const mins = Math.max(1, Math.round(timerSeconds / 60));
    const ok = await handleCreateTimeLog(mins, 'Tracked via live timer');
    if (ok) {
      setTimerSeconds(0);
    }
  };

  const handleDeleteTimeLog = async (logId) => {
    try {
      await api.delete(`/tasks/${taskId}/timelogs/${logId}`);
      setTask((prev) => {
        const nextLogs = (prev.timeLogs || []).filter((l) => l.id !== logId);
        const updated = { ...prev, timeLogs: nextLogs };
        onTaskUpdated(updated);
        return updated;
      });
      addToast('Time log removed.', 'info');
    } catch (err) {
      console.error(err);
      addToast(err.response?.data?.error || 'Failed to remove time log.', 'error');
    }
  };

  // Comments
  const handleAddComment = async (e) => {
    if (e) e.preventDefault();
    if (!newComment.trim() || submittingComment) return;
    setSubmittingComment(true);
    try {
      const res = await api.post('/comments', {
        taskId,
        content: newComment.trim(),
      });
      setTask((prev) => ({
        ...prev,
        comments: [...(prev.comments || []), res.data.comment],
      }));
      setNewComment('');
    } catch (e) {
      console.error(e);
      addToast('Failed to post comment.', 'error');
    } finally {
      setSubmittingComment(false);
    }
  };

  // AI Actions
  const handleSmartAssign = async () => {
    if (smartAssigning) return;
    setSmartAssigning(true);
    setSmartAssignRationale(null);
    try {
      const res = await api.post('/ai/smart-assign', {
        taskId: task.id,
        title: task.title,
        description: task.description,
        projectId: task.projectId,
      });
      const rec = res.data.recommendation;
      if (rec?.recommendedUserId) {
        setSmartAssignRationale(rec);
        const currentIds = (task.assignees || []).map((a) => a.userId);
        if (!currentIds.includes(rec.recommendedUserId)) {
          await handleToggleAssignee(rec.recommendedUserId);
        }
        if (rec.suggestedPriority && rec.suggestedPriority !== task.priority) {
          await handleUpdate('priority', rec.suggestedPriority);
        }
      }
    } catch (e) {
      console.error(e);
      addToast('Failed to get AI assignment recommendation.', 'error');
    } finally {
      setSmartAssigning(false);
    }
  };

  const handleGenerateAiBreakdown = async () => {
    if (generatingAiBreakdown) return;
    setGeneratingAiBreakdown(true);
    try {
      const res = await api.post('/ai/task-breakdown', {
        title: task.title,
        description: task.description || '',
      });
      const updatedDesc = task.description
        ? `${task.description}\n\n${res.data.breakdown}`
        : res.data.breakdown;
      await handleUpdate('description', updatedDesc);
      addToast('AI task breakdown added to description.', 'success');
    } catch (err) {
      console.error(err);
      addToast('Failed to generate AI breakdown.', 'error');
    } finally {
      setGeneratingAiBreakdown(false);
    }
  };

  const handleAskAiAssistant = async (prompt) => {
    if (askingAiAssistant) return;
    setAskingAiAssistant(true);
    try {
      const res = await api.post('/ai/task-assistant', {
        taskId,
        userPrompt: prompt,
      });
      const commentRes = await api.post('/comments', {
        taskId,
        content: res.data.reply,
      });
      setTask((prev) => ({
        ...prev,
        comments: [...(prev.comments || []), commentRes.data.comment],
      }));
    } catch (err) {
      console.error(err);
      addToast('Failed to get AI assistant advice.', 'error');
    } finally {
      setAskingAiAssistant(false);
    }
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/tasks/${taskId}`);
      onTaskDeleted(taskId);
      addToast(`Deleted ${projectKey}-${task.taskNumber}.`, 'info');
      onClose();
    } catch (e) {
      console.error(e);
      addToast('Failed to delete task.', 'error');
    }
  };

  const subtasks = task?.subtasks || [];
  const completedSubtasks = subtasks.filter((s) => s.completed).length;
  const subtaskPct = subtasks.length > 0 ? Math.round((completedSubtasks / subtasks.length) * 100) : 0;
  const assignedLabelIds = new Set((task?.labels || []).map((tl) => tl.labelId || tl.label?.id));

  const blockedByList = task?.blockedBy || [];
  const blockingList = task?.blocking || [];
  const existingBlockerIds = new Set(blockedByList.map((d) => d.blockerId || d.blocker?.id));
  const availableBlockerTasks = (allProjectTasks || []).filter(
    (t) => t.id !== task?.id && !existingBlockerIds.has(t.id)
  );

  const timeLogs = task?.timeLogs || [];
  const totalLoggedMinutes = timeLogs.reduce((sum, l) => sum + (l.minutes || 0), 0);
  const timerH = String(Math.floor(timerSeconds / 3600)).padStart(2, '0');
  const timerM = String(Math.floor((timerSeconds % 3600) / 60)).padStart(2, '0');
  const timerS = String(timerSeconds % 60).padStart(2, '0');
  const estimatePct =
    task?.estimatedMinutes > 0
      ? Math.min(100, Math.round((totalLoggedMinutes / task.estimatedMinutes) * 100))
      : 0;

  return (
    <aside
      aria-label="Task Inspector"
      className="fixed inset-y-0 right-0 z-50 lg:static lg:z-auto w-full sm:w-[480px] flex-shrink-0 bg-white border-l border-border-strong flex flex-col h-full shadow-popover lg:shadow-none"
    >
      {loading && !task ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-5 h-5 text-signal animate-spin" />
        </div>
      ) : !task ? (
        <div className="p-6 text-xs text-ink-muted">Task not found.</div>
      ) : (
        <>
          {/* Drawer Header */}
          <div className="px-4 py-2.5 border-b border-hairline bg-subtle flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-mono text-xs font-semibold text-signal bg-signal-tint px-2 py-0.5 rounded border border-signal/20 tabular-nums shrink-0">
                {projectKey}-{task.taskNumber}
              </span>
              <select
                aria-label="Task column"
                value={task.columnId}
                onChange={(e) => handleUpdate('columnId', e.target.value)}
                className="bg-surface border border-hairline rounded px-2 py-1 text-xs font-semibold text-ink-primary focus:border-ink-primary outline-none truncate"
              >
                {columns.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 shrink-0 relative">
              <button
                type="button"
                onClick={handleGenerateAiBreakdown}
                disabled={generatingAiBreakdown}
                className="flex items-center gap-1.5 px-2.5 py-1 bg-surface hover:bg-canvas border border-border-strong text-ink-primary rounded text-[11px] font-semibold transition-colors disabled:opacity-50"
                title="Generate acceptance criteria & breakdown"
              >
                {generatingAiBreakdown ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Sparkles className="w-3 h-3 text-signal" />
                )}
                <span>Breakdown</span>
              </button>

              <button
                type="button"
                onClick={() => setConfirmDelete(!confirmDelete)}
                aria-label="Delete task"
                className="w-8 h-8 flex items-center justify-center text-ink-muted hover:text-signal hover:bg-signal-tint rounded transition-colors"
                title="Delete task"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>

              {confirmDelete && (
                <div className="absolute right-8 top-9 bg-white border border-border-strong rounded-md shadow-popover p-3 w-56 z-50">
                  <p className="text-xs font-semibold text-ink-primary mb-2">
                    Delete {projectKey}-{task.taskNumber}?
                  </p>
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2 py-1 rounded text-[11px] text-ink-secondary hover:bg-subtle"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleDelete}
                      className="px-2.5 py-1 rounded bg-signal hover:bg-signal-hover text-white text-[11px] font-semibold"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="Close inspector"
                className="w-8 h-8 flex items-center justify-center text-ink-muted hover:text-ink-primary hover:bg-surface rounded transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Drawer Body */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {/* Title */}
            <input
              type="text"
              aria-label="Task title"
              value={task.title}
              onChange={(e) => setTask({ ...task, title: e.target.value })}
              onBlur={(e) => handleUpdate('title', e.target.value)}
              className="w-full bg-transparent text-lg font-bold text-ink-primary border-b border-transparent hover:border-hairline focus:border-ink-primary outline-none pb-1 transition-colors"
            />

            {/* Properties Grid */}
            <div className="grid grid-cols-2 gap-3 bg-canvas border border-hairline p-3.5 rounded-md text-xs">
              <div>
                <label className="text-[11px] font-semibold text-ink-secondary flex items-center gap-1.5 mb-1">
                  <AlertCircle className="w-3 h-3 text-ink-muted" />
                  <span>Priority</span>
                </label>
                <select
                  value={task.priority}
                  onChange={(e) => handleUpdate('priority', e.target.value)}
                  className="w-full bg-surface border border-hairline rounded px-2 py-1 text-xs font-semibold text-ink-primary focus:border-ink-primary outline-none"
                >
                  <option value="URGENT">Urgent</option>
                  <option value="HIGH">High</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="LOW">Low</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-ink-secondary flex items-center gap-1.5 mb-1">
                  <Calendar className="w-3 h-3 text-ink-muted" />
                  <span>Due date</span>
                </label>
                <input
                  type="date"
                  value={task.dueDate ? task.dueDate.split('T')[0] : ''}
                  onChange={(e) => handleUpdate('dueDate', e.target.value || null)}
                  className="w-full bg-surface border border-hairline rounded px-2 py-1 text-xs font-mono text-ink-primary focus:border-ink-primary outline-none"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-ink-secondary flex items-center gap-1.5 mb-1">
                  <Layers className="w-3 h-3 text-ink-muted" />
                  <span>Cycle / Sprint</span>
                </label>
                <select
                  value={task.sprintId || ''}
                  onChange={(e) => handleUpdate('sprintId', e.target.value || null)}
                  className="w-full bg-surface border border-hairline rounded px-2 py-1 text-xs font-medium text-ink-primary focus:border-ink-primary outline-none"
                >
                  <option value="">Backlog (No cycle)</option>
                  {(sprints || []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.status})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-ink-secondary flex items-center gap-1.5 mb-1">
                  <Hash className="w-3 h-3 text-ink-muted" />
                  <span>Story points</span>
                </label>
                <div className="flex items-center gap-1">
                  {STORY_POINTS.map((pt) => (
                    <button
                      key={pt}
                      type="button"
                      onClick={() => handleUpdate('storyPoints', pt)}
                      className={`flex-1 py-1 rounded font-mono text-[11px] font-semibold border transition-colors tabular-nums ${
                        (task.storyPoints || 1) === pt
                          ? 'bg-ink-primary text-surface border-ink-primary'
                          : 'bg-surface text-ink-secondary border-hairline hover:border-border-strong'
                      }`}
                    >
                      {pt}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Labels Picker */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-ink-primary flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Labels</span>
                </span>
                <button
                  type="button"
                  onClick={() => setCreatingLabel(!creatingLabel)}
                  className="text-[11px] font-semibold text-signal hover:underline flex items-center gap-1"
                >
                  <Plus className="w-3 h-3" />
                  <span>New label</span>
                </button>
              </div>

              {creatingLabel && (
                <form onSubmit={handleCreateLabel} className="mb-2.5 p-2.5 bg-canvas border border-hairline rounded space-y-2">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={newLabelName}
                      onChange={(e) => setNewLabelName(e.target.value)}
                      placeholder="Label name..."
                      className="flex-1 bg-surface border border-hairline rounded px-2.5 py-1 text-xs outline-none focus:border-ink-primary"
                    />
                    <button
                      type="submit"
                      className="px-2.5 py-1 rounded bg-signal text-white text-xs font-semibold"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {LABEL_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setNewLabelColor(c)}
                        aria-label={`Select color ${c}`}
                        className={`w-4 h-4 rounded-full border ${
                          newLabelColor === c ? 'ring-2 ring-offset-1 ring-ink-primary' : 'border-hairline'
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                  </div>
                </form>
              )}

              <div className="flex flex-wrap gap-1.5">
                {(projectLabels || []).map((lbl) => {
                  const selected = assignedLabelIds.has(lbl.id);
                  return (
                    <button
                      key={lbl.id}
                      type="button"
                      onClick={() => handleToggleLabel(lbl.id)}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-medium border transition-colors ${
                        selected
                          ? 'bg-ink-primary text-surface border-ink-primary'
                          : 'bg-canvas text-ink-secondary border-hairline hover:border-border-strong'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: lbl.color || '#1D4ED8' }}
                      />
                      <span>{lbl.name}</span>
                    </button>
                  );
                })}
                {(!projectLabels || projectLabels.length === 0) && (
                  <span className="text-[11px] text-ink-muted">No project labels yet.</span>
                )}
              </div>
            </div>

            {/* Assignees */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-ink-primary flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Assignees ({task.assignees?.length || 0})</span>
                </span>
                <button
                  type="button"
                  onClick={handleSmartAssign}
                  disabled={smartAssigning}
                  className="text-[11px] px-2.5 py-1 bg-surface border border-border-strong hover:bg-subtle text-ink-primary rounded font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
                >
                  {smartAssigning ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Sparkles className="w-3 h-3 text-signal" />
                  )}
                  <span>AI Smart Assign</span>
                </button>
              </div>

              {smartAssignRationale && (
                <div className="mb-2.5 p-2.5 bg-emerald-50 border border-emerald-200 rounded text-[11px] text-status-done">
                  <span className="font-semibold">Recommended:</span> {smartAssignRationale.reason}
                </div>
              )}

              <div className="flex flex-wrap gap-1.5">
                {allUsers.map((u) => {
                  const isAssigned = (task.assignees || []).some((a) => a.userId === u.id);
                  return (
                    <button
                      type="button"
                      key={u.id}
                      onClick={() => handleToggleAssignee(u.id)}
                      className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] border transition-colors ${
                        isAssigned
                          ? 'bg-signal-tint border-signal/40 text-ink-primary font-semibold'
                          : 'bg-surface border-hairline text-ink-secondary hover:border-border-strong'
                      }`}
                    >
                      <img
                        src={u.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${u.name}`}
                        alt={u.name}
                        className="w-4 h-4 rounded-full object-cover"
                      />
                      <span>{u.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Subtasks Checklist */}
            <div className="border-t border-hairline pt-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-semibold text-ink-primary flex items-center gap-1.5">
                  <CheckSquare className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Subtasks</span>
                </span>
                <span className="font-mono text-[11px] text-ink-secondary tabular-nums">
                  {completedSubtasks}/{subtasks.length} ({subtaskPct}%)
                </span>
              </div>

              {subtasks.length > 0 && (
                <div className="w-full h-1 bg-subtle rounded-full overflow-hidden mb-3">
                  <div
                    className="h-full bg-status-done transition-all duration-200"
                    style={{ width: `${subtaskPct}%` }}
                  />
                </div>
              )}

              <div className="space-y-1.5 mb-2.5">
                {subtasks.map((st) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border border-hairline bg-canvas/60 group"
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleSubtask(st)}
                      className="flex items-center gap-2 text-left flex-1 min-w-0"
                    >
                      {st.completed ? (
                        <CheckSquare className="w-3.5 h-3.5 text-status-done shrink-0" />
                      ) : (
                        <Square className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                      )}
                      <span
                        className={`text-xs truncate ${
                          st.completed ? 'line-through text-ink-muted' : 'text-ink-primary font-medium'
                        }`}
                      >
                        {st.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteSubtask(st.id)}
                      aria-label={`Delete subtask ${st.title}`}
                      className="text-ink-muted hover:text-signal opacity-0 group-hover:opacity-100 focus:opacity-100 p-0.5 transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddSubtask} className="flex gap-1.5">
                <input
                  type="text"
                  value={newSubtaskTitle}
                  onChange={(e) => setNewSubtaskTitle(e.target.value)}
                  placeholder="Add a subtask..."
                  className="flex-1 bg-canvas border border-hairline rounded px-2.5 py-1.5 text-xs text-ink-primary placeholder:text-ink-muted focus:border-ink-primary focus:bg-surface outline-none"
                />
                <button
                  type="submit"
                  disabled={!newSubtaskTitle.trim() || addingSubtask}
                  className="px-2.5 py-1.5 rounded bg-subtle hover:bg-border-strong/40 border border-hairline text-xs font-semibold text-ink-primary disabled:opacity-50 transition-colors"
                >
                  Add
                </button>
              </form>
            </div>

            {/* Description */}
            <div className="border-t border-hairline pt-4">
              <label className="block text-xs font-semibold text-ink-primary mb-1.5">
                Description
              </label>
              <textarea
                rows={4}
                value={task.description || ''}
                onChange={(e) => setTask({ ...task, description: e.target.value })}
                onBlur={(e) => handleUpdate('description', e.target.value)}
                placeholder="Write specifications, acceptance criteria, or notes..."
                className="w-full bg-canvas border border-hairline rounded p-3 text-xs text-ink-primary placeholder:text-ink-muted focus:border-ink-primary focus:bg-surface outline-none leading-relaxed transition-colors"
              />
            </div>

            {/* Task Dependencies */}
            <div className="border-t border-hairline pt-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-primary flex items-center gap-1.5">
                  <GitBranch className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Dependencies</span>
                </span>
                {blockedByList.length > 0 && (
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-50 text-[#E04E2A] border border-[#E04E2A]/25 font-mono text-[10px] font-semibold">
                    <Ban className="w-2.5 h-2.5" />
                    <span>Blocked ({blockedByList.length})</span>
                  </span>
                )}
              </div>

              {blockedByList.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[10px] font-mono uppercase text-ink-muted">Blocked by</div>
                  {blockedByList.map((dep) => {
                    const b = dep.blocker;
                    return (
                      <div
                        key={dep.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border border-hairline bg-canvas text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[10px] font-semibold text-[#E04E2A] shrink-0">
                            {projectKey}-{b?.taskNumber}
                          </span>
                          <span className="truncate font-medium text-ink-primary">{b?.title}</span>
                          {b?.column?.name && (
                            <span className="font-mono text-[10px] text-ink-muted shrink-0">
                              [{b.column.name}]
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveDependency(dep.id)}
                          aria-label="Remove blocker"
                          className="text-ink-muted hover:text-[#E04E2A] p-0.5 shrink-0"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {blockingList.length > 0 && (
                <div className="space-y-1">
                  <div className="text-[10px] font-mono uppercase text-ink-muted">Blocking</div>
                  {blockingList.map((dep) => {
                    const blk = dep.blocked;
                    return (
                      <div
                        key={dep.id}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border border-hairline bg-canvas text-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[10px] font-semibold text-ink-secondary shrink-0">
                            {projectKey}-{blk?.taskNumber}
                          </span>
                          <span className="truncate text-ink-primary">{blk?.title}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveDependency(dep.id)}
                          aria-label="Remove blocking dependency"
                          className="text-ink-muted hover:text-[#E04E2A] p-0.5 shrink-0"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              <form onSubmit={handleAddBlocker} className="flex gap-1.5">
                <select
                  aria-label="Add blocker task"
                  value={selectedBlockerId}
                  onChange={(e) => setSelectedBlockerId(e.target.value)}
                  className="flex-1 bg-canvas border border-hairline rounded px-2.5 py-1.5 text-xs text-ink-primary focus:bg-white focus:border-ink-primary outline-none"
                >
                  <option value="">Select blocking task...</option>
                  {availableBlockerTasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {projectKey}-{t.taskNumber} {t.title}
                    </option>
                  ))}
                </select>
                <button
                  type="submit"
                  disabled={!selectedBlockerId || addingBlocker}
                  className="px-2.5 py-1.5 rounded bg-subtle hover:bg-border-strong/40 border border-hairline text-xs font-semibold text-ink-primary disabled:opacity-50 transition-colors"
                >
                  Add
                </button>
              </form>
            </div>

            {/* Time Tracking & Worklogs */}
            <div className="border-t border-hairline pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-primary flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-ink-muted" />
                  <span>Time Tracking</span>
                </span>
                <div className="flex items-center gap-2 text-[11px] font-mono text-ink-secondary tabular-nums">
                  <span>
                    {Math.floor(totalLoggedMinutes / 60)}h {totalLoggedMinutes % 60}m logged
                  </span>
                  <span className="text-ink-muted">/</span>
                  <input
                    type="number"
                    min="0"
                    aria-label="Estimated minutes"
                    value={task.estimatedMinutes ?? ''}
                    onChange={(e) =>
                      setTask({
                        ...task,
                        estimatedMinutes: e.target.value === '' ? null : Number(e.target.value),
                      })
                    }
                    onBlur={(e) =>
                      handleUpdate(
                        'estimatedMinutes',
                        e.target.value === '' ? null : Math.max(0, parseInt(e.target.value, 10) || 0)
                      )
                    }
                    placeholder="Est (m)"
                    className="w-16 bg-canvas border border-hairline rounded px-1.5 py-0.5 text-[11px] font-mono text-ink-primary focus:bg-white focus:border-ink-primary outline-none"
                  />
                </div>
              </div>

              {task.estimatedMinutes > 0 && (
                <div className="w-full h-1 bg-subtle rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-200 ${
                      totalLoggedMinutes > task.estimatedMinutes ? 'bg-[#E04E2A]' : 'bg-status-progress'
                    }`}
                    style={{ width: `${estimatePct}%` }}
                  />
                </div>
              )}

              {/* Live Timer */}
              <div className="flex items-center justify-between gap-2 p-2.5 rounded bg-canvas border border-hairline">
                <div className="font-mono text-sm font-bold text-ink-primary tabular-nums">
                  {timerH}:{timerM}:{timerS}
                </div>
                <div className="flex items-center gap-1.5">
                  {!timerRunning ? (
                    <button
                      type="button"
                      onClick={() => setTimerRunning(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#E04E2A] hover:bg-[#C83F1D] text-white text-[11px] font-semibold transition-colors"
                    >
                      <Play className="w-3 h-3" />
                      <span>{timerSeconds > 0 ? 'Resume' : 'Start'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setTimerRunning(false)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white border border-border-strong text-ink-primary text-[11px] font-semibold hover:bg-subtle transition-colors"
                    >
                      <Pause className="w-3 h-3" />
                      <span>Pause</span>
                    </button>
                  )}
                  {timerSeconds > 0 && (
                    <button
                      type="button"
                      disabled={submittingTimeLog}
                      onClick={handleStopAndLogTimer}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-ink-primary text-white text-[11px] font-semibold hover:bg-ink-secondary disabled:opacity-50 transition-colors"
                    >
                      <StopIcon className="w-3 h-3" />
                      <span>Stop & Log</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Manual Log Form */}
              <form onSubmit={handleManualTimeSubmit} className="flex gap-1.5">
                <input
                  type="number"
                  min="1"
                  max="10080"
                  value={logMinutes}
                  onChange={(e) => setLogMinutes(e.target.value)}
                  placeholder="Mins"
                  className="w-20 bg-canvas border border-hairline rounded px-2 py-1.5 text-xs font-mono text-ink-primary focus:bg-white focus:border-ink-primary outline-none"
                />
                <input
                  type="text"
                  value={logNote}
                  onChange={(e) => setLogNote(e.target.value)}
                  placeholder="Worklog note (optional)..."
                  className="flex-1 bg-canvas border border-hairline rounded px-2.5 py-1.5 text-xs text-ink-primary focus:bg-white focus:border-ink-primary outline-none"
                />
                <button
                  type="submit"
                  disabled={!logMinutes || submittingTimeLog}
                  className="px-2.5 py-1.5 rounded bg-subtle hover:bg-border-strong/40 border border-hairline text-xs font-semibold text-ink-primary disabled:opacity-50 transition-colors"
                >
                  Log
                </button>
              </form>

              {timeLogs.length > 0 && (
                <div className="space-y-1 max-h-36 overflow-y-auto">
                  {timeLogs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded border border-hairline bg-canvas/60 text-[11px]"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="font-mono font-semibold text-ink-primary tabular-nums">
                          {log.minutes}m
                        </span>{' '}
                        <span className="font-medium text-ink-secondary">{log.user?.name}</span>
                        {log.note && <span className="text-ink-muted"> — {log.note}</span>}
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteTimeLog(log.id)}
                        aria-label="Delete time log"
                        className="text-ink-muted hover:text-[#E04E2A] p-0.5 shrink-0"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Comments & Activity Tabs */}
            <div className="border-t border-hairline pt-4">
              <div className="flex items-center justify-between border-b border-hairline mb-3">
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveTab('comments')}
                    className={`pb-2 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors ${
                      activeTab === 'comments'
                        ? 'border-signal text-ink-primary'
                        : 'border-transparent text-ink-muted hover:text-ink-primary'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Comments ({task.comments?.length || 0})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('activity')}
                    className={`pb-2 text-xs font-semibold border-b-2 flex items-center gap-1.5 transition-colors ${
                      activeTab === 'activity'
                        ? 'border-signal text-ink-primary'
                        : 'border-transparent text-ink-muted hover:text-ink-primary'
                    }`}
                  >
                    <Activity className="w-3.5 h-3.5" />
                    <span>Activity ({task.activities?.length || 0})</span>
                  </button>
                </div>

                {activeTab === 'comments' && (
                  <button
                    type="button"
                    onClick={() => handleAskAiAssistant('Review this task and suggest next engineering steps.')}
                    disabled={askingAiAssistant}
                    className="mb-1.5 flex items-center gap-1 px-2 py-0.5 rounded bg-canvas border border-hairline hover:border-border-strong text-[11px] font-medium text-ink-secondary transition-colors disabled:opacity-50"
                  >
                    {askingAiAssistant ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Bot className="w-3 h-3 text-signal" />
                    )}
                    <span>Ask AI</span>
                  </button>
                )}
              </div>

              {activeTab === 'comments' ? (
                <div className="space-y-3">
                  <div className="space-y-2.5 max-h-60 overflow-y-auto">
                    {(task.comments || []).length === 0 ? (
                      <p className="text-xs text-ink-muted py-3 text-center">
                        No comments yet. Start the discussion below.
                      </p>
                    ) : (
                      (task.comments || []).map((c) => (
                        <div key={c.id} className="p-2.5 rounded bg-canvas border border-hairline text-xs">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-semibold text-ink-primary">{c.user?.name}</span>
                            <span className="font-mono text-[10px] text-ink-muted">
                              {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}
                            </span>
                          </div>
                          <p className="text-ink-secondary whitespace-pre-wrap leading-relaxed">{c.content}</p>
                        </div>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleAddComment} className="flex gap-2">
                    <input
                      type="text"
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      placeholder="Write a comment..."
                      className="flex-1 bg-canvas border border-hairline rounded px-3 py-2 text-xs text-ink-primary placeholder:text-ink-muted focus:border-ink-primary focus:bg-surface outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!newComment.trim() || submittingComment}
                      aria-label="Send comment"
                      className="px-3 py-2 rounded bg-ink-primary hover:bg-ink-secondary disabled:opacity-50 text-surface text-xs font-semibold flex items-center gap-1 transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {(task.activities || []).length === 0 ? (
                    <p className="text-xs text-ink-muted py-4 text-center">
                      No activity recorded yet for this task.
                    </p>
                  ) : (
                    (task.activities || []).map((act) => (
                      <div key={act.id} className="flex items-start gap-2.5 py-2 border-b border-hairline last:border-b-0 text-xs">
                        <span className="w-1.5 h-1.5 rounded-full bg-signal mt-1.5 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <div className="text-ink-primary">
                            <span className="font-semibold">{act.actor?.name || 'System'}</span>{' '}
                            <span className="text-ink-secondary">{act.details}</span>
                          </div>
                          <div className="font-mono text-[10px] text-ink-muted mt-0.5">
                            {formatDistanceToNow(new Date(act.createdAt), { addSuffix: true })}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </aside>
  );
}
