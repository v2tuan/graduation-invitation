/**
 * Google Apps Script backend for HCM-UTE Graduation Invitation (RSVP & Public Guestbook)
 *
 * SETUP INSTRUCTIONS:
 * 1. Create a new Google Sheet (e.g., "Graduation RSVP & Wishes 2027").
 * 2. Open Extensions -> Apps Script.
 * 3. Paste this entire file into Code.gs and click Save.
 * 4. Click Deploy -> New deployment -> Select type: Web app.
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 5. Click Deploy, authorize permissions, and copy the Web App URL.
 * 6. Put that URL into .env.local (local) and Vercel Environment Variables as:
 *    VITE_GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/.../exec
 */

const SHEET_NAME = 'RSVP_Wishes';
const HEADERS = [
  'Timestamp',
  'GuestSlug',
  'Name',
  'Group',
  'Attendance',
  'GuestCount',
  'Wish',
  'Visible',
];

function getOrCreateSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}

/**
 * GET: Returns all public wishes (newest first) for the Guestbook.
 * Set Visible = "NO" in Google Sheets to hide any unwanted entry.
 */
function doGet() {
  try {
    const sheet = getOrCreateSheet();
    const lastRow = sheet.getLastRow();
    if (lastRow <= 1) {
      return jsonResponse({ ok: true, wishes: [] });
    }

    const rows = sheet.getRange(2, 1, lastRow - 1, HEADERS.length).getValues();
    const wishes = rows
      .map((row, idx) => ({
        id: `row-${idx + 2}`,
        timestamp: row[0] ? new Date(row[0]).toISOString() : '',
        guestSlug: String(row[1] || ''),
        name: String(row[2] || '').trim(),
        group: String(row[3] || '').trim(),
        attendance: String(row[4] || '').trim(),
        guestCount: Number(row[5] || 1),
        wish: String(row[6] || '').trim(),
        visible: String(row[7] || 'YES').trim().toUpperCase(),
      }))
      .filter((item) => item.visible !== 'NO' && item.wish.length > 0)
      .reverse();

    return jsonResponse({ ok: true, wishes });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}

/**
 * POST: Records a new RSVP and/or Wish.
 * Frontend sends Content-Type: text/plain;charset=utf-8 to avoid CORS preflight.
 */
function doPost(e) {
  try {
    const raw = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const data = JSON.parse(raw);

    const name = String(data.name || '').trim().slice(0, 120);
    const guestSlug = String(data.guestSlug || 'general').trim().slice(0, 80);
    const group = String(data.group || 'general').trim().slice(0, 40);
    const attendance =
      data.attendance === 'declining' ? 'declining' : 'attending';
    const guestCount =
      attendance === 'attending'
        ? Math.min(10, Math.max(1, Number(data.guestCount) || 1))
        : 0;
    const wish = String(data.wish || '').trim().slice(0, 1000);

    if (!name) {
      return jsonResponse({ ok: false, error: 'Name is required.' });
    }

    const sheet = getOrCreateSheet();
    const now = new Date();
    sheet.appendRow([
      now,
      guestSlug,
      name,
      group,
      attendance,
      guestCount,
      wish,
      'YES',
    ]);

    return jsonResponse({
      ok: true,
      entry: {
        id: `entry-${now.getTime()}`,
        timestamp: now.toISOString(),
        guestSlug,
        name,
        group,
        attendance,
        guestCount,
        wish,
      },
    });
  } catch (err) {
    return jsonResponse({ ok: false, error: String(err) });
  }
}
