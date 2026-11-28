import React, { useState, useMemo } from 'react';
import { Grid2X2, Users, CheckSquare } from 'lucide-react';

const priorityDot = {
  URGENT: 'bg-signal',
  HIGH: 'bg-status-warn',
  MEDIUM: 'bg-status-progress',
  LOW: 'bg-ink-muted',
};

export default function MatrixView({
  tasks,
  columns,
  allUsers,
  projectKey,
  activeTaskId,
  onTaskClick,
}) {
  const [matrixMode, setMatrixMode] = useState('quadrant'); // 'quadrant' | 'workload'

  const doneColIds = useMemo(
    () => new Set(columns.filter((c) => c.name.toLowerCase() === 'done').map((c) => c.id)),
    [columns]
  );

  const quadrants = useMemo(() => {
    const q1 = []; // Urgent / High & Active
    const q2 = []; // Medium / Low & Active (with due date or in progress)
    const q3 = []; // Backlog / Low priority
    const q4 = []; // Completed

    for (const t of tasks) {
      if (doneColIds.has(t.columnId)) {
        q4.push(t);
      } else if (t.priority === 'URGENT' || t.priority === 'HIGH') {
        q1.push(t);
      } else if (t.priority === 'MEDIUM') {
        q2.push(t);
      } else {
        q3.push(t);
      }
    }

    return [
      {
        id: 'q1',
        title: 'Immediate Focus',
        subtitle: 'Urgent & High priority active tasks',
        accent: 'border-t-2 border-t-signal',
        tasks: q1,
      },
      {
        id: 'q2',
        title: 'Scheduled Execution',
        subtitle: 'Medium priority active work',
        accent: 'border-t-2 border-t-status-progress',
        tasks: q2,
      },
      {
        id: 'q3',
        title: 'Low-Priority Queue',
        subtitle: 'Deferred or low-urgency items',
        accent: 'border-t-2 border-t-ink-muted',
        tasks: q3,
      },
      {
        id: 'q4',
        title: 'Completed',
        subtitle: 'Finished in Done column',
        accent: 'border-t-2 border-t-status-done',
        tasks: q4,
      },
    ];
  }, [tasks, doneColIds]);

  const workloadRows = useMemo(() => {
    const map = new Map();
    allUsers.forEach((u) => {
      map.set(u.id, { user: u, byCol: {}, totalPoints: 0, totalTasks: 0 });
    });
    const unassigned = {
      user: { id: 'unassigned', name: 'Unassigned', email: 'No owner' },
      byCol: {},
      totalPoints: 0,
      totalTasks: 0,
    };

    for (const t of tasks) {
      const pts = t.storyPoints || 1;
      if (!t.assignees || t.assignees.length === 0) {
        unassigned.byCol[t.columnId] = [...(unassigned.byCol[t.columnId] || []), t];
        unassigned.totalPoints += pts;
        unassigned.totalTasks += 1;
      } else {
        for (const a of t.assignees) {
          const entry = map.get(a.userId);
          if (entry) {
            entry.byCol[t.columnId] = [...(entry.byCol[t.columnId] || []), t];
            entry.totalPoints += pts;
            entry.totalTasks += 1;
          }
        }
      }
    }

    const rows = Array.from(map.values()).filter((r) => r.totalTasks > 0);
    if (unassigned.totalTasks > 0) rows.push(unassigned);
    return rows.sort((a, b) => b.totalPoints - a.totalPoints);
  }, [tasks, allUsers]);

  return (
    <div className="flex-1 p-5 lg:p-6 overflow-y-auto">
      <div className="max-w-7xl mx-auto space-y-4">
        {/* Matrix Mode Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-ink-primary">
              {matrixMode === 'quadrant' ? 'Priority & Urgency Matrix' : 'Assignee × Status Workload'}
            </h2>
            <p className="text-xs text-ink-secondary">
              {matrixMode === 'quadrant'
                ? 'Active tasks grouped by priority tier and completion state.'
                : 'Story point load and task distribution across team members.'}
            </p>
          </div>

          <div className="inline-flex bg-subtle border border-hairline rounded p-0.5">
            <button
              type="button"
              onClick={() => setMatrixMode('quadrant')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                matrixMode === 'quadrant'
                  ? 'bg-surface text-ink-primary shadow-sheet'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <Grid2X2 className="w-3.5 h-3.5" />
              <span>Priority Quadrants</span>
            </button>
            <button
              type="button"
              onClick={() => setMatrixMode('workload')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                matrixMode === 'workload'
                  ? 'bg-surface text-ink-primary shadow-sheet'
                  : 'text-ink-secondary hover:text-ink-primary'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Workload Grid</span>
            </button>
          </div>
        </div>

        {matrixMode === 'quadrant' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {quadrants.map((q) => (
              <div
                key={q.id}
                className={`bg-surface border border-hairline rounded-md ${q.accent} flex flex-col min-h-[260px]`}
              >
                <div className="px-4 py-3 border-b border-hairline flex items-center justify-between bg-canvas/50">
                  <div>
                    <h3 className="text-xs font-bold text-ink-primary">{q.title}</h3>
                    <p className="text-[11px] text-ink-muted">{q.subtitle}</p>
                  </div>
                  <span className="font-mono text-xs font-semibold text-ink-secondary bg-subtle border border-hairline px-2 py-0.5 rounded tabular-nums">
                    {q.tasks.length}
                  </span>
                </div>

                <div className="p-3 space-y-2 flex-1 overflow-y-auto max-h-80">
                  {q.tasks.length === 0 ? (
                    <div className="h-32 flex items-center justify-center text-xs text-ink-muted">
                      No tasks in this quadrant
                    </div>
                  ) : (
                    q.tasks.map((t) => {
                      const colName = columns.find((c) => c.id === t.columnId)?.name;
                      const subtasks = t.subtasks || [];
                      const doneSub = subtasks.filter((s) => s.completed).length;
                      return (
                        <button
                          type="button"
                          key={t.id}
                          onClick={() => onTaskClick(t)}
                          className={`w-full text-left p-2.5 rounded border transition-colors flex items-center justify-between gap-3 ${
                            activeTaskId === t.id
                              ? 'border-signal bg-signal-tint/20'
                              : 'border-hairline hover:border-border-strong bg-surface'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className={`w-1.5 h-1.5 rounded-[1px] ${priorityDot[t.priority] || 'bg-ink-muted'}`} />
                              <span className="font-mono text-[10px] font-semibold text-ink-secondary tabular-nums">
                                {projectKey}-{t.taskNumber}
                              </span>
                              {colName && (
                                <span className="text-[10px] text-ink-muted">• {colName}</span>
                              )}
                            </div>
                            <div className="text-xs font-semibold text-ink-primary truncate">{t.title}</div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {subtasks.length > 0 && (
                              <span className="font-mono text-[10px] text-ink-muted flex items-center gap-0.5 tabular-nums">
                                <CheckSquare className="w-3 h-3" />
                                {doneSub}/{subtasks.length}
                              </span>
                            )}
                            <span className="font-mono text-[10px] bg-subtle px-1.5 py-0.5 rounded text-ink-secondary tabular-nums">
                              {t.storyPoints || 1}pt
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-surface border border-hairline rounded-md overflow-x-auto shadow-sheet">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-hairline bg-subtle text-[11px] font-semibold text-ink-secondary">
                  <th className="py-2.5 px-4 w-52">Team Member</th>
                  {columns.map((col) => (
                    <th key={col.id} className="py-2.5 px-3">
                      {col.name}
                    </th>
                  ))}
                  <th className="py-2.5 px-4 text-right w-24">Load</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {workloadRows.length === 0 ? (
                  <tr>
                    <td colSpan={columns.length + 2} className="py-12 text-center text-xs text-ink-muted">
                      No tasks available for workload analysis.
                    </td>
                  </tr>
                ) : (
                  workloadRows.map((row) => (
                    <tr key={row.user.id} className="hover:bg-canvas/50 align-top">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          {row.user.id !== 'unassigned' ? (
                            <img
                              src={
                                row.user.avatarUrl ||
                                `https://api.dicebear.com/7.x/initials/svg?seed=${row.user.name}`
                              }
                              alt={row.user.name}
                              className="w-6 h-6 rounded-full border border-hairline object-cover"
                            />
                          ) : (
                            <div className="w-6 h-6 rounded-full bg-subtle border border-hairline flex items-center justify-center font-mono text-[10px] text-ink-muted">
                              ?
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-ink-primary truncate">
                              {row.user.name}
                            </div>
                            <div className="font-mono text-[10px] text-ink-muted tabular-nums">
                              {row.totalTasks} tasks
                            </div>
                          </div>
                        </div>
                      </td>

                      {columns.map((col) => {
                        const colTasks = row.byCol[col.id] || [];
                        return (
                          <td key={col.id} className="py-3 px-3 space-y-1.5">
                            {colTasks.map((t) => (
                              <button
                                type="button"
                                key={t.id}
                                onClick={() => onTaskClick(t)}
                                className={`w-full text-left px-2 py-1.5 rounded border text-[11px] transition-colors block ${
                                  activeTaskId === t.id
                                    ? 'border-signal bg-signal-tint/30'
                                    : 'border-hairline hover:border-border-strong bg-surface'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="font-mono text-[10px] text-ink-secondary tabular-nums">
                                    {projectKey}-{t.taskNumber}
                                  </span>
                                  <span className={`w-1.5 h-1.5 rounded-[1px] ${priorityDot[t.priority] || 'bg-ink-muted'}`} />
                                </div>
                                <div className="font-medium text-ink-primary truncate mt-0.5">
                                  {t.title}
                                </div>
                              </button>
                            ))}
                          </td>
                        );
                      })}

                      <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-ink-primary tabular-nums">
                        {row.totalPoints}pt
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
