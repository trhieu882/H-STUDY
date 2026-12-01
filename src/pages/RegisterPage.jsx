import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";

import { ApiError } from "../services/apiClient";
import { useAuth } from "../context/useAuth";

function getErrorMessage(error) {
  if (error instanceof ApiError) {
    if (error.status === 409) {
      return "Email này đã được sử dụng.";
    }
    return error.message;
  }
  return "Không thể kết nối máy chủ. Vui lòng thử lại.";
}

function RegisterPage() {
  const { register, status } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (status === "loading") {
    return <div className="auth-loading">Đang kiểm tra phiên đăng nhập...</div>;
  }

  if (status === "authenticated") {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setErrorMessage("");

    if (password !== confirmPassword) {
      setErrorMessage("Mật khẩu xác nhận không khớp.");
      return;
    }

    setIsSubmitting(true);
    try {
      await register({ name, email, password });
      navigate("/", { replace: true });
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="inner-page auth-page">
      <div className="auth-card">
        <span className="section-label">JOIN H-STUDY</span>
        <h1>Tạo tài khoản học sinh</h1>
        <p className="auth-description">
          Bạn vẫn có thể xem trang chủ, gia sư và đề miễn phí mà không cần đăng
          nhập.
        </p>

        {errorMessage && (
          <p className="auth-error" role="alert">
            {errorMessage}
          </p>
        )}

        <form className="auth-form" onSubmit={handleSubmit}>
          <label htmlFor="register-name">Họ và tên</label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            required
            maxLength={160}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />

          <label htmlFor="register-email">Email</label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            required
            maxLength={320}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />

          <label htmlFor="register-password">Mật khẩu</label>
          <input
            id="register-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={200}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />

          <label htmlFor="register-confirm-password">Nhập lại mật khẩu</label>
          <input
            id="register-confirm-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={12}
            maxLength={200}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
          />

          <p className="auth-hint">Mật khẩu cần có ít nhất 12 ký tự.</p>

          <button
            className="btn-primary auth-submit"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Đang tạo tài khoản..." : "Tạo tài khoản"}
          </button>
        </form>

        <p className="auth-switch">
          Đã có tài khoản? <Link to="/dang-nhap">Đăng nhập</Link>
        </p>
        <Link className="auth-public-link" to="/">
          Tiếp tục xem H-STUDY không cần đăng nhập
        </Link>
      </div>
    </section>
  );
}

export default RegisterPage;
