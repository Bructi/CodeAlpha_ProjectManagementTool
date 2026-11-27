import React, { useState, useEffect } from 'react';
import api from './api/client';
import { useAuth } from './context/AuthContext';
import { useSocket } from './context/SocketContext';
import AuthPage from './pages/AuthPage';
import Navbar from './components/Navbar';
import KanbanBoard from './components/KanbanBoard';
import TaskModal from './components/TaskModal';
import CreateTaskModal from './components/CreateTaskModal';
import CreateProjectModal from './components/CreateProjectModal';

export default function App() {
  const { user, loading: authLoading } = useAuth();
  const { socket, joinProject, leaveProject } = useSocket();

  const [projects, setProjects] = useState([]);
  const [currentProject, setCurrentProject] = useState(null);
  const [columns, setColumns] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loadingBoard, setLoadingBoard] = useState(false);

  // Modals state
  const [activeTaskId, setActiveTaskId] = useState(null);
  const [createTaskModalOpen, setCreateTaskModalOpen] = useState(false);
  const [targetColumnId, setTargetColumnId] = useState(null);
  const [createProjectModalOpen, setCreateProjectModalOpen] = useState(false);

  // Fetch all users (for assignment & inviting)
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

    // Task moved by peer
    socket.on('task_moved', ({ taskId, sourceColumnId, targetColumnId, newOrder }) => {
      setColumns(prevColumns => {
        let movedTask = null;
        // 1. Remove from source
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

        // 2. Add to target at newOrder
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

    // Task created by peer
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

    // Task updated by peer
    socket.on('task_updated', (updatedTask) => {
      setColumns(prevColumns =>
        prevColumns.map(col => ({
          ...col,
          tasks: col.tasks.map(t => t.id === updatedTask.id ? { ...t, ...updatedTask } : t)
        }))
      );
    });

    // Task deleted by peer
    socket.on('task_deleted', ({ taskId, columnId }) => {
      setColumns(prevColumns =>
        prevColumns.map(col =>
          col.id === columnId
            ? { ...col, tasks: col.tasks.filter(t => t.id !== taskId) }
            : col
        )
      );
    });

    // Column created by peer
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

    // Moving within same column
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

    // Moving across different columns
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

  if (authLoading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-brand border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col font-sans">
      <Navbar
        projects={projects}
        currentProject={currentProject}
        onSelectProject={selectProject}
        onOpenCreateProject={() => setCreateProjectModalOpen(true)}
        onOpenCreateTask={(colId) => {
          setTargetColumnId(colId || null);
          setCreateTaskModalOpen(true);
        }}
        allUsers={allUsers}
        onAddMember={handleAddMember}
      />

      <main className="flex-1 flex overflow-hidden">
        {loadingBoard ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-8 h-8 rounded-full border-2 border-brand border-t-transparent animate-spin" />
          </div>
        ) : (
          <KanbanBoard
            columns={columns}
            projectKey={currentProject?.key || 'PRJ'}
            onDragEnd={handleDragEnd}
            onTaskClick={(task) => setActiveTaskId(task.id)}
            onOpenCreateTask={(colId) => {
              setTargetColumnId(colId);
              setCreateTaskModalOpen(true);
            }}
            onAddColumn={handleAddColumn}
          />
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
    </div>
  );
}
