// =============================================
// emailTemplates/newAppointment.js
// =============================================
// What the "new appointment" email says.
// Sent to caregivers when a patient adds an
// appointment. Returns { subject, html }.

const { esc, wrap, detailsBox } = require('./helpers');

const newAppointmentTemplate = ({ appointmentTitle, appointmentTime, location }) => ({
  subject: `New appointment: ${appointmentTitle}`,
  html: wrap(`
    <h2 style="color: #0f3d35;">New Appointment</h2>
    ${detailsBox(`
      <p><strong>Appointment:</strong> ${esc(appointmentTitle)}</p>
      <p><strong>When:</strong> ${esc(appointmentTime)}</p>
      ${location ? `<p><strong>Where:</strong> ${esc(location)}</p>` : ''}
    `)}
    <p>Open AppointMate to see details.</p>
  `)
});

module.exports = { newAppointmentTemplate };