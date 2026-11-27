import React from 'react';
import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import { Plus } from 'lucide-react';
import TaskCard from './TaskCard';

export default function KanbanBoard({ 
  columns, 
  projectKey, 
  onDragEnd, 
  onTaskClick, 
  onOpenCreateTask, 
  onAddColumn 
}) {
  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="flex-1 overflow-x-auto p-6 flex space-x-5 items-stretch min-h-[calc(100vh-8.5rem)]">
        {columns.map((column) => (
          <div
            key={column.id}
            className="w-80 flex-shrink-0 bg-surface-3/80 border border-hairline rounded-2xl flex flex-col h-[calc(100vh-10.5rem)] shadow-subtle transition-all"
          >
            {/* Column Header */}
            <div className="p-3.5 border-b border-hairline flex items-center justify-between select-none bg-white/70 rounded-t-2xl">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-brand" />
                <h3 className="text-xs font-bold text-ink uppercase tracking-wider">
                  {column.name}
                </h3>
                <span className="text-[11px] font-mono font-medium text-ink-subtle bg-slate-200/80 px-2 py-0.5 rounded-full">
                  {column.tasks?.length || 0}
                </span>
              </div>
              <button
                onClick={() => onOpenCreateTask(column.id)}
                className="p-1 text-ink-subtle hover:text-brand hover:bg-slate-100 rounded-md transition"
                title="Add task to column"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Droppable Task List */}
            <Droppable droppableId={column.id}>
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={`flex-1 p-3 overflow-y-auto space-y-3 transition-colors ${
                    snapshot.isDraggingOver ? 'bg-indigo-50/40' : ''
                  }`}
                >
                  {column.tasks?.map((task, index) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      index={index}
                      projectKey={projectKey}
                      onClick={() => onTaskClick(task)}
                    />
                  ))}
                  {provided.placeholder}

                  {column.tasks?.length === 0 && !snapshot.isDraggingOver && (
                    <div className="h-32 border-2 border-dashed border-hairline rounded-xl flex flex-col items-center justify-center text-xs text-ink-tertiary select-none p-4 text-center">
                      <span>No tasks yet</span>
                      <button
                        onClick={() => onOpenCreateTask(column.id)}
                        className="mt-2 text-[11px] text-brand hover:underline font-medium"
                      >
                        + Create one
                      </button>
                    </div>
                  )}
                </div>
              )}
            </Droppable>

            {/* Column Footer */}
            <div className="p-2.5 border-t border-hairline bg-white/50 rounded-b-2xl">
              <button
                onClick={() => onOpenCreateTask(column.id)}
                className="w-full py-2 px-3 rounded-xl hover:bg-white text-ink-subtle hover:text-brand flex items-center justify-center space-x-1.5 text-xs font-medium border border-transparent hover:border-hairline transition shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Task</span>
              </button>
            </div>
          </div>
        ))}

        {/* Add Column Button */}
        <div className="w-80 flex-shrink-0 h-[calc(100vh-10.5rem)]">
          <button
            onClick={onAddColumn}
            className="w-full h-32 border-2 border-dashed border-hairline hover:border-brand/40 rounded-2xl text-ink-subtle hover:text-brand hover:bg-white/60 flex items-center justify-center space-x-2 text-xs font-semibold transition shadow-subtle"
          >
            <Plus className="w-4 h-4" />
            <span>Add Column</span>
          </button>
        </div>
      </div>
    </DragDropContext>
  );
}
