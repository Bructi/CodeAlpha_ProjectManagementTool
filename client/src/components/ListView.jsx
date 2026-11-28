import React, { useState, useEffect } from 'react';
import {
  Calendar,
  MessageSquare,
  CheckCircle2,
  Clock,
  CheckSquare,
  Plus,
  Download,
  Trash2,
  Ban,
  X,
  Loader2,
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

function escapeCsvCell(val) {
  const str = String(val ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function ListView({
  tasks,
  columns,
  sprints,
  projectId,
  projectKey,
  activeTaskId,
  onTaskClick,
  onOpenCreateTask,
  onBulkUpdated,
}) {
  const { addToast } = useToast();
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);
  const [confirmBulkDelete, setConfirmBulkDelete] = useState(false);

  useEffect(() => {
    setSelectedIds(new Set());
    setConfirmBulkDelete(false);
  }, [projectId]);

  const getColumnName = (colId) => {
    return columns.find((c) => c.id === colId)?.name || 'Unknown';
  };

  const allSelected = tasks.length > 0 && tasks.every((t) => selectedIds.has(t.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(tasks.map((t) => t.id)));
    }
  };

  const toggleSelectOne = (e, taskId) => {
    e.stopPropagation();
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  };

  const runBulkAction = async (action, payload = {}) => {
    if (selectedIds.size === 0 || !projectId || bulkLoading) return;
    setBulkLoading(true);
    try {
      await api.post('/tasks/bulk', {
        projectId,
        taskIds: Array.from(selectedIds),
        action,
        payload,
      });
      addToast(`Updated ${selectedIds.size} task(s).`, 'success');
      setSelectedIds(new Set());
      setConfirmBulkDelete(false);
      if (onBulkUpdated) await onBulkUpdated();
    } catch (err) {
      console.error(err);
      addToast(err.response?.data?.error || 'Bulk action failed.', 'error');
    } finally {
      setBulkLoading(false);
    }
  };

  const handleExportCsv = () => {
    const headers = ['Key', 'Title', 'Status', 'Priority', 'StoryPoints', 'DueDate', 'LoggedMinutes', 'Assignees'];
    const rows = tasks.map((t) => {
      const loggedMins = (t.timeLogs || []).reduce((sum, l) => sum + (l.minutes || 0), 0);
      const assignees = (t.assignees || []).map((a) => a.user?.name).filter(Boolean).join('; ');
      return [
        `${projectKey}-${t.taskNumber}`,
        t.title,
        getColumnName(t.columnId),
        t.priority,
        t.storyPoints ?? '',
        t.dueDate ? format(new Date(t.dueDate), 'yyyy-MM-dd') : '',
        loggedMins,
        assignees,
      ]
        .map(escapeCsvCell)
        .join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectKey.toLowerCase()}-tasks.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const data = tasks.map((t) => ({
      key: `${projectKey}-${t.taskNumber}`,
      id: t.id,
      title: t.title,
      description: t.description || '',
      status: getColumnName(t.columnId),
      priority: t.priority,
      storyPoints: t.storyPoints,
      dueDate: t.dueDate,
      estimatedMinutes: t.estimatedMinutes ?? null,
      loggedMinutes: (t.timeLogs || []).reduce((sum, l) => sum + (l.minutes || 0), 0),
      assignees: (t.assignees || []).map((a) => a.user?.name).filter(Boolean),
      labels: (t.labels || []).map((tl) => (tl.label || tl).name).filter(Boolean),
    }));
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectKey.toLowerCase()}-tasks.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex-1 p-5 lg:p-6 overflow-y-auto pb-24">
      <div className="max-w-7xl mx-auto space-y-3">
        {/* List Toolbar: Count & Export */}
        <div className="flex items-center justify-between gap-3">
          <div className="text-xs font-mono text-ink-secondary tabular-nums">
            Showing {tasks.length} task{tasks.length === 1 ? '' : 's'}
            {selectedIds.size > 0 && (
              <span className="ml-2 text-[#E04E2A] font-semibold">
                ({selectedIds.size} selected)
              </span>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={tasks.length === 0}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-hairline hover:border-border-strong text-[11px] font-semibold text-ink-primary disabled:opacity-50 transition-colors"
            >
              <Download className="w-3 h-3 text-ink-muted" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              disabled={tasks.length === 0}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white border border-hairline hover:border-border-strong text-[11px] font-semibold text-ink-primary disabled:opacity-50 transition-colors"
            >
              <Download className="w-3 h-3 text-ink-muted" />
              <span>Export JSON</span>
            </button>
          </div>
        </div>

        <div className="bg-white border border-hairline rounded-md overflow-hidden shadow-sheet">
          {/* Table Header */}
          <div className="hidden md:grid grid-cols-12 gap-3 px-4 py-2.5 border-b border-hairline bg-subtle text-[11px] font-semibold text-ink-secondary items-center">
            <div className="col-span-1 flex items-center gap-2">
              <input
                type="checkbox"
                aria-label="Select all tasks"
                checked={allSelected}
                onChange={toggleSelectAll}
                className="w-3.5 h-3.5 accent-[#E04E2A] rounded cursor-pointer"
              />
              <span>Key</span>
            </div>
            <div className="col-span-4">Title & Labels</div>
            <div className="col-span-2">Status</div>
            <div className="col-span-1">Priority</div>
            <div className="col-span-1">Subtasks</div>
            <div className="col-span-1">Points</div>
            <div className="col-span-1">Due</div>
            <div className="col-span-1 text-right">Owners</div>
          </div>

          {/* Task Rows */}
          <div className="divide-y divide-hairline">
            {tasks.length === 0 ? (
              <div className="py-16 px-4 text-center">
                <p className="text-sm font-medium text-ink-secondary">No tasks match the current filters.</p>
                <button
                  type="button"
                  onClick={() => onOpenCreateTask(null)}
                  className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#E04E2A] hover:bg-[#C83F1D] text-white text-xs font-semibold transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create task</span>
                </button>
              </div>
            ) : (
              tasks.map((task) => {
                const priority = priorityStyles[task.priority] || priorityStyles.MEDIUM;
                const colName = getColumnName(task.columnId);
                const isDone = colName.toLowerCase() === 'done';
                const subtasks = task.subtasks || [];
                const completedSub = subtasks.filter((s) => s.completed).length;
                const totalSub = subtasks.length || task._count?.subtasks || 0;
                const labels = task.labels || [];
                const blockersCount = task.blockedBy?.length || 0;
                const loggedLabel = formatDuration(
                  (task.timeLogs || []).reduce((sum, l) => sum + (l.minutes || 0), 0)
                );
                const isChecked = selectedIds.has(task.id);

                return (
                  <div
                    key={task.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => onTaskClick(task)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onTaskClick(task);
                      }
                    }}
                    className={`grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-3 px-4 py-3 items-center hover:bg-canvas transition-colors cursor-pointer text-xs ${
                      activeTaskId === task.id || isChecked ? 'bg-signal-tint/30' : ''
                    }`}
                  >
                    {/* Key + Checkbox */}
                    <div className="md:col-span-1 font-mono text-[11px] font-semibold text-ink-secondary flex items-center gap-2 tabular-nums">
                      <input
                        type="checkbox"
                        aria-label={`Select ${projectKey}-${task.taskNumber}`}
                        checked={isChecked}
                        onClick={(e) => e.stopPropagation()}
                        onChange={(e) => toggleSelectOne(e, task.id)}
                        className="w-3.5 h-3.5 accent-[#E04E2A] rounded cursor-pointer shrink-0"
                      />
                      {isDone ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-status-done shrink-0" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                      )}
                      <span className="truncate">
                        {projectKey}-{task.taskNumber}
                      </span>
                    </div>

                    {/* Title & Labels */}
                    <div className="md:col-span-4 min-w-0 flex flex-col gap-1">
                      <div className="font-semibold text-ink-primary truncate">{task.title}</div>
                      {(labels.length > 0 || blockersCount > 0 || loggedLabel) && (
                        <div className="flex flex-wrap gap-1">
                          {blockersCount > 0 && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-mono font-semibold border border-[#E04E2A]/30 bg-red-50 text-[#E04E2A]">
                              <Ban className="w-2.5 h-2.5" />
                              <span>Blocked ({blockersCount})</span>
                            </span>
                          )}
                          {loggedLabel && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-mono border border-hairline bg-subtle text-ink-secondary tabular-nums">
                              <Clock className="w-2.5 h-2.5" />
                              <span>{loggedLabel}</span>
                            </span>
                          )}
                          {labels.map((tl) => {
                            const lbl = tl.label || tl;
                            return (
                              <span
                                key={lbl.id}
                                className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded text-[10px] font-medium border border-hairline bg-canvas text-ink-secondary"
                              >
                                <span
                                  className="w-1.5 h-1.5 rounded-full"
                                  style={{ backgroundColor: lbl.color || '#1D4ED8' }}
                                />
                                <span>{lbl.name}</span>
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Status */}
                    <div className="md:col-span-2 flex items-center gap-2">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${
                          isDone
                            ? 'bg-emerald-50 text-status-done border-emerald-200'
                            : 'bg-subtle text-ink-primary border-hairline'
                        }`}
                      >
                        {colName}
                      </span>
                    </div>

                    {/* Priority */}
                    <div className="md:col-span-1">
                      <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${priority.text}`}>
                        <span className={`w-1.5 h-1.5 rounded-[1px] ${priority.dot}`} />
                        <span>{priority.label}</span>
                      </span>
                    </div>

                    {/* Subtasks */}
                    <div className="md:col-span-1 font-mono text-[11px] text-ink-secondary tabular-nums">
                      {totalSub > 0 ? (
                        <span className="inline-flex items-center gap-1">
                          <CheckSquare className="w-3 h-3 text-ink-muted" />
                          <span>
                            {completedSub}/{totalSub}
                          </span>
                        </span>
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </div>

                    {/* Story Points */}
                    <div className="md:col-span-1 font-mono text-[11px] text-ink-secondary tabular-nums">
                      {task.storyPoints ? `${task.storyPoints}pt` : '—'}
                    </div>

                    {/* Due Date */}
                    <div className="md:col-span-1 font-mono text-[11px] text-ink-muted">
                      {task.dueDate ? (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>{format(new Date(task.dueDate), 'MMM d')}</span>
                        </span>
                      ) : (
                        <span>—</span>
                      )}
                    </div>

                    {/* Assignees & Comments */}
                    <div className="md:col-span-1 flex items-center md:justify-end gap-2">
                      {task._count?.comments > 0 && (
                        <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-ink-muted tabular-nums">
                          <MessageSquare className="w-3 h-3" />
                          <span>{task._count.comments}</span>
                        </span>
                      )}
                      <div className="flex items-center -space-x-1.5">
                        {task.assignees?.map((a) => (
                          <img
                            key={a.userId}
                            src={a.user.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${a.user.name}`}
                            alt={a.user.name}
                            title={a.user.name}
                            className="w-5 h-5 rounded-full ring-1 ring-white object-cover"
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Floating Bulk Actions Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-white border border-border-strong shadow-popover rounded-md px-4 py-2.5 flex flex-wrap items-center gap-2.5 max-w-[95vw]">
          <span className="font-mono text-xs font-bold text-ink-primary tabular-nums pr-2 border-r border-hairline">
            {selectedIds.size} selected
          </span>

          {bulkLoading && <Loader2 className="w-3.5 h-3.5 text-[#E04E2A] animate-spin" />}

          <select
            aria-label="Bulk move column"
            defaultValue=""
            disabled={bulkLoading}
            onChange={(e) => {
              if (e.target.value) runBulkAction('MOVE_COLUMN', { columnId: e.target.value });
              e.target.value = '';
            }}
            className="bg-canvas border border-hairline rounded px-2 py-1 text-xs font-medium text-ink-primary focus:border-ink-primary outline-none"
          >
            <option value="" disabled>
              Move column...
            </option>
            {(columns || []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Bulk set priority"
            defaultValue=""
            disabled={bulkLoading}
            onChange={(e) => {
              if (e.target.value) runBulkAction('SET_PRIORITY', { priority: e.target.value });
              e.target.value = '';
            }}
            className="bg-canvas border border-hairline rounded px-2 py-1 text-xs font-medium text-ink-primary focus:border-ink-primary outline-none"
          >
            <option value="" disabled>
              Set priority...
            </option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          <select
            aria-label="Bulk set cycle"
            defaultValue=""
            disabled={bulkLoading}
            onChange={(e) => {
              if (e.target.value !== '') {
                runBulkAction('SET_SPRINT', {
                  sprintId: e.target.value === 'NONE' ? null : e.target.value,
                });
              }
              e.target.value = '';
            }}
            className="bg-canvas border border-hairline rounded px-2 py-1 text-xs font-medium text-ink-primary focus:border-ink-primary outline-none"
          >
            <option value="" disabled>
              Set cycle...
            </option>
            <option value="NONE">Backlog (No Cycle)</option>
            {(sprints || []).map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          {!confirmBulkDelete ? (
            <button
              type="button"
              disabled={bulkLoading}
              onClick={() => setConfirmBulkDelete(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-50 hover:bg-red-100 border border-[#E04E2A]/30 text-[#E04E2A] text-xs font-semibold transition-colors"
            >
              <Trash2 className="w-3 h-3" />
              <span>Delete</span>
            </button>
          ) : (
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={bulkLoading}
                onClick={() => runBulkAction('DELETE')}
                className="px-2.5 py-1 rounded bg-[#E04E2A] hover:bg-[#C83F1D] text-white text-xs font-semibold"
              >
                Confirm Delete
              </button>
              <button
                type="button"
                onClick={() => setConfirmBulkDelete(false)}
                className="px-2 py-1 rounded text-xs text-ink-secondary hover:bg-subtle"
              >
                Cancel
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setSelectedIds(new Set())}
            aria-label="Clear selection"
            className="p-1 text-ink-muted hover:text-ink-primary rounded"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
