
import api from "./api";

export const registerUser = async (userData) => {
  const response = await api.post("/auth/register", userData);
  return response.data;
};

export const loginUser = async (credentials) => {
  const response = await api.post("/auth/login", credentials);

  const { access_token } = response.data;

  localStorage.setItem("documind_token", access_token);

  return response.data;
};

export const logoutUser = () => {
  localStorage.removeItem("documind_token");
};

export const getMyProfile = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};
