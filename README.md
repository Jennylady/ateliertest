# Chriskely — Atelier en coupe

Lancer `python3 -m http.server 8000` dans ce dossier et ouvrir http://localhost:8000. Site statique, Three.js et police inclus localement.

La tour est créée en géométrie 3D dans model.js : façades courbes, escalier, vitrages, mobilier, végétation, trophées et objets des projets. Une seule caméra traverse la scène. Glisser pour tourner autour de la maquette, utiliser la molette pour ajuster la distance et le curseur pour écarter les étages. Cliquer sur l’étage ou son étiquette pour entrer.

Dans les pièces, faire glisser le plateau, toucher un objet ou utiliser les flèches pour amener une pièce devant soi. Les légendes et liens correspondent à l’objet sélectionné. Contact mène à l’enveloppe du rez-de-chaussée. Échap revient à la vue d’ensemble. Les flèches gauche/droite au clavier font pivoter la vue ou le plateau.

Les liens et descriptions des six projets sont dans data.js. app.js gère la navigation et les destinations. scene.js gère la caméra, les transitions, le raycasting et l’assemblage des maillages. Des vues peuvent être partagées par fragment, par exemple /#projets/2. L’indice commence à zéro. Les liens mailto ouvrent le logiciel de messagerie du visiteur.

Déployer le dossier sur un hébergement statique tel quel. Licences tierces incluses dans assets et vendor.

Le studio utilise « Brown Photostudio 02 » de Poly Haven (CC0, https://polyhaven.com/a/brown_photostudio_02) comme environnement HDR local. Le socle possède une réflexion planaire, les garde-corps un vernis spéculaire, et chaque pièce une lumière chaude. Les fichiers de police et leurs licences sont inclus.
