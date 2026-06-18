-- ============================================================
--  Residential Cleaning Services — Table Definitions
--  Run after 01_create_database.sql
-- ============================================================

USE ResidentPortal;
GO

-- ── 1. Buildings ─────────────────────────────────────────────
CREATE TABLE cleaning.Buildings (
    BuildingId      INT             NOT NULL IDENTITY(1,1),
    BuildingCode    NVARCHAR(20)    NOT NULL,
    BuildingName    NVARCHAR(120)   NOT NULL,
    Address         NVARCHAR(250)   NOT NULL,
    City            NVARCHAR(80)    NOT NULL,
    StateCode       CHAR(2)         NOT NULL,
    ZipCode         CHAR(10)        NOT NULL,
    IsActive        BIT             NOT NULL CONSTRAINT DF_Buildings_IsActive DEFAULT 1,
    CreatedAt       DATETIME2(0)    NOT NULL CONSTRAINT DF_Buildings_CreatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_Buildings PRIMARY KEY (BuildingId),
    CONSTRAINT UQ_Buildings_Code UNIQUE (BuildingCode)
);
GO

-- ── 2. Units ─────────────────────────────────────────────────
CREATE TABLE cleaning.Units (
    UnitId          INT             NOT NULL IDENTITY(1,1),
    BuildingId      INT             NOT NULL,
    UnitNumber      NVARCHAR(20)    NOT NULL,
    Floor           SMALLINT        NULL,
    Bedrooms        TINYINT         NOT NULL,   -- 0 = Studio
    Bathrooms       DECIMAL(3,1)    NOT NULL,
    SquareFeet      SMALLINT        NULL,
    IsActive        BIT             NOT NULL CONSTRAINT DF_Units_IsActive DEFAULT 1,
    CONSTRAINT PK_Units          PRIMARY KEY (UnitId),
    CONSTRAINT FK_Units_Building FOREIGN KEY (BuildingId) REFERENCES cleaning.Buildings(BuildingId),
    CONSTRAINT UQ_Units_Number   UNIQUE (BuildingId, UnitNumber),
    CONSTRAINT CK_Units_Beds     CHECK (Bedrooms BETWEEN 0 AND 10),
    CONSTRAINT CK_Units_Baths    CHECK (Bathrooms BETWEEN 0.5 AND 10.0)
);
GO

-- ── 3. Residents ─────────────────────────────────────────────
CREATE TABLE cleaning.Residents (
    ResidentId      INT             NOT NULL IDENTITY(1,1),
    UnitId          INT             NOT NULL,
    FirstName       NVARCHAR(80)    NOT NULL,
    LastName        NVARCHAR(80)    NOT NULL,
    Email           NVARCHAR(200)   NOT NULL,
    Phone           NVARCHAR(30)    NULL,
    LeaseStart      DATE            NOT NULL,
    LeaseEnd        DATE            NULL,
    IsActive        BIT             NOT NULL CONSTRAINT DF_Residents_IsActive DEFAULT 1,
    CreatedAt       DATETIME2(0)    NOT NULL CONSTRAINT DF_Residents_CreatedAt DEFAULT SYSUTCDATETIME(),
    UpdatedAt       DATETIME2(0)    NOT NULL CONSTRAINT DF_Residents_UpdatedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_Residents         PRIMARY KEY (ResidentId),
    CONSTRAINT FK_Residents_Unit    FOREIGN KEY (UnitId) REFERENCES cleaning.Units(UnitId),
    CONSTRAINT UQ_Residents_Email   UNIQUE (Email)
);
GO

-- ── 4. Service plans (lookup / seed data) ────────────────────
CREATE TABLE cleaning.ServicePlans (
    PlanId          INT             NOT NULL IDENTITY(1,1),
    PlanCode        NVARCHAR(30)    NOT NULL,
    PlanName        NVARCHAR(100)   NOT NULL,
    FrequencyType   NVARCHAR(20)    NOT NULL,   -- WEEKLY | BIWEEKLY | MONTHLY | ONETIME
    VisitsPerMonth  TINYINT         NOT NULL,
    IsRecurring     BIT             NOT NULL,
    SortOrder       TINYINT         NOT NULL CONSTRAINT DF_ServicePlans_Sort DEFAULT 99,
    IsActive        BIT             NOT NULL CONSTRAINT DF_ServicePlans_Active DEFAULT 1,
    CONSTRAINT PK_ServicePlans      PRIMARY KEY (PlanId),
    CONSTRAINT UQ_ServicePlans_Code UNIQUE (PlanCode),
    CONSTRAINT CK_FrequencyType     CHECK (FrequencyType IN ('WEEKLY','BIWEEKLY','MONTHLY','ONETIME'))
);
GO

-- ── 5. Cleaning subscriptions (recurring plans) ───────────────
CREATE TABLE cleaning.Subscriptions (
    SubscriptionId  INT             NOT NULL IDENTITY(1,1),
    ResidentId      INT             NOT NULL,
    PlanId          INT             NOT NULL,
    StartDate       DATE            NOT NULL,
    EndDate         DATE            NULL,
    Status          NVARCHAR(20)    NOT NULL CONSTRAINT DF_Subscriptions_Status DEFAULT 'ACTIVE',
    CreatedAt       DATETIME2(0)    NOT NULL CONSTRAINT DF_Subscriptions_CreatedAt DEFAULT SYSUTCDATETIME(),
    CancelledAt     DATETIME2(0)    NULL,
    CancelReason    NVARCHAR(500)   NULL,
    CONSTRAINT PK_Subscriptions         PRIMARY KEY (SubscriptionId),
    CONSTRAINT FK_Subscriptions_Resident FOREIGN KEY (ResidentId) REFERENCES cleaning.Residents(ResidentId),
    CONSTRAINT FK_Subscriptions_Plan     FOREIGN KEY (PlanId)     REFERENCES cleaning.ServicePlans(PlanId),
    CONSTRAINT CK_Subscriptions_Status   CHECK (Status IN ('ACTIVE','PAUSED','CANCELLED','COMPLETED'))
);
GO

