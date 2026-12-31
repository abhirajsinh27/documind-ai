import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/common/ProtectedRoute";
import PublicRoute from "./components/common/PublicRoute";

import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import Dashboard from "./pages/dashboard/Dashboard";
import AppLayout from "./layouts/AppLayout";
import Workspaces from "./pages/workspaces/Workspaces";
import Documents from "./pages/documents/Documents";
import DocumentInsights from "./pages/documents/DocumentInsights";
import Settings from "./pages/dashboard/Settings";
import WorkspaceDetails from "./pages/workspaces/WorkspaceDetail";
import Chat from "./pages/chat/Chat";
import ChatSelection from "./pages/chat/ChatSelection";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<PublicRoute />}>
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/workspaces" element={<Workspaces />} />
              <Route path="/documents" element={<Documents />} />
              <Route
                path="/documents/:documentId/insights"
                element={<DocumentInsights />}
              />
              <Route path="/chat" element={<ChatSelection />} />
              <Route path="/settings" element={<Settings />} />
              <Route
                path="/workspaces/:workspaceId"
                element={<WorkspaceDetails />}
              />
              <Route path="/workspaces/:workspaceId/chat" element={<Chat />} />
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
