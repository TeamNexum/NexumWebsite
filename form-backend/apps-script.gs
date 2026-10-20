// Reçoit les inscriptions du formulaire bêta (src/components/Waitlist.astro)
// et ajoute une ligne par inscription dans le Google Sheet auquel ce script est lié.
// Mise en place : voir form-backend/README.md.

const COLUMNS = [
  'email', 'profil', 'agacement', 'entretien', 'consentement',
  'segment', 'page', 'utm_source', 'utm_medium', 'utm_campaign', 'lang',
];
const MAX_LENGTH = 1000;

function doPost(e) {
  const p = (e && e.parameter) || {};

  // Champ piège invisible pour les humains (_gotcha) : s'il est rempli, c'est un robot.
  // On répond « ok » pour ne rien lui apprendre, sans rien enregistrer.
  if (p._gotcha) return json({ ok: true });

  const email = String(p.email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || p.consentement !== 'oui') {
    return json({ ok: false, error: 'invalid' });
  }

  const row = [new Date()].concat(COLUMNS.map((key) => clean(key === 'email' ? email : p[key])));
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
    // Ajoute l'en-tête d'une colonne apparue après la création du tableur.
    if (sheet.getRange(1, row.length).isBlank()) sheet.getRange(1, row.length).setValue(COLUMNS[COLUMNS.length - 1]);
    sheet.appendRow(row);
  } finally {
    lock.releaseLock();
  }
  return json({ ok: true });
}

// Tronque et neutralise les valeurs qui seraient lues comme des formules.
function clean(value) {
  const text = String(value || '').slice(0, MAX_LENGTH);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function json(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}
