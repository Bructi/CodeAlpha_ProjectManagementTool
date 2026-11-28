import React, { useState } from 'react';
import { DragDropContext, Droppable } from '@hello-pangea/dnd';
import { Plus, Check, X } from 'lucide-react';
import TaskCard from './TaskCard';

export default function KanbanBoard({
  columns,
  projectKey,
  activeTaskId,
  onDragEnd,
  onTaskClick,
  onOpenCreateTask,
  onAddColumn,
}) {
  const [addingCol, setAddingCol] = useState(false);
  const [newColName, setNewColName] = useState('');

  const handleSubmitColumn = async (e) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    await onAddColumn(newColName.trim());
    setNewColName('');
    setAddingCol(false);
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="flex-1 overflow-x-auto p-5 flex gap-4 items-stretch min-h-0">
        {columns.map((column) => {
          const isDoneCol = column.name.toLowerCase() === 'done';
          const isProgressCol = column.name.toLowerCase().includes('progress');
          const dotColor = isDoneCol
            ? 'bg-status-done'
            : isProgressCol
            ? 'bg-status-progress'
            : 'bg-ink-muted';

          return (
            <div
              key={column.id}
              className="w-[304px] flex-shrink-0 bg-subtle border border-hairline rounded-md flex flex-col max-h-full"
            >
              {/* Column Header */}
              <div className="px-3.5 py-2.5 border-b border-hairline flex items-center justify-between bg-surface rounded-t-md">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2 h-2 rounded-[2px] shrink-0 ${dotColor}`} />
                  <h3 className="text-xs font-semibold text-ink-primary truncate">
                    {column.name}
                  </h3>
                  <span className="font-mono text-[11px] font-medium text-ink-secondary bg-subtle border border-hairline px-1.5 py-0.2 rounded tabular-nums">
                    {column.tasks?.length || 0}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenCreateTask(column.id)}
                  aria-label={`Add task to ${column.name}`}
                  className="w-7 h-7 flex items-center justify-center text-ink-muted hover:text-ink-primary hover:bg-subtle rounded transition-colors"
                  title={`Add task to ${column.name}`}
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
                    className={`flex-1 p-2.5 overflow-y-auto space-y-2.5 transition-colors ${
                      snapshot.isDraggingOver ? 'bg-signal-tint/40' : ''
                    }`}
                  >
                    {column.tasks?.map((task, index) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        index={index}
                        projectKey={projectKey}
                        isSelected={activeTaskId === task.id}
                        onClick={() => onTaskClick(task)}
                      />
                    ))}
                    {provided.placeholder}

                    {column.tasks?.length === 0 && !snapshot.isDraggingOver && (
                      <div className="h-28 border border-dashed border-border-strong rounded-md flex flex-col items-center justify-center text-xs text-ink-muted p-4 text-center">
                        <span>No tasks in {column.name}</span>
                        <button
                          type="button"
                          onClick={() => onOpenCreateTask(column.id)}
                          className="mt-1.5 text-[11px] text-signal hover:underline font-semibold"
                        >
                          Add task
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </Droppable>

              {/* Column Footer */}
              <div className="p-2 border-t border-hairline bg-surface/60 rounded-b-md">
                <button
                  type="button"
                  onClick={() => onOpenCreateTask(column.id)}
                  className="w-full py-1.5 px-2.5 rounded hover:bg-surface text-ink-secondary hover:text-ink-primary flex items-center justify-center gap-1.5 text-xs font-medium border border-transparent hover:border-hairline transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add task</span>
                </button>
              </div>
            </div>
          );
        })}

        {/* Add Column Inline */}
        <div className="w-[280px] flex-shrink-0">
          {addingCol ? (
            <form
              onSubmit={handleSubmitColumn}
              className="bg-surface border border-border-strong rounded-md p-3 space-y-2.5"
            >
              <label htmlFor="new-col-name" className="block text-xs font-semibold text-ink-primary">
                Column title
              </label>
              <input
                id="new-col-name"
                type="text"
                autoFocus
                value={newColName}
                onChange={(e) => setNewColName(e.target.value)}
                placeholder="e.g. QA Review"
                className="w-full bg-canvas border border-hairline rounded px-2.5 py-1.5 text-xs text-ink-primary focus:border-ink-primary outline-none"
              />
              <div className="flex items-center justify-end gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setAddingCol(false);
                    setNewColName('');
                  }}
                  className="px-2.5 py-1 rounded text-xs text-ink-secondary hover:bg-subtle transition-colors flex items-center gap-1"
                >
                  <X className="w-3 h-3" />
                  <span>Cancel</span>
                </button>
                <button
                  type="submit"
                  disabled={!newColName.trim()}
                  className="px-2.5 py-1 rounded bg-signal hover:bg-signal-hover disabled:opacity-50 text-white text-xs font-semibold transition-colors flex items-center gap-1"
                >
                  <Check className="w-3 h-3" />
                  <span>Create</span>
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAddingCol(true)}
              className="w-full h-24 border border-dashed border-border-strong hover:border-ink-primary rounded-md text-ink-secondary hover:text-ink-primary hover:bg-surface flex items-center justify-center gap-2 text-xs font-semibold transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add column</span>
            </button>
          )}
        </div>
      </div>
    </DragDropContext>
  );
}
