INSERT INTO "Subject" (
    "id",
    "name",
    "normalizedName",
    "sortOrder",
    "isActive",
    "createdAt",
    "updatedAt"
)
VALUES (
    '44444444-4444-4444-8444-444444444444',
    'Vật Lí',
    'vat li',
    40,
    true,
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
);

UPDATE "PracticeMaterial"
SET "subject" = 'Vật Lí'
WHERE "subject" IN ('Vật Lý', 'Vật Lí');
