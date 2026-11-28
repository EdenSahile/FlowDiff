# CLAUDE.md

## ⚠️ RÈGLES ABSOLUES, À LIRE EN PREMIER

## Règles de travail en session

### Avant tout code
1. Lister les tâches avec `- [ ]` dans CONTEXT.md **avant** de commencer
2. Ne pas écrire une seule ligne de code avant que CONTEXT.md soit mis à jour

### Pendant le/ travail
3. Cocher `- [x]` dès qu'une tâche est terminée (TS clean)
4. S'arrêter après chaque tâche et demander validation avant de passer à la suivante
5. Ne jamais committer sans validation

### Fin de session ou feature terminée
6. Quand toutes les tâches sont [x] et que l'utilisateur le demande :
   - Vider la section "Session en cours"
   - Mettre à jour "État du build"
   - Laisser "Prochaines étapes" vide
   - Ne jamais ajouter de blocs datés dans CLAUDE.md

---

## Gestion des fichiers

- **CLAUDE.md** : contexte projet permanent + phases + décisions 
  techniques durables. Ne contient jamais de blocs session datés.
- **CONTEXT.md** : état vivant. Réécrit par Claude en fin de session 
  ou sur demande. Contient uniquement ce qui est en cours ou à faire.
- Les décisions techniques importantes prises en session → absorbées 
  dans CLAUDE.md, pas conservées sous forme de log.

---


## Contexte du projet

Application B2B **FlowDiff** à destination exclusive des **libraires**, permettant de passer des commandes de livres sur : 
- les titres de fonds déjà parus
- les nouveautés
- les titres à paraître
- Sur les meiilleurs ventes
- Sur des sélections et OP commerciales
  
L'app permet également :
- de voir les flash infos sur les titres, l'app, les auteurs etc..
- de passer des commandes depuis le site et de consulter une simulation EDI distincte
- de créer des listes de titres 
- de voir l'historique des commande
- de contacter son représentant ou service commercial
- de voir un dashboard sur la page d'accueil avec plusieurs statistiques

**Cible** : application **desktop** (interface large) ET **mobile responsive** (téléphone).
**Design source** : `/Users/macbookeden/Documents/Projets-code/ux-design-application-libraires.pdf`

---

## Charte graphique

> Palette actuelle, source de vérité : `src/lib/theme.ts`

Palette « Ardoise & Champagne ». Les valeurs ci-dessous sont celles de `theme.ts` au 28 novembre 2026. En cas de doute, c'est `theme.ts` qui a raison : cette table a déjà divergé sur 9 valeurs sur 13 après un changement de palette, et des calculs de contraste faits dessus se sont révélés faux.

| Rôle | Token | Valeur | Usage |
|------|-------|--------|-------|
| Ardoise principale | `primary` / `navy` | `#2D3A4A` | Fond header, sidebar, CTA primaires, texte titres |
| Ardoise hover | `primaryHover` / `navyHover` | `#3D4E60` | Hover CTA primaires |
| Champagne / accent | `accent` | `#D4A843` | Fonds, bordures, puces, icônes sur navy. **Jamais en texte sur fond clair** |
| Champagne texte | `accentDark` | `#7A5C12` | L'or quand il est un **texte sur fond clair** |
| Champagne clair | `accentLight` | `#FBF6E8` | Fonds or très clair |
| Beige surface | `primaryLight` / `navyLight` | `#EDE8DF` | Surfaces alternées, fond badges |
| Lin (fond page) | `gray.50` | `#F8F5EE` | Fond général de l'application |
| Beige surface | `gray.100` | `#EDE8DF` | Zones neutres |
| Gris bordure | `gray.200` | `#DAD4C8` | Bordures, séparateurs |
| Gris texte 3 | `gray.400` | `#6A6A66` | Placeholders, texte tertiaire |
| Gris texte 2 | `gray.600` | `#555550` | Texte secondaire |
| Gris texte 1 | `gray.800` | `#111111` | Texte principal |
| Erreur | `error` | `#C0392B` | Messages d'erreur, actions destructrices |
| Erreur, fond | `errorLight` | `#FDECEA` | Fond des badges d'erreur, porte `error` en texte |
| Avertissement | `warning` | `#C2410C` | Stock limité, réimpression, alertes EDI, en transit |
| Avertissement, fond | `warningLight` | `#FFF7ED` | Fond des badges d'avertissement, porte `warning` en texte |
| Erreur sur navy | `errorOnNavy` | `#FF8A8A` | Déconnexion dans la sidebar et le menu burger, seul rouge lisible sur navy |
| Succès | `success` | `#226241` | Confirmations, disponibilité, indicateur d'offre |
| Succès hover | `successHover` | `#1B5E20` | Survol des boutons verts |
| Succès, fond | `successLight` | `#E6EFE9` | Fond des badges de succès, porte `success` en texte |
| Blanc | `white` | `#FFFFFF` | Surfaces cards, fond inputs |

