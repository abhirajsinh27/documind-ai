
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FolderKanban,
  Plus,
  Search,
  MoreHorizontal,
  Pencil,
  Trash2,
  FolderOpen,
  X,
  LoaderCircle,
  ArrowRight,
} from "lucide-react";
import {
  getWorkspaces,
  createWorkspace,
  updateWorkspace,
  deleteWorkspace,
} from "../../services/workspaceService";

export default function Workspaces() {
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingWorkspace, setEditingWorkspace] = useState(null);
  const [activeMenu, setActiveMenu] = useState(null);

  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    description: "",
  });

  const fetchWorkspaces = async () => {
    setLoading(true);
    setError("");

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

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  const openCreateModal = () => {
    setEditingWorkspace(null);
    setForm({ name: "", description: "" });
    setError("");
    setModalOpen(true);
  };

  const openEditModal = (workspace) => {
    setEditingWorkspace(workspace);
    setForm({
      name: workspace.name,
      description: workspace.description || "",
    });
    setError("");
    setModalOpen(true);
    setActiveMenu(null);
  };

  const closeModal = () => {
    if (saving) return;
    setModalOpen(false);
    setEditingWorkspace(null);
    setError("");
  };

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!form.name.trim()) {
      setError("Workspace name is required.");
      return;
    }

    setSaving(true);

    try {
      if (editingWorkspace) {
        await updateWorkspace(editingWorkspace.id, {
          name: form.name.trim(),
          description: form.description.trim(),
        });
      } else {
        await createWorkspace({
          name: form.name.trim(),
          description: form.description.trim(),
        });
      }

      setModalOpen(false);
      setEditingWorkspace(null);
      setForm({ name: "", description: "" });

      await fetchWorkspaces();
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to save workspace."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (workspace) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${workspace.name}"?`
    );

    if (!confirmed) return;

    setActiveMenu(null);
    setError("");

    try {
      await deleteWorkspace(workspace.id);
      setWorkspaces((previous) =>
        previous.filter((item) => item.id !== workspace.id)
      );
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to delete workspace."
      );
    }
  };

  const filteredWorkspaces = workspaces.filter((workspace) =>
    `${workspace.name} ${workspace.description || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Page heading */}
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-brand-600">
            <FolderKanban size={17} />
            ORGANIZATION
          </div>

          <h1 className="mt-3 font-heading text-3xl font-extrabold">
            Your workspaces
          </h1>

          <p className="mt-2 text-sm text-muted">
            Organize your documents into dedicated knowledge spaces.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-violet-200 transition hover:bg-brand-700"
        >
          <Plus size={18} />
          New workspace
        </button>
      </section>

      {/* Summary */}
      <section className="rounded-2xl border border-violet-100 bg-gradient-to-r from-violet-50 to-blue-50 p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <div className="rounded-2xl bg-white p-3 text-brand-600 shadow-sm">
            <FolderKanban size={25} />
          </div>

          <div>
            <p className="text-sm font-medium text-muted">
              Total workspaces
            </p>
            <h2 className="font-heading text-2xl font-extrabold">
              {workspaces.length}
            </h2>
          </div>
        </div>
      </section>

      {/* Search and list */}
      <section className="space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-heading text-lg font-bold">
              All workspaces
            </h2>
            <p className="mt-1 text-sm text-muted">
              Manage and organize your knowledge spaces.
            </p>
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search workspaces..."
              className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-11 pr-4 text-sm outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
            />
          </div>
        </div>

        {error && !modalOpen && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex justify-center rounded-2xl border border-gray-100 bg-white py-20">
            <LoaderCircle size={28} className="animate-spin text-brand-600" />
          </div>
        ) : filteredWorkspaces.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-200 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
              <FolderOpen size={30} />
            </div>

            <h3 className="mt-5 font-heading text-lg font-bold">
              {search ? "No matching workspaces" : "No workspaces yet"}
            </h3>

            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted">
              {search
                ? "Try searching with a different name or description."
                : "Create your first workspace to start organizing and exploring your documents."}
            </p>

            {!search && (
              <button
                onClick={openCreateModal}
                className="mt-6 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-bold text-white hover:bg-brand-700"
              >
                <Plus size={17} />
                Create workspace
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredWorkspaces.map((workspace) => (
              <div
                key={workspace.id}
                className="group relative rounded-2xl border border-gray-100 bg-white p-5 transition hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-100/50"
              >
                <div className="flex items-start justify-between">
                  <div className="rounded-xl bg-brand-50 p-3 text-brand-600">
                    <FolderKanban size={22} />
                  </div>

                  <div className="relative">
                    <button
                      onClick={() =>
                        setActiveMenu(
                          activeMenu === workspace.id ? null : workspace.id
                        )
                      }
                      className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                    >
                      <MoreHorizontal size={20} />
                    </button>

                    {activeMenu === workspace.id && (
                      <div className="absolute right-0 top-10 z-10 w-40 rounded-xl border border-gray-100 bg-white p-1.5 shadow-xl">
                        <button
                          onClick={() => openEditModal(workspace)}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-gray-600 hover:bg-gray-50"
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        <button
                          onClick={() => handleDelete(workspace)}
                          className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-red-600 hover:bg-red-50"
                        >
                          <Trash2 size={15} />
                          Delete
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <h3 className="mt-5 truncate font-heading text-lg font-bold">
                  {workspace.name}
                </h3>

                <p className="mt-2 min-h-10 text-sm leading-6 text-muted">
                  {workspace.description || "No description provided."}
                </p>

                <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-4">
                  <span className="text-xs font-medium text-gray-400">
                    Workspace #{workspace.id}
                  </span>

                  <button
                    onClick={() => navigate(`/workspaces/${workspace.id}`)}
                    className="flex items-center gap-1 text-sm font-bold text-brand-600 transition hover:text-brand-700"
                  >
                    Open <ArrowRight size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Create / Edit modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#17152b]/50 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-8">
            <div className="flex items-start justify-between">
              <div>
                <div className="mb-4 inline-flex rounded-xl bg-brand-50 p-3 text-brand-600">
                  <FolderKanban size={22} />
                </div>

                <h2 className="font-heading text-xl font-extrabold">
                  {editingWorkspace ? "Edit workspace" : "Create workspace"}
                </h2>

                <p className="mt-2 text-sm text-muted">
                  {editingWorkspace
                    ? "Update your workspace details."
                    : "Give your new knowledge space a name."}
                </p>
              </div>

              <button
                onClick={closeModal}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              >
                <X size={19} />
              </button>
            </div>

            {error && (
              <div className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Workspace name
                </label>

                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="e.g. Research Documents"
                  maxLength={100}
                  required
                  autoFocus
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold">
                  Description
                  <span className="ml-2 font-normal text-gray-400">
                    (Optional)
                  </span>
                </label>

                <textarea
                  name="description"
                  value={form.description}
                  onChange={handleChange}
                  placeholder="What will you organize here?"
                  rows={3}
                  maxLength={500}
                  className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-3 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60"
                >
                  {saving ? (
                    <LoaderCircle size={17} className="animate-spin" />
                  ) : (
                    <Plus size={17} />
                  )}

                  {saving
                    ? "Saving..."
                    : editingWorkspace
                      ? "Save changes"
                      : "Create workspace"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
