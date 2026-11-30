// =============================================
// routes/drivers.js
// =============================================
// This file handles caregiver driving offers
//
// GET    /api/drivers/:appointmentId
//        → see who is driving to an appointment
//
// POST   /api/drivers/offer
//        → caregiver offers to drive
//
// PUT    /api/drivers/accept/:appointmentId
//        → caregiver accepts to drive
//        → handles CAP theorem conflict:
//          if two caregivers accept at the same
//          time both are marked as conflict
//
// DELETE /api/drivers/cancel/:appointmentId
//        → caregiver cancels their drive offer
//
// All routes require the user to be logged in
// =============================================

// =============================================
// routes/drivers.js
// Caregiver driving offers for appointments
// =============================================

const express = require('express');
const router = express.Router();
const pool = require('../db');
const { verifyToken, verifyCaregiver } = require('../middleware/authMiddleware');
const { sendDriverAcceptedEmail, sendConflictNotification, sendDriverCancelledEmail } = require('../services/emailService');
// GET /api/drivers/:appointmentId
// Shows everyone who offered to drive to this appointment
router.get('/:appointmentId', verifyToken, async (req, res) => {
  try {
    const { appointmentId } = req.params;

    const result = await pool.query(
      `SELECT ad.*, u.first_name, u.last_name, cp.can_drive
       FROM appointment_drivers ad
       JOIN users u ON ad.caregiver_id = u.id
       JOIN caregiver_profiles cp ON cp.user_id = u.id
       WHERE ad.appointment_id = $1
       AND ad.status != 'cancelled'
       ORDER BY ad.offered_at ASC`,
      [appointmentId]
    );

  res.status(200).json(result.rows);
  } catch (error) {
    console.error('Get drivers error:', error.message);
    res.status(500).json({ error: 'Server error getting drivers' });
  }
});

// POST /api/drivers/offer
// A caregiver says "I can drive to this appointment"
router.post('/offer', verifyToken, verifyCaregiver, async (req, res) => {
  try {
    const caregiverId = req.user.id;
    const { appointment_id } = req.body;

    if (!appointment_id) {
      return res.status(400).json({ error: 'Please provide appointment_id' });
    }

    // Stop duplicate offers from the same caregiver
    const existing = await pool.query(
      `SELECT * FROM appointment_drivers
       WHERE appointment_id = $1 AND caregiver_id = $2`,
      [appointment_id, caregiverId]
    );

    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'You have already made an offer for this appointment' });
    }

    // Save the offer (status starts as 'offered')
    const result = await pool.query(
      `INSERT INTO appointment_drivers (appointment_id, caregiver_id, status)
       VALUES ($1, $2, 'offered')
       RETURNING *`,
      [appointment_id, caregiverId]
    );

    res.status(201).json({
      message: 'Drive offer created successfully!',
      offer: result.rows[0]
    });
  } catch (error) {
    console.error('Offer drive error:', error.message);
    res.status(500).json({ error: 'Server error creating drive offer' });
  }
});

