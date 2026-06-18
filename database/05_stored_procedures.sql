-- ============================================================
--  Residential Cleaning Services — Stored Procedures
--  Run after 02_create_tables.sql
-- ============================================================

USE ResidentPortal;
GO

-- ── usp_CreateBooking ─────────────────────────────────────────
-- Called by the portal API when a resident submits the booking form.
CREATE OR ALTER PROCEDURE cleaning.usp_CreateBooking
    @ResidentId         INT,
    @PlanCode           NVARCHAR(30),
    @ScheduledDate      DATE,
    @TimeWindowStart    TIME(0),
    @TimeWindowEnd      TIME(0),
    @Bedrooms           NVARCHAR(30),
    @Bathrooms          NVARCHAR(30),
    @SpecialInstructions NVARCHAR(1000) = NULL,
    @ConfirmationNumber NVARCHAR(20)   OUTPUT
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @PlanId INT;
    SELECT @PlanId = PlanId FROM cleaning.ServicePlans WHERE PlanCode = @PlanCode AND IsActive = 1;
    IF @PlanId IS NULL
        THROW 50001, 'Invalid or inactive plan code.', 1;

    -- Prevent double-booking same resident same day
    IF EXISTS (
        SELECT 1 FROM cleaning.Bookings
        WHERE ResidentId = @ResidentId
          AND ScheduledDate = @ScheduledDate
          AND Status NOT IN ('CANCELLED','NO_SHOW')
    )
        THROW 50002, 'A booking already exists for this resident on the selected date.', 1;

    SET @ConfirmationNumber = 'CLN-' + CAST(ABS(CHECKSUM(NEWID())) % 900000 + 100000 AS NVARCHAR(10));

    INSERT INTO cleaning.Bookings
        (ConfirmationNumber, ResidentId, PlanId, ScheduledDate,
         TimeWindowStart, TimeWindowEnd, Bedrooms, Bathrooms, SpecialInstructions)
    VALUES
        (@ConfirmationNumber, @ResidentId, @PlanId, @ScheduledDate,
         @TimeWindowStart, @TimeWindowEnd, @Bedrooms, @Bathrooms, @SpecialInstructions);

    INSERT INTO cleaning.BookingStatusLog (BookingId, OldStatus, NewStatus, ChangedBy)
    VALUES (SCOPE_IDENTITY(), NULL, 'SCHEDULED', 'SYSTEM');
END;
GO

-- ── usp_UpdateBookingStatus ───────────────────────────────────
CREATE OR ALTER PROCEDURE cleaning.usp_UpdateBookingStatus
    @BookingId  INT,
    @NewStatus  NVARCHAR(20),
    @ChangedBy  NVARCHAR(100),
    @Notes      NVARCHAR(500) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @OldStatus NVARCHAR(20);
    SELECT @OldStatus = Status FROM cleaning.Bookings WHERE BookingId = @BookingId;
    IF @OldStatus IS NULL
        THROW 50003, 'Booking not found.', 1;

    UPDATE cleaning.Bookings
    SET Status      = @NewStatus,
        UpdatedAt   = SYSUTCDATETIME(),
        CompletedAt = CASE WHEN @NewStatus = 'COMPLETED' THEN SYSUTCDATETIME() ELSE CompletedAt END,
        CancelledAt = CASE WHEN @NewStatus = 'CANCELLED' THEN SYSUTCDATETIME() ELSE CancelledAt END,
        CancelReason = CASE WHEN @NewStatus = 'CANCELLED' THEN @Notes ELSE CancelReason END
    WHERE BookingId = @BookingId;

    INSERT INTO cleaning.BookingStatusLog (BookingId, OldStatus, NewStatus, ChangedBy, Notes)
    VALUES (@BookingId, @OldStatus, @NewStatus, @ChangedBy, @Notes);
END;
GO

-- ── usp_GetResidentBookings ───────────────────────────────────
CREATE OR ALTER PROCEDURE cleaning.usp_GetResidentBookings
    @ResidentId INT,
    @IncludePast BIT = 0
AS
BEGIN
    SET NOCOUNT ON;

    SELECT
        b.BookingId,
        b.ConfirmationNumber,
        b.ScheduledDate,
        CONVERT(NVARCHAR(5), b.TimeWindowStart, 108) + ' – ' +
        CONVERT(NVARCHAR(5), b.TimeWindowEnd,   108) AS TimeWindow,
        b.Status,
        sp.PlanName,
        sp.FrequencyType,
        b.Bedrooms,
        b.Bathrooms,
        b.SpecialInstructions,
        t.TeamName AS AssignedTeam,
        rv.Rating,
        b.CreatedAt
    FROM cleaning.Bookings      b
    JOIN cleaning.ServicePlans  sp ON sp.PlanId   = b.PlanId
    LEFT JOIN cleaning.Teams    t  ON t.TeamId     = b.AssignedTeamId
    LEFT JOIN cleaning.Reviews  rv ON rv.BookingId = b.BookingId
    WHERE b.ResidentId = @ResidentId
      AND (@IncludePast = 1 OR b.ScheduledDate >= CAST(GETUTCDATE() AS DATE))
    ORDER BY b.ScheduledDate DESC;
END;
GO

-- ── usp_SubmitReview ──────────────────────────────────────────
CREATE OR ALTER PROCEDURE cleaning.usp_SubmitReview
    @BookingId  INT,
    @ResidentId INT,
    @Rating     TINYINT,
    @Comments   NVARCHAR(1000) = NULL
AS
BEGIN
    SET NOCOUNT ON;

    IF NOT EXISTS (
        SELECT 1 FROM cleaning.Bookings
        WHERE BookingId = @BookingId AND ResidentId = @ResidentId AND Status = 'COMPLETED'
    )
        THROW 50004, 'Review can only be submitted for completed bookings by the assigned resident.', 1;

    IF EXISTS (SELECT 1 FROM cleaning.Reviews WHERE BookingId = @BookingId)
        THROW 50005, 'A review has already been submitted for this booking.', 1;

    INSERT INTO cleaning.Reviews (BookingId, ResidentId, Rating, Comments)
    VALUES (@BookingId, @ResidentId, @Rating, @Comments);
END;
GO

-- ── usp_CreateSubscription ────────────────────────────────────
CREATE OR ALTER PROCEDURE cleaning.usp_CreateSubscription
    @ResidentId INT,
    @PlanCode   NVARCHAR(30),
    @StartDate  DATE
AS
BEGIN
    SET NOCOUNT ON;

    DECLARE @PlanId INT;
    SELECT @PlanId = PlanId FROM cleaning.ServicePlans
    WHERE PlanCode = @PlanCode AND IsRecurring = 1 AND IsActive = 1;

    IF @PlanId IS NULL
        THROW 50006, 'Invalid or non-recurring plan code.', 1;

    -- Cancel any existing active subscription for this resident
    UPDATE cleaning.Subscriptions
    SET Status = 'CANCELLED', CancelledAt = SYSUTCDATETIME(), CancelReason = 'Replaced by new subscription'
    WHERE ResidentId = @ResidentId AND Status = 'ACTIVE';

    INSERT INTO cleaning.Subscriptions (ResidentId, PlanId, StartDate)
    VALUES (@ResidentId, @PlanId, @StartDate);

    SELECT SCOPE_IDENTITY() AS SubscriptionId;
END;
GO

PRINT 'Stored procedures created.';
GO
