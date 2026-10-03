-- Renumber existing active orders per B. Date to 1..n in creation order (no gaps).
-- Two phases so a row never takes a number another row still holds.
WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY "bookingDate" ORDER BY "submittedAt", id) AS rn
  FROM "Booking"
)
UPDATE "Booking" b
SET "orderNo" = 'tmp-' || b.id
FROM ranked r
WHERE b.id = r.id AND b."orderNo" <> r.rn::text;

WITH ranked AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY "bookingDate" ORDER BY "submittedAt", id) AS rn
  FROM "Booking"
)
UPDATE "Booking" b
SET "orderNo" = r.rn::text
FROM ranked r
WHERE b.id = r.id AND b."orderNo" LIKE 'tmp-%';

-- Sync each date's sequence row to its active count.
INSERT INTO "OrderSequence" ("bookingDate", "lastSeq")
SELECT "bookingDate", COUNT(*)::int
FROM "Booking"
GROUP BY "bookingDate"
ON CONFLICT ("bookingDate") DO UPDATE SET "lastSeq" = EXCLUDED."lastSeq";
