import React, { useState } from "react";

const subjects = [
  "Tất cả",
  "Toán Học",
  "Vật Lý",
  "Hóa Học",
  "Tiếng Anh",
];

const exams = [
  {
    id: 1,
    title: "Đề ôn thi THPT Quốc Gia môn Toán",
    subject: "Toán Học",
    type: "THPTQG",
    questions: 40,
    duration: 90,
    level: "Nâng cao",
  },
  {
    id: 2,
    title: "Đề ôn thi THPT Quốc Gia môn Vật Lý",
    subject: "Vật Lý",
    type: "THPTQG",
    questions: 40,
    duration: 50,
    level: "Trung bình",
  },
  {
    id: 3,
    title: "Bộ đề luyện tập Hóa Học",
    subject: "Hóa Học",
    type: "Đề luyện",
    questions: 30,
    duration: 45,
    level: "Trung bình",
  },
  {
    id: 4,
    title: "Bài luyện tập Tiếng Anh",
    subject: "Tiếng Anh",
    type: "Đề luyện",
    questions: 50,
    duration: 60,
    level: "Nâng cao",
  },
];

function ExamPage() {
  const [selectedSubject, setSelectedSubject] =
    useState("Tất cả");

  const [search, setSearch] = useState("");

  const filteredExams = exams.filter((exam) => {
    const matchSubject =
      selectedSubject === "Tất cả" ||
      exam.subject === selectedSubject;

    const matchSearch = exam.title
      .toLowerCase()
      .includes(search.toLowerCase());

    return matchSubject && matchSearch;
  });

  return (
    <div className="inner-page">
      <div className="container">

        <div className="page-heading">
          <span className="section-label">H-STUDY EXAM LIBRARY</span>
          <h1>Kho đề ôn tập</h1>
          <p>
            Tổng hợp các bộ đề ôn luyện giúp bạn
            củng cố kiến thức và chuẩn bị cho kỳ thi.
          </p>
        </div>

        <div className="exam-toolbar">

          <input
            type="text"
            placeholder="Tìm kiếm đề thi..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <select
            value={selectedSubject}
            onChange={(e) => setSelectedSubject(e.target.value)}
          >
            {subjects.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </select>

        </div>

        <h2 className="content-title">
          Danh sách đề thi
        </h2>

        <div className="exam-list">

          {filteredExams.map((exam) => (
            <div className="exam-list-card" key={exam.id}>

              <div className="exam-list-icon">📝</div>

              <div className="exam-list-info">
                <span className="exam-tag">
                  {exam.type}
                </span>

                <h3>{exam.title}</h3>

                <p>
                  {exam.subject} · {exam.questions} câu hỏi
                  · {exam.duration} phút · {exam.level}
                </p>
              </div>

              <button
                className="btn-primary"
                onClick={() =>
                  alert("Chức năng xem đề sẽ được phát triển sau!")
                }
              >
                Xem đề →
              </button>

            </div>
          ))}

          {filteredExams.length === 0 && (
            <p className="empty-message">
              Không tìm thấy đề thi phù hợp.
            </p>
          )}

        </div>
      </div>
    </div>
  );
}

export default ExamPage;