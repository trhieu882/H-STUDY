import React, { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { useAuth } from "../context/useAuth";
import { apiRequest, downloadFile } from "../services/apiClient";
import PracticeMaterialViewer from "../components/PracticeMaterialViewer";

function PracticeMaterialDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [detail, setDetail] = useState({
    id: null,
    material: null,
    isLoading: true,
    errorMessage: "",
  });
  const [actionErrorMessage, setActionErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [isWorking, setIsWorking] = useState(false);
  const [downloadAccess, setDownloadAccess] = useState({
    materialId: null,
    userId: null,
    canDownload: false,
    errorMessage: "",
  });

  const isLoading = detail.id !== id || detail.isLoading;
  const material = detail.id === id ? detail.material : null;
  const errorMessage =
    actionErrorMessage ||
    (detail.id === id ? detail.errorMessage : "");
  useEffect(() => {
    let active = true;

    apiRequest(`/practice-materials/${id}`)
      .then((result) => {
        if (active) {
          setDetail({
            id,
            material: result,
            isLoading: false,
            errorMessage: "",
          });
        }
      })
      .catch((error) => {
        if (active) {
          setDetail({
            id,
            material: null,
            isLoading: false,
            errorMessage:
              error instanceof Error
                ? error.message
                : "Không thể tải thông tin đề.",
          });
        }
      })

    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    if (!id || !user?.id) {
      return undefined;
    }

    let active = true;
    apiRequest(`/practice-materials/${id}/access`)
      .then((result) => {
        if (active) {
          setDownloadAccess({
            materialId: id,
            userId: user.id,
            canDownload: result.canDownload,
            errorMessage: "",
          });
        }
      })
      .catch((error) => {
        if (active) {
          setDownloadAccess({
            materialId: id,
            userId: user.id,
            canDownload: false,
            errorMessage:
              error instanceof Error ? error.message : "Không thể kiểm tra quyền tải file.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [id, user?.id]);

  async function handleDownload() {
    if (!material) {
      return;
    }

    setActionErrorMessage("");
    setIsWorking(true);
    try {
      await downloadFile(
        `/practice-materials/${material.id}/file`,
        material.storedFile.originalName,
      );
    } catch (error) {
      setActionErrorMessage(
        error instanceof Error ? error.message : "Không thể tải file.",
      );
    } finally {
      setIsWorking(false);
    }
  }

  async function handleAddToCart() {
    if (!user) {
      navigate("/dang-nhap", {
        state: {
          from: "/gio-hang",
          pendingMaterialId: material.id,
        },
      });
      return;
    }

    setActionErrorMessage("");
    setNotice("");
    setIsWorking(true);
    try {
      await apiRequest("/cart/items", {
        method: "POST",
        body: JSON.stringify({ practiceMaterialId: material.id }),
      });
      navigate("/gio-hang");
    } catch (error) {
      setActionErrorMessage(
        error instanceof Error ? error.message : "Không thể thêm vào giỏ hàng.",
      );
    } finally {
      setIsWorking(false);
    }
  }

  if (isLoading) {
    return <div className="auth-loading">Đang tải thông tin đề...</div>;
  }

  if (!material) {
    return (
      <div className="inner-page">
        <div className="container">
          <p className="auth-error" role="alert">
            {errorMessage || "Không tìm thấy đề."}
          </p>
          <Link className="btn-primary" to="/de-on-tap">
            Quay lại kho đề
          </Link>
        </div>
      </div>
    );
  }

  const isPaid = material.priceType === "PAID";
  const canDownload =
    !isPaid ||
    user?.role === "ADMIN" ||
    (downloadAccess.materialId === material.id &&
      downloadAccess.userId === user?.id &&
      downloadAccess.canDownload);
  const isCheckingDownloadAccess =
    isPaid &&
    Boolean(user?.id) &&
    !(
      downloadAccess.materialId === material.id &&
      downloadAccess.userId === user.id
    );
  return (
    <div className="inner-page">
      <div className="container">
        <div className="page-heading">
          <span className="section-label">PRACTICE MATERIAL</span>
          <h1>{material.title}</h1>
          <p>{material.description || "Đề ôn tập dạng file PDF/DOCX."}</p>
        </div>

        <article className="material-detail-card">
          <span className={`exam-tag ${isPaid ? "material-tag-paid" : ""}`}>
            {isPaid ? "TRẢ PHÍ" : "MIỄN PHÍ"}
          </span>
          <p>
            <strong>Môn học:</strong> {material.subject}
          </p>
          <p>
            <strong>Giá:</strong>{" "}
            {isPaid
              ? `${Number(material.priceVnd).toLocaleString("vi-VN")} ₫`
              : "Miễn phí"}
          </p>

          {errorMessage && (
            <p className="auth-error" role="alert">
              {errorMessage}
            </p>
          )}
          {notice && (
            <p className="auth-success" role="status">
              {notice}
            </p>
          )}
          {isPaid && downloadAccess.errorMessage && (
            <p className="auth-hint" role="status">
              {downloadAccess.errorMessage}
            </p>
          )}

          <div className="material-actions">
            {canDownload && (
              <button
                className="btn-secondary"
                type="button"
                onClick={handleDownload}
                disabled={isWorking}
              >
                {isWorking ? "Đang tải..." : "Tải file đề"}
              </button>
            )}

            {isCheckingDownloadAccess && (
              <button className="btn-secondary" type="button" disabled>
                Đang kiểm tra quyền tải...
              </button>
            )}

            {isPaid && !canDownload && (
              <button
                className="btn-primary"
                type="button"
                onClick={handleAddToCart}
                disabled={isWorking}
              >
                {isWorking ? "Đang xử lý..." : "Mua ngay"}
              </button>
            )}
          </div>
          {isPaid ? (
            <p className="auth-hint material-payment-note">
              Đề trả phí có thể xem trực tiếp. File tải xuống chỉ khả dụng sau
              khi Admin xác nhận giao dịch và cấp quyền; thanh toán trực tuyến
              chưa được tích hợp.
            </p>
          ) : null}
        </article>
        <PracticeMaterialViewer
          key={material.id}
          materialId={material.id}
          mimeType={material.storedFile.mimeType}
          title={material.title}
        />
      </div>
    </div>
  );
}

export default PracticeMaterialDetailPage;
