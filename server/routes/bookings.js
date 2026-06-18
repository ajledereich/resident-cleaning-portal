const express = require('express');
const router = express.Router();
const { getPool, sql } = require('../db');
const requireAuth = require('../middleware/requireAuth');

router.use(requireAuth);

// POST /api/bookings — create a booking (calls usp_CreateBooking)
router.post('/', async (req, res) => {
  const {
    serviceType,
    preferredDate,
    timeWindow,
    bedrooms,
    bathrooms,
    specialInstructions,
  } = req.body;

  const residentId = req.resident.residentId;

  if (!serviceType || !preferredDate || !timeWindow) {
    return res.status(400).json({ error: 'Missing required fields.' });
  }

  // Parse "8 AM – 10 AM" into TIME values
  const [startStr, endStr] = timeWindow.split('–').map(s => s.trim());
  const timeWindowStart = parseTime(startStr);
  const timeWindowEnd   = parseTime(endStr);

  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('ResidentId',          sql.Int,          residentId)
      .input('PlanCode',            sql.NVarChar(30),  serviceType)
      .input('ScheduledDate',       sql.Date,          preferredDate)
      .input('TimeWindowStart',     sql.Time,          timeWindowStart)
      .input('TimeWindowEnd',       sql.Time,          timeWindowEnd)
      .input('Bedrooms',            sql.NVarChar(30),  bedrooms)
      .input('Bathrooms',           sql.NVarChar(30),  bathrooms)
      .input('SpecialInstructions', sql.NVarChar(1000), specialInstructions || null)
      .output('ConfirmationNumber', sql.NVarChar(20))
      .execute('cleaning.usp_CreateBooking');

    res.status(201).json({ confirmationNumber: result.output.ConfirmationNumber });
  } catch (err) {
    console.error('CreateBooking error:', err);
    if (err.number === 50002) {
      return res.status(409).json({ error: 'You already have a booking on that date.' });
    }
    res.status(500).json({ error: 'Booking could not be created. Please try again.' });
  }
});

// GET /api/bookings?residentId=1&includePast=false
router.get('/', async (req, res) => {
  const { residentId, includePast = '0' } = req.query;
  if (!residentId) return res.status(400).json({ error: 'residentId is required.' });

  try {
    const pool = await getPool();
    const result = await pool.request()
      .input('ResidentId',  sql.Int, parseInt(residentId, 10))
      .input('IncludePast', sql.Bit, includePast === 'true' || includePast === '1' ? 1 : 0)
      .execute('cleaning.usp_GetResidentBookings');

    res.json(result.recordset);
  } catch (err) {
    console.error('GetResidentBookings error:', err);
    res.status(500).json({ error: 'Could not retrieve bookings.' });
  }
});

// Helper: "8 AM" → Date object with that time (required by sql.Time)
function parseTime(str) {
  const match = str.match(/(\d+)\s*(AM|PM)/i);
  let hour = match ? parseInt(match[1], 10) : 8;
  const period = match ? match[2].toUpperCase() : 'AM';
  if (period === 'PM' && hour !== 12) hour += 12;
  if (period === 'AM' && hour === 12) hour = 0;
  const d = new Date(1970, 0, 1, hour, 0, 0, 0);
  return d;
}

module.exports = router;
