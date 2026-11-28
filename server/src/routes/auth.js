const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const prisma = require('../db');
const { authenticateToken, JWT_SECRET } = require('../middleware/auth');

const router = express.Router();

const USER_PROFILE_SELECT = {
  id: true,
  email: true,
  name: true,
  avatarUrl: true,
  bio: true,
  title: true,
  department: true,
  location: true,
  timezone: true,
  skills: true,
  availability: true,
  createdAt: true
};

const VALID_AVAILABILITIES = new Set(['AVAILABLE', 'FOCUS', 'MEETING', 'OOO']);
const MAX_AVATAR_BYTES = 512000; // 500KB

function validateAvatarUrl(avatarUrl) {
  if (avatarUrl === undefined || avatarUrl === null || avatarUrl === '') {
    return { valid: true, value: avatarUrl === '' ? null : avatarUrl };
  }
  if (typeof avatarUrl !== 'string') {
    return { valid: false, error: 'avatarUrl must be a string' };
  }
  const trimmed = avatarUrl.trim();
  if (/^https?:\/\/.+/i.test(trimmed)) {
    return { valid: true, value: trimmed };
  }
  const dataUriMatch = trimmed.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/i);
  if (!dataUriMatch) {
    return { valid: false, error: 'avatarUrl must be an http(s) URL or a PNG/JPEG/WEBP/GIF base64 data URI' };
  }
  const decodedBytes = Buffer.from(dataUriMatch[2], 'base64').length;
  if (decodedBytes > MAX_AVATAR_BYTES) {
    return { valid: false, error: 'Avatar image exceeds maximum allowed size of 500KB' };
  }
  return { valid: true, value: trimmed };
}

// Register
router.post('/register', async (req, res) => {
  try {
    const { email, password, name, avatarUrl } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Name, email, and password are required' });
    }

    const avatarCheck = validateAvatarUrl(avatarUrl);
    if (!avatarCheck.valid) {
      return res.status(400).json({ error: avatarCheck.error });
    }

    const existingUser = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existingUser) {
      return res.status(400).json({ error: 'An account with this email already exists' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Default avatar if none provided
    const defaultAvatar = avatarCheck.value || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name)}&backgroundColor=5e6ad2`;

    const user = await prisma.user.create({
      data: {
        email: email.toLowerCase(),
        passwordHash,
        name: name.trim(),
        avatarUrl: defaultAvatar
      },
      select: USER_PROFILE_SELECT
    });

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      message: 'Account created successfully',
      token,
      user
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error during registration' });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      message: 'Logged in successfully',
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        avatarUrl: user.avatarUrl,
        bio: user.bio,
        title: user.title,
        department: user.department,
        location: user.location,
        timezone: user.timezone,
        skills: user.skills,
        availability: user.availability,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error during login' });
  }
});

// Current User profile + personal stats
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const userId = req.user.id;
    const [assignedCount, completedCount, activeProjectsCount, timeAgg] = await Promise.all([
      prisma.task.count({
        where: { assignees: { some: { userId } } }
      }),
      prisma.task.count({
        where: {
          assignees: { some: { userId } },
          column: { name: 'Done' }
        }
      }),
      prisma.project.count({
        where: {
          OR: [
            { ownerId: userId },
            { members: { some: { userId } } }
          ]
        }
      }),
      prisma.timeLog.aggregate({
        where: { userId },
        _sum: { minutes: true }
      })
    ]);

    res.json({
      user: req.user,
      stats: {
        assignedCount,
        completedCount,
        activeProjectsCount,
        totalLoggedMinutes: timeAgg._sum.minutes || 0
      }
    });
  } catch (error) {
    console.error('Fetch /me error:', error);
    res.status(500).json({ error: 'Failed to fetch user profile' });
  }
});

// Update current user profile
router.patch('/profile', authenticateToken, async (req, res) => {
  try {
    const {
      name,
      title,
      department,
      bio,
      location,
      timezone,
      skills,
      availability,
      avatarUrl
    } = req.body;

    const data = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({ error: 'Name cannot be empty' });
      }
      data.name = name.trim();
    }

    if (availability !== undefined) {
      if (!VALID_AVAILABILITIES.has(availability)) {
        return res.status(400).json({ error: 'Invalid availability status' });
      }
      data.availability = availability;
    }

    if (avatarUrl !== undefined) {
      const avatarCheck = validateAvatarUrl(avatarUrl);
      if (!avatarCheck.valid) {
        return res.status(400).json({ error: avatarCheck.error });
      }
      data.avatarUrl = avatarCheck.value;
    }

    if (title !== undefined) data.title = title ? String(title).trim() : null;
    if (department !== undefined) data.department = department ? String(department).trim() : null;
    if (bio !== undefined) data.bio = bio ? String(bio).trim() : null;
    if (location !== undefined) data.location = location ? String(location).trim() : null;
    if (timezone !== undefined) data.timezone = timezone ? String(timezone).trim() : null;
    if (skills !== undefined) {
      data.skills = Array.isArray(skills)
        ? skills.map(s => String(s).trim()).filter(Boolean).join(', ')
        : (skills ? String(skills).trim() : null);
    }

    const user = await prisma.user.update({
      where: { id: req.user.id },
      data,
      select: USER_PROFILE_SELECT
    });

    res.json({ user });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

// Change password
router.patch('/password', authenticateToken, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current password and new password are required' });
    }

    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters long' });
    }

    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, passwordHash: true }
    });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!isMatch) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(newPassword, salt);

    await prisma.user.update({
      where: { id: req.user.id },
      data: { passwordHash }
    });

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({ error: 'Failed to update password' });
  }
});

// List all users (for project member search & assignee selection)
router.get('/users', authenticateToken, async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        avatarUrl: true,
        title: true,
        department: true,
        availability: true
      },
      take: 50
    });
    res.json({ users });
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

module.exports = router;
