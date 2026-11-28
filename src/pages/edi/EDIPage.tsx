import { useState, useEffect } from 'react'
import { useSearchParams, useLocation } from 'react-router-dom'
import styled, { keyframes } from 'styled-components'
import { theme } from '@/lib/theme'
import { useAuthContext } from '@/contexts/AuthContext'
import { useEDI } from '@/contexts/EDIContext'
import { useOrders } from '@/contexts/OrdersContext'
import { mq } from '@/lib/responsive'
import { EDIMessageModal } from '@/components/edi/EDIMessageModal'
import { useDemoState } from '@/contexts/DemoStateContext'
import { DesadvGroupedList } from '@/components/edi/DesadvGroupedList'
import { exportToCSV } from '@/lib/csv'
import {
  filterEDIMessages,
  messageContainsISBN,
  getFluxCounts,
  formatEDITypeLabel,
  formatEDIStatusLabel,
  getBusinessStatus,
  isDesadvPartial,
  type EDIMessage,
  type EDIFilter,
} from '@/lib/ediUtils'
import { BackButton } from '@/components/ui/BackButton'

/* ════════════════════════════════════════════════════
   HELPERS
════════════════════════════════════════════════════ */
function fmtDateTime(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
    + ' '
    + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function fmtTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
}

/* Retourne le N° de commande (CMD-...) quelle que soit le type de message.
   Pour ORDRSP, documentRef est l'ACK ref : le vrai CMD est dans payload.orderId. */
function getOrderRef(msg: EDIMessage): string {
  const p = msg.payload as Record<string, unknown>
  if (typeof p.orderId === 'string' && p.orderId.length > 0) return p.orderId
  return msg.documentRef
}


/* ════════════════════════════════════════════════════
   STYLED : layout racine
════════════════════════════════════════════════════ */
const fadeIn = keyframes`from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}`

const Page = styled.div`
  padding: ${({ theme }) => theme.spacing.md};
  max-width: 1200px;
  margin: 0 auto;
  animation: ${fadeIn} .25s ease;
  @media (prefers-reduced-motion: reduce) { animation: none; }
  ${mq.sm} { padding: ${({ theme }) => theme.spacing.lg}; }
`

const PageHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 24px;
  flex-wrap: wrap;
`

const TitleBlock = styled.div``

const PageEyebrow = styled.p`
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.accentDark};
  margin: 0 0 4px;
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

const Title = styled.h1`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes['2xl']};
  font-weight: ${({ theme }) => theme.typography.weights.bold};
  color: ${({ theme }) => theme.colors.navy};
  margin: 0 0 4px;
`

const Subtitle = styled.p`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.gray[400]};
  margin: 0;
`

const SimulationButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border: 1.5px solid ${({ theme }) => theme.colors.gray[200]};
  border-radius: ${({ theme }) => theme.radii.md};
  font-size: 0.8125rem;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  color: ${({ theme }) => theme.colors.navy};
  white-space: nowrap;
  transition: background .15s;
  background: ${({ theme }) => theme.colors.white};
  cursor: pointer;
  &:hover { background: ${({ theme }) => theme.colors.gray[50]}; }
`

const SimulationConfirmation = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  width: 100%;
  padding: 10px 14px;
  margin-top: -12px;
  margin-bottom: 20px;
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.primaryLight};
  color: ${({ theme }) => theme.colors.navy};
  font-size: ${({ theme }) => theme.typography.sizes.sm};
`

const SimulationHistoryLink = styled.a`
  color: ${({ theme }) => theme.colors.navy};
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  text-decoration: underline;
  &:hover { color: ${({ theme }) => theme.colors.primaryHover}; }
`

const SimulationBanner = styled.section`
  background: ${({ theme }) => theme.colors.accentLight};
  border: 1px solid ${({ theme }) => theme.colors.accent};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: 16px 18px;
  margin-bottom: 24px;
  color: ${({ theme }) => theme.colors.navy};
`

const SimulationTitle = styled.h2`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: ${({ theme }) => theme.typography.sizes.md};
  margin: 0 0 6px;
`

