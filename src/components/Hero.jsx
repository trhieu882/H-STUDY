import React from "react";
import { useSubjectCatalog } from "../context/useSubjectCatalog";

function Hero() {
  const { subjects } = useSubjectCatalog();

  return (
    <section className="hero" id="trang-chu">
      <div className="container hero-content">
        <div className="hero-text">
          <span className="hero-label">
            WELCOME TO H-STUDY
          </span>

          <h1>
            Study in order
            <br />
            to <span>grow.</span>
          </h1>

          <p>
            Nơi để luyện đề, ôn thi, tìm gia sư
            và giáo viên phù hợp.
            Đồng hành cùng bạn trên hành trình chinh phục tri thức.
          </p>

          <a href="#phong-thi" className="btn-primary">
            Khám phá phòng luyện đề
            <span> → </span>
          </a>

          <div className="hero-stats">
            <div>
              <strong>{subjects.length}+</strong>
              <span>Môn học</span>
            </div>

            <div>
              <strong>24/7</strong>
              <span>Học tập</span>
            </div>

            <div>
              <strong>100%</strong>
              <span>Chủ động</span>
            </div>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-circle"></div>

          <div className="hero-card">
            <div className="book-icon">📚</div>

            <h3>Knowledge is power</h3>

            <p>Learn today, lead tomorrow.</p>

            <div className="learning-progress">
              <span></span>
            </div>

            <div className="hero-card-bottom">
              <span>Learning journey</span>
              <strong>100%</strong>
            </div>
          </div>

          <div className="floating-icon icon-one">✏️</div>
          <div className="floating-icon icon-two">🎓</div>
          <div className="floating-icon icon-three">📖</div>
        </div>
      </div>
    </section>
  );
}

export default Hero;