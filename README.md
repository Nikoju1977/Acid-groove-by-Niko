# ACID GROOVE by NIKO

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
