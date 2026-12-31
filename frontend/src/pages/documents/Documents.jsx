
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Files,
  FileText,
  FolderKanban,
  LoaderCircle,
  Search,
  AlertCircle,
  CheckCircle2,
  Clock,
  XCircle,
  Upload,
  X,
} from "lucide-react";

import { getAllDocuments } from "../../services/documentService";
import { getWorkspaces } from "../../services/workspaceService";
import DocumentUpload from "./DocumentUpload";

export default function Documents() {
  const [documents, setDocuments] = useState([]);
  const [workspaces, setWorkspaces] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [workspaceError, setWorkspaceError] = useState("");

  const [search, setSearch] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState("");

  const fetchDocuments = async () => {
    try {
      setError("");
      const data = await getAllDocuments();
      setDocuments(data);
    } catch (err) {
      setError(
        err.response?.data?.detail || "Unable to load documents."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const fetchInitialData = async () => {
      await fetchDocuments();

      try {
        const data = await getWorkspaces();
        setWorkspaces(data);
      } catch (err) {
        setWorkspaceError(
          err.response?.data?.detail ||
            "Unable to load workspaces."
        );
      }
    };

    fetchInitialData();
  }, []);

  const handleUploadSuccess = async () => {
    setShowUpload(false);
    await fetchDocuments();
  };

  const filteredDocuments = documents.filter((document) =>
    `${document.filename} ${document.workspace_name || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const formatFileSize = (bytes) => {
    if (!bytes) return "0 KB";
    return `${(bytes / 1024).toFixed(1)} KB`;
  };

  const formatDate = (date) =>
    new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const statusStyles = {
    completed: {
      icon: CheckCircle2,
      className: "bg-green-50 text-green-700",
    },
    processing: {
      icon: Clock,
      className: "bg-amber-50 text-amber-700",
    },
    failed: {
      icon: XCircle,
      className: "bg-red-50 text-red-700",
    },
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-brand-600">
            Document Library
          </p>

          <h1 className="mt-1 font-heading text-3xl font-extrabold text-gray-900">
            All Documents
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Manage and access documents across all your workspaces.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex h-12 items-center gap-3 rounded-xl border border-gray-200 bg-white px-4">
            <Files size={20} className="text-brand-600" />

            <div>
              <p className="text-xs text-gray-500">
                Total documents
              </p>
              <p className="font-bold text-gray-900">
                {documents.length}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowUpload(!showUpload)}
            className="inline-flex h-12 items-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white transition hover:bg-brand-700"
          >
            {showUpload ? <X size={18} /> : <Upload size={18} />}
            {showUpload ? "Close Upload" : "Upload PDF"}
          </button>
        </div>
      </div>

      {/* Upload Section */}
      {showUpload && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Select Workspace
            </label>

            <select
              value={selectedWorkspaceId}
              onChange={(event) =>
                setSelectedWorkspaceId(event.target.value)
              }
              className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
            >
              <option value="">Choose a workspace</option>

              {workspaces.map((workspace) => (
                <option key={workspace.id} value={workspace.id}>
                  {workspace.name}
                </option>
              ))}
            </select>

            {workspaceError && (
              <p className="mt-2 text-sm text-red-600">
                {workspaceError}
              </p>
            )}
          </div>

          {selectedWorkspaceId ? (
            <DocumentUpload
              workspaceId={selectedWorkspaceId}
              onUploadSuccess={handleUploadSuccess}
            />
          ) : (
            <p className="text-sm text-gray-500">
              Select a workspace before uploading your PDF.
            </p>
          )}

          {workspaces.length === 0 && !workspaceError && (
            <Link
              to="/workspaces"
              className="inline-flex items-center gap-2 text-sm font-semibold text-brand-600 hover:text-brand-700"
            >
              <FolderKanban size={16} />
              Create a workspace first
            </Link>
          )}
        </div>
      )}

      {/* Search */}
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
        <div className="relative max-w-md">
          <Search
            size={18}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search documents or workspaces..."
            className="w-full rounded-xl border border-gray-200 py-3 pl-10 pr-4 text-sm outline-none transition focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
          />
        </div>
      </div>

      {/* Document List */}
      {loading ? (
        <div className="flex justify-center rounded-2xl border border-gray-100 bg-white py-20">
          <LoaderCircle
            className="animate-spin text-brand-600"
            size={30}
          />
        </div>
      ) : error ? (
        <div className="flex items-center gap-3 rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700">
          <AlertCircle size={20} />
          {error}
        </div>
      ) : filteredDocuments.length === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-white px-5 py-16 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
            <FileText size={26} />
          </div>

          <h3 className="mt-4 font-heading text-lg font-bold text-gray-900">
            {search ? "No matching documents" : "No documents yet"}
          </h3>

          <p className="mt-2 text-sm text-gray-500">
            {search
              ? "Try searching with another document or workspace name."
              : "Upload a PDF to one of your workspaces to see it here."}
          </p>

          {!search && (
            <Link
              to="/workspaces"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-700"
            >
              <FolderKanban size={17} />
              Explore Workspaces
            </Link>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <div className="border-b border-gray-100 px-5 py-4">
            <h2 className="font-heading font-bold text-gray-900">
              Your document library
            </h2>

            <p className="mt-1 text-xs text-gray-500">
              {filteredDocuments.length} document(s) found
            </p>
          </div>

          <div className="divide-y divide-gray-100">
            {filteredDocuments.map((document) => {
              const status =
                statusStyles[document.status] || statusStyles.failed;

              const StatusIcon = status.icon;

              return (
                <div
                  key={document.id}
                  className="flex flex-col justify-between gap-4 px-5 py-5 transition hover:bg-gray-50 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <div className="rounded-xl bg-brand-50 p-3 text-brand-600">
                      <FileText size={22} />
                    </div>

                    <div className="min-w-0">
                      <h3 className="truncate font-semibold text-gray-900">
                        {document.filename}
                      </h3>

                      <Link
                        to={`/workspaces/${document.workspace_id}`}
                        className="mt-1 inline-flex items-center gap-1 text-xs text-gray-500 hover:text-brand-600"
                      >
                        <FolderKanban size={13} />
                        {document.workspace_name}
                      </Link>

                      <p className="mt-1 text-xs text-gray-400">
                        {document.page_count} pages ·{" "}
                        {formatFileSize(document.file_size)} ·{" "}
                        {formatDate(document.created_at)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 sm:justify-end">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold capitalize ${status.className}`}
                    >
                      <StatusIcon size={13} />
                      {document.status}
                    </span>

                    <Link
                      to={`/workspaces/${document.workspace_id}`}
                      className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:border-brand-300 hover:text-brand-600"
                    >
                      View
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
