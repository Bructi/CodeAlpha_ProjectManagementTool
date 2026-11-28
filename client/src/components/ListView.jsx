import React from 'react';
import { Calendar, MessageSquare, CheckCircle2, Clock, CheckSquare, Plus } from 'lucide-react';
import { format } from 'date-fns';

const priorityStyles = {
  URGENT: { label: 'Urgent', dot: 'bg-signal', text: 'text-signal' },
  HIGH: { label: 'High', dot: 'bg-status-warn', text: 'text-status-warn' },
  MEDIUM: { label: 'Medium', dot: 'bg-status-progress', text: 'text-status-progress' },
  LOW: { label: 'Low', dot: 'bg-ink-muted', text: 'text-ink-secondary' },
};

export default function ListView({
  tasks,
  columns,
  projectKey,
  activeTaskId,
  onTaskClick,
  onOpenCreateTask,
}) {
  const getColumnName = (colId) => {
    return columns.find((c) => c.id === colId)?.name || 'Unknown';
  };

  return (
    <div className="flex-1 p-5 lg:p-6 overflow-y-auto">
      <div className="max-w-7xl mx-auto bg-surface border border-hairline rounded-md overflow-hidden shadow-sheet">
        {/* Table Header */}
        <div className="hidden md:grid grid-cols-12 gap-3 px-4 py-2.5 border-b border-hairline bg-subtle text-[11px] font-semibold text-ink-secondary">
          <div className="col-span-1">Key</div>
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
                className="mt-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-signal hover:bg-signal-hover text-white text-xs font-semibold transition-colors"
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
                    activeTaskId === task.id ? 'bg-signal-tint/30' : ''
                  }`}
                >
                  {/* Key */}
                  <div className="md:col-span-1 font-mono text-[11px] font-semibold text-ink-secondary flex items-center gap-1.5 tabular-nums">
                    {isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-status-done shrink-0" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-ink-muted shrink-0" />
                    )}
                    <span>
                      {projectKey}-{task.taskNumber}
                    </span>
                  </div>

                  {/* Title & Labels */}
                  <div className="md:col-span-4 min-w-0 flex flex-col gap-1">
                    <div className="font-semibold text-ink-primary truncate">{task.title}</div>
                    {labels.length > 0 && (
                      <div className="flex flex-wrap gap-1">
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
                          className="w-5 h-5 rounded-full ring-1 ring-surface object-cover"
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
  );
}
