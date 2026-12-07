
// Bring in the four email templates (what each email says).
const { reminderTemplate } = require('./emailTemplates/reminder');
const { driverAcceptedTemplate } = require('./emailTemplates/driverAccepted');
const { conflictTemplate } = require('./emailTemplates/conflict');
const { newAppointmentTemplate } = require('./emailTemplates/newAppointment');
const { driverCancelledTemplate } = require('./emailTemplates/driverCancelled');
const { buildInvite } = require('./calendarInvite');
// Who the email is from.
// FROM_EMAIL is read from your Render settings, not typed here.
const FROM_EMAIL = process.env.BREVO_FROM_EMAIL;
const FROM_NAME = 'AppointMate';

// Sends ONE email through Brevo.
// Every email in this file will use this function.
const sendEmail = async ({ to, subject, html, attachments }) => {
  // Brevo wants recipients as a list: [{ email: "a@b.com" }]
  const recipients = (Array.isArray(to) ? to : [to]).map((email) => ({ email }));

  // Send the request to Brevo's web address (their API)
  const response = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': process.env.BREVO_API_KEY,
      'content-type': 'application/json',
      accept: 'application/json'
    },
        body: JSON.stringify({
      sender: { name: FROM_NAME, email: FROM_EMAIL },
      to: recipients,
      subject,
      htmlContent: html,
      // Only add attachments if we were given some
      ...(attachments && { attachment: attachments })
    })
  });

  // If Brevo said no, stop and show the reason
  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Brevo error ${response.status}: ${text}`);
  }
};

// Turns a date into readable Toronto time.
// Example: "Saturday, November 28, 2026 at 7:00 p.m."
const formatTime = (value) =>
  new Date(value).toLocaleString('en-CA', {
    timeZone: 'America/Toronto',
    dateStyle: 'full',
    timeStyle: 'short'
  });

// Sends the reminder email (Remind button + daily job).
// No try/catch on purpose: if Brevo fails, the error
// travels up so the button can show it.
const sendReminderEmail = async ({
  email, name, appointmentTitle, appointmentTime, location, role
}) => {
  // 1. Ask the template to build the email (subject + html)
  const { subject, html } = reminderTemplate({
    name,
    appointmentTitle,
    appointmentTime: formatTime(appointmentTime),
    location,
    role
  });

  // 2. Send it
  await sendEmail({ to: email, subject, html });
  console.log(`Reminder email sent to ${email}`);
};

// Tells the patient their driver is confirmed.
// This one HAS a try/catch: if the email fails we only log it,
// so a caregiver can still accept the drive.
const sendDriverAcceptedEmail = async ({
  patientEmail, patientName, caregiverName,
  appointmentTitle, appointmentTime, location
}) => {
  try {
    const { subject, html } = driverAcceptedTemplate({
      patientName,
      caregiverName,
      appointmentTitle,
      appointmentTime: formatTime(appointmentTime),
      location
    });

    await sendEmail({ to: patientEmail, subject, html });
    console.log(`Driver accepted email sent to ${patientEmail}`);
  } catch (error) {
    console.error('Driver accepted email error:', error.message);
  }
};


// Tells two caregivers they both accepted the same drive.
// Also has a try/catch, for the same reason as piece 6.
// "appointment" looks like: { title, appointment_time }
const sendConflictNotification = async (caregiver1Email, caregiver2Email, appointment) => {
  try {
    const { subject, html } = conflictTemplate({
      appointmentTitle: appointment.title,
      appointmentTime: formatTime(appointment.appointment_time)
    });

    // "to" can be a list, so both caregivers get the same email
    await sendEmail({ to: [caregiver1Email, caregiver2Email], subject, html });
    console.log('Conflict notification sent');
  } catch (error) {
    console.error('Conflict email error:', error.message);
  }
};

// Tells caregivers a new appointment was added.
// "recipients" is a LIST of caregiver emails.
// "appointment" looks like: { title, appointment_time, location }
// Has a try/catch so a failed email never blocks creating the appointment.
const sendAppointmentNotification = async (recipients, appointment) => {
  try {
    const { subject, html } = newAppointmentTemplate({
      appointmentTitle: appointment.title,
      appointmentTime: formatTime(appointment.appointment_time),
      location: appointment.location
    });
    // Build the calendar invite and attach it (Brevo wants base64 text)
    const invite = buildInvite(appointment);
    const attachments = [{
      name: 'appointment.ics',
      content: Buffer.from(invite).toString('base64')
    }];

    await sendEmail({ to: recipients, subject, html, attachments });
    console.log('New appointment email sent');
  } catch (error) {
    console.error('Email notification error:', error.message);
  }
};
// Tells the patient their driver cancelled
const sendDriverCancelledEmail = async ({
  patientEmail, patientName, caregiverName, appointmentTitle, appointmentTime, location
}) => {
  try {
    const { subject, html } = driverCancelledTemplate({
      patientName,
      caregiverName,
      appointmentTitle,
      appointmentTime: formatTime(appointmentTime),
      location
    });

    await sendEmail({ to: patientEmail, subject, html });
    console.log(`Driver cancelled email sent to ${patientEmail}`);
  } catch (error) {
    // A failed email must never break the cancel action
    console.error('Driver cancelled email error:', error.message);
  }
};

// Share these four functions with the rest of your app.
// Without this line, other files can't use them.
module.exports = {
  sendReminderEmail,
  sendDriverAcceptedEmail,
  sendConflictNotification,
  sendAppointmentNotification,
  sendDriverCancelledEmail
};