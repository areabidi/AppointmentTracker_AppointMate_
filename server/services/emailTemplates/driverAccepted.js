// =============================================
// emailTemplates/driverAccepted.js
// =============================================
// What the "driver confirmed" email says.
// Sent to the patient. Returns { subject, html }.

const { esc, wrap, detailsBox } = require('./helpers');

const driverAcceptedTemplate = ({
  patientName, caregiverName, appointmentTitle, appointmentTime, location
}) => ({
  subject: `${caregiverName} will drive you to your appointment`,
  html: wrap(`
    <h2 style="color: #0f3d35;">Driver Confirmed</h2>
    <p>Hi ${esc(patientName)},</p>
    <p><strong>${esc(caregiverName)}</strong> will take you to your appointment.</p>
    ${detailsBox(`
      <p><strong>Appointment:</strong> ${esc(appointmentTitle)}</p>
      <p><strong>When:</strong> ${esc(appointmentTime)}</p>
      ${location ? `<p><strong>Where:</strong> ${esc(location)}</p>` : ''}
      <p><strong>Driver:</strong> ${esc(caregiverName)}</p>
    `)}
  `)
});

module.exports = { driverAcceptedTemplate };