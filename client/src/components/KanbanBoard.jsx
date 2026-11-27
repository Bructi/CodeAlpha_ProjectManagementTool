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
            className="w-80 flex-shrink-0 bg-slate-100/90 border border-slate-200 rounded-2xl flex flex-col h-[calc(100vh-10.5rem)] shadow-xs transition-all"
          >
            {/* Column Header */}
            <div className="p-3.5 border-b border-slate-200 flex items-center justify-between select-none bg-white rounded-t-2xl">
              <div className="flex items-center space-x-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                  {column.name}
                </h3>
                <span className="text-[11px] font-mono font-medium text-slate-600 bg-slate-200/80 px-2 py-0.5 rounded-full">
                  {column.tasks?.length || 0}
                </span>
              </div>
              <button
                onClick={() => onOpenCreateTask(column.id)}
                className="p-1 text-slate-500 hover:text-indigo-600 hover:bg-slate-100 rounded-md transition"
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
                    snapshot.isDraggingOver ? 'bg-indigo-50/50' : ''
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
                    <div className="h-32 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center text-xs text-slate-400 select-none p-4 text-center">
                      <span>No tasks yet</span>
                      <button
                        onClick={() => onOpenCreateTask(column.id)}
                        className="mt-2 text-[11px] text-indigo-600 hover:underline font-semibold"
                      >
                        + Create one
                      </button>
                    </div>
                  )}
                </div>
              )}
            </Droppable>

            {/* Column Footer */}
            <div className="p-2.5 border-t border-slate-200 bg-white/70 rounded-b-2xl">
              <button
                onClick={() => onOpenCreateTask(column.id)}
                className="w-full py-2 px-3 rounded-xl hover:bg-white text-slate-600 hover:text-indigo-600 flex items-center justify-center space-x-1.5 text-xs font-semibold border border-transparent hover:border-slate-200 transition shadow-xs"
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
            className="w-full h-32 border-2 border-dashed border-slate-200 hover:border-indigo-400 rounded-2xl text-slate-500 hover:text-indigo-600 hover:bg-white flex items-center justify-center space-x-2 text-xs font-semibold transition shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Add Column</span>
          </button>
        </div>
      </div>
    </DragDropContext>
  );
}
