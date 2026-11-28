import React, { useState, useEffect, useMemo } from 'react';
import api from './api/client';
import { useAuth } from './context/AuthContext';
import { useSocket } from './context/SocketContext';
import { useToast } from './context/ToastContext';
import AuthPage from './pages/AuthPage';
import Navbar from './components/Navbar';
import KanbanBoard from './components/KanbanBoard';
import ListView from './components/ListView';
import MatrixView from './components/MatrixView';
import InsightsView from './components/InsightsView';
import TaskInspectorDrawer from './components/TaskInspectorDrawer';
import CreateTaskModal from './components/CreateTaskModal';
import CreateProjectModal from './components/CreateProjectModal';
import AiCopilotModal from './components/AiCopilotModal';
import CommandPalette from './components/CommandPalette';
import {
  Kanban,
  List,
  Grid2X2,
  BarChart3,
  Search,
  Loader2,
} from 'lucide-react';

export default function App() {
  const { user, loading: authLoading } = useAuth();
  const { socket, joinProject, leaveProject } = useSocket();
  const { addToast } = useToast();

  const [projects, setProjects] = useState([]);
  const [currentProject, setCurrentProject] = useState(null);
  const [columns, setColumns] = useState([]);
  const [sprints, setSprints] = useState([]);
  const [labels, setLabels] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loadingBoard, setLoadingBoard] = useState(false);

  // View mode: 'board' | 'list' | 'matrix' | 'analytics'
  const [viewMode, setViewMode] = useState('board');

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [sprintFilter, setSprintFilter] = useState('ALL');
  const [labelFilter, setLabelFilter] = useState('ALL');

  // Drawers & Modals
  const [activeTaskId, setActiveTaskId] = useState(null);
  const [createTaskModalOpen, setCreateTaskModalOpen] = useState(false);
  const [targetColumnId, setTargetColumnId] = useState(null);
  const [createProjectModalOpen, setCreateProjectModalOpen] = useState(false);
  const [aiCopilotModalOpen, setAiCopilotModalOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  const fetchUsers = async () => {
    try {
      const res = await api.get('/auth/users');
      setAllUsers(res.data.users || []);
    } catch (e) {
      console.error(e);
    }
  };

  const selectProject = async (proj) => {
    if (currentProject?.id && currentProject.id !== proj.id) {
      leaveProject(currentProject.id);
    }
    setActiveTaskId(null);
    setSprintFilter('ALL');
    setLabelFilter('ALL');
    setLoadingBoard(true);
    try {
      const res = await api.get(`/projects/${proj.id}`);
      const loaded = res.data.project;
      setCurrentProject(loaded);
      setColumns(loaded.columns || []);
      setSprints(loaded.sprints || []);
      setLabels(loaded.labels || []);
      joinProject(proj.id);
    } catch (e) {
      console.error(e);
      addToast('Failed to load project workspace.', 'error');
    } finally {
      setLoadingBoard(false);
    }
  };

  const fetchProjects = async () => {
    try {
      const res = await api.get('/projects');
      const list = res.data.projects || [];
      setProjects(list);
      if (list.length > 0 && !currentProject) {
        selectProject(list[0]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (user) {
      fetchUsers();
      fetchProjects();
    }
  }, [user]);

  // Global Keyboard Shortcuts: Cmd/Ctrl+K, C, Esc
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
        return;
      }

      const tag = e.target.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
        return;
      }

      if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        setCreateTaskModalOpen(true);
      } else if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
        setActiveTaskId(null);
        setCreateTaskModalOpen(false);
        setCreateProjectModalOpen(false);
        setAiCopilotModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Socket.io Real-Time Listeners
  useEffect(() => {
    if (!socket || !currentProject) return;

    const handleTaskMoved = ({ taskId, sourceColumnId, targetColumnId, newOrder }) => {
      setColumns((prevColumns) => {
        let movedTask = null;
        const newCols = prevColumns.map((col) => {
          if (col.id === sourceColumnId) {
            const remaining = col.tasks.filter((t) => {
              if (t.id === taskId) {
                movedTask = { ...t, columnId: targetColumnId };
                return false;
              }
              return true;
            });
            return { ...col, tasks: remaining };
          }
          return col;
        });

        if (!movedTask) return prevColumns;

        return newCols.map((col) => {
          if (col.id === targetColumnId) {
            const targetTasks = [...(col.tasks || [])];
            targetTasks.splice(newOrder, 0, movedTask);
            return { ...col, tasks: targetTasks };
          }
          return col;
        });
      });
    };

    const handleTaskCreated = ({ task, columnId }) => {
      setColumns((prev) =>
        prev.map((col) => {
          if (col.id === columnId) {
            if (col.tasks.some((t) => t.id === task.id)) return col;
            return { ...col, tasks: [...col.tasks, task] };
          }
          return col;
        })
      );
    };

    const handleTaskUpdated = (updatedTask) => {
      setColumns((prev) => {
        const currentCol = prev.find((c) => c.tasks.some((t) => t.id === updatedTask.id));
        if (currentCol && updatedTask.columnId && currentCol.id !== updatedTask.columnId) {
          let moved = null;
          const without = prev.map((c) => {
            if (c.id === currentCol.id) {
              const rest = c.tasks.filter((t) => {
                if (t.id === updatedTask.id) {
                  moved = { ...t, ...updatedTask };
                  return false;
                }
                return true;
              });
              return { ...c, tasks: rest };
            }
            return c;
          });
          if (!moved) return prev;
          return without.map((c) =>
            c.id === updatedTask.columnId ? { ...c, tasks: [...c.tasks, moved] } : c
          );
        }
        return prev.map((col) => ({
          ...col,
          tasks: col.tasks.map((t) => (t.id === updatedTask.id ? { ...t, ...updatedTask } : t)),
        }));
      });
    };

    const handleTaskDeleted = ({ taskId, columnId }) => {
      setColumns((prev) =>
        prev.map((col) =>
          col.id === columnId
            ? { ...col, tasks: col.tasks.filter((t) => t.id !== taskId) }
            : col
        )
      );
      if (activeTaskId === taskId) setActiveTaskId(null);
    };

    const handleColumnCreated = (newCol) => {
      setColumns((prev) => {
        if (prev.some((c) => c.id === newCol.id)) return prev;
        return [...prev, { ...newCol, tasks: [] }];
      });
    };

    const handleSubtaskUpdated = ({ taskId, subtasks }) => {
      setColumns((prev) =>
        prev.map((col) => ({
          ...col,
          tasks: col.tasks.map((t) => (t.id === taskId ? { ...t, subtasks } : t)),
        }))
      );
    };

    const handleSprintCreated = (sprint) => {
      setSprints((prev) => (prev.some((s) => s.id === sprint.id) ? prev : [sprint, ...prev]));
    };

    const handleSprintUpdated = (sprint) => {
      setSprints((prev) => prev.map((s) => (s.id === sprint.id ? sprint : s)));
    };

    const handleSprintDeleted = ({ sprintId }) => {
      setSprints((prev) => prev.filter((s) => s.id !== sprintId));
    };

    const handleLabelCreated = (label) => {
      setLabels((prev) => (prev.some((l) => l.id === label.id) ? prev : [...prev, label]));
    };

    const handleLabelDeleted = ({ labelId }) => {
      setLabels((prev) => prev.filter((l) => l.id !== labelId));
    };

    socket.on('task_moved', handleTaskMoved);
    socket.on('task_created', handleTaskCreated);
    socket.on('task_updated', handleTaskUpdated);
    socket.on('task_deleted', handleTaskDeleted);
    socket.on('column_created', handleColumnCreated);
    socket.on('subtask_updated', handleSubtaskUpdated);
    socket.on('sprint_created', handleSprintCreated);
    socket.on('sprint_updated', handleSprintUpdated);
    socket.on('sprint_deleted', handleSprintDeleted);
    socket.on('label_created', handleLabelCreated);
    socket.on('label_deleted', handleLabelDeleted);

    return () => {
      socket.off('task_moved', handleTaskMoved);
      socket.off('task_created', handleTaskCreated);
      socket.off('task_updated', handleTaskUpdated);
      socket.off('task_deleted', handleTaskDeleted);
      socket.off('column_created', handleColumnCreated);
      socket.off('subtask_updated', handleSubtaskUpdated);
      socket.off('sprint_created', handleSprintCreated);
      socket.off('sprint_updated', handleSprintUpdated);
      socket.off('sprint_deleted', handleSprintDeleted);
      socket.off('label_created', handleLabelCreated);
      socket.off('label_deleted', handleLabelDeleted);
    };
  }, [socket, currentProject?.id, activeTaskId]);

  // Drag and Drop Handler
  const handleDragEnd = async (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;
    if (source.droppableId === destination.droppableId && source.index === destination.index) return;

    const sourceCol = columns.find((c) => c.id === source.droppableId);
    const destCol = columns.find((c) => c.id === destination.droppableId);
    if (!sourceCol || !destCol) return;

    if (source.droppableId === destination.droppableId) {
      const reorderedTasks = Array.from(sourceCol.tasks);
      const [movedItem] = reorderedTasks.splice(source.index, 1);
      reorderedTasks.splice(destination.index, 0, movedItem);

      setColumns(
        columns.map((c) => (c.id === sourceCol.id ? { ...c, tasks: reorderedTasks } : c))
      );

      try {
        await api.post('/tasks/move', {
          taskId: draggableId,
          sourceColumnId: source.droppableId,
          targetColumnId: destination.droppableId,
          newOrder: destination.index,
          orderedTaskIds: reorderedTasks.map((t) => t.id),
        });
      } catch (err) {
        console.error(err);
        addToast('Failed to reorder task.', 'error');
      }
      return;
    }

    const sourceTasks = Array.from(sourceCol.tasks);
    const destTasks = Array.from(destCol.tasks || []);
    const [movedItem] = sourceTasks.splice(source.index, 1);
    const updatedMovedItem = { ...movedItem, columnId: destCol.id };
    destTasks.splice(destination.index, 0, updatedMovedItem);

    setColumns(
      columns.map((c) => {
        if (c.id === sourceCol.id) return { ...c, tasks: sourceTasks };
        if (c.id === destCol.id) return { ...c, tasks: destTasks };
        return c;
      })
    );

    try {
      await api.post('/tasks/move', {
        taskId: draggableId,
        sourceColumnId: source.droppableId,
        targetColumnId: destination.droppableId,
        newOrder: destination.index,
        orderedTaskIds: destTasks.map((t) => t.id),
      });
    } catch (err) {
      console.error(err);
      addToast('Failed to move task.', 'error');
    }
  };

  const handleTaskCreated = (newTask, columnId) => {
    setColumns((prev) =>
      prev.map((c) => {
        if (c.id !== columnId) return c;
        if (c.tasks.some((t) => t.id === newTask.id)) return c;
        return { ...c, tasks: [...c.tasks, newTask] };
      })
    );
  };

  const handleTaskUpdated = (updatedTask) => {
    setColumns((prev) => {
      const currentCol = prev.find((c) => c.tasks.some((t) => t.id === updatedTask.id));
      if (currentCol && updatedTask.columnId && currentCol.id !== updatedTask.columnId) {
        let moved = null;
        const without = prev.map((c) => {
          if (c.id === currentCol.id) {
            const rest = c.tasks.filter((t) => {
              if (t.id === updatedTask.id) {
                moved = { ...t, ...updatedTask };
                return false;
              }
              return true;
            });
            return { ...c, tasks: rest };
          }
          return c;
        });
        if (!moved) return prev;
        return without.map((c) =>
          c.id === updatedTask.columnId ? { ...c, tasks: [...c.tasks, moved] } : c
        );
      }
      return prev.map((c) => ({
        ...c,
        tasks: c.tasks.map((t) => (t.id === updatedTask.id ? { ...t, ...updatedTask } : t)),
      }));
    });
  };

  const handleTaskDeleted = (taskId) => {
    setColumns((prev) =>
      prev.map((c) => ({
        ...c,
        tasks: c.tasks.filter((t) => t.id !== taskId),
      }))
    );
  };

  const handleAddColumn = async (name) => {
    try {
      const res = await api.post('/columns', {
        projectId: currentProject.id,
        name,
      });
      setColumns((prev) => {
        if (prev.some((c) => c.id === res.data.column.id)) return prev;
        return [...prev, { ...res.data.column, tasks: [] }];
      });
      addToast(`Column "${name}" added.`, 'success');
    } catch (e) {
      console.error(e);
      addToast('Failed to add column.', 'error');
    }
  };

  const handleAddMember = async (userId) => {
    try {
      const res = await api.post(`/projects/${currentProject.id}/members`, { userId });
      setCurrentProject((prev) => ({
        ...prev,
        members: [...(prev.members || []), res.data.member],
      }));
      addToast('Member added to project.', 'success');
    } catch (e) {
      console.error(e);
      addToast('Failed to add member.', 'error');
    }
  };

  const allFlattenedTasks = useMemo(() => {
    return columns.flatMap((c) => c.tasks || []);
  }, [columns]);

  const taskMatchesFilters = (t) => {
    const matchesSearch =
      !searchQuery ||
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      `${currentProject?.key}-${t.taskNumber}`.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;

    const matchesSprint =
      sprintFilter === 'ALL' ||
      (sprintFilter === 'BACKLOG' ? !t.sprintId : t.sprintId === sprintFilter);

    const matchesLabel =
      labelFilter === 'ALL' ||
      (t.labels || []).some((tl) => (tl.labelId || tl.label?.id) === labelFilter);

    return matchesSearch && matchesPriority && matchesSprint && matchesLabel;
  };

  const filteredTasks = useMemo(
    () => allFlattenedTasks.filter(taskMatchesFilters),
    [allFlattenedTasks, searchQuery, priorityFilter, sprintFilter, labelFilter, currentProject?.key]
  );

  const filteredColumns = useMemo(
    () =>
      columns.map((c) => ({
        ...c,
        tasks: (c.tasks || []).filter(taskMatchesFilters),
      })),
    [columns, searchQuery, priorityFilter, sprintFilter, labelFilter, currentProject?.key]
  );

  const totalTasksCount = filteredTasks.length;
  const doneColIds = useMemo(
    () => new Set(columns.filter((c) => c.name.toLowerCase() === 'done').map((c) => c.id)),
    [columns]
  );
  const doneTasksCount = filteredTasks.filter((t) => doneColIds.has(t.columnId)).length;
  const progressPercent = totalTasksCount > 0 ? Math.round((doneTasksCount / totalTasksCount) * 100) : 0;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <Loader2 className="w-6 h-6 text-signal animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  const navTabs = [
    { id: 'board', label: 'Board', icon: Kanban },
    { id: 'list', label: 'List', icon: List },
    { id: 'matrix', label: 'Matrix', icon: Grid2X2 },
    { id: 'analytics', label: 'Insights', icon: BarChart3 },
  ];

  return (
    <div className="h-screen bg-canvas text-ink-primary flex flex-col overflow-hidden">
      {/* 1. Top Command Bar */}
      <Navbar
        projects={projects}
        currentProject={currentProject}
        sprints={sprints}
        sprintFilter={sprintFilter}
        onSelectSprintFilter={setSprintFilter}
        onSelectProject={selectProject}
        onOpenCreateProject={() => setCreateProjectModalOpen(true)}
        onOpenCreateTask={(colId) => {
          setTargetColumnId(colId || null);
          setCreateTaskModalOpen(true);
        }}
        onOpenAiCopilot={() => setAiCopilotModalOpen(true)}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        allUsers={allUsers}
        onAddMember={handleAddMember}
      />

      {/* 2. Sub-Toolbar (44px) */}
      <div className="min-h-[44px] border-b border-hairline bg-surface px-4 lg:px-6 flex flex-wrap items-center justify-between gap-3 py-1.5 shrink-0">
        {/* View Switcher */}
        <div className="flex items-center gap-1" role="tablist" aria-label="Workspace views">
          {navTabs.map((tab) => {
            const Icon = tab.icon;
            const active = viewMode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setViewMode(tab.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold border-b-2 transition-colors ${
                  active
                    ? 'border-signal text-ink-primary'
                    : 'border-transparent text-ink-muted hover:text-ink-primary'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 flex-1 justify-end max-w-3xl">
          <div className="relative w-44 sm:w-56">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter tasks..."
              className="w-full bg-canvas border border-hairline rounded pl-8 pr-2.5 py-1 text-xs text-ink-primary placeholder:text-ink-muted focus:bg-surface focus:border-ink-primary outline-none transition-colors"
            />
          </div>

          <select
            aria-label="Filter by cycle"
            value={sprintFilter}
            onChange={(e) => setSprintFilter(e.target.value)}
            className="bg-canvas border border-hairline rounded px-2 py-1 text-xs font-medium text-ink-primary focus:border-ink-primary outline-none"
          >
            <option value="ALL">All Cycles</option>
            <option value="BACKLOG">Backlog (No Cycle)</option>
            {sprints.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by label"
            value={labelFilter}
            onChange={(e) => setLabelFilter(e.target.value)}
            className="bg-canvas border border-hairline rounded px-2 py-1 text-xs font-medium text-ink-primary focus:border-ink-primary outline-none"
          >
            <option value="ALL">All Labels</option>
            {labels.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-canvas border border-hairline rounded px-2 py-1 text-xs font-medium text-ink-primary focus:border-ink-primary outline-none"
          >
            <option value="ALL">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          {/* Tabular Progress */}
          <div className="hidden xl:flex items-center gap-2.5 pl-2 border-l border-hairline">
            <span className="font-mono text-[11px] font-semibold text-ink-secondary tabular-nums">
              {doneTasksCount}/{totalTasksCount} ({progressPercent}%)
            </span>
            <div className="w-16 h-1.5 bg-subtle rounded-full overflow-hidden">
              <div
                className="h-full bg-status-done transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3. Main Workspace + Split-Pane Inspector */}
      <main className="flex-1 flex min-h-0 overflow-hidden">
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          {loadingBoard ? (
            <div className="flex-1 flex items-center justify-center">
              <Loader2 className="w-6 h-6 text-signal animate-spin" />
            </div>
          ) : viewMode === 'board' ? (
            <KanbanBoard
              columns={filteredColumns}
              projectKey={currentProject?.key || 'PRJ'}
              activeTaskId={activeTaskId}
              onDragEnd={handleDragEnd}
              onTaskClick={(task) => setActiveTaskId(task.id)}
              onOpenCreateTask={(colId) => {
                setTargetColumnId(colId);
                setCreateTaskModalOpen(true);
              }}
              onAddColumn={handleAddColumn}
            />
          ) : viewMode === 'list' ? (
            <ListView
              tasks={filteredTasks}
              columns={columns}
              projectKey={currentProject?.key || 'PRJ'}
              activeTaskId={activeTaskId}
              onTaskClick={(task) => setActiveTaskId(task.id)}
              onOpenCreateTask={() => setCreateTaskModalOpen(true)}
            />
          ) : viewMode === 'matrix' ? (
            <MatrixView
              tasks={filteredTasks}
              columns={columns}
              allUsers={allUsers}
              projectKey={currentProject?.key || 'PRJ'}
              activeTaskId={activeTaskId}
              onTaskClick={(task) => setActiveTaskId(task.id)}
            />
          ) : (
            <InsightsView
              projectId={currentProject?.id}
              projectKey={currentProject?.key || 'PRJ'}
              columns={columns}
              allTasks={allFlattenedTasks}
              sprints={sprints}
              labels={labels}
              onSprintCreated={(s) =>
                setSprints((prev) => (prev.some((x) => x.id === s.id) ? prev : [s, ...prev]))
              }
              onSprintUpdated={(s) =>
                setSprints((prev) => prev.map((x) => (x.id === s.id ? s : x)))
              }
              onLabelCreated={(l) =>
                setLabels((prev) => (prev.some((x) => x.id === l.id) ? prev : [...prev, l]))
              }
              onLabelDeleted={(labelId) =>
                setLabels((prev) => prev.filter((l) => l.id !== labelId))
              }
              onTaskClick={(task) => setActiveTaskId(task.id)}
            />
          )}
        </div>

        {/* Split-Pane Task Inspector Drawer */}
        {activeTaskId && (
          <TaskInspectorDrawer
            taskId={activeTaskId}
            projectId={currentProject?.id}
            projectKey={currentProject?.key || 'PRJ'}
            columns={columns}
            sprints={sprints}
            projectLabels={labels}
            allUsers={allUsers}
            onClose={() => setActiveTaskId(null)}
            onTaskUpdated={handleTaskUpdated}
            onTaskDeleted={handleTaskDeleted}
            onLabelCreated={(l) =>
              setLabels((prev) => (prev.some((x) => x.id === l.id) ? prev : [...prev, l]))
            }
          />
        )}
      </main>

      {/* Command Palette */}
      <CommandPalette
        open={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
        tasks={allFlattenedTasks}
        projects={projects}
        currentProject={currentProject}
        onSelectTask={(id) => setActiveTaskId(id)}
        onSelectView={(v) => setViewMode(v)}
        onSelectProject={selectProject}
        onOpenCreateTask={(colId) => {
          setTargetColumnId(colId);
          setCreateTaskModalOpen(true);
        }}
        onOpenAiCopilot={() => setAiCopilotModalOpen(true)}
        onSetPriorityFilter={setPriorityFilter}
      />

      {/* Create Task Modal */}
      {createTaskModalOpen && (
        <CreateTaskModal
          projectId={currentProject?.id}
          columnId={targetColumnId}
          columns={columns}
          sprints={sprints}
          projectLabels={labels}
          allUsers={allUsers}
          onClose={() => setCreateTaskModalOpen(false)}
          onTaskCreated={handleTaskCreated}
        />
      )}

      {/* Create Project Modal */}
      {createProjectModalOpen && (
        <CreateProjectModal
          allUsers={allUsers}
          onClose={() => setCreateProjectModalOpen(false)}
          onProjectCreated={(newProject) => {
            setProjects((prev) => [newProject, ...prev]);
            selectProject(newProject);
          }}
        />
      )}

      {/* AI Copilot Modal */}
      {aiCopilotModalOpen && (
        <AiCopilotModal
          currentProject={currentProject}
          columns={columns}
          allUsers={allUsers}
          onClose={() => setAiCopilotModalOpen(false)}
          onTasksBatchCreated={(newItems) => {
            setColumns((prev) => {
              let updated = [...prev];
              for (const item of newItems) {
                const task = item.task || item;
                const colId = item.columnId || task.columnId;
                updated = updated.map((c) =>
                  c.id === colId && !c.tasks.some((t) => t.id === task.id)
                    ? { ...c, tasks: [...c.tasks, task] }
                    : c
                );
              }
              return updated;
            });
          }}
        />
      )}
    </div>
  );
}
