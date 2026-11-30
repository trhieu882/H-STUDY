import React, { useState } from "react";

const tutors = [
  {
    id: 1,
    name: "Gia sư Toán học",
    subject: "Toán Học",
    experience: "3 năm kinh nghiệm",
    icon: "📐",
  },
  {
    id: 2,
    name: "Gia sư Vật Lý",
    subject: "Vật Lý",
    experience: "5 năm kinh nghiệm",
    icon: "⚛️",
  },
  {
    id: 3,
    name: "Gia sư Hóa Học",
    subject: "Hóa Học",
    experience: "4 năm kinh nghiệm",
    icon: "🧪",
  },
  {
    id: 4,
    name: "Gia sư Tiếng Anh",
    subject: "Tiếng Anh",
    experience: "3 năm kinh nghiệm",
    icon: "🌍",
  },
];

function TutorPage() {
  const [subject, setSubject] = useState("Tất cả");

  const filteredTutors = tutors.filter(
    (tutor) =>
      subject === "Tất cả" || tutor.subject === subject
  );

  return (
    <div className="inner-page">
      <div className="container">

        <div className="page-heading">
          <span className="section-label">
            FIND YOUR TUTOR
          </span>

          <h1>Tìm gia sư phù hợp</h1>

          <p>
            Kết nối với giáo viên và gia sư phù hợp
            với nhu cầu học tập của bạn.
          </p>
        </div>

        <div className="tutor-filter">
          <label htmlFor="tutor-subject">
            Lựa chọn môn học:
          </label>

          <select
            id="tutor-subject"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          >
            <option>Tất cả</option>
            <option>Toán Học</option>
            <option>Vật Lý</option>
            <option>Hóa Học</option>
            <option>Tiếng Anh</option>
          </select>
        </div>

        <div className="tutor-grid">

          {filteredTutors.map((tutor) => (
            <div className="tutor-card" key={tutor.id}>

              <div className="tutor-avatar">
                {tutor.icon}
              </div>

              <h3>{tutor.name}</h3>

              <p>{tutor.subject}</p>

              <span>{tutor.experience}</span>

              <button
                className="btn-primary"
                onClick={() =>
                  alert("Chức năng xem hồ sơ gia sư sẽ được phát triển sau!")
                }
              >
                Xem thông tin
              </button>

            </div>
          ))}

        </div>
      </div>
    </div>
  );
}

export default TutorPage;