**Règle** : ne jamais hardcoder les couleurs dans les composants : toujours passer par `theme.colors.*`.

### Les badges vont par paires, fond pâle et texte saturé

Un badge se compose d'un fond pâle et de la couleur pleine du même nom en texte. Les 3 paires du thème, toutes au-dessus des 4,5 de contraste que WCAG AA demande pour du petit texte :

| Texte | sur fond | Contraste |
|---|---|---|
| `error` | `errorLight` | 4,76 |
| `success` | `successLight` | 6,19 |
| `warning` | `warningLight` | 4,88 |
| `accentDark` | `accentLight` | 5,78 |

Les fonds pâles manquaient au thème jusqu'au 28 novembre 2026, ce qui explique les 15 valeurs écrites en dur retirées ce jour-là. Un nouveau badge se sert de ces paires ; s'il a besoin d'une teinte qui n'existe pas, le token s'ajoute à `theme.ts` plutôt que la valeur au composant.

Restent hors thème 4 fonds pâles qui n'ont pas de couleur pleine associée : `#FFF7ED` et `#FEF3E2` (orange, avertissements), `#EFF4F1` (vert, univers Jeunesse) et `#F0EDE8` (lin, univers Adulte-pratique). Les couleurs d'univers forment un jeu à part, non tokenisé.

### Les deux sens du survol

`primaryHover` **éclaircit** `primary`, `successHover` **assombrit** `success`. Ce n'est pas une incohérence : `primary` (`#2D3A4A`) est trop sombre pour qu'un assombrissement se voie, `success` (`#226241`) non. Un futur token de survol se choisit sur ce critère, pas par symétrie avec les autres.

### Un seul vert, et il ne s'écrit pas à la main

Le projet a porté 8 verts pour un seul sens jusqu'au 28 novembre 2026 : `#2E7D32` 15 fois, `#1E7045` 7, `#16a34a` 7, `#1B5E20` 5, plus 3 verts pâles (`#E8F5E9`, `#E6F4EC`, `#E6F2EC`) séparés de moins de 2,4 % sur un canal, donc indiscernables.

La cause est datable : `#2E7D32` a été écrit le 22 avril 2026, et le token `success` créé le **23 avril**. Le vert ne contredisait pas le token, il le précédait d'un jour, et rien ne l'a rattrapé ensuite. `#16a34a` a en plus traîné un défaut d'accessibilité, servant de couleur de texte à 3,30 de contraste, dont 2 fois en 7 px.

**Règle** : tout vert passe par `success`, `successHover` ou `successLight`. Un vert écrit à la main dans un composant est un bug, même s'il ressemble au bon.

### Une couleur de texte écrite à la main échoue au contraste

Le constat tient sur tous les cas rencontrés jusqu'au 28 novembre 2026, sans exception : **chaque couleur de texte écrite en dur dans un composant échouait à WCAG AA, et chaque token passait.**

| Cas | Valeur en dur | Contraste | Le token qui la remplace |
|---|---|---|---|
| L'or des 17 libellés | `accent` en texte | 2,03 | `accentDark`, 6,24 |
| Tendance à la hausse | `#16a34a` | 3,30 | `success`, 7,26 |
| Tendance à la baisse | `#DC2626` | 4,44 | `error`, 5,44 |
| Avertissements | `#EA580C`, `#D97706` | 3,00 à 3,35 | `warning`, 5,18 |
| 4 des 6 statuts de stock | voir ci-dessous | 2,62 à 4,08 | corrigés |

La raison est mécanique : une couleur choisie à l'œil dans un composant est choisie pour son allure, jamais calculée contre son fond. Le token, lui, a été calculé une fois.

**Donc la règle « ne jamais hardcoder une couleur » n'est pas une préférence de style : sur ce projet, une couleur de texte en dur est un défaut d'accessibilité dans tous les cas observés.**

