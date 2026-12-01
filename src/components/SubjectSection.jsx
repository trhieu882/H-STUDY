import React from "react";
import { useSubjectCatalog } from "../context/useSubjectCatalog";

function SubjectSection() {
  const { subjects } = useSubjectCatalog();

  return (
    <section className="subjects section-padding">
      <div className="container">
        <div className="section-heading">
          <div>
            <span className="section-label">EXPLORE SUBJECTS</span>
            <h2>Khám phá môn học</h2>
            <p>
              Lựa chọn môn học phù hợp với mục tiêu của bạn.
            </p>
          </div>

          <a href="#de-on-tap" className="view-all">
            Xem tất cả →
          </a>
        </div>

        <div className="subject-grid">
          {subjects.map((subject) => (
            <a
              href="#de-on-tap"
              className={`subject-card ${subject.color}`}
              key={subject.id}
            >
              <div className="subject-icon">
                {subject.icon}
              </div>

              <h3>{subject.name}</h3>

              <p>{subject.description}</p>

              <span className="subject-arrow">→</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

export default SubjectSection;