-- =============================================================================
-- Algohire QA Engineer assessment - Part 5: SQL data verification
-- Engine: PostgreSQL (tested on PostgreSQL 17 via PGlite, and runnable on
--         dbfiddle.uk / db-fiddle.com set to PostgreSQL).
-- Fixture: the made-up booking schema from the assessment brief.
-- "Now" for this exercise: 2026-03-01 00:00.
--
-- How to read this file
--   * Section 0 creates the fixture. Skip it if you already loaded the data.
--   * Every query is preceded by a one-line explanation.
--   * Query IDs (Q1..Q4, A1..A20) are referenced by the bug reports and report.
--   * `lower(status)` is used deliberately: the data contains one "Confirmed"
--     row, and that mixed casing is itself logged as data problem A9.
-- =============================================================================


-- =============================================================================
-- 0. SETUP - the fixture supplied in the assessment brief
-- =============================================================================
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS bookings;
DROP TABLE IF EXISTS guests;
DROP TABLE IF EXISTS rooms;

CREATE TABLE rooms (id INT PRIMARY KEY, room_number TEXT, room_type TEXT,
  beds INT, price_per_night INT, accessible BOOLEAN);
CREATE TABLE guests (id INT PRIMARY KEY, firstname TEXT, lastname TEXT, email
  TEXT, phone TEXT, created_at DATE);
CREATE TABLE bookings (id INT PRIMARY KEY, room_id INT, guest_id INT, checkin
  DATE, checkout DATE, totalprice INT, depositpaid BOOLEAN, status TEXT,
  created_at TIMESTAMP);
CREATE TABLE payments (id INT PRIMARY KEY, booking_id INT, amount INT, kind
  TEXT, status TEXT, paid_at TIMESTAMP);
CREATE TABLE messages (id INT PRIMARY KEY, guest_id INT, subject TEXT,
  created_at TIMESTAMP, is_read BOOLEAN);

INSERT INTO rooms VALUES
(1,'101','Single',1,2500,FALSE),
(2,'102','Double',2,4000,TRUE),
(3,'103','Twin',2,3800,FALSE),
(4,'201','Family',4,6500,TRUE),
(5,'202','Suite',2,NULL,FALSE),
(6,'101','Double',2,4000,FALSE),
(7,'203','Single',1,0,FALSE);

INSERT INTO guests VALUES
(1,'Rahul','Verma','rahul.verma@example.com','9800000001','2026-01-04'),
(2,'Meera','Nair','meera.nair@example.com','9800000002','2026-01-09'),
(3,'Arjun','Mehta','arjun.mehta@example.com',NULL,'2026-01-15'),
(4,'Rahul','Verma','Rahul.Verma@example.com','9800000001','2026-01-20'),
(5,'Fatima','Khan','fatima.khanexample.com','9800000005','2026-02-01'),
(6,'Daniel','Joseph','daniel.joseph@example.com','9800000006','2026-02-11'),
(7,'Priya','Iyer','priya.iyer@example.com','9800000007','2026-02-14'),
(8,'Sameer','Ali','sameer.ali@example.com','9800000008','2026-02-25');

INSERT INTO bookings VALUES
(1,1,1,'2026-03-10','2026-03-14',10000,TRUE,'confirmed','2026-02-01 10:00'),
(2,1,2,'2026-03-12','2026-03-15',7500,TRUE,'confirmed','2026-02-03 11:30'),
(3,2,3,'2026-03-05','2026-03-03',8000,FALSE,'confirmed','2026-02-04 09:15'),
(4,3,4,'2026-03-20','2026-03-20',3800,FALSE,'confirmed','2026-02-06 16:00'),
(5,4,6,'2026-02-10','2026-02-13',19500,TRUE,'confirmed','2026-02-20 12:00'),
(6,9,7,'2026-03-08','2026-03-09',2500,TRUE,'confirmed','2026-02-15 08:45'),
(7,2,42,'2026-03-18','2026-03-21',12000,TRUE,'confirmed','2026-02-16 14:20'),
(8,4,2,'2026-03-25','2026-03-28',21000,TRUE,'Confirmed','2026-02-18 19:05'),
(9,3,8,'2026-03-12','2026-03-14',7600,TRUE,'cancelled','2026-02-22 07:40'),
(10,2,1,'2026-04-02','2026-04-04',8000,FALSE,'confirmed','2026-02-26 21:10'),
(11,6,6,'2026-03-12','2026-03-13',4000,TRUE,'confirmed','2026-02-27 10:00');

