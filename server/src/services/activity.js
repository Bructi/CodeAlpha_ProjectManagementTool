const prisma = require('../db');

/**
 * Record an activity log entry and broadcast it to the project room.
 */
async function recordActivity({ projectId, taskId = null, actorId, action, details, io = null }) {
  const activity = await prisma.activityLog.create({
    data: {
      projectId,
      taskId,
      actorId,
      action,
      details
    },
    include: {
      actor: { select: { id: true, name: true, avatarUrl: true } },
      task: { select: { id: true, taskNumber: true, title: true } }
    }
  });

  if (io) {
    io.to(`project:${projectId}`).emit('activity_logged', activity);
  }

  return activity;
}

module.exports = { recordActivity };
