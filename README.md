# ACID GROOVE by NIKO

## Prises acoustiques par style

En **Machines par style**, Afro House / Organic House associent congas et shaker enregistrés, Tribal House / Tribal Techno ajoutent claves et shaker, Jungle / Breakbeat / Big Beat / Liquid DnB utilisent une caisse claire et un shaker enregistrés, et UK Garage / Garage House associent caisse claire et claves. Deux prises par instrument, lues à partir de PCM local. La grosse caisse et la basse restent synthétisées et les banques manuelles restent intactes. Il ne s'agit pas de breaks issus de morceaux commerciaux. Sans les fichiers de prises, le générateur reprend la percussion modélisée. Sources CC0 et transformations dans [les crédits](THIRD_PARTY_NOTICES.md).



**Générateur de musique électronique et export WAV/MP3.** Les morceaux sont composés et synthétisés dans le navigateur, sans compte ni serveur de génération.

[Ouvrir ACID GROOVE](https://nikoju1977.github.io/Acid-groove-by-Niko/) · [Contrôles GitHub](https://github.com/Nikoju1977/Acid-groove-by-Niko/actions)

1. Choisis un style ou cherche une inspiration par nom. À style et seed identiques, les réglages du profil déterminent le tempo, la rythmique, les timbres et l’arrangement.
2. Choisis la durée et le format, puis écoute l’extrait avant de valider la génération.
3. Écoute le résultat ou télécharge le WAV (16 ou 24 bits) ou le MP3 stéréo 320 kb/s. Les fichiers contiennent uniquement le crédit artiste `Niko Studio Design`.

Le catalogue local compte 216 styles et 28 banques, dont les machines 303/606/808/909 adaptées au style. Les cinq inspirations initiales sont des interprétations musicales. Les noms techno et house de l’index [Wikidata CC0](https://www.wikidata.org/wiki/Wikidata:SPARQL_query_service/Copyright) suggèrent seulement un réglage de genre, pas un profil individuel. L’extrait n’est pas exhaustif ; [requête source](docs/artist-index.rq). Aucun enregistrement ni catalogue Beatport n’est utilisé. Aucun artiste n’est crédité sur le fichier exporté à la place du studio.

## Langues

Le même sélecteur propose le français, l’anglais, l’espagnol et l’allemand sur ACID GROOVE et PAD 16. Le choix reste dans ton navigateur, sans compte, sans rechargement et sans interrompre une prise. Les noms d’artistes, de sons importés et les noms techniques des machines restent inchangés. Les contrôles natifs audio et les boîtes de fichier utilisent la langue du navigateur.

## Placement du groove du PAD

Après avoir chargé un groove, choisis **Tout le morceau**, **Drops seulement** ou **Breaks seulement**. Dans un placement ciblé, la boucle reprend sur le premier temps de chaque section et ses entrées/sorties sont adoucies pour éviter le clic. La préécoute compare **A sans PAD** et **B avec PAD** sur le même passage. Écoute B jusqu’à la fin pour approuver le mix. Si un morceau trop court ne contient pas la section choisie, augmente sa durée ou sélectionne **Tout le morceau**.

## NIKO PAD 16

Le [sampler](sampler/) est un écran séparé : 16 pads, import audio local, REC quantifié, 4 patterns et export WAV. L’accueil reste consacré au générateur WAV/MP3. Les sources du sampler sont sous [MIT](sampler/LICENSE.txt), sans affiliation Akai. Pour les commandes et les limites, voir [le guide du sampler](sampler/README.md).

## Installation et tests

Application statique. En local : `python3 -m http.server 8765`, puis ouvrir `http://localhost:8765/`. Le WAV ne requiert aucun encodeur externe. Le MP3 charge LAME.js 1.2.1 ; sans connexion à l’encodeur, reste en WAV. Le WAV respecte la durée choisie jusqu’à 10:00 exactement, même si le tempo fait finir le morceau entre deux mesures. Le MP3 peut ajouter une fraction de seconde pour le remplissage de l’encodeur. Une estimation du poids s’affiche avant le rendu (environ 159 Mo en WAV 24 bits, 106 Mo en WAV 16 bits ou 24 Mo en MP3 pour dix minutes). Les longues durées coûtent plus de mémoire et de calcul ; garde l’onglet ouvert jusqu’au téléchargement.

- `track-ui.js` : interface, profils, validation après écoute et téléchargement.
- `track-worker.js` : composition déterministe par seed, synthèse, mastering et encodage dans un worker.
- `machine-dsp.js` : machines locales. Voir les [attributions des composants](THIRD_PARTY_NOTICES.md).
- `node --test tests/audio-quality.cjs` : tests audio et arrangements. Le contrôle navigateur utilise Chromium à largeur de téléphone. Il ne garantit pas la qualité artistique ni les rendus longs sur appareil physique.

Le rack d’effets post-master, le laboratoire, le séquenceur et les moteurs neuronaux ne font plus partie de l’interface publique. Le [code avant simplification](https://github.com/Nikoju1977/Acid-groove-by-Niko/tree/b50d197d55da412ebccaa4e5abec6f7f1a53dd92) et ses documents restent dans l’historique ; les droits existants sont conservés.

### Niko Techno Essentials

Dans **Réglages du morceau → Banque sonore**, choisir **Niko Techno · Hypnotique**, **Acid** ou **Hard**. Les trois banques utilisent 24 one-shots CC0 (kicks, charleys, claps, caisses claires et percussions), sans compte ni logiciel externe. Les kicks associent une attaque échantillonnée et le corps synthétique du générateur ; la basse acid ou le rumble reste piloté par le style du morceau. Le kit Hypnotique ménage un grave plus long, Acid garde un retour de basse plus rapide et moins de rumble, Hard laisse davantage de place à l’attaque du kick. Préécoute et export restent locaux. [Provenance des sons](THIRD_PARTY_NOTICES.md#niko-techno-essentials-audio).

### Banques d’instruments mélodiques

Dans **Réglages du morceau → Instruments mélodiques**, les profils Warehouse, Acid et Psy façonnent la basse et le synthé sans changer la banque de batterie. Piano à queue, marimba et vibraphone jouent les accords du morceau avec des notes réellement enregistrées par VCSL (CC0), transposées dans la tonalité choisie. La palette d’origine reste disponible. Aucun logiciel externe ni boucle préfabriquée.

## Agentic Masterpiece Studio

Sur l'accueil, sélectionne Studio (4), Expert (8) ou Masterpiece (12).
Le moteur local évalue des variantes de seed avec trois évaluateurs spécialisés :
mesures du signal (extrait de 24 s à 12 kHz), motifs, arrangement MIDI.
Il rejette les extraits techniquement invalides, classe les autres, puis propose
la préécoute de la seed gagnante sur la timeline originale. L'export réutilise
cette seed sans nouvelle sélection. Direct conserve la seed manuelle et reste
le défaut pour limiter le coût CPU/mémoire des téléphones. Le score n'est pas
une mesure de qualité artistique ni une validation du master complet.

### Directeur neuronal facultatif (ordinateur)

1. Installer [llama.cpp](https://github.com/ggml-org/llama.cpp) et un GGUF
   compatible, par exemple [Qwen3-4B-Instruct-2507](https://huggingface.co/Qwen/Qwen3-4B-Instruct-2507)
   (Apache-2.0 pour le modèle original ; vérifier la licence du GGUF).
2. Démarrer `llama-server -m /chemin/modele.gguf --host 127.0.0.1 --port 8080 -c 4096`.
   Ne pas activer les outils, ni exposer le serveur sur Internet.
3. Exporter le rapport JSON après la préécoute, puis depuis le dépôt lancer
   `python -m engine.agent_director acid-groove-agent-report.json --intent "Groove hypnotique et dynamique"`.
4. Le directeur recommande une seed issue des variantes valides, à moins de
   cinq points du meilleur score. Il ne reçoit pas le son et ne peut pas
   exécuter de code. En cas d'échec, la sélection déterministe reste disponible.
   Reporter la seed recommandée en mode Direct, puis préécouter et valider.
   Ce module est optionnel, sans Ollama ni clé API ; le navigateur reste autonome.
   Le téléchargement du modèle et les ressources matérielles restent nécessaires.

Tests : `python -m unittest discover -s tests -p test_agent_director.py`.

## SINGULARITY X — Adaptive Mix Intelligence

Option facultative, sans dépendance externe : mesure des sept bus, proposition
de corrections de niveau et de grave, puis comparaison du mix original et de
deux intensités de correction sur une version courte de 24 secondes.
Le moteur conserve l'original si l'amélioration du score technique est
inférieure à 0,5 point ou si la correction dégrade excessivement les indicateurs
de mono, de dynamique ou de silence. La correction retenue est transportée
avec les réglages approuvés jusqu'au rendu final. Le rapport du master affiche
les mesures calculées sur le morceau complet (LUFS et crête interpolée non certifiés).
Le proxy court ne garantit ni l'amélioration de chaque section du morceau
ni la préférence artistique. L'option reste désactivée par défaut pour mobile.

## SONIC DNA / SONIC MEMORY

Le moteur Elite produit un génome de huit paramètres de synthèse additive
(harmoniques, résonance, enveloppe et phase), mesuré sur trois registres.
Après validation et export d'un morceau, le timbre peut être mémorisé dans
une banque locale de 32 génomes. Rejouer conserve le génome exact ; Évoluer
utilise le timbre sélectionné et jusqu'à sept autres parents dans une
recherche déterministe par mutation et croisement. La préécoute fixe le
génome pour les analyses et l'export. Le mélange Elite reste réglable.
La banque est exportable en JSON (sauvegarde externe, pas encore d'import).
Il s'agit d'une mémoire explicite de préférences, pas d'un entraînement
neuronal ni d'un apprentissage automatique depuis les fichiers audio.

## Techno Instrument Library
48 nouveaux presets synthétiques répartis en 12 familles : acid, FM industrielle,
rumble, dub, rave, hypnotic, hard, tribal, Reese, mélodique, ambient et Detroit.
Ils modifient les oscillateurs, le grave, le lead, les nappes et les stabs du moteur,
selon les possibilités du style choisi. Ils ne sont pas 48 synthétiseurs physiques
échantillonnés. Import facultatif de 1 à 12 notes WAV PCM de 5 s maximum
(noms C4.wav, G4.wav, C5.wav, etc.) : conversion mono 24 kHz, transposition
et lecture polyphonique sur les accords ; les fichiers restent dans la session.
Sources externes à télécharger soi-même : [Frequency 303](https://www.frequency303.com/samples/)
(packs MS-20, TX81Z, CC0 selon l'auteur). Aucune de leurs données audio n'est
redistribuée dans ce commit. Banque Sonic Memory portée à 512 génomes.

### Techno multisamples

Trois banques CC0 (12 notes sources) sont préparées automatiquement lors du build Pages : TX81Z Clavisynth, TX81Z FM Piano, FreePats Lately Bass. Les deux premières jouent les accords; la dernière alimente le bus basse. Le script vérifie les empreintes des blobs Git avant conversion. En local, exécuter `python3 engine/build_techno_multisamples.py --output .` avec FFmpeg installé. Si le build échoue, les banques ne sont pas publiées. Les 48 presets synthétiques restent disponibles. Les WAV personnels et les stabs synthétiques sont désormais déclenchés aussi en techno.

### Techno Layer Rack

Choisir indépendamment le profil mélodique, 12 couches de basse et 8 couches de stabs/accords (hors Auto). Les options Auto préservent les anciens réglages. Deux mélanges règlent la part des échantillons, sans agir sur les instruments non échantillonnés. Les banques construites par Pages sont mises en cache après leur premier chargement réussi, sans augmenter le précache initial. Les combinaisons nécessitant ces banques restent soumises à la réussite du build des sources CC0.

### MODULAR X

Douze presets originaux de synthèse techno, couche mélodique optionnelle : deux oscillateurs à tables d'ondes additives multi-résolutions, morphing, modulation de phase FM, LFO lié au tempo, enveloppe, filtre passe-bas TPT résonant, saturation et mélange. Sept commandes utilisateur, calcul local déterministe. Le filtrage des harmoniques réduit le risque de repliement spectral sans garantir une FM sans aliasing. Le rack est fixe, pas encore un patchbay à câbles ni un export de banque WAV. Tests de signal 8/44,1 kHz.

### Kick Designer X / Rumble Factory

8 profils de kicks originaux synthétisés, réglages d'accord, durée, saturation, transient et balayage. Option d'accord sur la tonique dans un registre grave proche de la fréquence du preset. Remplace uniquement le kick de la banque sélectionnée. 6 profils de rumble mono, résonateur accordé et excité par le kick, retard lié au tempo, feedback borné, filtre et ducking. Les deux modules sont facultatifs (Off par défaut). Le rumble passe aussi par le processeur de grave existant. Tests isolés de signal et reproductibilité à 8 et 44,1 kHz ; pas de certification perceptuelle ni de mesure true peak.

### INDUSTRIAL TEXTURE X

Seize instruments de percussion originaux par synthèse modale : plaques, enclumes, tubes, cloches, engrenages et textures mécaniques. Chaque voix combine jusqu'à six modes amortis et une excitation bruitée déterministe, avec contrôle d'accord, matériau (écartement des modes et amortissement), impact, saturation et mélange. Quatre variations par percussion, génération à l'initialisation du moteur. Routage sur percussions ou percussions/hats/snares, sans modifier le kick. Option Off par défaut. Ce sont des modèles sonores synthétiques, pas des enregistrements physiques ni une simulation mécanique FEM.

### NEURO-GRANULAR FUSION X

Huit transformations granulaires du signal PCM effectivement joué : leads (incluant Modular X et Elite), nappes et accords, percussions sans kick, acid, ou source hybride. Mémoire circulaire mono de 2 s, 16 grains simultanés maximum, fenêtres de Hann, lecture inverse et transposition selon le preset, modulation du tempo et de l'énergie, filtre passe-haut et passe-bas, spatialisation stéréo. Les grains sont ajoutés au bus FX avant Clarity, sans écraser le signal source. Off par défaut, mix 0 équivalent au bypass. Aucun modèle neuronal : 'Neuro' est le nom de la technologie DSP. Le filtre d'entrée réduit les aigus lors de la transposition, sans garantie d'absence totale d'aliasing.

### ACOUSTIC 4D

Six scènes stéréo dynamiques pour les leads et nappes : Orbit, Warehouse, Intimate, Cinematic, Hypnotic, Dub Space. Mouvement lié au tempo, filtrage de distance sur la composante latérale, réflexions précoces à retard interpolé, et contrôle de l'énergie latérale. Le module conserve exactement la moyenne L/R avant le traitement des bus suivants ; il ne touche pas aux bus kick et basse. Cinq commandes utilisateur. Off par défaut, mix 0 équivalent au bypass. Il ne s'agit pas d'un moteur binaural/HRTF, d'un rendu Atmos ni d'une simulation de distance physique calibrée. La compatibilité mono du master complet reste à mesurer.

### PERCEPTUAL MASTER X

Option d'analyse FFT 2048 points sur proxy 12 s à 16 kHz, six bandes et indicateurs de transitoires, crest, RMS et mono. Jusqu'à deux corrections de sous-grave, bas-médiums et présence, limitées à -3 dB par bande, comparées au rendu original. Le candidat doit réduire une pénalité spectrale heuristique et respecter des limites de dynamique, niveau, transitoires et mono. Sinon conservation de l'original. Les paramètres sélectionnés avant préécoute sont réutilisés à l'export avant compression/limitation existantes. Pas de modèle neuronal, mesure psychoacoustique certifiée ou prédiction de fatigue auditive. Les stems ne sont pas modifiés; analyse du master complet toujours réalisée par le moteur de loudness existant.

V69: the three CC0 instrument banks (12 verified source notes) are now committed as compact PCM JS assets so static Vercel and Pages deployments both include them. The checked-in versions use a windowed-sinc resampler and can be rebuilt with the existing FFmpeg helper. The worker reports available banks and the interface disables unavailable choices before rendering.
