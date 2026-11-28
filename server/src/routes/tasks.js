const express = require('express');
const prisma = require('../db');
const { authenticateToken } = require('../middleware/auth');
const { recordActivity } = require('../services/activity');

const router = express.Router();

const TASK_CARD_INCLUDE = {
  assignees: {
    include: {
      user: { select: { id: true, name: true, email: true, avatarUrl: true } }
    }
  },
  subtasks: { orderBy: { order: 'asc' } },
  labels: { include: { label: true } },
  sprint: { select: { id: true, name: true, status: true } },
  _count: { select: { comments: true, subtasks: true } }
};

async function verifyProjectAccess(projectId, userId) {
  return prisma.project.findFirst({
    where: {
      id: projectId,
      OR: [
        { ownerId: userId },
        { members: { some: { userId } } }
      ]
    },
    select: { id: true }
  });
}

async function emitSubtasksUpdated(io, taskId, projectId) {
  if (!io) return [];
  const subtasks = await prisma.subtask.findMany({
    where: { taskId },
    orderBy: { order: 'asc' }
  });
  io.to(`project:${projectId}`).emit('subtask_updated', { taskId, subtasks });
  io.to(`task:${taskId}`).emit('subtask_updated', { taskId, subtasks });
  return subtasks;
}

// Create new task in a column
router.post('/', authenticateToken, async (req, res) => {
  try {
    const {
      projectId,
      columnId,
      title,
      description,
      priority,
      assigneeIds,
      dueDate,
      sprintId,
      storyPoints,
      labelIds
    } = req.body;

    if (!projectId || !columnId || !title || !title.trim()) {
      return res.status(400).json({ error: 'Project ID, column ID, and title are required' });
    }

    const hasAccess = await verifyProjectAccess(projectId, req.user.id);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Unauthorized: not a member of this project' });
    }

    const parsedPoints = storyPoints !== undefined ? parseInt(storyPoints, 10) : 1;
    if (Number.isNaN(parsedPoints) || parsedPoints < 0) {
      return res.status(400).json({ error: 'storyPoints must be a non-negative integer' });
    }

    // Determine next taskNumber for this project (max + 1 to avoid collisions after deletions)
    const lastNumberTask = await prisma.task.findFirst({
      where: { projectId },
      orderBy: { taskNumber: 'desc' },
      select: { taskNumber: true }
    });
    const taskNumber = lastNumberTask ? lastNumberTask.taskNumber + 1 : 1;

    // Get order in column
    const lastTask = await prisma.task.findFirst({
      where: { columnId },
      orderBy: { order: 'desc' },
      select: { order: true }
    });
    const nextOrder = lastTask ? lastTask.order + 1 : 0;

    const task = await prisma.task.create({
      data: {
        projectId,
        columnId,
        taskNumber,
        title: title.trim(),
        description: description || '',
        priority: priority || 'MEDIUM',
        storyPoints: parsedPoints,
        sprintId: sprintId || null,
        order: nextOrder,
        dueDate: dueDate ? new Date(dueDate) : null,
        assignees: {
          create: Array.isArray(assigneeIds)
            ? assigneeIds.map(userId => ({ userId }))
            : []
        },
        labels: {
          create: Array.isArray(labelIds)
            ? labelIds.map(labelId => ({ labelId }))
            : []
        }
      },
      include: TASK_CARD_INCLUDE
    });

    // Notify assignees
    if (Array.isArray(assigneeIds) && assigneeIds.length > 0) {
      for (const userId of assigneeIds) {
        if (userId !== req.user.id) {
          await prisma.notification.create({
            data: {
              userId,
              type: 'TASK_ASSIGNED',
              title: 'Task Assigned',
              message: `${req.user.name} assigned you to task #${task.taskNumber}: ${task.title}`,
              linkUrl: `/projects/${projectId}?task=${task.id}`
            }
          });
        }
      }
    }

    const io = req.app.get('io');
    await recordActivity({
      projectId,
      taskId: task.id,
      actorId: req.user.id,
      action: 'TASK_CREATED',
      details: `${req.user.name} created #${task.taskNumber}: ${task.title}`,
      io
    });

    if (io) {
      io.to(`project:${projectId}`).emit('task_created', { task, columnId });
    }

    res.status(201).json({ task });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// Get single task with details, comments, subtasks, labels, sprint, and activity log
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        project: { select: { id: true, name: true, key: true } },
        column: { select: { id: true, name: true } },
        sprint: { select: { id: true, name: true, status: true } },
        assignees: {
          include: {
            user: { select: { id: true, name: true, email: true, avatarUrl: true } }
          }
        },
        subtasks: { orderBy: { order: 'asc' } },
        labels: { include: { label: true } },
        comments: {
          orderBy: { createdAt: 'asc' },
          include: {
            author: { select: { id: true, name: true, email: true, avatarUrl: true } }
          }
        },
        activities: {
          orderBy: { createdAt: 'desc' },
          take: 25,
          include: {
            actor: { select: { id: true, name: true, avatarUrl: true } }
          }
        }
      }
    });

    if (!task) return res.status(404).json({ error: 'Task not found' });

    const hasAccess = await verifyProjectAccess(task.projectId, req.user.id);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    res.json({ task });
  } catch (error) {
    console.error('Fetch task details error:', error);
    res.status(500).json({ error: 'Failed to fetch task details' });
  }
});

