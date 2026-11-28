import React, { useState } from 'react';
import { X, FolderPlus } from 'lucide-react';
import api from '../api/client';
import { useToast } from '../context/ToastContext';

export default function CreateProjectModal({ allUsers, onClose, onProjectCreated }) {
  const { addToast } = useToast();
  const [name, setName] = useState('');
  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const handleNameChange = (val) => {
    setName(val);
    if (!key || key.length <= 4) {
      const generated = val
        .split(' ')
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 4);
      if (generated) setKey(generated);
    }
  };

  const toggleMember = (id) => {
    setSelectedMemberIds((prev) =>
      prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !key.trim() || submitting) return;

    setSubmitting(true);
    try {
      const res = await api.post('/projects', {
        name: name.trim(),
        key: key.trim().toUpperCase(),
        description: description.trim(),
        memberIds: selectedMemberIds,
      });
      onProjectCreated(res.data.project);
      addToast(`Project "${res.data.project.name}" created.`, 'success');
      onClose();
    } catch (e) {
      console.error(e);
      addToast(e.response?.data?.error || 'Failed to create project.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-ink-primary/45 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
      <div className="bg-surface border border-border-strong rounded-md w-full max-w-md shadow-popover overflow-hidden">
        <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between bg-subtle">
          <div className="flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-signal" />
            <h3 className="text-sm font-semibold text-ink-primary">Create Project</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-ink-muted hover:text-ink-primary p-1 rounded"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink-primary mb-1.5">Project name *</label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Core Platform V2"
              className="w-full bg-canvas border border-hairline rounded px-3 py-2 text-xs text-ink-primary focus:border-ink-primary focus:bg-surface outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-primary mb-1.5">Project key *</label>
            <input
              type="text"
              required
              maxLength={6}
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase())}
              placeholder="e.g. CORE"
              className="w-full bg-canvas border border-hairline rounded px-3 py-2 text-xs font-mono font-semibold text-ink-primary focus:border-ink-primary focus:bg-surface outline-none"
            />
            <span className="font-mono text-[10px] text-ink-muted mt-1 block">
              Task identifiers: {key || 'KEY'}-1, {key || 'KEY'}-2
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Project goals and scope..."
              className="w-full bg-canvas border border-hairline rounded px-3 py-2 text-xs text-ink-primary focus:border-ink-primary focus:bg-surface outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-ink-secondary mb-1.5">Team collaborators</label>
            <div className="space-y-1 max-h-40 overflow-y-auto border border-hairline bg-canvas p-1.5 rounded">
              {allUsers.map((u) => (
                <label
                  key={u.id}
                  className="flex items-center gap-2.5 p-1.5 rounded hover:bg-surface cursor-pointer transition-colors text-xs"
                >
                  <input
                    type="checkbox"
                    checked={selectedMemberIds.includes(u.id)}
                    onChange={() => toggleMember(u.id)}
                    className="rounded border-border-strong accent-signal w-3.5 h-3.5"
                  />
                  <img
                    src={u.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${u.name}`}
                    alt={u.name}
                    className="w-5 h-5 rounded-full object-cover"
                  />
                  <span className="text-ink-primary font-medium">{u.name}</span>
                  <span className="font-mono text-[10px] text-ink-muted ml-auto truncate">{u.email}</span>
                </label>
              ))}
            </div>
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
              disabled={submitting || !name.trim() || !key.trim()}
              className="bg-signal hover:bg-signal-hover disabled:opacity-50 text-white px-4 py-2 rounded text-xs font-semibold transition-colors"
            >
              {submitting ? 'Creating...' : 'Create project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
