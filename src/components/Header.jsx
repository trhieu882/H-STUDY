import React from "react";
import { Link } from "react-router-dom";

function Header({ onCartClick, onAuthClick }) {
  return (
    <header className="header">
      <div className="container header-content">

        <Link to="/" className="logo">
          <span className="logo-icon">H</span>
          <span>H-STUDY</span>
        </Link>

        <nav className="nav-menu">
          <Link to="/">Trang Chủ</Link>
          <Link to="/de-on-tap">Đề Ôn Tập</Link>
          <Link to="/phong-thi">Phòng Thi</Link>
          <Link to="/tim-gia-su">Tìm Gia Sư</Link>
        </nav>

        <div className="header-actions">

          <button
            className="cart-button"
            onClick={onCartClick}
            aria-label="Giỏ hàng"
          >
            🛒
          </button>

          <button
            className="btn-login"
            onClick={() => onAuthClick("Đăng nhập")}
          >
            Đăng nhập
          </button>

          <button
            className="btn-register"
            onClick={() => onAuthClick("Đăng ký")}
          >
            Đăng ký
          </button>

        </div>
      </div>
    </header>
  );
}

export default Header;