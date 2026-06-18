-- ============================================================
--  Residential Cleaning Services — Database Creation
--  SQL Server 2019+
--  Run this script as a sysadmin / db_creator role.
-- ============================================================

USE master;
GO

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'ResidentPortal')
BEGIN
    CREATE DATABASE ResidentPortal
        COLLATE SQL_Latin1_General_CP1_CI_AS;
END
GO

USE ResidentPortal;
GO

-- ── Schema ───────────────────────────────────────────────────
IF NOT EXISTS (SELECT 1 FROM sys.schemas WHERE name = 'cleaning')
    EXEC('CREATE SCHEMA cleaning');
GO
