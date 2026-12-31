
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  FileText,
  Sparkles,
  LoaderCircle,
  Lightbulb,
  ListChecks,
  Info,
  AlertCircle,
} from "lucide-react";

import { getDocumentInsights } from "../../services/documentService";

export default function DocumentInsights() {
  const { documentId } = useParams();

  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadInsights = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getDocumentInsights(documentId);
        setInsights(data);
      } catch (err) {
        setError(
          err.response?.data?.detail ||
            "Unable to generate document insights."
        );
      } finally {
        setLoading(false);
      }
    };

    loadInsights();
  }, [documentId]);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center">
        <LoaderCircle size={32} className="animate-spin text-brand-600" />
        <p className="mt-4 text-sm font-medium text-muted">
          Analyzing your document with AI...
        </p>
        <p className="mt-2 text-xs text-muted">
          This may take a little time.
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
        <div className="flex items-center gap-2 text-red-700">
          <AlertCircle size={20} />
          <h2 className="font-bold">Unable to generate insights</h2>
        </div>
        <p className="mt-2 text-sm text-red-600">{error}</p>
        <button
          onClick={() => window.location.reload()}
          className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
        >
          Try again
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <Link
        to="/workspaces"
        className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-brand-600"
      >
        <ArrowLeft size={17} />
        Back to Workspaces
      </Link>

      <section className="rounded-3xl bg-gradient-to-r from-[#211B45] to-[#49358A] p-7 text-white sm:p-9">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-white/15 p-3">
            <Sparkles size={25} />
          </div>
          <div>
            <p className="text-sm text-violet-200">
              DOCUMENT INTELLIGENCE
            </p>
            <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
              AI Document Insights
            </h1>
          </div>
        </div>

        <p className="mt-4 max-w-2xl text-sm leading-7 text-violet-100">
          Understand your document faster with an AI-generated summary,
          key topics and important information.
        </p>
      </section>

      {/* Document Summary */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-violet-50 p-3 text-violet-600">
            <FileText size={22} />
          </div>
          <div>
            <h2 className="font-bold">Document Summary</h2>
            <p className="text-xs text-muted">
              AI-generated overview
            </p>
          </div>
        </div>

        <p className="text-sm leading-8 text-gray-600">
          {insights?.summary}
        </p>
      </section>

      {/* Key Topics */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
            <Lightbulb size={22} />
          </div>
          <div>
            <h2 className="font-bold">Key Topics</h2>
            <p className="text-xs text-muted">
              Main subjects discussed in the document
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {insights?.key_topics?.map((topic, index) => (
            <span
              key={index}
              className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700"
            >
              {topic}
            </span>
          ))}
        </div>
      </section>

      {/* Important Information */}
      <section className="rounded-2xl border border-gray-100 bg-white p-6 sm:p-7">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-3 text-emerald-600">
            <ListChecks size={22} />
          </div>
          <div>
            <h2 className="font-bold">Important Information</h2>
            <p className="text-xs text-muted">
              Important facts and details extracted by AI
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {insights?.key_information?.map((information, index) => (
            <div
              key={index}
              className="flex items-start gap-3 rounded-xl bg-gray-50 p-4"
            >
              <Info
                size={18}
                className="mt-0.5 shrink-0 text-emerald-600"
              />
              <p className="text-sm leading-6 text-gray-700">
                {information}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
