UPDATE "PracticeMaterial"
SET "subject" = 'Vật Lí'
WHERE "subject" = 'Vật Lífd';

DELETE FROM "Subject"
WHERE "name" = 'Vật Lífd'
  AND "normalizedName" = 'vat lifd'
  AND NOT EXISTS (
    SELECT 1
    FROM "PracticeMaterial"
    WHERE "PracticeMaterial"."subject" = "Subject"."name"
  );
