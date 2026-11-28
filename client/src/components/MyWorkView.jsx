import React, { useState, useEffect, useMemo } from 'react';
import {
  AlertTriangle,
  Flame,
  Clock,
  Calendar,
  CheckCircle2,
  Ban,
  RefreshCw,
  Loader2,
  ArrowUpRight,
  Inbox,
} from 'lucide-react';
import { format } from 'date-fns';
import api from '../api/client';
import { useToast } from '../context/ToastContext';

const priorityStyles = {
  URGENT: { label: 'Urgent', dot: 'bg-[#E04E2A]', text: 'text-[#E04E2A]' },
  HIGH: { label: 'High', dot: 'bg-status-warn', text: 'text-status-warn' },
  MEDIUM: { label: 'Medium', dot: 'bg-status-progress', text: 'text-status-progress' },
  LOW: { label: 'Low', dot: 'bg-ink-muted', text: 'text-ink-secondary' },
};

function formatDuration(minutes) {
  if (!minutes || minutes <= 0) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export default function MyWorkView({ onOpenTaskInProject, onTaskMoved }) {
  const { addToast } = useToast();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [movingTaskId, setMovingTaskId] = useState(null);
  const [showCompleted, setShowCompleted] = useState(false);

  const fetchMyWork = async () => {
    setLoading(true);
    try {
      const res = await api.get('/tasks/my-work');
      setTasks(res.data.tasks || []);
    } catch (err) {
      console.error(err);
      addToast('Failed to load your assigned tasks.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMyWork();
  }, []);

  const handleQuickMove = async (task, targetColumnId) => {
    if (!targetColumnId || targetColumnId === task.columnId) return;
    setMovingTaskId(task.id);
    try {
      await api.post('/tasks/move', {
        taskId: task.id,
        sourceColumnId: task.columnId,
        targetColumnId,
        newOrder: 0,
      });
      const targetCol = (task.project?.columns || []).find((c) => c.id === targetColumnId);
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id
            ? { ...t, columnId: targetColumnId, column: targetCol || t.column }
            : t
        )
      );
      if (onTaskMoved) onTaskMoved(task.id, targetColumnId, task.projectId);
      addToast(`Moved ${task.project?.key || 'PRJ'}-${task.taskNumber} to ${targetCol?.name || 'column'}.`, 'success');
    } catch (err) {
      console.error(err);
      addToast('Failed to move task.', 'error');
    } finally {
      setMovingTaskId(null);
    }
  };

  const sections = useMemo(() => {
    const now = new Date();
    const overdue = [];
    const urgentHigh = [];
    const inProgress = [];
    const upcoming = [];
    const completed = [];

    for (const t of tasks) {
      const colName = (t.column?.name || '').toLowerCase();
      const isDone = colName === 'done' || colName === 'completed';

      if (isDone) {
        completed.push(t);
        continue;
      }

      const isOverdue = t.dueDate && new Date(t.dueDate) < now;
      if (isOverdue) {
        overdue.push(t);
      } else if (t.priority === 'URGENT' || t.priority === 'HIGH') {
        urgentHigh.push(t);
      } else if (colName.includes('progress') || colName.includes('review')) {
        inProgress.push(t);
      } else {
        upcoming.push(t);
      }
    }

    return [
      {
        id: 'overdue',
        title: 'Overdue',
        icon: AlertTriangle,
        accent: 'text-[#E04E2A]',
        items: overdue,
      },
      {
        id: 'urgent-high',
        title: 'Urgent & High Priority',
        icon: Flame,
        accent: 'text-status-warn',
        items: urgentHigh,
      },
      {
        id: 'in-progress',
        title: 'In Progress',
        icon: Clock,
        accent: 'text-status-progress',
        items: inProgress,
      },
      {
        id: 'upcoming',
        title: 'Upcoming',
        icon: Calendar,
        accent: 'text-ink-secondary',
        items: upcoming,
      },
    ];
  }, [tasks]);

  const completedTasks = useMemo(
    () =>
      tasks.filter((t) => {
        const colName = (t.column?.name || '').toLowerCase();
        return colName === 'done' || colName === 'completed';
      }),
    [tasks]
  );

  if (loading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-[#E04E2A] animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 p-5 lg:p-6 overflow-y-auto">
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-ink-primary tracking-tight">My Work</h2>
            <p className="text-xs text-ink-secondary">
              Cross-project personal focus across all workspaces ({tasks.length - completedTasks.length} active,{' '}
              {completedTasks.length} completed)
            </p>
          </div>
          <div className="flex items-center gap-2">
            {completedTasks.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCompleted((v) => !v)}
                className="px-2.5 py-1.5 rounded bg-white border border-hairline hover:border-border-strong text-xs font-medium text-ink-secondary transition-colors"
              >
                {showCompleted ? 'Hide Completed' : `Show Completed (${completedTasks.length})`}
              </button>
            )}
            <button
              type="button"
              onClick={fetchMyWork}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-white border border-hairline hover:border-border-strong text-xs font-semibold text-ink-primary transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5 text-ink-muted" />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {tasks.length === 0 ? (
          <div className="bg-white border border-hairline rounded-md py-16 px-4 text-center shadow-sheet">
            <Inbox className="w-8 h-8 text-ink-muted mx-auto mb-2" />
            <p className="text-sm font-semibold text-ink-primary">No tasks assigned to you yet.</p>
            <p className="text-xs text-ink-muted mt-1">
              Tasks assigned to your account across any project will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {sections.map((section) => {
              if (section.items.length === 0) return null;
              const Icon = section.icon;
              return (
                <div
                  key={section.id}
                  className="bg-white border border-hairline rounded-md overflow-hidden shadow-sheet"
                >
                  <div className="px-4 py-2.5 bg-subtle border-b border-hairline flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Icon className={`w-3.5 h-3.5 ${section.accent}`} />
                      <h3 className="text-xs font-semibold text-ink-primary">{section.title}</h3>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-ink-muted tabular-nums">
                      {section.items.length}
                    </span>
                  </div>
                  <div className="divide-y divide-hairline">
                    {section.items.map((task) => {
                      const p = priorityStyles[task.priority] || priorityStyles.MEDIUM;
                      const totalMinutes = (task.timeLogs || []).reduce((sum, l) => sum + (l.minutes || 0), 0);
                      const durationLabel = formatDuration(totalMinutes);
                      const blockersCount = task.blockedBy?.length || 0;
                      const projectColumns = task.project?.columns || [];

                      return (
                        <div
                          key={task.id}
                          className="px-4 py-2.5 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 hover:bg-canvas transition-colors text-xs"
                        >
                          <button
                            type="button"
                            onClick={() => onOpenTaskInProject(task.projectId, task.id)}
                            className="flex items-center gap-2.5 min-w-0 flex-1 text-left group"
                          >
                            <span className="font-mono text-[10px] font-semibold text-[#E04E2A] bg-signal-tint px-1.5 py-0.5 rounded border border-[#E04E2A]/20 shrink-0 tabular-nums">
                              {task.project?.key || 'PRJ'}-{task.taskNumber}
                            </span>
                            <span className="text-[11px] font-medium text-ink-muted shrink-0 hidden md:inline">
                              {task.project?.name}
                            </span>
                            <span className="font-semibold text-ink-primary truncate group-hover:text-[#E04E2A] transition-colors">
                              {task.title}
                            </span>
                            <ArrowUpRight className="w-3 h-3 text-ink-muted opacity-0 group-hover:opacity-100 shrink-0 transition-opacity" />
                          </button>

                          <div className="flex items-center gap-2.5 shrink-0">
                            {blockersCount > 0 && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-red-50 text-[#E04E2A] border border-[#E04E2A]/25 font-mono text-[10px] font-semibold">
                                <Ban className="w-2.5 h-2.5" />
                                <span>Blocked ({blockersCount})</span>
                              </span>
                            )}
                            {durationLabel && (
                              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-subtle border border-hairline font-mono text-[10px] text-ink-secondary tabular-nums">
                                <Clock className="w-2.5 h-2.5" />
                                <span>{durationLabel}</span>
                              </span>
                            )}
                            <span className={`inline-flex items-center gap-1 text-[11px] font-medium ${p.text}`}>
                              <span className={`w-1.5 h-1.5 rounded-[1px] ${p.dot}`} />
                              <span className="hidden sm:inline">{p.label}</span>
                            </span>
                            {task.dueDate && (
                              <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                                {format(new Date(task.dueDate), 'MMM d')}
                              </span>
                            )}
                            {projectColumns.length > 0 && (
                              <select
                                aria-label={`Move ${task.title} to column`}
                                value={task.columnId}
                                disabled={movingTaskId === task.id}
                                onChange={(e) => handleQuickMove(task, e.target.value)}
                                className="bg-canvas border border-hairline rounded px-2 py-1 text-[11px] font-semibold text-ink-primary focus:border-ink-primary outline-none"
                              >
                                {projectColumns.map((col) => (
                                  <option key={col.id} value={col.id}>
                                    {col.name}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {showCompleted && completedTasks.length > 0 && (
              <div className="bg-white border border-hairline rounded-md overflow-hidden shadow-sheet">
                <div className="px-4 py-2.5 bg-subtle border-b border-hairline flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-status-done" />
                    <h3 className="text-xs font-semibold text-ink-primary">Completed</h3>
                  </div>
                  <span className="font-mono text-[11px] font-semibold text-ink-muted tabular-nums">
                    {completedTasks.length}
                  </span>
                </div>
                <div className="divide-y divide-hairline">
                  {completedTasks.map((task) => (
                    <div
                      key={task.id}
                      className="px-4 py-2.5 flex items-center justify-between gap-3 hover:bg-canvas transition-colors text-xs"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenTaskInProject(task.projectId, task.id)}
                        className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                      >
                        <span className="font-mono text-[10px] font-semibold text-ink-muted bg-subtle px-1.5 py-0.5 rounded border border-hairline shrink-0 tabular-nums">
                          {task.project?.key || 'PRJ'}-{task.taskNumber}
                        </span>
                        <span className="font-medium text-ink-muted line-through truncate">
                          {task.title}
                        </span>
                      </button>
                      <span className="text-[11px] font-medium text-status-done">
                        {task.column?.name || 'Done'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