#### Lire la source ne suffit pas : c'est le rendu qui porte le contraste

Un audit par relecture du code **ne peut pas** trouver tous les défauts de contraste, et il a d'abord conclu à tort que tout passait. Deux mécanismes échappent à toute lecture de source :

- **Une couleur déclarée en `rgba`.** Le navigateur aplatit l'alpha sur ce qu'il y a dessous. `rgba(255,255,255,.35)` sur navy devient `#777f89`, soit 2,85 de contraste, et cette valeur n'apparaît nulle part dans le code. 94 nœuds en venaient, dont les libellés de section de la sidebar.
- **Une `opacity` sur un ancêtre.** Même effet, à distance : l'élément déclare une couleur correcte et s'affiche mélangé au fond.

D'où la règle : **une couleur de texte ne se déclare ni en `rgba` ni sous une `opacity`.** Pour atténuer un texte, on prend une couleur opaque plus claire ou plus foncée, dont le contraste est calculable. Pour signaler un champ non modifiable, on change son fond, pas l'opacité de son texte.

#### État au 28 novembre 2026, après scan automatisé

`e2e/accessibilite.spec.ts` scanne les 21 routes avec axe-core et **exige zéro violation WCAG 2.1 AA**. Il a été ajouté après avoir relevé 112 violations de contraste qu'aucun des 614 tests Vitest ni des 414 tests Playwright ne voyait.

Deux exclusions, et deux seulement :

- l'`iframe` du lecteur YouTube des flash infos, dont le markup appartient à YouTube et porte 9 violations hors de notre portée ;
- `[data-logotype]`, le « Diff » et la pastille « PRO » du wordmark. Ils portent `accent` quel que soit leur fond, donc 2,21 sur fond clair : **WCAG 1.4.3 exempte le texte appartenant à un logo ou à un nom de marque**, précisément pour qu'une identité n'ait pas à être redessinée. L'exemption s'arrête au logo, la baseline qui le suit étant du texte courant, et elle reste vérifiée.

Le logo garde `accent` sur fond clair au lieu de passer à `accentDark` parce qu'un logo ne change pas de couleur avec son fond. Deux ors voisins se remarquaient, en particulier sur la page de connexion où le wordmark surplombe des chiffres en `accent`. C'est le seul endroit où l'or échappe à la règle « `accentDark` dès qu'il devient une lettre sur fond clair », et il le peut parce qu'il n'est pas du texte à lire mais une marque à reconnaître.

**Rien d'autre ne s'exclut. Une violation qui apparaît se corrige, elle ne s'ajoute pas à la liste.**

Le scan neutralise animations et transitions avant de mesurer : sans ça il lit des images intermédiaires, et un fondu à 92 % d'opacité produisait 2 fausses violations.

### L'échelle des statuts de stock est locale, et vérifiée

`STATUT_CONFIG` dans `src/components/ui/StockStatus.tsx` porte les 6 couleurs des statuts, et c'est leur source unique. Elles servent de **texte**, donc elles sont soumises au contraste, ce qui avait été manqué : 4 des 6 échouaient, de 2,62 pour « Épuisé » à 4,08 pour « Sur commande », et les 2 qui passaient étaient exactement les 2 qui employaient un token.

Les 6 passent maintenant, entre 4,76 et 7,26 sur blanc comme sur `gray.50`. Quatre viennent du thème (`success`, `warning`, `gray.400`, `error`) ; le bleu `#526E8E` et le brun `#8D6338` n'ont pas de token, cette échelle leur étant propre, et restent dans ce fichier et nulle part ailleurs.

**Règle** : ajouter un statut demande de calculer son contraste sur blanc et sur `gray.50` avant de choisir sa couleur.

### Le PDF de facture a sa propre feuille de style

`src/lib/invoicePdf.ts` construit un document HTML complet dans un template string, avec son CSS écrit à la main. Il ne passe pas par styled-components, donc **un changement de palette ne l'atteint pas tout seul.**

Il est resté sur l'ancienne palette jusqu'au 28 novembre 2026 : l'ancien navy `#232f3e` 9 fois et l'ancien or `#C9A84C` 5 fois, soit une facture téléchargée aux couleurs d'avant. Ses couleurs de marque passent maintenant par `theme.colors.*` interpolés.

