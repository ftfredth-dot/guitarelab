/**
 * Chord library for GuitareLab
 * frets: array of 6 values (string 6 → 1). null = muted (x), 0 = open, number = fret
 * fingers: optional finger numbers (1-4) matching frets positions
 */
const CHORDS = {
  open: [
    {
      id: 'em',
      name: 'Em',
      fullName: 'Mi mineur',
      frets: [0, 2, 2, 0, 0, 0],
      fingers: [null, 2, 3, null, null, null],
      tips: 'Place le majeur sur la 5e corde (2e case) et l’annulaire sur la 4e corde (2e case). Toutes les autres cordes à vide.'
    },
    {
      id: 'am',
      name: 'Am',
      fullName: 'La mineur',
      frets: [null, 0, 2, 2, 1, 0],
      fingers: [null, null, 2, 3, 1, null],
      tips: 'Index sur la 2e corde (1re case), majeur sur la 4e (2e case), annulaire sur la 3e (2e case). La 6e corde n’est pas jouée.'
    },
    {
      id: 'c',
      name: 'C',
      fullName: 'Do majeur',
      frets: [null, 3, 2, 0, 1, 0],
      fingers: [null, 3, 2, null, 1, null],
      tips: 'Index sur la 2e corde (1re case), majeur sur la 4e (2e case), annulaire sur la 5e (3e case).'
    },
    {
      id: 'g',
      name: 'G',
      fullName: 'Sol majeur',
      frets: [3, 2, 0, 0, 0, 3],
      fingers: [2, 1, null, null, null, 3],
      tips: 'Majeur sur la 6e corde (3e case), index sur la 5e (2e case), annulaire (ou auriculaire) sur la 1re corde (3e case).'
    },
    {
      id: 'd',
      name: 'D',
      fullName: 'Ré majeur',
      frets: [null, null, 0, 2, 3, 2],
      fingers: [null, null, null, 1, 3, 2],
      tips: 'Index sur la 3e corde (2e case), annulaire sur la 2e (3e case), majeur sur la 1re (2e case). Cordes 5 et 6 non jouées.'
    },
    {
      id: 'e',
      name: 'E',
      fullName: 'Mi majeur',
      frets: [0, 2, 2, 1, 0, 0],
      fingers: [null, 2, 3, 1, null, null],
      tips: 'Index sur la 3e corde (1re case), majeur sur la 5e (2e case), annulaire sur la 4e (2e case).'
    },
    {
      id: 'a',
      name: 'A',
      fullName: 'La majeur',
      frets: [null, 0, 2, 2, 2, 0],
      fingers: [null, null, 1, 2, 3, null],
      tips: 'Index, majeur et annulaire côte à côte sur les cordes 4, 3 et 2 en 2e case.'
    },
    {
      id: 'dm',
      name: 'Dm',
      fullName: 'Ré mineur',
      frets: [null, null, 0, 2, 3, 1],
      fingers: [null, null, null, 2, 3, 1],
      tips: 'Index sur la 1re corde (1re case), majeur sur la 3e (2e case), annulaire sur la 2e (3e case).'
    },
    {
      id: 'f',
      name: 'F',
      fullName: 'Fa majeur (ouvert)',
      frets: [null, null, 3, 2, 1, 1],
      fingers: [null, null, 3, 2, 1, 1],
      tips: 'Version simplifiée sans barré. Index barre les cordes 1 et 2 en 1re case si possible.'
    },
    {
      id: 'em7',
      name: 'Em7',
      fullName: 'Mi mineur 7',
      frets: [0, 2, 0, 0, 0, 0],
      fingers: [null, 2, null, null, null, null],
      tips: 'Très simple : un seul doigt (majeur) sur la 5e corde en 2e case.'
    },
    {
      id: 'am7',
      name: 'Am7',
      fullName: 'La mineur 7',
      frets: [null, 0, 2, 0, 1, 0],
      fingers: [null, null, 2, null, 1, null],
      tips: 'Comme Am mais sans l’annulaire sur la 3e corde.'
    },
    {
      id: 'g7',
      name: 'G7',
      fullName: 'Sol 7',
      frets: [3, 2, 0, 0, 0, 1],
      fingers: [3, 2, null, null, null, 1],
      tips: 'Comme G mais index sur la 1re corde en 1re case au lieu de la 3e.'
    }
  ],
  barre: [
    {
      id: 'f-barre',
      name: 'F',
      fullName: 'Fa majeur (barré)',
      frets: [1, 3, 3, 2, 1, 1],
      fingers: [1, 3, 4, 2, 1, 1],
      tips: 'Index barre toutes les cordes en 1re case. Majeur sur la 3e (2e case), annulaire et auriculaire sur les cordes 5 et 4 en 3e case.'
    },
    {
      id: 'bm',
      name: 'Bm',
      fullName: 'Si mineur',
      frets: [null, 2, 4, 4, 3, 2],
      fingers: [null, 1, 3, 4, 2, 1],
      tips: 'Index barre les cordes 1 à 5 en 2e case. Forme de Am décalée.'
    },
    {
      id: 'bb',
      name: 'B♭',
      fullName: 'Si bémol majeur',
      frets: [null, 1, 3, 3, 3, 1],
      fingers: [null, 1, 2, 3, 4, 1],
      tips: 'Index barre les cordes 1 à 5 en 1re case. Forme de A décalée d’un demi-ton.'
    },
    {
      id: 'fshm',
      name: 'F♯m',
      fullName: 'Fa dièse mineur',
      frets: [2, 4, 4, 2, 2, 2],
      fingers: [1, 3, 4, 1, 1, 1],
      tips: 'Index barre toutes les cordes en 2e case. Forme de Em décalée.'
    }
  ],
  power: [
    {
      id: 'e5',
      name: 'E5',
      fullName: 'Power chord Mi',
      frets: [0, 2, 2, null, null, null],
      fingers: [null, 1, 2, null, null, null],
      tips: 'Corde à vide + 2e case sur les deux cordes suivantes. Base du rock.'
    },
    {
      id: 'a5',
      name: 'A5',
      fullName: 'Power chord La',
      frets: [null, 0, 2, 2, null, null],
      fingers: [null, null, 1, 2, null, null],
      tips: 'Même forme que E5, mais démarrant sur la 5e corde.'
    },
    {
      id: 'd5',
      name: 'D5',
      fullName: 'Power chord Ré',
      frets: [null, null, 0, 2, 3, null],
      fingers: [null, null, null, 1, 3, null],
      tips: 'Corde à vide (4e) + 2e et 3e cases.'
    },
    {
      id: 'g5',
      name: 'G5',
      fullName: 'Power chord Sol',
      frets: [3, 5, 5, null, null, null],
      fingers: [1, 3, 4, null, null, null],
      tips: 'Index en 3e case sur la 6e corde, puis 5e case sur les deux suivantes.'
    },
    {
      id: 'c5',
      name: 'C5',
      fullName: 'Power chord Do',
      frets: [null, 3, 5, 5, null, null],
      fingers: [null, 1, 3, 4, null, null],
      tips: 'Même forme que G5, démarrant sur la 5e corde.'
    }
  ]
};

