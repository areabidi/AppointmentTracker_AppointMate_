// =============================================
// emailTemplates/driverCancelled.js
// =============================================
// What the "driver cancelled" email says.
// Sent to the patient. Returns { subject, html }.

const { esc, wrap, detailsBox } = require('./helpers');

const driverCancelledTemplate = ({
  patientName, caregiverName, appointmentTitle, appointmentTime, location
}) => ({
  subject: `${caregiverName} can no longer drive you to your appointment`,
  html: wrap(`
    <h2 style="color: #b91c1c;">Driver Cancelled</h2>
    <p>Hi ${esc(patientName)},</p>
    <p><strong>${esc(caregiverName)}</strong> can no longer drive you to your appointment. You may need a new driver.</p>
    ${detailsBox(`
      <p><strong>Appointment:</strong> ${esc(appointmentTitle)}</p>
      <p><strong>When:</strong> ${esc(appointmentTime)}</p>
      ${location ? `<p><strong>Where:</strong> ${esc(location)}</p>` : ''}
    `)}
  `)
});

module.exports = { driverCancelledTemplate };