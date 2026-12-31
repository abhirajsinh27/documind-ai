import { useEffect, useRef, useState } from "react";
import {
  Bell,
  Search,
  MessageSquare,
  ChevronDown,
  UserRound,
  Menu,
  Settings,
  Plus,
  Upload,
  LogOut,
  CheckCircle2,
AlertCircle,
Clock3,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { getMyProfile } from "../../services/authService";
import { getNotifications } from "../../services/NotificationService";

export default function Topbar({ onMenuClick }) {
  const { logout } = useAuth();

  const [profileOpen, setProfileOpen] = useState(false);
  const [profile, setProfile] = useState(null);

  const navigate = useNavigate();
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);
  const quickActionsRef = useRef(null);
  const dropdownRef = useRef(null);

  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [notificationLoading, setNotificationLoading] = useState(false);
  const [notificationError, setNotificationError] = useState("");

  const notificationsRef = useRef(null);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await getMyProfile();
        setProfile(data);
      } catch (error) {
        console.error("Unable to load profile:", error);
      }
    };

    loadProfile();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
      if (
        quickActionsRef.current &&
        !quickActionsRef.current.contains(event.target)
      ) {
        setQuickActionsOpen(false);
      }

      if (
        notificationsRef.current &&
        !notificationsRef.current.contains(event.target)
      ) {
        setNotificationsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (!notificationsOpen) return;

    const loadNotifications = async () => {
      setNotificationLoading(true);
      setNotificationError("");

      try {
        const data = await getNotifications();
        setNotifications(data);
      } catch (error) {
        setNotificationError("Unable to load notifications.");
        console.error("Notification error:", error);
      } finally {
        setNotificationLoading(false);
      }
    };

    loadNotifications();
  }, [notificationsOpen]);

  return (
    <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-gray-100 bg-white/90 px-5 backdrop-blur-xl sm:px-8">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden"
        >
          <Menu size={22} />
        </button>

        <div>
          <p className="text-xs font-medium text-muted">Your workspace</p>
          <h2 className="font-heading text-lg font-bold">Overview</h2>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative" ref={quickActionsRef}>
          <button
            type="button"
            onClick={() => setQuickActionsOpen((prev) => !prev)}
            className="flex h-10 items-center gap-2 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-700"
          >
            <Plus size={17} />
            <span>Quick Actions</span>
            <ChevronDown
              size={15}
              className={`transition ${quickActionsOpen ? "rotate-180" : ""}`}
            />
          </button>

          {quickActionsOpen && (
            <div className="absolute right-0 top-12 z-50 w-60 rounded-xl border border-gray-100 bg-white p-2 shadow-xl">
              <button
                type="button"
                onClick={() => {
                  setQuickActionsOpen(false);
                  navigate("/workspaces");
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm text-gray-700 transition hover:bg-gray-50"
              >
                <Plus size={18} className="text-brand-600" />
                <span>Create Workspace</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setQuickActionsOpen(false);
                  navigate("/documents");
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm text-gray-700 transition hover:bg-gray-50"
              >
                <Upload size={18} className="text-brand-600" />
                <span>Upload Document</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setQuickActionsOpen(false);
                  navigate("/chat");
                }}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm text-gray-700 transition hover:bg-gray-50"
              >
                <MessageSquare size={18} className="text-brand-600" />
                <span>Start AI Chat</span>
              </button>
            </div>
          )}
        </div>

        
<div className="relative" ref={notificationsRef}>
  <button
    type="button"
    onClick={() => setNotificationsOpen((prev) => !prev)}
    aria-label="Notifications"
    className="relative rounded-xl border border-gray-100 p-2.5 text-gray-500 hover:bg-gray-50"
  >
    <Bell size={19} />

    {notifications.length > 0 && (
      <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-brand-600 ring-2 ring-white" />
    )}
  </button>

  {notificationsOpen && (
    <div className="absolute right-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-gray-100 bg-white shadow-xl">
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold text-gray-900">
            Notifications
          </h3>
          <p className="text-xs text-gray-500">
            Recent document activity
          </p>
        </div>

        <span className="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-600">
          {notifications.length}
        </span>
      </div>

      <div className="max-h-80 overflow-y-auto">
        {notificationLoading ? (
          <p className="p-6 text-center text-sm text-gray-500">
            Loading notifications...
          </p>
        ) : notificationError ? (
          <p className="p-6 text-center text-sm text-red-600">
            {notificationError}
          </p>
        ) : notifications.length === 0 ? (
          <div className="px-5 py-8 text-center">
            <Bell className="mx-auto mb-2 text-gray-300" size={28} />
            <p className="text-sm font-medium text-gray-700">
              No notifications yet
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Document activity will appear here.
            </p>
          </div>
        ) : (
          notifications.map((notification) => (
            <div
              key={notification.id}
              className="flex gap-3 border-b border-gray-50 px-4 py-3 last:border-0 hover:bg-gray-50"
            >
              <div className="mt-0.5 shrink-0">
                {notification.type === "success" ? (
                  <CheckCircle2 className="text-green-600" size={19} />
                ) : notification.type === "error" ? (
                  <AlertCircle className="text-red-600" size={19} />
                ) : (
                  <Clock3 className="text-blue-600" size={19} />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-800">
                  {notification.title}
                </p>
                <p className="mt-1 wrap-break-word text-xs leading-5 text-gray-500">
                  {notification.message}
                </p>
                <p className="mt-1 text-[10px] text-gray-400">
                  {new Date(notification.created_at).toLocaleString()}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )}
</div>


        <div className="h-8 w-px bg-gray-100" />

        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            className="flex items-center gap-2 rounded-xl p-1.5 transition hover:bg-gray-50"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <UserRound size={20} />
            </div>

            <span className="hidden text-sm font-semibold text-gray-600 sm:block">
              Account
            </span>

            <ChevronDown
              size={15}
              className={`hidden text-gray-500 transition sm:block ${
                profileOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {profileOpen && (
            <div className="absolute right-0 top-14 z-50 w-64 rounded-xl border border-gray-100 bg-white p-3 shadow-xl">
              <div className="border-b border-gray-100 px-3 pb-3">
                <p className="truncate text-sm font-semibold text-gray-900">
                  {profile?.name || "Your Account"}
                </p>
                <p className="mt-1 truncate text-xs text-gray-500">
                  {profile?.email || "Loading profile..."}
                </p>
              </div>

              <Link
                to="/settings"
                onClick={() => setProfileOpen(false)}
                className="mt-2 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-gray-600 transition hover:bg-gray-50 hover:text-brand-600"
              >
                <Settings size={17} />
                Settings
              </Link>

              <button
                type="button"
                onClick={logout}
                className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-red-600 transition hover:bg-red-50"
              >
                <LogOut size={17} />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