Ses 14 gris d'impression (`#888`, `#ddd`, `#666`…) restent volontairement en dur : ils forment l'échelle du document imprimé, qui n'est pas celle des gris beiges de l'écran. Même chose pour les jaunes de sa bannière « document fictif ».

**Règle** : toute modification de `primary`, `accent` ou `navy` demande de vérifier le rendu d'une facture, que `theme.ts` seul ne garantit pas.

### L'or ne s'écrit pas sur fond clair

`accent` est un or clair. Employé comme couleur de **texte** sur un fond clair, il passe sous le seuil de lisibilité de WCAG AA, qui demande 4,5 de contraste pour du petit texte et 3 pour une icône.

| `accent` sur | Contraste | Verdict |
|---|---|---|
| navy `#2D3A4A` | 5,22 | OK, c'est son seul usage valide en texte |
| blanc | 2,21 | insuffisant même pour une icône |
| `gray.50`, le fond des pages | 2,03 | insuffisant même pour une icône |
| `gray.100` | 1,82 | insuffisant même pour une icône |
| `accentLight` | 2,05 | insuffisant même pour une icône |

Donc : **`accent` pour les fonds, bordures, puces et surfaces ; `accentDark` dès que l'or devient une lettre sur fond clair.** `accentDark` passe sur les 4 fonds clairs du thème, de 5,11 sur `gray.100` à 6,24 sur blanc.

Ce défaut concernait 26 emplacements, dont 17 libellés de type « eyebrow » en 10 px, corrigés le 28 novembre 2026.

---

## Authentification

- Accès **réservé aux libraires uniquement**
- **Inscription** : code client + email professionnel + mot de passe + confirmation
- **Double vérification** : le code client existe-t-il ? + l'email correspond-il à la librairie ?
- **Connexion** : code client ou email + mot de passe + "mot de passe oublié"
- Une fois connecté : interface alimentée par un compte de démonstration local (remise et adresse de livraison). Aucune liaison AS400 / CRM n'est active.

---

## Navigation principale

**Bottom bar (mobile) / barre latérale ou top nav (desktop)**, 5 sections :

| Onglet | Contenu |
|--------|---------|
| Accueil | recherche + raccourcis + Nouveautés |
| Nouveautés | Titres du mois + À paraître |
| Fonds | Titres déjà parus, commandables |
| Top Ventes | Meilleures ventes par thématique |
| Sélections | Sélections éditoriales thématiques |

En permanence : **Panier** (droite, avec badge quantité) +  à gauche du panier, la **Barre de recherche** et **recherche Avancée**

---

## Écrans et fonctionnalités

### Accueil
- Raccourcis page
- Nouveautés


### Nouveautés
- Sous-onglets : **Nouveautés du mois** / **À paraître**
- Tri par univers : BD/Mangas, Jeunesse, Littérature, Adulte-pratique
- Pages intérieures : carrousel de visuels + bouton "Recevoir par email"
- Bande annonce : lecteur vidéo intégré

### À paraître (sous Nouveautés)
- Commandables via l'app (comme les nouveautés et le fonds)
- Tri par univers puis par programme (tranches 2-4 mois)
- Bouton illustratif « Recevoir le catalogue » ; aucun email réel n'est envoyé

### Fonds
- Titres déjà parus, commandables directement
- Recherche + filtre par thématique (Adulte-pratique, BD/Mangas/Comics, Jeunesse, Littérature)

### Top Ventes
- Classement par thématique avec badges TOP 1, TOP 2…

### Sélections
- Sélections "Nos héros" (vignettes couverture par série)
- Thématiques saisonnières : Saint-Valentin, fêtes des mères, rentrée…
- Indicateur "Offre spéciale" (point vert)
- Tri par univers

### Flash Infos
- Classées par univers : BD/Mangas, Jeunesse, Littérature, Pratique
- Catégories : Auteurs, Fonds, Nouveautés, FlowDiff
- Contenu : vidéo ou image + texte + lien + possibilité d'ajouter au panier directement

### Panier
- Code client affiché automatiquement
- Récap en haut : Montant HT, Remise (%), Net HT, TVA 5,5%, Total TTC, nb articles
- Date de livraison : délai habituel (1-3 jours) ou date spécifique
- Remises de démonstration appliquées automatiquement par thématique depuis les données locales
- Modification quantité / suppression avant validation
- Après validation : vérification des informations puis bouton « Valider ma commande » ; la commande est enregistrée dans la démonstration, sans envoi réel

