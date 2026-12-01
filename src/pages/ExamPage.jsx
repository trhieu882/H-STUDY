import React, { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { useSubjectCatalog } from "../context/useSubjectCatalog";
import { apiRequest } from "../services/apiClient";

const MATERIALS_PER_PAGE = 12;

function ExamPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedClassId = searchParams.get("classId") || "all";
  const selectedSubject = searchParams.get("subject") || "Tất cả";
  const [search, setSearch] = useState("");
  const [selectedPriceType, setSelectedPriceType] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);
  const [uploadedMaterials, setUploadedMaterials] = useState([]);
  const [isLoadingMaterials, setIsLoadingMaterials] = useState(true);
  const [materialsReloadKey, setMaterialsReloadKey] = useState(0);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [buyingMaterialId, setBuyingMaterialId] = useState(null);
  const [purchaseState, setPurchaseState] = useState({
    userId: null,
    materials: [],
    errorMessage: "",
  });
  const { user, status } = useAuth();
  const {
    subjects: subjectCatalog,
    error: subjectError,
    classes,
    classError,
  } =
    useSubjectCatalog();

  useEffect(() => {
    let active = true;

    apiRequest("/practice-materials")
      .then((materials) => {
        if (active) {
          setUploadedMaterials(materials);
        }
      })
      .catch((error) => {
        if (active) {
          setLoadError(
            error instanceof Error
              ? error.message
              : "Không thể tải các đề đã xuất bản.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoadingMaterials(false);
        }
      });

    return () => {
      active = false;
    };
  }, [materialsReloadKey]);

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
                : "Không thể kiểm tra các đề đã mua.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [status, user?.id]);

  const selectedClass = classes.find(
    (schoolClass) => schoolClass.id === selectedClassId,
  );
  const subjects = selectedClass
    ? selectedClass.subjects.map((subject) => subject.name)
    : subjectCatalog.map((subject) => subject.name);
  const filteredMaterials = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase("vi");
    const matchingMaterials = uploadedMaterials.filter((material) => {
      if (!subjectCatalog.some((subject) => subject.name === material.subject)) {
        return false;
      }
      if (selectedClassId !== "all" && material.classId !== selectedClassId) {
        return false;
      }
      if (
        selectedSubject !== "Tất cả" &&
        material.subject !== selectedSubject
      ) {
        return false;
      }
      if (
        selectedPriceType !== "all" &&
        material.priceType !== selectedPriceType
      ) {
        return false;
      }
      const searchableText =
        `${material.title} ${material.subject} ${material.schoolClass?.name || ""}`
          .toLocaleLowerCase("vi");
      return !normalizedSearch || searchableText.includes(normalizedSearch);
    });

    return matchingMaterials.sort((left, right) => {
      if (sortOrder === "oldest") {
        return new Date(left.createdAt) - new Date(right.createdAt);
      }
      if (sortOrder === "title") {
        return left.title.localeCompare(right.title, "vi");
      }
      if (sortOrder === "price-low") {
        return Number(left.priceVnd || 0) - Number(right.priceVnd || 0);
      }
      if (sortOrder === "price-high") {
        return Number(right.priceVnd || 0) - Number(left.priceVnd || 0);
      }
      return new Date(right.createdAt) - new Date(left.createdAt);
    });
  }, [
    uploadedMaterials,
    selectedClassId,
    selectedSubject,
    selectedPriceType,
    search,
    sortOrder,
    subjectCatalog,
  ]);
  const pageCount = Math.ceil(filteredMaterials.length / MATERIALS_PER_PAGE);
  const visiblePage = Math.min(currentPage, Math.max(pageCount, 1));
  const visibleMaterials = filteredMaterials.slice(
    (visiblePage - 1) * MATERIALS_PER_PAGE,
    visiblePage * MATERIALS_PER_PAGE,
  );
  const purchasedIds = new Set(
    purchaseState.userId === user?.id
      ? purchaseState.materials.map((material) => material.id)
      : [],
  );
  const purchaseError =
    purchaseState.userId === user?.id ? purchaseState.errorMessage : "";
  const purchaseListReady =
    status === "anonymous" ||
    (status === "authenticated" && purchaseState.userId === user?.id);

  function handleRetryLoadMaterials() {
    setLoadError("");
    setIsLoadingMaterials(true);
    setMaterialsReloadKey((key) => key + 1);
  }

  function updateClassFilter(nextClassId) {
    setCurrentPage(1);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (nextClassId === "all") {
        next.delete("classId");
      } else {
        next.set("classId", nextClassId);
      }
      next.delete("subject");
      return next;
    });
  }

  function updateSubjectFilter(nextSubject) {
    setCurrentPage(1);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (nextSubject === "Tất cả") {
        next.delete("subject");
      } else {
        next.set("subject", nextSubject);
      }
      return next;
    });
  }

  async function handleBuyNow(material) {
    if (!user) {
      navigate("/dang-nhap", {
        state: {
          from: "/gio-hang",
          pendingMaterialId: material.id,
        },
      });
      return;
    }

    setActionError("");
    setBuyingMaterialId(material.id);
    try {
      await apiRequest("/cart/items", {
        method: "POST",
        body: JSON.stringify({ practiceMaterialId: material.id }),
      });
      navigate("/gio-hang");
    } catch (error) {
      setActionError(
        error instanceof Error ? error.message : "Không thể thêm đề vào giỏ.",
      );
    } finally {
      setBuyingMaterialId(null);
    }
  }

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
          {user?.role === "ADMIN" && (
            <Link className="btn-secondary admin-page-link" to="/admin/de-on-tap">
              Quản lý đề
            </Link>
          )}
        </div>

        <div className="exam-toolbar">

          <input
            type="text"
            placeholder="Tìm kiếm đề thi..."
            value={search}
            aria-label="Tìm theo tên đề, môn học hoặc lớp"
            onChange={(event) => {
              setSearch(event.target.value);
              setCurrentPage(1);
            }}
          />

          <select
            aria-label="Lọc theo lớp"
            value={selectedClassId}
            onChange={(event) => updateClassFilter(event.target.value)}
          >
            <option value="all">Tất cả lớp</option>
            {classes.map((schoolClass) => (
              <option key={schoolClass.id} value={schoolClass.id}>
                {schoolClass.name}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo môn học"
            value={selectedSubject}
            onChange={(event) => updateSubjectFilter(event.target.value)}
          >
            <option value="Tất cả">Tất cả môn</option>
            {subjects.map((subject) => (
              <option key={subject} value={subject}>
                {subject}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo giá"
            value={selectedPriceType}
            onChange={(event) => {
              setSelectedPriceType(event.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="all">Miễn phí và trả phí</option>
            <option value="FREE">Miễn phí</option>
            <option value="PAID">Trả phí</option>
          </select>

          <select
            aria-label="Sắp xếp đề"
            value={sortOrder}
            onChange={(event) => {
              setSortOrder(event.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="newest">Mới nhất</option>
            <option value="oldest">Cũ nhất</option>
            <option value="title">Tên A-Z</option>
            <option value="price-low">Giá thấp đến cao</option>
            <option value="price-high">Giá cao đến thấp</option>
          </select>

        </div>

        <h2 className="content-title">
          Danh sách đề thi
        </h2>

        {subjectError && (
          <p className="auth-error" role="alert">
            Không thể tải danh mục môn học: {subjectError}
          </p>
        )}
        {classError && (
          <p className="auth-error" role="alert">
            Không thể tải danh sách lớp học: {classError}
          </p>
        )}
        {actionError && (
          <p className="auth-error" role="alert">
            {actionError}
          </p>
        )}
        {purchaseError && (
          <p className="auth-error" role="alert">
            Không thể kiểm tra đề đã mua: {purchaseError}
          </p>
        )}

        <div className="practice-material-grid">

          {isLoadingMaterials ? (
            <div className="exam-list-state">
              <p className="empty-message" role="status">
                Đang tải danh sách đề ôn tập...
              </p>
            </div>
          ) : loadError ? (
            <div className="exam-list-state" role="alert">
              <p className="auth-error">
                Không thể tải đề từ máy chủ: {loadError}
              </p>
              <button
                className="btn-secondary"
                type="button"
                onClick={handleRetryLoadMaterials}
              >
                Thử tải lại
              </button>
            </div>
          ) : visibleMaterials.map((material) => (
            <article className="practice-material-card" key={material.id}>
              <div className="exam-list-icon">📝</div>
              <div className="exam-list-info">
                <span
                  className={`exam-tag ${
                    material.priceType === "PAID" ? "material-tag-paid" : ""
                  }`}
                >
                  {material.priceType === "PAID" ? "TRẢ PHÍ" : "MIỄN PHÍ"}
                </span>
                <h3>{material.title}</h3>
                <p>
                  {material.schoolClass?.name &&
                    `${material.schoolClass.name} · `}
                  {material.subject}
                  {material.priceType === "PAID" &&
                    ` · ${Number(material.priceVnd).toLocaleString("vi-VN")} ₫`}
                </p>
              </div>
              <div className="practice-material-actions">
                <Link
                  className="btn-secondary"
                  to={`/de-on-tap/${material.id}`}
                >
                  Xem đề
                </Link>
                {material.priceType === "PAID" &&
                  !purchasedIds.has(material.id) &&
                  purchaseListReady &&
                  !purchaseError && (
                  <button
                    className="btn-primary"
                    type="button"
                    onClick={() => handleBuyNow(material)}
                    disabled={buyingMaterialId !== null}
                  >
                    {buyingMaterialId === material.id
                      ? "Đang thêm..."
                      : "Mua ngay"}
                  </button>
                )}
              </div>
            </article>
          ))}

          {!isLoadingMaterials &&
            !loadError &&
            filteredMaterials.length === 0 && (
              <div className="exam-list-state">
                <p className="empty-message">
                  {uploadedMaterials.length === 0
                    ? "Hiện chưa có đề ôn tập nào được xuất bản."
                    : "Không tìm thấy đề phù hợp với tiêu chí hiện tại."}
                </p>
                {(search.trim() ||
                  selectedSubject !== "Tất cả" ||
                  selectedClassId !== "all" ||
                  selectedPriceType !== "all") && (
                  <button
                    className="btn-secondary"
                    type="button"
                    onClick={() => {
                      setSearch("");
                      setSelectedPriceType("all");
                      setSortOrder("newest");
                      setCurrentPage(1);
                      setSearchParams({});
                    }}
                  >
                    Xóa bộ lọc
                  </button>
                )}
              </div>
            )}

        </div>
        {pageCount > 1 && (
          <nav className="exam-pagination" aria-label="Phân trang danh sách đề">
            <span>
              Trang {visiblePage}/{pageCount} · {filteredMaterials.length} đề
            </span>
            <div>
              <button
                className="btn-secondary"
                type="button"
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                disabled={visiblePage === 1}
              >
                Trước
              </button>
              <button
                className="btn-secondary"
                type="button"
                onClick={() =>
                  setCurrentPage((page) => Math.min(pageCount, page + 1))
                }
                disabled={visiblePage === pageCount}
              >
                Sau
              </button>
            </div>
          </nav>
        )}
      </div>
    </div>
  );
}

export default ExamPage;