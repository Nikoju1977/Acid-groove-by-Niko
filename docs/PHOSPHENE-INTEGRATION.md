# Phosphene — moteur psytrance natif expérimental

Source : Rene Weller / reneweller-coding, https://github.com/reneweller-coding/Phosphene, version du commit `bb5de65c76c9efa8828b2b85ce0f1f71dfa4721e`. Licence AGPL-3.0 : conserver LICENSE, notices, attribution et respecter les obligations relatives au code source correspondant. Le sous-module reste une application indépendante; ne pas lier au code Acid Groove avant audit de compatibilité des licences. Les licences des données doivent aussi être vérifiées.

## Récupération du code réel

```sh
git submodule update --init --recursive vendor/phosphene
```

Le sous-module contient le cœur C++20 original, notamment Core/src/Kick.cpp, Bass.cpp, Acid.cpp, Perc.cpp, Poly.cpp, WaveTable.cpp, PsyFx.cpp, Composer.cpp, Dynamics.cpp, Engine.cpp. Ne pas modifier les fichiers originaux sans conserver leur provenance.

## Compilation locale facultative

CMake >= 3.22 et compilateur C++20 requis. À la racine d'Acid Groove :

```sh
cmake -S vendor/phosphene -B vendor/phosphene/build/acid-native -DPHOS_BUILD_PLUGIN=OFF -DPHOS_BUILD_TOOLS=ON -DPHOS_AVX2=OFF -DCMAKE_BUILD_TYPE=Release
cmake --build vendor/phosphene/build/acid-native --config Release --target phos_render
```

Utiliser le binaire `phos_render` produit (emplacement dépendant du générateur CMake), par exemple `phos_render --minutes 7 --seed 2026 --out psytrance.wav --report`. Ne pas confondre avec une compilation WebAssembly. Le fichier WAV peut être importé dans un éditeur audio ou écouté séparément. Les données additionnelles du moteur peuvent être nécessaires pour obtenir les timbres complets; consulter le README amont. Aucune action cloud ni Vercel ajoutée.

## Statut

Source épinglée, intégration native séparée. Compilation et tests audio non réalisés. Aucun changement de track-worker.js, machine-dsp.js ou de l'interface web. Le futur pont WebAssembly devra traiter la compatibilité des licences, les threads, l'absence de sockets dans le navigateur, les données du moteur et la mémoire mobile. Ne pas présenter cette branche comme un remplacement fonctionnel du moteur public.
