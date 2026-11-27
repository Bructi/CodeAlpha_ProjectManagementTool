import React, { useState } from 'react';
import { 
  FolderKanban, 
  Plus, 
  Users, 
  LogOut, 
  ChevronDown, 
  Radio,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import NotificationsPopover from './NotificationsPopover';

export default function Navbar({ 
  projects, 
  currentProject, 
  onSelectProject, 
  onOpenCreateProject,
  onOpenCreateTask,
  allUsers,
  onAddMember
}) {
  const { user, logout } = useAuth();
  const { presence } = useSocket();
  const [projectDropdownOpen, setProjectDropdownOpen] = useState(false);
  const [membersModalOpen, setMembersModalOpen] = useState(false);

  return (
    <header className="h-14 border-b border-hairline bg-surface-1/90 backdrop-blur-md px-4 flex items-center justify-between sticky top-0 z-30 select-none">
      {/* Left: Brand & Project Switcher */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
          <div className="w-7 h-7 rounded-md bg-brand flex items-center justify-center shadow-glow">
            <FolderKanban className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-sm tracking-tight text-ink font-sans">Pulse</span>
          <span className="text-xs px-1.5 py-0.5 rounded bg-surface-3 text-ink-subtle border border-hairline">Linear OS</span>
        </div>

        <div className="h-4 w-px bg-hairline" />

        {/* Project Selector */}
        <div className="relative">
          <button
            onClick={() => setProjectDropdownOpen(!projectDropdownOpen)}
            className="flex items-center space-x-2 px-2.5 py-1.5 rounded-md hover:bg-surface-2 border border-hairline hover:border-hairline-strong transition text-xs font-medium text-ink"
          >
            <span className="w-2 h-2 rounded-full bg-brand animate-pulse" />
            <span className="max-w-[160px] truncate">{currentProject?.name || 'Select Project'}</span>
            <span className="text-ink-subtle font-mono text-[10px] bg-surface-3 px-1 rounded">{currentProject?.key}</span>
            <ChevronDown className="w-3.5 h-3.5 text-ink-subtle" />
          </button>

          {projectDropdownOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setProjectDropdownOpen(false)} />
              <div className="absolute left-0 mt-1 w-64 bg-surface-2 border border-hairline-strong rounded-lg shadow-elevated z-50 py-1.5 overflow-hidden animate-in fade-in duration-150">
                <div className="px-3 py-1.5 text-[11px] font-semibold text-ink-subtle uppercase tracking-wider">
                  Projects ({projects.length})
                </div>
                <div className="max-h-60 overflow-y-auto">
                  {projects.map((proj) => (
                    <button
                      key={proj.id}
                      onClick={() => {
                        onSelectProject(proj);
                        setProjectDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3 py-2 flex items-center justify-between text-xs hover:bg-surface-3 transition ${
                        proj.id === currentProject?.id ? 'text-brand font-medium bg-surface-3/50' : 'text-ink-muted'
                      }`}
                    >
                      <div className="flex items-center space-x-2 truncate">
                        <span className="font-mono text-[10px] text-ink-subtle">[{proj.key}]</span>
                        <span className="truncate">{proj.name}</span>
                      </div>
                      {proj.id === currentProject?.id && <CheckCircle2 className="w-3.5 h-3.5 text-brand" />}
                    </button>
                  ))}
                </div>
                <div className="border-t border-hairline mt-1 pt-1 px-1">
                  <button
                    onClick={() => {
                      setProjectDropdownOpen(false);
                      onOpenCreateProject();
                    }}
                    className="w-full flex items-center space-x-2 px-2.5 py-1.5 rounded text-xs text-brand hover:bg-surface-3 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Create new project</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Center: Live Presence (Connected Real-Time Peers) */}
      <div className="hidden md:flex items-center space-x-2 px-3 py-1 rounded-full bg-surface-2/60 border border-hairline">
        <Radio className="w-3 h-3 text-semantic-success animate-pulse" />
        <span className="text-[11px] text-ink-subtle font-medium">Live viewers:</span>
        <div className="flex items-center -space-x-1.5">
          {presence.length > 0 ? (
            presence.map((peer, i) => (
              <img
                key={peer.userId || i}
                src={peer.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${peer.name}`}
                alt={peer.name}
                title={`${peer.name} is online on this board`}
                className="w-5 h-5 rounded-full ring-2 ring-surface-1 object-cover"
              />
            ))
          ) : (
            <span className="text-[11px] text-ink-subtle">Just you</span>
          )}
        </div>
      </div>

      {/* Right: Actions, Notifications & Profile */}
      <div className="flex items-center space-x-3">
        {/* New Task Button */}
        <button
          onClick={onOpenCreateTask}
          className="flex items-center space-x-1.5 bg-brand hover:bg-brand-hover active:bg-brand-focus text-white px-3 py-1.5 rounded-md text-xs font-medium transition shadow-sm"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Task</span>
          <kbd className="hidden sm:inline-block ml-1 text-[10px] bg-brand-focus/60 px-1 rounded">C</kbd>
        </button>

        {/* Project Members Modal Trigger */}
        <button
          onClick={() => setMembersModalOpen(true)}
          className="p-1.5 text-ink-subtle hover:text-ink hover:bg-surface-2 rounded-md transition"
          title="Project Members"
        >
          <Users className="w-4 h-4" />
        </button>

        {/* Notification Center Popover */}
        <NotificationsPopover />

        <div className="h-4 w-px bg-hairline" />

        {/* User Info & Logout */}
        <div className="flex items-center space-x-2.5">
          <img
            src={user?.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${user?.name}`}
            alt={user?.name}
            className="w-6 h-6 rounded-full object-cover ring-1 ring-hairline-strong"
          />
          <span className="hidden sm:inline-block text-xs font-medium text-ink max-w-[100px] truncate">
            {user?.name}
          </span>
          <button
            onClick={logout}
            title="Log out"
            className="p-1.5 text-ink-subtle hover:text-semantic-danger hover:bg-surface-2 rounded-md transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Members Modal */}
      {membersModalOpen && (
        <div className="fixed inset-0 bg-canvas/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface-2 border border-hairline-strong rounded-xl w-full max-w-md p-5 shadow-elevated">
            <div className="flex items-center justify-between pb-3 border-b border-hairline">
              <h3 className="text-sm font-semibold text-ink">Project Collaborators</h3>
              <button
                onClick={() => setMembersModalOpen(false)}
                className="text-xs text-ink-subtle hover:text-ink"
              >
                Done
              </button>
            </div>
            
            <div className="mt-4">
              <p className="text-xs text-ink-subtle mb-3">
                Team members collaborating in <span className="text-ink font-medium">{currentProject?.name}</span>:
              </p>
              <div className="space-y-2 max-h-52 overflow-y-auto mb-4">
                {currentProject?.members?.map((m) => (
                  <div key={m.id} className="flex items-center justify-between p-2 rounded-lg bg-surface-1 border border-hairline">
                    <div className="flex items-center space-x-2.5">
                      <img
                        src={m.user.avatarUrl}
                        alt={m.user.name}
                        className="w-7 h-7 rounded-full object-cover"
                      />
                      <div>
                        <div className="text-xs font-medium text-ink">{m.user.name}</div>
                        <div className="text-[10px] text-ink-subtle">{m.user.email}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-surface-3 text-ink-muted border border-hairline">
                      {m.role}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-hairline">
                <div className="text-xs font-medium text-ink mb-2">Invite Available Team Member</div>
                <div className="flex items-center space-x-2">
                  <select
                    id="inviteUserSelect"
                    className="flex-1 bg-surface-1 border border-hairline rounded-md text-xs text-ink px-2.5 py-1.5 focus:border-brand outline-none"
                  >
                    <option value="">Select a user...</option>
                    {allUsers
                      ?.filter(u => !currentProject?.members?.some(m => m.userId === u.id))
                      .map(u => (
                        <option key={u.id} value={u.id}>{u.name} ({u.email})</option>
                      ))}
                  </select>
                  <button
                    onClick={() => {
                      const select = document.getElementById('inviteUserSelect');
                      if (select?.value) {
                        onAddMember(select.value);
                      }
                    }}
                    className="bg-brand hover:bg-brand-hover text-white px-3 py-1.5 rounded-md text-xs font-medium transition"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
