// Socket.io Real-Time Synchronization Engine
const setupSocketIO = (io) => {
  // Store connected users: socketId -> { userId, name, avatarUrl, projectId }
  const activeUsers = new Map();

  io.on('connection', (socket) => {
    // User joins a project room
    socket.on('join_project', ({ projectId, user }) => {
      if (!projectId || !user) return;

      socket.join(`project:${projectId}`);
      activeUsers.set(socket.id, {
        userId: user.id,
        name: user.name,
        avatarUrl: user.avatarUrl,
        projectId
      });

      // Broadcast active viewers in this project
      const projectViewers = Array.from(activeUsers.values())
        .filter(u => u.projectId === projectId);
      
      // Remove duplicate userIds for presence display
      const uniqueViewers = Array.from(new Map(projectViewers.map(u => [u.userId, u])).values());

      io.to(`project:${projectId}`).emit('presence_update', uniqueViewers);
    });

    // Leave project room
    socket.on('leave_project', ({ projectId }) => {
      socket.leave(`project:${projectId}`);
      activeUsers.delete(socket.id);

      const projectViewers = Array.from(activeUsers.values())
        .filter(u => u.projectId === projectId);
      const uniqueViewers = Array.from(new Map(projectViewers.map(u => [u.userId, u])).values());

      io.to(`project:${projectId}`).emit('presence_update', uniqueViewers);
    });

    // Join specific task modal for live typing/chat
    socket.on('join_task', ({ taskId }) => {
      socket.join(`task:${taskId}`);
    });

    socket.on('leave_task', ({ taskId }) => {
      socket.leave(`task:${taskId}`);
    });

    // Live typing indicator
    socket.on('typing_start', ({ taskId, user }) => {
      socket.to(`task:${taskId}`).emit('user_typing', { taskId, user });
    });

    socket.on('typing_stop', ({ taskId, user }) => {
      socket.to(`task:${taskId}`).emit('user_stopped_typing', { taskId, user });
    });

    // Disconnect cleanup
    socket.on('disconnect', () => {
      const userSession = activeUsers.get(socket.id);
      if (userSession) {
        const { projectId } = userSession;
        activeUsers.delete(socket.id);

        const projectViewers = Array.from(activeUsers.values())
          .filter(u => u.projectId === projectId);
        const uniqueViewers = Array.from(new Map(projectViewers.map(u => [u.userId, u])).values());

        io.to(`project:${projectId}`).emit('presence_update', uniqueViewers);
      }
    });
  });
};

module.exports = setupSocketIO;
