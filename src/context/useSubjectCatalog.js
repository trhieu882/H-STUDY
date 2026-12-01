import { useContext } from "react";
import { SubjectContext } from "./subject-context";

export function useSubjectCatalog() {
  const context = useContext(SubjectContext);
  if (!context) {
    throw new Error("useSubjectCatalog must be used within SubjectProvider");
  }
  return context;
}
