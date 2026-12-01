import {
  Routes,
  Route
} from "react-router-dom";

import MainLayout from "./layouts/MainLayout";

import HomePage from "./pages/HomePage";
import ExamPage from "./pages/ExamPage";
import ExamRoomPage from "./pages/ExamRoomPage";
import TutorPage from "./pages/TutorPage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import PracticeMaterialDetailPage from "./pages/PracticeMaterialDetailPage";
import AdminPracticeMaterialsPage from "./pages/AdminPracticeMaterialsPage";
import CartPage from "./pages/CartPage";
import PurchasedMaterialsPage from "./pages/PurchasedMaterialsPage";
import RequireAdmin from "./components/RequireAdmin";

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

        <Route
          path="/dang-nhap"
          element={<LoginPage />}
        />

        <Route
          path="/dang-ky"
          element={<RegisterPage />}
        />

        <Route
          path="/de-on-tap/:id"
          element={<PracticeMaterialDetailPage />}
        />

        <Route
          path="/gio-hang"
          element={<CartPage />}
        />

        <Route
          path="/de-da-mua"
          element={<PurchasedMaterialsPage />}
        />

        <Route
          path="/admin/de-on-tap"
          element={
            <RequireAdmin>
              <AdminPracticeMaterialsPage />
            </RequireAdmin>
          }
        />

      </Routes>
    </MainLayout>
  );
}

export default App;