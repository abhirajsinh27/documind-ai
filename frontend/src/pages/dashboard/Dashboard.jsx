
import { useEffect, useState } from "react";
import {
  FileText,
  FolderKanban,
  MessageSquare,
  ArrowUpRight,
  Plus,
  Upload,
  Sparkles,
  Clock3,
  FileSearch,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";
import { Link } from "react-router-dom";
import { getDashboardData } from "../../services/dashboardService";

export default function Dashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const data = await getDashboardData();
        setDashboard(data);
      } catch (err) {
        setError(
          err.response?.data?.detail ||
          "Unable to load dashboard data."
        );
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const statistics = dashboard?.statistics;

  const stats = [
    {
      title: "Total workspaces",
      value: statistics?.total_workspaces ?? 0,
      description: "Your organized spaces",
      icon: FolderKanban,
      color: "bg-violet-50 text-violet-600",
      path: "/workspaces",
    },
    {
      title: "Documents",
      value: statistics?.total_documents ?? 0,
      description: "Uploaded PDF files",
      icon: FileText,
      color: "bg-blue-50 text-blue-600",
      path: "/documents",
    },
    {
      title: "Conversations",
      value: statistics?.total_conversations ?? 0,
      description: "AI-powered discussions",
      icon: MessageSquare,
      color: "bg-emerald-50 text-emerald-600",
      path: "/chat",
    },
    {
      title: "Processed pages",
      value: statistics?.total_processed_pages ?? 0,
      description: "Pages indexed successfully",
      icon: FileSearch,
      color: "bg-amber-50 text-amber-600",
      path: "/documents",
    },
  ];

  const recentDocuments = dashboard?.recent_documents || [];
  const recentConversations = dashboard?.recent_conversations || [];

  const formatDate = (date) => {
    if (!date) return "Recently";

    return new Date(date).toLocaleDateString(undefined, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="space-y-8">
      {/* Welcome section */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#27204f] via-[#45318b] to-[#6546c7] p-7 text-white sm:p-10">
        <div className="absolute -right-16 -top-24 h-72 w-72 rounded-full bg-violet-300/20 blur-3xl" />

        <div className="relative z-10 max-w-2xl">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-violet-100">
            <Sparkles size={14} />
            YOUR AI KNOWLEDGE ASSISTANT
          </div>

          <h1 className="font-heading text-3xl font-extrabold leading-tight sm:text-4xl">
            Welcome to your
            <span className="block text-violet-200">
              knowledge workspace.
            </span>
          </h1>

          <p className="mt-4 max-w-lg text-sm leading-7 text-violet-100 sm:text-base">
            Bring your documents together, ask questions and discover
            insights with AI-powered document intelligence.
          </p>

          <div className="mt-7 flex flex-wrap gap-3">
            <Link
              to="/workspaces"
              className="flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-violet-700 transition hover:bg-violet-50"
            >
              <Plus size={17} />
              Create workspace
            </Link>

            <Link
              to="/documents"
              className="flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              <Upload size={17} />
              Upload document
            </Link>
          </div>
        </div>

        <div className="absolute bottom-8 right-12 hidden opacity-20 xl:block">
          <FileSearch size={150} strokeWidth={0.8} />
        </div>
      </section>

      {/* Statistics */}
      <section>
        <div className="mb-5">
          <h2 className="font-heading text-lg font-bold">
            Workspace overview
          </h2>
          <p className="mt-1 text-sm text-muted">
            A quick look at your document activity.
          </p>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-10 text-sm text-muted">
            <LoaderCircle size={18} className="animate-spin" />
            Loading dashboard statistics...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-600">
            {error}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => (
              <Link
                key={stat.title}
                to={stat.path}
                className="rounded-2xl border border-gray-100 bg-white p-5 transition hover:-translate-y-1 hover:shadow-lg hover:shadow-violet-100/50"
              >
                <div className="flex items-center justify-between">
                  <div className={`rounded-xl p-3 ${stat.color}`}>
                    <stat.icon size={21} />
                  </div>
                  <ArrowUpRight size={18} className="text-gray-300" />
                </div>

                <p className="mt-5 text-sm font-medium text-muted">
                  {stat.title}
                </p>

                <h3 className="mt-1 font-heading text-3xl font-extrabold">
                  {stat.value}
                </h3>

                <p className="mt-2 text-xs text-muted">
                  {stat.description}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Recent activity and quick actions */}
      <section className="grid gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-gray-100 bg-white p-6 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading text-lg font-bold">
                Recent activity
              </h2>
              <p className="mt-1 text-sm text-muted">
                Your latest documents and AI conversations.
              </p>
            </div>
            <Clock3 size={20} className="text-gray-400" />
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-muted">
              Loading recent activity...
            </div>
          ) : error ? (
            <div className="py-12 text-center text-sm text-red-500">
              Unable to load recent activity.
            </div>
          ) : recentDocuments.length === 0 &&
            recentConversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <div className="rounded-2xl bg-brand-50 p-4 text-brand-600">
                <FileText size={30} />
              </div>
              <h3 className="mt-5 font-heading font-bold">
                Nothing here yet
              </h3>
              <p className="mt-2 max-w-xs text-sm leading-6 text-muted">
                Your recent documents and conversations will appear here.
              </p>
              <Link
                to="/workspaces"
                className="mt-5 flex items-center gap-2 text-sm font-bold text-brand-600 hover:text-brand-700"
              >
                Get started <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <div className="mt-5 space-y-3">
              {recentDocuments.map((document) => (
                <div
                  key={`document-${document.id}`}
                  className="flex items-center gap-3 rounded-xl border border-gray-100 p-3"
                >
                  <div className="rounded-lg bg-blue-50 p-2.5 text-blue-600">
                    <FileText size={19} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-800">
                      {document.filename}
                    </p>
                    <p className="mt-1 truncate text-xs text-muted">
                      {document.workspace_name} · {document.page_count} pages
                    </p>
                    <p className="mt-1 text-[11px] text-gray-400">
                      {formatDate(document.created_at)}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1 text-xs">
                    {document.status === "completed" ? (
                      <>
                        <CheckCircle2 size={15} className="text-green-600" />
                        <span className="hidden text-green-600 sm:inline">
                          Completed
                        </span>
                      </>
                    ) : document.status === "failed" ? (
                      <>
                        <AlertCircle size={15} className="text-red-600" />
                        <span className="hidden text-red-600 sm:inline">
                          Failed
                        </span>
                      </>
                    ) : (
                      <>
                        <Clock3 size={15} className="text-blue-600" />
                        <span className="hidden text-blue-600 sm:inline">
                          Processing
                        </span>
                      </>
                    )}
                  </div>
                </div>
              ))}

              {recentConversations.map((conversation) => (
                <div
                  key={`conversation-${conversation.id}`}
                  className="flex items-center gap-3 rounded-xl border border-gray-100 p-3"
                >
                  <div className="rounded-lg bg-emerald-50 p-2.5 text-emerald-600">
                    <MessageSquare size={19} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-gray-800">
                      {conversation.title}
                    </p>
                    <p className="mt-1 truncate text-xs text-muted">
                      {conversation.workspace_name}
                    </p>
                    <p className="mt-1 text-[11px] text-gray-400">
                      {formatDate(conversation.updated_at)}
                    </p>
                  </div>

                  <Link
                    to="/chat"
                    className="shrink-0 text-brand-600 hover:text-brand-700"
                    aria-label="Open AI Chat"
                  >
                    <ArrowRight size={18} />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Quick actions */}
        <div className="rounded-2xl border border-gray-100 bg-white p-6">
          <div className="flex items-center gap-2">
            <Sparkles size={19} className="text-brand-600" />
            <h2 className="font-heading font-bold">Quick actions</h2>
          </div>

          <div className="mt-6 space-y-3">
            <Link
              to="/workspaces"
              className="flex items-center gap-3 rounded-xl border border-gray-100 p-4 transition hover:border-violet-200 hover:bg-brand-50/50"
            >
              <div className="rounded-lg bg-violet-50 p-2 text-violet-600">
                <FolderKanban size={19} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold">New workspace</p>
                <p className="mt-1 text-xs text-muted">Organize your PDFs</p>
              </div>
              <ArrowRight size={16} className="text-gray-400" />
            </Link>

            <Link
              to="/documents"
              className="flex items-center gap-3 rounded-xl border border-gray-100 p-4 transition hover:border-violet-200 hover:bg-brand-50/50"
            >
              <div className="rounded-lg bg-blue-50 p-2 text-blue-600">
                <Upload size={19} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold">Upload PDF</p>
                <p className="mt-1 text-xs text-muted">Add a document</p>
              </div>
              <ArrowRight size={16} className="text-gray-400" />
            </Link>

            <Link
              to="/chat"
              className="flex items-center gap-3 rounded-xl border border-gray-100 p-4 transition hover:border-violet-200 hover:bg-brand-50/50"
            >
              <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
                <MessageSquare size={19} />
              </div>
              <div className="flex-1">
                <p className="text-sm font-bold">Ask AI</p>
                <p className="mt-1 text-xs text-muted">
                  Explore your knowledge
                </p>
              </div>
              <ArrowRight size={16} className="text-gray-400" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
