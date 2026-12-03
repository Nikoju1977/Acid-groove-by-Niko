# NIKO PAD 16 · v0.4

Sampler et boîte à rythmes web de Niko Studio Design. Inspiré du principe des stations de production à pads ; ni produit Akai, ni clone de firmware, ni redistribution de samples propriétaires. Sources originales sous MIT. Les fichiers audio importés restent sous les droits de leurs auteurs.

## Jouer

1. Ouvre `sampler/index.html` dans un navigateur moderne, ou sers le dossier avec `python3 -m http.server 8765`.
2. Joue les pads ou leurs touches : `1 2 3 4 / Q W E R / A S D F / Z X C V`. Le pattern A contient une démo ; B, C et D sont vierges.
3. Choisis tempo et swing avant la lecture. Chaque rangée de la grille vaut un pad. Arme REC puis lance la lecture pour écrire tes frappes sur les pas les plus proches.
4. Appuie sur un pad pour le sélectionner, puis importe un sample mono ou stéréo (12 Mo et 15 s décodées par pad, formats dépendants du navigateur). Règle son niveau, son panoramique et son accord.
5. Sélectionne 1 à 16 mesures parmi les durées proposées, puis exporte le pattern courant en WAV PCM16 stéréo, 44,1 kHz. La longueur exacte suit le tempo, avec un fondu de sortie de 5 ms. Le seul crédit intégré est `Niko Studio Design`.

Pas de serveur audio, API, dépendance tierce, micro ni téléversement. Patterns et réglages se sauvegardent dans le navigateur si le stockage local est autorisé. Les fichiers importés sont conservés dans le navigateur via IndexedDB si le stockage est autorisé. Ils ne sont ni synchronisés ni téléversés. Si le stockage échoue, l’import reste valable pour la session. Pas encore de MIDI, de découpe en plusieurs tranches ni d’arrangement de morceaux.

## Découpe non destructive

Dans **Découper le sample**, règle début et fin sur la forme d’onde, inverse la lecture si tu veux, puis écoute la découpe seule. La zone écartée est grisée ; l’original reste disponible. La découpe agit aussi dans le séquenceur et le WAV, avec un fondu court anti-clic. **Rétablir le son du kit** supprime uniquement l’affectation du sample sur le pad choisi dans ce navigateur.

## Effets et prise audio

Ouvre **Effets du pad** après avoir sélectionné un pad. Chaque pad a ses propres réglages : filtre passe-bas, passe-haut, passe-bande ou coupe-bande, égaliseur en cloche, tonalité graves ou aigus. Réglages : fréquence, résonance et gain selon le filtre, saturation, grain lo-fi à résolution réduite, tremolo, écho (dosage, temps, feedback) et réverb (pièce, plaque, salle). Quatre préréglages par pad permettent de partir d’un son puis de l’ajuster. Ils s’appliquent aux pads joués à la main, au séquenceur et à l’export WAV. L’export du pattern garde une durée musicale exacte ; un écho actif en fin de pattern peut être coupé.

**REC grille** écrit des pas dans le pattern. **REC audio** capture la sortie du sampler telle qu’elle est jouée, y compris les changements d’effets en direct et les queues d’écho tant que la prise continue. Aucun micro n’est demandé. Arrête la prise, écoute-la puis télécharge le WAV PCM16 stéréo à la fréquence du navigateur. Un compteur indique la durée réellement capturée et la prise s’arrête automatiquement à 10:00. Le PCM16 est préparé pendant la capture pour limiter la mémoire. À 48 kHz, une prise complète pèse environ 115 Mo (110 Mio). Garde l’onglet au premier plan sur mobile et télécharge le WAV avant de quitter : les prises ne sont pas sauvegardées au rechargement. Cette fonction requiert un navigateur compatible AudioWorklet, en HTTPS ou sur localhost.

## Sources et tests

- `sampler/core.js` : synthèse du kit, grille temporelle et encodage WAV.
- `sampler/app.js` : transport Web Audio, interface, frappe quantifiée, import et export.
- `node --test tests/pad16-core.test.cjs` : kit, tempo, swing, grille et fichier PCM.
- `sampler/samples.js` : découpe stéréo et stockage local des imports.
- `sampler/fx.js` : circuit d’effets partagé entre lecture et export.
- `sampler/recorder-worklet.js` : capture PCM locale après le bus de sortie.
- `sampler/LICENSE.txt` : licence MIT.
