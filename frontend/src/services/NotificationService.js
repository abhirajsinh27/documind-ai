
import api from "./api";

export const getNotifications = async () => {
  const response = await api.get("/documents/notifications");
  return response.data;
};