const SimulationText = styled.p`
  font-size: ${({ theme }) => theme.typography.sizes.sm};
  line-height: 1.5;
  margin: 0;
`

/* ── Grille 3 statcards ── */
const StatsRow = styled.div`
  display: grid;
  grid-template-columns: 1fr;
  gap: 16px;
  margin-bottom: 24px;
  ${mq.sm} { grid-template-columns: repeat(2, 1fr); }
  ${mq.md} { grid-template-columns: repeat(3, 1fr); }
`

const Card = styled.div`
  background: ${({ theme }) => theme.colors.white};
  border: 1px solid ${({ theme }) => theme.colors.gray[100]};
  border-radius: ${({ theme }) => theme.radii.xl};
  padding: 20px;
`

const CardTitle = styled.div`
  font-size: 0.8125rem;
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.gray[600]};
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  gap: 6px;
`

/* statcard 1 : Statut */
const ConnectedBadge = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  background: ${({ theme }) => theme.colors.primaryLight};
  padding: 10px 14px;
  margin-bottom: 16px;
`

const GreenDot = styled.span`
  width: 8px; height: 8px;
  background: ${({ theme }) => theme.colors.success};
  border-radius: 50%;
  flex-shrink: 0;
`

const ConnectedLabel = styled.div`
  font-size: 0.875rem;
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.success};
`

const SyncLabel = styled.div`
  font-size: 0.75rem;
  color: ${({ theme }) => theme.colors.gray[600]};
`

const MetaRow = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 5px 0;
  font-size: 0.8125rem;
  border-bottom: 1px solid ${({ theme }) => theme.colors.gray[100]};
  &:last-child { border-bottom: none; }
`

const MetaLabel = styled.span`
  color: ${({ theme }) => theme.colors.gray[400]};
`

const MetaValue = styled.span`
  color: ${({ theme }) => theme.colors.navy};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  font-family: ${({ theme }) => theme.typography.fontFamilyMono};
  font-size: 0.75rem;
`

const ActiveBadge = styled.span`
  padding: 2px 8px;
  background: ${({ theme }) => theme.colors.primaryLight};
  color: ${({ theme }) => theme.colors.success};
  font-size: 0.75rem;
  font-weight: ${({ theme }) => theme.typography.weights.medium};
`

/* statcard 3 : Flux */
const FluxGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
`

const FluxItem = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 10px;
`

const FluxIcon = styled.div`
  width: 36px; height: 36px;
  background: ${({ theme }) => theme.colors.gray[100]};
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1rem;
  flex-shrink: 0;
`

const FluxCount = styled.div`
  font-size: 1.375rem;
  font-weight: ${({ theme }) => theme.typography.weights.bold};
  color: ${({ theme }) => theme.colors.navy};
  line-height: 1;
`

const FluxLabel = styled.div`
  font-size: 0.8125rem;
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  color: ${({ theme }) => theme.colors.navy};
`

const FluxSub = styled.div`
  font-size: 0.75rem;
  color: ${({ theme }) => theme.colors.gray[400]};
`

/* ── Section Historique ── */
const HistoriqueSection = styled.div`
  background: ${({ theme }) => theme.colors.white};
  border: 1px solid ${({ theme }) => theme.colors.gray[100]};
  border-radius: ${({ theme }) => theme.radii.xl};
  padding: 20px;
`

const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
  flex-wrap: wrap;
`

const SectionTitle = styled.h2`
  font-size: 1rem;
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.navy};
`

const SectionActions = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`

const DateRange = styled.span`
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.gray[400]};
  font-family: ${({ theme }) => theme.typography.fontFamilyMono};
`

const ExportBtn = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  border: 1.5px solid ${({ theme }) => theme.colors.gray[200]};
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.white};
  font-size: 0.8125rem;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  color: ${({ theme }) => theme.colors.navy};
  cursor: pointer;
  transition: background .15s, border-color .15s;
  &:hover { background: ${({ theme }) => theme.colors.gray[50]}; border-color: ${({ theme }) => theme.colors.navy}; }
`

/* Recherche ISBN */
const SearchRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
`

