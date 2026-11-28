export const theme = {
  colors: {
    /* ── Palette Ardoise & Champagne ── */
    primary:      '#2D3A4A',
    primaryHover: '#3D4E60',
    primaryLight: '#EDE8DF',
    accent:       '#D4A843',
    accentLight:  '#FBF6E8',
    /*
      Or lisible en texte sur fond clair. `accent` ne dépasse pas 2,21 de
      contraste sur blanc et 1,82 sur gray.100, quand WCAG AA demande 4,5 pour
      du petit texte et 3 pour une icône : il ne tient comme couleur de texte
      que sur navy, à 5,22. accentDark passe sur les 4 fonds clairs du thème,
      de 5,11 sur gray.100 à 6,24 sur blanc.
    */
    accentDark:   '#7A5C12',

    /* Sidebar / header dark */
    navy:         '#2D3A4A',
    navyHover:    '#3D4E60',
    navyLight:    '#EDE8DF',

    /* Surfaces & texte */
    white:        '#FFFFFF',
    error:        '#C0392B',
    success:      '#226241',
    /* Survol des boutons verts. Assombrit, là où primaryHover éclaircit :
       primary est trop sombre pour qu'un assombrissement se voie, success
       non. Blanc dessus donne 7,87 de contraste. */
    successHover: '#1B5E20',
    /*
      Fonds pâles des badges « fond clair + texte saturé ». Chacun est prévu
      pour porter la couleur pleine du même nom en texte : error sur errorLight
      donne 4,76 de contraste, success sur successLight 6,19, les 2 au-dessus
      des 4,5 que WCAG AA demande pour du petit texte.
    */
    errorLight:   '#FDECEA',
    successLight: '#E6EFE9',
    /*
      Avertissement, le 3e terme de la triade avec error et success. Il
      manquait, et une vingtaine d'ambres s'étaient éparpillés faute de token :
      6 fonds pâles et 4 textes pour le même sens. Des 4 textes, #C2410C est le
      seul à passer WCAG AA, les 3 autres allant de 3,00 à 4,44.
    */
    warning:      '#C2410C',
    warningLight: '#FFF7ED',
    /*
      Rouge des actions destructrices sur fond navy, sidebar et menu burger.
      error y est illisible, étant sombre sur sombre, et errorLight désigne
      déjà le fond pâle des badges. Donne 5,10 de contraste sur navy, contre
      4,17 pour le #FF6B6B qu'il remplace.
    */
    errorOnNavy:  '#FF8A8A',
    /*
      Texte secondaire sur fond navy, libellés de section et code client de la
      sidebar. Ces textes étaient du blanc transparent, rgba(255,255,255,.35)
      et .40, que le navigateur aplatit en #777f89 et #818992 sur navy, soit
      2,85 et 3,26 de contraste. Cette valeur est l'équivalent opaque d'un
      blanc à 54 %, et donne 4,60.

      Une couleur de texte ne se déclare pas en rgba : l'alpha dépend du fond
      sous elle, donc le contraste réel n'est lisible nulle part dans le code.
      C'est ce qui a permis à 94 noeuds de passer inaperçus jusqu'au scan axe
      du 28 novembre 2026.
    */
    mutedOnNavy:  '#9EA4AC',
    /*
      Orange de la marque FlowDiff, réservé au logo et à rien d'autre.

      Il donne 5,04 sur navy mais 1,88 sur fond clair, et c'est assumé : WCAG
      1.4.3 exempte le texte qui fait partie d'un logo ou d'un nom de marque,
      précisément pour qu'une identité n'ait pas à être redessinée. Le scan
      axe l'exclut par l'attribut data-logotype que porte le wordmark.

      L'exemption vaut pour le logo, pas pour ce qui l'entoure : la baseline
      sous le wordmark est du texte courant et garde gray.600. Employer cet
      orange ailleurs qu'en logo serait un défaut.
    */
    brand:        '#E89B2E',

    gray: {
      50:  '#F8F5EE',
      100: '#EDE8DF',
      200: '#DAD4C8',
      400: '#6A6A66',
      600: '#555550',
      800: '#111111',
    },
  },
  typography: {
    fontFamily:      "'Open Sans', Arial, sans-serif",
    fontFamilySerif: "'Playfair Display', Georgia, serif",
    fontFamilyMono:  "'DM Mono', 'Courier New', monospace",
    sizes: {
      xs:   '0.75rem',
      sm:   '0.875rem',
      md:   '1rem',
      lg:   '1.125rem',
      xl:   '1.25rem',
      '2xl':'1.5rem',
      '3xl':'1.875rem',
    },
    weights: {
      normal:   400,
      medium:   500,
      semibold: 600,
      bold:     700,
    },
    lineHeights: {
      tight:   1.2,
      normal:  1.5,
      relaxed: 1.75,
    },
  },
  spacing: {
    xs:   '4px',
    sm:   '8px',
    md:   '16px',
    lg:   '24px',
    xl:   '32px',
    '2xl':'48px',
    '3xl':'64px',
  },
  radii: {
    sm:   '4px',     // badges, tags, indicateurs
    md:   '6px',     // boutons, inputs
    lg:   '10px',    // cards
    xl:   '14px',    // modals, grands panneaux
    full: '9999px',  // pills, avatars
  },
  breakpoints: {
    mobile: '768px',
    xs: '360px',
    sm: '480px',
    md: '768px',
    lg: '1024px',
    xl: '1400px',
  },
  layout: {
    sidebarWidth:        '220px',
    headerHeight:        '64px',
    mobileHeaderHeight:  '112px',
    bottomNavHeight:     '64px',
    demoBannerHeight:    '34px',
    footerHeight:        '48px',
  },
} as const

export type Theme = typeof theme
