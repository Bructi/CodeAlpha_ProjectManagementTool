const express = require('express');
const prisma = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Add comment to task
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { taskId, content } = req.body;

    if (!taskId || !content || !content.trim()) {
      return res.status(400).json({ error: 'Task ID and content are required' });
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        assignees: true,
        project: true
      }
    });

    if (!task) return res.status(404).json({ error: 'Task not found' });

    const comment = await prisma.comment.create({
      data: {
        taskId,
        content: content.trim(),
        authorId: req.user.id
      },
      include: {
        author: {
          select: { id: true, name: true, email: true, avatarUrl: true }
        }
      }
    });

    // Notify task assignees about new comment
    if (task.assignees && task.assignees.length > 0) {
      for (const a of task.assignees) {
        if (a.userId !== req.user.id) {
          await prisma.notification.create({
            data: {
              userId: a.userId,
              type: 'TASK_COMMENT',
              title: 'New Comment',
              message: `${req.user.name} commented on #${task.taskNumber}: ${task.title}`,
              linkUrl: `/projects/${task.projectId}?task=${task.id}`
            }
          });
        }
      }
    }

    // Broadcast comment via WebSocket to both project room and specific task room
    const io = req.app.get('io');
    if (io) {
      io.to(`project:${task.projectId}`).emit('comment_added', { taskId, comment });
      io.to(`task:${taskId}`).emit('comment_added', { taskId, comment });
    }

    res.status(201).json({ comment });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ error: 'Failed to add comment' });
  }
});

// Delete comment
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const comment = await prisma.comment.findUnique({
      where: { id },
      include: { task: true }
    });

    if (!comment) return res.status(404).json({ error: 'Comment not found' });

    // Only author can delete their comment
    if (comment.authorId !== req.user.id) {
      return res.status(403).json({ error: 'You can only delete your own comments' });
    }

    await prisma.comment.delete({ where: { id } });

    const io = req.app.get('io');
    if (io) {
      io.to(`project:${comment.task.projectId}`).emit('comment_deleted', {
        commentId: id,
        taskId: comment.taskId
      });
    }

    res.json({ message: 'Comment deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete comment' });
  }
});

module.exports = router;