const SearchIcon = styled.span`
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.gray[400]};
  flex-shrink: 0;
`

const ISBNInput = styled.input`
  flex: 1;
  max-width: 280px;
  padding: 7px 10px;
  border: 1.5px solid ${({ theme }) => theme.colors.gray[200]};
  font-size: 0.8125rem;
  font-family: ${({ theme }) => theme.typography.fontFamilyMono};
  color: ${({ theme }) => theme.colors.navy};
  &:focus { outline: none; border-color: ${({ theme }) => theme.colors.navy}; }
  &::placeholder { font-family: ${({ theme }) => theme.typography.fontFamily}; color: ${({ theme }) => theme.colors.gray[400]}; }
`

const ClearBtn = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.gray[400]};
  padding: 4px;
  line-height: 1;
  &:hover { color: ${({ theme }) => theme.colors.navy}; }
`

/* Onglets filtres */
const TabsRow = styled.div`
  display: flex;
  gap: 4px;
  margin-bottom: 16px;
  flex-wrap: wrap;
`

const Tab = styled.button<{ $active: boolean }>`
  padding: 5px 13px;
  border-radius: ${({ theme }) => theme.radii.full};
  font-size: 0.8125rem;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  border: 1.5px solid ${({ $active, theme }) =>
    $active ? theme.colors.navy : theme.colors.gray[200]};
  background: ${({ $active, theme }) =>
    $active ? theme.colors.navy : 'transparent'};
  color: ${({ $active, theme }) =>
    $active ? theme.colors.white : theme.colors.gray[600]};
  cursor: pointer;
  transition: all .15s ease;
  &:hover {
    border-color: ${({ theme }) => theme.colors.navy};
    color: ${({ $active, theme }) => $active ? theme.colors.white : theme.colors.navy};
  }
`

/* Tableau */
const TableScrollWrapper = styled.div`
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
`

const Table = styled.table`
  width: 100%;
  min-width: 560px;
  border-collapse: collapse;
  font-size: 0.8125rem;
`

const Th = styled.th`
  text-align: left;
  padding: 8px 10px;
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  color: ${({ theme }) => theme.colors.gray[600]};
  border-bottom: 1.5px solid ${({ theme }) => theme.colors.gray[200]};
  white-space: nowrap;
`

const Td = styled.td`
  padding: 10px 10px;
  color: ${({ theme }) => theme.colors.navy};
  border-bottom: 1px solid ${({ theme }) => theme.colors.gray[100]};
  vertical-align: middle;
`

const StatusBadgeTable = styled.span<{ $status: string }>`
  padding: 2px 8px;
  font-size: 0.75rem;
  font-weight: ${({ theme }) => theme.typography.weights.medium};
  background: ${({ $status, theme }) =>
    $status === 'ERROR'  ? theme.colors.errorLight :
    $status === 'ORDERS' ? theme.colors.accentLight :
    theme.colors.primaryLight};
  color: ${({ $status, theme }) =>
    $status === 'ERROR'  ? theme.colors.error :
    $status === 'ORDERS' ? theme.colors.accentDark :
    theme.colors.success};
`

const DetailBadge = styled.span<{ $variant: 'warning' | 'error' }>`
  padding: 2px 8px;
  font-size: 0.75rem;
  font-weight: ${({ theme }) => theme.typography.weights.semibold};
  background: ${({ $variant, theme }) =>
    $variant === 'error' ? theme.colors.errorLight : theme.colors.warningLight};
  color: ${({ $variant, theme }) =>
    $variant === 'error' ? theme.colors.error : theme.colors.warning};
`

const EyeBtn = styled.button`
  background: none;
  border: none;
  cursor: pointer;
  color: ${({ theme }) => theme.colors.gray[400]};
  font-size: 1rem;
  padding: 4px;
  &:hover { color: ${({ theme }) => theme.colors.navy}; }
`

const VoirTout = styled.div`
  text-align: center;
  margin-top: 14px;
`

const VoirToutLink = styled.button`
  background: none;
  border: none;
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.navy};
  cursor: pointer;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  text-decoration: underline;
  &:hover { color: ${({ theme }) => theme.colors.primaryHover}; }
