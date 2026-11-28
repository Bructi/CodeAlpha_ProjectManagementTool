const express = require('express');
const prisma = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();
const VALID_STATUSES = ['PLANNED', 'ACTIVE', 'COMPLETED'];

async function verifyProjectAccess(projectId, userId) {
  return prisma.project.findFirst({
    where: {
      id: projectId,
      OR: [
        { ownerId: userId },
        { members: { some: { userId } } }
      ]
    }
  });
}

// List sprints for a project
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { projectId } = req.query;
    if (!projectId) {
      return res.status(400).json({ error: 'projectId query parameter is required' });
    }

    const project = await verifyProjectAccess(projectId, req.user.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found or unauthorized' });
    }

    const sprints = await prisma.sprint.findMany({
      where: { projectId },
      include: {
        _count: { select: { tasks: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ sprints });
  } catch (error) {
    console.error('Fetch sprints error:', error);
    res.status(500).json({ error: 'Failed to fetch sprints' });
  }
});

// Create a sprint
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { projectId, name, goal, status, startDate, endDate } = req.body;
    if (!projectId || !name || !name.trim()) {
      return res.status(400).json({ error: 'projectId and sprint name are required' });
    }

    const normalizedStatus = status || 'PLANNED';
    if (!VALID_STATUSES.includes(normalizedStatus)) {
      return res.status(400).json({ error: 'Invalid sprint status. Must be PLANNED, ACTIVE, or COMPLETED' });
    }

    const project = await verifyProjectAccess(projectId, req.user.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found or unauthorized' });
    }

    const sprint = await prisma.sprint.create({
      data: {
        projectId,
        name: name.trim(),
        goal: goal !== undefined ? goal : null,
        status: normalizedStatus,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null
      },
      include: {
        _count: { select: { tasks: true } }
      }
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`project:${projectId}`).emit('sprint_created', sprint);
    }

    res.status(201).json({ sprint });
  } catch (error) {
    console.error('Create sprint error:', error);
    res.status(500).json({ error: 'Failed to create sprint' });
  }
});

// Update a sprint
router.patch('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, goal, status, startDate, endDate } = req.body;

    const existing = await prisma.sprint.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Sprint not found' });
    }

    const project = await verifyProjectAccess(existing.projectId, req.user.id);
    if (!project) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    if (status !== undefined && !VALID_STATUSES.includes(status)) {
      return res.status(400).json({ error: 'Invalid sprint status. Must be PLANNED, ACTIVE, or COMPLETED' });
    }

    const data = {};
    if (name !== undefined) {
      if (!name.trim()) return res.status(400).json({ error: 'Sprint name cannot be empty' });
      data.name = name.trim();
    }
    if (goal !== undefined) data.goal = goal;
    if (status !== undefined) data.status = status;
    if (startDate !== undefined) data.startDate = startDate ? new Date(startDate) : null;
    if (endDate !== undefined) data.endDate = endDate ? new Date(endDate) : null;

    const sprint = await prisma.sprint.update({
      where: { id },
      data,
      include: {
        _count: { select: { tasks: true } }
      }
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`project:${sprint.projectId}`).emit('sprint_updated', sprint);
    }

    res.json({ sprint });
  } catch (error) {
    console.error('Update sprint error:', error);
    res.status(500).json({ error: 'Failed to update sprint' });
  }
});

// Delete a sprint
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const existing = await prisma.sprint.findUnique({ where: { id } });
    if (!existing) {
      return res.status(404).json({ error: 'Sprint not found' });
    }

    const project = await verifyProjectAccess(existing.projectId, req.user.id);
    if (!project) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    await prisma.sprint.delete({ where: { id } });

    const io = req.app.get('io');
    if (io) {
      io.to(`project:${existing.projectId}`).emit('sprint_deleted', {
        sprintId: id,
        projectId: existing.projectId
      });
    }

    res.json({ message: 'Sprint deleted successfully' });
  } catch (error) {
    console.error('Delete sprint error:', error);
    res.status(500).json({ error: 'Failed to delete sprint' });
  }
});

module.exports = router;
