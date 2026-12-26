# Règles métier FlowDiff

> **Brouillon à valider ligne par ligne.** Chaque ligne porte une case `[ ]` : la cocher vaut validation, la rayer vaut rejet. Aucun total n'est donné tant que le tri n'est pas fait.

Ce fichier remplace `testing/audit-flowdiff.md` comme inventaire des règles métier. Il garde ses identifiants `FLOW-RM`, pour que les 23 fichiers de tests qui les citent restent alignés. Les règles ouvertes par ce document prennent la suite à partir de `FLOW-RM-136`.

## Ce qui compte comme une règle ici

Une condition qui change le comportement du système, et qu'une personne du métier pourrait énoncer en une phrase sans parler technique. « Un titre épuisé ne peut pas être commandé » en est une. « Le champ passe en lecture seule » n'en est pas une.

Conséquence : les contraintes d'interface, de stockage et de format de fichier ne figurent pas dans les tableaux. Elles sont listées en fin de document, avec le motif de leur mise à l'écart, pour que tu puisses en rapatrier une si tu n'es pas d'accord.

## Deux natures de règles, comptées séparément

Les tableaux qui suivent ne portent que les **règles du métier du livre** : elles n'auraient aucun sens dans une autre application, et c'est ce qui leur donne leur valeur de preuve.

Les **règles applicatives** sont en annexe, à la fin du document. Une longueur de mot de passe, une durée de session ou une taille maximale de message sont vraies de n'importe quelle application : elles sont conservées parce qu'elles existent et qu'elles sont testées, mais elles se comptent à part, et jamais avec les premières.

**Le test qui tranche un cas limite** : cette règle existerait-elle dans une application d'un autre secteur ? Si oui, elle va en annexe. L'objet sur lequel elle porte n'y change rien : dédoublonner une liste de souhaits est le propre de toute liste de souhaits, même quand ce qu'elle contient est un livre.

## Lecture des colonnes

- **ID** : identifiant repris de l'inventaire existant, ou neuf à partir de 136.
- **Règle** : l'énoncé métier, en une phrase.
- **Source** : le fichier et la ligne qui portent la condition dans le code courant au 26 décembre 2026.

---

## Remises

| | ID | Règle | Source |
|---|---|---|---|
| [ ] | FLOW-RM-041 | La remise accordée au libraire dépend de l'univers du titre : 30 % en BD/Mangas et en Jeunesse, 35 % en Littérature et en Adulte-pratique. | `src/contexts/CartContext.tsx:20-25` |
| [ ] | FLOW-RM-042 | Quand la librairie a ses propres taux négociés, ils remplacent les taux par défaut. | `src/contexts/CartContext.tsx:235-240` |
| [ ] | FLOW-RM-136 | Un livre numérique est remisé au même taux quel que soit son univers, parce que la remise papier rémunère le stock acheté ferme, les invendus et la mise en place, qui n'existent pas sur un fichier. | `src/contexts/CartContext.tsx:96-104` |
| [ ] | FLOW-RM-043 | Dans une opération commerciale, les livres sont remisés et la PLV ne l'est pas. | `src/contexts/CartContext.tsx:162-172` |
| [ ] | FLOW-RM-036 | Le prix net d'un titre est son prix public diminué de la remise de la librairie. | `src/components/catalogue/BookCard.tsx:562-565` |
| [ ] | FLOW-RM-116 | Sur une facture, le prix unitaire net est le prix public hors taxes diminué du taux de remise de la ligne. | `src/data/mockFactures.ts:136` |
| [ ] | FLOW-RM-137 | Une commande spéciale est facturée sans remise. | `src/data/mockFactures.ts:135` |
| [ ] | FLOW-RM-138 | Le net se calcule toujours à partir du prix public, jamais d'un tarif déjà remisé, sinon la remise s'applique 2 fois. | `src/lib/exportCSV.ts:215-219` |

## TVA

