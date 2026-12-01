import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";

import { ApiError } from "../services/apiClient";
import { useAuth } from "../context/useAuth";

function getErrorMessage(error) {
  if (error instanceof ApiError) {
    if (error.status === 401) {
      return "Email hoặc mật khẩu không chính xác.";
    }
    return error.message;
  }
  return "Không thể kết nối máy chủ. Vui lòng thử lại.";
}

function LoginPage() {
  const { login, status, sessionError } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const returnTo =
    typeof location.state?.from === "string"
      ? location.state.from
      : location.state?.from?.pathname || "/";
  const returnState = location.state?.pendingMaterialId
    ? { pendingMaterialId: location.state.pendingMaterialId }
    : undefined;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (status === "loading") {
    return <div className="auth-loading">Đang kiểm tra phiên đăng nhập...</div>;
  }

  if (status === "authenticated") {
    return <Navigate to={returnTo} state={returnState} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      await login({ email, password });
      navigate(returnTo, { replace: true, state: returnState });
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="inner-page auth-page">
      <div className="auth-card">
        <span className="section-label">WELCOME BACK</span>
        <h1>Đăng nhập</h1>
        <p className="auth-description">
          Đăng nhập để sử dụng các chức năng dành cho tài khoản.
        </p>

        {sessionError && (
          <p className="auth-error" role="alert">
            {sessionError}
          </p>
        )}
        {errorMessage && (
          <p className="auth-error" role="alert">
            {errorMessage}
          </p>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="login-email">Email</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            maxLength={320}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />

          <label htmlFor="login-password">Mật khẩu</label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            maxLength={200}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />

          <button
            className="btn-primary auth-submit"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Đang đăng nhập..." : "Đăng nhập"}
          </button>
        </form>

        <p className="auth-switch">
          Chưa có tài khoản? <Link to="/dang-ky">Đăng ký</Link>
        </p>
        <Link className="auth-public-link" to="/">
          Tiếp tục xem H-STUDY không cần đăng nhập
        </Link>
      </div>
    </section>
  );
}

export default LoginPage;
