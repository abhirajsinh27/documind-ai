
import api from "./api";

// Send a question to the normal workspace chat.
export const sendChatMessage = async (
  workspaceId,
  question,
  conversationId = null
) => {
  const response = await api.post(
    `/workspaces/${workspaceId}/chat`,
    {
      question,
      ...(conversationId && {
        conversation_id: conversationId,
      }),
    }
  );

  return response.data;
};


// Send a question to the multi-agent workspace chat.
export const sendAgentChatMessage = async (
  workspaceId,
  question,
  conversationId = null
) => {
  const response = await api.post(
    `/workspaces/${workspaceId}/agent-chat`,
    {
      question,
      ...(conversationId && {
        conversation_id: conversationId,
      }),
    }
  );

  return response.data;
};


// Get all conversations belonging to a workspace.
export const getWorkspaceConversations = async (workspaceId) => {
  const response = await api.get(
    `/workspaces/${workspaceId}/conversations`
  );

  return response.data;
};


// Get messages from a selected conversation.
export const getConversationMessages = async (conversationId) => {
  const response = await api.get(
    `/conversations/${conversationId}/messages`
  );

  return response.data;
};


// Get agent execution history for a conversation.
export const getAgentExecutionHistory = async (conversationId) => {
  const response = await api.get(
    `/conversations/${conversationId}/agent-executions`
  );

  return response.data;
};
