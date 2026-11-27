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
                _count: { select: { comments: true } }
              }
            }
          }
        }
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

module.exports = router;
