# Invitation de mariage

Invitation web en une page, en français et en arabe, avec confirmation de présence envoyée par mail.

- `index.html` : l'invitation complète. Tous les réglages sont dans l'objet `CONFIG`, au début du script.
- `Code.example.gs` : le script Google Apps Script qui reçoit les réponses. Remplacez `VOTRE_ADRESSE_MAIL` avant de le déployer.

## Activer les réponses par mail

1. Sur [script.google.com](https://script.google.com), créez un projet et collez-y le script.
2. Lancez `testerEnvoiMail` et acceptez les autorisations.
3. Déployer > Nouveau déploiement > Application Web. Exécuter en tant que : Moi. Accès : Tout le monde.
4. Copiez l'URL qui se termine par `/exec` dans `CONFIG.rsvpEndpoint`.

Ajoutez `?lang=ar` à l'adresse de l'invitation pour l'ouvrir directement en arabe.

## Musique

Déposez le morceau sous le nom `musique.mp3` à côté de `index.html`. Départ et volume : `CONFIG.musicStart` (en secondes) et `CONFIG.musicVolume`. Sans fichier, un piano doux est joué.
