-- ============================================================
--  Residential Cleaning Services — Seed / Reference Data
--  Run after 02_create_tables.sql
-- ============================================================

USE ResidentPortal;
GO

-- ── Service plans ─────────────────────────────────────────────
SET IDENTITY_INSERT cleaning.ServicePlans ON;

INSERT INTO cleaning.ServicePlans
    (PlanId, PlanCode, PlanName, FrequencyType, VisitsPerMonth, IsRecurring, SortOrder)
VALUES
    (1, 'weekly',   'Weekly Cleaning Plan',    'WEEKLY',   4, 1, 1),
    (2, 'biweekly', 'Bi-Weekly Cleaning Plan', 'BIWEEKLY', 2, 1, 2),
    (3, 'monthly',  'Monthly Cleaning Plan',   'MONTHLY',  1, 1, 3),
    (4, 'onetime',  'One-Time Cleaning Service','ONETIME', 0, 0, 4);

SET IDENTITY_INSERT cleaning.ServicePlans OFF;
GO

-- ── Sample building ───────────────────────────────────────────
INSERT INTO cleaning.Buildings (BuildingCode, BuildingName, Address, City, StateCode, ZipCode)
VALUES ('THE-GRAND', 'The Grand Residences', '100 Park Avenue', 'New York', 'NY', '10017');
GO

-- ── Sample units ──────────────────────────────────────────────
DECLARE @BldId INT = SCOPE_IDENTITY();

INSERT INTO cleaning.Units (BuildingId, UnitNumber, Floor, Bedrooms, Bathrooms, SquareFeet)
VALUES
    (@BldId, '101', 1, 1, 1.0, 780),
    (@BldId, '202', 2, 2, 2.0, 1100),
    (@BldId, '303', 3, 3, 2.0, 1450),
    (@BldId, 'PH1', 12, 3, 3.0, 2200);
GO

PRINT 'Seed data inserted.';
GO