// Update task details (title, description, priority, dueDate, columnId, sprintId, storyPoints, labelIds, assigneeIds)
router.patch('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const {
      title,
      description,
      priority,
      dueDate,
      assigneeIds,
      columnId,
      sprintId,
      storyPoints,
      labelIds
    } = req.body;

    const existing = await prisma.task.findUnique({
      where: { id },
      include: {
        column: { select: { id: true, name: true } },
        sprint: { select: { id: true, name: true } },
        assignees: { select: { userId: true } }
      }
    });

    if (!existing) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const hasAccess = await verifyProjectAccess(existing.projectId, req.user.id);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const data = {};
    if (title !== undefined) {
      if (!title.trim()) return res.status(400).json({ error: 'Task title cannot be empty' });
      data.title = title.trim();
    }
    if (description !== undefined) data.description = description;
    if (priority !== undefined) data.priority = priority;
    if (dueDate !== undefined) data.dueDate = dueDate ? new Date(dueDate) : null;
    if (columnId !== undefined) data.columnId = columnId;
    if (sprintId !== undefined) data.sprintId = sprintId || null;
    if (storyPoints !== undefined) {
      const parsedPoints = parseInt(storyPoints, 10);
      if (Number.isNaN(parsedPoints) || parsedPoints < 0) {
        return res.status(400).json({ error: 'storyPoints must be a non-negative integer' });
      }
      data.storyPoints = parsedPoints;
    }

    if (Array.isArray(assigneeIds)) {
      await prisma.taskAssignee.deleteMany({ where: { taskId: id } });
      data.assignees = {
        create: assigneeIds.map(userId => ({ userId }))
      };
    }

    if (Array.isArray(labelIds)) {
      await prisma.taskLabel.deleteMany({ where: { taskId: id } });
      data.labels = {
        create: labelIds.map(labelId => ({ labelId }))
      };
    }

    const task = await prisma.task.update({
      where: { id },
      data,
      include: TASK_CARD_INCLUDE
    });

    const io = req.app.get('io');

    // Record granular activity logs for meaningful field changes
    if (priority !== undefined && priority !== existing.priority) {
      await recordActivity({
        projectId: task.projectId,
        taskId: task.id,
        actorId: req.user.id,
        action: 'PRIORITY_CHANGED',
        details: `${req.user.name} changed priority of #${task.taskNumber} from ${existing.priority} to ${priority}`,
        io
      });
    }

    if (columnId !== undefined && columnId !== existing.columnId) {
      const targetCol = await prisma.column.findUnique({ where: { id: columnId }, select: { name: true } });
      await recordActivity({
        projectId: task.projectId,
        taskId: task.id,
        actorId: req.user.id,
        action: 'TASK_MOVED',
        details: `${req.user.name} moved #${task.taskNumber} from ${existing.column?.name || 'column'} to ${targetCol?.name || 'column'}`,
        io
      });
    }

    if (sprintId !== undefined && (sprintId || null) !== existing.sprintId) {
      const sprintLabel = task.sprint ? task.sprint.name : 'Backlog';
      await recordActivity({
        projectId: task.projectId,
        taskId: task.id,
        actorId: req.user.id,
        action: 'SPRINT_CHANGED',
        details: `${req.user.name} assigned #${task.taskNumber} to ${sprintLabel}`,
        io
      });
    }

    if (Array.isArray(assigneeIds)) {
      const prevIds = existing.assignees.map(a => a.userId).sort().join(',');
      const nextIds = [...assigneeIds].sort().join(',');
      if (prevIds !== nextIds) {
        await recordActivity({
          projectId: task.projectId,
          taskId: task.id,
          actorId: req.user.id,
          action: 'ASSIGNEES_UPDATED',
          details: `${req.user.name} updated assignees on #${task.taskNumber}`,
          io
        });
      }
    }

    if (io) {
      io.to(`project:${task.projectId}`).emit('task_updated', task);
    }

    res.json({ task });
  } catch (error) {
    console.error('Update task error:', error);
    res.status(500).json({ error: 'Failed to update task' });
  }
});