-- ── 6. Bookings ───────────────────────────────────────────────
CREATE TABLE cleaning.Bookings (
    BookingId           INT             NOT NULL IDENTITY(1,1),
    ConfirmationNumber  NVARCHAR(20)    NOT NULL,
    ResidentId          INT             NOT NULL,
    SubscriptionId      INT             NULL,       -- NULL for one-time bookings
    PlanId              INT             NOT NULL,
    ScheduledDate       DATE            NOT NULL,
    TimeWindowStart     TIME(0)         NOT NULL,
    TimeWindowEnd       TIME(0)         NOT NULL,
    Bedrooms            NVARCHAR(30)    NOT NULL,
    Bathrooms           NVARCHAR(30)    NOT NULL,
    SpecialInstructions NVARCHAR(1000)  NULL,
    Status              NVARCHAR(20)    NOT NULL CONSTRAINT DF_Bookings_Status DEFAULT 'SCHEDULED',
    AssignedTeamId      INT             NULL,
    CreatedAt           DATETIME2(0)    NOT NULL CONSTRAINT DF_Bookings_CreatedAt DEFAULT SYSUTCDATETIME(),
    UpdatedAt           DATETIME2(0)    NOT NULL CONSTRAINT DF_Bookings_UpdatedAt DEFAULT SYSUTCDATETIME(),
    CompletedAt         DATETIME2(0)    NULL,
    CancelledAt         DATETIME2(0)    NULL,
    CancelReason        NVARCHAR(500)   NULL,
    CONSTRAINT PK_Bookings                  PRIMARY KEY (BookingId),
    CONSTRAINT UQ_Bookings_Confirmation     UNIQUE (ConfirmationNumber),
    CONSTRAINT FK_Bookings_Resident         FOREIGN KEY (ResidentId)     REFERENCES cleaning.Residents(ResidentId),
    CONSTRAINT FK_Bookings_Subscription     FOREIGN KEY (SubscriptionId) REFERENCES cleaning.Subscriptions(SubscriptionId),
    CONSTRAINT FK_Bookings_Plan             FOREIGN KEY (PlanId)         REFERENCES cleaning.ServicePlans(PlanId),
    CONSTRAINT CK_Bookings_Status           CHECK (Status IN ('SCHEDULED','IN_PROGRESS','COMPLETED','CANCELLED','NO_SHOW')),
    CONSTRAINT CK_Bookings_TimeWindow       CHECK (TimeWindowEnd > TimeWindowStart)
);
GO

-- ── 7. Cleaning teams ─────────────────────────────────────────
CREATE TABLE cleaning.Teams (
    TeamId          INT             NOT NULL IDENTITY(1,1),
    TeamName        NVARCHAR(80)    NOT NULL,
    BuildingId      INT             NULL,       -- NULL = floater across buildings
    IsActive        BIT             NOT NULL CONSTRAINT DF_Teams_Active DEFAULT 1,
    CONSTRAINT PK_Teams             PRIMARY KEY (TeamId),
    CONSTRAINT FK_Teams_Building    FOREIGN KEY (BuildingId) REFERENCES cleaning.Buildings(BuildingId)
);
GO

ALTER TABLE cleaning.Bookings
    ADD CONSTRAINT FK_Bookings_Team FOREIGN KEY (AssignedTeamId) REFERENCES cleaning.Teams(TeamId);
GO

-- ── 8. Booking status audit log ───────────────────────────────
CREATE TABLE cleaning.BookingStatusLog (
    LogId           INT             NOT NULL IDENTITY(1,1),
    BookingId       INT             NOT NULL,
    OldStatus       NVARCHAR(20)    NULL,
    NewStatus       NVARCHAR(20)    NOT NULL,
    ChangedBy       NVARCHAR(100)   NOT NULL,
    ChangedAt       DATETIME2(0)    NOT NULL CONSTRAINT DF_BookingStatusLog_ChangedAt DEFAULT SYSUTCDATETIME(),
    Notes           NVARCHAR(500)   NULL,
    CONSTRAINT PK_BookingStatusLog      PRIMARY KEY (LogId),
    CONSTRAINT FK_BookingStatusLog_Bkng FOREIGN KEY (BookingId) REFERENCES cleaning.Bookings(BookingId)
);
GO

-- ── 9. Resident reviews ───────────────────────────────────────
CREATE TABLE cleaning.Reviews (
    ReviewId        INT             NOT NULL IDENTITY(1,1),
    BookingId       INT             NOT NULL,
    ResidentId      INT             NOT NULL,
    Rating          TINYINT         NOT NULL,
    Comments        NVARCHAR(1000)  NULL,
    SubmittedAt     DATETIME2(0)    NOT NULL CONSTRAINT DF_Reviews_SubmittedAt DEFAULT SYSUTCDATETIME(),
    CONSTRAINT PK_Reviews           PRIMARY KEY (ReviewId),
    CONSTRAINT UQ_Reviews_Booking   UNIQUE (BookingId),
    CONSTRAINT FK_Reviews_Booking   FOREIGN KEY (BookingId)   REFERENCES cleaning.Bookings(BookingId),
    CONSTRAINT FK_Reviews_Resident  FOREIGN KEY (ResidentId)  REFERENCES cleaning.Residents(ResidentId),
    CONSTRAINT CK_Reviews_Rating    CHECK (Rating BETWEEN 1 AND 5)
);
GO

PRINT 'All tables created successfully.';
GO
