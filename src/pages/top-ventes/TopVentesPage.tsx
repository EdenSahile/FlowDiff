import { useState, useEffect, useMemo } from 'react'
import { useNotifications } from '@/contexts/NotificationsContext'
import { useNavigate } from 'react-router-dom'
import { theme } from '@/lib/theme'
import { formatPrice } from '@/lib/format'
import styled, { keyframes } from 'styled-components'
import { getAllBooksAsync } from '@/services/books'
import { useClientOrders } from '@/contexts/OrdersContext'
import { useAuthContext } from '@/contexts/AuthContext'
import type { Order } from '@/data/mockOrders'
import type { Book, Universe } from '@/data/mockBooks'
import { BookCard } from '@/components/catalogue/BookCard'
import { BookCover } from '@/components/catalogue/BookCover'
import { useCart } from '@/contexts/CartContext'
import { useToast } from '@/contexts/ToastContext'
import { BackButton } from '@/components/ui/BackButton'

/* ══════════════════════════════════════════════════════
   DONNÉES MOCK : ventes rolling 30 jours
══════════════════════════════════════════════════════ */

interface SalesData { units: number; trend: 'up' | 'down' | 'stable' }

const SALES: Record<string, SalesData> = {
  /* Nouveautés */
  'n-bd-01':         { units: 1247, trend: 'up' },
  'n-bd-02':         { units: 1089, trend: 'up' },
  'n-bd-03':         { units: 876,  trend: 'stable' },
  'n-lit-01':        { units: 943,  trend: 'up' },
  'n-lit-02':        { units: 812,  trend: 'down' },
  'n-lit-03':        { units: 567,  trend: 'stable' },
  'n-jes-01':        { units: 734,  trend: 'up' },
  'n-jes-02':        { units: 698,  trend: 'stable' },
  'n-pra-01':        { units: 445,  trend: 'down' },
  'n-pra-02':        { units: 389,  trend: 'stable' },
  /* Fonds BD/Mangas */
  'f-bd-demon-01':   { units: 2341, trend: 'up' },
  'f-bd-demon-02':   { units: 1987, trend: 'up' },
  'f-bd-demon-03':   { units: 1654, trend: 'stable' },
  'f-bd-jjk-01':     { units: 1543, trend: 'up' },
  'f-bd-jjk-02':     { units: 1287, trend: 'up' },
  'f-bd-spy-01':     { units: 1432, trend: 'up' },
  'f-bd-spy-02':     { units: 1198, trend: 'stable' },
  's-mha-02':        { units: 1876, trend: 'stable' },
  's-mha-03':        { units: 1654, trend: 'down' },
  'f-bd-opm-01':     { units: 987,  trend: 'stable' },
  'f-bd-vinland-01': { units: 743,  trend: 'up' },
  /* Fonds Littérature */
  'f-lit-mathieu':   { units: 2156, trend: 'stable' },
  'f-lit-perrin':    { units: 1834, trend: 'up' },
  'f-lit-colombani': { units: 987,  trend: 'down' },
  'f-lit-musso':     { units: 945,  trend: 'down' },
  'f-lit-slimani-pays': { units: 789, trend: 'stable' },
  'f-lit-rooney':    { units: 654,  trend: 'up' },
  'f-lit-houellebecq': { units: 521, trend: 'stable' },
  /* Fonds Jeunesse */
  'f-jes-animaux':   { units: 3412, trend: 'up' },
  'f-jes-passe-03':  { units: 1234, trend: 'stable' },
  'f-jes-hearts-02': { units: 867,  trend: 'up' },
  'f-jes-six-01':    { units: 678,  trend: 'stable' },
  /* Fonds Pratique */
  'f-pra-atomic':    { units: 1245, trend: 'up' },
  'f-pra-ikigai':    { units: 1087, trend: 'stable' },
  'f-pra-01':        { units: 876,  trend: 'down' },
  'f-pra-02':        { units: 567,  trend: 'stable' },
  'f-pra-homo':      { units: 432,  trend: 'down' },
}

type TabView = 'tous' | Universe

const UNIVERSES: Universe[] = ['BD/Mangas', 'Jeunesse', 'Littérature', 'Adulte-pratique']

