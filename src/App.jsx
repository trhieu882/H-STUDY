import React from "react";
import {
  Routes,
  Route
} from "react-router-dom";

import MainLayout from "./layouts/MainLayout";

import HomePage from "./pages/HomePage";
import ExamPage from "./pages/ExamPage";
import ExamRoomPage from "./pages/ExamRoomPage";
import TutorPage from "./pages/TutorPage";

import "./App.css";

function App() {
  return (
    <MainLayout>
      <Routes>

        <Route
          path="/"
          element={<HomePage />}
        />

        <Route
          path="/de-on-tap"
          element={<ExamPage />}
        />

        <Route
          path="/phong-thi"
          element={<ExamRoomPage />}
        />

        <Route
          path="/tim-gia-su"
          element={<TutorPage />}
        />

      </Routes>
    </MainLayout>
  );
}

export default App;