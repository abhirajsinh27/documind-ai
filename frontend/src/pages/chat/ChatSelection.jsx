
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  MessageSquare,
  FolderKanban,
  ArrowRight,
  LoaderCircle,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import { getWorkspaces } from "../../services/workspaceService";

export default function ChatSelection() {
  const navigate = useNavigate();

  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchWorkspaces = async () => {
      try {
        const data = await getWorkspaces();
        setWorkspaces(data);
      } catch (err) {
        setError(
          err.response?.data?.detail || "Unable to load workspaces."
        );
      } finally {
        setLoading(false);
      }
    };

    fetchWorkspaces();
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center gap-2 text-sm font-semibold text-brand-600">
          <Sparkles size={17} />
          AI Assistant
        </div>

        <h1 className="mt-2 font-heading text-3xl font-extrabold text-gray-900">
          Choose a workspace
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Select a workspace to start asking questions about your documents.
        </p>
      </div>

      {loading ? (
        <div className="flex justify-center rounded-2xl border border-gray-100 bg-white py-20">
          <LoaderCircle className="animate-spin text-brand-600" size={30} />
        </div>
      ) : error ? (
        <div className="flex items-center gap-3 rounded-2xl bg-red-50 p-5 text-sm text-red-700">
          <AlertCircle size={20} />
          {error}
        </div>
      ) : workspaces.length === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-white px-5 py-16 text-center">
          <FolderKanban size={32} className="mx-auto text-brand-600" />

          <h3 className="mt-4 font-heading text-lg font-bold text-gray-900">
            No workspaces available
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            Create a workspace and upload documents before starting an AI chat.
          </p>

          <button
            onClick={() => navigate("/workspaces")}
            className="mt-5 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Create Workspace
          </button>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {workspaces.map((workspace) => (
            <button
              key={workspace.id}
              type="button"
              onClick={() =>
                navigate(`/workspaces/${workspace.id}/chat`)
              }
              className="group rounded-2xl border border-gray-100 bg-white p-6 text-left shadow-sm transition hover:-translate-y-1 hover:border-brand-200 hover:shadow-lg"
            >
              <div className="flex items-center justify-between">
                <div className="rounded-xl bg-brand-50 p-3 text-brand-600">
                  <FolderKanban size={23} />
                </div>

                <ArrowRight
                  size={19}
                  className="text-gray-400 transition group-hover:translate-x-1 group-hover:text-brand-600"
                />
              </div>

              <h3 className="mt-5 font-heading text-lg font-bold text-gray-900">
                {workspace.name}
              </h3>

              <p className="mt-2 line-clamp-2 min-h-10 text-sm text-gray-500">
                {workspace.description || "No description available."}
              </p>

              <div className="mt-5 flex items-center gap-2 text-sm font-semibold text-brand-600">
                <MessageSquare size={16} />
                Start AI Chat
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
