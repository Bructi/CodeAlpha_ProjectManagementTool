import React, { useState } from 'react';
import { 
  FolderKanban, 
  Plus, 
  Users, 
  LogOut, 
  ChevronDown, 
  Radio,
  CheckCircle2,
  Sparkles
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
  onOpenAiCopilot,
  allUsers,
  onAddMember
}) {
  const { user, logout } = useAuth();
  const { presence } = useSocket();
  const [projectDropdownOpen, setProjectDropdownOpen] = useState(false);
  const [membersModalOpen, setMembersModalOpen] = useState(false);

  return (
    <header className="h-14 border-b border-slate-200 bg-white px-6 flex items-center justify-between sticky top-0 z-30 select-none shadow-xs">
      {/* Left: Brand & Project Switcher */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center shadow-xs">
            <FolderKanban className="w-4 h-4 text-white" />
          </div>
          <div className="flex flex-col">
            <span className="font-bold text-sm tracking-tight text-slate-900 font-sans leading-none">Pulse</span>
            <span className="text-[10px] text-slate-500 font-medium">Workspace OS</span>
          </div>
        </div>

        <div className="h-4 w-px bg-slate-200" />

        {/* Project Selector */}
        <div className="relative">
          <button
            onClick={() => setProjectDropdownOpen(!projectDropdownOpen)}
            className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200/80 border border-slate-200 transition text-xs font-semibold text-slate-800"
          >
            <span className="w-2 h-2 rounded-full bg-indigo-600" />
            <span className="max-w-[180px] truncate">{currentProject?.name || 'Select Project'}</span>
            <span className="text-indigo-600 font-mono text-[10px] bg-indigo-50 px-1.5 py-0.5 rounded border border-indigo-200">
              {currentProject?.key}
            </span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
          </button>

          {projectDropdownOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setProjectDropdownOpen(false)} />
              <div className="absolute left-0 mt-1.5 w-72 bg-white border border-slate-200 rounded-xl shadow-elevated z-50 py-1.5 overflow-hidden animate-in fade-in duration-150">
                <div className="px-3.5 py-2 text-[11px] font-bold text-slate-500 uppercase tracking-wider bg-slate-50 border-b border-slate-100">
                  Your Projects ({projects.length})
                </div>
                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100">
                  {projects.map((proj) => (
                    <button
                      key={proj.id}
                      onClick={() => {
                        onSelectProject(proj);
                        setProjectDropdownOpen(false);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between text-xs hover:bg-slate-50 transition ${
                        proj.id === currentProject?.id ? 'text-indigo-600 font-bold bg-indigo-50/50' : 'text-slate-800'
                      }`}
                    >
                      <div className="flex items-center space-x-2 truncate">
                        <span className="font-mono text-[10px] text-slate-400">[{proj.key}]</span>
                        <span className="truncate">{proj.name}</span>
                      </div>
                      {proj.id === currentProject?.id && <CheckCircle2 className="w-4 h-4 text-indigo-600" />}
                    </button>
                  ))}
                </div>
                <div className="border-t border-slate-100 mt-1 pt-1 px-1.5">
                  <button
                    onClick={() => {
                      setProjectDropdownOpen(false);
                      onOpenCreateProject();
                    }}
                    className="w-full flex items-center space-x-2 px-2.5 py-2 rounded-lg text-xs font-semibold text-indigo-600 hover:bg-indigo-50 transition"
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

      {/* Center: Live Presence */}
      <div className="hidden md:flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200">
        <Radio className="w-3 h-3 text-emerald-600 animate-pulse" />
        <span className="text-[11px] text-slate-600 font-medium">Viewing board:</span>
        <div className="flex items-center -space-x-1.5">
          {presence.length > 0 ? (
            presence.map((peer, i) => (
              <img
                key={peer.userId || i}
                src={peer.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${peer.name}`}
                alt={peer.name}
                title={`${peer.name} is online on this board`}
                className="w-5 h-5 rounded-full ring-2 ring-white object-cover shadow-xs"
              />
            ))
          ) : (
            <span className="text-[11px] text-slate-500">Just you</span>
          )}
        </div>
      </div>

      {/* Right: Actions, AI Copilot, Notifications & Profile */}
      <div className="flex items-center space-x-2.5">
        {/* Prominent AI Copilot Button */}
        <button
          onClick={onOpenAiCopilot}
          className="flex items-center space-x-1.5 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 hover:opacity-95 active:scale-95 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition shadow-xs"
          title="Open AI Copilot & Sprint Generator"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>AI Copilot</span>
        </button>

        {/* New Task Button */}
        <button
          onClick={onOpenCreateTask}
          className="flex items-center space-x-1.5 bg-slate-900 hover:bg-slate-800 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Task</span>
          <kbd className="hidden sm:inline-block ml-1 text-[10px] bg-white/20 text-white px-1.5 py-0.2 rounded font-mono">C</kbd>
        </button>

        {/* Project Members Modal Trigger */}
        <button
          onClick={() => setMembersModalOpen(true)}
          className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
          title="Project Members & Leadership"
        >
          <Users className="w-4 h-4" />
        </button>

        {/* Notification Center Popover */}
        <NotificationsPopover />

        <div className="h-4 w-px bg-slate-200" />

        {/* User Info & Logout */}
        <div className="flex items-center space-x-2.5">
          <img
            src={user?.avatarUrl || `https://api.dicebear.com/7.x/initials/svg?seed=${user?.name}`}
            alt={user?.name}
            className="w-7 h-7 rounded-full object-cover ring-2 ring-slate-200"
          />
          <span className="hidden sm:inline-block text-xs font-semibold text-slate-800 max-w-[110px] truncate">
            {user?.name}
          </span>
          <button
            onClick={logout}
            title="Log out"
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Members Modal */}
      {membersModalOpen && (
        <div className="fixed inset-0 bg-slate-900/30 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 shadow-elevated animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Project Collaborators & Executives</h3>
                <p className="text-[11px] text-slate-500">{currentProject?.members?.length || 0} members collaborating in {currentProject?.name}</p>
              </div>
              <button
                onClick={() => setMembersModalOpen(false)}
                className="text-xs text-slate-500 hover:text-slate-800 font-semibold"
              >
                Close
              </button>
            </div>
            
            <div className="mt-4">
              <div className="space-y-2 max-h-72 overflow-y-auto mb-4 pr-1">
                {currentProject?.members?.map((m) => (
                  <div key={m.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200 hover:bg-slate-100/60 transition">
                    <div className="flex items-center space-x-3">
                      <img
                        src={m.user.avatarUrl}
                        alt={m.user.name}
                        className="w-9 h-9 rounded-full object-cover ring-2 ring-white shadow-xs"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-900">{m.user.name}</div>
                        <div className="text-[11px] text-slate-500">{m.user.email}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-white text-indigo-700 border border-slate-200 shadow-xs">
                      {m.role}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-800 mb-2">Invite Available Team Member</div>
                <div className="flex items-center space-x-2">
                  <select
                    id="inviteUserSelect"
                    className="flex-1 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 px-3 py-2 focus:bg-white focus:border-indigo-600 outline-none"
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
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-3.5 py-2 rounded-lg text-xs font-semibold transition shadow-xs"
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
