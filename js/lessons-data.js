const LESSONS = [
  {
    id: 'debutant-1',
    title: 'Premiers pas',
    level: 'Débutant',
    description: 'Tenue de la guitare, cordes et notes à vide',
    steps: [
      {
        title: 'Bien tenir sa guitare',
        content: `
          <p>Assieds-toi bien droit. Pose la guitare sur ta cuisse droite (ou gauche si tu es gaucher). Le manche doit être légèrement relevé.</p>
          <p>La main gauche (manche) forme un « C » : le pouce derrière le manche, les doigts prêts à appuyer sur les cordes.</p>
          <p>La main droite se place au-dessus de la rosace pour gratter ou pincer.</p>
          <div class="tip-box">💡 Astuce : détends les épaules. Une posture détendue = un meilleur son et moins de fatigue.</div>
        `
      },
      {
        title: 'Les 6 cordes',
        content: `
          <p>De la plus grave (épaisse) à la plus aiguë (fine) :</p>
          <ol style="padding-left:20px;margin:12px 0;line-height:1.8">
            <li><strong>6e</strong> — Mi grave (E2)</li>
            <li><strong>5e</strong> — La (A2)</li>
            <li><strong>4e</strong> — Ré (D3)</li>
            <li><strong>3e</strong> — Sol (G3)</li>
            <li><strong>2e</strong> — Si (B3)</li>
            <li><strong>1re</strong> — Mi aigu (E4)</li>
          </ol>
          <div class="tip-box">🎵 Mémorise avec : « <strong>E</strong>lle <strong>A</strong>dore <strong>D</strong>es <strong>G</strong>ros <strong>B</strong>onbons <strong>E</strong>xquis »</div>
        `
      },
      {
        title: 'Jouer les cordes à vide',
        content: `
          <p>Active le micro, puis joue chaque corde une par une (sans appuyer avec la main gauche).</p>
          <p>Regarde l’accordeur : tu dois obtenir E, A, D, G, B, E.</p>
          <div class="tip-box">Si une corde n’est pas juste, va dans l’onglet <strong>Accordeur</strong> et règle-la avant de continuer.</div>
        `
      },
      {
        title: 'Premier exercice',
        content: `
          <p>Joue lentement les 6 cordes de la plus grave à la plus aiguë, puis reviens.</p>
          <p>Compte à voix haute : 1-2-3-4 sur chaque corde.</p>
          <div class="tip-box">🎯 Objectif : un son clair et régulier. Pas de corde qui grésille.</div>
        `
      }
    ]
  },
  {
    id: 'debutant-2',
    title: 'Accord Em',
    level: 'Débutant',
    description: 'Ton premier accord : Mi mineur',
    steps: [
      {
        title: 'Pourquoi commencer par Em ?',
        content: `
          <p>L’accord <strong>Em</strong> (Mi mineur) est l’un des plus faciles : seulement 2 doigts, et les autres cordes restent à vide.</p>
          <p>Il sonne bien, il est utilisé dans énormément de chansons, et il te donne confiance rapidement.</p>
        `
      },
      {
        title: 'Position des doigts',
        content: `
          <div class="diagram-wrap" id="lesson-diagram-em"></div>
          <p><strong>Majeure</strong> → 5e corde, 2e case<br>
          <strong>Annulaire</strong> → 4e corde, 2e case</p>
          <p>Les 4 autres cordes restent à vide (0).</p>
          <div class="tip-box">Appuie juste derrière la frette (pas au milieu de la case) pour un son propre.</div>
        `
      },
      {
        title: 'Joue et écoute',
        content: `
          <p>Place tes doigts, puis gratte toutes les cordes lentement de la 6e vers la 1re.</p>
          <p>Chaque corde doit sonner clairement. Si une corde grésille, appuie un peu plus fort ou ajuste l’angle du doigt.</p>
          <div class="tip-box">Utilise le micro : la note principale détectée devrait être autour de E ou B.</div>
        `
      },
      {
        title: 'Exercice de transition',
        content: `
          <p>Enlève les doigts → joue les cordes à vide → replace Em → joue à nouveau.</p>
          <p>Répète 10 fois. Le but est de placer l’accord rapidement et sans regarder.</p>
        `
      }
    ]
  },
  {
    id: 'debutant-3',
    title: 'Accord Am',
    level: 'Débutant',
    description: 'La mineur — le cousin de Em',
    steps: [
      {
        title: 'Présentation',
        content: `
          <p>L’accord <strong>Am</strong> ressemble beaucoup à Em, mais décalé d’une corde.</p>
          <p>Tu utilises 3 doigts cette fois.</p>
        `
      },
      {
        title: 'Position',
        content: `
          <div class="diagram-wrap" id="lesson-diagram-am"></div>
          <p><strong>Index</strong> → 2e corde, 1re case<br>
          <strong>Majeur</strong> → 4e corde, 2e case<br>
          <strong>Annulaire</strong> → 3e corde, 2e case</p>
          <p>La 6e corde n’est <strong>pas</strong> jouée (×).</p>
        `
      },
      {
        title: 'Son clair',
        content: `
          <p>Gratte à partir de la 5e corde seulement.</p>
          <p>Vérifie que la 1re corde (à vide) sonne bien et que l’index n’étouffe pas la corde d’à côté.</p>
        `
      },
      {
        title: 'Changement Em ↔ Am',
        content: `
          <p>C’est l’exercice le plus important de cette leçon :</p>
          <ol style="padding-left:20px;line-height:1.7">
            <li>Joue Em (4 temps)</li>
            <li>Passe à Am (4 temps)</li>
            <li>Reviens à Em…</li>
          </ol>
          <div class="tip-box">Commence très lentement. La précision d’abord, la vitesse ensuite.</div>
        `
      }
    ]
  },
  {
    id: 'debutant-4',
    title: 'Accords G et C',
    level: 'Débutant',
    description: 'Deux accords majeurs essentiels',
    steps: [
      {
        title: 'L’accord G',
        content: `
          <div class="diagram-wrap" id="lesson-diagram-g"></div>
          <p>G (Sol majeur) utilise souvent 3 ou 4 doigts selon la version. On commence par la version classique.</p>
          <p>Majeure sur 6e corde (3e case), index sur 5e (2e case), annulaire sur 1re (3e case).</p>
        `
      },
      {
        title: 'L’accord C',
        content: `
          <div class="diagram-wrap" id="lesson-diagram-c"></div>
          <p>C (Do majeur) : index sur 2e corde (1re case), majeur sur 4e (2e case), annulaire sur 5e (3e case).</p>
          <p>La 6e corde n’est pas jouée.</p>
        `
      },
      {
        title: 'Enchaînement G – C – Am – Em',
        content: `
          <p>Ces 4 accords forment une progression très courante (vi – IV – I – V dans certaines tonalités, ou similaire).</p>
          <p>Travaille chaque changement isolément, puis enchaîne les 4.</p>
          <div class="tip-box">Quand tu maîtrises ces 4 accords, tu peux déjà jouer des dizaines de chansons !</div>
        `
      }
    ]
  },
  {
    id: 'inter-1',
    title: 'Rythme et strumming',
    level: 'Intermédiaire',
    description: 'Bases du grattage rythmique',
    steps: [
      {
        title: 'Le mouvement de base',
        content: `
          <p>Le bras (pas seulement le poignet) fait un mouvement de haut en bas régulier.</p>
          <p>Temps forts = grattage vers le bas (↓)<br>
          Contretemps = grattage vers le haut (↑) optionnel</p>
        `
      },
      {
        title: 'Pattern simple 4/4',
        content: `
          <p>Sur 4 temps :</p>
          <p style="font-size:1.4rem;text-align:center;margin:16px 0;letter-spacing:4px"><strong>↓ &nbsp; ↓ &nbsp; ↓ &nbsp; ↓</strong></p>
          <p>Puis ajoute les upstrokes :</p>
          <p style="font-size:1.3rem;text-align:center;margin:16px 0;letter-spacing:2px"><strong>↓ ↑ ↓ ↑ ↓ ↑ ↓ ↑</strong></p>
          <div class="tip-box">Utilise le métronome (mode Pratique) à 60-70 BPM pour commencer.</div>
        `
      },
      {
        title: 'Mute et accents',
        content: `
          <p>Pour varier, tu peux étouffer légèrement les cordes avec la paume (palm mute) ou accentuer certains temps.</p>
          <p>Écoute des chansons simples et essaie de reproduire le pattern de grattage à l’oreille.</p>
        `
      }
    ]
  },
  {
    id: 'inter-2',
    title: 'Power chords',
    level: 'Intermédiaire',
    description: 'Les accords du rock',
    steps: [
      {
        title: 'Qu’est-ce qu’un power chord ?',
        content: `
          <p>Un power chord (ou accord de quinte) ne contient que la fondamentale et la quinte. Pas de tierce → il n’est ni majeur ni mineur.</p>
          <p>Ils sont très utilisés en rock, punk, métal car ils sonnent puissants avec de la distorsion.</p>
        `
      },
      {
        title: 'Forme de base (E5)',
        content: `
          <div class="diagram-wrap" id="lesson-diagram-e5"></div>
          <p>Index sur la 5e corde (2e case), majeur ou annulaire sur la 4e corde (2e case). 6e corde à vide.</p>
        `
      },
      {
        title: 'Déplacer la forme',
        content: `
          <p>La même forme déplacée sur le manche change de tonalité :</p>
          <ul style="padding-left:20px;line-height:1.7">
            <li>3e case sur 6e corde → G5</li>
            <li>5e case → A5</li>
            <li>etc.</li>
          </ul>
          <div class="tip-box">Une fois la forme automatisée, tu peux jouer la majorité des riffs rock.</div>
        `
      }
    ]
  }
];
