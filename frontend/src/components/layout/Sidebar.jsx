
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  FolderKanban,
  Files,
  MessageSquare,
  Settings,
  Sparkles,
  PanelLeftClose,
} from "lucide-react";

const navigation = [
  { name: "Overview", path: "/dashboard", icon: LayoutDashboard },
  { name: "Workspaces", path: "/workspaces", icon: FolderKanban },
  { name: "Documents", path: "/documents", icon: Files },
  { name: "AI Chat", path: "/chat", icon: MessageSquare },
];

export default function Sidebar({ mobileOpen, onClose }) {
  return (
    <aside
      className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-gray-100 bg-white transition-transform duration-300 ${
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      } lg:translate-x-0`}
    >
      <div className="flex h-20 items-center justify-between border-b border-gray-100 px-6">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-brand-600 p-2 text-white shadow-lg shadow-violet-200">
            <Sparkles size={21} />
          </div>
          <span className="font-heading text-xl font-extrabold tracking-tight">
            DocuMind <span className="text-brand-600">AI</span>
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 lg:hidden"
        >
          <PanelLeftClose size={20} />
        </button>

        <PanelLeftClose size={18} className="hidden text-gray-400 lg:block" />
      </div>

      <div className="flex-1 px-4 py-7">
        <p className="mb-4 px-3 text-[11px] font-bold uppercase tracking-[0.15em] text-gray-400">
          Workspace
        </p>

        <nav className="space-y-1.5">
          {navigation.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold transition ${
                  isActive
                    ? "bg-brand-50 text-brand-700"
                    : "text-gray-500 hover:bg-gray-50 hover:text-gray-900"
                }`
              }
            >
              <item.icon size={19} />
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="mt-10">
          <p className="mb-4 px-3 text-[11px] font-bold uppercase tracking-[0.15em] text-gray-400">
            Preferences
          </p>

          <NavLink
            to="/settings"
            onClick={onClose}
            className="flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-semibold text-gray-500 transition hover:bg-gray-50 hover:text-gray-900"
          >
            <Settings size={19} />
            Settings
          </NavLink>
        </div>
      </div>

      <div className="m-4 rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 p-4 text-white">
        <Sparkles size={21} />
        <p className="mt-3 font-heading font-bold">Your knowledge hub</p>
        <p className="mt-1 text-xs leading-5 text-violet-100">
          Turn your documents into answers with intelligent AI search.
        </p>
      </div>
    </aside>
  );
}
