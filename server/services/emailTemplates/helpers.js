// =============================================
// emailTemplates/helpers.js
// =============================================
// Shared building blocks for all email templates.
// Nothing here sends email (emailService.js does).

// Makes user text safe in HTML.
// Example: esc('<b>Hi</b>') → '&lt;b&gt;Hi&lt;/b&gt;'
const esc = (s = '') =>
  String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));

// Outer frame: same font, width, and footer on every email.
const wrap = (inner) => `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
    ${inner}
    <p style="color: #888; font-size: 12px;">Sent by AppointMate</p>
  </div>`;

// Grey box for appointment details.
const detailsBox = (rows) => `
  <div style="background: #f5f5f5; border-radius: 8px; padding: 1rem; margin: 1rem 0;">
    ${rows}
  </div>`;

// Share these with the other template files.
module.exports = { esc, wrap, detailsBox };