/* Palette Forêt & Lin : cohérente avec UniverseFilter et FlashInfosPage */
const UNIVERSE_COLORS: Record<Universe, { bg: string; text: string; dot: string }> = {
  'BD/Mangas':       { bg: theme.colors.accentLight, text: theme.colors.accentDark, dot: theme.colors.accentDark },
  'Jeunesse':        { bg: '#EFF4F1', text: '#2D6A52', dot: '#2D6A52' },
  'Littérature':     { bg: theme.colors.successLight, text: theme.colors.success, dot: theme.colors.success },
  'Adulte-pratique': { bg: '#F0EDE8', text: '#6B5440', dot: '#6B5440' },
}

const SECTION_BORDER: Record<Universe, string> = {
  'BD/Mangas':       theme.colors.accentDark,
  'Jeunesse':        '#2D6A52',
  'Littérature':     theme.colors.success,
  'Adulte-pratique': '#6B5440',
}

/*
  Volume de ventes d'un titre absent de la table.

  SALES ne contient que des identifiants écrits à la main, et le type d'un
  titre se déduit de sa date de parution : les titres écrits comme nouveautés
  sont tous passés en fonds avec le temps, et Top Nouveautés s'est vidé sans
  qu'aucun code ne change. Un repli déterministe rend tout titre du catalogue
  classable, donc le classement ne peut plus se vider.

  Le volume est dérivé de l'identifiant, donc stable d'un chargement à
  l'autre, et reste sous les volumes écrits à la main pour que les titres
  dont les chiffres sont choisis gardent la tête du classement.
*/
function derivedSales(id: string): SalesData {
  let hash = 0
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) % 100_000
  const trends = ['up', 'stable', 'down'] as const
  return { units: 120 + (hash % 780), trend: trends[hash % trends.length] }
}

function salesOf(book: Book): SalesData {
  return SALES[book.id] ?? derivedSales(book.id)
}

function getRankedBooks(books: Book[]) {
  return [...books].sort((a, b) => salesOf(b).units - salesOf(a).units)
}

/*
  Dernière commande de chaque titre par la librairie connectée. Une commande
  garde ses lignes telles qu'elles ont été passées, donc le croisement se fait
  sur le bookId de la ligne.
*/
function buildLastOrderDates(orders: Order[]): Map<string, string> {
  const dates = new Map<string, string>()
  for (const order of orders) {
    for (const item of order.items) {
      const known = dates.get(item.bookId)
      if (!known || order.date > known) dates.set(item.bookId, order.date)
    }
  }
  return dates
}

function formatOrderMark(lastOrderDate: string | undefined, publicationDate?: string): string {
  if (!lastOrderDate) return 'Jamais commandé'
  const [year, month, day] = lastOrderDate.split('-')
  const label = `Commandé le ${day}/${month}/${year}`
  if (publicationDate && lastOrderDate < publicationDate) return `${label} (noté)`
  return label
}

function getSection(books: Book[], type: 'nouveaute' | 'fonds', universe: TabView) {
  const base = books.filter(b =>
    b.type === type &&
    (universe === 'tous' || b.universe === universe)
  )
  return getRankedBooks(base)
}

const fadeIn = keyframes`from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}`

/* ══════════════════════════════════════════════════════
   STYLED : PAGE
══════════════════════════════════════════════════════ */

const Page = styled.div`
  min-height: 100%;
  background: ${({ theme }) => theme.colors.gray[50]};
  padding-bottom: 40px;
  animation: ${fadeIn} .25s ease;
  @media (prefers-reduced-motion: reduce) { animation: none; }
`

const PageHeader = styled.div`
  padding: ${({ theme }) => theme.spacing.lg};
  max-width: 1100px;
  margin: 0 auto;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
`

const PageHeaderText = styled.div``

const PageEyebrow = styled.p`
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.accentDark};
  margin-bottom: 4px;
  display: flex;
  align-items: center;
  gap: 8px;

  &::before {
    content: '';
    width: 18px;
    height: 1.5px;
    background: ${({ theme }) => theme.colors.accent};
    display: inline-block;
  }
`

const PageTitle = styled.h1`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes['2xl']};
  font-weight: ${({ theme }) => theme.typography.weights.bold};
  color: ${({ theme }) => theme.colors.navy};
  margin: 0 0 4px;
`

/*
  La période des chiffres est une mention, pas un choix : les ventes de
  démonstration ne portent qu'une période, et 2 boutons qui ne changeaient
  rien ont tenu la place de ce constat.
*/
const PeriodNote = styled.p`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 12px;
  color: ${({ theme }) => theme.colors.gray[600]};
  background: ${({ theme }) => theme.colors.white};
  border: 1px solid ${({ theme }) => theme.colors.gray[200]};
  border-radius: ${({ theme }) => theme.radii.xl};
  padding: 6px 14px;
  margin: 0;
  flex-shrink: 0;
`