| | ID | Règle | Source |
|---|---|---|---|
| [ ] | FLOW-RM-044 | Un livre relève du taux réduit de TVA, 5,5 %. | `src/contexts/CartContext.tsx:16` |
| [ ] | FLOW-RM-139 | Une PLV relève du taux normal, 20 %, parce que c'est un support publicitaire vendu au libraire et non un livre. | `src/contexts/CartContext.tsx:17`, `:174-182` |
| [ ] | FLOW-RM-045 | Aucun prix n'est calculé : le hors taxes se déduit du prix public par le taux de TVA, et le prix public vient des données. | `src/contexts/CartContext.tsx:176-182`, `src/contexts/OrdersContext.tsx:158-160` |
| [ ] | FLOW-RM-117 | Sur une facture, la TVA porte sur le net remisé, pas sur le prix public. | `src/data/mockFactures.ts:153-156` |

## Commandabilité

| | ID | Règle | Source |
|---|---|---|---|
| [ ] | FLOW-RM-021 | Les 3 moments commerciaux d'un titre sont commandables : le fonds, les nouveautés et les titres à paraître. | `src/lib/bookUtils.ts:94-105` |
| [ ] | FLOW-RM-028 | Une commande garde le moment commercial du titre au moment où elle est passée : « A paraître », « Nouveauté » ou « Fonds ». | `src/lib/bookUtils.ts:6-14`, `src/contexts/OrdersContext.tsx:163` |
| [ ] | FLOW-RM-140 | Le moment commercial d'un titre se déduit de sa date de parution : à paraître tant qu'elle est à venir, nouveauté pendant 6 mois, fonds ensuite. | `src/data/catalogueType.ts:23-32` |
| [ ] | FLOW-RM-027 | Un titre épuisé ou en rupture ne peut pas être commandé. | `src/lib/bookUtils.ts:96`, `:102-103` |
| [ ] | FLOW-RM-030 | Un titre sur commande ou en réimpression demande une confirmation du libraire avant d'entrer au panier. | `src/lib/bookUtils.ts:101`, `src/components/catalogue/BookCard.tsx:576` |
| [ ] | FLOW-RM-115 | Un titre en réimpression entre au panier en reliquat : il sera expédié plus tard. | `src/components/catalogue/BookCard.tsx:752` |
| [ ] | FLOW-RM-112 | Un titre sur commande est commandé spécialement auprès de l'éditeur, sous 7 à 15 jours ouvrés. | `src/components/ui/StockStatus.tsx:29-31` |
| [ ] | FLOW-RM-113 | Un titre en réimpression annonce son délai de retour quand l'éditeur l'a communiqué, et le dit non communiqué sinon. | `src/components/ui/StockStatus.tsx:32-34` |
| [ ] | FLOW-RM-025 | Une nouveauté n'est jamais annoncée « sur commande » ni « en réimpression ». | `src/data/mockBooks.ts:1046-1053` |
| [ ] | FLOW-RM-026 | Un titre à paraître n'a pas de statut de stock, puisqu'il n'est pas encore imprimé. | `src/data/mockBooks.ts:1057-1060` |
| [ ] | FLOW-RM-060 | Le statut de stock annoncé au libraire est figé au moment où il met le titre au panier, et ne change plus ensuite. | `src/contexts/CartContext.tsx:39`, `:314` |
| [ ] | FLOW-RM-039 | Un titre ajouté 2 fois cumule ses quantités ; une offre numérique du même titre reste une ligne séparée. | `src/contexts/CartContext.tsx:299-309` |
| [ ] | FLOW-RM-047 | Une quantité ramenée en dessous de 1 retire le titre du panier. | `src/contexts/CartContext.tsx:254-256` |
| [ ] | FLOW-RM-059 | La livraison se fait au délai habituel de 1 à 3 jours ouvrés, ou à une date choisie qui ne peut pas être antérieure à aujourd'hui. | `src/pages/cart/CartPage.tsx:1689`, `:1702` |
| [ ] | FLOW-RM-067 | Une commande validée part en préparation. | `src/contexts/OrdersContext.tsx:175` |
| [ ] | FLOW-RM-141 | Chaque format de fichier numérique est une référence commerciale à part, avec son propre ISBN et son propre prix : il n'existe pas d'offre « PDF + EPUB » sous un numéro unique. | `src/data/mockBooks.ts:14-41` |
| [ ] | FLOW-RM-142 | Un titre à paraître n'est pas proposé en numérique, faute de date de mise en vente du fichier. | `src/data/__tests__/ebookOffers.test.ts:171` |
| [ ] | FLOW-RM-031 | Un titre se retrouve aussi bien par l'ISBN de son édition papier que par celui de son fichier numérique : les 2 désignent le même ouvrage. | `src/lib/bookUtils.ts:47-58` |
| [ ] | FLOW-RM-143 | Une édition épuisée qui a été remplacée renvoie vers l'édition qui la remplace. | `src/lib/bookUtils.ts:60-74` |
| [ ] | FLOW-RM-144 | Une édition remplacée ne se propose plus au choix parmi les éditions d'une œuvre, mais reste atteignable par son ISBN. | `src/lib/bookUtils.ts:84-92` |
| [ ] | FLOW-RM-145 | L'édition de poche d'une œuvre paraît après le grand format et coûte moins cher. | `src/data/__tests__/ebookOffers.test.ts:220` |
| [ ] | FLOW-RM-074 | Seule une commande livrée peut faire l'objet d'un retour. | `src/components/historique/NewReturnModal.tsx:153`, `:176` |
| [ ] | FLOW-RM-076 | Chaque titre d'une demande de retour doit porter un motif. | `src/components/historique/NewReturnModal.tsx:205` |

