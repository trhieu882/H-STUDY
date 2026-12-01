import React, { useEffect, useRef, useState } from "react";
import { renderAsync } from "docx-preview";

import { fetchFileBlob } from "../services/apiClient";

function PracticeMaterialViewer({ materialId, mimeType, title }) {
  const documentRef = useRef(null);
  const [viewer, setViewer] = useState({
    materialId: null,
    status: "loading",
    objectUrl: "",
    errorMessage: "",
  });
  const currentViewer =
    viewer.materialId === materialId
      ? viewer
      : { status: "loading", objectUrl: "", errorMessage: "" };

  useEffect(() => {
    let active = true;
    let objectUrl = "";
    const documentContainer = documentRef.current;

    async function loadDocument() {
      try {
        const blob = await fetchFileBlob(
          `/practice-materials/${materialId}/preview`,
        );
        if (!active) {
          return;
        }

        if (mimeType === "application/pdf") {
          objectUrl = URL.createObjectURL(blob);
          setViewer({
            materialId,
            status: "ready",
            objectUrl,
            errorMessage: "",
          });
          return;
        }

        if (mimeType !== "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
          throw new Error("Định dạng file này chưa được hỗ trợ xem trực tiếp.");
        }

        if (!documentContainer) {
          throw new Error("Không thể tạo vùng xem tài liệu.");
        }

        documentContainer.replaceChildren();
        await renderAsync(blob, documentContainer, undefined, {
          ignoreFonts: true,
          renderChanges: false,
          renderComments: false,
          renderAltChunks: false,
          useBase64URL: true,
        });
        if (active) {
          setViewer({
            materialId,
            status: "ready",
            objectUrl: "",
            errorMessage: "",
          });
        }
      } catch (error) {
        if (active) {
          setViewer({
            materialId,
            status: "error",
            objectUrl: "",
            errorMessage:
              error instanceof Error
                ? error.message
                : "Không thể hiển thị nội dung đề.",
          });
        }
      }
    }

    void loadDocument();

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
      documentContainer?.replaceChildren();
    };
  }, [materialId, mimeType]);

  return (
    <section className="material-preview-panel" aria-label="Nội dung đề">
      <h2 className="content-title">Nội dung đề</h2>
      {currentViewer.status === "loading" && (
        <p className="empty-message" role="status">
          Đang tải nội dung đề...
        </p>
      )}
      {currentViewer.status === "error" && (
        <p className="auth-error" role="alert">
          {currentViewer.errorMessage}
        </p>
      )}
      {mimeType === "application/pdf" && currentViewer.objectUrl && (
        <iframe
          className="material-pdf-preview"
          src={`${currentViewer.objectUrl}#toolbar=0&navpanes=0`}
          title={`Nội dung đề: ${title}`}
        />
      )}
      {mimeType !== "application/pdf" && (
        <div
          className="material-docx-preview"
          ref={documentRef}
          aria-label={`Nội dung đề: ${title}`}
        />
      )}
    </section>
  );
}

export default PracticeMaterialViewer;
