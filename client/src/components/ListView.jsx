import React from 'react';
import { 
  Calendar, 
  MessageSquare, 
  CheckCircle2, 
  Clock 
} from 'lucide-react';
import { format } from 'date-fns';

const priorityBadges = {
  URGENT: { label: 'Urgent', bg: 'bg-rose-50 text-rose-700 border-rose-200' },
  HIGH: { label: 'High', bg: 'bg-amber-50 text-amber-800 border-amber-200' },
  MEDIUM: { label: 'Medium', bg: 'bg-blue-50 text-blue-700 border-blue-200' },
  LOW: { label: 'Low', bg: 'bg-slate-100 text-slate-700 border-slate-200' },
};

export default function ListView({ 
  tasks, 
  columns, 
  projectKey, 
  onTaskClick 
}) {
  const getColumnName = (colId) => {
    return columns.find(c => c.id === colId)?.name || 'Unknown';
  };

  return (
    <div className="flex-1 p-6 overflow-y-auto max-w-7xl mx-auto w-full">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-card overflow-hidden">
        {/* Table Header */}
        <div className="grid grid-cols-12 gap-4 px-5 py-3 border-b border-slate-200 bg-slate-50 text-[11px] font-bold text-slate-500 uppercase tracking-wider select-none">
          <div className="col-span-2">Task ID</div>
          <div className="col-span-4">Title</div>
          <div className="col-span-2">Status</div>
          <div className="col-span-1">Priority</div>
          <div className="col-span-1">Due Date</div>
          <div className="col-span-2 text-right">Assignees</div>
        </div>

        {/* Task Rows */}
        <div className="divide-y divide-slate-100">
          {tasks.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-400">
              No tasks found matching your filter.
            </div>
          ) : (
            tasks.map((task) => {
              const priority = priorityBadges[task.priority] || priorityBadges.MEDIUM;
              const colName = getColumnName(task.columnId);
              const isDone = colName.toLowerCase() === 'done';

              return (
                <div
                  key={task.id}
                  onClick={() => onTaskClick(task)}
                  className="grid grid-cols-12 gap-4 px-5 py-3.5 items-center hover:bg-slate-50 transition-colors cursor-pointer text-xs group"
                >
                  <div className="col-span-2 font-mono text-[11px] font-bold text-indigo-600 flex items-center space-x-1.5">
                    {isDone ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Clock className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600" />
                    )}
                    <span>{projectKey}-{task.taskNumber}</span>
                  </div>

                  <div className="col-span-4 font-semibold text-slate-900 truncate group-hover:text-indigo-600 transition-colors">
                    {task.title}
                  </div>

                  <div className="col-span-2">
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                      isDone 
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200' 
                        : 'bg-slate-100 text-slate-800 border-slate-200'
                    }`}>
                      {colName}
                    </span>
                  </div>

                  <div className="col-span-1">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border ${priority.bg}`}>
                      {priority.label}
                    </span>
                  </div>

                  <div className="col-span-1 text-slate-500 text-[11px]">
                    {task.dueDate ? (
                      <span className="flex items-center space-x-1">
                        <Calendar className="w-3 h-3 text-slate-400" />
                        <span>{format(new Date(task.dueDate), 'MMM d')}</span>
                      </span>
                    ) : (
                      <span className="text-slate-300">—</span>
                    )}
                  </div>

                  <div className="col-span-2 flex items-center justify-end space-x-3">
                    {task._count?.comments > 0 && (
                      <span className="flex items-center space-x-1 text-slate-500 text-[11px]">
                        <MessageSquare className="w-3 h-3 text-slate-400" />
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
                          className="w-5 h-5 rounded-full ring-2 ring-white object-cover"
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