## EDI

| | ID | Règle | Source |
|---|---|---|---|
| [ ] | FLOW-RM-146 | La commande EDI est un canal distinct du site : elle ne lit jamais le panier et compose sa propre commande. | `src/contexts/OrdersContext.tsx:198-212` |
| [ ] | FLOW-RM-068 | Une commande transmise en EDI est accusée dès son envoi. | `src/contexts/OrdersContext.tsx:184` |
| [ ] | FLOW-RM-084 | Une commande EDI produit 3 documents : la commande, l'accusé de réception du distributeur, puis l'avis d'expédition. | `src/contexts/EDIContext.tsx:112-193` |
| [ ] | FLOW-RM-149 | Un accusé accepte la commande, l'accepte en partie ou la refuse ; chaque ligne y est acceptée, mise en reliquat ou refusée. | `src/lib/ediUtils.ts:3-4`, `:391` |
| [ ] | FLOW-RM-086 | Une ligne est soldée quand la quantité expédiée atteint la quantité confirmée, et en cours tant qu'elle ne l'atteint pas. | `src/lib/ediUtils.ts:150-161` |
| [ ] | FLOW-RM-147 | Une commande est soldée quand toutes ses lignes le sont. | `src/lib/ediUtils.ts:163-164` |
| [ ] | FLOW-RM-148 | Plusieurs expéditions peuvent couvrir une même commande : les quantités expédiées d'un même titre s'additionnent. | `src/lib/ediUtils.ts:142-148` |
| [ ] | FLOW-RM-091 | Dans un message EDI, un auteur s'écrit nom puis prénom. | `src/lib/ediUtils.ts:294-309` |
| [ ] | FLOW-RM-090 | Un titre trop long se découpe en tranches de 35 caractères dans le message EDI. | `src/lib/ediUtils.ts:312-329` |

## Autres règles du métier du livre

### Comptes et accès

| | ID | Règle | Source |
|---|---|---|---|
| [ ] | FLOW-RM-009 | À l'inscription, le code client doit exister et l'email fourni doit être celui enregistré pour ce code client. | `src/contexts/AuthContext.tsx:138-149` |
| [ ] | FLOW-RM-011 | Il n'existe qu'un compte par code client. | `src/contexts/AuthContext.tsx:152-155` |
| [ ] | FLOW-RM-020 | Le panier et l'historique appartiennent à la librairie, pas à la personne : 2 librairies ne voient jamais les données l'une de l'autre. | `src/contexts/CartContext.tsx:132-134`, `src/contexts/OrdersContext.tsx:12-14` |
| [ ] | FLOW-RM-016 | La déconnexion conserve le panier et l'historique de la librairie. | `src/contexts/AuthContext.tsx:176-182` |

