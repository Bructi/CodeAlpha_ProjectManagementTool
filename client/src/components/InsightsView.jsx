import React, { useState, useEffect, useMemo } from 'react';
import { CheckCircle2, Clock, AlertTriangle, Layers, Activity, Plus, Tag, Trash2 } from 'lucide-react';
import api from '../api/client';
import { useSocket } from '../context/SocketContext';
import { useToast } from '../context/ToastContext';
import { formatDistanceToNow } from 'date-fns';

export default function InsightsView({
  projectId,
  projectKey,
  columns,
  allTasks,
  sprints,
  labels,
  onSprintCreated,
  onSprintUpdated,
  onLabelCreated,
  onLabelDeleted,
  onTaskClick,
}) {
  const { socket } = useSocket();
  const { addToast } = useToast();
  const [activities, setActivities] = useState([]);
  const [loadingActivity, setLoadingActivity] = useState(true);

  // New Sprint form
  const [showSprintForm, setShowSprintForm] = useState(false);
  const [sprintName, setSprintName] = useState('');
  const [sprintGoal, setSprintGoal] = useState('');
  const [sprintStatus, setSprintStatus] = useState('PLANNED');

  // New Label form
  const [labelName, setLabelName] = useState('');
  const [labelColor, setLabelColor] = useState('#1D4ED8');

  useEffect(() => {
    if (!projectId) return;
    setLoadingActivity(true);
    api
      .get(`/projects/${projectId}/activity?limit=30`)
      .then((res) => setActivities(res.data.activities || []))
      .catch((e) => console.error(e))
      .finally(() => setLoadingActivity(false));
  }, [projectId]);

  useEffect(() => {
    if (!socket || !projectId) return;
    const handleActivity = (act) => {
      if (act?.projectId === projectId) {
        setActivities((prev) => {
          if (prev.some((a) => a.id === act.id)) return prev;
          return [act, ...prev].slice(0, 30);
        });
      }
    };
    socket.on('activity_logged', handleActivity);
    return () => socket.off('activity_logged', handleActivity);
  }, [socket, projectId]);

  const stats = useMemo(() => {
    const doneColIds = new Set(columns.filter((c) => c.name.toLowerCase() === 'done').map((c) => c.id));
    const totalTasks = allTasks.length;
    const doneTasks = allTasks.filter((t) => doneColIds.has(t.columnId)).length;
    const totalPoints = allTasks.reduce((sum, t) => sum + (t.storyPoints || 1), 0);
    const donePoints = allTasks
      .filter((t) => doneColIds.has(t.columnId))
      .reduce((sum, t) => sum + (t.storyPoints || 1), 0);
    const urgentCount = allTasks.filter((t) => t.priority === 'URGENT' && !doneColIds.has(t.columnId)).length;
    return { totalTasks, doneTasks, totalPoints, donePoints, urgentCount };
  }, [columns, allTasks]);

  const handleCreateSprint = async (e) => {
    e.preventDefault();
    if (!sprintName.trim()) return;
    try {
      const res = await api.post('/sprints', {
        projectId,
        name: sprintName.trim(),
        goal: sprintGoal.trim() || null,
        status: sprintStatus,
      });
      onSprintCreated(res.data.sprint);
      setSprintName('');
      setSprintGoal('');
      setShowSprintForm(false);
      addToast(`Created cycle "${res.data.sprint.name}".`, 'success');
    } catch (err) {
      console.error(err);
      addToast('Failed to create cycle.', 'error');
    }
  };

  const handleCycleStatusChange = async (sprint, nextStatus) => {
    try {
      const res = await api.patch(`/sprints/${sprint.id}`, { status: nextStatus });
      onSprintUpdated(res.data.sprint);
      addToast(`Cycle "${sprint.name}" marked ${nextStatus}.`, 'info');
    } catch (err) {
      console.error(err);
      addToast('Failed to update cycle status.', 'error');
    }
  };

  const handleCreateLabel = async (e) => {
    e.preventDefault();
    if (!labelName.trim()) return;
    try {
      const res = await api.post(`/projects/${projectId}/labels`, {
        name: labelName.trim(),
        color: labelColor,
      });
      onLabelCreated(res.data.label);
      setLabelName('');
      addToast(`Label "${res.data.label.name}" created.`, 'success');
    } catch (err) {
      console.error(err);
      addToast(err.response?.data?.error || 'Failed to create label.', 'error');
    }
  };

  const handleDeleteLabel = async (labelId) => {
    try {
      await api.delete(`/projects/${projectId}/labels/${labelId}`);
      onLabelDeleted(labelId);
    } catch (err) {
      console.error(err);
      addToast('Failed to delete label.', 'error');
    }
  };

  return (
    <div className="flex-1 p-5 lg:p-6 overflow-y-auto">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Top Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface border border-hairline rounded-md p-4 shadow-sheet">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Task Completion</span>
              <CheckCircle2 className="w-4 h-4 text-status-done" />
            </div>
            <div className="font-mono text-2xl font-bold text-ink-primary tabular-nums">
              {stats.doneTasks} / {stats.totalTasks}
            </div>
            <div className="text-[11px] text-ink-muted mt-1">Completed tasks across columns</div>
          </div>

          <div className="bg-surface border border-hairline rounded-md p-4 shadow-sheet">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Story Point Velocity</span>
              <Layers className="w-4 h-4 text-status-progress" />
            </div>
            <div className="font-mono text-2xl font-bold text-ink-primary tabular-nums">
              {stats.donePoints} / {stats.totalPoints} pt
            </div>
            <div className="text-[11px] text-ink-muted mt-1">
              {stats.totalPoints > 0 ? Math.round((stats.donePoints / stats.totalPoints) * 100) : 0}% of scope delivered
            </div>
          </div>

          <div className="bg-surface border border-hairline rounded-md p-4 shadow-sheet">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Active Cycles</span>
              <Clock className="w-4 h-4 text-ink-secondary" />
            </div>
            <div className="font-mono text-2xl font-bold text-ink-primary tabular-nums">
              {(sprints || []).filter((s) => s.status === 'ACTIVE').length}
            </div>
            <div className="text-[11px] text-ink-muted mt-1">{(sprints || []).length} total cycles</div>
          </div>

          <div className="bg-surface border border-hairline rounded-md p-4 shadow-sheet">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-ink-secondary">Open Urgent</span>
              <AlertTriangle className="w-4 h-4 text-signal" />
            </div>
            <div className="font-mono text-2xl font-bold text-signal tabular-nums">
              {stats.urgentCount}
            </div>
            <div className="text-[11px] text-ink-muted mt-1">Requires immediate attention</div>
          </div>
        </div>

        {/* Middle Grid: Column Distribution & Sprints */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Column Distribution */}
          <div className="bg-surface border border-hairline rounded-md p-5 shadow-sheet">
            <h3 className="text-xs font-bold text-ink-primary mb-4">Workflow Column Distribution</h3>
            <div className="space-y-3">
              {columns.map((col) => {
                const count = col.tasks?.length || 0;
                const pct = stats.totalTasks > 0 ? Math.round((count / stats.totalTasks) * 100) : 0;
                return (
                  <div key={col.id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-ink-primary">{col.name}</span>
                      <span className="font-mono text-ink-secondary tabular-nums">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-subtle rounded-full overflow-hidden">
                      <div
                        className="h-full bg-ink-primary transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sprint / Cycle Management */}
          <div className="bg-surface border border-hairline rounded-md p-5 shadow-sheet">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xs font-bold text-ink-primary">Cycles / Sprints</h3>
              <button
                type="button"
                onClick={() => setShowSprintForm(!showSprintForm)}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-canvas hover:bg-subtle border border-hairline text-xs font-semibold text-ink-primary transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>New cycle</span>
              </button>
            </div>

            {showSprintForm && (
              <form onSubmit={handleCreateSprint} className="mb-4 p-3 bg-canvas border border-hairline rounded space-y-2.5">
                <input
                  type="text"
                  required
                  value={sprintName}
                  onChange={(e) => setSprintName(e.target.value)}
                  placeholder="Cycle 16 — Performance"
                  className="w-full bg-surface border border-hairline rounded px-2.5 py-1.5 text-xs outline-none focus:border-ink-primary"
                />
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={sprintGoal}
                    onChange={(e) => setSprintGoal(e.target.value)}
                    placeholder="Optional cycle goal..."
                    className="flex-1 bg-surface border border-hairline rounded px-2.5 py-1.5 text-xs outline-none focus:border-ink-primary"
                  />
                  <select
                    value={sprintStatus}
                    onChange={(e) => setSprintStatus(e.target.value)}
                    className="bg-surface border border-hairline rounded px-2 py-1.5 text-xs font-medium outline-none"
                  >
                    <option value="PLANNED">PLANNED</option>
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="COMPLETED">COMPLETED</option>
                  </select>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowSprintForm(false)}
                    className="px-2.5 py-1 text-xs text-ink-secondary hover:bg-subtle rounded"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1 bg-signal text-white text-xs font-semibold rounded"
                  >
                    Create
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-hairline border border-hairline rounded">
              {(sprints || []).length === 0 ? (
                <div className="p-4 text-center text-xs text-ink-muted">No cycles created yet.</div>
              ) : (
                (sprints || []).map((s) => (
                  <div key={s.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <div className="font-semibold text-ink-primary truncate">{s.name}</div>
                      {s.goal && <div className="text-[11px] text-ink-muted truncate">{s.goal}</div>}
                    </div>
                    <select
                      aria-label={`Status for ${s.name}`}
                      value={s.status}
                      onChange={(e) => handleCycleStatusChange(s, e.target.value)}
                      className={`font-mono text-[10px] font-semibold px-2 py-1 rounded border outline-none ${
                        s.status === 'ACTIVE'
                          ? 'bg-signal-tint text-signal border-signal/30'
                          : s.status === 'COMPLETED'
                          ? 'bg-emerald-50 text-status-done border-emerald-200'
                          : 'bg-subtle text-ink-secondary border-hairline'
                      }`}
                    >
                      <option value="PLANNED">PLANNED</option>
                      <option value="ACTIVE">ACTIVE</option>
                      <option value="COMPLETED">COMPLETED</option>
                    </select>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Bottom Grid: Project Labels & Live Activity Feed */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Labels Manager */}
          <div className="bg-surface border border-hairline rounded-md p-5 shadow-sheet">
            <h3 className="text-xs font-bold text-ink-primary mb-3 flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-ink-muted" />
              <span>Project Labels</span>
            </h3>
            <form onSubmit={handleCreateLabel} className="flex gap-1.5 mb-3">
              <input
                type="color"
                value={labelColor}
                onChange={(e) => setLabelColor(e.target.value)}
                aria-label="Label color"
                className="w-8 h-8 rounded border border-hairline bg-surface cursor-pointer p-0.5"
              />
              <input
                type="text"
                value={labelName}
                onChange={(e) => setLabelName(e.target.value)}
                placeholder="New label..."
                className="flex-1 bg-canvas border border-hairline rounded px-2.5 py-1 text-xs outline-none focus:border-ink-primary"
              />
              <button
                type="submit"
                disabled={!labelName.trim()}
                className="px-2.5 py-1 rounded bg-ink-primary text-surface text-xs font-semibold disabled:opacity-50"
              >
                Add
              </button>
            </form>
            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {(labels || []).map((lbl) => (
                <div
                  key={lbl.id}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded border border-hairline bg-canvas text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: lbl.color }} />
                    <span className="font-medium text-ink-primary">{lbl.name}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteLabel(lbl.id)}
                    aria-label={`Delete label ${lbl.name}`}
                    className="text-ink-muted hover:text-signal p-1"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Live Project Activity Feed */}
          <div className="lg:col-span-2 bg-surface border border-hairline rounded-md p-5 shadow-sheet">
            <h3 className="text-xs font-bold text-ink-primary mb-3 flex items-center gap-1.5">
              <Activity className="w-3.5 h-3.5 text-signal" />
              <span>Project Activity Feed</span>
            </h3>
            {loadingActivity ? (
              <div className="py-10 text-center text-xs text-ink-muted">Loading activity...</div>
            ) : activities.length === 0 ? (
              <div className="py-10 text-center text-xs text-ink-muted">No project activity logged yet.</div>
            ) : (
              <div className="divide-y divide-hairline max-h-72 overflow-y-auto">
                {activities.map((act) => (
                  <div key={act.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <img
                        src={
                          act.actor?.avatarUrl ||
                          `https://api.dicebear.com/7.x/initials/svg?seed=${act.actor?.name || 'U'}`
                        }
                        alt={act.actor?.name || 'User'}
                        className="w-5 h-5 rounded-full border border-hairline object-cover mt-0.5 shrink-0"
                      />
                      <div className="min-w-0">
                        <span className="font-semibold text-ink-primary">{act.actor?.name}</span>{' '}
                        <span className="text-ink-secondary">{act.details}</span>
                        {act.task && (
                          <button
                            type="button"
                            onClick={() => onTaskClick(act.task)}
                            className="ml-1.5 font-mono text-[11px] font-semibold text-signal hover:underline"
                          >
                            {projectKey}-{act.task.taskNumber}
                          </button>
                        )}
                      </div>
                    </div>
                    <span className="font-mono text-[10px] text-ink-muted shrink-0">
                      {formatDistanceToNow(new Date(act.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