// Move task (Column change & reordering with drag-and-drop)
router.post('/move', authenticateToken, async (req, res) => {
  try {
    const { taskId, sourceColumnId, targetColumnId, newOrder, orderedTaskIds } = req.body;

    if (!taskId || !targetColumnId) {
      return res.status(400).json({ error: 'taskId and targetColumnId are required' });
    }

    const currentTask = await prisma.task.findUnique({
      where: { id: taskId },
      include: { column: { select: { name: true } } }
    });
    if (!currentTask) return res.status(404).json({ error: 'Task not found' });

    const hasAccess = await verifyProjectAccess(currentTask.projectId, req.user.id);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const targetCol = await prisma.column.findFirst({
      where: { id: targetColumnId, projectId: currentTask.projectId },
      select: { id: true, name: true }
    });
    if (!targetCol) {
      return res.status(400).json({ error: 'Target column does not belong to this project' });
    }

    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        columnId: targetColumnId,
        order: newOrder !== undefined ? newOrder : 0
      },
      include: TASK_CARD_INCLUDE
    });

    if (Array.isArray(orderedTaskIds)) {
      const updates = orderedTaskIds.map((id, index) =>
        prisma.task.updateMany({
          where: { id, projectId: currentTask.projectId },
          data: { order: index, columnId: targetColumnId }
        })
      );
      await prisma.$transaction(updates);
    }

    const io = req.app.get('io');

    if (currentTask.columnId !== targetColumnId) {
      await recordActivity({
        projectId: currentTask.projectId,
        taskId,
        actorId: req.user.id,
        action: 'TASK_MOVED',
        details: `${req.user.name} moved #${currentTask.taskNumber} from ${currentTask.column?.name || 'column'} to ${targetCol.name}`,
        io
      });
    }

    if (io) {
      io.to(`project:${currentTask.projectId}`).emit('task_moved', {
        taskId,
        sourceColumnId,
        targetColumnId,
        newOrder,
        actor: { id: req.user.id, name: req.user.name }
      });
    }

    res.json({ success: true, task: updatedTask });
  } catch (error) {
    console.error('Move task error:', error);
    res.status(500).json({ error: 'Failed to move task' });
  }
});