### Commandes

| | ID | Règle | Source |
|---|---|---|---|
| [ ] | FLOW-RM-065 | Chaque commande reçoit un numéro séquentiel de la forme `CMD` suivi de 7 chiffres. | `src/contexts/OrdersContext.tsx:35-40` |

### Retours

| | ID | Règle | Source |
|---|---|---|---|
| [ ] | FLOW-RM-075 | Un retour se motive par l'un de 5 motifs : invendu non consulté, défaut d'impression, mauvaise livraison, doublon, autre. | `src/data/mockReturns.ts:3-16` |
| [ ] | FLOW-RM-078 | Une demande de retour passe par 4 états : en attente, en transit, avoir émis, refusée. | `src/data/mockReturns.ts:1` |
| [ ] | FLOW-RM-077 | Une demande de retour naît en attente, sans bordereau ni avoir. | `src/services/returnsService.ts:21-35` |
| [ ] | FLOW-RM-080 | Les retours en cours sont ceux qui sont en attente ou en transit. | `src/services/returnsService.ts:45` |
| [ ] | FLOW-RM-079 | Le taux de retour d'une librairie est le nombre de ses retours rapporté au nombre de ses commandes. | `src/services/returnsService.ts:51` |
| [ ] | FLOW-RM-081 | Le montant des avoirs de l'année ne compte que les avoirs émis dans l'année en cours. | `src/services/returnsService.ts:47-49` |
| [ ] | FLOW-RM-082 | Le taux de retour d'une librairie se compare à une moyenne du secteur de 22 %. | `src/services/returnsService.ts:53` |

### Statistiques de la librairie

| | ID | Règle | Source |
|---|---|---|---|
| [ ] | FLOW-RM-110 | Une commande annulée ne compte ni dans le chiffre d'affaires ni dans les exemplaires, mais compte dans le taux d'annulation. | `src/data/mockDashboard.ts:297-309` |
| [ ] | FLOW-RM-111 | La répartition des achats par univers totalise toujours 100 %. | `src/data/mockDashboard.ts:383-394` |

### Information du libraire

| | ID | Règle | Source |
|---|---|---|---|
| [ ] | FLOW-RM-105 | Les nouveautés signalées au libraire sont les titres parus dans les 60 derniers jours. | `src/contexts/NotificationsContext.tsx:27`, `:55-59` |
| [ ] | FLOW-RM-150 | Une sélection peut être signalée comme offre spéciale. | `src/data/mockSelections.ts:8`, `src/pages/selections/SelectionsPage.tsx:1123` |
| [ ] | FLOW-RM-151 | Tout titre du catalogue est classable au top des ventes, pour qu'un classement ne puisse jamais se vider. | `src/pages/top-ventes/TopVentesPage.tsx:101-110` |

---

## Annexe : règles applicatives

Ces règles sont vraies de n'importe quelle application qui gère des comptes et des formulaires. Elles existent, elles sont testées, et elles ne comptent pas dans les règles du métier du livre.

| | ID | Règle | Source |
|---|---|---|---|
| [ ] | FLOW-RM-001 | On se connecte avec son identifiant ou son email, sans distinction de casse. | `src/contexts/AuthContext.tsx:64-69` |
| [ ] | FLOW-RM-014 | Un mot de passe fait au moins 8 caractères et contient une majuscule, un chiffre et un caractère spécial. | `src/lib/authUtils.ts:30-35` |
| [ ] | FLOW-RM-005 | Une session dure 8 heures. | `src/lib/authUtils.ts:75` |
| [ ] | FLOW-RM-100 | Un même titre ne figure jamais 2 fois dans une liste. | `src/contexts/WishlistContext.tsx:94` |
| [ ] | FLOW-RM-135 | Une liste porte un nom non vide d'au plus 50 caractères. | `src/lib/formSchemas.ts:16-20` |
| [ ] | FLOW-RM-130 | Un message au service commercial porte un sujet de 2 à 200 caractères et un message de 10 à 2000 caractères. | `src/lib/formSchemas.ts:5-6` |
| [ ] | FLOW-RM-131 | Une inscription à la newsletter demande au moins un choix. | `src/lib/formSchemas.ts:13` |