INSERT INTO payments VALUES
(1,1,10000,'charge','captured','2026-02-01 10:02'),
(2,2,7500,'charge','captured','2026-02-03 11:31'),
(3,2,7500,'charge','captured','2026-02-03 11:31'),
(4,5,19500,'charge','captured','2026-02-20 12:01'),
(5,8,25000,'charge','captured','2026-02-18 19:06'),
(6,9,7600,'charge','captured','2026-02-22 07:41'),
(7,15,4000,'charge','captured','2026-02-24 13:00'),
(8,11,4000,'charge','failed','2026-02-27 10:01'),
(9,6,2500,'charge','captured','2026-02-15 08:40');

INSERT INTO messages VALUES
(1,2,'Late check-in','2026-02-03 12:00',TRUE),
(2,1,'Parking','2026-02-02 09:00',FALSE),
(3,99,'Refund request','2026-02-23 18:30',FALSE),
(4,8,'Cancellation','2026-02-22 07:45',TRUE);


-- =============================================================================
-- 1. REQUIRED QUERIES
-- =============================================================================

-- @@QUERY Q1_rooms_confirmed_bookings_value
-- Q1: Every room with its number of confirmed bookings and total booked value; 0 for rooms with none.
SELECT r.id,
       r.room_number,
       r.room_type,
       COUNT(b.id)                          AS confirmed_bookings,
       COALESCE(SUM(b.totalprice), 0)       AS total_booked_value
FROM rooms r
LEFT JOIN bookings b
       ON b.room_id = r.id
      AND lower(b.status) = 'confirmed'
GROUP BY r.id, r.room_number, r.room_type
ORDER BY r.id;

-- @@QUERY Q2_guests_with_multiple_bookings
-- Q2: Guests with more than one booking, using GROUP BY and HAVING.
SELECT g.id,
       g.firstname,
       g.lastname,
       COUNT(b.id) AS booking_count
FROM guests g
JOIN bookings b ON b.guest_id = g.id
GROUP BY g.id, g.firstname, g.lastname
HAVING COUNT(b.id) > 1
ORDER BY booking_count DESC, g.id;

-- @@QUERY Q3_rooms_available_12_to_14_march
-- Q3: Rooms free for every night 2026-03-12..2026-03-13 (free on the morning of 2026-03-14).
-- A booking occupies [checkin, checkout); a checkout on a day frees that night.
SELECT r.id, r.room_number, r.room_type, r.price_per_night
FROM rooms r
WHERE NOT EXISTS (
  SELECT 1
  FROM bookings b
  WHERE b.room_id = r.id
    AND lower(b.status) = 'confirmed'
    AND b.checkin  < DATE '2026-03-14'
    AND b.checkout > DATE '2026-03-12'
)
ORDER BY r.id;

-- @@QUERY Q4_nights_booked_per_room_march_2026
-- Q4: Nights booked per room in March 2026 (confirmed bookings only, clipped to the month).
SELECT r.id,
       r.room_number,
       COALESCE(SUM(
         CASE WHEN b.id IS NULL THEN 0
         ELSE GREATEST(
           LEAST(b.checkout, DATE '2026-04-01')
           - GREATEST(b.checkin, DATE '2026-03-01'),
           0
         ) END
       ), 0) AS nights_booked_march
FROM rooms r
LEFT JOIN bookings b
       ON b.room_id = r.id
      AND lower(b.status) = 'confirmed'
GROUP BY r.id, r.room_number
ORDER BY r.id;


-- =============================================================================
-- 2. DATA AUDIT - every data problem found
-- =============================================================================

-- @@QUERY A1_duplicate_guest_identities
-- A1: Same person stored twice (name + phone match; email differs only by case).
SELECT lower(firstname) AS firstname,
       lower(lastname)  AS lastname,
       phone,
       COUNT(*)          AS rows,
       array_agg(id)     AS guest_ids,
       array_agg(email)  AS emails
