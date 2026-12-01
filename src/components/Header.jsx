import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useSubjectCatalog } from "../context/useSubjectCatalog";

function Header({ onLogout }) {
  const { user, status } = useAuth();
  const { classes, classError } = useSubjectCatalog();
  const [isClassMenuOpen, setIsClassMenuOpen] = useState(false);
  const [isClassMenuDismissed, setIsClassMenuDismissed] = useState(false);

  function closeClassMenu() {
    setIsClassMenuOpen(false);
    setIsClassMenuDismissed(true);
  }

  return (
    <header className="header">
      <div className="container header-content">

        <Link to="/" className="logo">
          <span className="logo-icon">H</span>
          <span>H-STUDY</span>
        </Link>

        <nav className="nav-menu">
          <Link to="/">Trang Chủ</Link>
          <div
            className="nav-menu-dropdown"
            onMouseEnter={() => {
              setIsClassMenuDismissed(false);
              setIsClassMenuOpen(true);
            }}
            onMouseLeave={() => {
              setIsClassMenuOpen(false);
              setIsClassMenuDismissed(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                closeClassMenu();
                event.currentTarget.querySelector(":focus")?.blur();
              }
            }}
          >
            <Link to="/de-on-tap">Đề Ôn Tập</Link>
            <button
              className="nav-menu-toggle"
              type="button"
              aria-label="Mở danh sách lớp và môn học"
              aria-expanded={isClassMenuOpen}
              aria-controls="class-subject-menu"
              onClick={() => {
                if (isClassMenuOpen) {
                  closeClassMenu();
                } else {
                  setIsClassMenuDismissed(false);
                  setIsClassMenuOpen(true);
                }
              }}
            >
              ▾
            </button>
            <div
              className={`class-menu-panel${isClassMenuOpen ? " is-open" : ""}${isClassMenuDismissed ? " is-dismissed" : ""}`}
              id="class-subject-menu"
              aria-label="Lớp và môn học"
            >
              <div className="class-menu-heading">
                <strong>Chọn lớp và môn học</strong>
                <Link
                  to="/de-on-tap"
                  onClick={closeClassMenu}
                >
                  Tất cả đề
                </Link>
              </div>
              {classError ? (
                <p className="class-menu-message" role="status">
                  Không thể tải danh sách lớp học.
                </p>
              ) : classes.length === 0 ? (
                <p className="class-menu-message">
                  Chưa có lớp học được thiết lập.
                </p>
              ) : (
                <div className="class-menu-columns">
                  {classes.map((schoolClass) => (
                    <section
                      className="class-menu-column"
                      key={schoolClass.id}
                      aria-label={schoolClass.name}
                    >
                      <h3>{schoolClass.name}</h3>
                      {schoolClass.subjects.length > 0 ? (
                        schoolClass.subjects.map((subject) => (
                          <Link
                            key={subject.id}
                            to={`/de-on-tap?classId=${encodeURIComponent(schoolClass.id)}&subject=${encodeURIComponent(subject.name)}`}
                            onClick={closeClassMenu}
                          >
                            {subject.name}
                          </Link>
                        ))
                      ) : (
                        <span className="class-menu-empty">
                          Chưa có môn học
                        </span>
                      )}
                    </section>
                  ))}
                </div>
              )}
            </div>
          </div>
          <Link to="/phong-thi">Phòng Thi</Link>
          <Link to="/tim-gia-su">Tìm Gia Sư</Link>
          {status === "authenticated" && (
            <Link to="/de-da-mua">Đề đã mua</Link>
          )}
        </nav>

        <div className="header-actions">

          <Link
            className="cart-button"
            to="/gio-hang"
            aria-label="Giỏ hàng"
          >
            🛒
          </Link>

          {status === "authenticated" ? (
            <>
              <span className="header-user" title={user.email}>
                {user.name}
                {user.role === "ADMIN" && (
                  <span className="header-role">Admin</span>
                )}
              </span>
              <button className="btn-login" onClick={onLogout} type="button">
                Đăng xuất
              </button>
            </>
          ) : (
            <>
              <Link className="btn-login" to="/dang-nhap">
                Đăng nhập
              </Link>
              <Link className="btn-register" to="/dang-ky">
                Đăng ký
              </Link>
            </>
          )}

        </div>
      </div>
    </header>
  );
}

export default Header;