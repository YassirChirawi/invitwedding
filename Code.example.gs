function rep(ok) {
  return ContentService.createTextOutput(JSON.stringify({ success: ok })).setMimeType(ContentService.MimeType.JSON);
}

function doGet() { return rep(true); }

function doPost(e) {
  try {
    const b = JSON.parse(e.postData.contents);
    if (b.site_web) return rep(true);
    const t = (v, n) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, n);
    const prenom = t(b.prenom, 80), nom = t(b.nom, 80), id = t(b.id, 60);
    if (!prenom || !nom || !['oui', 'non'].includes(b.presence)) return rep(false);
    const cache = CacheService.getScriptCache();
    if (id && cache.get(id)) return rep(true);
    const present = b.presence === 'oui';
    const nb = present ? Math.max(0, Math.min(20, Math.floor(Number(b.accompagnants)) || 0)) : 0;
    MailApp.sendEmail({
      to: 'VOTRE_ADRESSE_MAIL',
      name: 'Invitation Yassir & Aya',
      subject: 'Confirmation mariage, ' + prenom + ' ' + nom + ', ' + (present ? 'Présent' : 'Absent'),
      body: 'Prénom : ' + prenom + '\nNom : ' + nom + '\nPrésence : ' + (present ? 'Oui' : 'Non') +
        '\nAccompagnants : ' + nb + '\nLangue : ' + (b.langue === 'ar' ? 'Arabe' : 'Français')
    });
    if (id) cache.put(id, '1', 21600);
    return rep(true);
  } catch (err) {
    console.error(err);
    return rep(false);
  }
}

function test() {
  doPost({ postData: { contents: JSON.stringify({ prenom: 'Test', nom: 'Invité', presence: 'oui', accompagnants: 2 }) } });
}
