import React from "react";
import { Navigate } from "react-router-dom";

import { useAuth } from "../context/useAuth";

function RequireAdmin({ children }) {
  const { user, status } = useAuth();

  if (status === "loading") {
    return <div className="auth-loading">Đang kiểm tra quyền truy cập...</div>;
  }

  if (!user) {
    return <Navigate to="/dang-nhap" replace />;
  }

  if (user.role !== "ADMIN") {
    return <Navigate to="/de-on-tap" replace />;
  }

  return children;
}

export default RequireAdmin;
