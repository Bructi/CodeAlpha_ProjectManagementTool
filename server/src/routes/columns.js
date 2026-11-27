const express = require('express');
const prisma = require('../db');
const { authenticateToken } = require('../middleware/auth');

const router = express.Router();

// Create new column in project
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { projectId, name } = req.body;

    if (!projectId || !name) {
      return res.status(400).json({ error: 'Project ID and column name are required' });
    }

    const lastColumn = await prisma.column.findFirst({
      where: { projectId },
      orderBy: { order: 'desc' }
    });

    const nextOrder = lastColumn ? lastColumn.order + 1 : 0;

    const column = await prisma.column.create({
      data: {
        projectId,
        name,
        order: nextOrder
      },
      include: {
        tasks: true
      }
    });

    // Broadcast column creation via socket if available
    const io = req.app.get('io');
    if (io) {
      io.to(`project:${projectId}`).emit('column_created', column);
    }

    res.status(201).json({ column });
  } catch (error) {
    console.error('Create column error:', error);
    res.status(500).json({ error: 'Failed to create column' });
  }
});

// Update column name
router.patch('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    const column = await prisma.column.update({
      where: { id },
      data: { name }
    });

    const io = req.app.get('io');
    if (io) {
      io.to(`project:${column.projectId}`).emit('column_updated', column);
    }

    res.json({ column });
  } catch (error) {
    res.status(500).json({ error: 'Failed to update column' });
  }
});

// Delete column
router.delete('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const column = await prisma.column.findUnique({ where: { id } });

    if (!column) return res.status(404).json({ error: 'Column not found' });

    await prisma.column.delete({ where: { id } });

    const io = req.app.get('io');
    if (io) {
      io.to(`project:${column.projectId}`).emit('column_deleted', { columnId: id });
    }

    res.json({ message: 'Column deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete column' });
  }
});

module.exports = router;
