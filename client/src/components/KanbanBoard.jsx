import React from 'react';
import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import { Plus, MoreHorizontal } from 'lucide-react';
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
      <div className="flex-1 overflow-x-auto p-6 flex space-x-4 items-start min-h-[calc(100vh-3.5rem)]">
        {columns.map((column) => (
          <div
            key={column.id}
            className="w-72 flex-shrink-0 bg-surface-1/60 border border-hairline rounded-xl flex flex-col max-h-[calc(100vh-6.5rem)] shadow-sm"
          >
            {/* Column Header */}
            <div className="p-3 border-b border-hairline flex items-center justify-between select-none">
              <div className="flex items-center space-x-2">
                <span className="w-2 h-2 rounded-full bg-brand" />
                <h3 className="text-xs font-semibold text-ink uppercase tracking-wider">
                  {column.name}
                </h3>
                <span className="text-[11px] font-mono text-ink-subtle bg-surface-2 px-1.5 py-0.5 rounded-full border border-hairline">
                  {column.tasks?.length || 0}
                </span>
              </div>
              <button
                onClick={() => onOpenCreateTask(column.id)}
                className="p-1 text-ink-subtle hover:text-ink hover:bg-surface-2 rounded transition"
                title="Add task to column"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Droppable Task List */}
            <Droppable droppableId={column.id}>
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  className={`flex-1 p-2.5 overflow-y-auto space-y-2.5 transition-colors min-h-[120px] ${
                    snapshot.isDraggingOver ? 'bg-surface-2/40' : ''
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
                    <div className="h-20 border border-dashed border-hairline rounded-lg flex items-center justify-center text-[11px] text-ink-tertiary select-none">
                      No tasks
                    </div>
                  )}
                </div>
              )}
            </Droppable>

            {/* Quick Add Footer */}
            <div className="p-2 border-t border-hairline">
              <button
                onClick={() => onOpenCreateTask(column.id)}
                className="w-full py-1.5 px-2 rounded-md hover:bg-surface-2 text-ink-subtle hover:text-ink flex items-center justify-center space-x-1.5 text-xs transition"
              >
                <Plus className="w-3 h-3" />
                <span>Add Task</span>
              </button>
            </div>
          </div>
        ))}

        {/* Add Column Button */}
        <div className="w-72 flex-shrink-0">
          <button
            onClick={onAddColumn}
            className="w-full py-3 px-4 border border-dashed border-hairline hover:border-hairline-strong rounded-xl text-ink-subtle hover:text-ink hover:bg-surface-1/40 flex items-center justify-center space-x-2 text-xs font-medium transition"
          >
            <Plus className="w-4 h-4" />
            <span>Add Column</span>
          </button>
        </div>
      </div>
    </DragDropContext>
  );
}
