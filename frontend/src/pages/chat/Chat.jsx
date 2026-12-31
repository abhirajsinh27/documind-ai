import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";

import {
  ArrowLeft,
  Send,
  Bot,
  User,
  FileText,
  LoaderCircle,
  Plus,
  MessageSquare,
  Sparkles,
  Workflow,
  Clock,
  CheckCircle2,
  AlertCircle,
  ChevronDown,
  ChevronUp,
  XCircle,
} from "lucide-react";

import {
  sendAgentChatMessage,
  getWorkspaceConversations,
  getConversationMessages,
  getAgentExecutionHistory,
} from "../../services/chatService";

const formatAgentName = (name = "") => {
  return name
    .replace(/_/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const attachExecutionsToMessages = (messageData, executionData) => {
  const executionsByMessage = new Map(
    executionData
      .filter((execution) => execution.message_id != null)
      .map((execution) => [execution.message_id, execution]),
  );

  return messageData.map((message) => ({
    ...message,
    agentExecution: executionsByMessage.get(message.id) || null,
  }));
};

export default function Chat() {
  const { workspaceId } = useParams();

  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState([]);

  const [conversationId, setConversationId] = useState(null);
  const [conversations, setConversations] = useState([]);

  const [executionHistory, setExecutionHistory] = useState([]);

  const [historyLoading, setHistoryLoading] = useState(true);
  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");
  const [showExecutionHistory, setShowExecutionHistory] = useState(false);

  useEffect(() => {
    const loadConversations = async () => {
      try {
        const data = await getWorkspaceConversations(workspaceId);
        setConversations(data);
      } catch (err) {
        console.error("Unable to load conversations:", err);
      } finally {
        setHistoryLoading(false);
      }
    };

    loadConversations();
  }, [workspaceId]);

  // Load an existing conversation and its agent history.
  const openConversation = async (id) => {
    try {
      setLoading(true);
      setError("");

      const [messageData, executionData] = await Promise.all([
        getConversationMessages(id),
        getAgentExecutionHistory(id),
      ]);

      setMessages(attachExecutionsToMessages(messageData, executionData));

      setExecutionHistory(executionData);
      setConversationId(id);
      setShowExecutionHistory(false);
    } catch (err) {
      setError(err.response?.data?.detail || "Unable to load conversation.");
    } finally {
      setLoading(false);
    }
  };

  // Refresh conversations and execution history after a failed request.
  const refreshAfterFailure = async (previousConversationIds) => {
    try {
      const updatedConversations = await getWorkspaceConversations(workspaceId);

      setConversations(updatedConversations);

      let targetConversationId = conversationId;

      // A failed first request may have created a new conversation
      // before the backend execution failed.
      if (!targetConversationId) {
        const newConversation = updatedConversations
          .filter(
            (conversation) =>
              !previousConversationIds.includes(conversation.id),
          )
          .sort((a, b) => new Date(b.updated_at) - new Date(a.updated_at))[0];

        targetConversationId = newConversation?.id || null;
      }

      if (!targetConversationId) return;

      const [messageData, executionData] = await Promise.all([
        getConversationMessages(targetConversationId),
        getAgentExecutionHistory(targetConversationId),
      ]);

      setConversationId(targetConversationId);

      setMessages(attachExecutionsToMessages(messageData, executionData));

      setExecutionHistory(executionData);
      setShowExecutionHistory(true);
    } catch (refreshError) {
      console.error(
        "Unable to refresh failed execution history:",
        refreshError,
      );
    }
  };

  // Send a question to the multi-agent system.
  const handleSend = async (event) => {
    event.preventDefault();

    const trimmedQuestion = question.trim();

    if (!trimmedQuestion || loading) return;

    const previousConversationIds = conversations.map(
      (conversation) => conversation.id,
    );

    setError("");
    setQuestion("");
    setLoading(true);

    setMessages((previous) => [
      ...previous,
      {
        role: "user",
        content: trimmedQuestion,
      },
    ]);

    try {
      const response = await sendAgentChatMessage(
        workspaceId,
        trimmedQuestion,
        conversationId,
      );

      setConversationId(response.conversation_id);

      const assistantMessage = {
        role: "assistant",
        content: response.answer,
        sources: response.sources || [],
        agentExecution: {
          task_type: response.task_type,
          selected_agent: response.selected_agent,
          execution_steps: response.execution_steps || [],
          duration_ms: response.duration_ms,
          status: "completed",
        },
      };

      setMessages((previous) => [...previous, assistantMessage]);

      // Refresh agent execution history.
      try {
        const executions = await getAgentExecutionHistory(
          response.conversation_id,
        );

        setExecutionHistory(executions);
      } catch (historyError) {
        console.error(
          "Unable to refresh agent execution history:",
          historyError,
        );
      }

      // Refresh conversation sidebar.
      try {
        const updatedConversations =
          await getWorkspaceConversations(workspaceId);

        setConversations(updatedConversations);
      } catch (historyError) {
        console.error("Unable to refresh conversations:", historyError);
      }
    } catch (err) {
      setError(
        err.response?.data?.detail ||
          "Unable to get an answer. Please try again.",
      );

      // The backend may have saved a failed execution.
      await refreshAfterFailure(previousConversationIds);
    } finally {
      setLoading(false);
    }
  };

  // Start a new conversation.
  const startNewChat = () => {
    if (loading) return;

    setConversationId(null);
    setMessages([]);
    setExecutionHistory([]);
    setQuestion("");
    setError("");
    setShowExecutionHistory(false);
  };

  return (
    <div className="flex min-h-[calc(100vh-140px)] flex-col">
      {/* Page Header */}
      <div className="mb-6">
        <Link
          to={`/workspaces/${workspaceId}`}
          className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-muted transition hover:text-brand-600"
        >
          <ArrowLeft size={17} />
          Back to Workspace
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900">DocuMind AI</h1>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700">
            <Sparkles size={13} />
            Multi-Agent RAG
          </span>
        </div>

        <p className="mt-1 text-sm text-muted">
          Ask questions, compare documents, extract information, and generate
          reports using specialized AI agents.
        </p>
      </div>

      {/* Main Chat Container */}
      <div className="flex min-h-[550px] flex-1 flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm lg:flex-row">
        {/* Conversation Sidebar */}
        <aside className="flex w-full shrink-0 flex-col border-b border-gray-200 bg-gray-50 lg:w-64 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between border-b border-gray-200 p-4">
            <h2 className="text-sm font-bold text-gray-800">Conversations</h2>

            <button
              onClick={startNewChat}
              disabled={loading}
              className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:opacity-50"
            >
              <Plus size={15} />
              New Chat
            </button>
          </div>

          <div className="max-h-44 flex-1 space-y-2 overflow-y-auto p-3 lg:max-h-none">
            {historyLoading ? (
              <div className="flex items-center gap-2 p-3 text-xs text-muted">
                <LoaderCircle size={15} className="animate-spin" />
                Loading conversations...
              </div>
            ) : conversations.length === 0 ? (
              <div className="px-3 py-6 text-center">
                <MessageSquare
                  size={24}
                  className="mx-auto mb-2 text-gray-400"
                />

                <p className="text-xs text-muted">
                  No previous conversations yet.
                </p>
              </div>
            ) : (
              conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  onClick={() => openConversation(conversation.id)}
                  disabled={loading}
                  className={`w-full rounded-xl border p-3 text-left transition ${
                    conversationId === conversation.id
                      ? "border-brand-200 bg-brand-50 text-brand-700"
                      : "border-transparent text-gray-700 hover:border-gray-200 hover:bg-white"
                  }`}
                >
                  <p className="truncate text-sm font-semibold">
                    {conversation.title}
                  </p>

                  <p className="mt-1 text-xs text-muted">
                    {new Date(conversation.updated_at).toLocaleDateString()}
                  </p>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Chat Content */}
        <div className="flex min-h-[450px] min-w-0 flex-1 flex-col">
          {/* Messages Area */}
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4 sm:p-7">
            {/* Empty State */}
            {messages.length === 0 && (
              <div className="flex min-h-[350px] flex-col items-center justify-center px-4 text-center">
                <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
                  <Workflow size={32} />
                </div>

                <h2 className="text-lg font-bold text-gray-900">
                  Your AI agent team is ready
                </h2>

                <p className="mt-2 max-w-md text-sm leading-6 text-muted">
                  The Supervisor automatically understands your request and
                  selects the right specialist agent to work with your
                  documents.
                </p>

                <div className="mt-6 grid w-full max-w-lg gap-3 text-left sm:grid-cols-2">
                  {[
                    {
                      name: "Research Agent",
                      description: "Ask questions about documents.",
                    },
                    {
                      name: "Comparison Agent",
                      description: "Compare multiple documents.",
                    },
                    {
                      name: "Extraction Agent",
                      description: "Extract facts, dates and entities.",
                    },
                    {
                      name: "Report Agent",
                      description: "Generate structured reports.",
                    },
                  ].map((agent) => (
                    <div
                      key={agent.name}
                      className="rounded-xl border border-gray-100 bg-gray-50 p-3"
                    >
                      <p className="text-sm font-semibold text-gray-800">
                        {agent.name}
                      </p>

                      <p className="mt-1 text-xs text-muted">
                        {agent.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Message List */}
            {messages.map((message, index) => (
              <div
                key={message.id || index}
                className={`flex gap-3 ${
                  message.role === "user" ? "justify-end" : "justify-start"
                }`}
              >
                {message.role === "assistant" && (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <Bot size={19} />
                  </div>
                )}

                <div
                  className={`max-w-[90%] rounded-2xl p-4 sm:max-w-[80%] ${
                    message.role === "user"
                      ? "bg-brand-600 text-white"
                      : "border border-gray-100 bg-gray-50 text-gray-800"
                  }`}
                >
                  {/* Message Header */}
                  <div className="mb-2 flex items-center gap-2 text-xs font-semibold opacity-70">
                    {message.role === "user" ? (
                      <>
                        <User size={14} />
                        You
                      </>
                    ) : (
                      <>
                        <Bot size={14} />
                        DocuMind AI
                      </>
                    )}
                  </div>

                  {/* Message Content */}
                  <p className="whitespace-pre-wrap break-words text-sm leading-7">
                    {message.content}
                  </p>

                  {/* Agent Execution Details */}
                  {message.role === "assistant" && message.agentExecution && (
                    <div className="mt-4 overflow-hidden rounded-xl border border-brand-100 bg-white">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 bg-brand-50/60 p-3">
                        <div className="flex items-center gap-2 text-xs font-bold text-brand-700">
                          <Workflow size={15} />
                          Agent Execution
                        </div>

                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-green-700">
                          <CheckCircle2 size={13} />
                          Completed
                        </span>
                      </div>

                      <div className="space-y-3 p-3">
                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                            Task Type
                          </p>

                          <p className="mt-1 text-sm font-semibold text-gray-800">
                            {formatAgentName(message.agentExecution.task_type)}
                          </p>
                        </div>

                        <div>
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                            Selected Agent
                          </p>

                          <div className="mt-1 flex items-center gap-2">
                            <Sparkles size={15} className="text-brand-600" />

                            <p className="text-sm font-semibold text-brand-700">
                              {formatAgentName(
                                message.agentExecution.selected_agent,
                              )}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <Clock size={14} />
                          Execution time:
                          <span className="font-semibold text-gray-700">
                            {message.agentExecution.duration_ms} ms
                          </span>
                        </div>

                        {message.agentExecution.execution_steps?.length > 0 && (
                          <div className="border-t border-gray-100 pt-3">
                            <p className="mb-2 text-xs font-bold text-gray-700">
                              Execution Steps
                            </p>

                            <div className="space-y-2">
                              {message.agentExecution.execution_steps.map(
                                (step, stepIndex) => (
                                  <div
                                    key={stepIndex}
                                    className="flex items-start gap-2 text-xs leading-5 text-gray-600"
                                  >
                                    <CheckCircle2
                                      size={14}
                                      className="mt-0.5 shrink-0 text-green-600"
                                    />

                                    <span>{step}</span>
                                  </div>
                                ),
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Supporting Sources */}
                  {message.sources?.length > 0 && (
                    <div className="mt-4 border-t border-gray-200 pt-3">
                      <p className="mb-3 text-xs font-bold text-gray-800">
                        Supporting Sources
                      </p>

                      <div className="space-y-2">
                        {message.sources.map((source, sourceIndex) => (
                          <div
                            key={sourceIndex}
                            className="rounded-xl border border-gray-200 bg-white p-3"
                          >
                            <div className="flex items-center gap-2 text-xs font-semibold text-brand-700">
                              <FileText size={14} />

                              <span>
                                {source.filename} · Page {source.page}
                              </span>
                            </div>

                            <p className="mt-2 text-xs leading-5 text-gray-600">
                              {source.text}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {message.role === "user" && (
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-gray-600">
                    <User size={19} />
                  </div>
                )}
              </div>
            ))}

            {/* Agent Loading Indicator */}
            {loading && (
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                  <Bot size={19} />
                </div>

                <div className="rounded-xl border border-brand-100 bg-brand-50/50 px-4 py-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-brand-700">
                    <LoaderCircle size={16} className="animate-spin" />
                    Supervisor is analyzing your request...
                  </div>

                  <p className="mt-1 text-xs text-gray-500">
                    Selecting and executing the appropriate specialist agent.
                  </p>
                </div>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="flex items-center gap-2 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
                <AlertCircle size={17} />

                {error}
              </div>
            )}

            {/* Agent Execution History */}
            {executionHistory.length > 0 && (
              <div className="border-t border-gray-100 pt-4">
                <button
                  onClick={() =>
                    setShowExecutionHistory((previous) => !previous)
                  }
                  className="flex w-full items-center justify-between rounded-xl border border-gray-200 bg-white p-3 text-left transition hover:bg-gray-50"
                >
                  <div className="flex items-center gap-2">
                    <Workflow size={17} className="text-brand-600" />

                    <span className="text-sm font-bold text-gray-800">
                      Agent Execution History
                    </span>

                    <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700">
                      {executionHistory.length}
                    </span>
                  </div>

                  {showExecutionHistory ? (
                    <ChevronUp size={17} />
                  ) : (
                    <ChevronDown size={17} />
                  )}
                </button>

                {showExecutionHistory && (
                  <div className="mt-3 space-y-3">
                    {executionHistory.map((execution) => (
                      <div
                        key={execution.id}
                        className="rounded-xl border border-gray-200 bg-white p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-bold text-gray-800">
                            {formatAgentName(execution.selected_agent)}
                          </p>

                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                              execution.status === "completed"
                                ? "bg-green-50 text-green-700"
                                : execution.status === "failed"
                                  ? "bg-red-50 text-red-700"
                                  : "bg-yellow-50 text-yellow-700"
                            }`}
                          >
                            {execution.status === "completed" ? (
                              <CheckCircle2 size={13} />
                            ) : execution.status === "failed" ? (
                              <XCircle size={13} />
                            ) : (
                              <LoaderCircle size={13} />
                            )}

                            {formatAgentName(execution.status)}
                          </span>
                        </div>

                        <p className="mt-2 text-xs text-gray-500">
                          Task: {formatAgentName(execution.task_type)}
                        </p>

                        <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
                          <Clock size={13} />
                          {execution.duration_ms ?? "N/A"} ms
                        </div>

                        {execution.execution_steps?.length > 0 && (
                          <div className="mt-3 space-y-1.5 border-t border-gray-100 pt-3">
                            {execution.execution_steps.map(
                              (step, stepIndex) => (
                                <p
                                  key={stepIndex}
                                  className="flex items-start gap-2 text-xs leading-5 text-gray-600"
                                >
                                  {execution.status === "failed" &&
                                  stepIndex ===
                                    execution.execution_steps.length - 1 ? (
                                    <XCircle
                                      size={13}
                                      className="mt-0.5 shrink-0 text-red-500"
                                    />
                                  ) : (
                                    <CheckCircle2
                                      size={13}
                                      className="mt-0.5 shrink-0 text-green-600"
                                    />
                                  )}

                                  {step}
                                </p>
                              ),
                            )}
                          </div>
                        )}

                        {execution.error && (
                          <div className="mt-3 rounded-lg border border-red-100 bg-red-50 p-3 text-xs leading-5 text-red-700">
                            <p className="mb-1 font-bold">Execution Error</p>

                            {execution.error}
                          </div>
                        )}

                        <p className="mt-3 text-[11px] text-gray-400">
                          {new Date(execution.started_at).toLocaleString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Chat Input */}
          <div className="shrink-0 border-t border-gray-100 bg-white p-4 sm:p-5">
            <form onSubmit={handleSend}>
              <div className="flex items-end gap-3">
                <textarea
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      handleSend(event);
                    }
                  }}
                  placeholder="Ask, compare, extract, or generate a report..."
                  rows={2}
                  disabled={loading}
                  className="min-h-[52px] flex-1 resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition placeholder:text-gray-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100 disabled:bg-gray-50"
                />

                <button
                  type="submit"
                  disabled={!question.trim() || loading}
                  className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Send size={19} />
                </button>
              </div>

              <p className="mt-2 text-xs text-muted">
                Enter to send · Shift + Enter for a new line
              </p>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