FROM guests
GROUP BY lower(firstname), lower(lastname), phone
HAVING COUNT(*) > 1;

-- @@QUERY A2_malformed_guest_emails
-- A2: Guest emails that do not match a basic email shape.
SELECT id, firstname, lastname, email
FROM guests
WHERE email !~ '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$';

-- @@QUERY A3_guests_missing_phone
-- A3: Guests with no phone number.
SELECT id, firstname, lastname, phone
FROM guests
WHERE phone IS NULL;

-- @@QUERY A4_duplicate_room_numbers
-- A4: The same physical room number is used by more than one room row.
SELECT room_number,
       COUNT(*)        AS rows,
       array_agg(id)   AS room_ids,
       array_agg(room_type) AS types
FROM rooms
GROUP BY room_number
HAVING COUNT(*) > 1;

-- @@QUERY A5_rooms_missing_or_invalid_price
-- A5: Rooms with a NULL or non-positive nightly price.
SELECT id, room_number, room_type, price_per_night
FROM rooms
WHERE price_per_night IS NULL OR price_per_night <= 0
ORDER BY id;

-- @@QUERY A6_overlapping_confirmed_bookings
-- A6: Two confirmed bookings for the same room whose date ranges overlap.
SELECT a.id AS booking_a,
       b.id AS booking_b,
       a.room_id,
       a.checkin  AS a_checkin,
       a.checkout AS a_checkout,
       b.checkin  AS b_checkin,
       b.checkout AS b_checkout
FROM bookings a
JOIN bookings b
  ON b.room_id = a.room_id
 AND a.id < b.id
WHERE lower(a.status) = 'confirmed'
  AND lower(b.status) = 'confirmed'
  AND a.checkin < b.checkout
  AND b.checkin < a.checkout
ORDER BY a.room_id, a.id, b.id;

-- @@QUERY A7_invalid_booking_nights
-- A7: Checkout on or before check-in (negative or zero nights).
SELECT id, room_id, guest_id, checkin, checkout,
       (checkout - checkin) AS nights, status
FROM bookings
WHERE checkout <= checkin
ORDER BY id;

-- @@QUERY A8_orphan_bookings
-- A8: Bookings pointing at a room or a guest that does not exist.
SELECT b.id AS booking_id, b.room_id, b.guest_id, 'missing room' AS problem
FROM bookings b
LEFT JOIN rooms r ON r.id = b.room_id
WHERE r.id IS NULL
UNION ALL
SELECT b.id, b.room_id, b.guest_id, 'missing guest'
FROM bookings b
LEFT JOIN guests g ON g.id = b.guest_id
WHERE g.id IS NULL
ORDER BY problem, booking_id;

-- @@QUERY A9_booking_status_values
-- A9: Distinct status values reveal inconsistent casing ("confirmed" vs "Confirmed").
SELECT status, COUNT(*) AS rows
FROM bookings
GROUP BY status
ORDER BY status;

-- @@QUERY A10_duplicate_payments
-- A10: The same payment captured more than once (same booking, amount, status, timestamp).
SELECT booking_id, amount, status, paid_at,
       COUNT(*)       AS rows,
       array_agg(id)  AS payment_ids
FROM payments
GROUP BY booking_id, amount, status, paid_at
HAVING COUNT(*) > 1;

-- @@QUERY A11_orphan_payments
-- A11: Payments that reference a booking that does not exist.
SELECT p.id AS payment_id, p.booking_id, p.amount, p.status, p.paid_at
FROM payments p
LEFT JOIN bookings b ON b.id = p.booking_id
WHERE b.id IS NULL
ORDER BY p.id;

-- @@QUERY A12_payment_total_mismatch
-- A12: Captured payments do not add up to the booking total (overcharge / undercharge / failed deposit).
SELECT b.id AS booking_id,
       b.totalprice,
       COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'captured'), 0) AS captured_total,
       COUNT(p.id) AS payment_rows
