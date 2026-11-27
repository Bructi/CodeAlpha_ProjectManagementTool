import React, { useState, useEffect } from 'react';
import { 
  X, 
  Trash2, 
  MessageSquare, 
  Send, 
  Calendar, 
  User, 
  AlertCircle,
  Tag,
  CheckCircle
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { format, formatDistanceToNow } from 'date-fns';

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

  // Fetch full task data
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

  // Join task room for real-time comment synchronization
  useEffect(() => {
    if (!socket || !taskId) return;

    socket.emit('join_task', { taskId });

    socket.on('comment_added', (data) => {
      if (data.taskId === taskId) {
        setTask(prev => {
          if (!prev) return prev;
          // Avoid duplicate comments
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
    e.preventDefault();
    if (!newComment.trim() || submittingComment) return;

    setSubmittingComment(true);
    try {
      const res = await api.post('/comments', {
        taskId,
        content: newComment.trim()
      });
      // Local optimistic update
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
      <div className="fixed inset-0 bg-canvas/80 backdrop-blur-sm z-50 flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-brand border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!task) return null;

  return (
    <div className="fixed inset-0 bg-canvas/80 backdrop-blur-sm z-50 flex justify-end">
      {/* Backdrop click to close */}
      <div className="flex-1" onClick={onClose} />

      {/* Slide-over Panel */}
      <div className="w-full max-w-2xl bg-surface-1 border-l border-hairline-strong h-full shadow-elevated flex flex-col animate-in slide-in-from-right duration-200">
        {/* Header */}
        <div className="p-4 border-b border-hairline flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <span className="font-mono text-xs text-brand font-medium">
              {projectKey}-{task.taskNumber}
            </span>
            <span className="text-xs text-ink-subtle">in</span>
            <select
              value={task.columnId}
              onChange={(e) => handleUpdate('columnId', e.target.value)}
              className="bg-surface-2 border border-hairline rounded px-2 py-1 text-xs text-ink focus:border-brand outline-none"
            >
              {columns.map(col => (
                <option key={col.id} value={col.id}>{col.name}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={handleDelete}
              className="p-1.5 text-ink-subtle hover:text-semantic-danger hover:bg-surface-2 rounded transition"
              title="Delete task"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-ink-subtle hover:text-ink hover:bg-surface-2 rounded transition"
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
            className="w-full bg-transparent text-lg font-semibold text-ink border-b border-transparent hover:border-hairline focus:border-brand outline-none pb-1 transition"
          />

          {/* Properties Grid */}
          <div className="grid grid-cols-2 gap-4 bg-surface-2/60 border border-hairline p-3.5 rounded-lg text-xs">
            {/* Priority */}
            <div className="flex items-center justify-between">
              <span className="text-ink-subtle flex items-center space-x-1.5">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Priority</span>
              </span>
              <select
                value={task.priority}
                onChange={(e) => handleUpdate('priority', e.target.value)}
                className="bg-surface-1 border border-hairline rounded px-2 py-1 text-ink focus:border-brand outline-none"
              >
                <option value="URGENT">Urgent</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>
            </div>

            {/* Due Date */}
            <div className="flex items-center justify-between">
              <span className="text-ink-subtle flex items-center space-x-1.5">
                <Calendar className="w-3.5 h-3.5" />
                <span>Due Date</span>
              </span>
              <input
                type="date"
                value={task.dueDate ? task.dueDate.split('T')[0] : ''}
                onChange={(e) => handleUpdate('dueDate', e.target.value)}
                className="bg-surface-1 border border-hairline rounded px-2 py-1 text-ink focus:border-brand outline-none"
              />
            </div>
          </div>

          {/* Assignees Selector */}
          <div>
            <label className="block text-xs font-medium text-ink-subtle mb-2 flex items-center space-x-1.5">
              <User className="w-3.5 h-3.5" />
              <span>Assignees</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {allUsers.map((u) => {
                const isAssigned = task.assignees?.some(a => a.userId === u.id);
                return (
                  <button
                    key={u.id}
                    onClick={() => handleToggleAssignee(u.id)}
                    className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs border transition ${
                      isAssigned 
                        ? 'border-brand bg-brand/10 text-white font-medium' 
                        : 'border-hairline bg-surface-2 text-ink-subtle hover:border-hairline-strong'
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

          {/* Description */}
          <div>
            <label className="block text-xs font-medium text-ink-subtle mb-2">Description</label>
            <textarea
              rows={4}
              value={task.description || ''}
              onChange={(e) => setTask({ ...task, description: e.target.value })}
              onBlur={(e) => handleUpdate('description', e.target.value)}
              placeholder="Add more details, acceptance criteria, or context..."
              className="w-full bg-surface-2 border border-hairline rounded-lg p-3 text-xs text-ink placeholder:text-ink-tertiary focus:border-brand outline-none transition"
            />
          </div>

          {/* Comments & Activity Stream */}
          <div className="pt-4 border-t border-hairline">
            <h4 className="text-xs font-semibold text-ink flex items-center space-x-2 mb-4">
              <MessageSquare className="w-4 h-4 text-brand" />
              <span>Activity & Comments ({task.comments?.length || 0})</span>
            </h4>

            {/* Comment List */}
            <div className="space-y-3 mb-4">
              {task.comments?.length === 0 ? (
                <div className="text-xs text-ink-tertiary py-3 text-center">
                  No comments yet. Start the conversation below.
                </div>
              ) : (
                task.comments?.map((c) => (
                  <div key={c.id} className="flex space-x-3 text-xs bg-surface-2/40 border border-hairline p-3 rounded-lg">
                    <img
                      src={c.author.avatarUrl}
                      alt={c.author.name}
                      className="w-6 h-6 rounded-full object-cover flex-shrink-0 mt-0.5"
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-ink">{c.author.name}</span>
                        <span className="text-[10px] text-ink-subtle">
                          {formatDistanceToNow(new Date(c.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                      <p className="text-ink-muted leading-relaxed whitespace-pre-wrap">{c.content}</p>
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
                placeholder="Leave a comment..."
                className="flex-1 bg-surface-2 border border-hairline rounded-lg px-3 py-2 text-xs text-ink placeholder:text-ink-tertiary focus:border-brand outline-none"
              />
              <button
                type="submit"
                disabled={submittingComment || !newComment.trim()}
                className="bg-brand hover:bg-brand-hover disabled:opacity-50 text-white px-3 py-2 rounded-lg text-xs font-medium flex items-center space-x-1.5 transition"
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
