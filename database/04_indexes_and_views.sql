-- ============================================================
--  Residential Cleaning Services — Indexes & Views
--  Run after 02_create_tables.sql
-- ============================================================

USE ResidentPortal;
GO

-- ── Indexes ───────────────────────────────────────────────────

-- Bookings: most common query pattern — resident + date range
CREATE NONCLUSTERED INDEX IX_Bookings_Resident_Date
    ON cleaning.Bookings (ResidentId, ScheduledDate)
    INCLUDE (Status, ConfirmationNumber);

-- Bookings: operations dashboard filter by date + status
CREATE NONCLUSTERED INDEX IX_Bookings_Date_Status
    ON cleaning.Bookings (ScheduledDate, Status)
    INCLUDE (AssignedTeamId, PlanId);

-- Bookings: team schedule look-up
CREATE NONCLUSTERED INDEX IX_Bookings_Team_Date
    ON cleaning.Bookings (AssignedTeamId, ScheduledDate)
    WHERE AssignedTeamId IS NOT NULL;

-- Subscriptions: active plans per resident
CREATE NONCLUSTERED INDEX IX_Subscriptions_Resident_Status
    ON cleaning.Subscriptions (ResidentId, Status)
    INCLUDE (PlanId, StartDate, EndDate);

-- Residents: email look-up (login)
CREATE NONCLUSTERED INDEX IX_Residents_Email
    ON cleaning.Residents (Email)
    INCLUDE (ResidentId, FirstName, LastName, UnitId);

-- Status log: per-booking history
CREATE NONCLUSTERED INDEX IX_BookingStatusLog_BookingId
    ON cleaning.BookingStatusLog (BookingId, ChangedAt DESC);
GO

-- ── Views ─────────────────────────────────────────────────────

-- Upcoming bookings with full context (portal display)
CREATE OR ALTER VIEW cleaning.vw_UpcomingBookings AS
SELECT
    b.BookingId,
    b.ConfirmationNumber,
    b.ScheduledDate,
    CONVERT(NVARCHAR(5), b.TimeWindowStart, 108) + ' – ' +
    CONVERT(NVARCHAR(5), b.TimeWindowEnd,   108) AS TimeWindow,
    b.Status,
    r.FirstName + ' ' + r.LastName           AS ResidentName,
    r.Email                                   AS ResidentEmail,
    u.UnitNumber,
    bld.BuildingName,
    sp.PlanName,
    sp.FrequencyType,
    b.Bedrooms,
    b.Bathrooms,
    b.SpecialInstructions,
    t.TeamName                                AS AssignedTeam,
    b.CreatedAt
FROM        cleaning.Bookings       b
JOIN        cleaning.Residents      r   ON r.ResidentId   = b.ResidentId
JOIN        cleaning.Units          u   ON u.UnitId        = r.UnitId
JOIN        cleaning.Buildings      bld ON bld.BuildingId  = u.BuildingId
JOIN        cleaning.ServicePlans   sp  ON sp.PlanId       = b.PlanId
LEFT JOIN   cleaning.Teams          t   ON t.TeamId        = b.AssignedTeamId
WHERE b.ScheduledDate >= CAST(GETUTCDATE() AS DATE)
  AND b.Status NOT IN ('CANCELLED', 'NO_SHOW');
GO

-- Average rating per plan (management reporting)
CREATE OR ALTER VIEW cleaning.vw_PlanRatings AS
SELECT
    sp.PlanCode,
    sp.PlanName,
    COUNT(rv.ReviewId)          AS TotalReviews,
    AVG(CAST(rv.Rating AS DECIMAL(4,2))) AS AvgRating,
    SUM(CASE WHEN rv.Rating = 5 THEN 1 ELSE 0 END) AS FiveStarCount
FROM cleaning.ServicePlans  sp
LEFT JOIN cleaning.Bookings b  ON b.PlanId   = sp.PlanId
                               AND b.Status   = 'COMPLETED'
LEFT JOIN cleaning.Reviews  rv ON rv.BookingId = b.BookingId
GROUP BY sp.PlanCode, sp.PlanName;
GO

-- Active subscriptions dashboard
CREATE OR ALTER VIEW cleaning.vw_ActiveSubscriptions AS
SELECT
    s.SubscriptionId,
    r.FirstName + ' ' + r.LastName  AS ResidentName,
    r.Email,
    u.UnitNumber,
    bld.BuildingName,
    sp.PlanName,
    sp.FrequencyType,
    s.StartDate,
    s.EndDate,
    s.Status
FROM        cleaning.Subscriptions  s
JOIN        cleaning.Residents      r   ON r.ResidentId  = s.ResidentId
JOIN        cleaning.Units          u   ON u.UnitId       = r.UnitId
JOIN        cleaning.Buildings      bld ON bld.BuildingId = u.BuildingId
JOIN        cleaning.ServicePlans   sp  ON sp.PlanId      = s.PlanId
WHERE s.Status = 'ACTIVE';
GO

PRINT 'Indexes and views created.';
GO