/**
 * Draw a chord diagram as SVG
 */
function drawChordDiagram(chord, size = 160) {
  const strings = 6;
  const frets = 5;
  const padding = 18;
  const nutHeight = 6;
  const w = size;
  const h = size * 1.25;
  const stringSpacing = (w - padding * 2) / (strings - 1);
  const fretSpacing = (h - padding * 2 - nutHeight) / frets;

  let svg = `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" aria-label="Diagramme ${chord.name}">`;

  // Background
  svg += `<rect width="${w}" height="${h}" fill="#2a1845" rx="8"/>`;

  // Nut
  svg += `<rect x="${padding}" y="${padding}" width="${w - padding * 2}" height="${nutHeight}" fill="#f8f0ff" rx="1"/>`;

  // Frets
  for (let f = 1; f <= frets; f++) {
    const y = padding + nutHeight + f * fretSpacing;
    svg += `<line x1="${padding}" y1="${y}" x2="${w - padding}" y2="${y}" stroke="#b8a0d4" stroke-width="1.5"/>`;
  }

  // Strings
  for (let s = 0; s < strings; s++) {
    const x = padding + s * stringSpacing;
    svg += `<line x1="${x}" y1="${padding}" x2="${x}" y2="${padding + nutHeight + frets * fretSpacing}" stroke="#b8a0d4" stroke-width="${s === 0 || s === 5 ? 2 : 1.2}"/>`;
  }

  // Fingers / open / muted
  const startFret = Math.min(...chord.frets.filter(f => f !== null && f > 0), 1) || 1;
  const displayOffset = startFret > 1 ? startFret - 1 : 0;

  // Base fret number if barre position
  if (displayOffset > 0) {
    svg += `<text x="${padding - 10}" y="${padding + nutHeight + fretSpacing * 0.7}" fill="#b8a0d4" font-size="11" text-anchor="end">${startFret}</text>`;
  }

  for (let s = 0; s < strings; s++) {
    const fret = chord.frets[s];
    const x = padding + s * stringSpacing;

    if (fret === null) {
      // Muted
      svg += `<text x="${x}" y="${padding - 4}" fill="#ef4444" font-size="12" text-anchor="middle" font-weight="bold">×</text>`;
    } else if (fret === 0) {
      // Open
      svg += `<circle cx="${x}" cy="${padding - 6}" r="5" fill="none" stroke="#a855f7" stroke-width="1.8"/>`;
    } else {
      const displayFret = fret - displayOffset;
      if (displayFret >= 1 && displayFret <= frets) {
        const y = padding + nutHeight + (displayFret - 0.5) * fretSpacing;
        svg += `<circle cx="${x}" cy="${y}" r="9" fill="#a855f7"/>`;
        if (chord.fingers && chord.fingers[s]) {
          svg += `<text x="${x}" y="${y + 4}" fill="#1a0b2e" font-size="11" text-anchor="middle" font-weight="700">${chord.fingers[s]}</text>`;
        }
      }
    }
  }

  // String labels at bottom
  const labels = ['E', 'A', 'D', 'G', 'B', 'e'];
  for (let s = 0; s < strings; s++) {
    const x = padding + s * stringSpacing;
    svg += `<text x="${x}" y="${h - 4}" fill="#b8a0d4" font-size="9" text-anchor="middle">${labels[s]}</text>`;
  }

  svg += '</svg>';
  return svg;
}