### Menu Burger
- Photo + nom librairie en en-tête
- Mon compte | Mon historique | Contact | Inscription Newsletter | Paramètres | Aide | CGV | Se déconnecter
- **Mon historique** : liste des commandes passées + duplication en 1 clic
- **Contact** : formulaire et coordonnées de démonstration, sans envoi réel
- **Paramètres** : préférences notifications par univers
- **Aide** : lien vers onboarding
- Réseaux sociaux en pied : Site web, Facebook, Instagram, YouTube

---

## Règles métier importantes

- Les **3 types de titres (fonds, nouveautés, à paraître) sont commandables** directement dans le portail. Les à paraître sont enregistrés avec leur type de commande « A paraître ».
- Les remises sont **personnalisées par librairie** et s'appliquent automatiquement selon la thématique
- Le **numérique a son propre taux de remise**, unique quel que soit l'univers (`REMISE_NUMERIQUE`, `CartContext.tsx`). Sur le papier le taux varie par univers parce qu'il rémunère le stock acheté ferme, les invendus et la mise en place. Rien de tout cela n'existe sur un fichier.
- **Aucun prix ne se calcule.** Le prix d'un livre est fixé par l'éditeur et opposable à tous : loi du 10 août 1981 pour le papier, loi du 26 mai 2011 pour le numérique. Tout prix affiché vient des données. Seule exception admise : la conversion TTC vers HT par le taux de TVA, qui est une opération fiscale, pas un prix.
- L'app est **B2B exclusif** : aucun accès grand public
- **Canaux de commande** : le panier crée uniquement des commandes d'origine « Site FlowDiff ». La page EDI simule séparément une commande externe issue du logiciel du libraire ; les messages et la référence à Dilicom sont fictifs, sans connexion réelle.

---

## Décrire une édition, les 4 champs à ne jamais oublier

Quand un titre entre au catalogue (`src/data/mockBooks.ts`), il déclare **4 informations qui ne se déduisent de rien**. Un titre qui les oublie ne casse rien, il devient simplement invisible aux filtres et muet sur sa fiche. TypeScript ne peut pas le signaler, ces champs étant facultatifs : ce sont les tests de `src/data/__tests__/ebookOffers.test.ts` qui montent la garde.

| Champ | Ce qu'il dit | Valeurs |
|---|---|---|
| `reliure` | comment le livre est **fabriqué**, le `ProductForm` de la norme ONIX | `broche`, `relie` |
| `categorie` | le **moment commercial**, laissé vide pour un manga au format tankobon, qui n'est ni l'un ni l'autre | `poche`, `grand format` |
| `format` | les **dimensions**, pour l'affichage seul | `'155 x 235 mm'` |
| `workId` | l'**œuvre**, partagée par ses éditions papier | `'w-mathieu-enfants'` |

Les 2 premiers sont des **axes distincts que le métier ne confond pas**, et les fiches des libraires les présentent séparément, « Support principal » d'un côté, « Infos supplémentaires » de l'autre. Un roman français est presque toujours grand format **et** broché, les 2 à la fois. Le poche n'est pas une taille mais une catégorie portée par une collection : Babel, Folio, Le Livre de Poche, J'ai lu.

Deux règles qui en découlent :

- **Un format de fichier numérique** (`EBOOK_FORMATS`) se déclare dans la liste, et chaque format disponible séparément reçoit **son propre ISBN**, règle posée par ISBN International. Il n'existe pas d'offre « PDF+EPUB » sous un numéro unique.
- **Une édition épuisée remplacée** par une autre porte `replacedById`. Le lien inverse ne se stocke pas, il se déduit en parcourant le catalogue.

---

## Le type d'un titre est calculé, jamais écrit

`getCatalogueType` déduit le type d'un titre de sa **date de parution** : à paraître tant qu'elle est dans le futur, nouveauté pendant 6 mois, fonds ensuite. Aucun champ `type` n'est écrit dans `mockBooks.ts`.

Conséquence, et elle a déjà coûté 3 pannes : **toute donnée écrite à la main qui désigne un titre par son moment commercial se désaccorde avec le temps.**

- `SALES`, la table des ventes de `TopVentesPage`, nommait les titres écrits comme nouveautés. Tous sont passés en fonds, l'intersection est devenue vide, et Top Nouveautés n'affichait plus rien. Corrigé par un repli déterministe qui rend tout titre classable.
- `FlashInfosPage.test.tsx` codait en dur un titre à paraître. Il est tombé le jour de la parution de ce titre, sans qu'aucun code ne change. Corrigé en figeant le temps du test.
- Les commandes de démonstration pointaient sur des titres supprimés lors d'une refonte des dates.

