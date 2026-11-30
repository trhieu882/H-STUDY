import React from "react";

const examCategories = [
  {
    id: 1,
    title: "Đề Ôn Thi THPTQG",
    description:
      "Tổng hợp đề thi ôn luyện theo cấu trúc kỳ thi tốt nghiệp THPT.",
    icon: "🎓",
    tag: "THPT QUỐC GIA",
    color: "exam-blue",
    link: "#phong-thi",
  },
  {
    id: 2,
    title: "Đề Luyện",
    description:
      "Luyện tập kiến thức và củng cố kỹ năng qua các bộ đề.",
    icon: "📝",
    tag: "PRACTICE TEST",
    color: "exam-purple",
    link: "#phong-thi",
  },
];

function ExamSection() {
  return (
    <section className="exam-section section-padding" id="phong-thi">
      <div className="container" id="de-on-tap">
        <div className="section-heading">
          <div>
            <span className="section-label">TEST YOUR KNOWLEDGE</span>

            <h2>Kho đề ôn tập</h2>

            <p>
              Chủ động luyện tập, tự tin chinh phục mọi kỳ thi.
            </p>
          </div>
        </div>

        <div className="exam-grid">
          {examCategories.map((exam) => (
            <div
              className={`exam-card ${exam.color}`}
              key={exam.id}
            >
              <div className="exam-card-top">
                <span className="exam-tag">{exam.tag}</span>
                <span className="exam-icon">{exam.icon}</span>
              </div>

              <h3>{exam.title}</h3>

              <p>{exam.description}</p>

              <a href={exam.link} className="exam-link">
                Khám phá ngay <span>→</span>
              </a>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default ExamSection;