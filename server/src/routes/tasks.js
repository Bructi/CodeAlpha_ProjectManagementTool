const express = require('express');
const prisma = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Create new task in a column
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { projectId, columnId, title, description, priority, assigneeIds, dueDate } = req.body;

    if (!projectId || !columnId || !title) {
      return res.status(400).json({ error: 'Project ID, column ID, and title are required' });
    }

    // Determine task number for this project (e.g. PRJ-1, PRJ-2)
    const taskCount = await prisma.task.count({ where: { projectId } });
    const taskNumber = taskCount + 1;

    // Get order in column
    const lastTask = await prisma.task.findFirst({
      where: { columnId },
      orderBy: { order: 'desc' }
    });
    const nextOrder = lastTask ? lastTask.order + 1 : 0;

    const task = await prisma.task.create({
      data: {
        projectId,
        columnId,
        taskNumber,
        title,
        description: description || '',
        priority: priority || 'MEDIUM',
        order: nextOrder,
        dueDate: dueDate ? new Date(dueDate) : null,
        assignees: {
          create: Array.isArray(assigneeIds)
            ? assigneeIds.map(userId => ({ userId }))
            : []
        }
      },
      include: {
        assignees: {
          include: {
            user: { select: { id: true, name: true, email: true, avatarUrl: true } }
          }
        },
        _count: { select: { comments: true } }
      }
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

    // Broadcast real-time task creation
    const io = req.app.get('io');
    if (io) {
      io.to(`project:${projectId}`).emit('task_created', { task, columnId });
    }

    res.status(201).json({ task });
  } catch (error) {
    console.error('Create task error:', error);
    res.status(500).json({ error: 'Failed to create task' });
  }
});

// Get single task with details, comments, and assignees
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        project: { select: { id: true, name: true, key: true } },
        column: { select: { id: true, name: true } },
        assignees: {
          include: {
            user: { select: { id: true, name: true, email: true, avatarUrl: true } }
          }
        },
        comments: {
          orderBy: { createdAt: 'asc' },
          include: {
            author: { select: { id: true, name: true, email: true, avatarUrl: true } }
          }
        }
      }
    });

    if (!task) return res.status(404).json({ error: 'Task not found' });

    res.json({ task });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch task details' });
  }
});

// Update task details (title, description, priority, dueDate)
router.patch('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, priority, dueDate, assigneeIds } = req.body;

    const data = {};
    if (title !== undefined) data.title = title;
    if (description !== undefined) data.description = description;
    if (priority !== undefined) data.priority = priority;
    if (dueDate !== undefined) data.dueDate = dueDate ? new Date(dueDate) : null;

    if (Array.isArray(assigneeIds)) {
      // Re-assign assignees
      await prisma.taskAssignee.deleteMany({ where: { taskId: id } });
      data.assignees = {
        create: assigneeIds.map(userId => ({ userId }))
      };
    }

    const task = await prisma.task.update({
      where: { id },
      data,
      include: {
        assignees: {
          include: {
            user: { select: { id: true, name: true, email: true, avatarUrl: true } }
          }
        },
        _count: { select: { comments: true } }
      }
    });

    const io = req.app.get('io');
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

    const currentTask = await prisma.task.findUnique({ where: { id: taskId } });
    if (!currentTask) return res.status(404).json({ error: 'Task not found' });

    // Update target task column and order
    const updatedTask = await prisma.task.update({
      where: { id: taskId },
      data: {
        columnId: targetColumnId,
        order: newOrder !== undefined ? newOrder : 0
      },
      include: {
        assignees: {
          include: {
            user: { select: { id: true, name: true, email: true, avatarUrl: true } }
          }
        },
        _count: { select: { comments: true } }
      }
    });

    // If full orderedTaskIds array provided, update all orders in batch
    if (Array.isArray(orderedTaskIds)) {
      const updates = orderedTaskIds.map((id, index) =>
        prisma.task.update({
          where: { id },
          data: { order: index, columnId: targetColumnId }
        })
      );
      await prisma.$transaction(updates);
    }

    // Broadcast move event to all connected peers in project room
    const io = req.app.get('io');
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
    res.status(500).json({ error: 'Failed to delete task' });
  }
});

module.exports = router;
