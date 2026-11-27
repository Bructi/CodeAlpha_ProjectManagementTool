import React, { useState, useEffect, useMemo } from 'react';
import api from './api/client';
import { useAuth } from './context/AuthContext';
import { useSocket } from './context/SocketContext';
import AuthPage from './pages/AuthPage';
import Navbar from './components/Navbar';
import KanbanBoard from './components/KanbanBoard';
import ListView from './components/ListView';
import TaskModal from './components/TaskModal';
import CreateTaskModal from './components/CreateTaskModal';
import CreateProjectModal from './components/CreateProjectModal';
import AiCopilotModal from './components/AiCopilotModal';
import { 
  Kanban, 
  List, 
  Search, 
  BarChart3, 
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  Sparkles
} from 'lucide-react';

export default function App() {
  const { user, loading: authLoading } = useAuth();
  const { socket, joinProject, leaveProject } = useSocket();

  const [projects, setProjects] = useState([]);
  const [currentProject, setCurrentProject] = useState(null);
  const [columns, setColumns] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loadingBoard, setLoadingBoard] = useState(false);

  // View mode: 'board' | 'list' | 'analytics'
  const [viewMode, setViewMode] = useState('board');
  
  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');

  // Modals state
  const [activeTaskId, setActiveTaskId] = useState(null);
  const [createTaskModalOpen, setCreateTaskModalOpen] = useState(false);
  const [targetColumnId, setTargetColumnId] = useState(null);
  const [createProjectModalOpen, setCreateProjectModalOpen] = useState(false);
  const [aiCopilotModalOpen, setAiCopilotModalOpen] = useState(false);

  // Fetch all users
  const fetchUsers = async () => {
    try {
      const res = await api.get('/auth/users');
      setAllUsers(res.data.users || []);
    } catch (e) {
      console.error(e);
    }
  };

  // Fetch projects
  const fetchProjects = async () => {
    try {
      const res = await api.get('/projects');
      setProjects(res.data.projects || []);
      if (res.data.projects?.length > 0 && !currentProject) {
        selectProject(res.data.projects[0]);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Select project & load board details
  const selectProject = async (proj) => {
    if (currentProject?.id) {
      leaveProject(currentProject.id);
    }
    setLoadingBoard(true);
    try {
      const res = await api.get(`/projects/${proj.id}`);
      setCurrentProject(res.data.project);
      setColumns(res.data.project.columns || []);
      joinProject(proj.id);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingBoard(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchUsers();
      fetchProjects();
    }
  }, [user]);

  // Keyboard shortcut listener: 'c' opens create task modal, 'esc' closes modal
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') {
        return;
      }
      if (e.key === 'c' || e.key === 'C') {
        e.preventDefault();
        setCreateTaskModalOpen(true);
      }
      if (e.key === 'Escape') {
        setActiveTaskId(null);
        setCreateTaskModalOpen(false);
        setCreateProjectModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // WebSockets Real-Time Listeners
  useEffect(() => {
    if (!socket || !currentProject) return;

    socket.on('task_moved', ({ taskId, sourceColumnId, targetColumnId, newOrder }) => {
      setColumns(prevColumns => {
        let movedTask = null;
        const newCols = prevColumns.map(col => {
          if (col.id === sourceColumnId) {
            const remainingTasks = col.tasks.filter(t => {
              if (t.id === taskId) {
                movedTask = { ...t, columnId: targetColumnId };
                return false;
              }
              return true;
            });
            return { ...col, tasks: remainingTasks };
          }
          return col;
        });

        if (!movedTask) return prevColumns;

        return newCols.map(col => {
          if (col.id === targetColumnId) {
            const targetTasks = [...(col.tasks || [])];
            targetTasks.splice(newOrder, 0, movedTask);
            return { ...col, tasks: targetTasks };
          }
          return col;
        });
      });
    });

    socket.on('task_created', ({ task, columnId }) => {
      setColumns(prevColumns =>
        prevColumns.map(col => {
          if (col.id === columnId) {
            if (col.tasks.some(t => t.id === task.id)) return col;
            return { ...col, tasks: [...col.tasks, task] };
          }
          return col;
        })
      );
    });

    socket.on('task_updated', (updatedTask) => {
      setColumns(prevColumns =>
        prevColumns.map(col => ({
          ...col,
          tasks: col.tasks.map(t => t.id === updatedTask.id ? { ...t, ...updatedTask } : t)
        }))
      );
    });

    socket.on('task_deleted', ({ taskId, columnId }) => {
      setColumns(prevColumns =>
        prevColumns.map(col =>
          col.id === columnId
            ? { ...col, tasks: col.tasks.filter(t => t.id !== taskId) }
            : col
        )
      );
    });

    socket.on('column_created', (newCol) => {
      setColumns(prev => [...prev, { ...newCol, tasks: [] }]);
    });

    return () => {
      socket.off('task_moved');
      socket.off('task_created');
      socket.off('task_updated');
      socket.off('task_deleted');
      socket.off('column_created');
    };
  }, [socket, currentProject?.id]);

  // Drag and Drop Handler
  const handleDragEnd = async (result) => {
    const { source, destination, draggableId } = result;
    if (!destination) return;

    if (
      source.droppableId === destination.droppableId &&
      source.index === destination.index
    ) {
      return;
    }

    const sourceCol = columns.find(c => c.id === source.droppableId);
    const destCol = columns.find(c => c.id === destination.droppableId);

    if (!sourceCol || !destCol) return;

    if (source.droppableId === destination.droppableId) {
      const reorderedTasks = Array.from(sourceCol.tasks);
      const [movedItem] = reorderedTasks.splice(source.index, 1);
      reorderedTasks.splice(destination.index, 0, movedItem);

      const newColumns = columns.map(c =>
        c.id === sourceCol.id ? { ...c, tasks: reorderedTasks } : c
      );
      setColumns(newColumns);

      try {
        await api.post('/tasks/move', {
          taskId: draggableId,
          sourceColumnId: source.droppableId,
          targetColumnId: destination.droppableId,
          newOrder: destination.index,
          orderedTaskIds: reorderedTasks.map(t => t.id)
        });
      } catch (err) {
        console.error(err);
      }
      return;
    }

    const sourceTasks = Array.from(sourceCol.tasks);
    const destTasks = Array.from(destCol.tasks || []);
    const [movedItem] = sourceTasks.splice(source.index, 1);
    const updatedMovedItem = { ...movedItem, columnId: destCol.id };
    destTasks.splice(destination.index, 0, updatedMovedItem);

    const newColumns = columns.map(c => {
      if (c.id === sourceCol.id) return { ...c, tasks: sourceTasks };
      if (c.id === destCol.id) return { ...c, tasks: destTasks };
      return c;
    });
    setColumns(newColumns);

    try {
      await api.post('/tasks/move', {
        taskId: draggableId,
        sourceColumnId: source.droppableId,
        targetColumnId: destination.droppableId,
        newOrder: destination.index,
        orderedTaskIds: destTasks.map(t => t.id)
      });
    } catch (err) {
      console.error(err);
    }
  };

  const handleTaskCreated = (newTask, columnId) => {
    setColumns(prev =>
      prev.map(c =>
        c.id === columnId ? { ...c, tasks: [...c.tasks, newTask] } : c
      )
    );
  };

  const handleTaskUpdated = (updatedTask) => {
    setColumns(prev =>
      prev.map(c => ({
        ...c,
        tasks: c.tasks.map(t => t.id === updatedTask.id ? { ...t, ...updatedTask } : t)
      }))
    );
  };

  const handleTaskDeleted = (taskId) => {
    setColumns(prev =>
      prev.map(c => ({
        ...c,
        tasks: c.tasks.filter(t => t.id !== taskId)
      }))
    );
  };

  const handleAddColumn = async () => {
    const name = window.prompt('Enter new column title:');
    if (!name || !name.trim()) return;

    try {
      const res = await api.post('/columns', {
        projectId: currentProject.id,
        name: name.trim()
      });
      setColumns(prev => [...prev, { ...res.data.column, tasks: [] }]);
    } catch (e) {
      console.error(e);
    }
  };

  const handleAddMember = async (userId) => {
    try {
      const res = await api.post(`/projects/${currentProject.id}/members`, { userId });
      setCurrentProject(prev => ({
        ...prev,
        members: [...prev.members, res.data.member]
      }));
      alert('Member successfully added to project!');
    } catch (e) {
      console.error(e);
    }
  };

  // Filtered tasks computation
  const allFlattenedTasks = useMemo(() => {
    return columns.flatMap(c => c.tasks || []);
  }, [columns]);

  const filteredTasks = useMemo(() => {
    return allFlattenedTasks.filter(t => {
      const matchesSearch = !searchQuery || 
        t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        `${currentProject?.key}-${t.taskNumber}`.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;

      return matchesSearch && matchesPriority;
    });
  }, [allFlattenedTasks, searchQuery, priorityFilter, currentProject?.key]);

  // Filtered columns for Kanban view
  const filteredColumns = useMemo(() => {
    return columns.map(c => ({
      ...c,
      tasks: (c.tasks || []).filter(t => {
        const matchesSearch = !searchQuery || 
          t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          `${currentProject?.key}-${t.taskNumber}`.toLowerCase().includes(searchQuery.toLowerCase());
        
        const matchesPriority = priorityFilter === 'ALL' || t.priority === priorityFilter;

        return matchesSearch && matchesPriority;
      })
    }));
  }, [columns, searchQuery, priorityFilter, currentProject?.key]);

  // Project Progress stats
  const totalTasksCount = allFlattenedTasks.length;
  const doneTasksCount = columns.find(c => c.name.toLowerCase() === 'done')?.tasks?.length || 0;
  const progressPercent = totalTasksCount > 0 ? Math.round((doneTasksCount / totalTasksCount) * 100) : 0;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col font-sans select-none">
      {/* 1. Primary Top Navigation */}
      <Navbar
        projects={projects}
        currentProject={currentProject}
        onSelectProject={selectProject}
        onOpenCreateProject={() => setCreateProjectModalOpen(true)}
        onOpenCreateTask={(colId) => {
          setTargetColumnId(colId || null);
          setCreateTaskModalOpen(true);
        }}
        onOpenAiCopilot={() => setAiCopilotModalOpen(true)}
        allUsers={allUsers}
        onAddMember={handleAddMember}
      />

      {/* 2. Workspace Subheader Toolbar */}
      <div className="border-b border-slate-200 bg-white px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 sticky top-14 z-20 shadow-xs">
        {/* Left: View Mode Toggle */}
        <div className="flex items-center space-x-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
          <button
            onClick={() => setViewMode('board')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === 'board'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Kanban className="w-3.5 h-3.5" />
            <span>Board</span>
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === 'list'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>List</span>
          </button>
          <button
            onClick={() => setViewMode('analytics')}
            className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
              viewMode === 'analytics'
                ? 'bg-white text-indigo-700 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Insights</span>
          </button>

          <div className="h-4 w-px bg-slate-300 mx-1" />

          {/* Quick AI Sprint Briefing Action */}
          <button
            onClick={() => setAiCopilotModalOpen(true)}
            className="flex items-center space-x-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold text-indigo-700 bg-indigo-50/80 hover:bg-indigo-100 border border-indigo-200/80 transition"
            title="Open AI Sprint Intelligence"
          >
            <Sparkles className="w-3.5 h-3.5 text-indigo-600 animate-pulse" />
            <span>AI Copilot</span>
          </button>
        </div>

        {/* Center: Search & Filter Controls */}
        <div className="flex items-center space-x-2.5 flex-1 max-w-md">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tasks..."
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-8 pr-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-indigo-600 focus:ring-1 focus:ring-indigo-600 outline-none transition"
            />
          </div>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:bg-white focus:border-indigo-600 outline-none cursor-pointer"
          >
            <option value="ALL">All Priorities</option>
            <option value="URGENT">Urgent</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </div>

        {/* Right: Progress Meter */}
        <div className="hidden lg:flex items-center space-x-3 bg-slate-100 px-3 py-1.5 rounded-xl border border-slate-200">
          <div className="flex flex-col text-right">
            <span className="text-[11px] font-bold text-slate-900">
              {doneTasksCount} / {totalTasksCount} completed
            </span>
            <span className="text-[10px] text-indigo-700 font-semibold">{progressPercent}% progress</span>
          </div>
          <div className="w-20 h-2 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 transition-all duration-300 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* 3. Main Viewport Container */}
      <main className="flex-1 flex overflow-hidden">
        {loadingBoard ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-8 h-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
          </div>
        ) : viewMode === 'board' ? (
          <KanbanBoard
            columns={filteredColumns}
            projectKey={currentProject?.key || 'PRJ'}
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
            onTaskClick={(task) => setActiveTaskId(task.id)}
            onOpenCreateTask={() => setCreateTaskModalOpen(true)}
          />
        ) : (
          /* Analytics & Insights View */
          <div className="flex-1 p-8 overflow-y-auto max-w-6xl mx-auto w-full space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-card">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-500 uppercase">Total Velocity</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-black text-slate-900">{totalTasksCount} Tasks</div>
                <div className="text-xs text-slate-500 mt-1">{doneTasksCount} marked complete</div>
              </div>

              <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-card">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-500 uppercase">Active Columns</span>
                  <Clock className="w-4 h-4 text-indigo-600" />
                </div>
                <div className="text-2xl font-black text-slate-900">{columns.length} Columns</div>
                <div className="text-xs text-slate-500 mt-1">Full workflow lifecycle</div>
              </div>

              <div className="bg-white border border-slate-200 p-5 rounded-2xl shadow-card">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-500 uppercase">Urgent Blockers</span>
                  <AlertTriangle className="w-4 h-4 text-rose-500" />
                </div>
                <div className="text-2xl font-black text-rose-600">
                  {allFlattenedTasks.filter(t => t.priority === 'URGENT').length} Urgent
                </div>
                <div className="text-xs text-slate-500 mt-1">Requires immediate attention</div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-card">
              <h3 className="text-sm font-bold text-slate-900 mb-4">Task Distribution by Column</h3>
              <div className="space-y-3">
                {columns.map(col => {
                  const count = col.tasks?.length || 0;
                  const pct = totalTasksCount > 0 ? Math.round((count / totalTasksCount) * 100) : 0;
                  return (
                    <div key={col.id} className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold">
                        <span className="text-slate-900">{col.name}</span>
                        <span className="text-slate-500">{count} tasks ({pct}%)</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Slide-over Task Details Modal */}
      {activeTaskId && (
        <TaskModal
          taskId={activeTaskId}
          projectKey={currentProject?.key || 'PRJ'}
          columns={columns}
          allUsers={allUsers}
          onClose={() => setActiveTaskId(null)}
          onTaskUpdated={handleTaskUpdated}
          onTaskDeleted={handleTaskDeleted}
        />
      )}

      {/* Create Task Modal */}
      {createTaskModalOpen && (
        <CreateTaskModal
          projectId={currentProject?.id}
          columnId={targetColumnId}
          columns={columns}
          allUsers={allUsers}
          onClose={() => setCreateTaskModalOpen(false)}
          onTaskCreated={handleTaskCreated}
        />
      )}

      {/* Create Group Project Modal */}
      {createProjectModalOpen && (
        <CreateProjectModal
          allUsers={allUsers}
          onClose={() => setCreateProjectModalOpen(false)}
          onProjectCreated={(newProject) => {
            setProjects(prev => [newProject, ...prev]);
            selectProject(newProject);
          }}
        />
      )}

      {/* AI Copilot & Sprint Intelligence Modal */}
      {aiCopilotModalOpen && (
        <AiCopilotModal
          currentProject={currentProject}
          columns={columns}
          allUsers={allUsers}
          onClose={() => setAiCopilotModalOpen(false)}
          onTasksBatchCreated={(newItems) => {
            // Update columns state with all newly created tasks
            setColumns(prev => {
              let updated = [...prev];
              for (const item of newItems) {
                updated = updated.map(c => 
                  c.id === item.columnId 
                    ? { ...c, tasks: [...c.tasks, item.task] } 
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
