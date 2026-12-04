# NIKO PAD 16 · v0.5

Sampler et boîte à rythmes web de Niko Studio Design. Inspiré du principe des stations de production à pads ; ni produit Akai, ni clone de firmware, ni redistribution de samples propriétaires. Sources originales sous MIT. Les fichiers audio importés restent sous les droits de leurs auteurs.

## Jouer

1. Ouvre `sampler/index.html` dans un navigateur moderne, ou sers le dossier avec `python3 -m http.server 8765`.
2. Joue les pads ou leurs touches : `1 2 3 4 / Q W E R / A S D F / Z X C V`. Le pattern A contient une démo ; B, C et D sont vierges.
3. Choisis tempo et swing avant la lecture. Chaque rangée de la grille vaut un pad. Arme REC puis lance la lecture pour écrire tes frappes sur les pas les plus proches.
4. Appuie sur un pad pour le sélectionner, puis importe un sample mono ou stéréo (12 Mo et 15 s décodées par pad, formats dépendants du navigateur). Règle son niveau, son panoramique et son accord.
5. Sélectionne 1 à 16 mesures parmi les durées proposées, puis exporte le pattern courant en WAV PCM16 stéréo, 44,1 kHz. La longueur exacte suit le tempo, avec un fondu de sortie de 5 ms. Le seul crédit intégré est `Niko Studio Design`.

Pas de serveur audio, API, micro ni téléversement. Le calage BPM utilise une bibliothèque libre intégrée localement. Patterns et réglages se sauvegardent dans le navigateur si le stockage local est autorisé. Les fichiers importés sont conservés dans le navigateur via IndexedDB si le stockage est autorisé. Ils ne sont ni synchronisés ni téléversés. Si le stockage échoue, l’import reste valable pour la session. Pas encore de MIDI ni d’arrangement de morceaux.

## Jouer hors ligne

Ouvre le sampler une première fois en ligne (HTTPS ou localhost) pour mettre en cache le kit et les outils. Une fois le cache installé, tu peux recharger le PAD 16, exporter un WAV et envoyer un groove au générateur sur le même site, même en mode avion. Une banque FM indisponible ne bloque pas cette installation : le générateur la désactive et garde les autres instruments. L’export MP3 peut nécessiter la connexion pour charger son encodeur.

## Découpe non destructive

Dans **Découper le sample**, règle début et fin sur la forme d’onde, inverse la lecture si tu veux, puis écoute la découpe seule. La zone écartée est grisée ; l’original reste disponible. La découpe agit aussi dans le séquenceur et le WAV, avec un fondu court anti-clic. Tu peux aussi répartir la zone sélectionnée sur 2, 4 ou 8 pads consécutifs. Les tranches suivent le sens choisi, s’enregistrent dans le navigateur et laissent le pad source intact. Le remplacement des sons de destination demande confirmation et conserve leurs réglages de mix et d’effets. **Rétablir le son du kit** supprime uniquement l’affectation du sample sur le pad choisi dans ce navigateur.

## Charleys : fermer le son ouvert

Par défaut, le pad 04 (**Hat fermé**) écourte le pad 05 (**Hat ouvert**) par un fondu de 6 ms au maximum. Dans **Coupure charley**, un pad peut couper les sons ouverts, être coupé, ou rester indépendant. Si les deux pads tombent sur le même pas, le son fermé est prioritaire. Le comportement est identique au clavier, au séquenceur et dans le rendu WAV ; les échos et réverbs d’un son déjà joué peuvent poursuivre leur décroissance.

## Calage BPM sans changer la hauteur

Dans **Caler une boucle au BPM**, indique le tempo de la découpe, puis clique sur **Caler au BPM**. Le sampler prépare un nouveau tampon audio local, utilisé en préécoute, sur le pad, dans le séquenceur et à l’export. L’accord du pad reste indépendant. L’original n’est jamais remplacé : **Annuler le calage** revient à la découpe originale. Le calage temporaire n’est pas inclus dans le fichier kit. Modifier la découpe ou recharger la page retire le calage ; changer le tempo du projet ne recalcule pas la boucle en arrière-plan.

