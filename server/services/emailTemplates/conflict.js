// =============================================
// emailTemplates/conflict.js
// =============================================
// What the "driver conflict" email says.
// Sent to both caregivers. Returns { subject, html }.

const { esc, wrap, detailsBox } = require('./helpers');

const conflictTemplate = ({ appointmentTitle, appointmentTime }) => ({
  subject: `Driver conflict: ${appointmentTitle}`,
  html: wrap(`
    <h2 style="color: #c62828;">Driver Conflict</h2>
    <p>Two caregivers accepted to drive to the same appointment.</p>
    ${detailsBox(`
      <p><strong>Appointment:</strong> ${esc(appointmentTitle)}</p>
      <p><strong>When:</strong> ${esc(appointmentTime)}</p>
    `)}
    <p>Please contact each other to decide who will drive.</p>
  `)
});

module.exports = { conflictTemplate };