**Règle** : un test ou une donnée qui dépend du moment commercial d'un titre doit soit fournir sa propre date de référence (`getCatalogueType(date, referenceDate)`, comme `catalogueType.test.ts`), soit figer l'horloge, soit dériver la liste des titres du catalogue au lieu de la recopier.

---

## Stack technique

> **Stratégie** : **démo front sur données mock, sans backend.** Vite 5 + React 18, stack définitive. Pas de migration Next.js prévue. Le projet ne gagne pas de fonctionnalités, il se maintient au propre.

| Couche | Stack |
|--------|-------|
| Framework | **Vite 5 + React 18** |
| Routing | **React Router v6** |
| Langage | **TypeScript** (strict) |
| Style | **Styled-components v6** |
| Auth | **Mock JWT** (localStorage, bcrypt cost 12) |
| Données | **Fichiers mock** dans `src/data/`, en mémoire, aucun appel réseau |
| Persistance | **localStorage**, isolé par `codeClient` |
| Base de données | **aucune.** Prisma reste installé, son schéma n'est branché sur rien |
| API serveur | **aucune.** Pas de dossier `api/`, rien à déployer côté serveur |
| Validation | **Zod** (tous les inputs) |
| Tests | **Vitest** (jsdom) pour l'unitaire, **Playwright** (`e2e/`) pour le bout en bout |
| Déploiement | Configuration Vercel statique présente ; aucune disponibilité d'URL n'est à supposer |

### Il n'y a pas de backend

**Aucune base de données, aucune fonction serverless, aucun endpoint.** L'application est un front statique pur : tout ce qu'elle affiche vient de fichiers embarqués dans le bundle, et tout ce qu'elle retient vit dans le `localStorage` du navigateur.

C'est la propriété la plus importante du projet, et la source des erreurs passées quand elle n'était pas écrite ici.

Supabase a été câblé le 16 mai 2026, puis le projet a été supprimé côté Supabase : le plan gratuit met en pause après 7 jours d'inactivité, puis supprime au bout de 90 jours. Tout a été retiré du repo depuis.

- **Catalogue** : `src/services/books.ts` lit `MOCK_BOOKS`. Chemin unique, aucun appel réseau, aucun repli.
- **Panier, commandes, comptes** : `localStorage`.
- **Couvertures** : fichiers servis depuis `public/covers/{isbn}.jpg`. 40 titres sur 44 en ont une, les 4 autres affichent le placeholder dessiné.

### La section Office est un écran d'attente

La route `/offices` sert « Bientôt disponible », et c'est tout ce qu'elle sert. Le bordereau d'office complet a été écrit puis mis de côté, inachevé, et il a été retiré du code le 28 novembre 2026 : il vivait dans le même fichier sous le nom `OfficesPageFull`, compilé à chaque build et rendu par rien. Son historique reste dans git.

Ne pas le rebrancher sans décision explicite, et dans ce cas écrire ses tests : `e2e/offices.spec.ts` porte un garde-fou qui tombe dès qu'une action de bordereau apparaît.

### Code conservé mais hors du build

Deux ensembles existent dans le repo sans être compilés ni atteignables. Ne pas les rebrancher sans décision explicite.

| Quoi | Où | Pourquoi |
|---|---|---|
| Back-office `/admin/*` | `src/admin/`, non routé | dépendait d'un backend. Ses services échouent si on les appelle, et ses identifiants ont été retirés de la source |
| Chatbot Aidénia | `parked/aidenia/` | sa recherche de livres passait par Supabase. Voir son README pour le réveiller |
| Formulaire d'avis | `parked/feedback/` | dernier endpoint public, envoi d'email sans limite de débit. Voir son README, qui liste les 4 points à corriger avant tout redéploiement |

---

## Sécurité, règles non négociables

