# ACID GROOVE by NIKO

<p align="center"><img src="studio-niko-project-cover.svg" width="1200" alt="ACID GROOVE — illustration de l'identité graphique Studio Niko" /></p>

**Producteurs de musique électronique** · Composition procédurale, synthèse et arrangements exportables.

[Moteur audio](track-worker.js) · [Tests audio](tests/audio-quality.cjs) · [Application](https://nikoju1977.github.io/Acid-groove-by-Niko/) · [Contrôles GitHub](https://github.com/Nikoju1977/Acid-groove-by-Niko/actions)

| Repères | État |
| --- | --- |
| Preuves | [Contrôle antérieur vérifié](https://github.com/Nikoju1977/Acid-groove-by-Niko/actions/runs/46796508199) — consulter la révision associée. |
| Limites | La qualité artistique, le MP3 et les exports longs restent à vérifier. |

*La bannière est une illustration graphique, non une capture de l'application. Les droits et attributions restent ceux du dépôt.*


## Démarrage rapide — édition du 2 décembre 2026

- [Application GitHub Pages](https://nikoju1977.github.io/Acid-groove-by-Niko/) (publication à vérifier indépendamment).
- Local : `python -m http.server 8000`, puis `http://localhost:8000/`. Activer le son par une action utilisateur.
- Les moteurs de génération et d'export sont dans `track-worker.js`; l'interface d'arrangement dans `track-ui.js`. Les exports longs dépendent de la RAM et du CPU. Le MP3 dépend de son encodeur externe.
- Nouveau contrôle automatisé proposé : `node --test tests/audio-quality.cjs` (arrangements, PCM déterministe et WAV court 16/24 bits). Les résultats GitHub restent à confirmer. Ce contrôle ne teste ni lecture dans un navigateur ni MP3 ni qualité artistique.
- Vérifications de base : `node --check track-worker.js`, `node --check track-ui.js`, `node --check sw.js`. Aucun workflow principal observé avant cette révision; les tests cités dans l'historique ne valent pas une CI actuelle. Aucun classement professionnel ni qualité de mastering garantie.
- Maintenance : [AutoCoder Studio Niko](https://github.com/Nikoju1977/AutoCoder-Studio-Niko). Les droits existants sont conservés; aucune nouvelle licence tierce attribuée.


Studio Niko Design — groovebox Acid autonome et gratuite. V0.1 : deux synthétiseurs originaux inspirés de la TB-303, 16 pas par voix, accent, approximation du slide, filtre résonant Web Audio, distorsion, kick/hat/clap synthétiques, swing, presets génératifs, mutation, sauvegarde locale et export WAV mono 44,1 kHz 16 bits.

## Utilisation
Ouvrir index.html dans un navigateur moderne, puis PLAY. Sur mobile, autoriser le son. Hébergement HTTPS nécessaire pour le service worker. L'export 10 minutes est proposé mais peut être coûteux en mémoire ; tester les durées courtes d'abord.

## Sources à évaluer (non intégrées et non forkées)
- https://github.com/verytired/afterbirth
- https://github.com/acidsound/acidBros
- https://github.com/RobinSchmidt/Open303
- https://github.com/midilab/jc303
- https://github.com/charlesvestal/schwung-tb3po

Aucun code externe incorporé à cette version. Les licences et dépendances devront être vérifiées avant toute intégration. L'émulation n'est pas une reproduction certifiée du matériel. Tests audio réels et déploiement à confirmer.

## Roadmap
AudioWorklet, filtre non linéaire, port Open303 après audit, véritable slide legato, arrangement, MIDI, MP3, stems, tests audio et CI.

## Automatic Track Studio v0.3
96 presets, 90–300 BPM, composition déterministe par seed, sept sections, durée de 1 à 10 minutes arrondie à la mesure. DSP original stéréo, kick, hats, clap, perc, deux voix Acid et lead/delay. WAV PCM 16 bits 44,1 kHz ; MP3 via LAME.js 1.2.1 CDN (connexion requise, non testé). Tests exécutés : PCM non nul et déterministe pour 96 presets à 8 kHz sur 4096 échantillons ; export WAV court 44,1 kHz stéréo et en-tête RIFF vérifiés. Les presets sont des interprétations procédurales, pas des émulations certifiées de chaque genre. Tests navigateur, MP3 et exports longs restent à effectuer.

## Masterpiece Studio V0.4
Mode par défaut Acidcore 175 BPM, 7 minutes (306 mesures, 419,657 secondes), énergie 85%, complexité 80%, émotion 70%, analogique 90%, variations 75%, mastering Club. Tous les réglages modifient effectivement le PCM. Motif récurrent, progression harmonique, nappes, variations par phrases, sidechain, transitions et compression liée stéréo avec saturation de sortie. Club/Dynamic/Streaming sont des profils DSP, pas une certification LUFS ou true peak. Tests : 96 presets à 8 kHz, rendu complet par blocs de 419,657 s à 8 kHz, rendu WAV court à 44,1 kHz, déterminisme et effet des six réglages. MP3, rendu intégral 44,1 kHz et écoute navigateur non encore validés.

## V0.5 Production Universe
160 presets. Fusion de deux styles avec blend 0–100%, alternance de familles rythmiques en Auto ; 12 tonalités, 8 gammes, 8 rythmiques, 8 timbres et 4 arrangements. 625213440 configurations ordonnées théoriques hors seed et réglages continus (pas une garantie d'autant de sorties uniques). Test PCM court pour tous les presets, six dimensions comparées. Le bouton Surprise choisit une combinaison et une nouvelle seed. MP3 et écoute réelle restent à valider.

## V0.6 Studio Quality
Phrases alignées sur 8 mesures pour arrangements longs, quantification mélodique dans la gamme, accords dérivés de celle-ci, transient kick, sub-bass duckée et centrée, suppression DC/filtre master. WAV 24 bits à partir de PCM float avec dither (pas un WAV 16 bits élargi). Rapport crête échantillon/RMS/crest/mono/DC, rejet des rendus silencieux, non finis ou écrêtés. Ce contrôle technique ne garantit ni qualité artistique, ni conformité LUFS/true peak. 160 presets testés sur PCM court, export WAV24 court vérifié.

## V0.7 Masterpiece Pro
Sélection automatique de 4, 8 ou 12 seeds sur pré-rendus de 24 s à 12 kHz (forme abrégée, pas le morceau intégral). Score heuristique : niveau RMS, crest, compatibilité mono, proportion basse fréquence, contraste et silence ; rejet des défauts numériques. La meilleure seed est affichée et utilisée pour le rendu WAV 24 bits. Les exports directs utilisent ensuite la seed retenue. Motif rappel/réponse, résolution et enveloppe lissée ; glissando dépendant du temps et filtre compensé en fonction du sample rate. Tests : 160 presets PCM court, sélection de 4 candidats reproductible et WAV24 court 44,1 kHz sans écrêtage. Ce score ne prédit pas la qualité artistique et ne constitue pas un contrôle LUFS/true peak. MP3, écoute et rendu long haute résolution restent à vérifier.

## V0.8 Family Sound Engine
192 presets, 14 profils DSP distincts (acid, techno, tribe, hardcore, hardstyle, psy, dnb, jungle, bass, house, trance, industrial, electro, wave). Kicks multicouches, snare synthétique, hats vélocisés, basses et leads par famille, phrase A/B/fill, montée et crash, delay filtré. Tests PCM courts pour tous les presets et rendus complets courts 44,1 kHz sur 14 styles représentatifs. Pas d'émulation matérielle certifiée ni de validation artistique. MP3 et écoute navigateur non testés.

## V0.9 Studio Stems
7 stems stéréo WAV24 individuels (kick, drums, bass/sub, acid/synth2, lead/delay, pads, FX) et premaster. Même seed/réglages = synchronisation ; gain commun de 0,5 avant EQ/compresseur master, somme additive vérifiée à 12 kHz (24 s). Oscillateurs Reese à trois phases détunées et pulse PolyBLEP. Mesure LUFS estimée par K-weighting et portes absolue/relative ; test +6,02 dB sur sinus doublé. Pas de certification BS.1770 ni true peak. 192 presets testés, WAV24 court 44,1 kHz vérifié. Écoute, MP3 et exports longs sur mobile à valider.

## V0.10 Analog Depth
Filtre TPT original 4 pôles avec compensation approximative de boucle de rétroaction et accent/enveloppe indépendants du gate ; ce n'est pas Open303. Réverbération algorithmique stéréo à quatre lignes de délai, modulation de cutoff par phrases, variations des notes et breaks. Stems additifs conservés (réverbération dans FX). Tests : 192 presets PCM, rendu Acidcore WAV24 intégral d'environ 1 minute à 44,1 kHz, recombinaison des stems sur 24 s à 12 kHz. Pas de validation artistique, de true peak certifié ni de test MP3.

## V0.11 Thematic Composer
Motifs de deux mesures par famille avec antécédent/réponse, variations, cadences, contre-voix intercalée, stabs harmoniques et leads désaccordés. Le thème est déterministe et suit la gamme. Lead et pads conservent leurs stems. Tests : 192 presets PCM, cinq rendus de 24 s à 44,1 kHz sans clipping, recombinaison des stems Trance, thème déterministe. Qualité artistique et MP3 non validés à l'écoute.

## V0.12 Studio Mixer & Macro Arrangement
Sept bus stéréo avec coupe-bas, égalisation deux bandes, compression liée et trim -18/+6 dB, automatisations de niveau selon un cycle de 64 mesures divisé en huit états de 8 mesures pour les sections longues. Variations mélodiques et fills. Même chaîne avant master pour stems et prémaster. Tests : 192 presets PCM, rendu complet Acidcore 60 s 44,1 kHz WAV24, somme des stems à 12 kHz 24 s, contrôle du trim -6 dB, huit états macro. Le mix automatique reste heuristique, pas une validation artistique ni true peak certifié.

## V0.13 Adaptive Master & MIDI
Analyse intégrale du mix (K-weighting), gain adaptatif borné ±6 dB, cible par famille et profil, limiteur stéréo anticipatif 5 ms avec alignement temporel, estimation crêtes inter-échantillons par interpolation cubique 4x (non certifiée BS.1770). MIDI type 1, 480 PPQ, tempo et 7 pistes instrumentales dérivées des événements du séquenceur, sans glissandos analogiques ni effets. Tests : WAV24 Acidcore 60 s 44,1 kHz, MIDI 7 min (événements et fins de pistes vérifiés), 192 presets PCM. Le master reste deux passes et peut être coûteux sur mobile. Écoute, MP3 et conformité true peak restent à valider.

## V0.14 Low End & Sound Banks
14 profils dédiés de kick et basses (acid, rumble, tribal, distorted, reverse, rolling, Reese, dub, wobble, pluck, FM, pulse, analog), rythmiques de basses et sidechain spécifiques. Quatre banques synthétisées originales Studio/Vintage/Industrial/Acoustic, 16 variantes par famille et banque. Kicks hardcore/hardstyle accordés à la fondamentale, durée bornée au tempo. Tests : 896 formes d'onde à 8 kHz, 192 presets PCM courts. Acoustic est une synthèse inspirée de percussions acoustiques, pas un enregistrement. Les banques ne sont pas des instruments externes. Validation artistique, MP3 et exports longs restent à vérifier.

## V0.15 Low End Designer
Dix réglages kick/bass indépendants autour du profil de genre : pitch (±6 demi-tons), tail, drive, punch, tone, decay, drive basse, sub, ducking fréquentiel et motion. Sidechain dynamique séparant la bande grave (~125 Hz) des médiums, avec attaque et relâchement. Le traitement précède les bus/stems. Tests : 192 presets PCM courts, variation durée kick, atténuation sub par sidechain. Aucun nouveau sample externe. Le contrôle n'est pas une analyse spectrale exhaustive ; validation artistique à faire.

## Hébergement GitHub Pages
Application statique sans build. Activer Settings > Pages > Deploy from a branch > main > /(root). URL prévue : https://nikoju1977.github.io/Acid-groove-by-Niko/ . Les chemins PWA sont relatifs. L'activation de Pages reste nécessaire si elle n'a pas déjà été faite.

## V0.16 Masterpiece Sound Design
Kick hardcore/hardstyle à deux étages punch/queue, rumble mono dérivé du kick (3 délais à rétroaction et filtrage), Reese Neurofunk avec traitement spectral modulé, phase de la rolling bass psy réinitialisée hors legato. Six contours de thème, variations et cadence ; sélection composite 72% audio + 28% structure heuristique (récurrence, intervalles, variété, résolution). Tests courts 192 presets, réponse impulsionnelle rumble, diversité des thèmes et validité des kicks. Ce score ne certifie pas la qualité artistique. Hébergement GitHub Pages uniquement ; activation du site via Settings > Pages si nécessaire.

## V0.17 Arrangement Director
Structures adaptées à 14 familles, forme choisie et seed ; frontières alignées aux phrases. Intro progressive, build avec coupure, break relancé, Drop II avec réponse et outro DJ. Analyse complète des événements MIDI de chaque candidat (contraste rythmique, montée, diversité, répétition, différence entre drops, outro). Score composite : 45% audio court, 20% thème, 35% arrangement complet événementiel. Pas de rendu audio intégral de tous les candidats ni de certification artistique. Tests : 192 presets, 120 structures, quatre partitions 7 minutes et variations de seed. GitHub Pages uniquement.

### V0.17 — Préécoute comparative
Bouton COMPARER LES 3 MEILLEURS : classement des candidats puis trois WAV de formes abrégées (~24 s, 22,05 kHz/16 bits), choix manuel de la seed. Les aperçus ne représentent pas des extraits de la timeline intégrale et n'utilisent pas le mastering adaptatif complet. Les réglages doivent rester identiques au moment du rendu. Structure WAV et syntaxe JS vérifiées ; test navigateur et écoute à effectuer.

## V0.18 Harmonic & Transition Director
Progressions déterministes adaptées aux familles et à la gamme, accords à quatre voix, extensions diatoniques dans les breaks/drops mélodiques, inversions et conduite de voix, harmonie partagée par basse et leads hors motifs à fondamentale fixe. Montées filtrées synchronisées aux fins de build/break, impacts tonals et bruités à l'entrée des drops, pad enrichi avec oscillateurs désaccordés. MIDI de pad/stabs à quatre notes. Tests : 192 presets PCM, 1920 vérifications harmoniques et partition Trance sept minutes. Aucun jugement artistique certifié. GitHub Pages uniquement.

## V0.19 Masterpiece Orchestrator
Cycle de développement thématique de 128 mesures en huit blocs de 16 mesures (six transformations), arpèges à six voix avec dyades selon le style, textures modulées et feedback de délai adapté à la section. Arpèges exportés dans la piste MIDI contre-mélodie et le stem lead. Tests : 192 presets PCM courts, six modes, dyade, partition Trance sept minutes. Les transformations sont déterministes ; aucune validation artistique à l'écoute. GitHub Pages uniquement.

## V0.20 Artistic Director
Identité timbrale déterministe par seed, quatre interprétations Signature/Hypnotic/Emotional/Peak Time : brillance, detune, drive, spatialisation, niveaux mélodiques. Révision des réponses et cadences tous les 4/16 bars (conservation, rythme, registre, cadence), avec préécoute comparative quatre interprétations d'une même partition. Tests : 192 presets PCM, identité MIDI sur sept minutes entre interprétations, différence PCM réelle, syntaxe JS. Le système est heuristique, non une IA critique artistique. Préécoutes abrégées, pas des extraits de la version intégrale. GitHub Pages uniquement.

## V0.21 Artistic Director — consolidation
Conserve les quatre interprétations et la révision de phrases de V0.20, ajoute un audit des phrases de quatre mesures indépendant de la transposition et des réponses mélodiques enrichies. 192 presets PCM courts, quatre partitions sept minutes, quatre interprétations PCM distinctes. Publication GitHub Pages.

## V0.22 Signature Synth & Timeline
14 patches lead de synthèse par famille, mélange PolyBLEP/FM/sinus et saturation adaptée. Bouton EXTRAIT RÉEL BREAK → DROP : jusqu'à 24 secondes de la timeline originale (8 secondes avant Drop II, puis reprise), sans raccourcir la structure, WAV 16 bits 22,05 kHz sans mastering adaptatif complet. Le worker calcule le début pour préserver l'état DSP, donc coût CPU proportionnel à la position. Tests PCM courts des 192 styles, signatures DSP distinctes des 14 patches, format WAV extrait réel. GitHub Pages uniquement.

## V0.23 Multilayer & Spatial Studio
Couche lead harmonique avec enveloppe indépendante, charleys à six oscillateurs métalliques et bruit filtré, caisse claire à deux modes et trois impulsions de clap. Spatialisation différentielle filtrée des leads, pads et percussions ; basse et kick centrés, somme mono préservée avant compression. Percussions entièrement synthétiques, pas d'échantillons acoustiques. Tests PCM courts des 192 styles, 896 formes d'onde, identité de somme mono, reconstruction des stems et basse centrée. GitHub Pages uniquement.

## V0.24 Auto Mix Engineer
Analyse intégrale à 8 kHz en une passe des sept bus, RMS relatif au kick, énergie grave/aiguë estimée, indicateur de chevauchement kick/basse. Gains correctifs bornés (-4/+3 dB), atténuation graves bornée (-3/0 dB). Bouton ANALYSER LE MIX INTÉGRAL : correction facultative liée aux réglages exacts, appliquée aux exports directs et stems. Recalcul nécessaire après modification des réglages. Analyse heuristique par filtres larges, non FFT ni mesure de masquage psychoacoustique. Tests PCM 192 styles, analyse Hard Techno, reconstruction stems corrigés et WAV24 court. GitHub Pages uniquement.

## V0.25 Sound Design Lab
Extension opt-in de V0.24. Lorsque le design avancé et la liaison Acid sont désactivés, le DSP historique est préservé. Les arrangements, notes, exports et 192 styles sont conservés.
- Préécoute isolée des sept stems Masterpiece sur une forme abrégée de 12 secondes, et de deux mesures Acid A/B manuelles. Export WAV 24 bits / 44,1 kHz.
- Forme d'onde mesurée et spectre approximatif sur une fenêtre forte (pas d'analyseur continu).
- Bibliothèque locale de 100 patches nommés, mutation et hybridation. Les séquences restent inchangées.
- Liaison optionnelle d'Acid A/B vers le timbre de la deuxième voix automatique avec oscillateur, cutoff, résonance, enveloppe, decay, drive et niveau. Le filtre 4 pôles non linéaire original est réutilisé ; ce n'est pas une émulation certifiée.
- Design avancé : corps/click/pitch sweep du kick, couleur et durée des drums, filtres lead/pad/FX, modulation du lead. Les dix contrôles Low End sont conservés.
- Tests exécutés dans le moteur JavaScript : 192 styles comparés à main (4096 frames à 8 kHz, identiques sans design), 192 styles personnalisés avec PCM fini ; huit stems/premaster Acidcore sur environ 12 secondes à 8 kHz. Les contrôles WAV24 et régressions sont ajoutés à tests/audio-quality.cjs. Tests navigateur, MP3 et qualité artistique restent à confirmer.
Aucune nouvelle dépendance d'exécution ou API payante. Les patches sont locaux au navigateur.

## V0.26 — Audition avant production
Chaque nouveau rendu automatique WAV, WAV24, MP3 et stem passe par une préécoute de 12 secondes tirée de la timeline réelle (22,05 kHz, sans mastering adaptatif intégral). La sélection Masterpiece PRO est effectuée avant la préécoute ; la seed retenue est verrouillée par la validation. Le rendu intégral ne commence qu'après écoute terminée et action manuelle VALIDER ET GÉNÉRER. Toute modification des réglages invalide cette approbation ; le bouton REFAIRE LA PRÉÉCOUTE utilise les réglages actuels, NOUVELLE VARIATION choisit une nouvelle seed. MIDI, analyses, préécoutes et export manuel de la groovebox restent indépendants. Les champs ACE-Step et ACE-Step.cpp sont des configurations locales : ils ne démarrent pas de modèle sur l'hébergement statique.

## V0.27 — Style Banks
216 styles (24 nouveaux), 20 profils de percussion synthétique (16 nouveaux), 16 univers de production. Une banque règle le style, le BPM et le profil DSP de Masterpiece, ainsi que deux prompts modifiables pour les futurs moteurs neuronaux. Les quatre profils d'origine sont inchangés. Aucun échantillon ni modèle payant ajouté ; les prompts ne constituent pas une inférence neuronale sur GitHub Pages.

### Chaîne locale à trois moteurs (expérimentale)

Les 216 styles et les 16 préréglages de style sont conservés. Trois banques de percussions synthétiques supplémentaires portent le total à 23. Le pont local enchaîne les deux moteurs ACE-Step après le WAV24 NIKO, avec un prompt et une préécoute à valider à chaque étape. Les tests de contrat utilisent des moteurs simulés. L'inférence réelle des deux moteurs reste à vérifier ; le site public est statique et ne les exécute pas. Voir [installation locale et limites](engine/README.md).

### Moteur techno Masterpiece

Les styles de la famille techno utilisent un kick synthétisé à deux enveloppes (corps et attaque), un grave mono dérivé du kick et calé sur le tempo, et des réponses de basse et de percussion par phrases. Les commandes de kick et de basse restent actives. Aucun sample ni dépendance de synthèse n'a été ajouté. Le changement ne remplace ni ACE-Step, ni les moteurs des autres familles (dont Progressive Psy).

La banque **Circuit 909 (MIT)** ajoute un kick de synthèse dérivé de la recette DSP AfterBirth. Elle se choisit dans les banques Masterpiece et ne contient aucun sample de ROM. Les attributions et la licence du composant sont dans [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

**Machines par style · Auto** sélectionne une palette locale pour chacun des 216 styles (14 familles), en mode Masterpiece. Le moteur route les timbres disponibles en fonction de la famille et calcule les réglages propres à chaque style ; il ne charge ni API, ni modèles distants, ni samples propriétaires. Les circuits 808, 606 et 909 d'AfterBirth et la voix 303 sont utilisés dans les palettes appropriées. Les coups ou synthèses natives utiles restent en place, par exemple la basse roulante psy, le Reese des styles neuro et les kicks longs des styles hardcore. Les banques Circuit 606, Circuit 808 et Circuit 303 + 909 sont aussi sélectionnables à la main. Pas de nouvel équipement physique émulé au-delà des quatre circuits annoncés.

### Rack post-master
Reprends une génération NIKO ou importe un fichier audio local, puis écoute via le filtre DJ, la saturation et l’écho avec feedback limité. **REC** repart du début et capture tes gestes en stéréo après le rack ; **Arrêter** produit une prise partielle, et la fin naturelle donne un nouveau WAV 16 bits. Le master initial n’est ni remplacé ni envoyé à un service. L’enregistrement est limité à huit minutes (ou 96 Mio de PCM) ; le WAV contient uniquement le crédit « Niko Studio Design ». Chrome avec AudioWorklet sur HTTPS/localhost ; tester sur le matériel cible.
