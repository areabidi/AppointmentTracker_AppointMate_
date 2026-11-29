// =============================================
// emailTemplates/reminder.js
// =============================================
// What the reminder email says.
// Returns { subject, html }. Does not send.

const { esc, wrap, detailsBox } = require('./helpers');

const reminderTemplate = ({ name, appointmentTitle, appointmentTime, location, role }) => ({
  subject: `Reminder: ${appointmentTitle}`,
  html: wrap(`
    <h2 style="color: #0f3d35;">Appointment Reminder</h2>
    <p>Hi ${esc(name)},</p>
    <p>You have an upcoming appointment.</p>
    ${detailsBox(`
      <p><strong>Appointment:</strong> ${esc(appointmentTitle)}</p>
      <p><strong>When:</strong> ${esc(appointmentTime)}</p>
      ${location ? `<p><strong>Where:</strong> ${esc(location)}</p>` : ''}
    `)}
    <p>${role === 'caregiver'
      ? 'Please make sure you arrive on time to pick up your patient.'
      : 'Please make sure you are ready on time.'}</p>
  `)
});

module.exports = { reminderTemplate };