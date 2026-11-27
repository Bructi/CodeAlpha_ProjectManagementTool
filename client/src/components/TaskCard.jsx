import React from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { 
  MessageSquare, 
  AlertCircle, 
  Calendar,
  MoreVertical
} from 'lucide-react';
import { format } from 'date-fns';

const priorityConfig = {
  URGENT: { label: 'Urgent', color: 'text-semantic-danger bg-semantic-danger/10 border-semantic-danger/30' },
  HIGH: { label: 'High', color: 'text-semantic-warning bg-semantic-warning/10 border-semantic-warning/30' },
  MEDIUM: { label: 'Medium', color: 'text-brand bg-brand/10 border-brand/30' },
  LOW: { label: 'Low', color: 'text-ink-subtle bg-surface-3 border-hairline' },
};

export default function TaskCard({ task, index, projectKey, onClick }) {
  const priority = priorityConfig[task.priority] || priorityConfig.MEDIUM;

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={onClick}
          className={`group bg-surface-1 border rounded-lg p-3 select-none transition-all cursor-pointer ${
            snapshot.isDragging 
              ? 'border-brand shadow-glow bg-surface-2 ring-1 ring-brand scale-[1.02]' 
              : 'border-hairline hover:border-hairline-strong hover:bg-surface-2/80 shadow-card'
          }`}
        >
          {/* Top Row: Task Key & Priority Badge */}
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[11px] text-ink-subtle group-hover:text-brand transition">
              {projectKey}-{task.taskNumber}
            </span>
            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${priority.color}`}>
              {priority.label}
            </span>
          </div>

          {/* Title */}
          <h4 className="text-xs font-medium text-ink leading-snug line-clamp-2 mb-2.5">
            {task.title}
          </h4>

          {/* Footer Metadata: Due Date, Comments & Assignees */}
          <div className="flex items-center justify-between pt-1 border-t border-hairline/60 text-[11px] text-ink-subtle">
            <div className="flex items-center space-x-3">
              {task.dueDate && (
                <div className="flex items-center space-x-1">
                  <Calendar className="w-3 h-3 text-ink-subtle" />
                  <span>{format(new Date(task.dueDate), 'MMM d')}</span>
                </div>
              )}
              {task._count?.comments > 0 && (
                <div className="flex items-center space-x-1">
                  <MessageSquare className="w-3 h-3 text-ink-subtle" />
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
                  className="w-5 h-5 rounded-full ring-2 ring-surface-1 object-cover"
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </Draggable>
  );
}
