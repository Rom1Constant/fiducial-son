"""Assemble les pages à partir des sources.

  index.html          page autonome (à héberger en HTTPS, ex. GitHub Pages)
  fiducial-voix.html  même page, au format Artifact claude.ai
Le moteur de détection (fidtrack.js) est intégré dans chaque page.
"""
lib = open('src/fidtrack.js', encoding='utf-8').read()
src = open('src/app.src.html', encoding='utf-8').read().replace('/*FIDTRACK*/', lib)
open('src/fiducial-voix.artifact.html', 'w', encoding='utf-8').write(src)
head = ('<!doctype html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n'
        '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n</head>\n<body>\n')
open('index.html', 'w', encoding='utf-8').write(head + src + '\n</body>\n</html>\n')