// PUT /api/drivers/accept/:appointmentId
// Caregiver says "I will drive".
// A transaction + lock stops two caregivers both being accepted.
router.put('/accept/:appointmentId', verifyToken, verifyCaregiver, async (req, res) => {
  const caregiverId = req.user.id;
  const { appointmentId } = req.params;
  let client;

  try {
    client = await pool.connect();
    await client.query('BEGIN');

    // Is someone already the accepted driver?
    // FOR UPDATE locks these rows until we finish
    const accepted = await client.query(
      `SELECT * FROM appointment_drivers
       WHERE appointment_id = $1 AND status = 'accepted'
       FOR UPDATE`,
      [appointmentId]
    );
        // Someone already accepted -> mark BOTH caregivers as conflict
    if (accepted.rows.length > 0) {
      const otherCaregiverId = accepted.rows[0].caregiver_id;

      await client.query(
        `UPDATE appointment_drivers SET status = 'conflict'
         WHERE appointment_id = $1 AND caregiver_id IN ($2, $3)`,
        [appointmentId, otherCaregiverId, caregiverId]
      );

      await client.query('COMMIT');

      // Email both caregivers (a failed email must not break the response)
      try {
        const details = await pool.query(
          `SELECT a.title, a.appointment_time, a.location,
                  u1.email AS email1, u2.email AS email2
           FROM appointments a
           JOIN users u1 ON u1.id = $1
           JOIN users u2 ON u2.id = $2
           WHERE a.id = $3`,
          [otherCaregiverId, caregiverId, appointmentId]
        );

        if (details.rows.length > 0) {
          const d = details.rows[0];
          await sendConflictNotification(d.email1, d.email2, {
            title: d.title,
            appointment_time: d.appointment_time,
            location: d.location
          });
        }
      } catch (emailError) {
        console.error('Conflict email error:', emailError.message);
      }

      return res.status(409).json({
        error: 'Conflict! Another caregiver accepted at the same time. Please contact each other to decide who will drive.',
        status: 'conflict'
      });
    }

        // Nobody accepted yet -> this caregiver becomes the driver
    await client.query(
      `UPDATE appointment_drivers SET status = 'accepted'
       WHERE appointment_id = $1 AND caregiver_id = $2`,
      [appointmentId, caregiverId]
    );

    await client.query('COMMIT');

    // Tell the patient who is driving (a failed email must not break the response)
    try {
      const details = await pool.query(
        `SELECT p.email AS patient_email, p.first_name AS patient_name,
                c.first_name AS caregiver_first, c.last_name AS caregiver_last,
                a.title, a.appointment_time, a.location
         FROM appointments a
         JOIN users p ON p.id = a.patient_id
         JOIN users c ON c.id = $1
         WHERE a.id = $2`,
        [caregiverId, appointmentId]
      );

      if (details.rows.length > 0) {
        const d = details.rows[0];
        await sendDriverAcceptedEmail({
          patientEmail: d.patient_email,
          patientName: d.patient_name,
          caregiverName: `${d.caregiver_first} ${d.caregiver_last}`,
          appointmentTitle: d.title,
          appointmentTime: d.appointment_time,
          location: d.location
        });
      }
    } catch (emailError) {
      console.error('Driver accepted email error:', emailError.message);
    }

    res.status(200).json({
      message: 'You have accepted to drive to this appointment!',
      status: 'accepted'
    });

  } catch (error) {
    // Something broke -> undo everything
    if (client) await client.query('ROLLBACK');
    console.error('Accept drive error:', error.message);
    res.status(500).json({ error: 'Server error accepting drive' });
  } finally {
    // Always give the connection back
    if (client) client.release();
  }
});
// DELETE /api/drivers/cancel/:appointmentId
// Caregiver backs out of driving
router.delete('/cancel/:appointmentId', verifyToken, verifyCaregiver, async (req, res) => {
  try {
    const caregiverId = req.user.id;
    const { appointmentId } = req.params;

    // Make sure this caregiver actually has an offer
    const existing = await pool.query(
      `SELECT * FROM appointment_drivers
       WHERE appointment_id = $1 AND caregiver_id = $2`,
      [appointmentId, caregiverId]
    );

    if (existing.rows.length === 0) {
      return res.status(404).json({ error: 'Drive offer not found' });
    }

    // Remember if they were the confirmed driver (before we change it)
    const wasAccepted = existing.rows[0].status === 'accepted';

    // Keep the row, just mark it cancelled
    await pool.query(
      `UPDATE appointment_drivers SET status = 'cancelled'
       WHERE appointment_id = $1 AND caregiver_id = $2`,
      [appointmentId, caregiverId]
    );

    // Only tell the patient if the confirmed driver backed out
    if (wasAccepted) {
      try {
        const details = await pool.query(
          `SELECT p.email AS patient_email, p.first_name AS patient_name,
                  c.first_name AS caregiver_first, c.last_name AS caregiver_last,
                  a.title, a.appointment_time, a.location
           FROM appointments a
           JOIN users p ON p.id = a.patient_id
           JOIN users c ON c.id = $1
           WHERE a.id = $2`,
          [caregiverId, appointmentId]
        );

        if (details.rows.length > 0) {
          const d = details.rows[0];
          await sendDriverCancelledEmail({
            patientEmail: d.patient_email,
            patientName: d.patient_name,
            caregiverName: `${d.caregiver_first} ${d.caregiver_last}`,
            appointmentTitle: d.title,
            appointmentTime: d.appointment_time,
            location: d.location
          });
        }
      } catch (emailError) {
        console.error('Driver cancelled email error:', emailError.message);
      }
    }

    res.status(200).json({ message: 'Drive offer cancelled successfully!' });
    } catch (error) {
    console.error('Cancel drive error:', error.message);
    res.status(500).json({ error: 'Server error cancelling drive' });
  }
});

module.exports = router;
