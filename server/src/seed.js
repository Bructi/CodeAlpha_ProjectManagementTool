const bcrypt = require('bcryptjs');
const prisma = require('./db');

async function seed() {
  console.log('🌱 Seeding database...');

  // Clear existing
  await prisma.notification.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.taskAssignee.deleteMany();
  await prisma.task.deleteMany();
  await prisma.column.deleteMany();
  await prisma.projectMember.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();

  // Create Users
  const passwordHash = await bcrypt.hash('password123', 10);

  const alex = await prisma.user.create({
    data: {
      email: 'alex@pulse.dev',
      name: 'Alex Rivera',
      passwordHash,
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
    }
  });

  const sarah = await prisma.user.create({
    data: {
      email: 'sarah@pulse.dev',
      name: 'Sarah Chen',
      passwordHash,
      avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80'
    }
  });

  const david = await prisma.user.create({
    data: {
      email: 'david@pulse.dev',
      name: 'David Kim',
      passwordHash,
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80'
    }
  });

  console.log('👤 Created demo users: alex@pulse.dev, sarah@pulse.dev, david@pulse.dev (pwd: password123)');

  // Create Project
  const project = await prisma.project.create({
    data: {
      name: 'Pulse Core Engineering',
      key: 'PLS',
      description: 'Collaborative development for the next-generation workflow and real-time engine.',
      ownerId: alex.id,
      members: {
        create: [
          { userId: alex.id, role: 'ADMIN' },
          { userId: sarah.id, role: 'MEMBER' },
          { userId: david.id, role: 'MEMBER' }
        ]
      }
    }
  });

  // Create Columns
  const backlog = await prisma.column.create({
    data: { name: 'Backlog', order: 0, projectId: project.id }
  });
  const todo = await prisma.column.create({
    data: { name: 'To Do', order: 1, projectId: project.id }
  });
  const inProgress = await prisma.column.create({
    data: { name: 'In Progress', order: 2, projectId: project.id }
  });
  const inReview = await prisma.column.create({
    data: { name: 'In Review', order: 3, projectId: project.id }
  });
  const done = await prisma.column.create({
    data: { name: 'Done', order: 4, projectId: project.id }
  });

  // Tasks in Backlog
  await prisma.task.create({
    data: {
      projectId: project.id,
      columnId: backlog.id,
      taskNumber: 1,
      title: 'Audit client bundle sizes and optimize code splitting',
      description: 'Analyze initial chunk size with Vite rollup visualizer and implement lazy loading on modals.',
      priority: 'LOW',
      order: 0,
      assignees: { create: [{ userId: david.id }] }
    }
  });

  // Tasks in To Do
  const task2 = await prisma.task.create({
    data: {
      projectId: project.id,
      columnId: todo.id,
      taskNumber: 2,
      title: 'Design keyboard navigation shortcuts (Linear command-menu style)',
      description: 'Add quick hotkeys: `c` to open new task modal, `cmd+k` for global fuzzy search, `esc` to close dialogs.',
      priority: 'HIGH',
      order: 0,
      dueDate: new Date(Date.now() + 86400000 * 3),
      assignees: { create: [{ userId: sarah.id }, { userId: alex.id }] }
    }
  });

  // Tasks in In Progress
  const task3 = await prisma.task.create({
    data: {
      projectId: project.id,
      columnId: inProgress.id,
      taskNumber: 3,
      title: 'Implement bidirectional WebSocket sync with Socket.io rooms',
      description: 'Ensure smooth multi-tab drag and drop sync and broadcast comment events in real-time.',
      priority: 'URGENT',
      order: 0,
      dueDate: new Date(Date.now() + 86400000 * 1),
      assignees: { create: [{ userId: alex.id }] }
    }
  });

  // Tasks in In Review
  await prisma.task.create({
    data: {
      projectId: project.id,
      columnId: inReview.id,
      taskNumber: 4,
      title: 'Build task discussion thread with instant optimistic UI',
      description: 'Support threaded comments with author avatars and formatted markdown blocks.',
      priority: 'MEDIUM',
      order: 0,
      assignees: { create: [{ userId: sarah.id }] }
    }
  });

  // Tasks in Done
  await prisma.task.create({
    data: {
      projectId: project.id,
      columnId: done.id,
      taskNumber: 5,
      title: 'Configure Linear color token palette (#010102, #0f1011, #5e6ad2)',
      description: 'Extract exact design tokens from awesome-design-md into Tailwind CSS config.',
      priority: 'HIGH',
      order: 0,
      assignees: { create: [{ userId: alex.id }] }
    }
  });

  // Add sample comments to Task 3
  await prisma.comment.create({
    data: {
      taskId: task3.id,
      authorId: sarah.id,
      content: 'I verified the room partition logic. Project IDs as room keys keeps broadcast overhead minimal.'
    }
  });

  await prisma.comment.create({
    data: {
      taskId: task3.id,
      authorId: alex.id,
      content: 'Awesome! Adding optimistic position updates on the React client side next.'
    }
  });

  // Add sample notification
  await prisma.notification.create({
    data: {
      userId: alex.id,
      type: 'TASK_ASSIGNED',
      title: 'Task Assigned',
      message: 'Sarah Chen assigned you to #PLS-2: Design keyboard navigation shortcuts',
      linkUrl: `/projects/${project.id}?task=${task2.id}`
    }
  });

  console.log('✅ Seeding complete! Project PLS initialized with 5 tasks and comments.');
}

seed()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
