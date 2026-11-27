const express = require('express');
const { authenticateToken } = require('../middleware/auth');
const prisma = require('../db');
const {
  generateTaskBreakdown,
  generateTasksFromPrompt,
  generateProjectBriefing,
  generateTaskCommentSuggestion,
  copilotChat
} = require('../services/ai');

const router = express.Router();

// 1. Generate Task Breakdown & Subtasks
router.post('/task-breakdown', authenticateToken, async (req, res) => {
  try {
    const { title, description } = req.body;
    if (!title) {
      return res.status(400).json({ error: 'Title is required for breakdown' });
    }

    const breakdown = await generateTaskBreakdown(title, description);
    res.json({ breakdown });
  } catch (error) {
    console.error('AI breakdown error:', error);
    res.status(500).json({ error: 'Failed to generate task breakdown' });
  }
});

// 2. Magic Sprint Task Generator
router.post('/magic-tasks', authenticateToken, async (req, res) => {
  try {
    const { projectId, prompt } = req.body;
    if (!projectId || !prompt) {
      return res.status(400).json({ error: 'Project ID and prompt are required' });
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        columns: true,
        members: { include: { user: true } }
      }
    });

    if (!project) return res.status(404).json({ error: 'Project not found' });

    const teamMembers = project.members.map(m => m.user);
    const suggestedTasks = await generateTasksFromPrompt(prompt, teamMembers, project.columns);

    res.json({ tasks: suggestedTasks });
  } catch (error) {
    console.error('AI magic tasks error:', error);
    res.status(500).json({ error: 'Failed to generate sprint tasks' });
  }
});

// 3. Project Status & Standup Briefing
router.post('/project-briefing', authenticateToken, async (req, res) => {
  try {
    const { projectId } = req.body;
    if (!projectId) {
      return res.status(400).json({ error: 'Project ID is required' });
    }

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        columns: {
          include: {
            tasks: true
          }
        }
      }
    });

    if (!project) return res.status(404).json({ error: 'Project not found' });

    const briefing = await generateProjectBriefing(project, project.columns);
    res.json({ briefing });
  } catch (error) {
    console.error('AI briefing error:', error);
    res.status(500).json({ error: 'Failed to generate project briefing' });
  }
});

// 4. Task Discussion Assistant
router.post('/task-assistant', authenticateToken, async (req, res) => {
  try {
    const { taskId, userPrompt } = req.body;
    if (!taskId) {
      return res.status(400).json({ error: 'Task ID is required' });
    }

    const task = await prisma.task.findUnique({
      where: { id: taskId },
      include: {
        comments: {
          include: {
            author: { select: { name: true } }
          }
        }
      }
    });

    if (!task) return res.status(404).json({ error: 'Task not found' });

    const reply = await generateTaskCommentSuggestion(task, task.comments, userPrompt);
    res.json({ reply });
  } catch (error) {
    console.error('AI task assistant error:', error);
    res.status(500).json({ error: 'Failed to generate task assistant reply' });
  }
});

// 5. Global Copilot Chat
router.post('/chat', authenticateToken, async (req, res) => {
  try {
    const { message, projectId } = req.body;
    if (!message) {
      return res.status(400).json({ error: 'Message is required' });
    }

    let project = null;
    let columns = [];

    if (projectId) {
      project = await prisma.project.findUnique({
        where: { id: projectId },
        include: {
          columns: {
            orderBy: { order: 'asc' },
            include: {
              tasks: {
                orderBy: { order: 'asc' },
                include: {
                  assignees: {
                    include: {
                      user: {
                        select: { id: true, name: true, email: true, avatarUrl: true }
                      }
                    }
                  },
                  comments: {
                    include: {
                      author: {
                        select: { id: true, name: true }
                      }
                    }
                  }
                }
              }
            }
          },
          members: {
            include: {
              user: {
                select: { id: true, name: true, email: true, avatarUrl: true }
              }
            }
          }
        }
      });
      if (project) {
        columns = project.columns;
      }
    }

    // Fetch all 14 corporate team members & executives across the workspace
    const allUsers = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true
      }
    });

    const reply = await copilotChat(message, project, columns, allUsers, req.user);
    res.json({ reply });
  } catch (error) {
    console.error('AI chat error:', error);
    res.status(500).json({ error: 'Failed to process AI chat' });
  }
});

// 6. AI Smart Assign (Suggest optimal assignee based on workload & expertise)
router.post('/smart-assign', authenticateToken, async (req, res) => {
  try {
    const { taskId, title, description, projectId } = req.body;
    
    // Fetch all users
    const allUsers = await prisma.user.findMany({
      select: { id: true, name: true, email: true, avatarUrl: true }
    });

    let project = null;
    if (projectId) {
      project = await prisma.project.findUnique({
        where: { id: projectId },
        include: {
          columns: {
            include: {
              tasks: {
                include: {
                  assignees: { include: { user: true } }
                }
              }
            }
          }
        }
      });
    }

    const { smartAssignTask } = require('../services/ai');
    const recommendation = await smartAssignTask(
      { title, description },
      allUsers,
      project?.columns || []
    );

    res.json({ recommendation });
  } catch (error) {
    console.error('AI smart-assign error:', error);
    res.status(500).json({ error: 'Failed to generate smart assignment' });
  }
});

// 7. AI Workload Distribution Analysis
router.post('/workload-analysis', authenticateToken, async (req, res) => {
  try {
    const { projectId } = req.body;
    if (!projectId) return res.status(400).json({ error: 'Project ID required' });

    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        columns: {
          include: {
            tasks: {
              include: {
                assignees: { include: { user: true } }
              }
            }
          }
        },
        members: { include: { user: true } }
      }
    });

    if (!project) return res.status(404).json({ error: 'Project not found' });

    const allUsers = await prisma.user.findMany({
      select: { id: true, name: true, email: true }
    });

    const { analyzeWorkloadDistribution } = require('../services/ai');
    const analysis = await analyzeWorkloadDistribution(project, project.columns, allUsers);
    res.json({ analysis });
  } catch (error) {
    console.error('AI workload analysis error:', error);
    res.status(500).json({ error: 'Failed to analyze workload distribution' });
  }
});

module.exports = router;
