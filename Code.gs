/**
 * ================================================================
 * CARNEVALE DI TRINO 2026 - GOOGLE APPS SCRIPT BACKEND
 * ================================================================
 */

const SPREADSHEET_ID = '1yWAKE63W4tig8DUNtylu3GbsafPAuLJ0390UyHr4qEI';
// L'ID corretto della cartella (non viene più usato per l'upload base64, 
// ma lo teniamo come riferimento per future implementazioni)
const FOLDER_ID = '1tjsXSSHj1hswvtUEs2aKNqbpgV3wjAy3';           

const SHEET_GALLERIA = 'Galleria';
const SHEET_DEDICHE = 'Dediche';
const ADMIN_PWD = 'trino2026';

function doGet(e) {
  const action = e.parameter.action;
  let result;
  try {
    switch (action) {
      case 'getGalleriaCompleta': result = getGalleriaCompleta(); break;
      case 'getDediche': result = getDediche(); break;
      default: result = { error: 'Azione non valida' };
    }
  } catch (err) { result = { error: err.message }; }
  return ContentService.createTextOutput(JSON.stringify(result)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  let data;
  try { data = JSON.parse(e.postData.contents); } 
  catch (err) { return jsonResponse({ error: 'Dati non validi' }); }

  let result;
  try {
    switch (data.action) {
      case 'publicAddDedica': result = publicAddDedica(data); break;
      case 'adminLogin': result = adminLogin(data); break;
      // Nuova azione: salva solo il record nel database (foglio) dopo l'upload diretto dal frontend
      case 'adminSaveDirectMedia': result = adminSaveDirectMedia(data); break;
      default: result = { error: 'Azione non valida' };
    }
  } catch (err) { result = { error: err.message }; }
  return jsonResponse(result);
}

function jsonResponse(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}

// ===== LETTURA (PUBBLICHE) =====
function getGalleriaCompleta() {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_GALLERIA);
  const data = sheet ? sheet.getDataRange().getValues() : [];
  if (data.length <= 1) return { success: true, data: { media: [] } };

  const headers = data[0];
  const media = [];
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === '') continue;
    const item = {};
    headers.forEach((h, j) => item[h] = data[i][j]);
    media.push(item);
  }
  media.sort((a, b) => (a.ordine || 0) - (b.ordine || 0));
  return { success: true, data: { media: media } };
}

function getDediche() {
  const sheet = SpreadsheetApp.openById(SPREADSHEET_ID).getSheetByName(SHEET_DEDICHE);
  const data = sheet ? sheet.getDataRange().getValues() : [];
  if (data.length <= 1) return { success: true, data: [] };

  const headers = data[0];
  const dediche = [];
  for (let i = 1; i < data.length; i++) {
    if (data[i][0] === '') continue;
    const dedica = {};
    headers.forEach((h, j) => dedica[h] = data[i][j]);
    dediche.push(dedica);
  }
  dediche.reverse();
  return { success: true, data: dediche };
}

function generateId() { return Utilities.getUuid().substring(0, 8); }

// ===== GESTIONE ADMIN E DEDICHE =====
function adminLogin(data) {
  if (data.pwd === ADMIN_PWD) return { success: true };
  return { success: false, error: 'Password errata' };
}

// Questa funzione ora riceve l'URL generato direttamente dal frontend
function adminSaveDirectMedia(data) {
  if (data.pwd !== ADMIN_PWD) return { success: false, error: 'Non autorizzato' };
  
  const id = generateId();
  const galleriaSheet = getOrCreateSheet(SHEET_GALLERIA, ['id', 'tipo', 'url', 'titolo', 'ordine']);
  
  galleriaSheet.appendRow([
    id,
    data.tipo || 'foto',
    data.url, // URL passato dal frontend dopo l'upload diretto su Drive
    data.titolo || '',
    1
  ]);
  return { success: true, message: 'Record salvato nel database!' };
}

function publicAddDedica(data) {
  const sheet = getOrCreateSheet(SHEET_DEDICHE, ['id', 'nome', 'dedica', 'data']);
  sheet.appendRow([generateId(), data.nome || 'Anonimo', data.dedica || '', new Date().toISOString()]);
  return { success: true, message: 'Dedica salvata! Grazie ❤️' };
}

function getOrCreateSheet(sheetName, headers) {
  const ss = SpreadsheetApp.openById(SPREADSHEET_ID);
  let sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow(headers);
  }
  return sheet;
}