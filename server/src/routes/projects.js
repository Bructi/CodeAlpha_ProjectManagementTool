const express = require('express');
const prisma = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// List user projects (both owned and member of)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const projects = await prisma.project.findMany({
      where: {
        OR: [
          { ownerId: req.user.id },
          { members: { some: { userId: req.user.id } } }
        ]
      },
      include: {
        owner: { select: { id: true, name: true, email: true, avatarUrl: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, avatarUrl: true } }
          }
        },
        _count: { select: { tasks: true, columns: true } }
      },
      orderBy: { updatedAt: 'desc' }
    });

    res.json({ projects });
  } catch (error) {
    console.error('Fetch projects error:', error);
    res.status(500).json({ error: 'Failed to fetch projects' });
  }
});

// Create new group project
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { name, key, description, memberIds } = req.body;

    if (!name || !key) {
      return res.status(400).json({ error: 'Project name and key (e.g. PRJ) are required' });
    }

    const project = await prisma.project.create({
      data: {
        name,
        key: key.toUpperCase().trim(),
        description: description || '',
        ownerId: req.user.id,
        // Automatically add owner as ADMIN member
        members: {
          create: [
            { userId: req.user.id, role: 'ADMIN' },
            ...(Array.isArray(memberIds)
              ? memberIds
                  .filter(id => id !== req.user.id)
                  .map(userId => ({ userId, role: 'MEMBER' }))
              : [])
          ]
        },
        // Initialize standard Kanban workflow columns
        columns: {
          create: [
            { name: 'Backlog', order: 0 },
            { name: 'To Do', order: 1 },
            { name: 'In Progress', order: 2 },
            { name: 'In Review', order: 3 },
            { name: 'Done', order: 4 }
          ]
        }
      },
      include: {
        owner: { select: { id: true, name: true, email: true, avatarUrl: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, avatarUrl: true } }
          }
        },
        columns: { orderBy: { order: 'asc' } }
      }
    });

    res.status(201).json({ project });
  } catch (error) {
    console.error('Create project error:', error);
    res.status(500).json({ error: 'Failed to create project' });
  }
});

// Get single project with all board data (columns, tasks, assignees, comments count)
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const project = await prisma.project.findFirst({
      where: {
        id,
        OR: [
          { ownerId: req.user.id },
          { members: { some: { userId: req.user.id } } }
        ]
      },
      include: {
        owner: { select: { id: true, name: true, email: true, avatarUrl: true } },
        members: {
          include: {
            user: { select: { id: true, name: true, email: true, avatarUrl: true } }
          }
        },
        columns: {
          orderBy: { order: 'asc' },
          include: {
            tasks: {
              orderBy: { order: 'asc' },
              include: {
                assignees: {
                  include: {
                    user: { select: { id: true, name: true, email: true, avatarUrl: true } }
                  }
                },
                subtasks: { orderBy: { order: 'asc' } },
                labels: { include: { label: true } },
                sprint: { select: { id: true, name: true, status: true } },
                blockedBy: {
                  include: {
                    blocker: {
                      select: {
                        id: true,
                        taskNumber: true,
                        title: true,
                        columnId: true,
                        column: { select: { id: true, name: true } }
                      }
                    }
                  }
                },
                blocking: {
                  include: {
                    blocked: {
                      select: {
                        id: true,
                        taskNumber: true,
                        title: true,
                        columnId: true,
                        column: { select: { id: true, name: true } }
                      }
                    }
                  }
                },
                timeLogs: { select: { id: true, minutes: true } },
                _count: { select: { comments: true, subtasks: true } }
              }
            }
          }
        },
        sprints: { orderBy: { createdAt: 'desc' } },
        labels: { orderBy: { name: 'asc' } }
      }
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found or unauthorized' });
    }

    res.json({ project });
  } catch (error) {
    console.error('Get project error:', error);
    res.status(500).json({ error: 'Failed to fetch project' });
  }
});

// Add member to project
router.post('/:id/members', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { userId, role = 'MEMBER' } = req.body;

    const project = await prisma.project.findUnique({
      where: { id },
      include: { members: true }
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    // Only owner or admin can add members
    const isOwnerOrAdmin = project.ownerId === req.user.id || 
      project.members.some(m => m.userId === req.user.id && m.role === 'ADMIN');

    if (!isOwnerOrAdmin) {
      return res.status(403).json({ error: 'Only project admins can add members' });
    }

    const member = await prisma.projectMember.upsert({
      where: { projectId_userId: { projectId: id, userId } },
      update: { role },
      create: { projectId: id, userId, role },
      include: {
        user: { select: { id: true, name: true, email: true, avatarUrl: true } }
      }
    });

    // Notify newly added user
    await prisma.notification.create({
      data: {
        userId,
        type: 'PROJECT_INVITE',
        title: 'Project Invitation',
        message: `${req.user.name} added you to project ${project.name}`,
        linkUrl: `/projects/${id}`
      }
    });

    res.json({ member });
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({ error: 'Failed to add member' });
  }
});