Restent dans les tableaux du métier, bien qu'elles touchent au compte : la double vérification code client + email à l'inscription (FLOW-RM-009), l'unicité du compte par code client (FLOW-RM-011), l'isolation des données entre librairies (FLOW-RM-020) et la conservation du panier à la déconnexion (FLOW-RM-016). Ces 4 règles décrivent le rapport entre un compte et une librairie, qui est propre à un portail B2B, pas à une application quelconque.

FLOW-RM-100, le dédoublonnage d'une liste de souhaits, est ici par application du test ci-dessus : une liste de souhaits de n'importe quel secteur refuse elle aussi les doublons.

---

## Ce que j'ai fusionné

Une règle occupe souvent plusieurs fonctions, et une fonction porte souvent plusieurs règles. Voici les regroupements, pour que tu puisses les défaire si tu n'es pas d'accord.

| Règle retenue | Ce qu'elle absorbe | Pourquoi |
|---|---|---|
| FLOW-RM-021 | FLOW-RM-028 et FLOW-RM-029 de l'ancien inventaire | Les 3 se contredisaient sur la commandabilité des titres à paraître. `DEC-001` a tranché : ils sont commandables. FLOW-RM-029 est caduque, son composant `BookCardRow` ayant été supprimé. L'identifiant FLOW-RM-028 est réemployé ici pour le type de commande enregistré, qui est la part de la décision qui reste une règle. |
| FLOW-RM-041 | FLOW-RM-116, `REMISE_PAR_UNIVERS` de `mockFactures.ts:74` et `DASHBOARD_REMISE_RATES` | Le même énoncé, « la remise dépend de l'univers », est écrit à 3 endroits : le panier, la facture et le tableau de bord. Je garde les 3 lignes distinctes, parce que la facture applique en plus un arrondi au centime et admet une remise à 0, mais le taux lui-même n'est compté qu'une fois. |
| FLOW-RM-044 | la TVA de `OrdersContext`, celle de `mockFactures` et celle de `invoicePdf` | Un seul fait métier : le livre est au taux réduit. Les 4 endroits qui l'écrivent ne sont pas 4 règles. La TVA de facture reste séparée (FLOW-RM-117) parce qu'elle répond à une autre question : sur quelle base elle porte. |
| FLOW-RM-031 | FLOW-RM-032, et les 2 fonctions `hasExactIsbn` et `matchesIsbn` | La correspondance exacte et la correspondance partielle sont 2 moments de saisie, pas 2 règles : dans les 2 cas, les ISBN du papier et du fichier mènent au même titre. |
| FLOW-RM-027 | la condition de `BookCard` et celle de `getPurchaseAvailability` | Même condition, écrite 2 fois. |
| FLOW-RM-030 | FLOW-RM-114, et la modale de `StockAlertModal` | La règle est « ces 2 statuts demandent une confirmation ». La modale qui la porte est son interface, pas une règle de plus. |
| FLOW-RM-020 | FLOW-RM-048, FLOW-RM-069, FLOW-RM-083, FLOW-RM-085, FLOW-RM-099, FLOW-RM-120 | 6 lignes de l'ancien inventaire disaient la même chose sur 6 données différentes : panier, commandes, retours, EDI, listes, rendez-vous. Le fait métier est unique, « un compte par librairie, et les librairies ne se voient pas ». FLOW-RM-120 n'a de toute façon plus d'emplacement, le module de rendez-vous ayant été supprimé. |
| FLOW-RM-039 | FLOW-RM-063 | Le traitement particulier de l'offre numérique au panier est le même énoncé que le cumul des quantités, vu sous un autre angle : ce qui fait une ligne, c'est le couple titre + format. |
| FLOW-RM-065 | FLOW-RM-066 | Le point de départ du compteur à 14 est une conséquence des commandes de démonstration déjà numérotées, pas une règle que le métier énoncerait. |

