import React, { useEffect } from "react";
import { Navigate, Routes, Route, useNavigate, useLocation } from "react-router";
import ChatPage from "./pages/ChatPage";
import LoginPage from "./pages/LoginPage";
import SignUpPage from "./pages/SignUpPage";
import { useAuthStore } from "./store/useAuthStore";
import PageLoader from "./components/PageLoader";
import { Toaster } from "react-hot-toast";

function App() {
  const { authUser, isCheckingAuth, checkAuth } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  // Check auth once on mount
  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  // Redirect logic

  useEffect(() => {
    if (isCheckingAuth) return;

    if (authUser) {
      // Redirect logged-in user away from login/signup
      if (["/login", "/signup"].includes(location.pathname)) {
        navigate("/", { replace: true });
      }
    } else {
      // Redirect guest user away from protected route
      if (location.pathname === "/") {
        navigate("/login", { replace: true });
      }
    }
  }, [authUser, isCheckingAuth, location.pathname, navigate]);

  if (isCheckingAuth) return <PageLoader />;

  return (
    <>
      <div className="paper-grain min-h-[100dvh] bg-paper text-ink">
        <div className="relative z-10 flex min-h-[100dvh] flex-col">
          <Routes>
            <Route path="/" element={authUser ? <ChatPage /> : <Navigate to="/login" replace />} />
            <Route path="/login" element={!authUser ? <LoginPage /> : <Navigate to="/" replace />} />
            <Route path="/signup" element={!authUser ? <SignUpPage /> : <Navigate to="/" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </div>
      </div>

      <Toaster
        position="top-center"
        toastOptions={{
          style: {
            background: "#191714",
            color: "#FAF6EE",
            border: "1px solid #4A443B",
            borderRadius: "2px",
            fontSize: "13px",
            padding: "10px 14px",
          },
          success: {
            iconTheme: { primary: "#456B4E", secondary: "#FAF6EE" },
          },
          error: {
            iconTheme: { primary: "#A94424", secondary: "#FAF6EE" },
          },
        }}
      />
    </>
  );
}

export default App;
