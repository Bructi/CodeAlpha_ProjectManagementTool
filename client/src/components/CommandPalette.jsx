import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, Kanban, List, Grid2X2, BarChart3, Plus, Sparkles, Folder, ArrowRight } from 'lucide-react';

export default function CommandPalette({
  open,
  onClose,
  tasks,
  projects,
  currentProject,
  onSelectTask,
  onSelectView,
  onSelectProject,
  onOpenCreateTask,
  onOpenAiCopilot,
  onSetPriorityFilter,
}) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    const results = [];

    // Actions
    const actions = [
      { id: 'act-new-task', group: 'Actions', label: 'Create New Task', shortcut: 'C', icon: Plus, run: () => onOpenCreateTask(null) },
      { id: 'act-ai', group: 'Actions', label: 'Open AI Copilot', icon: Sparkles, run: () => onOpenAiCopilot() },
      { id: 'act-view-board', group: 'Views', label: 'Switch to Board View', icon: Kanban, run: () => onSelectView('board') },
      { id: 'act-view-list', group: 'Views', label: 'Switch to List View', icon: List, run: () => onSelectView('list') },
      { id: 'act-view-matrix', group: 'Views', label: 'Switch to Priority & Workload Matrix', icon: Grid2X2, run: () => onSelectView('matrix') },
      { id: 'act-view-insights', group: 'Views', label: 'Switch to Insights & Cycles', icon: BarChart3, run: () => onSelectView('analytics') },
      { id: 'act-filter-urgent', group: 'Filters', label: 'Filter: Urgent Priority Only', icon: ArrowRight, run: () => onSetPriorityFilter('URGENT') },
      { id: 'act-filter-all', group: 'Filters', label: 'Clear Priority Filter', icon: ArrowRight, run: () => onSetPriorityFilter('ALL') },
    ];

    actions.forEach((a) => {
      if (!q || a.label.toLowerCase().includes(q) || a.group.toLowerCase().includes(q)) {
        results.push(a);
      }
    });

    // Projects
    (projects || []).forEach((p) => {
      if (p.id === currentProject?.id) return;
      if (!q || p.name.toLowerCase().includes(q) || p.key.toLowerCase().includes(q)) {
        results.push({
          id: `proj-${p.id}`,
          group: 'Projects',
          label: `Switch to ${p.name} [${p.key}]`,
          icon: Folder,
          run: () => onSelectProject(p),
        });
      }
    });

    // Tasks
    const matchingTasks = (tasks || []).filter((t) => {
      if (!q) return true;
      const key = `${currentProject?.key || 'PRJ'}-${t.taskNumber}`.toLowerCase();
      return t.title.toLowerCase().includes(q) || key.includes(q);
    });

    matchingTasks.slice(0, 8).forEach((t) => {
      results.push({
        id: `task-${t.id}`,
        group: 'Tasks',
        label: `${currentProject?.key || 'PRJ'}-${t.taskNumber}  ${t.title}`,
        meta: t.priority,
        run: () => onSelectTask(t.id),
      });
    });

    return results;
  }, [query, tasks, projects, currentProject, onOpenCreateTask, onOpenAiCopilot, onSelectView, onSelectProject, onSelectTask, onSetPriorityFilter]);

  useEffect(() => {
    setActiveIndex(0);
  }, [items.length]);

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (items.length ? (prev + 1) % items.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (items.length ? (prev - 1 + items.length) % items.length : 0));
    } else if (e.key === 'Enter' && items[activeIndex]) {
      e.preventDefault();
      items[activeIndex].run();
      onClose();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 bg-ink-primary/30 z-50 flex items-start justify-center pt-[12vh] px-4">
      <div className="fixed inset-0" onClick={onClose} />
      <div
        role="dialog"
        aria-label="Command Palette"
        className="relative z-10 w-full max-w-xl bg-surface border border-border-strong rounded-md shadow-popover overflow-hidden"
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-hairline bg-canvas">
          <Search className="w-4 h-4 text-ink-muted shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a command, task key (PLS-1), or view..."
            className="flex-1 bg-transparent text-xs text-ink-primary placeholder:text-ink-muted outline-none"
          />
          <kbd className="font-mono text-[10px] text-ink-muted bg-surface border border-hairline px-1.5 py-0.5 rounded">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-hairline">
          {items.length === 0 ? (
            <div className="py-10 text-center text-xs text-ink-muted">
              No matching commands or tasks.
            </div>
          ) : (
            items.map((item, idx) => {
              const Icon = item.icon;
              const isActive = idx === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => {
                    item.run();
                    onClose();
                  }}
                  className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 text-xs transition-colors ${
                    isActive ? 'bg-signal-tint/50 text-ink-primary' : 'text-ink-secondary hover:bg-canvas'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {Icon ? (
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${isActive ? 'text-signal' : 'text-ink-muted'}`} />
                    ) : (
                      <span className="w-1.5 h-1.5 rounded-[1px] bg-signal shrink-0" />
                    )}
                    <span className="font-medium truncate">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {item.meta && (
                      <span className="font-mono text-[10px] text-ink-muted">{item.meta}</span>
                    )}
                    <span className="font-mono text-[10px] text-ink-muted bg-subtle px-1.5 py-0.5 rounded border border-hairline">
                      {item.group}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
