import { useRef, useState } from "react";
import {
  Upload,
  FileText,
  X,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { uploadDocument } from "../../services/documentService";

export default function DocumentUpload({
  workspaceId,
  onUploadSuccess,
}) {
  const fileInputRef = useRef(null);

  const [file, setFile] = useState(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const selectFile = (selectedFile) => {
    setError("");
    setSuccess("");

    if (!selectedFile) return;

    if (
      selectedFile.type !== "application/pdf" &&
      !selectedFile.name.toLowerCase().endsWith(".pdf")
    ) {
      setError("Only PDF files are allowed.");
      return;
    }

    if (selectedFile.size === 0) {
      setError("The selected PDF is empty.");
      return;
    }

    if (selectedFile.size > 20 * 1024 * 1024) {
      setError("File size must be less than 20 MB.");
      return;
    }

    setFile(selectedFile);
    setProgress(0);
  };

  const handleDrop = (event) => {
    event.preventDefault();

    if (uploading) return;

    const droppedFile = event.dataTransfer.files[0];
    selectFile(droppedFile);
  };

  const handleUpload = async () => {
    if (!file || uploading) return;

    try {
      setUploading(true);
      setError("");
      setSuccess("");
      setProgress(0);

      const result = await uploadDocument(
        workspaceId,
        file,
        setProgress
      );

      setSuccess(
        `${result.filename || file.name} uploaded and processed successfully.`
      );

      setFile(null);
      setProgress(100);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      onUploadSuccess?.();
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Document upload failed. Please try again."
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
      <div className="mb-5">
        <h2 className="font-heading text-xl font-bold">
          Upload Documents
        </h2>

        <p className="mt-1 text-sm text-muted">
          Upload PDF files to make them searchable with AI.
        </p>
      </div>

      <div
        onDragOver={(event) => event.preventDefault()}
        onDrop={handleDrop}
        onClick={() => {
          if (!uploading) fileInputRef.current?.click();
        }}
        className="cursor-pointer rounded-2xl border-2 border-dashed border-violet-200 bg-violet-50/50 px-5 py-10 text-center transition hover:border-violet-400 hover:bg-violet-50"
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100">
          <Upload size={26} className="text-violet-600" />
        </div>

        <h3 className="mt-4 font-semibold">
          Drop your PDF here or browse
        </h3>

        <p className="mt-2 text-sm text-muted">
          PDF files only · Maximum size 20 MB
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,application/pdf"
          className="hidden"
          disabled={uploading}
          onChange={(event) =>
            selectFile(event.target.files?.[0])
          }
        />
      </div>

      {file && (
        <div className="mt-5 rounded-xl border border-gray-100 p-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-violet-50 p-3">
              <FileText className="text-violet-600" size={22} />
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">
                {file.name}
              </p>

              <p className="mt-1 text-xs text-muted">
                {(file.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>

            {!uploading && (
              <button
                onClick={() => setFile(null)}
                className="rounded-lg p-2 text-muted hover:bg-gray-100"
              >
                <X size={18} />
              </button>
            )}
          </div>

          {uploading && (
            <div className="mt-4">
              <div className="mb-2 flex justify-between text-xs">
                <span className="font-medium text-muted">
                  Uploading file...
                </span>

                <span className="font-semibold text-violet-600">
                  {progress}%
                </span>
              </div>

              <div className="h-2 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-violet-600 transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <p className="mt-2 text-xs text-muted">
                The server will process your PDF after upload.
              </p>
            </div>
          )}

          <button
            onClick={handleUpload}
            disabled={uploading}
            className="mt-4 w-full rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {uploading ? "Processing..." : "Upload PDF"}
          </button>
        </div>
      )}

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          {success}
        </div>
      )}
    </div>
  );
}