const PageSubtitle = styled.p`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  color: ${({ theme }) => theme.colors.gray[600]};
  margin: 0;
`



/* ══════════════════════════════════════════════════════
   STYLED : TABS
══════════════════════════════════════════════════════ */

const TabBar = styled.div`
  max-width: 1100px;
  margin: 0 auto;
  padding: 2px ${({ theme }) => theme.spacing.lg} ${({ theme }) => theme.spacing.md};
  display: flex;
  align-items: center;
  gap: 6px;
  overflow-x: auto;
  scrollbar-width: none;
  &::-webkit-scrollbar { display: none; }
`

const FilterLabel = styled.span`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 11px;
  font-weight: 500;
  color: ${({ theme }) => theme.colors.gray[400]};
  text-transform: uppercase;
  letter-spacing: 0.06em;
  flex-shrink: 0;
  white-space: nowrap;
`

const Tab = styled.button<{ $active: boolean }>`
  flex-shrink: 0;
  padding: 7px 13px;
  border-radius: ${({ theme }) => theme.radii.full};
  border: 2px solid ${({ $active, theme }) => $active ? theme.colors.navy : theme.colors.gray[200]};
  background: ${({ $active, theme }) => $active ? theme.colors.navy : theme.colors.white};
  color: ${({ $active, theme }) => $active ? theme.colors.white : theme.colors.gray[600]};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  font-weight: ${({ $active, theme }) => $active ? theme.typography.weights.semibold : theme.typography.weights.normal};
  cursor: pointer;
  transition: background 0.18s, border-color 0.18s, color 0.18s, transform 0.12s;
  white-space: nowrap;

  &:hover {
    border-color: ${({ theme }) => theme.colors.navy};
    color: ${({ $active, theme }) => $active ? theme.colors.white : theme.colors.navy};
    transform: translateY(-1px);
  }
  &:active { transform: translateY(0); }
`

/* ══════════════════════════════════════════════════════
   STYLED : CONTENU
══════════════════════════════════════════════════════ */

const Content = styled.div`
  max-width: 1100px;
  margin: 0 auto;
  padding: 24px;

  @media (max-width: ${({ theme }) => theme.breakpoints.mobile}) {
    padding: 16px;
  }
`

const Section = styled.section`
  margin-bottom: 40px;
`

const SectionHeader = styled.div<{ $universe?: Universe }>`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  padding-left: 14px;
  border-left: 4px solid ${({ $universe, theme }) =>
    $universe ? SECTION_BORDER[$universe] : theme.colors.primary};
`

const SectionTitle = styled.h2`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 16px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.navy};
  margin: 0;
`

const SectionSub = styled.span`
  font-size: 12px;
  font-weight: 400;
  color: ${({ theme }) => theme.colors.gray[600]};
  margin-left: 8px;
`

const PodiumGrid = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.md};
  background: ${({ theme }) => theme.colors.primaryLight};
  border-top: 3px solid ${({ theme }) => theme.colors.primary};
  padding: ${({ theme }) => theme.spacing.lg} ${({ theme }) => theme.spacing.md};

  & > * {
    width: 260px;
    flex-shrink: 0;
  }

  @media (max-width: 480px) {
    & > * { width: calc(50% - 8px); }
  }
`

const CardWrapper = styled.div<{ $ranked: boolean }>`
  position: relative;
  padding-top: ${({ $ranked }) => $ranked ? '26px' : '0'};
`

const TopBadge = styled.div<{ $rank: number }>`
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 46px;
  height: 46px;
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  z-index: 10;
  box-shadow: 0 3px 10px rgba(0,0,0,0.25);
  background: ${({ $rank }) =>
    $rank === 1 ? 'linear-gradient(135deg, #FFD700, #FFA500)' :
    $rank === 2 ? 'linear-gradient(135deg, #E8E8E8, #A8A8A8)' :
                  'linear-gradient(135deg, #CD9B6A, #A0652A)'};
  color: ${({ $rank }) =>
    $rank === 1 ? '#5A3A00' :
    $rank === 2 ? '#3A3A3A' :
                  theme.colors.white};
`

const BadgeTop = styled.span`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 7px;
  font-weight: 800;
  letter-spacing: 0.08em;
  line-height: 1;