// Helper to verify project membership
async function verifyProjectMember(projectId, userId) {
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

// List labels for a project
router.get('/:id/labels', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const project = await verifyProjectMember(id, req.user.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found or unauthorized' });
    }

    const labels = await prisma.label.findMany({
      where: { projectId: id },
      orderBy: { name: 'asc' }
    });

    res.json({ labels });
  } catch (error) {
    console.error('Fetch labels error:', error);
    res.status(500).json({ error: 'Failed to fetch labels' });
  }
});

// Create a label in a project
router.post('/:id/labels', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, color } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Label name is required' });
    }

    const project = await verifyProjectMember(id, req.user.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found or unauthorized' });
    }

    const label = await prisma.label.create({
      data: {
        projectId: id,
        name: name.trim(),
        color: color || '#1D4ED8'
      }
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`project:${id}`).emit('label_created', label);
    }

    res.status(201).json({ label });
  } catch (error) {
    if (error.code === 'P2002') {
      return res.status(409).json({ error: 'A label with this name already exists in the project' });
    }
    console.error('Create label error:', error);
    res.status(500).json({ error: 'Failed to create label' });
  }
});

// Delete a label from a project
router.delete('/:id/labels/:labelId', authenticateToken, async (req, res) => {
  try {
    const { id, labelId } = req.params;
    const project = await verifyProjectMember(id, req.user.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found or unauthorized' });
    }

    const label = await prisma.label.findFirst({
      where: { id: labelId, projectId: id }
    });
    if (!label) {
      return res.status(404).json({ error: 'Label not found' });
    }

    await prisma.label.delete({ where: { id: labelId } });

    const io = req.app.get('io');
    if (io) {
      io.to(`project:${id}`).emit('label_deleted', { labelId });
    }

    res.json({ message: 'Label deleted successfully' });
  } catch (error) {
    console.error('Delete label error:', error);
    res.status(500).json({ error: 'Failed to delete label' });
  }
});

// Get project activity log
router.get('/:id/activity', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 30, 1), 100);

    const project = await verifyProjectMember(id, req.user.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found or unauthorized' });
    }

    const activities = await prisma.activityLog.findMany({
      where: { projectId: id },
      include: {
        actor: { select: { id: true, name: true, avatarUrl: true } },
        task: { select: { id: true, taskNumber: true, title: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: limit
    });

    res.json({ activities });
  } catch (error) {
    console.error('Fetch activity error:', error);
    res.status(500).json({ error: 'Failed to fetch project activity' });
  }
});

// List saved views for a project
router.get('/:id/views', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const project = await verifyProjectMember(id, req.user.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found or unauthorized' });
    }

    const views = await prisma.savedView.findMany({
      where: { projectId: id },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ views });
  } catch (error) {
    console.error('Fetch saved views error:', error);
    res.status(500).json({ error: 'Failed to fetch saved views' });
  }
});

// Create a saved view in a project
router.post('/:id/views', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, filters } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: 'View name is required' });
    }

    const project = await verifyProjectMember(id, req.user.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found or unauthorized' });
    }

    let filtersStr = '{}';
    if (typeof filters === 'string') {
      try {
        JSON.parse(filters);
        filtersStr = filters;
      } catch {
        return res.status(400).json({ error: 'filters must be valid JSON' });
      }
    } else if (filters && typeof filters === 'object') {
      filtersStr = JSON.stringify(filters);
    }

    const view = await prisma.savedView.create({
      data: {
        name: name.trim(),
        filters: filtersStr,
        projectId: id,
        userId: req.user.id
      }
    });

    res.status(201).json({ view });
  } catch (error) {
    console.error('Create saved view error:', error);
    res.status(500).json({ error: 'Failed to create saved view' });
  }
});

// Delete a saved view
router.delete('/:id/views/:viewId', authenticateToken, async (req, res) => {
  try {
    const { id, viewId } = req.params;
    const project = await verifyProjectMember(id, req.user.id);
    if (!project) {
      return res.status(404).json({ error: 'Project not found or unauthorized' });
    }

    const view = await prisma.savedView.findFirst({
      where: { id: viewId, projectId: id }
    });
    if (!view) {
      return res.status(404).json({ error: 'Saved view not found' });
    }

    if (view.userId !== req.user.id && project.ownerId !== req.user.id) {
      return res.status(403).json({ error: 'Only the view creator or project owner can delete this view' });
    }

    await prisma.savedView.delete({ where: { id: viewId } });

    res.json({ message: 'Saved view deleted successfully' });
  } catch (error) {
    console.error('Delete saved view error:', error);
    res.status(500).json({ error: 'Failed to delete saved view' });
  }
});

module.exports = router;