Calage entre 0,5× et 2×, résultat au plus 15 s, AudioWorklet en HTTPS ou localhost. Moteur WebAssembly [Signalsmith Stretch](https://github.com/Signalsmith-Audio/signalsmith-stretch/tree/88061fd4eda56a2353c5d65c74aa3f4ccf76f9da), sous MIT (voir sa [licence](vendor/SignalsmithStretch.LICENSE.txt)). Aucune requête vers un service externe.

## Effets et prise audio

Ouvre **Effets du pad** après avoir sélectionné un pad. Chaque pad a ses propres réglages : filtre passe-bas, passe-haut, passe-bande ou coupe-bande, égaliseur en cloche, tonalité graves ou aigus. Réglages : fréquence, résonance et gain selon le filtre, saturation, grain lo-fi à résolution réduite, tremolo, écho (dosage, temps, feedback) et réverb (pièce, plaque, salle). Quatre préréglages par pad permettent de partir d’un son puis de l’ajuster. Ils s’appliquent aux pads joués à la main, au séquenceur et à l’export WAV. L’export du pattern garde une durée musicale exacte ; un écho actif en fin de pattern peut être coupé.

**REC grille** écrit des pas dans le pattern. **REC audio** capture la sortie du sampler telle qu’elle est jouée, y compris les changements d’effets en direct et les queues d’écho tant que la prise continue. Aucun micro n’est demandé. Arrête la prise, écoute-la puis télécharge le WAV PCM16 stéréo à la fréquence du navigateur. Un compteur indique la durée réellement capturée et la prise s’arrête automatiquement à 10:00. Le PCM16 est préparé pendant la capture pour limiter la mémoire. À 48 kHz, une prise complète pèse environ 115 Mo (110 Mio). Garde l’onglet au premier plan sur mobile et télécharge le WAV avant de quitter : les prises ne sont pas sauvegardées au rechargement. Cette fonction requiert un navigateur compatible AudioWorklet, en HTTPS ou sur localhost.

## Kits transportables

Dans **Sauvegarder ou restaurer un kit**, télécharge le fichier local `.nikokit`, puis ouvre-le sur un autre appareil depuis ce même panneau. Le kit contient les 4 patterns, le tempo, le swing, les réglages de chaque pad et les fichiers audio importés ; la dernière prise REC reste un WAV séparé. L’ouverture affiche un aperçu sans changer le kit en cours. Le remplacement exige une confirmation et une validation de tous les sons. Les originaux et les réglages sont conservés en local, sans téléversement.

## Patch local avec le générateur ACID GROOVE

Dans le générateur, lance une préécoute puis **Envoyer l’extrait au PAD 16**. De retour sur le sampler, sélectionne un pad et charge l’extrait. Le sample sauvegardé ne remplace un import personnel qu’après confirmation. Sous 240 BPM inclus, le tempo source est prérempli dans **Caler une boucle au BPM**.

Dans le sampler, sélectionne **1, 2 ou 4 mesures** à **90–240 BPM**, puis **Envoyer le groove à ACID GROOVE**. Dans le générateur, charge le groove et règle son niveau. Il se répète au tempo de la piste dans la préécoute et dans le fichier, sans dérive cumulative. Retire le groove avant de modifier le tempo. La boîte de transfert garde seulement le dernier envoi par sens, accessible pendant 24 h, dans le navigateur et sur le même site. Rien n’est téléversé.

## Sources et tests

- `sampler/core.js` : synthèse du kit, grille temporelle et encodage WAV.
- `sampler/app.js` : transport Web Audio, interface, frappe quantifiée, import et export.
- `node --test tests/pad16-core.test.cjs` : kit, tempo, swing, grille et fichier PCM.
- `sampler/samples.js` : découpe stéréo et stockage local des imports.
- `sampler/fx.js` : circuit d’effets partagé entre lecture et export.
- `sampler/recorder-worklet.js` : capture PCM locale après le bus de sortie.
- `sampler/LICENSE.txt` : licence MIT.
