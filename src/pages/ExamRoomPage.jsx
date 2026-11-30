import React from "react";

const rooms = [
  {
    id: 1,
    name: "Phòng luyện thi Toán",
    subject: "Toán Học",
    duration: "90 phút",
    questions: 40,
    status: "Sẵn sàng",
  },
  {
    id: 2,
    name: "Phòng luyện thi Vật Lý",
    subject: "Vật Lý",
    duration: "50 phút",
    questions: 40,
    status: "Sẵn sàng",
  },
  {
    id: 3,
    name: "Phòng luyện thi Hóa Học",
    subject: "Hóa Học",
    duration: "45 phút",
    questions: 30,
    status: "Sẵn sàng",
  },
];

function ExamRoomPage() {
  return (
    <div className="inner-page">
      <div className="container">

        <div className="page-heading">
          <span className="section-label">
            H-STUDY EXAM ROOM
          </span>

          <h1>Phòng thi trực tuyến</h1>

          <p>
            Lựa chọn phòng thi và bắt đầu kiểm tra
            kiến thức của bạn.
          </p>
        </div>

        <div className="room-banner">
          <div>
            <h2>Sẵn sàng chinh phục kỳ thi?</h2>
            <p>
              Luyện tập thường xuyên để nâng cao kết quả học tập.
            </p>
          </div>
          <span>🎓</span>
        </div>

        <h2 className="content-title">
          Danh sách phòng thi
        </h2>

        <div className="exam-grid">

          {rooms.map((room) => (
            <div className="exam-card room-card" key={room.id}>

              <div className="exam-card-top">
                <span className="exam-tag">
                  {room.status}
                </span>

                <span className="exam-icon">📚</span>
              </div>

              <h3>{room.name}</h3>

              <p>
                Môn học: {room.subject}
              </p>

              <p>
                Số câu: {room.questions} ·
                Thời gian: {room.duration}
              </p>

              <button
                className="btn-primary"
                onClick={() =>
                  alert("Phòng thi sẽ được phát triển ở giai đoạn tiếp theo!")
                }
              >
                Vào phòng thi →
              </button>

            </div>
          ))}

        </div>
      </div>
    </div>
  );
}

export default ExamRoomPage;