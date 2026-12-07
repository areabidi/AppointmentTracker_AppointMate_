// =============================================
// services/calendarInvite.js
// =============================================
// Builds a calendar invite (.ics text) for one appointment.
// Gmail, Apple and Outlook all understand this format.

// Turns a date into calendar format: 20261130T082200Z
const toIcsDate = (value) =>
  new Date(value).toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

// Calendar text needs a few characters "escaped"
const escapeIcs = (text = '') =>
  String(text)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');

// appointment looks like: { id, title, location, appointment_time }
const buildInvite = ({ id, title, location, appointment_time }) => {
  const start = new Date(appointment_time);
  // We don't store an end time, so we assume 1 hour
  const end = new Date(start.getTime() + 60 * 60 * 1000);

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AppointMate//EN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${id}@appointmate`,
    `DTSTAMP:${toIcsDate(new Date())}`,
    `DTSTART:${toIcsDate(start)}`,
    `DTEND:${toIcsDate(end)}`,
    `SUMMARY:${escapeIcs(title)}`,
    location ? `LOCATION:${escapeIcs(location)}` : null,
    'END:VEVENT',
    'END:VCALENDAR'
  ].filter(Boolean).join('\r\n');
};

module.exports = { buildInvite };