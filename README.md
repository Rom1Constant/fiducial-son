# fiducial-son

Page web plein écran qui filme avec la caméra du téléphone (avant ou arrière), reconnaît le fiducial **amoeba n°0** de [reacTIVision](https://reactivision.sourceforge.net/) et déclenche un son.

- Ouvrir `index.html` en HTTPS (GitHub Pages), autoriser la caméra, toucher l'écran pour activer le son.
- `[CAM: ARR]` / `[CAM: AVT]` : choix de la caméra.
- `fiducial-0.png` : le marqueur à imprimer.

## Code

- `index.html` : la page complète, autonome (moteur de détection inclus).
- `src/fidtrack.js` : portage JavaScript de libfidtrack (reacTIVision), avec un mode tolérant (bruit, inclinaison, symboles approchés).
- `src/app.src.html` : interface et logique de la page.
- `python3 src/build.py` (depuis la racine) régénère `index.html`.

Pour changer le son : constante `SON` en haut du script de `src/app.src.html`.

## Licences

- libfidtrack © Ross Bencina, Martin Kaltenbrunner : GNU LGPL 2.1+ ; le portage `src/fidtrack.js` reste sous LGPL.
- Symboles amoeba © Martin Kaltenbrunner, Ross Bencina : CC BY-NC-SA (usage non commercial).
