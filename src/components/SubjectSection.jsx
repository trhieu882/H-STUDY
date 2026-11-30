import React from "react";

const subjects = [
  {
    id: 1,
    name: "Toán Học",
    icon: "📐",
    description: "Chinh phục tư duy logic",
    color: "subject-blue",
  },
  {
    id: 2,
    name: "Vật Lý",
    icon: "⚛️",
    description: "Khám phá thế giới tự nhiên",
    color: "subject-purple",
  },
  {
    id: 3,
    name: "Hóa Học",
    icon: "🧪",
    description: "Khám phá phản ứng hóa học",
    color: "subject-orange",
  },
  {
    id: 4,
    name: "Tiếng Anh",
    icon: "🌍",
    description: "Phát triển kỹ năng ngoại ngữ",
    color: "subject-green",
  },
];

function SubjectSection() {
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