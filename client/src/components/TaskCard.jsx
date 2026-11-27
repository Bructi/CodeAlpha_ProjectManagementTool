import React from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { MessageSquare, Calendar } from 'lucide-react';
import { format } from 'date-fns';

const priorityConfig = {
  URGENT: { label: 'Urgent', badge: 'bg-rose-50 text-rose-700 border-rose-200 font-semibold' },
  HIGH: { label: 'High', badge: 'bg-amber-50 text-amber-800 border-amber-200 font-semibold' },
  MEDIUM: { label: 'Medium', badge: 'bg-blue-50 text-blue-700 border-blue-200 font-semibold' },
  LOW: { label: 'Low', badge: 'bg-slate-100 text-slate-700 border-slate-200 font-medium' },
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
              ? 'border-indigo-600 ring-2 ring-indigo-200 shadow-elevated scale-[1.02] z-50 bg-white' 
              : 'border-slate-200 hover:border-slate-300 hover:shadow-cardHover hover:-translate-y-0.5 shadow-card'
          }`}
        >
          {/* Top Row: Identifier & Priority Badge */}
          <div className="flex items-center justify-between mb-2">
            <span className="font-mono text-[11px] font-bold text-indigo-600 tracking-tight">
              {projectKey}-{task.taskNumber}
            </span>
            <span className={`text-[10px] px-2 py-0.5 rounded-full border ${priority.badge}`}>
              {priority.label}
            </span>
          </div>

          {/* Title */}
          <h4 className="text-xs font-semibold text-slate-900 leading-snug line-clamp-2 mb-3">
            {task.title}
          </h4>

          {/* Footer Metadata */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-[11px] text-slate-500">
            <div className="flex items-center space-x-3">
              {task.dueDate && (
                <div className="flex items-center space-x-1 text-slate-500">
                  <Calendar className="w-3 h-3 text-slate-400" />
                  <span>{format(new Date(task.dueDate), 'MMM d')}</span>
                </div>
              )}
              {task._count?.comments > 0 && (
                <div className="flex items-center space-x-1 text-slate-500">
                  <MessageSquare className="w-3 h-3 text-slate-400" />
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
