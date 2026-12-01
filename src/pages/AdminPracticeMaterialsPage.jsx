import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { useSubjectCatalog } from "../context/useSubjectCatalog";
import { apiRequest } from "../services/apiClient";

function normalizeSearchValue(value) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .trim()
    .toLowerCase();
}

function AdminPracticeMaterialsPage() {
  const [materials, setMaterials] = useState([]);
  const [users, setUsers] = useState([]);
  const [grantsByMaterialId, setGrantsByMaterialId] = useState({});
  const [userSearchByMaterial, setUserSearchByMaterial] = useState({});
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState("");
  const [classId, setClassId] = useState("");
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newClassName, setNewClassName] = useState("");
  const [description, setDescription] = useState("");
  const [priceType, setPriceType] = useState("FREE");
  const [priceVnd, setPriceVnd] = useState("");
  const [file, setFile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [deletingMaterialId, setDeletingMaterialId] = useState(null);
  const [isAddingSubject, setIsAddingSubject] = useState(false);
  const [accessActionMaterialId, setAccessActionMaterialId] = useState(null);
  const [deletingSubjectId, setDeletingSubjectId] = useState(null);
  const [isAddingClass, setIsAddingClass] = useState(false);
  const [deletingClassId, setDeletingClassId] = useState(null);
  const [classSubjectAction, setClassSubjectAction] = useState("");
  const [assigningMaterialId, setAssigningMaterialId] = useState(null);
  const {
    subjects: subjectCatalog,
    addSubject,
    deleteSubject: removeSubject,
    error: subjectCatalogError,
    classes,
    classError,
    addClass,
    deleteClass: removeClass,
    assignSubject,
    unassignSubject,
  } = useSubjectCatalog();
  const availableSubjects = useMemo(
    () =>
      subjectCatalog
        .filter((availableSubject) =>
          classes.some((schoolClass) =>
            schoolClass.id === classId &&
            schoolClass.subjects.some(
              (classSubject) => classSubject.id === availableSubject.id,
            ),
          ),
        )
        .map((availableSubject) => availableSubject.name),
    [subjectCatalog, classes, classId],
  );

  const loadData = useCallback(async () => {
    const [availableMaterials, availableUsers] = await Promise.all([
      apiRequest("/practice-materials"),
      apiRequest("/users"),
    ]);
    const paidMaterials = availableMaterials.filter(
      (material) => material.priceType === "PAID",
    );
    const grantEntries = await Promise.all(
      paidMaterials.map(async (material) => [
        material.id,
        await apiRequest(`/admin/practice-materials/${material.id}/grants`),
      ]),
    );
    setMaterials(availableMaterials);
    setUsers(availableUsers);
    setGrantsByMaterialId(Object.fromEntries(grantEntries));
  }, []);

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(() => loadData())
      .catch((error) => {
        if (active) {
          setErrorMessage(
            error instanceof Error
              ? error.message
              : "Không thể tải dữ liệu quản lý đề.",
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [loadData]);

  async function handleUpload(event) {
    event.preventDefault();
    const form = event.currentTarget;
    setErrorMessage("");
    setNotice("");
    setIsSubmitting(true);

    try {
      const formData = new FormData();
      formData.set("title", title);
      formData.set("subject", subject);
      formData.set("classId", classId);
      formData.set("description", description);
      formData.set("priceType", priceType);
      if (priceType === "PAID") {
        formData.set("priceVnd", priceVnd);
      }
      if (file) {
        formData.set("file", file);
      }

      await apiRequest("/admin/practice-materials", {
        method: "POST",
        body: formData,
      });
      setTitle("");
      setSubject("");
      setClassId("");
      setDescription("");
      setPriceType("FREE");
      setPriceVnd("");
      setFile(null);
      form.reset();
      setNotice("Đã tải file lên kho riêng tư và xuất bản đề.");
      await loadData();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Không thể tải đề lên.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleAddSubject() {
    setErrorMessage("");
    setNotice("");
    setIsAddingSubject(true);
    try {
      const createdSubject = await addSubject(newSubjectName);
      setSubject(createdSubject.name);
      setNewSubjectName("");
      setNotice(`Đã thêm môn học "${createdSubject.name}".`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Không thể thêm môn học.",
      );
    } finally {
      setIsAddingSubject(false);
    }
  }

  async function handleDeleteSubject(subject) {
    if (
      !window.confirm(
        `Xóa môn "${subject.name}" khỏi danh mục? Môn đang được đề ôn tập sử dụng hoặc còn gán cho lớp sẽ không thể xóa.`,
      )
    ) {
      return;
    }

    setErrorMessage("");
    setNotice("");
    setDeletingSubjectId(subject.id);
    try {
      await removeSubject(subject.id);
      setSubject((current) => (current === subject.name ? "" : current));
      setNotice(`Đã xóa môn "${subject.name}".`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Không thể xóa môn học.",
      );
    } finally {
      setDeletingSubjectId(null);
    }
  }

  async function handleAddClass() {
    setErrorMessage("");
    setNotice("");
    setIsAddingClass(true);
    try {
      const schoolClass = await addClass(newClassName);
      setClassId(schoolClass.id);
      setSubject("");
      setNewClassName("");
      setNotice(`Đã thêm lớp "${schoolClass.name}". Hãy gán môn học cho lớp.`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Không thể thêm lớp học.",
      );
    } finally {
      setIsAddingClass(false);
    }
  }

  async function handleDeleteClass(schoolClass) {
    if (
      !window.confirm(
        `Xóa lớp "${schoolClass.name}"? Không thể xóa lớp đang có đề được gán.`,
      )
    ) {
      return;
    }

    setErrorMessage("");
    setNotice("");
    setDeletingClassId(schoolClass.id);
    try {
      await removeClass(schoolClass.id);
      if (classId === schoolClass.id) {
        setClassId("");
        setSubject("");
      }
      setNotice(`Đã xóa lớp "${schoolClass.name}".`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Không thể xóa lớp học.",
      );
    } finally {
      setDeletingClassId(null);
    }
  }

  async function handleToggleClassSubject(schoolClass, availableSubject) {
    const assigned = schoolClass.subjects.some(
      (item) => item.id === availableSubject.id,
    );
    const actionId = `${schoolClass.id}:${availableSubject.id}`;
    setErrorMessage("");
    setNotice("");
    setClassSubjectAction(actionId);
    try {
      if (assigned) {
        await unassignSubject(schoolClass.id, availableSubject);
      } else {
        await assignSubject(schoolClass.id, availableSubject);
      }
      setNotice(
        assigned
          ? `Đã gỡ môn "${availableSubject.name}" khỏi lớp "${schoolClass.name}".`
          : `Đã thêm môn "${availableSubject.name}" vào lớp "${schoolClass.name}".`,
      );
      if (
        assigned &&
        classId === schoolClass.id &&
        subject === availableSubject.name
      ) {
        setSubject("");
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Không thể cập nhật môn học của lớp.",
      );
    } finally {
      setClassSubjectAction("");
    }
  }

  async function handleAssignMaterialClass(material, nextClassId) {
    setErrorMessage("");
    setNotice("");
    setAssigningMaterialId(material.id);
    try {
      const updatedMaterial = await apiRequest(
        `/admin/practice-materials/${material.id}/class`,
        {
          method: "PATCH",
          body: JSON.stringify({ classId: nextClassId }),
        },
      );
      setMaterials((current) =>
        current.map((item) =>
          item.id === material.id ? updatedMaterial : item,
        ),
      );
      setNotice(`Đã gán đề "${material.title}" vào lớp.`);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Không thể gán lớp cho đề.",
      );
    } finally {
      setAssigningMaterialId(null);
    }
  }

  async function grantAccess(material, userId) {
    setErrorMessage("");
    setNotice("");
    setAccessActionMaterialId(material.id);
    try {
      await apiRequest(`/admin/practice-materials/${material.id}/grants`, {
        method: "POST",
        body: JSON.stringify({ userId, reason: "Admin xác nhận giao dịch" }),
      });
      setNotice("Đã cấp quyền tải file cho user.");
      try {
        await loadData();
      } catch {
        setErrorMessage("Đã cấp quyền, nhưng không thể tải lại danh sách quyền.");
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Không thể cấp quyền.",
      );
    } finally {
      setAccessActionMaterialId(null);
    }
  }

  async function revokeAccess(material, userId) {
    setErrorMessage("");
    setNotice("");
    setAccessActionMaterialId(material.id);
    try {
      await apiRequest(
        `/admin/practice-materials/${material.id}/grants/${userId}`,
        { method: "DELETE" },
      );
      setNotice("Đã thu hồi quyền tải file.");
      try {
        await loadData();
      } catch {
        setErrorMessage("Đã thu hồi quyền, nhưng không thể tải lại danh sách quyền.");
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Không thể thu hồi quyền.",
      );
    } finally {
      setAccessActionMaterialId(null);
    }
  }

  async function deleteMaterial(material) {
    const confirmed = window.confirm(
      `Xóa đề "${material.title}"? Quyền truy cập và mục giỏ hàng sẽ bị xóa. File gốc chỉ bị xóa nếu nội dung khác không còn sử dụng.`,
    );
    if (!confirmed) {
      return;
    }

    setErrorMessage("");
    setNotice("");
    setDeletingMaterialId(material.id);
    try {
      const result = await apiRequest(
        `/admin/practice-materials/${material.id}`,
        {
          method: "DELETE",
        },
      );
      setMaterials((current) =>
        current.filter((item) => item.id !== material.id),
      );
      setNotice(
        result.storedFileDeleted
          ? "Đã xóa đề và file đã tải lên."
          : "Đã xóa đề; file được giữ lại vì vẫn được nội dung khác sử dụng.",
      );
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Không thể xóa đề.",
      );
    } finally {
      setDeletingMaterialId(null);
    }
  }

  return (
    <div className="inner-page">
      <div className="container">
        <div className="page-heading">
          <span className="section-label">ADMIN · PRACTICE MATERIALS</span>
          <h1>Quản lý đề ôn tập</h1>
          <p>
            PDF/DOCX được lưu riêng tư. Sau khi xác nhận giao dịch, Admin có thể
            cấp quyền tải đề trả phí cho user.
          </p>
        </div>

        {subjectCatalogError && (
          <p className="auth-error" role="alert">
            Không thể tải danh mục môn học: {subjectCatalogError}
          </p>
        )}
        {classError && (
          <p className="auth-error" role="alert">
            Không thể tải danh sách lớp học: {classError}
          </p>
        )}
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

        <section className="admin-panel">
          <h2 className="content-title">Tải đề lên</h2>
          <form className="admin-upload-form" onSubmit={handleUpload}>
            <label htmlFor="material-title">Tên đề</label>
            <input
              id="material-title"
              type="text"
              maxLength={240}
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />

            <label htmlFor="material-class">Lớp học</label>
            <select
              id="material-class"
              required
              value={classId}
              onChange={(event) => {
                setClassId(event.target.value);
                setSubject("");
              }}
            >
              <option value="" disabled>
                Chọn lớp
              </option>
              {classes.map((schoolClass) => (
                <option key={schoolClass.id} value={schoolClass.id}>
                  {schoolClass.name}
                </option>
              ))}
            </select>

            <label htmlFor="material-subject">Môn học</label>
            <select
              id="material-subject"
              required
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
              disabled={!classId || availableSubjects.length === 0}
            >
              <option value="" disabled>
                Chọn môn học
              </option>
              {availableSubjects.map((availableSubject) => (
                <option key={availableSubject} value={availableSubject}>
                  {availableSubject}
                </option>
              ))}
            </select>
            {classId && availableSubjects.length === 0 && (
              <span className="admin-upload-hint">
                Hãy gán môn học cho lớp trong phần Quản lý lớp học.
              </span>
            )}

            <label htmlFor="new-subject-name">Thêm môn học mới</label>
            <div className="admin-subject-create">
              <input
                id="new-subject-name"
                type="text"
                maxLength={120}
                value={newSubjectName}
                onChange={(event) => setNewSubjectName(event.target.value)}
                placeholder="Nhập tên môn học"
              />
              <button
                className="btn-secondary"
                type="button"
                onClick={handleAddSubject}
                disabled={isAddingSubject || !newSubjectName.trim()}
              >
                {isAddingSubject ? "Đang thêm..." : "Thêm môn học"}
              </button>
            </div>

            <label htmlFor="material-description">Mô tả (không bắt buộc)</label>
            <textarea
              id="material-description"
              rows={3}
              maxLength={5000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />

            <label htmlFor="material-price-type">Giá</label>
            <select
              id="material-price-type"
              value={priceType}
              onChange={(event) => setPriceType(event.target.value)}
            >
              <option value="FREE">Miễn phí</option>
              <option value="PAID">Trả phí</option>
            </select>

            {priceType === "PAID" && (
              <>
                <label htmlFor="material-price">Giá (VND)</label>
                <input
                  id="material-price"
                  type="number"
                  min="1"
                  max="2000000000"
                  step="1"
                  required
                  value={priceVnd}
                  onChange={(event) => setPriceVnd(event.target.value)}
                />
              </>
            )}

            <label htmlFor="material-file">File đề (PDF hoặc DOCX, tối đa 25 MB)</label>
            <input
              id="material-file"
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              required
              onChange={(event) =>
                setFile(event.target.files?.[0] || null)
              }
            />

            <button
              className="btn-primary"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Đang tải lên..." : "Tải lên và xuất bản"}
            </button>
          </form>
        </section>

        <section className="admin-panel admin-class-panel">
          <h2 className="content-title">Quản lý lớp học</h2>
          <p className="auth-hint">
            Mỗi lớp có thể được gán các môn học riêng. Không thể xóa lớp đang
            được đề ôn tập sử dụng.
          </p>
          <div className="admin-class-create">
            <input
              type="text"
              maxLength={80}
              aria-label="Tên lớp mới"
              placeholder="Ví dụ: Lớp 10"
              value={newClassName}
              onChange={(event) => setNewClassName(event.target.value)}
            />
            <button
              className="btn-secondary"
              type="button"
              onClick={handleAddClass}
              disabled={isAddingClass || !newClassName.trim()}
            >
              {isAddingClass ? "Đang thêm..." : "Thêm lớp"}
            </button>
          </div>
          {classes.length === 0 ? (
            <p className="empty-message">Chưa có lớp học. Hãy thêm lớp để bắt đầu.</p>
          ) : (
            <div className="admin-class-list">
              {classes.map((schoolClass) => (
                <article className="admin-class-card" key={schoolClass.id}>
                  <div className="admin-class-card-heading">
                    <h3>{schoolClass.name}</h3>
                    <button
                      className="btn-danger"
                      type="button"
                      onClick={() => handleDeleteClass(schoolClass)}
                      disabled={deletingClassId !== null}
                    >
                      {deletingClassId === schoolClass.id
                        ? "Đang xóa..."
                        : "Xóa lớp"}
                    </button>
                  </div>
                  <strong>Môn học trong lớp</strong>
                  {subjectCatalog.length === 0 ? (
                    <p className="auth-hint">Chưa có môn học trong danh mục.</p>
                  ) : (
                    <div className="admin-class-subjects">
                      {subjectCatalog.map((availableSubject) => {
                        const checked = schoolClass.subjects.some(
                          (item) => item.id === availableSubject.id,
                        );
                        const actionId = `${schoolClass.id}:${availableSubject.id}`;
                        return (
                          <label
                            className="admin-class-subject"
                            key={availableSubject.id}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={classSubjectAction !== ""}
                              onChange={() =>
                                handleToggleClassSubject(
                                  schoolClass,
                                  availableSubject,
                                )
                              }
                            />
                            <span>{availableSubject.name}</span>
                            {classSubjectAction === actionId && (
                              <small>Đang lưu...</small>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="admin-panel admin-subject-panel">
          <h2 className="content-title">Quản lý môn học</h2>
          <p className="auth-hint">
            Không thể xóa môn đang được đề ôn tập sử dụng hoặc còn gán cho lớp.
          </p>
          <div className="admin-subject-list">
            {subjectCatalog.map((availableSubject) => (
              <div className="admin-subject-item" key={availableSubject.id}>
                <span>
                  <span className="admin-subject-icon">
                    {availableSubject.icon}
                  </span>
                  {availableSubject.name}
                </span>
                <button
                  className="btn-danger"
                  type="button"
                  onClick={() => handleDeleteSubject(availableSubject)}
                  disabled={deletingSubjectId !== null}
                >
                  {deletingSubjectId === availableSubject.id
                    ? "Đang xóa..."
                    : "Xóa môn"}
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="admin-materials">
          <h2 className="content-title">Đề đã xuất bản</h2>
          {isLoading ? (
            <p className="empty-message">Đang tải danh sách...</p>
          ) : materials.length === 0 ? (
            <p className="empty-message">Chưa có đề được tải lên.</p>
          ) : (
            <div className="exam-list">
              {materials.map((material) => {
                const materialGrants = grantsByMaterialId[material.id] || [];
                const searchText = userSearchByMaterial[material.id] || "";
                const normalizedSearch = normalizeSearchValue(searchText);
                const matchingUsers = normalizedSearch
                  ? users.filter((user) =>
                      normalizeSearchValue(`${user.name} ${user.email}`).includes(
                        normalizedSearch,
                      ),
                    )
                  : [];

                return (
                <article className="admin-material-card" key={material.id}>
                  <div className="exam-list-info">
                    <span className="exam-tag">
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

                  <div className="admin-material-actions">
                    <label className="admin-material-class-select">
                      <span>Lớp học</span>
                      <select
                        aria-label={`Gán lớp cho đề ${material.title}`}
                        value={material.classId || ""}
                        onChange={(event) =>
                          handleAssignMaterialClass(
                            material,
                            event.target.value || null,
                          )
                        }
                        disabled={
                          assigningMaterialId !== null ||
                          !classes.some((schoolClass) =>
                            schoolClass.subjects.some(
                              (item) => item.name === material.subject,
                            ),
                          )
                        }
                      >
                        <option value="">
                          Chưa gán lớp
                        </option>
                        {classes
                          .filter((schoolClass) =>
                            schoolClass.subjects.some(
                              (item) => item.name === material.subject,
                            ),
                          )
                          .map((schoolClass) => (
                            <option key={schoolClass.id} value={schoolClass.id}>
                              {schoolClass.name}
                            </option>
                          ))}
                      </select>
                    </label>
                    <Link
                      className="btn-secondary"
                      to={`/de-on-tap/${material.id}`}
                    >
                      Xem đề
                    </Link>
                    <button
                      className="btn-danger"
                      type="button"
                      onClick={() => deleteMaterial(material)}
                      disabled={deletingMaterialId !== null}
                    >
                      {deletingMaterialId === material.id
                        ? "Đang xóa..."
                        : "Xóa đề"}
                    </button>
                  </div>
                  {material.priceType === "PAID" && (
                    <div className="admin-material-access">
                      <strong>Cấp quyền tải sau khi xác nhận giao dịch</strong>
                      <input
                        className="admin-access-search"
                        type="search"
                        aria-label={`Tìm user theo tên hoặc email cho đề ${material.title}`}
                        placeholder="Tìm user theo tên hoặc email"
                        value={searchText}
                        onChange={(event) =>
                          setUserSearchByMaterial((current) => ({
                            ...current,
                            [material.id]: event.target.value,
                          }))
                        }
                      />
                      <div className="admin-access-results">
                        {normalizedSearch ? (
                          matchingUsers.length > 0 ? (
                            matchingUsers.slice(0, 20).map((user) => {
                              const hasGrant = materialGrants.some(
                                (grant) => grant.userId === user.id,
                              );
                              return (
                                <div
                                  className="admin-access-result"
                                  key={user.id}
                                >
                                  <span>
                                    {user.name} ({user.email})
                                    {!user.isActive && " · Đã vô hiệu hóa"}
                                  </span>
                                  <button
                                    className={
                                      hasGrant ? "btn-danger" : "btn-secondary"
                                    }
                                    type="button"
                                    onClick={() =>
                                      hasGrant
                                        ? revokeAccess(material, user.id)
                                        : grantAccess(material, user.id)
                                    }
                                    disabled={
                                      accessActionMaterialId !== null ||
                                      (!hasGrant && !user.isActive)
                                    }
                                  >
                                    {hasGrant ? "Thu hồi" : "Cấp quyền"}
                                  </button>
                                </div>
                              );
                            })
                          ) : (
                            <p className="auth-hint">Không tìm thấy user.</p>
                          )
                        ) : materialGrants.length > 0 ? (
                          materialGrants.map((grant) => (
                            <div
                              className="admin-access-result"
                              key={grant.userId}
                            >
                              <span>
                                {grant.user.name} ({grant.user.email})
                              </span>
                              <button
                                className="btn-danger"
                                type="button"
                                onClick={() =>
                                  revokeAccess(material, grant.userId)
                                }
                                disabled={accessActionMaterialId !== null}
                              >
                                Thu hồi
                              </button>
                            </div>
                          ))
                        ) : (
                          <p className="auth-hint">
                            Nhập tên hoặc email để tìm user cần cấp quyền.
                          </p>
                        )}
                      </div>
                    </div>
                  )}
                </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default AdminPracticeMaterialsPage;
