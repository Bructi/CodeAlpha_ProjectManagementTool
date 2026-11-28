import React from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { MessageSquare, Calendar, CheckSquare, Ban, Clock } from 'lucide-react';
import { format } from 'date-fns';

function formatDuration(minutes) {
  if (!minutes || minutes <= 0) return null;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

const priorityConfig = {
  URGENT: { label: 'Urgent', dot: 'bg-signal', text: 'text-signal' },
  HIGH: { label: 'High', dot: 'bg-status-warn', text: 'text-status-warn' },
  MEDIUM: { label: 'Medium', dot: 'bg-status-progress', text: 'text-status-progress' },
  LOW: { label: 'Low', dot: 'bg-ink-muted', text: 'text-ink-secondary' },
};

export default function TaskCard({ task, index, projectKey, isSelected, onClick }) {
  const priority = priorityConfig[task.priority] || priorityConfig.MEDIUM;
  const subtasks = task.subtasks || [];
  const completedSubtasks = subtasks.filter((s) => s.completed).length;
  const totalSubtasks = subtasks.length || task._count?.subtasks || 0;
  const labels = task.labels || [];
  const blockersCount = task.blockedBy?.length || 0;
  const totalLoggedMinutes = (task.timeLogs || []).reduce((sum, l) => sum + (l.minutes || 0), 0);
  const loggedLabel = formatDuration(totalLoggedMinutes);

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={onClick}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onClick();
            }
          }}
          className={`bg-surface border rounded-md p-3 transition-colors duration-150 cursor-pointer ${
            snapshot.isDragging
              ? 'border-signal shadow-popover z-50'
              : isSelected
              ? 'border-signal bg-signal-tint/20'
              : 'border-hairline hover:border-border-strong shadow-sheet'
          }`}
        >
          {/* Top Row: Identifier, Story Points & Priority */}
          <div className="flex items-center justify-between gap-2 mb-1.5">
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[11px] font-semibold text-ink-secondary tracking-tight tabular-nums">
                {projectKey}-{task.taskNumber}
              </span>
              {task.storyPoints > 0 && (
                <span className="font-mono text-[10px] text-ink-muted bg-subtle px-1.5 py-0.2 rounded tabular-nums">
                  {task.storyPoints}pt
                </span>
              )}
            </div>
            <span className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${priority.text}`}>
              <span className={`w-1.5 h-1.5 rounded-[1px] ${priority.dot}`} />
              <span>{priority.label}</span>
            </span>
          </div>

          {/* Title */}
          <h4 className="text-[13px] font-semibold text-ink-primary leading-snug line-clamp-2 mb-2.5">
            {task.title}
          </h4>

          {/* Labels & Status Badges */}
          {(labels.length > 0 || blockersCount > 0 || loggedLabel) && (
            <div className="flex flex-wrap gap-1 mb-2.5">
              {blockersCount > 0 && (
                <span
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold border border-[#E04E2A]/30 bg-red-50 text-[#E04E2A]"
                  title={`Blocked by ${blockersCount} task(s)`}
                >
                  <Ban className="w-2.5 h-2.5 shrink-0" />
                  <span>Blocked ({blockersCount})</span>
                </span>
              )}
              {loggedLabel && (
                <span
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-mono font-medium border border-hairline bg-subtle text-ink-secondary tabular-nums"
                  title="Total logged time"
                >
                  <Clock className="w-2.5 h-2.5 shrink-0" />
                  <span>{loggedLabel}</span>
                </span>
              )}
              {labels.map((tl) => {
                const lbl = tl.label || tl;
                return (
                  <span
                    key={lbl.id}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border border-hairline bg-canvas text-ink-secondary"
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ backgroundColor: lbl.color || '#1D4ED8' }}
                    />
                    <span className="truncate max-w-[96px]">{lbl.name}</span>
                  </span>
                );
              })}
            </div>
          )}

          {/* Footer Metadata */}
          <div className="flex items-center justify-between pt-2 border-t border-hairline text-[11px] text-ink-muted">
            <div className="flex items-center gap-2.5">
              {totalSubtasks > 0 && (
                <div
                  className={`flex items-center gap-1 font-mono tabular-nums ${
                    completedSubtasks === totalSubtasks && totalSubtasks > 0
                      ? 'text-status-done font-medium'
                      : 'text-ink-secondary'
                  }`}
                  title="Subtasks completed"
                >
                  <CheckSquare className="w-3 h-3" />
                  <span>
                    {completedSubtasks}/{totalSubtasks}
                  </span>
                </div>
              )}
              {task.dueDate && (
                <div className="flex items-center gap-1 font-mono">
                  <Calendar className="w-3 h-3" />
                  <span>{format(new Date(task.dueDate), 'MMM d')}</span>
                </div>
              )}
              {task._count?.comments > 0 && (
                <div className="flex items-center gap-1 font-mono tabular-nums">
                  <MessageSquare className="w-3 h-3" />
                  <span>{task._count.comments}</span>
                </div>
              )}
            </div>

            {/* Assignees Avatars */}
            <div className="flex items-center -space-x-1.5 overflow-hidden">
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
      )}
    </Draggable>
  );
}