// Delete task
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const task = await prisma.task.findUnique({ where: { id } });
    if (!task) return res.status(404).json({ error: 'Task not found' });

    const hasAccess = await verifyProjectAccess(task.projectId, req.user.id);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await prisma.task.delete({ where: { id } });

    const io = req.app.get('io');
    if (io) {
      io.to(`project:${task.projectId}`).emit('task_deleted', {
        taskId: id,
        columnId: task.columnId
      });
    }

    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Delete task error:', error);
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

// Create a subtask on a task
router.post('/:taskId/subtasks', authenticateToken, async (req, res) => {
  try {
    const { taskId } = req.params;
    const { title } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Subtask title is required' });
    }

    const task = await prisma.task.findUnique({ where: { id: taskId } });
    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    const hasAccess = await verifyProjectAccess(task.projectId, req.user.id);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const lastSubtask = await prisma.subtask.findFirst({
      where: { taskId },
      orderBy: { order: 'desc' },
      select: { order: true }
    });
    const nextOrder = lastSubtask ? lastSubtask.order + 1 : 0;

    const subtask = await prisma.subtask.create({
      data: {
        taskId,
        title: title.trim(),
        order: nextOrder
      }
    });

    const io = req.app.get('io');
    await emitSubtasksUpdated(io, taskId, task.projectId);

    res.status(201).json({ subtask });
  } catch (error) {
    console.error('Create subtask error:', error);
    res.status(500).json({ error: 'Failed to create subtask' });
  }
});

// Update a subtask (title or completed)
router.patch('/:taskId/subtasks/:subtaskId', authenticateToken, async (req, res) => {
  try {
    const { taskId, subtaskId } = req.params;
    const { title, completed } = req.body;

    const existing = await prisma.subtask.findFirst({
      where: { id: subtaskId, taskId },
      include: { task: { select: { id: true, projectId: true, taskNumber: true } } }
    });

    if (!existing) {
      return res.status(404).json({ error: 'Subtask not found' });
    }

    const hasAccess = await verifyProjectAccess(existing.task.projectId, req.user.id);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const data = {};
    if (title !== undefined) {
      if (!title.trim()) return res.status(400).json({ error: 'Subtask title cannot be empty' });
      data.title = title.trim();
    }
    if (completed !== undefined) {
      data.completed = Boolean(completed);
    }

    const subtask = await prisma.subtask.update({
      where: { id: subtaskId },
      data
    });

    const io = req.app.get('io');
    await emitSubtasksUpdated(io, taskId, existing.task.projectId);

    if (completed === true && !existing.completed) {
      await recordActivity({
        projectId: existing.task.projectId,
        taskId,
        actorId: req.user.id,
        action: 'SUBTASK_COMPLETED',
        details: `${req.user.name} completed subtask "${subtask.title}" on #${existing.task.taskNumber}`,
        io
      });
    }

    res.json({ subtask });
  } catch (error) {
    console.error('Update subtask error:', error);
    res.status(500).json({ error: 'Failed to update subtask' });
  }
});

// Delete a subtask
router.delete('/:taskId/subtasks/:subtaskId', authenticateToken, async (req, res) => {
  try {
    const { taskId, subtaskId } = req.params;

    const existing = await prisma.subtask.findFirst({
      where: { id: subtaskId, taskId },
      include: { task: { select: { projectId: true } } }
    });

    if (!existing) {
      return res.status(404).json({ error: 'Subtask not found' });
    }

    const hasAccess = await verifyProjectAccess(existing.task.projectId, req.user.id);
    if (!hasAccess) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await prisma.subtask.delete({ where: { id: subtaskId } });

    const io = req.app.get('io');
    await emitSubtasksUpdated(io, taskId, existing.task.projectId);

    res.json({ message: 'Subtask deleted successfully' });
  } catch (error) {
    console.error('Delete subtask error:', error);
    res.status(500).json({ error: 'Failed to delete subtask' });
  }
});

module.exports = router;
