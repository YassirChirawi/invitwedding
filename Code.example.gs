/**
 * Réception des confirmations du mariage de Yassir & Aya.
 * À déployer en application Web : exécuter en tant que « Moi », accès « Tout le monde ».
 */

// Remplacez par l'adresse qui doit recevoir les confirmations.
const DESTINATAIRE = 'VOTRE_ADRESSE_MAIL';
const FUSEAU = 'Africa/Casablanca';

// OPTION : pour archiver aussi chaque réponse dans un Google Sheet, collez ici
// l'identifiant de la feuille, c'est-à-dire la partie entre /d/ et /edit de son URL.
// Laissez vide pour ne recevoir que les mails.
const SHEET_ID = '';
const NOM_ONGLET = 'Réponses';

/** Reçoit le formulaire de l'invitation. */
function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) return repondre_(false, 'Requête vide');
    if (e.postData.contents.length > 20000) return repondre_(false, 'Requête trop longue');

    let brut;
    try {
      brut = JSON.parse(e.postData.contents);
    } catch (err) {
      return repondre_(false, 'JSON invalide');
    }
    if (!brut || typeof brut !== 'object') return repondre_(false, 'JSON invalide');

    // Champ piège rempli : c'est un robot. On répond « succès » sans rien envoyer.
    if (texte_(brut.site_web, 200)) return repondre_(true);

    const r = nettoyer_(brut);
    if (!r.prenom) return repondre_(false, 'Prénom manquant');
    if (!r.nom) return repondre_(false, 'Nom manquant');
    if (r.presence !== 'oui' && r.presence !== 'non') return repondre_(false, 'Présence manquante');

    const verrou = LockService.getScriptLock();
    verrou.waitLock(15000);
    try {
      // Un invité qui réessaie après une coupure réseau ne crée pas de doublon.
      const cache = CacheService.getScriptCache();
      const cle = r.id ? 'rsvp_' + r.id : '';
      if (cle && cache.get(cle)) return repondre_(true);

      envoyerMail_(r);
      if (cle) cache.put(cle, '1', 21600);

      // Le mail est déjà parti : un souci de feuille ne doit pas bloquer l'invité.
      if (SHEET_ID) {
        try {
          ajouterLigne_(r);
        } catch (err) {
          console.error('Google Sheet : ' + err);
        }
      }
    } finally {
      verrou.releaseLock();
    }
    return repondre_(true);
  } catch (err) {
    console.error(err);
    return repondre_(false, 'Erreur serveur');
  }
}

/** Ouvrir l'URL /exec dans un navigateur permet de vérifier que le déploiement fonctionne. */
function doGet() {
  return repondre_(true);
}

/** À lancer depuis l'éditeur : envoie un mail de test et déclenche la demande d'autorisation. */
function testerEnvoiMail() {
  const r = nettoyer_({
    prenom: 'Test', nom: 'Invité', telephone: '+212 600 000 000', presence: 'oui',
    accompagnants: 2, message: 'Ceci est un mail de test.\nToutes nos félicitations !',
    langue: 'fr', dateEnvoi: new Date().toISOString()
  });
  envoyerMail_(r);
  if (SHEET_ID) ajouterLigne_(r);
  console.log('Mail de test envoyé. Quota restant aujourd\'hui : ' + MailApp.getRemainingDailyQuota());
}

/* ---------- Fonctions internes ---------- */

function nettoyer_(b) {
  const presence = texte_(b.presence, 10).toLowerCase();
  const nb = Math.floor(Number(b.accompagnants)) || 0;
  const envoi = new Date(b.dateEnvoi);
  return {
    id: texte_(b.id, 60).replace(/[^\w-]/g, ''),
    prenom: ligne_(b.prenom, 80),
    nom: ligne_(b.nom, 80),
    telephone: ligne_(b.telephone, 40),
    presence: presence,
    accompagnants: presence === 'oui' ? Math.max(0, Math.min(20, nb)) : 0,
    message: texte_(b.message, 1500),
    langue: b.langue === 'ar' ? 'Arabe' : 'Français',
    date: Utilities.formatDate(isNaN(envoi.getTime()) ? new Date() : envoi, FUSEAU, "dd/MM/yyyy 'à' HH:mm")
  };
}

function envoyerMail_(r) {
  const present = r.presence === 'oui';
  const statut = present ? 'Présent' : 'Absent';
  const lignes = [
    ['Prénom', r.prenom],
    ['Nom', r.nom],
    ['Téléphone ou WhatsApp', r.telephone || 'Non renseigné'],
    ['Présence', present ? 'Oui' : 'Non'],
    ['Accompagnants', String(r.accompagnants)],
    ['Message', r.message || 'Aucun message'],
    ['Langue utilisée', r.langue],
    ['Envoyé le', r.date + ' (heure du Maroc)']
  ];

  const cellules = lignes.map(function (l) {
    return '<tr><td style="padding:10px 16px 10px 0;color:#9C5A3C;vertical-align:top;border-bottom:1px solid #F3D9C6">' + l[0] +
      '</td><td dir="auto" style="padding:10px 0;border-bottom:1px solid #F3D9C6">' + html_(l[1]).replace(/\n/g, '<br>') + '</td></tr>';
  }).join('');
  const resume = present
    ? 'Sera présent, avec ' + r.accompagnants + ' accompagnant' + (r.accompagnants > 1 ? 's' : '')
    : 'Ne pourra pas venir';

  MailApp.sendEmail({
    to: DESTINATAIRE,
    subject: 'Confirmation mariage, ' + r.prenom + ' ' + r.nom + ', ' + statut,
    name: 'Invitation Yassir & Aya',
    body: lignes.map(function (l) { return l[0] + ' : ' + l[1]; }).join('\n'),
    htmlBody: '<div style="background:#F9EDE3;padding:24px"><div style="max-width:520px;margin:auto;background:#FFFAF3;padding:28px;border-radius:14px;font:16px/1.5 Georgia,serif;color:#6B3F2A">' +
      '<h1 style="margin:0 0 4px;font-size:24px;font-weight:normal;color:#9C5A3C">' + html_(r.prenom + ' ' + r.nom) + '</h1>' +
      '<p style="margin:0 0 18px;font-size:18px">' + resume + '</p>' +
      '<table style="width:100%;border-collapse:collapse">' + cellules + '</table></div></div>'
  });
}

function ajouterLigne_(r) {
  const classeur = SpreadsheetApp.openById(SHEET_ID);
  const feuille = classeur.getSheetByName(NOM_ONGLET) || classeur.insertSheet(NOM_ONGLET);
  if (feuille.getLastRow() === 0) {
    feuille.appendRow(['Envoyé le', 'Prénom', 'Nom', 'Téléphone', 'Présence', 'Accompagnants', 'Message', 'Langue']);
    feuille.setFrozenRows(1);
  }
  feuille.appendRow([r.date, r.prenom, r.nom, r.telephone, r.presence, r.accompagnants, r.message, r.langue].map(cellule_));
}

/** Empêche un texte saisi par un invité d'être interprété comme une formule. */
function cellule_(v) {
  return typeof v === 'string' && /^[=+\-@]/.test(v) ? "'" + v : v;
}

function texte_(v, max) {
  return v === undefined || v === null ? '' : String(v).trim().slice(0, max);
}

function ligne_(v, max) {
  return texte_(v, max).replace(/\s+/g, ' ');
}

function html_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function repondre_(succes, erreur) {
  const corps = succes ? { success: true } : { success: false, error: erreur };
  return ContentService.createTextOutput(JSON.stringify(corps)).setMimeType(ContentService.MimeType.JSON);
}
