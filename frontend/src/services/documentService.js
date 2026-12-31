import api from "./api";

export const getAllDocuments = async () => {
  const response = await api.get("/documents");
  return response.data;
};

export const getWorkspaceDocuments = async (workspaceId) => {
  const response = await api.get(
    `/documents/workspaces/${workspaceId}`
  );

  return response.data;
};

export const uploadDocument = async (
  workspaceId,
  file,
  onUploadProgress
) => {
  const formData = new FormData();
  formData.append("file", file);

  const response = await api.post(
    `/documents/workspaces/${workspaceId}/upload`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
      onUploadProgress: (event) => {
        if (event.total) {
          const progress = Math.round(
            (event.loaded * 100) / event.total
          );

          onUploadProgress?.(progress);
        }
      },
    }
  );

  return response.data;
};

export const deleteDocument = async (workspaceId, documentId) => {
  const response = await api.delete(
    `/documents/workspaces/${workspaceId}/${documentId}`
  );

  return response.data;
};

export const getDocumentInsights = async (documentId) => {
  const response = await api.get(
    `/documents/${documentId}/insights`
  );

  return response.data;
};