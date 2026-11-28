import React, { useState } from 'react';
import { X } from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';

const STORY_POINTS = [1, 2, 3, 5, 8, 13];

export default function CreateTaskModal({
  projectId,
  columnId,
  columns,
  sprints,
  projectLabels,
  allUsers,
  onClose,
  onTaskCreated,
}) {
  const { addToast } = useToast();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [selectedColumnId, setSelectedColumnId] = useState(columnId || columns[0]?.id || '');
  const [priority, setPriority] = useState('MEDIUM');
  const [storyPoints, setStoryPoints] = useState(2);
  const [sprintId, setSprintId] = useState(
    (sprints || []).find((s) => s.status === 'ACTIVE')?.id || ''
  );
  const [dueDate, setDueDate] = useState('');
  const [assigneeIds, setAssigneeIds] = useState([]);
  const [labelIds, setLabelIds] = useState([]);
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
        storyPoints,
        sprintId: sprintId || null,
        dueDate: dueDate || null,
        assigneeIds,
        labelIds,
      });
      onTaskCreated(res.data.task, selectedColumnId);
      addToast('Task created.', 'success');
      onClose();
    } catch (e) {
      console.error(e);
      addToast('Failed to create task.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const toggleAssignee = (userId) => {
    setAssigneeIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const toggleLabel = (labelId) => {
    setLabelIds((prev) =>
      prev.includes(labelId) ? prev.filter((id) => id !== labelId) : [...prev, labelId]
    );
  };

  return (
    <div className="fixed inset-0 bg-ink-primary/45 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
      <div className="bg-surface border border-border-strong rounded-md w-full max-w-lg shadow-popover overflow-hidden">
        <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between bg-subtle">
          <h3 className="text-sm font-semibold text-ink-primary">Create Task</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-ink-muted hover:text-ink-primary p-1 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
          <div>
            <label htmlFor="create-task-title" className="block text-xs font-semibold text-ink-primary mb-1.5">
              Task title *
            </label>
            <input
              id="create-task-title"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Implement keyboard navigation for matrix view"
              className="w-full bg-canvas border border-hairline rounded px-3 py-2 text-xs text-ink-primary focus:border-ink-primary focus:bg-surface outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Column</label>
              <select
                value={selectedColumnId}
                onChange={(e) => setSelectedColumnId(e.target.value)}
                className="w-full bg-canvas border border-hairline rounded px-2.5 py-2 text-xs font-semibold text-ink-primary focus:border-ink-primary outline-none"
              >
                {columns.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                className="w-full bg-canvas border border-hairline rounded px-2.5 py-2 text-xs font-semibold text-ink-primary focus:border-ink-primary outline-none"
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Cycle / Sprint</label>
              <select
                value={sprintId}
                onChange={(e) => setSprintId(e.target.value)}
                className="w-full bg-canvas border border-hairline rounded px-2.5 py-2 text-xs font-medium text-ink-primary focus:border-ink-primary outline-none"
              >
                <option value="">Backlog (None)</option>
                {(sprints || []).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1">Due date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full bg-canvas border border-hairline rounded px-2.5 py-2 text-xs font-mono text-ink-primary focus:border-ink-primary outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">Story points</label>
            <div className="flex gap-1.5">
              {STORY_POINTS.map((pt) => (
                <button
                  key={pt}
                  type="button"
                  onClick={() => setStoryPoints(pt)}
                  className={`flex-1 py-1.5 rounded font-mono text-xs font-semibold border transition-colors tabular-nums ${
                    storyPoints === pt
                      ? 'bg-ink-primary text-surface border-ink-primary'
                      : 'bg-canvas text-ink-secondary border-hairline hover:border-border-strong'
                  }`}
                >
                  {pt}
                </button>
              ))}
            </div>
          </div>

          {projectLabels && projectLabels.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-ink-secondary mb-1.5">Labels</label>
              <div className="flex flex-wrap gap-1.5">
                {projectLabels.map((lbl) => {
                  const selected = labelIds.includes(lbl.id);
                  return (
                    <button
                      type="button"
                      key={lbl.id}
                      onClick={() => toggleLabel(lbl.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium border transition-colors ${
                        selected
                          ? 'bg-ink-primary text-surface border-ink-primary'
                          : 'bg-canvas text-ink-secondary border-hairline hover:border-border-strong'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: lbl.color }}
                      />
                      <span>{lbl.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">Assignees</label>
            <div className="flex flex-wrap gap-1.5">
              {allUsers.map((u) => {
                const selected = assigneeIds.includes(u.id);
                return (
                  <button
                    type="button"
                    key={u.id}
                    onClick={() => toggleAssignee(u.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] border transition-colors ${
                      selected
                        ? 'border-signal/40 bg-signal-tint text-ink-primary font-semibold'
                        : 'border-hairline bg-surface text-ink-secondary hover:border-border-strong'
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
            <label className="block text-xs font-medium text-ink-secondary mb-1">Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Context, acceptance criteria, or notes..."
              className="w-full bg-canvas border border-hairline rounded px-3 py-2 text-xs text-ink-primary focus:border-ink-primary focus:bg-surface outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 rounded text-xs font-medium text-ink-secondary hover:bg-subtle transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !title.trim()}
              className="bg-signal hover:bg-signal-hover disabled:opacity-50 text-white px-4 py-2 rounded text-xs font-semibold transition-colors"
            >
              {submitting ? 'Creating...' : 'Create task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
