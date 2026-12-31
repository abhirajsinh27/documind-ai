import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  Upload,
  MessageSquare,
  LoaderCircle,
  FolderOpen,
  X,
  Trash2,
  Sparkles,
} from "lucide-react";

import { getWorkspaces } from "../../services/workspaceService";
import {
  deleteDocument,
  getWorkspaceDocuments,
} from "../../services/documentService";
import DocumentUpload from "../documents/DocumentUpload";

export default function WorkspaceDetail() {
  const { workspaceId } = useParams();
  const navigate = useNavigate();

  const [workspace, setWorkspace] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [documents, setDocuments] = useState([]);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const handleDeleteDocument = async (documentId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this document? This action cannot be undone.",
    );

    if (!confirmed) return;

    try {
      await deleteDocument(workspaceId, documentId);

      setDocuments((previous) =>
        previous.filter(
          (document) => String(document.id) !== String(documentId),
        ),
      );
    } catch (err) {
      alert(err.response?.data?.detail || "Unable to delete document.");
    }
  };

  useEffect(() => {
    const loadWorkspace = async () => {
      try {
        setLoading(true);
        setError("");

        const [workspaceData, documentData] = await Promise.all([
          getWorkspaces(),
          getWorkspaceDocuments(workspaceId),
        ]);

        const selectedWorkspace = workspaceData.find(
          (item) => String(item.id) === String(workspaceId),
        );

        if (!selectedWorkspace) {
          setError("Workspace not found.");
          return;
        }

        setWorkspace(selectedWorkspace);

        const documentList = Array.isArray(documentData)
          ? documentData
          : documentData.documents || [];

        setDocuments(documentList);
      } catch (err) {
        setError(
          err.response?.data?.detail || "Unable to load workspace details.",
        );
      } finally {
        setLoading(false);
      }
    };

    loadWorkspace();
  }, [workspaceId, refreshKey]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoaderCircle className="animate-spin text-brand-600" size={30} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <p className="font-medium text-red-700">{error}</p>
        <Link
          to="/workspaces"
          className="mt-4 inline-block text-sm font-semibold text-brand-600"
        >
          Back to Workspaces
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <Link
        to="/workspaces"
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-brand-600"
      >
        <ArrowLeft size={17} />
        Back to Workspaces
      </Link>

      <section className="rounded-3xl bg-gradient-to-r from-[#211B45] to-[#49358A] p-7 text-white sm:p-9">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <p className="mb-2 text-sm text-violet-200">Workspace</p>

            <h1 className="text-3xl font-bold">{workspace.name}</h1>

            <p className="mt-3 max-w-2xl text-sm text-violet-100">
              {workspace.description || "No description added."}
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => setUploadModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-brand-700 hover:bg-violet-50"
            >
              <Upload size={17} />
              Upload PDF
            </button>

            <Link
              to={`/workspaces/${workspaceId}/chat`}
              className="inline-flex items-center gap-2 rounded-xl bg-violet-500 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-400"
            >
              <MessageSquare size={17} />
              Open AI Chat
            </Link>
          </div>
        </div>
      </section>

      {uploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Upload PDF"
            className="relative w-full max-w-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setUploadModalOpen(false)}
              aria-label="Close document upload"
              className="absolute right-3 top-3 z-10 rounded-lg p-2 text-muted hover:bg-gray-100"
            >
              <X size={18} />
            </button>
            <DocumentUpload
              workspaceId={workspaceId}
              onUploadSuccess={() => {
                setRefreshKey((current) => current + 1);
                setUploadModalOpen(false);
              }}
            />
          </div>
        </div>
      )}

      <section>
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold">Documents</h2>
            <p className="mt-1 text-sm text-muted">
              Documents stored in this workspace.
            </p>
          </div>

          <span className="rounded-full bg-brand-50 px-3 py-1.5 text-sm font-semibold text-brand-700">
            {documents.length} documents
          </span>
        </div>

        {documents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
              <FolderOpen size={27} />
            </div>

            <h3 className="font-bold">No documents yet</h3>

            <p className="mt-2 text-sm text-muted">
              Upload your first PDF to start asking questions.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white">
            {documents.map((document) => (
              <div
                key={document.id}
                className="flex flex-col gap-3 border-b border-gray-100 p-5 last:border-b-0 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <FileText size={21} />
                  </div>

                  <div>
                    <h3 className="font-semibold">
                      {document.filename ||
                        document.original_filename ||
                        document.name ||
                        "Untitled document"}
                    </h3>

                    <p className="mt-1 text-xs text-muted">
                      {document.page_count ?? 0} pages
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  {document.status === "completed" && (
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/documents/${document.id}/insights`)
                      }
                      className="inline-flex items-center gap-2 rounded-lg bg-violet-50 px-3 py-2 text-xs font-semibold text-violet-700 transition hover:bg-violet-100"
                    >
                      <Sparkles size={15} />
                      AI Insights
                    </button>
                  )}
                  <span className="w-fit rounded-full bg-green-50 px-3 py-1 text-xs font-semibold capitalize text-green-700">
                    {document.status || "Uploaded"}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteDocument(document.id)}
                    aria-label="Delete document"
                    className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
