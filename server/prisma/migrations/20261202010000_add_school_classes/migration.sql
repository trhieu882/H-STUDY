CREATE TABLE "SchoolClass" (
    "id" UUID NOT NULL,
    "name" VARCHAR(80) NOT NULL,
    "normalizedName" VARCHAR(80) NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdById" UUID,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "SchoolClass_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ClassSubject" (
    "classId" UUID NOT NULL,
    "subjectId" UUID NOT NULL,
    "createdAt" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClassSubject_pkey" PRIMARY KEY ("classId", "subjectId")
);

ALTER TABLE "PracticeMaterial"
ADD COLUMN "classId" UUID;

CREATE UNIQUE INDEX "SchoolClass_normalizedName_key"
ON "SchoolClass"("normalizedName");

CREATE INDEX "SchoolClass_isActive_sortOrder_idx"
ON "SchoolClass"("isActive", "sortOrder");

CREATE INDEX "ClassSubject_subjectId_idx"
ON "ClassSubject"("subjectId");

CREATE INDEX "PracticeMaterial_classId_subject_status_idx"
ON "PracticeMaterial"("classId", "subject", "status");

ALTER TABLE "SchoolClass"
ADD CONSTRAINT "SchoolClass_createdById_fkey"
FOREIGN KEY ("createdById") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ClassSubject"
ADD CONSTRAINT "ClassSubject_classId_fkey"
FOREIGN KEY ("classId") REFERENCES "SchoolClass"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ClassSubject"
ADD CONSTRAINT "ClassSubject_subjectId_fkey"
FOREIGN KEY ("subjectId") REFERENCES "Subject"("id")
ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PracticeMaterial"
ADD CONSTRAINT "PracticeMaterial_classId_fkey"
FOREIGN KEY ("classId") REFERENCES "SchoolClass"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
