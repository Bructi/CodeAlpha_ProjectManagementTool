import React, { useState } from 'react';
import { X, FolderPlus } from 'lucide-react';
import api from '../api/client';

export default function CreateProjectModal({ allUsers, onClose, onProjectCreated }) {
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
        .map(w => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 4);
      if (generated) setKey(generated);
    }
  };

  const toggleMember = (id) => {
    setSelectedMemberIds(prev =>
      prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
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
        memberIds: selectedMemberIds
      });
      onProjectCreated(res.data.project);
      onClose();
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white border border-hairline rounded-2xl w-full max-w-md shadow-elevated overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between bg-surface-3/50">
          <div className="flex items-center space-x-2.5">
            <div className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-100 flex items-center justify-center text-brand">
              <FolderPlus className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-ink">Create Group Project</h3>
          </div>
          <button onClick={onClose} className="text-ink-subtle hover:text-ink">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Project Name *</label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="e.g. Design System V2"
              className="w-full bg-surface-3/50 border border-hairline rounded-xl px-3.5 py-2.5 text-xs text-ink focus:border-brand focus:bg-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink mb-1.5">Project Key (Prefix for tasks) *</label>
            <input
              type="text"
              required
              maxLength={6}
              value={key}
              onChange={(e) => setKey(e.target.value.toUpperCase())}
              placeholder="e.g. DS"
              className="w-full bg-surface-3/50 border border-hairline rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-ink focus:border-brand focus:bg-white outline-none"
            />
            <span className="text-[10px] text-ink-subtle mt-1 block">
              Task tags will look like: #{key || 'KEY'}-1, #{key || 'KEY'}-2
            </span>
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-subtle mb-1.5">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Project goals and scope..."
              className="w-full bg-surface-3/50 border border-hairline rounded-xl px-3.5 py-2 text-xs text-ink focus:border-brand focus:bg-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-subtle mb-1.5">Invite Team Collaborators</label>
            <div className="space-y-1.5 max-h-40 overflow-y-auto border border-hairline bg-surface-3/30 p-2 rounded-xl">
              {allUsers.map((u) => (
                <label
                  key={u.id}
                  className="flex items-center space-x-2.5 p-2 rounded-lg hover:bg-white cursor-pointer transition text-xs"
                >
                  <input
                    type="checkbox"
                    checked={selectedMemberIds.includes(u.id)}
                    onChange={() => toggleMember(u.id)}
                    className="rounded border-hairline accent-brand w-3.5 h-3.5"
                  />
                  <img
                    src={u.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${u.name}`}
                    alt={u.name}
                    className="w-5 h-5 rounded-full object-cover"
                  />
                  <span className="text-ink font-semibold">{u.name}</span>
                  <span className="text-[10px] text-ink-subtle ml-auto">{u.email}</span>
                </label>
              ))}
            </div>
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
              disabled={submitting || !name.trim() || !key.trim()}
              className="bg-brand hover:bg-brand-hover disabled:opacity-50 text-white px-5 py-2 rounded-xl text-xs font-semibold transition shadow-sm"
            >
              Create Project
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
