import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  Upload,
  User,
  Lock,
  Briefcase,
  MapPin,
  Clock,
  Tag,
  Plus,
  Loader2,
  CheckCircle2,
  FolderKanban,
  ListTodo,
} from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

const AVAILABILITY_OPTIONS = [
  { value: 'AVAILABLE', label: 'Available', dot: 'bg-emerald-500' },
  { value: 'FOCUS', label: 'Deep Focus', dot: 'bg-[#1D4ED8]' },
  { value: 'MEETING', label: 'In a Meeting', dot: 'bg-amber-500' },
  { value: 'OOO', label: 'Out of Office', dot: 'bg-neutral-400' },
];

const MAX_AVATAR_BYTES = 500 * 1024;
const ALLOWED_MIME_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif'];

function formatMinutes(totalMins) {
  if (!totalMins || totalMins <= 0) return '0m';
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export default function ProfileModal({ onClose }) {
  const { user, updateUser } = useAuth();
  const { addToast } = useToast();
  const fileInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('profile'); // 'profile' | 'security'
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [stats, setStats] = useState({
    assignedCount: 0,
    completedCount: 0,
    activeProjectsCount: 0,
    totalLoggedMinutes: 0,
  });

  // Profile fields
  const [name, setName] = useState(user?.name || '');
  const [title, setTitle] = useState(user?.title || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [location, setLocation] = useState(user?.location || '');
  const [timezone, setTimezone] = useState(user?.timezone || '');
  const [availability, setAvailability] = useState(user?.availability || 'AVAILABLE');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [skills, setSkills] = useState(() =>
    user?.skills
      ? user.skills
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      : []
  );
  const [skillInput, setSkillInput] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Password fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    let mounted = true;
    api
      .get('/auth/me')
      .then((res) => {
        if (!mounted) return;
        const u = res.data.user;
        if (u) {
          setName(u.name || '');
          setTitle(u.title || '');
          setDepartment(u.department || '');
          setBio(u.bio || '');
          setLocation(u.location || '');
          setTimezone(u.timezone || '');
          setAvailability(u.availability || 'AVAILABLE');
          setAvatarUrl(u.avatarUrl || '');
          setSkills(
            u.skills
              ? u.skills
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean)
              : []
          );
          updateUser(u);
        }
        if (res.data.stats) {
          setStats(res.data.stats);
        }
      })
      .catch((err) => {
        console.error(err);
      })
      .finally(() => {
        if (mounted) setLoadingProfile(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const handleAvatarFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      addToast('Please upload a PNG, JPEG, WebP, or GIF image.', 'error');
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      addToast('Avatar image must be 500KB or smaller.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAvatarUrl(reader.result);
      }
    };
    reader.onerror = () => {
      addToast('Failed to read image file.', 'error');
    };
    reader.readAsDataURL(file);
  };

  const handleAddSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    if (!skills.includes(trimmed)) {
      setSkills((prev) => [...prev, trimmed]);
    }
    setSkillInput('');
  };

  const handleRemoveSkill = (skillToRemove) => {
    setSkills((prev) => prev.filter((s) => s !== skillToRemove));
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!name.trim() || savingProfile) return;
    setSavingProfile(true);
    try {
      const res = await api.patch('/auth/profile', {
        name: name.trim(),
        title: title.trim() || null,
        department: department.trim() || null,
        bio: bio.trim() || null,
        location: location.trim() || null,
        timezone: timezone.trim() || null,
        skills: skills.join(', ') || null,
        availability,
        avatarUrl: avatarUrl.trim() || null,
      });
      updateUser(res.data.user);
      addToast('Profile updated.', 'success');
      onClose();
    } catch (err) {
      console.error(err);
      addToast(err.response?.data?.error || 'Failed to update profile.', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    if (savingPassword) return;
    if (newPassword.length < 6) {
      addToast('New password must be at least 6 characters.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      addToast('New passwords do not match.', 'error');
      return;
    }
    setSavingPassword(true);
    try {
      await api.patch('/auth/password', {
        currentPassword,
        newPassword,
      });
      addToast('Password changed successfully.', 'success');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      console.error(err);
      addToast(err.response?.data?.error || 'Failed to change password.', 'error');
    } finally {
      setSavingPassword(false);
    }
  };

  const previewAvatar =
    avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(name || user?.name || 'U')}`;

  return (
    <div className="fixed inset-0 bg-ink-primary/45 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Edit Profile"
        className="bg-white border border-border-strong rounded-md w-full max-w-2xl shadow-popover overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-hairline bg-subtle flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <User className="w-4 h-4 text-[#E04E2A]" />
            <div>
              <h3 className="text-sm font-semibold text-ink-primary">Account & Profile</h3>
              <p className="font-mono text-[10px] text-ink-muted">{user?.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile modal"
            className="text-ink-muted hover:text-ink-primary p-1 rounded transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Personal Stats Strip */}
        <div className="grid grid-cols-4 border-b border-hairline bg-canvas divide-x divide-hairline shrink-0">
          <div className="px-4 py-2.5">
            <div className="text-[10px] font-mono uppercase text-ink-muted flex items-center gap-1">
              <ListTodo className="w-3 h-3" />
              <span>Assigned</span>
            </div>
            <div className="font-mono text-sm font-bold text-ink-primary tabular-nums mt-0.5">
              {stats.assignedCount}
            </div>
          </div>
          <div className="px-4 py-2.5">
            <div className="text-[10px] font-mono uppercase text-ink-muted flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-status-done" />
              <span>Completed</span>
            </div>
            <div className="font-mono text-sm font-bold text-ink-primary tabular-nums mt-0.5">
              {stats.completedCount}
            </div>
          </div>
          <div className="px-4 py-2.5">
            <div className="text-[10px] font-mono uppercase text-ink-muted flex items-center gap-1">
              <FolderKanban className="w-3 h-3" />
              <span>Projects</span>
            </div>
            <div className="font-mono text-sm font-bold text-ink-primary tabular-nums mt-0.5">
              {stats.activeProjectsCount}
            </div>
          </div>
          <div className="px-4 py-2.5">
            <div className="text-[10px] font-mono uppercase text-ink-muted flex items-center gap-1">
              <Clock className="w-3 h-3" />
              <span>Logged</span>
            </div>
            <div className="font-mono text-sm font-bold text-ink-primary tabular-nums mt-0.5">
              {formatMinutes(stats.totalLoggedMinutes)}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-5 border-b border-hairline bg-white flex gap-5 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'profile'
                ? 'border-[#E04E2A] text-ink-primary'
                : 'border-transparent text-ink-muted hover:text-ink-primary'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Profile Details</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('security')}
            className={`py-2.5 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
              activeTab === 'security'
                ? 'border-[#E04E2A] text-ink-primary'
                : 'border-transparent text-ink-muted hover:text-ink-primary'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>Security & Password</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 bg-white">
          {loadingProfile ? (
            <div className="py-12 flex items-center justify-center">
              <Loader2 className="w-5 h-5 text-[#E04E2A] animate-spin" />
            </div>
          ) : activeTab === 'profile' ? (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              {/* Avatar Upload + URL */}
              <div className="flex items-start gap-4 p-3.5 rounded-md bg-canvas border border-hairline">
                <img
                  src={previewAvatar}
                  alt={name}
                  className="w-16 h-16 rounded-full object-cover border border-border-strong shrink-0 bg-white"
                />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleAvatarFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded bg-white hover:bg-subtle border border-border-strong text-xs font-semibold text-ink-primary transition-colors"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload image</span>
                    </button>
                    {avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setAvatarUrl('')}
                        className="text-[11px] text-ink-muted hover:text-[#E04E2A] font-medium"
                      >
                        Reset
                      </button>
                    )}
                    <span className="font-mono text-[10px] text-ink-muted">
                      PNG, JPG, WebP, GIF up to 500KB
                    </span>
                  </div>
                  <input
                    type="text"
                    value={avatarUrl.startsWith('data:') ? '' : avatarUrl}
                    onChange={(e) => setAvatarUrl(e.target.value)}
                    placeholder={
                      avatarUrl.startsWith('data:')
                        ? 'Uploaded image (base64)'
                        : 'Or paste https:// image URL...'
                    }
                    className="w-full bg-white border border-hairline rounded px-2.5 py-1.5 text-xs text-ink-primary placeholder:text-ink-muted focus:border-ink-primary outline-none"
                  />
                </div>
              </div>

              {/* Name & Availability */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-ink-primary mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-canvas border border-hairline rounded px-3 py-1.5 text-xs text-ink-primary focus:bg-white focus:border-ink-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-primary mb-1">
                    Availability Status
                  </label>
                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                    className="w-full bg-canvas border border-hairline rounded px-3 py-1.5 text-xs font-medium text-ink-primary focus:bg-white focus:border-ink-primary outline-none"
                  >
                    {AVAILABILITY_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Title & Department */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-ink-primary mb-1 flex items-center gap-1">
                    <Briefcase className="w-3 h-3 text-ink-muted" />
                    <span>Role / Title</span>
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Staff Frontend Engineer"
                    className="w-full bg-canvas border border-hairline rounded px-3 py-1.5 text-xs text-ink-primary focus:bg-white focus:border-ink-primary outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-ink-primary mb-1">
                    Department / Team
                  </label>
                  <input
                    type="text"
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    placeholder="e.g. Core Platform"
                    className="w-full bg-canvas border border-hairline rounded px-3 py-1.5 text-xs text-ink-primary focus:bg-white focus:border-ink-primary outline-none"
                  />
                </div>
              </div>

              {/* Location & Timezone */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-ink-primary mb-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-ink-muted" />
                    <span>Location</span>
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. San Francisco, CA"
                    className="w-full bg-canvas border border-hairline rounded px-3 py-1.5 text-xs text-ink-primary focus:bg-white focus:border-ink-primary outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-ink-primary mb-1 flex items-center gap-1">
                    <Clock className="w-3 h-3 text-ink-muted" />
                    <span>Timezone</span>
                  </label>
                  <input
                    type="text"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    placeholder="e.g. UTC-8 (PST)"
                    className="w-full bg-canvas border border-hairline rounded px-3 py-1.5 text-xs text-ink-primary focus:bg-white focus:border-ink-primary outline-none"
                  />
                </div>
              </div>

              {/* Bio */}
              <div>
                <label className="block text-xs font-semibold text-ink-primary mb-1">Bio</label>
                <textarea
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="What are you focusing on?"
                  className="w-full bg-canvas border border-hairline rounded px-3 py-2 text-xs text-ink-primary focus:bg-white focus:border-ink-primary outline-none resize-none"
                />
              </div>

              {/* Skills Tags */}
              <div>
                <label className="text-xs font-semibold text-ink-primary mb-1 flex items-center gap-1">
                  <Tag className="w-3 h-3 text-ink-muted" />
                  <span>Skills & Expertise</span>
                </label>
                <div className="flex gap-1.5 mb-2">
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddSkill();
                      }
                    }}
                    placeholder="Add a skill (e.g. React, Prisma, Go)..."
                    className="flex-1 bg-canvas border border-hairline rounded px-2.5 py-1.5 text-xs text-ink-primary focus:bg-white focus:border-ink-primary outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddSkill}
                    className="px-2.5 py-1.5 rounded bg-subtle hover:bg-border-strong/40 border border-hairline text-xs font-semibold text-ink-primary flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add</span>
                  </button>
                </div>
                {skills.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {skills.map((skill) => (
                      <span
                        key={skill}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-subtle border border-hairline text-[11px] font-medium text-ink-primary"
                      >
                        <span>{skill}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSkill(skill)}
                          aria-label={`Remove ${skill}`}
                          className="text-ink-muted hover:text-[#E04E2A]"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-hairline flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3 py-1.5 rounded text-xs font-medium text-ink-secondary hover:bg-subtle transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile || !name.trim()}
                  className="px-4 py-1.5 rounded bg-[#E04E2A] hover:bg-[#C83F1D] text-white text-xs font-semibold disabled:opacity-50 transition-colors flex items-center gap-1.5"
                >
                  {savingProfile && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Save Profile</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleSavePassword} className="space-y-4 max-w-md">
              <div>
                <label className="block text-xs font-semibold text-ink-primary mb-1">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full bg-canvas border border-hairline rounded px-3 py-1.5 text-xs text-ink-primary focus:bg-white focus:border-ink-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-primary mb-1">
                  New Password (min 6 characters)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full bg-canvas border border-hairline rounded px-3 py-1.5 text-xs text-ink-primary focus:bg-white focus:border-ink-primary outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-primary mb-1">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full bg-canvas border border-hairline rounded px-3 py-1.5 text-xs text-ink-primary focus:bg-white focus:border-ink-primary outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="px-4 py-1.5 rounded bg-[#E04E2A] hover:bg-[#C83F1D] text-white text-xs font-semibold disabled:opacity-50 transition-colors flex items-center gap-1.5"
                >
                  {savingPassword && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>Update Password</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
