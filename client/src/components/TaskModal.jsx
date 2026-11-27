import React, { useState, useEffect } from 'react';
import { 
  X, 
  Trash2, 
  MessageSquare, 
  Send, 
  Calendar, 
  User, 
  AlertCircle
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
    e.preventDefault();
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

          <div className="flex items-center space-x-1.5">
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
            <label className="block text-xs font-bold text-slate-700 mb-2.5 flex items-center space-x-1.5">
              <User className="w-3.5 h-3.5" />
              <span>Assignees</span>
            </label>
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
            <label className="block text-xs font-bold text-slate-700 mb-2">Description</label>
            <textarea
              rows={4}
              value={task.description || ''}
              onChange={(e) => setTask({ ...task, description: e.target.value })}
              onBlur={(e) => handleUpdate('description', e.target.value)}
              placeholder="Add more details, requirements, or acceptance criteria..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:bg-white outline-none transition"
            />
          </div>

          {/* Comments & Activity Stream */}
          <div className="pt-4 border-t border-slate-200">
            <h4 className="text-xs font-bold text-slate-900 flex items-center space-x-2 mb-4">
              <MessageSquare className="w-4 h-4 text-indigo-600" />
              <span>Discussion ({task.comments?.length || 0})</span>
            </h4>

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
