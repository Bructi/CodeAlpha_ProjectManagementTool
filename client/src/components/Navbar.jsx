import React, { useState } from "react";
import {
  Plus,
  Users,
  LogOut,
  ChevronDown,
  CheckCircle2,
  Sparkles,
  Search,
  Layers,
  X,
  UserCog,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useSocket } from "../context/SocketContext";
import NotificationsPopover from "./NotificationsPopover";
import ProfileModal from "./ProfileModal";

export default function Navbar({
  projects,
  currentProject,
  sprints,
  sprintFilter,
  onSelectSprintFilter,
  onSelectProject,
  onOpenCreateProject,
  onOpenCreateTask,
  onOpenAiCopilot,
  onOpenCommandPalette,
  allUsers,
  onAddMember,
}) {
  const { user, logout } = useAuth();
  const { presence } = useSocket();
  const [projectDropdownOpen, setProjectDropdownOpen] = useState(false);
  const [membersModalOpen, setMembersModalOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  const activeSprint = (sprints || []).find((s) => s.status === "ACTIVE");

  return (
    <>
      <header className="sticky top-0 z-30 flex items-center justify-between h-12 gap-3 px-4 border-b border-hairline bg-surface lg:px-6">
        {/* Left: Studio Mark, Project Switcher & Active Cycle Pill */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center justify-center rounded w-7 h-7 bg-ink-primary">
              <div className="w-3 h-3 border-2 border-surface rounded-[2px]" />
            </div>
            <span className="hidden text-sm font-bold tracking-tight text-ink-primary sm:inline">
              Pulse
            </span>
          </div>

          <div className="w-px h-4 bg-hairline shrink-0" />

          {/* Project Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setProjectDropdownOpen(!projectDropdownOpen)}
              className="flex items-center gap-2 px-2.5 py-1 rounded bg-canvas hover:bg-subtle border border-hairline transition-colors text-xs font-semibold text-ink-primary"
            >
              <span className="font-mono text-[10px] font-semibold text-signal bg-signal-tint px-1.5 py-0.5 rounded border border-signal/20">
                {currentProject?.key || "PRJ"}
              </span>
              <span className="max-w-[140px] sm:max-w-[180px] truncate">
                {currentProject?.name || "Select Project"}
              </span>
              <ChevronDown className="w-3.5 h-3.5 text-ink-muted shrink-0" />
            </button>

            {projectDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setProjectDropdownOpen(false)}
                />
                <div className="absolute left-0 mt-1.5 w-72 bg-white border border-border-strong rounded-md shadow-popover z-50 py-1 overflow-hidden">
                  <div className="px-3 py-2 text-[11px] font-semibold text-ink-secondary bg-subtle border-b border-hairline flex items-center justify-between">
                    <span>Projects</span>
                    <span className="font-mono text-[10px] text-ink-muted tabular-nums">
                      {projects.length}
                    </span>
                  </div>
                  <div className="overflow-y-auto divide-y max-h-60 divide-hairline">
                    {projects.map((proj) => (
                      <button
                        type="button"
                        key={proj.id}
                        onClick={() => {
                          onSelectProject(proj);
                          setProjectDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between text-xs hover:bg-canvas transition-colors ${
                          proj.id === currentProject?.id
                            ? "text-ink-primary font-semibold bg-signal-tint/40"
                            : "text-ink-secondary"
                        }`}
                      >
                        <div className="flex items-center gap-2 truncate">
                          <span className="font-mono text-[10px] text-ink-muted">
                            [{proj.key}]
                          </span>
                          <span className="truncate">{proj.name}</span>
                        </div>
                        {proj.id === currentProject?.id && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-signal shrink-0" />
                        )}
                      </button>
                    ))}
                  </div>
                  <div className="border-t border-hairline p-1.5 bg-canvas">
                    <button
                      type="button"
                      onClick={() => {
                        setProjectDropdownOpen(false);
                        onOpenCreateProject();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded text-xs font-semibold text-signal hover:bg-signal-tint transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>New project</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Active Cycle Pill */}
          {activeSprint && (
            <button
              type="button"
              onClick={() =>
                onSelectSprintFilter(
                  sprintFilter === activeSprint.id ? "ALL" : activeSprint.id,
                )
              }
              title={
                sprintFilter === activeSprint.id
                  ? "Showing active cycle (click to show all)"
                  : "Click to filter by active cycle"
              }
              className={`hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-medium transition-colors ${
                sprintFilter === activeSprint.id
                  ? "bg-signal-tint border-signal/30 text-signal font-semibold"
                  : "bg-canvas border-hairline text-ink-secondary hover:border-border-strong"
              }`}
            >
              <Layers className="w-3 h-3" />
              <span className="max-w-[160px] truncate">
                {activeSprint.name}
              </span>
            </button>
          )}
        </div>

        {/* Center: Command Palette Trigger & Live Presence */}
        <div className="flex items-center justify-center flex-1 max-w-md gap-3">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            className="w-full max-w-xs flex items-center justify-between gap-2 px-3 py-1.5 rounded bg-canvas hover:bg-subtle border border-hairline hover:border-border-strong text-xs text-ink-muted transition-colors"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                Search tasks, jump, or run actions...
              </span>
            </span>
            <kbd className="hidden sm:inline-block font-mono text-[10px] bg-surface border border-hairline text-ink-secondary px-1.5 py-0.2 rounded shrink-0">
              ⌘K
            </kbd>
          </button>

          {/* Live Presence */}
          <div
            className="hidden lg:flex items-center gap-1.5 px-2 py-1 rounded bg-canvas border border-hairline shrink-0"
            title={
              presence.length > 0
                ? `Online: ${presence.map((p) => p.name).join(", ")}`
                : "Only you on this board"
            }
          >
            <span className="w-1.5 h-1.5 rounded-full bg-status-done" />
            <div className="flex items-center -space-x-1.5">
              {presence.length > 0 ? (
                presence
                  .slice(0, 4)
                  .map((peer, i) => (
                    <img
                      key={peer.userId || i}
                      src={
                        peer.avatarUrl ||
                        `https://api.dicebear.com/7.x/initials/svg?seed=${peer.name}`
                      }
                      alt={peer.name}
                      className="object-cover w-5 h-5 rounded-full ring-1 ring-surface"
                    />
                  ))
              ) : (
                <span className="font-mono text-[10px] text-ink-muted px-0.5 tabular-nums">
                  1
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right: AI Copilot, New Task, Team, Notifications, User */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onOpenAiCopilot}
            className="flex items-center gap-1.5 bg-surface hover:bg-subtle border border-border-strong active:scale-[0.98] text-ink-primary px-2.5 py-1.5 rounded text-xs font-semibold transition-transform duration-150"
            title="Open AI Copilot"
          >
            <Sparkles className="w-3.5 h-3.5 text-signal" />
            <span className="hidden sm:inline">AI Copilot</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenCreateTask(null)}
            className="flex items-center gap-1.5 bg-[#E04E2A] hover:bg-[#C83F1D] active:scale-[0.98] text-white px-3 py-1.5 rounded text-xs font-semibold transition-transform duration-150"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">New Task</span>
            <kbd className="hidden md:inline-block font-mono text-[10px] bg-white/20 text-white px-1 rounded">
              C
            </kbd>
          </button>

          <button
            type="button"
            onClick={() => setMembersModalOpen(true)}
            aria-label="Project members"
            className="flex items-center justify-center w-10 h-10 transition-colors rounded text-ink-secondary hover:text-ink-primary hover:bg-subtle"
            title="Project members"
          >
            <Users className="w-4 h-4" />
          </button>

          <NotificationsPopover />

          {/* User Avatar Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              aria-label="User menu"
              className="flex items-center justify-center w-10 h-10 transition-colors rounded hover:bg-subtle"
              title={`${user?.name} (${user?.email})`}
            >
              <img
                src={
                  user?.avatarUrl ||
                  `https://api.dicebear.com/7.x/initials/svg?seed=${user?.name}`
                }
                alt={user?.name}
                className="object-cover w-6 h-6 border rounded-full border-border-strong"
              />
            </button>

            {userMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setUserMenuOpen(false)}
                />
                <div className="absolute right-0 mt-1.5 w-60 bg-white border border-border-strong rounded-md shadow-popover z-50 overflow-hidden">
                  <div className="px-3.5 py-2.5 border-b border-hairline bg-subtle">
                    <div className="text-xs font-semibold truncate text-ink-primary">
                      {user?.name}
                    </div>
                    {user?.title && (
                      <div className="text-[11px] text-ink-secondary truncate">
                        {user.title}
                      </div>
                    )}
                    <div className="font-mono text-[10px] text-ink-muted truncate">
                      {user?.email}
                    </div>
                  </div>
                  <div className="p-1.5 space-y-0.5 bg-white">
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        setProfileModalOpen(true);
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded text-xs font-medium text-ink-primary hover:bg-subtle transition-colors"
                    >
                      <UserCog className="w-3.5 h-3.5 text-ink-secondary" />
                      <span>Edit Profile</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                      }}
                      className="w-full flex items-center gap-2 px-2.5 py-2 rounded text-xs font-medium text-[#E04E2A] hover:bg-signal-tint transition-colors"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Project Members Modal */}
      {membersModalOpen && (
        <div className="fixed inset-0 bg-ink-primary/45 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
          <div className="w-full max-w-md overflow-hidden bg-white border rounded-md border-border-strong shadow-popover">
            <div className="px-5 py-3.5 border-b border-hairline bg-subtle flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-ink-primary">
                  Project Members
                </h3>
                <p className="text-[11px] text-ink-secondary">
                  {currentProject?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setMembersModalOpen(false)}
                aria-label="Close members dialog"
                className="p-1.5 text-ink-muted hover:text-ink-primary rounded transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              <div>
                <div className="text-[11px] font-semibold text-ink-secondary mb-2">
                  Current members ({currentProject?.members?.length || 0})
                </div>
                <div className="border divide-y rounded border-hairline divide-hairline">
                  {currentProject?.members?.map((m) => (
                    <div
                      key={m.userId}
                      className="flex items-center justify-between px-3 py-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5">
                        <img
                          src={
                            m.user?.avatarUrl ||
                            `https://api.dicebear.com/7.x/initials/svg?seed=${m.user?.name}`
                          }
                          alt={m.user?.name}
                          className="object-cover w-6 h-6 border rounded-full border-hairline"
                        />
                        <div>
                          <div className="font-semibold text-ink-primary">
                            {m.user?.name}
                          </div>
                          <div className="font-mono text-[10px] text-ink-muted">
                            {m.user?.email}
                          </div>
                        </div>
                      </div>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-subtle text-ink-secondary border border-hairline">
                        {m.role || "MEMBER"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[11px] font-semibold text-ink-secondary mb-2">
                  Add collaborator
                </div>
                <div className="overflow-y-auto border divide-y rounded border-hairline divide-hairline max-h-48">
                  {allUsers
                    .filter(
                      (u) =>
                        !currentProject?.members?.some(
                          (m) => m.userId === u.id,
                        ),
                    )
                    .map((u) => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <img
                            src={
                              u.avatarUrl ||
                              `https://api.dicebear.com/7.x/initials/svg?seed=${u.name}`
                            }
                            alt={u.name}
                            className="object-cover w-5 h-5 rounded-full"
                          />
                          <span className="font-medium truncate text-ink-primary">
                            {u.name}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAddMember(u.id)}
                          className="px-2.5 py-1 rounded bg-canvas hover:bg-subtle border border-hairline text-[11px] font-semibold text-ink-primary transition-colors"
                        >
                          Add
                        </button>
                      </div>
                    ))}
                  {allUsers.filter(
                    (u) =>
                      !currentProject?.members?.some((m) => m.userId === u.id),
                  ).length === 0 && (
                    <div className="p-3 text-center text-[11px] text-ink-muted">
                      All workspace users are already members.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Profile Modal */}
      {profileModalOpen && (
        <ProfileModal onClose={() => setProfileModalOpen(false)} />
      )}
    </>
  );
}
