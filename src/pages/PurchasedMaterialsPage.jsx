import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { useAuth } from "../context/useAuth";
import { apiRequest } from "../services/apiClient";

function PurchasedMaterialsPage() {
  const { user, status, sessionError } = useAuth();
  const [purchaseState, setPurchaseState] = useState({
    userId: null,
    materials: [],
    errorMessage: "",
  });

  useEffect(() => {
    if (status !== "authenticated" || !user?.id) {
      return undefined;
    }

    let active = true;
    apiRequest("/practice-materials/purchased")
      .then((materials) => {
        if (active) {
          setPurchaseState({
            userId: user.id,
            materials,
            errorMessage: "",
          });
        }
      })
      .catch((error) => {
        if (active) {
          setPurchaseState({
            userId: user.id,
            materials: [],
            errorMessage:
              error instanceof Error
                ? error.message
                : "Không thể tải danh sách đề đã mua.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [status, user?.id]);

  if (status === "loading") {
    return <div className="auth-loading">Đang kiểm tra phiên đăng nhập...</div>;
  }

  if (status === "error") {
    return (
      <div className="inner-page">
        <div className="container">
          <p className="auth-error" role="alert">
            {sessionError || "Không thể kiểm tra phiên đăng nhập."}
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="inner-page">
        <div className="container">
          <div className="page-heading">
            <span className="section-label">YOUR LIBRARY</span>
            <h1>Đề đã mua</h1>
            <p>Đăng nhập để xem các đề đã được cấp quyền tải.</p>
          </div>
          <Link
            className="btn-primary"
            to="/dang-nhap"
            state={{ from: "/de-da-mua" }}
          >
            Đăng nhập
          </Link>
        </div>
      </div>
    );
  }

  const isLoading = purchaseState.userId !== user.id;
  const materials =
    purchaseState.userId === user.id ? purchaseState.materials : [];

  return (
    <div className="inner-page">
      <div className="container">
        <div className="page-heading">
          <span className="section-label">YOUR LIBRARY</span>
          <h1>Đề đã mua</h1>
          <p>Danh sách đề trả phí bạn đã được cấp quyền tải.</p>
        </div>

        {isLoading ? (
          <p className="empty-message" role="status">
            Đang tải danh sách đề...
          </p>
        ) : purchaseState.errorMessage ? (
          <p className="auth-error" role="alert">
            {purchaseState.errorMessage}
          </p>
        ) : materials.length === 0 ? (
          <div className="cart-empty">
            <p>Bạn chưa có đề nào được mua.</p>
            <Link className="btn-primary" to="/de-on-tap">
              Khám phá kho đề
            </Link>
          </div>
        ) : (
          <div className="practice-material-grid">
            {materials.map((material) => (
              <article className="practice-material-card" key={material.id}>
                <div className="exam-list-icon">📚</div>
                <div className="exam-list-info">
                  <span className="exam-tag material-tag-paid">ĐÃ MUA</span>
                  <h3>{material.title}</h3>
                  <p>{material.subject}</p>
                </div>
                <div className="practice-material-actions">
                  <Link
                    className="btn-secondary"
                    to={`/de-on-tap/${material.id}`}
                  >
                    Xem đề
                  </Link>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default PurchasedMaterialsPage;
