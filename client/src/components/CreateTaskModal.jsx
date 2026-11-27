import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';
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
    <div className="fixed inset-0 bg-canvas/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-surface-2 border border-hairline-strong rounded-xl w-full max-w-lg shadow-elevated overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
          <h3 className="text-sm font-semibold text-ink">Create New Task</h3>
          <button onClick={onClose} className="text-ink-subtle hover:text-ink">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-ink-subtle mb-1">Title *</label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Implement user profile avatar upload"
              className="w-full bg-surface-1 border border-hairline rounded-md px-3 py-2 text-xs text-ink focus:border-brand outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink-subtle mb-1">Workflow Status</label>
              <select
                value={selectedColumnId}
                onChange={(e) => setSelectedColumnId(e.target.value)}
                className="w-full bg-surface-1 border border-hairline rounded-md px-3 py-2 text-xs text-ink focus:border-brand outline-none"
              >
                {columns.map(col => (
                  <option key={col.id} value={col.id}>{col.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-subtle mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full bg-surface-1 border border-hairline rounded-md px-3 py-2 text-xs text-ink focus:border-brand outline-none"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-subtle mb-1">Due Date</label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full bg-surface-1 border border-hairline rounded-md px-3 py-2 text-xs text-ink focus:border-brand outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-subtle mb-1">Assignees</label>
            <div className="flex flex-wrap gap-1.5">
              {allUsers.map((u) => {
                const selected = assigneeIds.includes(u.id);
                return (
                  <button
                    type="button"
                    key={u.id}
                    onClick={() => toggleAssignee(u.id)}
                    className={`flex items-center space-x-1.5 px-2.5 py-1 rounded-full text-xs border transition ${
                      selected 
                        ? 'border-brand bg-brand/10 text-white font-medium' 
                        : 'border-hairline bg-surface-1 text-ink-subtle hover:border-hairline-strong'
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
            <label className="block text-xs font-medium text-ink-subtle mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief summary of requirements..."
              className="w-full bg-surface-1 border border-hairline rounded-md px-3 py-2 text-xs text-ink focus:border-brand outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-md text-xs text-ink-subtle hover:text-ink hover:bg-surface-3 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !title.trim()}
              className="bg-brand hover:bg-brand-hover disabled:opacity-50 text-white px-4 py-1.5 rounded-md text-xs font-medium transition"
            >
              Create Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