`

const BadgeNum = styled.span`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 16px;
  font-weight: 900;
  line-height: 1;
`

/* ── Liste compacte (rangs 4–10) ── */
const ListRows = styled.div`
  display: flex;
  flex-direction: column;
  background: ${({ theme }) => theme.colors.white};
  border: 1px solid ${({ theme }) => theme.colors.gray[200]};
  overflow: hidden;
  margin-top: ${({ theme }) => theme.spacing.md};
`

const ListRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.gray[100]};
  cursor: pointer;
  transition: background 0.12s;

  &:last-child { border-bottom: none; }
  &:hover { background: ${({ theme }) => theme.colors.gray[50]}; }
`

const RowRank = styled.span`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 22px;
  font-weight: 800;
  color: rgba(34,98,65,0.2);
  width: 32px;
  text-align: center;
  flex-shrink: 0;
`

const RowInfo = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
`

const RowTitle = styled.p`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 13px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.navy};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`

const RowSub = styled.p`
  font-size: 11px;
  color: ${({ theme }) => theme.colors.gray[600]};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-style: italic;
`

const RowRight = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
`

const RowPrice = styled.span`
  font-size: 14px;
  font-weight: 800;
  color: ${({ theme }) => theme.colors.navy};
`

const RowSales = styled.span`
  font-size: 10px;
  color: ${({ theme }) => theme.colors.gray[400]};
  white-space: nowrap;
`

const RowAddBtn = styled.button`
  width: 32px; height: 32px;
  border: none;
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.primary};
  color: ${({ theme }) => theme.colors.white};
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s;
  flex-shrink: 0;
  &:hover { background: ${({ theme }) => theme.colors.primaryHover}; }
`

const UnivBadge = styled.span<{ $bg: string; $text: string }>`
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding: 2px 7px;
  border-radius: ${({ theme }) => theme.radii.full};
  background: ${({ $bg }) => $bg};
  font-size: 10px;
  font-weight: 700;
  color: ${({ $text }) => $text};
`

const UnivDot = styled.span<{ $color: string }>`
  width: 5px; height: 5px;
  border-radius: 50%;
  background: ${({ $color }) => $color};
  flex-shrink: 0;
`

const TrendUp     = styled.span`color: ${({ theme }) => theme.colors.success}; display: inline-flex; align-items: center;`
const TrendDown   = styled.span`color: ${({ theme }) => theme.colors.error}; display: inline-flex; align-items: center;`
const TrendStable = styled.span`color: ${({ theme }) => theme.colors.gray[400]}; display: inline-flex; align-items: center;`

function IconCart() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>
}

function IconUp() {
  return <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="18 15 12 9 6 15"/></svg>
}
function IconDown() {
  return <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
}
function IconStable() {
  return <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><line x1="5" y1="12" x2="19" y2="12"/></svg>
}

function TrendIcon({ trend }: { trend: SalesData['trend'] }) {
  if (trend === 'up')   return <TrendUp><IconUp /></TrendUp>
  if (trend === 'down') return <TrendDown><IconDown /></TrendDown>
  return <TrendStable><IconStable /></TrendStable>
}

/*
  Repère de commande. La question d'un libraire devant un classement n'est pas
  « quelle période », c'est « est-ce que je l'ai » : un titre qui se vend
  partout et qu'il n'a jamais pris est un manque à rattraper.
*/
/*
  Repère de commande.

  Le texte reste navy dans les 2 états, à 13,57 de contraste sur blanc : c'est
  lui qui porte la lisibilité. L'or de la charte, essayé d'abord, tombe à 2,29
  sur blanc, sous le minimum de 4,5 que WCAG AA demande pour du petit texte, et
  la mention était illisible. Un fond plein, essayé ensuite, imposait un
  padding vertical donc de la hauteur sur chacune des 7 lignes du classement,
  problématique au téléphone.

  C'est donc la puce qui porte le signal, motif déjà employé 3 fois dans
  l'application : GreenDot sur les OP commerciales, StatusDot sur les statuts
  de commande, TagDot sur les thématiques. Un libraire sait déjà qu'ici une
  puce colorée annonce un état.
*/
const OrderMark = styled.p<{ $ordered: boolean }>`
  display: flex;
  align-items: center;
  gap: 5px;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 11px;
  font-weight: ${({ $ordered }) => $ordered ? 500 : 700};
  white-space: nowrap;
  margin: 0;
  color: ${({ $ordered, theme }) => $ordered ? theme.colors.gray[600] : theme.colors.navy};
`

