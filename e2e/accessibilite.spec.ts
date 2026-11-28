import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { login } from './helpers'

/*
  Garde-fou d'accessibilité. Il a été ajouté le 28 novembre 2026 après avoir
  relevé 112 violations de contraste qu'aucun test ne voyait, dont 94 venaient
  de couleurs déclarées en rgba : le navigateur aplatit l'alpha sur le fond, si
  bien que le contraste réel n'apparaît nulle part dans le code et qu'aucune
  relecture de source ne peut le mesurer. Seul un scan du rendu les trouve.

  Deux exclusions, et elles sont limitées à ce que WCAG autorise :

  - `iframe` : le lecteur YouTube des flash infos. Son markup appartient à
    YouTube, qui y laisse 9 violations. Les corriger est hors de notre portée.
  - `[data-logotype]` : le « Diff » et la pastille « PRO » du wordmark, qui
    portent l'orange de la marque. WCAG 1.4.3 exempte le texte appartenant à
    un logo ou à un nom de marque, précisément pour qu'une identité n'ait pas
    à être redessinée. L'exemption s'arrête au logo : la baseline qui le suit
    est du texte courant et reste vérifiée.

  Rien d'autre ne s'exclut. Une violation qui apparaît est à corriger, pas à
  ajouter ici.
*/

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']

const ROUTES_CONNECTE = [
  '/', '/recherche', '/a-paraitre', '/nouveautes', '/fonds', '/panier',
  '/top-ventes', '/selections', '/flash-infos', '/compte', '/historique',
  '/contact', '/parametres', '/aide', '/cgv', '/facturation', '/edi', '/offices',
]

const ROUTES_PUBLIQUES = ['/login', '/register', '/forgot-password']

/*
  axe lit les couleurs calculées, donc il doit lire une page peinte. Scanné
  trop tôt, il ne trouve pas le fond d'un élément, remonte jusqu'à la racine
  du layout et rapporte des contrastes faux : 9 faux positifs sur /contact
  pendant l'écriture de ce test. Attendre le titre suffit, et vaut mieux
  qu'une pause fixe, qui serait tantôt trop courte tantôt du temps perdu.
*/
/*
  Neutralise animations et transitions. Sans ça, axe mesure des images
  intermédiaires : sur /recherche, un ancêtre à `opacity: 0.92` en pleine
  animation fadeIn mélangeait le texte au fond et produisait 2 fausses
  violations. L'accessibilité porte sur l'état final, pas sur chaque frame
  d'un fondu, et une pause fixe ne garantirait rien.
*/
const SANS_ANIMATION = `
  *, *::before, *::after {
    animation-duration: 0s !important;
    animation-delay: 0s !important;
    transition-duration: 0s !important;
    transition-delay: 0s !important;
  }
`

async function scan(page: Parameters<typeof login>[0]) {
  await page.addStyleTag({ content: SANS_ANIMATION })
  /*
    Attendre les polices puis une frame, et non un élément de la page : tout
    sélecteur serait faux quelque part, /recherche sans requête n'ayant même
    pas de <h1>. Ces 2 conditions disent exactement ce qu'axe exige, « la
    page est peinte », sur n'importe quelle route.
  */
  await page.evaluate(() =>
    document.fonts.ready.then(() => new Promise(r => requestAnimationFrame(() => r(null))))
  )

  return new AxeBuilder({ page })
    .withTags(TAGS)
    .exclude('iframe')
    .exclude('[data-logotype]')
    .analyze()
}

// Un message lisible vaut mieux qu'un compte : il dit quoi corriger et où.
function decrire(violations: Awaited<ReturnType<typeof scan>>['violations']) {
  return violations
    .map(v => `${v.id} (${v.nodes.length}) : ${v.nodes[0]?.html.slice(0, 120)}`)
    .join('\n')
}

test.describe('accessibilité, aucune violation WCAG 2.1 AA', () => {
  test('pages publiques', async ({ page }) => {
    for (const route of ROUTES_PUBLIQUES) {
      await page.goto(route)
      const { violations } = await scan(page)

      expect(violations, `${route}\n${decrire(violations)}`).toEqual([])
    }
  })

  test('pages connectées', async ({ page }) => {
    await login(page)

    for (const route of ROUTES_CONNECTE) {
      await page.goto(route)
      const { violations } = await scan(page)

      expect(violations, `${route}\n${decrire(violations)}`).toEqual([])
    }
  })
})
