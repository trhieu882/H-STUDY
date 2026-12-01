import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import { SubjectContext } from "./subject-context";
import { subjects as defaultSubjects, isAvailableSubject } from "../data/subjects";
import { apiRequest } from "../services/apiClient";

function withPresentation(subject) {
  const presentation = defaultSubjects.find(
    (item) => item.name === subject.name,
  );
  return {
    ...presentation,
    ...subject,
    icon: presentation?.icon || "📚",
    description: presentation?.description || "Khám phá và luyện tập",
    color: presentation?.color || "subject-blue",
  };
}

export function SubjectProvider({ children }) {
  const [subjects, setSubjects] = useState(defaultSubjects);
  const [error, setError] = useState("");
  const [classes, setClasses] = useState([]);
  const [classError, setClassError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest("/subjects")
      .then((records) => {
        if (active) {
          setSubjects(
            records
              .filter((subject) => isAvailableSubject(subject.name))
              .map(withPresentation),
          );
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Không thể tải danh sách môn học.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    apiRequest("/classes")
      .then((records) => {
        if (active) {
          setClasses(
            records.map((schoolClass) => ({
              ...schoolClass,
              subjects: schoolClass.subjects.map(withPresentation),
            })),
          );
          setClassError("");
        }
      })
      .catch((requestError) => {
        if (active) {
          setClassError(
            requestError instanceof Error
              ? requestError.message
              : "Không thể tải danh sách lớp học.",
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const addSubject = useCallback(async (name) => {
    const subject = await apiRequest("/admin/subjects", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
    setSubjects((current) =>
      [...current, withPresentation(subject)].sort(
        (left, right) => left.sortOrder - right.sortOrder,
      ),
    );
    setError("");
    return subject;
  }, []);

  const deleteSubject = useCallback(async (id) => {
    await apiRequest(`/admin/subjects/${id}`, { method: "DELETE" });
    setSubjects((current) => current.filter((subject) => subject.id !== id));
    setError("");
  }, []);

  const addClass = useCallback(async (name) => {
    const schoolClass = await apiRequest("/admin/classes", {
      method: "POST",
      body: JSON.stringify({ name }),
    });
    setClasses((current) =>
      [...current, { ...schoolClass, subjects: [] }].sort(
        (left, right) =>
          left.sortOrder - right.sortOrder ||
          left.name.localeCompare(right.name),
      ),
    );
    setClassError("");
    return schoolClass;
  }, []);

  const deleteClass = useCallback(async (id) => {
    await apiRequest(`/admin/classes/${id}`, { method: "DELETE" });
    setClasses((current) => current.filter((schoolClass) => schoolClass.id !== id));
    setClassError("");
  }, []);

  const assignSubject = useCallback(async (classId, subject) => {
    await apiRequest(`/admin/classes/${classId}/subjects`, {
      method: "POST",
      body: JSON.stringify({ subjectId: subject.id }),
    });
    setClasses((current) =>
      current.map((schoolClass) =>
        schoolClass.id === classId &&
        !schoolClass.subjects.some((item) => item.id === subject.id)
          ? {
              ...schoolClass,
              subjects: [...schoolClass.subjects, subject].sort(
                (left, right) =>
                  left.sortOrder - right.sortOrder ||
                  left.name.localeCompare(right.name),
              ),
            }
          : schoolClass,
      ),
    );
  }, []);

  const unassignSubject = useCallback(async (classId, subject) => {
    await apiRequest(
      `/admin/classes/${classId}/subjects/${subject.id}`,
      { method: "DELETE" },
    );
    setClasses((current) =>
      current.map((schoolClass) =>
        schoolClass.id === classId
          ? {
              ...schoolClass,
              subjects: schoolClass.subjects.filter(
                (item) => item.id !== subject.id,
              ),
            }
          : schoolClass,
      ),
    );
  }, []);

  const value = useMemo(
    () => ({
      subjects,
      error,
      addSubject,
      deleteSubject,
      classes,
      classError,
      addClass,
      deleteClass,
      assignSubject,
      unassignSubject,
    }),
    [
      subjects,
      error,
      addSubject,
      deleteSubject,
      classes,
      classError,
      addClass,
      deleteClass,
      assignSubject,
      unassignSubject,
    ],
  );

  return (
    <SubjectContext.Provider value={value}>
      {children}
    </SubjectContext.Provider>
  );
}
