import React from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { MessageSquare, Calendar } from 'lucide-react';
import { format } from 'date-fns';

const priorityConfig = {
  URGENT: { label: 'Urgent', badge: 'bg-rose-50 text-rose-700 border-rose-200' },
  HIGH: { label: 'High', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  MEDIUM: { label: 'Medium', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  LOW: { label: 'Low', badge: 'bg-slate-100 text-slate-600 border-slate-200' },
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
          className={`bg-white border rounded-xl p-3.5 select-none transition-all duration-150 cursor-pointer ${
            snapshot.isDragging 
              ? 'border-brand ring-2 ring-brand/20 shadow-elevated scale-[1.02] z-50' 
              : 'border-hairline hover:border-hairline-strong hover:shadow-cardHover hover:-translate-y-0.5 shadow-card'
          }`}
        >
          {/* Top Row: Identifier & Priority Badge */}
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[11px] font-semibold text-brand tracking-tight">
              {projectKey}-{task.taskNumber}
            </span>
            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${priority.badge}`}>
              {priority.label}
            </span>
          </div>

          {/* Title */}
          <h4 className="text-xs font-semibold text-ink leading-snug line-clamp-2 mb-3">
            {task.title}
          </h4>

          {/* Footer Metadata */}
          <div className="flex items-center justify-between pt-2 border-t border-hairline text-[11px] text-ink-subtle">
            <div className="flex items-center space-x-3">
              {task.dueDate && (
                <div className="flex items-center space-x-1 text-ink-subtle">
                  <Calendar className="w-3 h-3 text-ink-tertiary" />
                  <span>{format(new Date(task.dueDate), 'MMM d')}</span>
                </div>
              )}
              {task._count?.comments > 0 && (
                <div className="flex items-center space-x-1 text-ink-subtle">
                  <MessageSquare className="w-3 h-3 text-ink-tertiary" />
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
                  className="w-5 h-5 rounded-full ring-2 ring-white object-cover"
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </Draggable>
  );
}