`



const PanelText = styled.p`
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.gray[400]};
  margin-bottom: 12px;
  line-height: 1.5;
`






const HelpRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.gray[600]};
  margin-bottom: 6px;
`













/* ════════════════════════════════════════════════════
   STYLED : Footer EDI
════════════════════════════════════════════════════ */
const EDIFooter = styled.footer`
  border-top: 1px solid ${({ theme }) => theme.colors.gray[200]};
  background: ${({ theme }) => theme.colors.gray[100]};
  padding: 14px 24px;
  text-align: center;
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.gray[400]};
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-top: 8px;
`

/* ════════════════════════════════════════════════════
   COMPOSANT
════════════════════════════════════════════════════ */
export function EDIPage() {
  const { user } = useAuthContext()
  const { messages } = useEDI()
  const { createEdiSimulation } = useOrders()
  const { markDesadvSeen } = useDemoState()

  const [searchParams] = useSearchParams()
  const location = useLocation()

  const initialFilter = (searchParams.get('filter') as EDIFilter | null) ?? 'ALL'
  const [activeFilter, setActiveFilter] = useState<EDIFilter>(initialFilter)

  useEffect(() => {
    const id = location.hash === '#historique' ? 'historique'
             : location.hash === '#flux-en-cours' ? 'flux-en-cours'
             : null
    if (id) {
      const el = document.getElementById(id)
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }, [location.hash])
  const [selectedMessage, setSelectedMessage] = useState<EDIMessage | null>(null)
  const [isbnSearch, setIsbnSearch] = useState('')
  const [showAll, setShowAll] = useState(false)
  const [simulationCreated, setSimulationCreated] = useState(false)

  function handleFilterChange(key: EDIFilter) {
    setActiveFilter(key)
    setShowAll(false)
  }

  function handleSimulation() {
    createEdiSimulation()
    setActiveFilter('ALL')
    setSimulationCreated(true)
  }

  function handleShowHistory() {
    setActiveFilter('ALL')
    setShowAll(true)
  }

  const isbnFiltered = isbnSearch.trim()
    ? messages.filter(m => messageContainsISBN(m, isbnSearch))
    : messages

  const filtered = filterEDIMessages(isbnFiltered, activeFilter)
  const counts   = getFluxCounts(messages)

  const previewRows = [...filtered]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, isbnSearch.trim() || showAll ? undefined : 5)

  function handleExport() {
    exportToCSV(
      `edi-${user?.codeClient ?? 'export'}`,
      ['Date', 'Type', 'Référence', 'Statut', 'Détail'],
      filtered.map(m => [
        fmtDateTime(m.createdAt),
        formatEDITypeLabel(m.type),
        getOrderRef(m),
        formatEDIStatusLabel(m.status),
        m.detail,
      ])
    )
  }

  const today   = new Date()
  const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
  const dateRange = `${fmtDate(weekAgo.toISOString())} → ${fmtDate(today.toISOString())}`

  return (
    <>
      <Page>
        {/* ── Header ── */}
        <PageHeader>
          <BackButton />
          <TitleBlock>
            <PageEyebrow>Outils</PageEyebrow>
            <Title>EDI : Échanges de données informatisés</Title>
            <Subtitle>
              Suivi fictif des commandes reçues du logiciel de gestion du libraire.
            </Subtitle>
          </TitleBlock>
          <SimulationButton type="button" onClick={handleSimulation}>
            {simulationCreated ? 'Simuler une autre commande EDI' : 'Simuler une nouvelle commande EDI'}
          </SimulationButton>
        </PageHeader>

        {simulationCreated && (
          <SimulationConfirmation role="status" aria-live="polite">
            Commande EDI simulée. Les échanges ont été ajoutés à l’historique.
            <SimulationHistoryLink href="#historique" onClick={handleShowHistory}>
              Voir l’historique
            </SimulationHistoryLink>
          </SimulationConfirmation>
        )}

        <SimulationBanner>
          <SimulationTitle>Simulation des échanges EDI</SimulationTitle>
          <SimulationText>
            Cette page illustre le suivi de commandes passées depuis le logiciel de gestion du libraire, puis transmises au distributeur via Dilicom. Toutes les données et tous les échanges présentés sont fictifs. Aucune connexion réelle à Dilicom n’est active.
          </SimulationText>
          <SimulationText style={{ marginTop: 8 }}>
            La création d’une commande de démonstration génère instantanément la commande, sa réponse et son avis d’expédition ; cette accélération est propre à la démonstration.
          </SimulationText>
        </SimulationBanner>

        {/* ── Statcards ── */}
        <StatsRow>
          {/* Statut de connexion */}
          <Card>
            <CardTitle>Mode de la page ⓘ</CardTitle>
            <ConnectedBadge>
              <GreenDot />
              <div>
                <ConnectedLabel>Mode démonstration</ConnectedLabel>
                <SyncLabel>
                  Aucune connexion réelle ni synchronisation externe.
                </SyncLabel>
              </div>
            </ConnectedBadge>
            <MetaRow>
              <MetaLabel>Distributeur</MetaLabel>
              <MetaValue>FlowDiff — fictif</MetaValue>
            </MetaRow>
            <MetaRow>
              <MetaLabel>Compte de démonstration</MetaLabel>
              <MetaValue>{user?.codeClient ?? '—'}</MetaValue>
            </MetaRow>
            <MetaRow>
              <MetaLabel>Étapes EDI</MetaLabel>
              <ActiveBadge>Accélérées</ActiveBadge>
            </MetaRow>
            <MetaRow>
              <MetaLabel>Référence métier</MetaLabel>
              <MetaValue>Dilicom (inspiration)</MetaValue>
            </MetaRow>
          </Card>

{/* Flux en cours */}
          <Card id="flux-en-cours">
            <CardTitle>Flux en cours</CardTitle>
            <FluxGrid>
              <FluxItem>
                <FluxIcon>↑</FluxIcon>
                <div>
                  <FluxCount>{counts.orders}</FluxCount>
                  <FluxLabel>Commandes</FluxLabel>
                  <FluxSub>En attente d'accusé</FluxSub>
                </div>
              </FluxItem>
              <FluxItem>
                <FluxIcon>🚚</FluxIcon>
                <div>
                  <FluxCount>{counts.expeditions}</FluxCount>
                  <FluxLabel>Expéditions</FluxLabel>
                  <FluxSub>En cours</FluxSub>
                </div>
              </FluxItem>
              <FluxItem>
                <FluxIcon>📄</FluxIcon>
                <div>
                  <FluxCount>{counts.factures}</FluxCount>
                  <FluxLabel>Facture</FluxLabel>
                  <FluxSub>En attente</FluxSub>
                </div>
              </FluxItem>
              <FluxItem>
                <FluxIcon>↻</FluxIcon>
                <div>
                  <FluxCount>{counts.errors}</FluxCount>
                  <FluxLabel>Erreur</FluxLabel>
                  <FluxSub>À traiter</FluxSub>
                </div>
              </FluxItem>
            </FluxGrid>
          </Card>

          {/* Besoin d'aide */}
          <Card>
            <CardTitle>Besoin d'aide ?</CardTitle>
            <PanelText>Les coordonnées affichées dans cette démonstration sont fictives.</PanelText>
            <HelpRow>📞 01 40 20 40 20 (démo)</HelpRow>
            <HelpRow>✉ edi@flowdiff-fictif.fr (démo)</HelpRow>
          </Card>
        </StatsRow>

        {/* ── Tableau historique ── */}
        <HistoriqueSection id="historique">
            <SectionHeader>
              <SectionTitle>Historique des échanges</SectionTitle>
              <SectionActions>
                <DateRange>📅 {dateRange}</DateRange>
                <ExportBtn onClick={handleExport}>↓ Exporter</ExportBtn>
              </SectionActions>
            </SectionHeader>

            <SearchRow>
              <SearchIcon>🔍</SearchIcon>
              <ISBNInput
                type="text"
                placeholder={activeFilter === 'INVOIC' ? 'Rechercher par N° facture ou N° commande' : 'Rechercher par ISBN / EAN ou N° commande'}
                value={isbnSearch}
                onChange={e => setIsbnSearch(e.target.value)}
              />
              {isbnSearch && (
                <ClearBtn onClick={() => setIsbnSearch('')} aria-label="Effacer la recherche">✕</ClearBtn>
              )}
            </SearchRow>

            <TabsRow>
              {([
                { key: 'ALL',    label: 'Tous' },
                { key: 'ORDERS', label: 'Commandes' },
                { key: 'ORDRSP', label: 'Accusés de réception' },
                { key: 'DESADV', label: 'Expéditions' },
                { key: 'INVOIC', label: 'Factures' },
              ] as { key: EDIFilter; label: string }[]).map(({ key, label }) => (
                <Tab key={key} $active={activeFilter === key} onClick={() => handleFilterChange(key)}>
                  {label}
                </Tab>
              ))}
            </TabsRow>

            {activeFilter === 'DESADV' ? (
              <DesadvGroupedList
                messages={isbnFiltered}
                onSelect={setSelectedMessage}
                isbnFilter={isbnSearch.trim() || undefined}
              />
            ) : (
              <>
                <TableScrollWrapper>
                <Table>
                  <thead>
                    <tr>
                      <Th>Date / Heure</Th>
                      <Th>Type de message</Th>
                      <Th>{activeFilter === 'INVOIC' ? 'N° facture' : 'N° commande'}</Th>
                      <Th>Statut</Th>
                      <Th>Détail</Th>
                      <Th>Voir</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map(msg => (
                      <tr key={msg.id}>
                        <Td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                          {fmtDate(msg.createdAt)} {fmtTime(msg.createdAt)}
                        </Td>
                        <Td>{formatEDITypeLabel(msg.type)}</Td>
                        <Td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem' }}>
                          {activeFilter === 'INVOIC' ? msg.documentRef : getOrderRef(msg)}
                        </Td>
                        <Td>
                          <StatusBadgeTable $status={msg.status === 'ERROR' ? 'ERROR' : msg.type}>
                            {getBusinessStatus(msg.type)}
                          </StatusBadgeTable>
                        </Td>
                        <Td>
                          {msg.detail === 'Refusée' ? (
                            <DetailBadge $variant="error">Refusée</DetailBadge>
                          ) : msg.detail === 'Partielle' ? (
                            <DetailBadge $variant="warning">Partielle</DetailBadge>
                          ) : (
                            msg.detail
                          )}
                        </Td>
                        <Td>
                          <EyeBtn onClick={() => setSelectedMessage(msg)} aria-label="Voir le message">
                            👁
                          </EyeBtn>
                        </Td>
                      </tr>
                    ))}
                    {previewRows.length === 0 && (
                      <tr>
                        <Td colSpan={6} style={{ textAlign: 'center', color: theme.colors.gray[400], padding: '24px' }}>
                          {isbnSearch.trim() && activeFilter === 'INVOIC'
                            ? 'Aucun message disponible.'
                            : 'Aucun message pour ce filtre.'}
                        </Td>
                      </tr>
                    )}
                  </tbody>
                </Table>
                </TableScrollWrapper>

                {!showAll && filtered.length > 5 && (
                  <VoirTout>
                    <VoirToutLink onClick={() => setShowAll(true)}>
                      Voir plus
                    </VoirToutLink>
                  </VoirTout>
                )}
              </>
            )}
        </HistoriqueSection>

      </Page>

      {/* ── Footer EDI ── */}
      <EDIFooter>
        Simulation EDI FlowDiff : données et messages fictifs, sans connexion à Dilicom.
      </EDIFooter>

      <EDIMessageModal
        message={selectedMessage}
        onClose={() => setSelectedMessage(null)}
        isPartial={selectedMessage ? isDesadvPartial(selectedMessage, messages) : false}
        onMarkSeen={() => {
          if (selectedMessage) markDesadvSeen(selectedMessage.id)
        }}
      />
    </>
  )
}