FROM bookings b
JOIN payments p ON p.booking_id = b.id
GROUP BY b.id, b.totalprice
HAVING b.totalprice <> COALESCE(SUM(p.amount) FILTER (WHERE p.status = 'captured'), 0)
ORDER BY b.id;

-- @@QUERY A13_confirmed_without_captured_payment
-- A13: Confirmed bookings that have no captured payment.
SELECT b.id, b.totalprice, b.depositpaid, b.status
FROM bookings b
WHERE lower(b.status) = 'confirmed'
  AND NOT EXISTS (
    SELECT 1 FROM payments p
    WHERE p.booking_id = b.id AND p.status = 'captured'
  )
ORDER BY b.id;

-- @@QUERY A14_cancelled_with_captured_payment
-- A14: Cancelled bookings that still hold a captured payment (no refund recorded).
SELECT b.id AS booking_id, b.status, b.totalprice,
       p.id AS payment_id, p.amount, p.status AS payment_status
FROM bookings b
JOIN payments p ON p.booking_id = b.id
WHERE lower(b.status) = 'cancelled'
  AND p.status = 'captured'
ORDER BY b.id;

-- @@QUERY A15_payment_before_booking_created
-- A15: Payment timestamp earlier than the booking it belongs to.
SELECT b.id AS booking_id, b.created_at AS booking_created_at,
       p.id AS payment_id, p.paid_at, p.amount
FROM bookings b
JOIN payments p ON p.booking_id = b.id
WHERE p.paid_at < b.created_at
ORDER BY b.id, p.id;

-- @@QUERY A16_booking_created_after_checkin
-- A16: Booking created after the stay was due to start.
SELECT id, room_id, guest_id, checkin, checkout, created_at
FROM bookings
WHERE created_at::date > checkin
ORDER BY id;

-- @@QUERY A17_guest_created_after_booking
-- A17: Guest record created after a booking that references it.
SELECT b.id AS booking_id, b.guest_id,
       b.created_at::date AS booking_created,
       g.created_at       AS guest_created
FROM bookings b
JOIN guests g ON g.id = b.guest_id
WHERE b.created_at::date < g.created_at
ORDER BY b.id;

-- @@QUERY A18_orphan_messages
-- A18: Messages attached to a guest that does not exist.
SELECT m.id AS message_id, m.guest_id, m.subject, m.created_at
FROM messages m
LEFT JOIN guests g ON g.id = m.guest_id
WHERE g.id IS NULL
ORDER BY m.id;

-- @@QUERY A19_totalprice_vs_room_rate
-- A19: Booking total does not equal room rate x nights (negative/zero nights or overcharge).
SELECT b.id,
       b.room_id,
       r.price_per_night,
       b.checkin,
       b.checkout,
       (b.checkout - b.checkin) AS nights,
       b.totalprice,
       r.price_per_night * (b.checkout - b.checkin) AS expected_total
FROM bookings b
JOIN rooms r ON r.id = b.room_id
WHERE b.totalprice <> r.price_per_night * (b.checkout - b.checkin)
ORDER BY b.id;

-- @@QUERY A20_deposit_paid_without_captured_payment
-- A20: depositpaid = TRUE but no captured payment exists.
SELECT b.id, b.totalprice, b.depositpaid, b.status
FROM bookings b
WHERE b.depositpaid = TRUE
  AND NOT EXISTS (
    SELECT 1 FROM payments p
    WHERE p.booking_id = b.id AND p.status = 'captured'
  )
ORDER BY b.id;


-- =============================================================================
-- 3. FROM DATA TO API
-- =============================================================================
-- See report/report.pdf Part 5.3 and the raw evidence in evidence/api/.
-- Problem D-03 (booking 3: checkout before check-in) was replayed against
--   Restful-booker: POST /booking with checkout before checkin -> 200 OK
--   evidence/api/booking-create-checkout-before.json
-- Problem A-05 (financial: wrong/negative price) was replayed against
--   Restful-booker: POST /booking with totalprice -500 -> 200 OK
--   evidence/api/booking-create-negative-price.json
-- The API does not expose room_id, status or payments, so orphan rows and
--   status casing cannot be reproduced there; the API does validate nothing
--   on the fields it does own.
