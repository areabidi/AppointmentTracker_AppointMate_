// =============================================
// routes/email.js
// =============================================
// Handles manual email triggers
//
// POST /api/email/reminder/:id
//      → sends a reminder for one appointment to
//        whoever clicked the 📧 Remind button
//
// Requires the user to be logged in
// =============================================

const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middleware/authMiddleware');
const { sendManualReminder } = require('../services/reminderService');

// POST /api/email/reminder/:id
router.post('/reminder/:id', verifyToken, async (req, res) => {
  try {
    const appointment = await sendManualReminder(req.params.id, req.user.id);
    res.status(200).json({ message: 'Reminder sent successfully!', appointment });
  } catch (error) {
    console.error('Manual reminder error:', error.message);
    res.status(500).json({ error: 'Failed to send reminder' });
  }
});

module.exports = router;