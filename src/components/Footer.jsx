import React from "react";
import { useSubjectCatalog } from "../context/useSubjectCatalog";

function Footer() {
  const { subjects } = useSubjectCatalog();

  return (
    <footer className="footer" id="lien-he">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-brand">
            <a href="#trang-chu" className="logo footer-logo">
              <span className="logo-icon">H</span>
              <span>H-STUDY</span>
            </a>

            <p>
              Nền tảng hỗ trợ ôn tập, luyện đề
              và kết nối học viên với gia sư,
              giáo viên phù hợp.
            </p>
          </div>

          <div className="footer-column" id="tim-gia-su">
            <h3>Khám phá</h3>
            <a href="#trang-chu">Trang chủ</a>
            <a href="#de-on-tap">Đề ôn tập</a>
            <a href="#phong-thi">Phòng thi</a>
            <a href="#tim-gia-su">Tìm gia sư</a>
          </div>

          <div className="footer-column">
            <h3>Môn học</h3>
            {subjects.map((subject) => (
              <a href="#de-on-tap" key={subject.id}>
                {subject.name}
              </a>
            ))}
          </div>

          <div className="footer-column">
            <h3>Liên hệ</h3>
            <p>Email: Đang cập nhật</p>
            <p>Điện thoại: Đang cập nhật</p>
            <p>Địa chỉ: Đang cập nhật</p>
          </div>
        </div>

        <div className="footer-bottom">
          <p>© 2026 H-STUDY. All rights reserved.</p>
          <p>Study in order to grow.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;