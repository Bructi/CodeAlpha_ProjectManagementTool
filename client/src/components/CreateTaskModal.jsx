import React, { useState } from 'react';
import { X } from 'lucide-react';
import api from '../api/client';

export default function CreateTaskModal({ 
  projectId, 
  columnId, 
  columns, 
  allUsers, 
  onClose, 
  onTaskCreated 
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedColumnId, setSelectedColumnId] = useState(columnId || columns[0]?.id || '');
  const [priority, setPriority] = useState('MEDIUM');
  const [dueDate, setDueDate] = useState('');
  const [assigneeIds, setAssigneeIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || submitting) return;

    setSubmitting(true);
    try {
      const res = await api.post('/tasks', {
        projectId,
        columnId: selectedColumnId,
        title: title.trim(),
        description: description.trim(),
        priority,
        dueDate: dueDate || null,
        assigneeIds
      });
      onTaskCreated(res.data.task, selectedColumnId);
      onClose();
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAssignee = (userId) => {
    setAssigneeIds(prev => 
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white border border-hairline rounded-2xl w-full max-w-lg shadow-elevated overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between bg-surface-3/50">
          <h3 className="text-sm font-bold text-ink">Create New Task</h3>
          <button onClick={onClose} className="text-ink-subtle hover:text-ink">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Task Title *</label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Redesign navigation dropdown with spring animation"
              className="w-full bg-surface-3/50 border border-hairline rounded-xl px-3.5 py-2.5 text-xs text-ink focus:border-brand focus:bg-white outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-ink-subtle mb-1.5">Workflow Column</label>
              <select
                value={selectedColumnId}
                onChange={(e) => setSelectedColumnId(e.target.value)}
                className="w-full bg-surface-3/50 border border-hairline rounded-xl px-3 py-2 text-xs font-medium text-ink focus:border-brand focus:bg-white outline-none"
              >
                {columns.map(col => (
                  <option key={col.id} value={col.id}>{col.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-ink-subtle mb-1.5">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full bg-surface-3/50 border border-hairline rounded-xl px-3 py-2 text-xs font-semibold text-ink focus:border-brand focus:bg-white outline-none"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-subtle mb-1.5">Due Date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full bg-surface-3/50 border border-hairline rounded-xl px-3 py-2 text-xs text-ink focus:border-brand focus:bg-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-subtle mb-1.5">Assignees</label>
            <div className="flex flex-wrap gap-2">
              {allUsers.map((u) => {
                const selected = assigneeIds.includes(u.id);
                return (
                  <button
                    type="button"
                    key={u.id}
                    onClick={() => toggleAssignee(u.id)}
                    className={`flex items-center space-x-1.5 px-3 py-1 rounded-full text-xs border transition ${
                      selected 
                        ? 'border-brand bg-indigo-50 text-brand font-semibold shadow-xs' 
                        : 'border-hairline bg-white text-ink-subtle hover:border-hairline-strong'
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

          <div>
            <label className="block text-xs font-semibold text-ink-subtle mb-1.5">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Context, details, or checklist..."
              className="w-full bg-surface-3/50 border border-hairline rounded-xl px-3 py-2.5 text-xs text-ink focus:border-brand focus:bg-white outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end space-x-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-medium text-ink-subtle hover:text-ink hover:bg-surface-3 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !title.trim()}
              className="bg-brand hover:bg-brand-hover disabled:opacity-50 text-white px-5 py-2 rounded-xl text-xs font-semibold transition shadow-sm"
            >
              Create Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