- **Jamais d'identifiant ni de secret dans `src/`.** Tout ce qui est importé par l'app finit en clair dans le bundle, qui est public. Vaut aussi pour un `defaultValue` de formulaire et pour les variables `VITE_*`, inlinées à la compilation.
- **Un contrôle d'accès fait dans le navigateur ne protège rien.** Il cache un écran, il ne garde pas une donnée : l'endpoint reste appelable directement. Toute vraie protection se fait côté serveur.
- Mots de passe hashés avec **bcrypt** (cost factor 12 en prod, 4 en dev pour performance)
- Mock JWT avec expiration 8h, token en localStorage, acceptable pour un projet de démonstration
- Toute donnée entrante validée avec **Zod** avant traitement
- **Un compte par librairie** : le panier et l'historique sont partagés entre tous les utilisateurs d'un même `codeClient` et persistent après déconnexion
- Les données sont isolées par `codeClient`, via des clés localStorage suffixées, donc deux librairies ne se voient pas
- Variables d'environnement dans `.env`, jamais dans le code, `.env` dans `.gitignore`
- **Prisma** exclusivement si une base est un jour branchée, jamais de SQL brut avec interpolations

---

## Phases de développement

| Phase | Contenu | Statut |
|-------|---------|--------|
| 1 | Setup projet + structure + `.env` + Prisma schema | ✅ Fait |
| 1bis | **Migration React/Vite** : remplacement Next.js par Vite + React Router | ✅ Fait |
| 2 | Layout global (nav bottom mobile / sidebar desktop) + design system | ✅ Fait |
| 3 | Authentification mock (inscription + connexion + mot de passe oublié) | ✅ Fait |
| 4 | Accueil (recherche) | ✅ Fait |
| 5 | Catalogue Fonds + Nouveautés (liste, filtres, fiche produit) | ✅ Fait |
| 6 | Panier + commande | ✅ Fait |
| 7 | Flash Infos | ✅ Fait |
| 8 | Menu Burger + Mon compte + Historique | ✅ Fait |
| 9 | ~~Scanner caméra (lecture code-barres réelle)~~, **supprimé** | 🚫 Annulé |
| 10 | ~~PWA avec vite-plugin-pwa (manifest, service worker, icônes)~~, **annulé** | 🚫 Annulé |
| 11 | Tests + recette fonctionnelle | ✅ Fait (614 tests Vitest, 416 tests Playwright, dont le scan axe des 21 routes) |
| 12 | ~~Migration Next.js 14~~, **annulé**, le projet reste sur Vite | 🚫 Annulé |
| 13 | Déploiement Vercel | ⚠️ État historique : configuration statique présente ; disponibilité d'une URL non vérifiée dans le code courant |


---

## Sous-agents, règle obligatoire

Les sous-agents démarrent à froid : ils ne lisent pas CLAUDE.md, ni CONTEXT.md, ni les hooks.
Ils ne savent **que** ce qui est dans leur `prompt`.

### Ce que le prompt de chaque sous-agent doit toujours contenir

1. **Stack technique** : Vite 5 + React 18 + TypeScript strict + styled-components v6 + React Router v6
2. **Règles de style** : jamais hardcoder les couleurs, toujours `theme.colors.*` via `src/lib/theme.ts`
3. **Règles de travail** : cocher `[x]` dans CONTEXT.md dès qu'une tâche est terminée, s'arrêter et remonter le résultat
4. **Section "Session en cours"** de CONTEXT.md : tâches et statut actuel
5. **Sa mission précise** : fichiers concernés, chemins exacts, ce qu'il doit faire et ne pas faire
6. **Contraintes spécifiques** à sa tâche (ex: ne pas toucher au design, TS doit rester clean)

### Règle
Ne jamais spawner un sous-agent avec un prompt vague. Un sous-agent mal briefé produit du code incorrect ou casse ce qui existe.

---

## Skills actifs, invocation automatique

Les skills suivants sont installés via les plugins `superpowers` et `code-review`.
Claude doit les invoquer automatiquement selon le contexte, sans attendre une demande explicite.

### Quand invoquer quoi

| Contexte | Skill à invoquer |
|----------|-----------------|
| Début d'une nouvelle phase ou feature | `/test-driven-development` |
| Avant de déclarer une tâche terminée | `/verification-before-completion` |
| Avant un commit ou une PR | `/requesting-code-review` |
| Bug détecté ou comportement inattendu | `/systematic-debugging` |
| Plan d'implémentation d'une phase | `/writing-plans` |
| Fin d'une phase de développement | `/finishing-a-development-branch` |

### Règle générale
Ne jamais marquer une phase comme ✅ dans le tableau des phases sans avoir exécuté
`/verification-before-completion` au préalable.
