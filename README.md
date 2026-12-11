# GuitareLab — Apprendre la guitare

Application web progressive (PWA) pour apprendre à jouer de la guitare.

## Fonctionnalités

- **Accordeur intelligent** : détection de la note via le micro, affichage des cents (trop bas / trop haut)
- **Bibliothèque d’accords** : accords ouverts, barrés et power chords avec diagrammes
- **Leçons guidées** : du débutant (tenue, Em, Am, G, C…) à l’intermédiaire (rythme, power chords)
- **Mode pratique** : notes à reconnaître, changements d’accords, métronome
- **Fonctionne hors-ligne** une fois chargée (PWA)
- **Responsive** : téléphone, tablette et ordinateur

## Utilisation

### En local (développement)

Il faut un serveur HTTP (le micro ne fonctionne pas en `file://`).

```bash
# Avec Python
cd guitar-app
python3 -m http.server 8080

# Puis ouvre http://localhost:8080
```

Ou avec Node :

```bash
npx serve .
```

### Sur téléphone / tablette

1. Ouvre l’URL dans Chrome (Android) ou Safari (iOS)
2. Autorise l’accès au micro
3. Menu → « Ajouter à l’écran d’accueil » pour une expérience plein écran

### Important

- **HTTPS** (ou localhost) est obligatoire pour accéder au micro.
- Place-toi dans un environnement calme et rapproche le téléphone/ordinateur de la guitare.
- La détection de pitch fonctionne mieux sur les notes isolées et les cordes à vide.

## Structure

```
guitar-app/
├── index.html
├── css/styles.css
├── js/
│   ├── pitch.js          # Détection de hauteur (Web Audio)
│   ├── chords-data.js    # Données des accords + diagrammes SVG
│   ├── lessons-data.js   # Contenu des leçons
│   └── app.js            # Logique de l’application
├── icons/
├── manifest.json
└── sw.js                 # Service worker (hors-ligne)
```

## Technologies

- HTML / CSS / JavaScript vanilla (pas de framework)
- Web Audio API + getUserMedia
- Algorithme d’autocorrélation pour la détection de pitch
- PWA (manifest + service worker)

Bon apprentissage ! 🎸
