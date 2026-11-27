const bcrypt = require('bcryptjs');
const prisma = require('./db');

async function seed() {
  console.log('🌱 Starting comprehensive database seed with enterprise teams, bosses & Unsplash portraits...');

  // Clear existing
  await prisma.notification.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.taskAssignee.deleteMany();
  await prisma.task.deleteMany();
  await prisma.column.deleteMany();
  await prisma.projectMember.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Create Executive Leadership (Bosses) & Diverse Engineering Workforce
  const usersData = [
    // Executives / Bosses
    {
      email: 'elena@pulse.dev',
      name: 'Elena Rostova',
      avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=256&auto=format&fit=crop&q=80' // CEO
    },
    {
      email: 'priya@pulse.dev',
      name: 'Priya Sharma',
      avatarUrl: 'https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=256&auto=format&fit=crop&q=80' // CTO
    },
    {
      email: 'marcus@pulse.dev',
      name: 'Marcus Vance',
      avatarUrl: 'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=256&auto=format&fit=crop&q=80' // VP Product
    },
    {
      email: 'david.kim@pulse.dev',
      name: 'David H. Kim',
      avatarUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=256&auto=format&fit=crop&q=80' // VP Engineering
    },
    // Staff & Lead Engineers
    {
      email: 'alex@pulse.dev',
      name: 'Alex Rivera',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=256&auto=format&fit=crop&q=80' // Staff Architect
    },
    {
      email: 'sarah@pulse.dev',
      name: 'Sarah Chen',
      avatarUrl: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=256&auto=format&fit=crop&q=80' // Lead Frontend
    },
    {
      email: 'michael@pulse.dev',
      name: 'Michael Chang',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=256&auto=format&fit=crop&q=80' // Principal SRE
    },
    // Designers
    {
      email: 'liam@pulse.dev',
      name: 'Liam O\'Connor',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=256&auto=format&fit=crop&q=80' // Product Designer
    },
    {
      email: 'sofia@pulse.dev',
      name: 'Sofia Rossi',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=256&auto=format&fit=crop&q=80' // Motion & Design
    },
    // Specialized Engineers
    {
      email: 'aisha@pulse.dev',
      name: 'Aisha Patel',
      avatarUrl: 'https://images.unsplash.com/photo-1567532939604-b6b5b0db2604?w=256&auto=format&fit=crop&q=80' // Mobile Lead
    },
    {
      email: 'carlos@pulse.dev',
      name: 'Carlos Gomez',
      avatarUrl: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?w=256&auto=format&fit=crop&q=80' // Full-Stack
    },
    {
      email: 'maya@pulse.dev',
      name: 'Maya Lin',
      avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=256&auto=format&fit=crop&q=80' // QA Lead
    },
    {
      email: 'lucas@pulse.dev',
      name: 'Lucas Tremblay',
      avatarUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=256&auto=format&fit=crop&q=80' // Security Lead
    },
    {
      email: 'olivia@pulse.dev',
      name: 'Olivia Vance',
      avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=256&auto=format&fit=crop&q=80' // Product Ops
    }
  ];

  const createdUsers = {};
  for (const u of usersData) {
    createdUsers[u.email] = await prisma.user.create({
      data: {
        email: u.email,
        name: u.name,
        passwordHash,
        avatarUrl: u.avatarUrl
      }
    });
  }

  console.log(`👤 Created ${Object.keys(createdUsers).length} diverse employees & leadership profiles.`);

  // 2. PROJECT 1: Pulse Core Platform (PLS)
  const p1 = await prisma.project.create({
    data: {
      name: 'Pulse Core Platform',
      key: 'PLS',
      description: 'Primary web application, collaborative multiplayer engine, and enterprise APIs.',
      ownerId: createdUsers['elena@pulse.dev'].id,
      members: {
        create: Object.values(createdUsers).map((u, i) => ({
          userId: u.id,
          role: i < 4 ? 'ADMIN' : 'MEMBER'
        }))
      }
    }
  });

  const p1Cols = {
    backlog: await prisma.column.create({ data: { name: 'Backlog', order: 0, projectId: p1.id } }),
    todo: await prisma.column.create({ data: { name: 'To Do', order: 1, projectId: p1.id } }),
    inProgress: await prisma.column.create({ data: { name: 'In Progress', order: 2, projectId: p1.id } }),
    inReview: await prisma.column.create({ data: { name: 'In Review', order: 3, projectId: p1.id } }),
    done: await prisma.column.create({ data: { name: 'Done', order: 4, projectId: p1.id } })
  };

  // PLS Tasks
  const t1 = await prisma.task.create({
    data: {
      projectId: p1.id,
      columnId: p1Cols.inProgress.id,
      taskNumber: 1,
      title: 'Integrate Gemini AI Copilot for autonomous sprint generation',
      description: 'Connect Google Gemini Flash API with model fallbacks to synthesize tasks, generate acceptance criteria, and provide contextual task guidance.',
      priority: 'URGENT',
      order: 0,
      dueDate: new Date(Date.now() + 86400000 * 2),
      assignees: { create: [{ userId: createdUsers['alex@pulse.dev'].id }, { userId: createdUsers['priya@pulse.dev'].id }] }
    }
  });

  const t2 = await prisma.task.create({
    data: {
      projectId: p1.id,
      columnId: p1Cols.inProgress.id,
      taskNumber: 2,
      title: 'Optimize viewport layout and multi-view switcher (Board vs List vs Insights)',
      description: 'Eliminate viewport bottom void with grounded columns and provide structured table view with real-time filters.',
      priority: 'HIGH',
      order: 1,
      dueDate: new Date(Date.now() + 86400000 * 3),
      assignees: { create: [{ userId: createdUsers['sarah@pulse.dev'].id }, { userId: createdUsers['liam@pulse.dev'].id }] }
    }
  });

  await prisma.task.create({
    data: {
      projectId: p1.id,
      columnId: p1Cols.todo.id,
      taskNumber: 3,
      title: 'Implement database indexing on Task (projectId, columnId, order)',
      description: 'Add composite indexes to SQLite and Postgres schemas to keep drag-and-drop sub-5ms at 100k tasks.',
      priority: 'HIGH',
      order: 0,
      dueDate: new Date(Date.now() + 86400000 * 5),
      assignees: { create: [{ userId: createdUsers['michael@pulse.dev'].id }] }
    }
  });

  await prisma.task.create({
    data: {
      projectId: p1.id,
      columnId: p1Cols.todo.id,
      taskNumber: 4,
      title: 'Design interactive project briefing modal with sprint health metrics',
      description: 'Executive briefing modal rendering velocity gauges, blocker alerts, and daily AI standups.',
      priority: 'MEDIUM',
      order: 1,
      assignees: { create: [{ userId: createdUsers['sofia@pulse.dev'].id }, { userId: createdUsers['marcus@pulse.dev'].id }] }
    }
  });

  await prisma.task.create({
    data: {
      projectId: p1.id,
      columnId: p1Cols.inReview.id,
      taskNumber: 5,
      title: 'Bidirectional WebSocket broadcast on task drag and drop',
      description: 'Real-time multi-tab synchronization with room partitioning under project IDs.',
      priority: 'HIGH',
      order: 0,
      assignees: { create: [{ userId: createdUsers['carlos@pulse.dev'].id }] }
    }
  });

  await prisma.task.create({
    data: {
      projectId: p1.id,
      columnId: p1Cols.done.id,
      taskNumber: 6,
      title: 'Light Theme UI System & high-contrast slate color tokens',
      description: 'Implemented modern clean Light Theme with high contrast slate typography, white cards, and distinct status badges.',
      priority: 'MEDIUM',
      order: 0,
      assignees: { create: [{ userId: createdUsers['sarah@pulse.dev'].id }] }
    }
  });

  await prisma.task.create({
    data: {
      projectId: p1.id,
      columnId: p1Cols.done.id,
      taskNumber: 7,
      title: 'Authentication & Session Security with bcrypt and JWT tokens',
      description: 'Secure registration, login, and bearer authorization middleware for protected API endpoints.',
      priority: 'HIGH',
      order: 1,
      assignees: { create: [{ userId: createdUsers['lucas@pulse.dev'].id }] }
    }
  });

  await prisma.task.create({
    data: {
      projectId: p1.id,
      columnId: p1Cols.backlog.id,
      taskNumber: 8,
      title: 'Fuzzy command menu (Cmd+K) with natural language task search',
      description: 'Quick switcher supporting fuzzy search across tasks, members, projects, and AI actions.',
      priority: 'LOW',
      order: 0,
      assignees: { create: [{ userId: createdUsers['liam@pulse.dev'].id }] }
    }
  });

  await prisma.task.create({
    data: {
      projectId: p1.id,
      columnId: p1Cols.backlog.id,
      taskNumber: 9,
      title: 'Automated E2E Playwright regression suite for board drag actions',
      description: 'Simulate concurrent multi-user drag operations and verify database persistence.',
      priority: 'MEDIUM',
      order: 1,
      assignees: { create: [{ userId: createdUsers['maya@pulse.dev'].id }] }
    }
  });

  // Comments on Task 1
  await prisma.comment.create({
    data: {
      taskId: t1.id,
      authorId: createdUsers['priya@pulse.dev'].id,
      content: 'I reviewed the Gemini 2.0 Flash REST endpoints. Latency is under 300ms, which is ideal for real-time task breakdowns.'
    }
  });
  await prisma.comment.create({
    data: {
      taskId: t1.id,
      authorId: createdUsers['alex@pulse.dev'].id,
      content: 'Agreed! Added fallback heuristic generation so the user experience never blocks even if offline.'
    }
  });
  await prisma.comment.create({
    data: {
      taskId: t1.id,
      authorId: createdUsers['elena@pulse.dev'].id,
      content: 'Terrific work team. Let us ensure the AI copilot is easily accessible from both the top toolbar and each task drawer.'
    }
  });

  // 3. PROJECT 2: Mobile Companion App (MOB)
  const p2 = await prisma.project.create({
    data: {
      name: 'Mobile iOS & Android Companion',
      key: 'MOB',
      description: 'Native mobile client with offline-first synchronization and push notification badges.',
      ownerId: createdUsers['david.kim@pulse.dev'].id,
      members: {
        create: [
          { userId: createdUsers['david.kim@pulse.dev'].id, role: 'ADMIN' },
          { userId: createdUsers['aisha@pulse.dev'].id, role: 'ADMIN' },
          { userId: createdUsers['sarah@pulse.dev'].id, role: 'MEMBER' },
          { userId: createdUsers['sofia@pulse.dev'].id, role: 'MEMBER' }
        ]
      }
    }
  });

  const p2Cols = {
    backlog: await prisma.column.create({ data: { name: 'Backlog', order: 0, projectId: p2.id } }),
    todo: await prisma.column.create({ data: { name: 'To Do', order: 1, projectId: p2.id } }),
    inProgress: await prisma.column.create({ data: { name: 'In Progress', order: 2, projectId: p2.id } }),
    done: await prisma.column.create({ data: { name: 'Done', order: 3, projectId: p2.id } })
  };

  await prisma.task.create({
    data: {
      projectId: p2.id,
      columnId: p2Cols.inProgress.id,
      taskNumber: 1,
      title: 'Biometric FaceID & Fingerprint Authentication flow',
      description: 'Implement local keychain storage and secure biometric hardware gating.',
      priority: 'HIGH',
      order: 0,
      dueDate: new Date(Date.now() + 86400000 * 4),
      assignees: { create: [{ userId: createdUsers['aisha@pulse.dev'].id }] }
    }
  });

  await prisma.task.create({
    data: {
      projectId: p2.id,
      columnId: p2Cols.todo.id,
      taskNumber: 2,
      title: 'Offline write cache using SQLite with conflict-free sync',
      description: 'Allow offline task editing and automatically replay mutations on network reconnect.',
      priority: 'URGENT',
      order: 0,
      assignees: { create: [{ userId: createdUsers['aisha@pulse.dev'].id }] }
    }
  });

  await prisma.task.create({
    data: {
      projectId: p2.id,
      columnId: p2Cols.done.id,
      taskNumber: 3,
      title: 'Haptic feedback on card drag and column drop release',
      description: 'Integrated iOS CoreHaptics and Android HapticFeedbackConstants.',
      priority: 'LOW',
      order: 0,
      assignees: { create: [{ userId: createdUsers['sofia@pulse.dev'].id }] }
    }
  });

  // 4. Notifications
  await prisma.notification.create({
    data: {
      userId: createdUsers['alex@pulse.dev'].id,
      type: 'TASK_ASSIGNED',
      title: 'New AI Directive Assigned',
      message: 'Elena Rostova assigned you to #PLS-1: Integrate Gemini AI Copilot',
      linkUrl: `/projects/${p1.id}?task=${t1.id}`
    }
  });

  await prisma.notification.create({
    data: {
      userId: createdUsers['alex@pulse.dev'].id,
      type: 'TASK_COMMENT',
      title: 'New Comment from CEO',
      message: 'Elena Rostova commented on #PLS-1: Integrate Gemini AI Copilot',
      linkUrl: `/projects/${p1.id}?task=${t1.id}`
    }
  });

  console.log('✅ Seeding complete! Populated 14 corporate employees & bosses, 2 active projects, 12 tasks with rich comments.');
}

seed()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