---

## Ce que j'ai écarté, et pourquoi

Rien ici n'est supprimé du projet : ces points existent et sont souvent testés. Ils ne passent simplement pas la définition retenue en tête de document. Dis-moi si tu veux en remonter un dans les tableaux.

| Écarté | Motif |
|---|---|
| La limite de 30 articles au panier (FLOW-RM-038, FLOW-RM-132) | `testing/decisions-flowdiff.md:372` la qualifie explicitement de « contrainte du mode démonstration, pas une limite métier ». C'est le seul point que j'écarte sur la foi d'une décision déjà écrite. |
| Les 2 étapes du tunnel de commande (FLOW-RM-050) | L'enchaînement des écrans, et le fait que l'étape vive dans l'URL. C'est du parcours d'interface. |
| Le mode de transmission choisi au panier (FLOW-RM-052 à 054) | Déjà remplacé dans le code par la séparation entre le site et la simulation EDI. Plus d'emplacement. |
| Le tableau de bord configurable (FLOW-RM-107, FLOW-RM-108) | Mise en page, y compris l'interdiction de masquer la dernière carte visible. |
| Le filtrage par période et ses comparatifs (FLOW-RM-109) | Outil de lecture des chiffres, pas règle de gestion. |
| Les formats d'export CSV (FLOW-RM-123 à 126) | BOM, point-virgule, échappement des guillemets : contraintes de compatibilité Excel. |
| Les schémas de validation du stockage (FLOW-RM-049, FLOW-RM-101, FLOW-RM-127 à 129) | Ils décrivent la forme des données écrites dans le navigateur et ce qu'on purge quand elles sont corrompues. Technique. En revanche les contraintes de saisie que l'utilisateur rencontre sont conservées : le code postal d'une adresse de livraison dans les tableaux du métier, le mot de passe, le nom de liste et le message de contact en annexe. |
| La migration des numéros de commande (FLOW-RM-073) et les versions de données EDI | Nettoyage d'un stockage d'une version à l'autre. Invisible au métier. |
| Les filtres de recherche, de prix et de genre (FLOW-RM-034, FLOW-RM-035, FLOW-RM-037) | Confort de navigation. La borne haute exclue d'une tranche de prix relève du filtre, pas du commerce. |
| Les énumérations seules (FLOW-RM-022 à 024, FLOW-RM-070, FLOW-RM-071) | « Il existe 3 types de titres », « 4 univers », « 6 statuts de stock » : ce sont des vocabulaires, pas des conditions. Les règles qui s'appuient dessus sont bien dans les tableaux. Les 5 motifs de retour et les 4 états d'un retour y figurent malgré ce motif, parce que le libraire les choisit et les subit directement. |
| Le back-office (FLOW-RM-092 à 098) | Hors du build : `src/admin/` n'est plus routé et ses services échouent si on les appelle. |
| Les offices (FLOW-RM-118, FLOW-RM-119) | La route `/offices` sert un écran « Bientôt disponible » et `src/data/mockOffices.ts` n'existe plus. |
| Les rendez-vous (FLOW-RM-120 à 122) | Module supprimé du code. |
| Le formulaire d'avis (FLOW-RM-133, FLOW-RM-134) | Composant supprimé du dépôt le 3 décembre 2026. |
| Les libellés et les codes de la norme EDIFACT | Les correspondances de type de message, de statut et de code `BGM` sont du vocabulaire de la norme. J'ai gardé les 2 qui transforment vraiment une donnée, le découpage des titres et l'écriture des auteurs. Elles restent dans la section EDI en attendant ton arbitrage. |
| L'état « lu » des notifications (FLOW-RM-106) | Le fait qu'il ne survive pas à un rechargement est une limite d'implémentation, pas une intention. |