const NeverOrderedDot = styled.span`
  display: inline-block;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background-color: ${({ theme }) => theme.colors.error};
  flex-shrink: 0;
`

const TabSpacer = styled.span`
  flex: 1;
  min-width: 8px;
`

const PodiumFooter = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;
  padding-top: 6px;
`

const PodiumMark = styled(OrderMark)`
  justify-content: center;
  align-self: center;
  padding-top: 2px;
`

const EmptySection = styled.p`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 13px;
  color: ${({ theme }) => theme.colors.gray[400]};
  text-align: center;
  padding: 24px;
  background: ${({ theme }) => theme.colors.white};
  border: 1px solid ${({ theme }) => theme.colors.gray[200]};
`

/* ══════════════════════════════════════════════════════
   COMPOSANT ROW LISTE (rangs 4–10)
══════════════════════════════════════════════════════ */

function ListItem({
  book, rank, showUniverse, onAdd, lastOrderDate,
}: {
  book: Book
  rank: number
  showUniverse: boolean
  onAdd: (b: Book) => void
  lastOrderDate: string | undefined
}) {
  const navigate = useNavigate()
  const sales    = salesOf(book)
  const uc       = UNIVERSE_COLORS[book.universe]

  return (
    <ListRow onClick={() => navigate(`/livre/${book.id}`)}>
      <RowRank>{rank}</RowRank>
      <div style={{ flexShrink: 0, borderRadius: 4, overflow: 'hidden' }}>
        <BookCover isbn={book.isbn} alt={book.title} width={42} height={58}
          universe={book.universe} authors={book.authors} coverUrl={book.coverUrl} />
      </div>
      <RowInfo>
        <RowTitle>{book.title}</RowTitle>
        <RowSub>
          {book.authors[0]}
          {showUniverse && (
            <UnivBadge $bg={uc.bg} $text={uc.text} style={{ marginLeft: 6 }}>
              <UnivDot $color={uc.dot} />{book.universe}
            </UnivBadge>
          )}
        </RowSub>
      </RowInfo>
      <RowRight onClick={e => e.stopPropagation()}>
        <OrderMark $ordered={!!lastOrderDate} data-commande-pour={book.id}>
          {!lastOrderDate && <NeverOrderedDot aria-hidden="true" />}
          {formatOrderMark(lastOrderDate, book.publicationDate)}
        </OrderMark>
        <RowSales data-tendance-pour={book.id}>
          <TrendIcon trend={sales.trend} /> {sales.units.toLocaleString('fr-FR')} ex.
        </RowSales>
        <RowPrice>{formatPrice(book.priceTTC)} €</RowPrice>
        <RowAddBtn onClick={() => onAdd(book)} aria-label="Ajouter au panier">
          <IconCart />
        </RowAddBtn>
      </RowRight>
    </ListRow>
  )
}

/* ══════════════════════════════════════════════════════
   COMPOSANT SECTION
══════════════════════════════════════════════════════ */

function TopSection({
  label, books, universe, showUniverse, onAdd, lastOrderDates,
}: {
  label: string
  books: Book[]
  universe?: Universe
  showUniverse: boolean
  onAdd: (b: Book) => void
  lastOrderDates: Map<string, string>
}) {
  const podium     = books.slice(0, 3)
  const listItems  = books.slice(3, 10)
  const totalUnits = books.reduce((s, b) => s + salesOf(b).units, 0)

  if (books.length === 0) {
    return (
      <Section>
        <SectionHeader $universe={universe}>
          <SectionTitle>{label}</SectionTitle>
        </SectionHeader>
        <EmptySection>Aucune donnée disponible</EmptySection>
      </Section>
    )
  }

  return (
    <Section>
      <SectionHeader $universe={universe}>
        <div>
          <SectionTitle>
            {label}
            <SectionSub>{totalUnits.toLocaleString('fr-FR')} ex. vendus (30j réseau)</SectionSub>
          </SectionTitle>
        </div>
      </SectionHeader>

      {/* TOP 1–3 : BookCards avec badge */}
      <PodiumGrid>
        {podium.map((book, i) => {
          const rank = i + 1
          return (
            <CardWrapper key={book.id} $ranked>
              <TopBadge $rank={rank}>
                <BadgeTop>TOP</BadgeTop>
                <BadgeNum>{rank}</BadgeNum>
              </TopBadge>
              <BookCard book={book} showType coverFirst />
              <PodiumFooter>
                <RowSales data-tendance-pour={book.id}>
                  <TrendIcon trend={salesOf(book).trend} /> {salesOf(book).units.toLocaleString('fr-FR')} ex.
                </RowSales>
                <PodiumMark
                  $ordered={!!lastOrderDates.get(book.id)}
                  data-commande-pour={book.id}
                >
                  {!lastOrderDates.get(book.id) && <NeverOrderedDot aria-hidden="true" />}
                  {formatOrderMark(lastOrderDates.get(book.id), book.publicationDate)}
                </PodiumMark>
              </PodiumFooter>
            </CardWrapper>
          )
        })}
      </PodiumGrid>

      {/* TOP 4–10 : liste compacte */}
      {listItems.length > 0 && (
        <ListRows>
          {listItems.map((book, i) => (
            <ListItem
              key={book.id}
              book={book}
              rank={i + 4}
              showUniverse={showUniverse}
              onAdd={onAdd}
              lastOrderDate={lastOrderDates.get(book.id)}
            />
          ))}
        </ListRows>
      )}
    </Section>
  )
}

/* ══════════════════════════════════════════════════════
   PAGE PRINCIPALE
══════════════════════════════════════════════════════ */

export function TopVentesPage() {
  const { markAsRead } = useNotifications()
  useEffect(() => { markAsRead('topventes') }, [markAsRead])

  const [activeTab, setTab]    = useState<TabView>('tous')
  const [allBooks, setAllBooks] = useState<Book[]>([])
  const [neverOrderedOnly, setNeverOrderedOnly] = useState(false)
  const { addToCart }          = useCart()
  const { showToast }          = useToast()
  const { user }               = useAuthContext()
  const clientOrders           = useClientOrders(user?.codeClient ?? '')

  const lastOrderDates = useMemo(() => buildLastOrderDates(clientOrders), [clientOrders])

  useEffect(() => {
    getAllBooksAsync().then(setAllBooks).catch(console.error)
  }, [])

  const handleAdd = (book: Book) => {
    addToCart(book, 1)
    showToast('Ouvrage ajouté au panier')
  }

  const showUniverse    = activeTab === 'tous'
  const sectionUniverse = activeTab !== 'tous' ? activeTab : undefined

  /*
    Le filtre répond à la question suivante : qu'est-ce qui se vend partout
    sauf chez moi. Il s'applique avant le classement, pour que les rangs
    affichés restent consécutifs.
  */
  const rankable = neverOrderedOnly
    ? allBooks.filter(book => !lastOrderDates.has(book.id))
    : allBooks

  const nouveautes = getSection(rankable, 'nouveaute', activeTab)
  const fonds      = getSection(rankable, 'fonds',     activeTab)

  return (
    <Page>
      <PageHeader>
        <BackButton />
        <PageHeaderText>
          <PageEyebrow>Catalogue</PageEyebrow>
          <PageTitle>Top Ventes</PageTitle>
          <PageSubtitle>Meilleures ventes du réseau par thématique</PageSubtitle>
        </PageHeaderText>
        <PeriodNote>Ventes des 30 derniers jours sur le réseau</PeriodNote>
      </PageHeader>

      <TabBar>
        <FilterLabel>Thématique</FilterLabel>
        <Tab $active={activeTab === 'tous'} onClick={() => setTab('tous')}>Tous</Tab>
        {UNIVERSES.map(u => (
          <Tab key={u} $active={activeTab === u} onClick={() => setTab(u)}>{u}</Tab>
        ))}
        <TabSpacer />
        <Tab
          $active={neverOrderedOnly}
          onClick={() => setNeverOrderedOnly(v => !v)}
          title="Ne garder que les titres que la librairie n'a jamais commandés"
        >
          Jamais commandés
        </Tab>
      </TabBar>

      <Content>
        <TopSection
          label="Top Nouveautés"
          books={nouveautes}
          universe={sectionUniverse}
          showUniverse={showUniverse}
          onAdd={handleAdd}
          lastOrderDates={lastOrderDates}
        />
        <TopSection
          label="Top Fonds"
          books={fonds}
          universe={sectionUniverse}
          showUniverse={showUniverse}
          onAdd={handleAdd}
          lastOrderDates={lastOrderDates}
        />
      </Content>
    </Page>
  )
}
