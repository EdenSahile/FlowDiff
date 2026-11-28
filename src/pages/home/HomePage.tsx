import React, { useEffect, useMemo, useRef, useState } from 'react'
import { TooltipInfo } from '@/components/ui/TooltipInfo'
import styled from 'styled-components'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useCart } from '@/contexts/CartContext'
import { useOrders } from '@/contexts/OrdersContext'
import { useEDI } from '@/contexts/EDIContext'
import { getFluxCounts } from '@/lib/ediUtils'
import { getCatalogueBooks } from '@/data/mockBooks'
import { BookCover } from '@/components/catalogue/BookCover'
import { usePeriodFilter, type CompareMode } from '@/hooks/usePeriodFilter'
import { PeriodSelector, rangeLabel } from '@/components/dashboard/PeriodSelector'
import { DatePicker } from '@/components/ui/DatePicker'
import { theme } from '@/lib/theme'
import { ComparaisonToggle } from '@/components/dashboard/ComparaisonToggle'
import { useDashboardConfig, type DashboardZone } from '@/hooks/useDashboardConfig'
import { CustomizerDrawer } from '@/components/dashboard/CustomizerDrawer'
import { computeKPIs, computeChartData, computeDonutData, computeTopPublishers, orderToDashboardOrders, summarizeDashboardOrders, fmtEur, type ChartPoint, type DonutSegment } from '@/data/mockDashboard'
import {
  exportDashboardExcel,
  exportKPIOnlyCSV,
  exportEvolutionCSV,
  exportRepartitionCSV,
  exportTopEditeursCSV,
  exportEDICSV,
  exportNouveautesCSV,
  exportActionsCSV,
} from '@/lib/exportCSV'
import { mq } from '@/lib/responsive'

const nouveautes = getCatalogueBooks()
  .filter(b => b.type === 'nouveaute')
  .sort((a, b) => b.publicationDate.localeCompare(a.publicationDate))
  .slice(0, 4)

const aParaitreCount = getCatalogueBooks().filter(b => b.type === 'a-paraitre').length


/* ── SVG Icons ── */
function IconChevron({ dir }: { dir: 'left' | 'right' }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {dir === 'left'
        ? <polyline points="15 18 9 12 15 6" />
        : <polyline points="9 18 15 12 9 6" />}
    </svg>
  )
}

function IconDetailChevron({ open }: { open: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
      style={{ transform: open ? 'rotate(180deg)' : undefined }}>
      <polyline points="6 9 12 15 18 9" />
    </svg>
  )
}

function IconCart() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  )
}

function IconLayout() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </svg>
  )
}

function IconBarChart() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="20" x2="18" y2="10" />
      <line x1="12" y1="20" x2="12" y2="4" />
      <line x1="6" y1="20" x2="6" y2="14" />
      <line x1="2" y1="20" x2="22" y2="20" />
    </svg>
  )
}

function IconUpcoming() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
      <circle cx="8" cy="15" r="1" fill="currentColor" stroke="none" />
      <circle cx="12" cy="15" r="1" fill="currentColor" stroke="none" />
      <circle cx="16" cy="15" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

function IconNewTag() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
      <circle cx="7" cy="7" r="1.2" fill="currentColor" stroke="none" />
    </svg>
  )
}

function IconSync() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="23 4 23 10 17 10" />
      <polyline points="1 20 1 14 7 14" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
  )
}

function IconChecklist() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="10" y1="6" x2="21" y2="6" />
      <line x1="10" y1="12" x2="21" y2="12" />
      <line x1="10" y1="18" x2="21" y2="18" />
      <polyline points="3 6 4 7 6 5" />
      <polyline points="3 12 4 13 6 11" />
      <polyline points="3 18 4 19 6 17" />
    </svg>
  )
}

function IconDownload() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  )
}

function IconReset() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="1 4 1 10 7 10" />
      <path d="M3.51 15a9 9 0 1 0 .49-4.95" />
    </svg>
  )
}

function IconGrip() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="currentColor" aria-hidden="true">
      <circle cx="4" cy="3" r="1.2" />
      <circle cx="10" cy="3" r="1.2" />
      <circle cx="4" cy="7" r="1.2" />
      <circle cx="10" cy="7" r="1.2" />
      <circle cx="4" cy="11" r="1.2" />
      <circle cx="10" cy="11" r="1.2" />
    </svg>
  )
}


/* ── Page layout ── */
const Page = styled.div`
  min-height: calc(100vh - ${({ theme }) => theme.layout.headerHeight});
  background-color: ${({ theme }) => theme.colors.gray[50]};
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 24px 16px 48px;
  overflow-x: hidden;

  ${mq.md} {
    padding: 24px 28px 48px;
  }
`

const Content = styled.div`
  width: 100%;
  max-width: 1100px;
  display: flex;
  flex-direction: column;
  gap: 40px;
`

/* ── Greeting row ── */
const GreetingRow = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
`

const GreetingTitle = styled.h1`
  font-size: 20px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.gray[800]};
  margin: 0;
`

const GreetingSub = styled.p`
  font-size: 12px;
  color: ${({ theme }) => theme.colors.gray[400]};
  margin: 2px 0 0;
`

const DateBlock = styled.div`
  text-align: right;
`

const DateText = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
`

const DateLabel = styled.span`
  font-size: 10px;
  color: ${({ theme }) => theme.colors.gray[400]};
  text-transform: uppercase;
  letter-spacing: .5px;
  line-height: 1.2;
`

const DateValue = styled.span`
  font-size: 14px;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.gray[800]};
  line-height: 1.3;
`

/* ── Drag handles ── */
const CardDragHandle = styled.div`
  position: absolute;
  top: 6px;
  right: 6px;
  padding: 5px;
  cursor: grab;
  color: ${({ theme }) => theme.colors.gray[400]};
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  opacity: 0;
  transition: opacity 0.15s, background 0.15s;

  &:active { cursor: grabbing; }
  &:hover {
    background: ${({ theme }) => theme.colors.gray[100]};
    color: ${({ theme }) => theme.colors.gray[600]};
  }
`

/* ── Actions en attente ── */
const ActionsBox = styled.section`
  background: ${({ theme }) => theme.colors.errorLight};
  border: 1px solid #FECACA;
  border-radius: ${({ theme }) => theme.radii.md};
  padding: 16px 18px;
  overflow: hidden;
`

const ActionsHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 14px;
  gap: 12px;
`

const ActionsLeft = styled.div`
  display: flex;
  flex-direction: column;
  gap: 3px;
`

const ActionsTitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`

const ActionsTitle = styled.h2`
  font-size: 14px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.gray[800]};
  margin: 0;
`

const ActionsBadge = styled.span`
  background: #EF4444;
  color: white;
  font-size: 11px;
  font-weight: 700;
  padding: 1px 7px;
  border-radius: 99px;
  line-height: 1.6;
`

const ActionsSubtitle = styled.p`
  font-size: 11px;
  color: ${({ theme }) => theme.colors.gray[400]};
  margin: 0;
`

const ActionsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 10px;

  ${mq.belowLg} {
    grid-template-columns: repeat(3, 1fr);
  }

  ${mq.belowMd} {
    grid-template-columns: repeat(2, 1fr);
  }
`

const ActionCard = styled.button<{ $empty?: boolean; $dragging?: boolean; $dropTarget?: boolean }>`
  background: white;
  border: 1px solid ${({ $empty, $dropTarget, theme }) =>
    $dropTarget ? theme.colors.navy : $empty ? '#E5E7EB' : '#FEE2E2'};
  padding: 12px 14px;
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: ${({ $empty }) => $empty ? 'default' : 'pointer'};
  text-align: left;
  width: 100%;
  height: 100%;
  opacity: ${({ $empty, $dragging }) => $dragging ? 0.4 : $empty ? 0.55 : 1};
  pointer-events: ${({ $empty }) => $empty ? 'none' : 'auto'};
  transition: opacity 0.1s, border-color 0.1s;
  &:hover { border-color: ${({ $empty, $dropTarget, theme }) =>
    $dropTarget ? theme.colors.navy : $empty ? '#E5E7EB' : '#FECACA'}; }
`

const ActionCardWrap = styled.div`
  position: relative;
  height: 100%;
  &:hover ${CardDragHandle} { opacity: 1; }
`

const ActionIconWrap = styled.div<{ $bg: string; $color: string }>`
  width: 36px;
  height: 36px;
  border-radius: 8px;
  background: ${({ $bg }) => $bg};
  color: ${({ $color }) => $color};
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 18px;
  line-height: 1;
`

const ActionBody = styled.div`
  flex: 1;
`

const ActionCount = styled.div`
  font-size: 20px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.gray[800]};
  line-height: 1.1;
  margin-bottom: 2px;
`

const ActionLabel = styled.div`
  font-size: 11px;
  color: ${({ theme }) => theme.colors.gray[400]};
  line-height: 1.3;
`

const ActionDeadline = styled.div`
  font-size: 10px;
  color: ${({ theme }) => theme.colors.error};
  font-weight: 600;
  margin-top: 2px;
  line-height: 1.2;
  white-space: nowrap;
`

const ActionArrow = styled.span`
  font-size: 16px;
  color: ${({ theme }) => theme.colors.gray[400]};
  flex-shrink: 0;
`

/* ── Bilan du mois précédent ── */
const BilanSection = styled.section``

const BilanHeader = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 20px;
  margin-bottom: 14px;
`

const BilanTitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
`

const BilanTitle = styled.h2`
  font-size: 15px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.gray[800]};
  margin: 0;
  white-space: nowrap;
`

const DashboardControls = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 8px;
  width: 100%;

  ${mq.belowMd} {
    flex-direction: column;
  }
`

const ControlsLeft = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 8px;
  flex-wrap: wrap;
`

const ResetLink = styled.button<{ $visible: boolean }>`
  display: flex;
  align-items: center;
  gap: 5px;
  background: none;
  border: none;
  padding: 5px 4px;
  font-size: 12px;
  font-weight: 500;
  color: ${({ theme }) => theme.colors.gray[400]};
  cursor: pointer;
  white-space: nowrap;
  opacity: ${({ $visible }) => ($visible ? 1 : 0)};
  pointer-events: ${({ $visible }) => ($visible ? 'auto' : 'none')};
  transition: opacity 0.2s ease, color 0.15s ease;
  align-self: top;

  &:hover {
    color: ${({ theme }) => theme.colors.primary};
  }
`

const DashboardCustomRow = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
`

const DashCustomSep = styled.span`
  font-size: 0.8125rem;
  color: ${({ theme }) => theme.colors.gray[400]};
`

const DashCompareSep = styled.span`
  font-size: 11px;
  color: ${({ theme }) => theme.colors.gray[200]};
`

const DashCompareText = styled.span`
  font-size: 11px;
  color: ${({ theme }) => theme.colors.gray[400]};
`

const CustomizeBtn = styled.button<{ $primary?: boolean }>`
  display: flex;
  align-items: center;
  gap: 5px;
  background: ${({ $primary, theme }) => $primary ? theme.colors.navy : 'white'};
  border: 1px solid ${({ $primary, theme }) => $primary ? theme.colors.navy : theme.colors.gray[200]};
  border-radius: ${({ theme }) => theme.radii.md};
  padding: 6px 12px;
  font-size: 12px;
  font-weight: ${({ $primary }) => $primary ? 600 : 500};
  color: ${({ $primary, theme }) => $primary ? theme.colors.white : theme.colors.gray[600]};
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  &:hover {
    background: ${({ $primary, theme }) => $primary ? theme.colors.primaryHover : 'white'};
    border-color: ${({ $primary, theme }) => $primary ? theme.colors.primaryHover : theme.colors.navy};
    color: ${({ $primary, theme }) => $primary ? theme.colors.white : theme.colors.navy};
  }
`

const KPIExportBar = styled.div`
  display: flex;
  justify-content: flex-end;
  margin-bottom: 8px;
`

const BtnTooltipWrap = styled.div`
  position: relative;
  display: inline-flex;
`

const BtnTooltip = styled.span`
  position: absolute;
  bottom: calc(100% + 7px);
  right: 0;
  background: ${({ theme }) => theme.colors.navy};
  color: rgba(255,255,255,0.9);
  font-size: 11px;
  font-weight: 500;
  white-space: nowrap;
  padding: 6px 10px;
  border-radius: 6px;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.15s ease;
  z-index: 300;

  &::after {
    content: '';
    position: absolute;
    top: 100%;
    right: 8px;
    border: 4px solid transparent;
    border-top-color: ${({ theme }) => theme.colors.navy};
  }

  ${BtnTooltipWrap}:hover & {
    opacity: 1;
  }
`

const KPIGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;

  ${mq.belowMd} {
    grid-template-columns: repeat(2, 1fr);
  }
`

const KPICard = styled.div<{ $dragging?: boolean; $dropTarget?: boolean }>`
  background: white;
  border: 1px solid ${({ $dropTarget, theme }) =>
    $dropTarget ? theme.colors.navy : theme.colors.gray[200]};
  border-radius: ${({ theme }) => theme.radii.md};
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  position: relative;
  opacity: ${({ $dragging }) => $dragging ? 0.4 : 1};
  transition: opacity 0.1s, border-color 0.1s, box-shadow 0.15s;

  &:hover {
    box-shadow: 0 1px 4px rgba(0,0,0,.07), 0 4px 12px rgba(0,0,0,.05);
  }
  &:hover ${CardDragHandle} { opacity: 1; }
`

const KPITop = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`

const KPIIconWrap = styled.div<{ $bg: string; $color: string }>`
  width: 36px;
  height: 36px;
  border-radius: 50%;
  background: ${({ $bg }) => $bg};
  color: ${({ $color }) => $color};
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 16px;
  line-height: 1;
`

const KPILabel = styled.div`
  font-size: 11px;
  color: ${({ theme }) => theme.colors.gray[600]};
  line-height: 1.3;
`

const KPIValue = styled.div`
  font-size: 24px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.navy};
  line-height: 1.1;
`

const KPITrend = styled.div<{ $up: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 11px;
  color: ${({ $up }) => $up ? theme.colors.success : theme.colors.error};
`

const KPILink = styled.button`
  background: none;
  border: none;
  padding: 0;
  font-size: 11px;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.accentDark};
  cursor: pointer;
  text-align: left;
  margin-top: 2px;
  &:hover { text-decoration: underline; }
`

const KPIDetailPanel = styled.section`
  margin-top: 16px;
  background: ${({ theme }) => theme.colors.white};
  border: 1px solid ${({ theme }) => theme.colors.gray[200]};
  border-radius: ${({ theme }) => theme.radii.md};
  padding: 16px;
`

const KPIDetailHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 12px;
`

const KPIDetailTitle = styled.h3`
  margin: 0;
  color: ${({ theme }) => theme.colors.gray[800]};
  font-size: 15px;
`

const KPIDetailSubtitle = styled.p`
  margin: 4px 0 0;
  color: ${({ theme }) => theme.colors.gray[600]};
  font-size: 12px;
`

const KPIDetailClose = styled.button`
  min-width: 44px;
  min-height: 44px;
  border: 1px solid ${({ theme }) => theme.colors.gray[200]};
  border-radius: ${({ theme }) => theme.radii.sm};
  background: ${({ theme }) => theme.colors.white};
  color: ${({ theme }) => theme.colors.gray[600]};
  cursor: pointer;
  font-size: 12px;

  &:hover {
    border-color: ${({ theme }) => theme.colors.navy};
    color: ${({ theme }) => theme.colors.navy};
  }
`

const KPIDetailTotals = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  padding: 10px 12px;
  margin-bottom: 12px;
  border-radius: ${({ theme }) => theme.radii.sm};
  background: ${({ theme }) => theme.colors.gray[50]};
  color: ${({ theme }) => theme.colors.gray[600]};
  font-size: 12px;

  strong { color: ${({ theme }) => theme.colors.navy}; }
`

const KPIDetailList = styled.div`
  display: grid;
  gap: 8px;
`

const KPIDetailRow = styled.article<{ $cancelled: boolean }>`
  display: grid;
  grid-template-columns: 100px minmax(160px, 1fr) 78px 104px 96px 44px;
  gap: 12px;
  align-items: center;
  padding: 10px 12px;
  border: 1px solid ${({ theme }) => theme.colors.gray[200]};
  border-radius: ${({ theme }) => theme.radii.sm};
  color: ${({ theme }) => theme.colors.gray[600]};
  font-size: 12px;
  opacity: ${({ $cancelled }) => $cancelled ? 0.72 : 1};

  ${mq.belowMd} {
    grid-template-columns: 1fr 1fr;
    gap: 8px 12px;
  }
`

const KPIDetailExpand = styled.button`
  width: 36px;
  height: 36px;
  border: 1px solid ${({ theme }) => theme.colors.gray[200]};
  border-radius: ${({ theme }) => theme.radii.sm};
  background: ${({ theme }) => theme.colors.white};
  color: ${({ theme }) => theme.colors.navy};
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;

  &:hover {
    background: ${({ theme }) => theme.colors.gray[100]};
    border-color: ${({ theme }) => theme.colors.navy};
  }
`

const KPIDetailCell = styled.div`
  min-width: 0;

  span {
    display: block;
    margin-bottom: 2px;
    color: ${({ theme }) => theme.colors.gray[400]};
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  strong {
    color: ${({ theme }) => theme.colors.gray[800]};
    font-variant-numeric: tabular-nums;
  }
`

const KPIDetailFooter = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid ${({ theme }) => theme.colors.gray[200]};
  color: ${({ theme }) => theme.colors.gray[600]};
  font-size: 13px;

  strong {
    color: ${({ theme }) => theme.colors.navy};
    font-size: 15px;
    font-variant-numeric: tabular-nums;
  }
`

const KPIDetailItems = styled.section`
  margin: -2px 0 2px;
  padding: 10px 12px;
  border: 1px solid ${({ theme }) => theme.colors.gray[200]};
  border-radius: ${({ theme }) => theme.radii.sm};
  background: ${({ theme }) => theme.colors.gray[50]};

`

const KPIDetailItemsTitle = styled.h4`
  margin: 0 0 8px;
  color: ${({ theme }) => theme.colors.gray[800]};
  font-size: 12px;
`

const KPIDetailItemRow = styled.div`
  display: grid;
  grid-template-columns:
    minmax(150px, 0.75fr)
    minmax(110px, 0.65fr)
    48px
    minmax(150px, 0.85fr)
    minmax(150px, 0.85fr);
  gap: 12px;
  align-items: center;
  padding: 8px 0;
  border-top: 1px solid ${({ theme }) => theme.colors.gray[200]};
  font-size: 12px;

  &:first-of-type { border-top: none; }

  ${mq.belowMd} {
    grid-template-columns: 1fr 1fr;
    gap: 8px 12px;
  }
`

const KPIDetailItemTitle = styled.div`
  min-width: 0;
  color: ${({ theme }) => theme.colors.gray[800]};
  font-weight: 600;

  span {
    display: block;
    margin-top: 2px;
    color: ${({ theme }) => theme.colors.gray[400]};
    font-size: 11px;
    font-weight: 400;
  }
`

const KPIDetailItemValue = styled.div`
  color: ${({ theme }) => theme.colors.gray[600]};

  span {
    display: block;
    margin-bottom: 2px;
    color: ${({ theme }) => theme.colors.gray[400]};
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    white-space: nowrap;
  }

  strong {
    color: ${({ theme }) => theme.colors.gray[800]};
    font-variant-numeric: tabular-nums;
  }
`

const KPIDetailDiscount = styled.em`
  display: inline-flex;
  margin: 4px 0 0;
  padding: 2px 5px;
  border-radius: ${({ theme }) => theme.radii.sm};
  background: ${({ theme }) => theme.colors.primaryLight};
  color: ${({ theme }) => theme.colors.primary};
  font-size: 10px;
  font-weight: 700;
  line-height: 1.2;
`

/* ── Ligne 3 colonnes (étapes 4-5-6 et 7-8-9) ── */
const ThreeColRow = styled.div<{ $count: number }>`
  display: grid;
  grid-template-columns: ${({ $count }) =>
    $count === 3 ? '45fr 30fr 25fr' :
    $count === 2 ? '1fr 1fr' :
    '1fr'
  };
  gap: 16px;
  align-items: start;

  ${mq.belowLg} {
    grid-template-columns: 1fr;
  }
`

const AnalysisPanelsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  align-items: start;

  ${mq.belowLg} {
    grid-template-columns: 1fr;
  }
`

const PanelCard = styled.div<{
  $dragging?: boolean
  $dropTarget?: boolean
  $fullWidth?: boolean
}>`
  background: white;
  border: 1px solid ${({ $dropTarget, theme }) =>
    $dropTarget ? theme.colors.navy : theme.colors.gray[200]};
  border-radius: ${({ theme }) => theme.radii.md};
  padding: 16px;
  position: relative;
  grid-column: ${({ $fullWidth }) => $fullWidth ? '1 / -1' : 'auto'};
  order: ${({ $fullWidth }) => $fullWidth ? -1 : 'initial'};
  width: ${({ $fullWidth }) => $fullWidth ? 'clamp(720px, 60%, 1100px)' : 'auto'};
  justify-self: ${({ $fullWidth }) => $fullWidth ? 'center' : 'stretch'};
  opacity: ${({ $dragging }) => $dragging ? 0.4 : 1};
  transition: opacity 0.1s, border-color 0.1s, box-shadow 0.15s;

  ${mq.belowLg} {
    width: 100%;
  }

  &:hover {
    box-shadow: 0 1px 4px rgba(0,0,0,.07), 0 4px 12px rgba(0,0,0,.05);
  }
  &:hover ${CardDragHandle} { opacity: 1; }
`

const SectionLabel = styled.p`
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 2px;
  text-transform: uppercase;
  color: ${({ theme }) => theme.colors.gray[400]};
  margin: 0 0 10px;
  display: flex;
  align-items: center;
  gap: 8px;

  &::after {
    content: '';
    flex: 1;
    height: 1px;
    background: ${({ theme }) => theme.colors.gray[200]};
  }
`



const PanelHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
  padding-right: 30px;
`

const PanelTitle = styled.h3`
  font-size: 13px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.gray[800]};
  margin: 0;
  display: flex;
  align-items: center;
  gap: 6px;
`

const PanelSeeAll = styled.button`
  background: none;
  border: none;
  padding: 0;
  font-size: 11px;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.accentDark};
  cursor: pointer;
  white-space: nowrap;
  &:hover { opacity: .75; }
`

const PanelHeaderRight = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`

const PanelExportBtn = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 5px;
  border: 1px solid ${({ theme }) => theme.colors.gray[200]};
  background: ${({ theme }) => theme.colors.white};
  color: ${({ theme }) => theme.colors.gray[600]};
  cursor: pointer;
  padding: 0;
  transition: background 0.15s, color 0.15s;
  flex-shrink: 0;
  &:hover {
    background: ${({ theme }) => theme.colors.gray[100]};
    color: ${({ theme }) => theme.colors.primary};
  }
`

/* ── Évolution des commandes (dynamique) ── */
const CW = 210, CH = 85, COX = 25, COY = 90

function toCumulative(pts: ChartPoint[]): ChartPoint[] {
  let acc = 0
  return pts.map(p => { acc += p.count; return { date: p.date, count: acc } })
}

function toPolyline(pts: ChartPoint[], yMax: number): string {
  if (pts.length < 2) return ''
  return pts.map((point, index) => {
    const x = COX + (index / (pts.length - 1)) * CW
    const y = COY - (point.count / yMax) * CH
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')
}

function xLabel(iso: string): string {
  if (!iso) return ''
  return `${iso.slice(8)}/${iso.slice(5, 7)}`
}

function shortDate(iso: string): string {
  if (!iso) return ''
  return `${iso.slice(8)}/${iso.slice(5, 7)}/${iso.slice(2, 4)}`
}

function ChartEvolution({
  main,
  compare,
}: {
  main: ChartPoint[]
  compare: ChartPoint[] | null
}) {
  const svgRef = useRef<SVGSVGElement>(null)
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)

  const mainCum    = toCumulative(main)
  const compareCum = compare ? toCumulative(compare) : null

  const mainTotal    = mainCum.at(-1)?.count ?? 0
  const compareTotal = compareCum ? (compareCum.at(-1)?.count ?? 0) : 0
  const yMaxRaw      = Math.max(mainTotal, compareTotal, 5)
  const yMax         = Math.ceil(yMaxRaw / 5) * 5
  const yTicks       = Array.from({ length: 6 }, (_, i) => Math.round((i / 5) * yMax))

  const xIdxs = [0, 0.25, 0.5, 0.75, 1].map(t => Math.round(t * Math.max(main.length - 1, 0)))

  const mainPoly    = toPolyline(mainCum, yMax)
  const comparePoly = compareCum ? toPolyline(compareCum, yMax) : null

  function handleMouseMove(e: React.MouseEvent<SVGSVGElement>) {
    const svg = svgRef.current
    if (!svg || main.length < 2) return
    const rect = svg.getBoundingClientRect()
    const svgW = rect.width
    const scaleX = 260 / svgW
    const mouseX = (e.clientX - rect.left) * scaleX
    const t = Math.max(0, Math.min(1, (mouseX - COX) / CW))
    const idx = Math.round(t * (main.length - 1))
    setHoverIdx(idx)
  }

  const hoverPt = hoverIdx !== null ? mainCum[hoverIdx] : null
  const hoverCmpPt = (hoverIdx !== null && compareCum) ? compareCum[Math.min(hoverIdx, compareCum.length - 1)] : null
  const hoverX = hoverIdx !== null && main.length > 1
    ? COX + (hoverIdx / (main.length - 1)) * CW
    : null
  const hoverY = hoverPt ? COY - (hoverPt.count / yMax) * CH : null
  const hoverCmpY = hoverCmpPt ? COY - (hoverCmpPt.count / yMax) * CH : null

  // tooltip bubble: keep it inside the viewBox
  const tipW = 104, tipH = compareCum ? 36 : 22, tipR = 4
  const tipX = hoverX !== null
    ? Math.min(Math.max(hoverX - tipW / 2, COX), COX + CW - tipW)
    : 0
  const tipY = 8

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 260 105"
      width="100%"
      aria-label="Évolution cumulée des commandes confirmées"
      style={{ cursor: 'crosshair' }}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setHoverIdx(null)}
    >
      {yTicks.map(v => {
        const y = COY - (v / yMax) * CH
        return (
          <g key={v}>
            <line x1={COX} y1={y} x2={COX + CW} y2={y} stroke="#E5E7EB" strokeWidth="0.5" />
            <text x={COX - 4} y={y + 3.5} textAnchor="end" fontSize="7" fill="#9CA3AF">{v}</text>
          </g>
        )
      })}
      {comparePoly && (
        <polyline points={comparePoly} fill="none" stroke={theme.colors.accent} strokeWidth="1.2"
          strokeDasharray="4 2" strokeLinejoin="round" strokeLinecap="round" opacity="0.75" />
      )}
      {mainPoly && (
        <polyline points={mainPoly} fill="none" stroke={theme.colors.success} strokeWidth="1.5"
          strokeLinejoin="round" strokeLinecap="round" />
      )}
      {mainTotal > 0 && (
        <text
          x={COX + CW + 3}
          y={COY - (mainTotal / yMax) * CH + 3.5}
          fontSize="7" fontWeight="600" fill={theme.colors.success}
        >{mainTotal}</text>
      )}
      <line x1={COX} y1={COY} x2={COX + CW} y2={COY} stroke="#D1D5DB" strokeWidth="0.8" />
      {xIdxs.map((idx, k) => {
        const x = COX + (idx / Math.max(main.length - 1, 1)) * CW
        return (
          <text key={k} x={x} y={COY + 10} textAnchor="middle" fontSize="7" fill="#9CA3AF">
            {xLabel(main[idx]?.date ?? '')}
          </text>
        )
      })}
      <text x={COX} y="6" fontSize="7" fill="#9CA3AF">Commandes confirmées cumulées</text>

      {/* Hover overlay */}
      {hoverX !== null && hoverPt && hoverY !== null && (
        <g>
          {/* vertical guide */}
          <line x1={hoverX} y1={COY} x2={hoverX} y2={tipY + tipH + 2}
            stroke="#D1D5DB" strokeWidth="0.6" strokeDasharray="2 2" />
          {/* dot on compare curve */}
          {hoverCmpY !== null && (
            <circle cx={hoverX} cy={hoverCmpY} r="2.5"
              fill={theme.colors.accent} stroke={theme.colors.white} strokeWidth="1" />
          )}
          {/* dot on main curve */}
          <circle cx={hoverX} cy={hoverY} r="2.5"
            fill={theme.colors.success} stroke={theme.colors.white} strokeWidth="1" />
          {/* tooltip bubble */}
          <rect x={tipX} y={tipY} width={tipW} height={tipH} rx={tipR} ry={tipR}
            fill={theme.colors.navy} opacity="0.92" />
          <text x={tipX + tipW / 2} y={tipY + 11} textAnchor="middle" fontSize="6.25">
            <tspan fill="#9CA3AF">Période </tspan>
            <tspan fontWeight="700" fill={theme.colors.success}>{shortDate(hoverPt.date)} : {hoverPt.count}</tspan>
          </text>
          {hoverCmpPt && (
            <text x={tipX + tipW / 2} y={tipY + 23} textAnchor="middle" fontSize="6.25">
              <tspan fill="#9CA3AF">Même jour N-1 </tspan>
              <tspan fontWeight="700" fill={theme.colors.accent}>{shortDate(hoverCmpPt.date)} : {hoverCmpPt.count}</tspan>
            </text>
          )}
        </g>
      )}
    </svg>
  )
}

const ChartInner = styled.div`
  display: flex;
  gap: 12px;
  align-items: flex-start;
`

const ChartSvgWrap = styled.div`
  flex: 0 1 720px;
  max-width: 720px;
  min-width: 0;

  ${mq.belowLg} {
    flex: 1;
    max-width: none;
  }
`

const ChartLegend = styled.div`
  display: flex;
  gap: 12px;
  margin-bottom: 6px;
  flex-wrap: wrap;
`

const ChartExplanation = styled.p`
  margin: 0 0 10px;
  color: ${({ theme }) => theme.colors.gray[400]};
  font-size: 11px;
  line-height: 1.4;
`

const ChartLegendItem = styled.div`
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 10px;
  color: ${({ theme }) => theme.colors.gray[600]};
`

const ChartLegendLine = styled.span<{ $color: string; $dashed?: boolean }>`
  display: inline-block;
  width: 14px;
  height: 0;
  border-top: 2px ${({ $dashed }) => ($dashed ? 'dashed' : 'solid')} ${({ $color }) => $color};
`

const ChartStatsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 120px;
`

const ChartStatRow = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`

const ChartStatLabel = styled.div`
  font-size: 11px;
  color: ${({ theme }) => theme.colors.gray[400]};
`

const ChartStatValueRow = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
`

const ChartStatIcon = styled.div<{ $bg: string; $color: string }>`
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: ${({ $bg }) => $bg};
  color: ${({ $color }) => $color};
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 13px;
  line-height: 1;
`

const ChartStatNum = styled.span`
  font-size: 18px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.gray[800]};
`

const ChartStatDelta = styled.span<{ $up: boolean }>`
  font-size: 11px;
  color: ${({ $up }) => $up ? theme.colors.success : theme.colors.error};
`

function IconMonitorList() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="3" width="20" height="13" rx="2" />
      <path d="M8 21h8M12 16v5" />
      <line x1="6" y1="8" x2="18" y2="8" />
      <line x1="6" y1="12" x2="14" y2="12" />
    </svg>
  )
}

function IconTrophy() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9H4a2 2 0 0 1-2-2V5h4" />
      <path d="M18 9h2a2 2 0 0 0 2-2V5h-4" />
      <path d="M12 17v4" />
      <path d="M8 21h8" />
      <path d="M6 3h12v8a6 6 0 0 1-12 0V3z" />
    </svg>
  )
}

/* ── Donut chart (dynamique) ── */
function ChartDonut({
  main,
}: {
  main: DonutSegment[]
  compare: DonutSegment[] | null
}) {
  const outerR = 35
  const outerW = 14
  const circ   = 2 * Math.PI * outerR
  // dashoffset constant : décale le départ du dash à 12 h (top)
  const startOffset = circ * 0.25

  const arcs = main.map(({ percent, color }, i) => {
    const cumPct  = main.slice(0, i).reduce((s, seg) => s + seg.percent, 0)
    const dash    = (percent / 100) * circ
    const gap     = circ - dash
    const rotation = (cumPct / 100) * 360
    return { dash, gap, rotation, color }
  })

  return (
    <svg viewBox="0 0 100 100" width="110" height="110" aria-label="Répartition des achats">
      <circle cx="50" cy="50" r={outerR} fill="none" stroke="#F3F4F6" strokeWidth={outerW} />
      {arcs.map(({ dash, gap, rotation, color }, i) => (
        <circle
          key={i}
          cx="50" cy="50" r={outerR}
          fill="none"
          stroke={color}
          strokeWidth={outerW}
          strokeDasharray={`${dash.toFixed(3)} ${gap.toFixed(3)}`}
          strokeDashoffset={startOffset.toFixed(3)}
          transform={`rotate(${rotation.toFixed(3)}, 50, 50)`}
        />
      ))}
    </svg>
  )
}

const DonutInner = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
`

const DonutLegend = styled.div`
  display: flex;
  flex-direction: column;
  gap: 7px;
  flex: 1;
`

const LegendItem = styled.div`
  display: flex;
  align-items: center;
  gap: 7px;
`

const LegendDot = styled.div<{ $color: string }>`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: ${({ $color }) => $color};
  flex-shrink: 0;
`

const LegendLabel = styled.span`
  font-size: 12px;
  color: ${({ theme }) => theme.colors.gray[600]};
  flex: 1;
`

const LegendPct = styled.span`
  font-size: 12px;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.gray[800]};
`

const LegendPctCompare = styled.span`
  font-size: 11px;
  color: ${({ theme }) => theme.colors.gray[400]};
  white-space: nowrap;
`

/* ── Top éditeurs ── */

const TopEdList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0;
`

const TopEdRow = styled.div`
  display: grid;
  grid-template-columns: 16px 1fr 34px 100px;
  align-items: center;
  gap: 8px;
  padding: 7px 0;
  border-bottom: 1px solid ${({ theme }) => theme.colors.gray[100]};

  &:last-child { border-bottom: none; }
`

const TopEdRank = styled.span`
  font-size: 12px;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.gray[400]};
`

const TopEdName = styled.span`
  font-size: 12px;
  color: ${({ theme }) => theme.colors.gray[800]};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`

const TopEdPct = styled.span`
  font-size: 12px;
  color: ${({ theme }) => theme.colors.gray[400]};
  text-align: right;
`

const TopEdAmount = styled.span`
  font-size: 12px;
  font-weight: 500;
  color: ${({ theme }) => theme.colors.gray[800]};
  text-align: right;
`

const TopEdOtherRow = styled(TopEdRow)`
  margin-top: 2px;
  border-top: 1px dashed ${({ theme }) => theme.colors.gray[200]};
  border-bottom: none;
`

const TopEdTotal = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 10px;
  padding-top: 8px;
  border-top: 1px solid ${({ theme }) => theme.colors.gray[200]};
  font-size: 10px;
  color: ${({ theme }) => theme.colors.gray[400]};

  span {
    display: inline-flex;
    align-items: center;
    white-space: nowrap;
  }

  strong {
    min-width: 100px;
    color: ${({ theme }) => theme.colors.gray[800]};
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    text-align: right;
  }
`

/* ── Nouveautés du mois (panel) ── */
const UNIVERSE_BADGE_COLOR: Record<string, { bg: string; text: string }> = {
  'BD/Mangas':       { bg: '#EA580C', text: theme.colors.white },
  'Littérature':     { bg: '#166534', text: theme.colors.white },
  'Adulte-pratique': { bg: '#7C3AED', text: theme.colors.white },
  'Jeunesse':        { bg: '#0369A1', text: theme.colors.white },
}

const NovelScroll = styled.div`
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 6px;
  scrollbar-width: none;
  &::-webkit-scrollbar { display: none; }
  position: relative;
`

const MiniCard = styled.div`
  flex-shrink: 0;
  width: 110px;
  cursor: pointer;
`

const MiniCoverWrap = styled.div`
  position: relative;
  margin-bottom: 6px;
`

const UniverseBadge = styled.span<{ $bg: string; $text: string }>`
  display: inline-block;
  background: ${({ $bg }) => $bg};
  color: ${({ $text }) => $text};
  font-size: 9px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 3px;
  line-height: 1.4;
  margin-bottom: 4px;
  max-width: 100%;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`

const MiniTitle = styled.div`
  font-size: 11px;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.gray[800]};
  line-height: 1.3;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin-bottom: 2px;
`

const MiniAuthor = styled.div`
  font-size: 10px;
  color: ${({ theme }) => theme.colors.gray[400]};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`

const NovelPanelWrap = styled.div`
  position: relative;
`

const NovelArrow = styled.button<{ $side: 'left' | 'right'; $visible: boolean }>`
  position: absolute;
  top: 50px;
  ${({ $side }) => $side === 'right' ? 'right: -10px;' : 'left: -10px;'}
  z-index: 2;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  border: 1px solid ${({ theme }) => theme.colors.gray[200]};
  background: white;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: ${({ theme }) => theme.colors.navy};
  opacity: ${({ $visible }) => $visible ? 1 : 0};
  pointer-events: ${({ $visible }) => $visible ? 'auto' : 'none'};
`

/* ── Suivi des flux EDI ── */
const EdiStatsGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  margin-bottom: 12px;
`

const EdiStatItem = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`

const EdiStatIcon = styled.div<{ $bg: string; $color: string }>`
  width: 32px;
  height: 32px;
  border-radius: 6px;
  background: ${({ $bg }) => $bg};
  color: ${({ $color }) => $color};
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 16px;
  line-height: 1;
`

const EdiStatNum = styled.div`
  font-size: 20px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.gray[800]};
  line-height: 1.1;
`

const EdiStatLabel = styled.div`
  font-size: 11px;
  color: ${({ theme }) => theme.colors.gray[600]};
  line-height: 1.3;
`

const EdiMetricsRow = styled.div`
  display: flex;
  gap: 20px;
  padding: 10px 0;
  border-top: 1px solid ${({ theme }) => theme.colors.gray[100]};
  border-bottom: 1px solid ${({ theme }) => theme.colors.gray[100]};
  margin-bottom: 12px;
  flex-wrap: wrap;
`

const EdiMetricLabel = styled.span`
  font-size: 11px;
  color: ${({ theme }) => theme.colors.gray[600]};
`

const EdiMetricValue = styled.span`
  font-size: 12px;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.gray[800]};
  margin-left: 4px;
`

const EdiLink = styled.button`
  background: none;
  border: none;
  padding: 0;
  font-size: 13px;
  font-weight: 500;
  color: ${({ theme }) => theme.colors.success};
  cursor: pointer;
  &:hover { text-decoration: underline; }
`

const ReminderCard = styled.div`
  background: ${({ theme }) => theme.colors.accentLight};
  border: 1px solid rgba(212,168,67,.35);
  border-radius: ${({ theme }) => theme.radii.md};
  padding: 14px 16px;
  display: flex;
  align-items: center;
  gap: 12px;
`

const ReminderIcon = styled.span`
  font-size: 20px;
  flex-shrink: 0;
`

const ReminderText = styled.div`
  flex: 1;

  strong {
    font-size: 13px;
    font-weight: 600;
    color: ${({ theme }) => theme.colors.navy};
    display: block;
  }

  p {
    font-size: 11px;
    color: ${({ theme }) => theme.colors.gray[400]};
    margin: 2px 0 0;
  }
`

const ReminderBtn = styled.button`
  background: ${({ theme }) => theme.colors.navy};
  color: ${({ theme }) => theme.colors.white};
  border: none;
  border-radius: ${({ theme }) => theme.radii.md};
  padding: 7px 14px;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  white-space: nowrap;
  flex-shrink: 0;
  transition: background 0.15s;

  &:hover { background: ${({ theme }) => theme.colors.primaryHover ?? theme.colors.navy}; }
`

/* ── Quick actions (top fixed bar) ── */
const TopSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 33px;
`

const ShortcutsLabel = styled.h2`
  font-size: 15px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.gray[800]};
  margin: 0;
`

const QuickActionsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;

  ${mq.belowMd} {
    grid-template-columns: repeat(2, 1fr);
  }
`

const QuickActionCard = styled(Link)`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  background: white;
  border: 1.5px solid ${({ theme }) => theme.colors.gray[200]};
  border-radius: 10px;
  text-decoration: none;
  color: inherit;
  transition: border-color 0.15s, box-shadow 0.15s, transform 0.12s;

  &:hover {
    border-color: ${({ theme }) => theme.colors.navy};
    box-shadow: 0 2px 10px rgba(35, 47, 62, 0.1);
    transform: translateY(-1px);
  }

  ${mq.belowMd} {
    padding: 12px 14px;
    gap: 10px;
  }
`

const QuickActionIconWrap = styled.div`
  width: 38px;
  height: 38px;
  border-radius: 9px;
  background: ${({ theme }) => theme.colors.accentLight};
  color: ${({ theme }) => theme.colors.navy};
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
`

const QuickActionLabel = styled.span`
  flex: 1;
  font-size: 13px;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.navy};
  line-height: 1.3;
`

const QuickActionChevron = styled.div`
  color: ${({ theme }) => theme.colors.gray[400]};
  flex-shrink: 0;
  display: flex;
  align-items: center;
`

/* ── Section reorder controls ── */
const SectionWrap = styled.div`
  position: relative;
`

const SectionControls = styled.div`
  position: absolute;
  top: -28px;
  right: 0;
  display: flex;
  gap: 2px;
  opacity: 0;
  transition: opacity .2s;

  ${SectionWrap}:hover & {
    opacity: 1;
  }
`

const SectionArrowBtn = styled.button<{ $disabled?: boolean }>`
  width: 24px;
  height: 24px;
  border: 1px solid ${({ theme }) => theme.colors.gray[200]};
  background: white;
  border-radius: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: ${({ $disabled }) => $disabled ? 'default' : 'pointer'};
  color: ${({ $disabled, theme }) => $disabled ? theme.colors.gray[200] : theme.colors.gray[600]};
  padding: 0;
  flex-shrink: 0;
  &:hover:not([disabled]) {
    border-color: ${({ theme }) => theme.colors.gray[400]};
    color: ${({ theme }) => theme.colors.gray[800]};
  }
`


const MiniPrice = styled.div`
  font-size: 11px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.accentDark};
  margin-top: 3px;
`

/* ── KPI trend helper ── */
function compareModeShort(mode: CompareMode): string {
  if (mode === 'previous') return 'période préc.'
  if (mode === 'year-ago') return 'N-1'
  return 'période perso.'
}

function KpiTrendLine({
  current,
  compare,
  mode,
  invert = false,
}: {
  current: number
  compare: number
  mode: CompareMode
  invert?: boolean
}) {
  if (compare === 0 || mode === 'none') return null
  const raw       = ((current - compare) / compare) * 100
  const increased = raw >= 0
  const up        = invert ? !increased : increased
  const pct       = Math.round(Math.abs(raw))
  return (
    <KPITrend $up={up}>
      {increased ? `▲ +${pct}%` : `▼ -${pct}%`} vs {compareModeShort(mode)}
    </KPITrend>
  )
}

type ActionCardDef = {
  icon: React.ReactNode
  iconBg: string
  iconColor: string
  count: React.ReactNode
  label: string
  deadline?: string
  route?: string
  empty?: boolean
}

type KpiCardDef = {
  icon: React.ReactNode
  iconBg: string
  iconColor: string
  label: string
  tooltip?: string
  value: React.ReactNode
  trend?: React.ReactNode
  link?: React.ReactNode
}

/* ── Component ── */
export function HomePage() {
  const { user } = useAuth()
  const { totalItems: cartCount } = useCart()
  const { userOrders } = useOrders()
  const { messages: ediMessages } = useEDI()
  const ediCounts = getFluxCounts(ediMessages)
  const navigate = useNavigate()
  const novelRef = useRef<HTMLDivElement>(null)
  const [canNovRight, setCanNovRight] = useState(true)

  const [customizerOpen, setCustomizerOpen] = useState(false)
  const [exportDropdownOpen, setExportDropdownOpen] = useState(false)
  const [kpiDetailsOpen, setKpiDetailsOpen] = useState(false)
  const [expandedKpiOrderId, setExpandedKpiOrderId] = useState<string | null>(null)
  const dashConfig = useDashboardConfig()
  const cardDragRef = useRef<{ zone: DashboardZone; id: string } | null>(null)
  const [cardDrag, setCardDrag] = useState<{ zone: DashboardZone; id: string } | null>(null)
  const [cardDrop, setCardDrop] = useState<{ zone: DashboardZone; id: string } | null>(null)

  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Bonjour' : hour < 18 ? 'Bon après-midi' : 'Bonsoir'

  const dateLabel = 'Aujourd\'hui'
  const dateValue = now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  const dashboardRemiseRates = useMemo(
    () => Object.fromEntries(
      Object.entries(user?.remisesParUnivers ?? {}).map(([universe, rate]) => [universe, Number(rate) / 100]),
    ),
    [user?.remisesParUnivers],
  )
  const extraDashboardOrders = useMemo(
    () => userOrders.flatMap(order => orderToDashboardOrders(order, dashboardRemiseRates)),
    [dashboardRemiseRates, userOrders],
  )
  const periodFilter = usePeriodFilter(extraDashboardOrders)

  const kpi        = useMemo(() => computeKPIs(periodFilter.orders),        [periodFilter.orders])
  const kpiDetails = useMemo(
    () => summarizeDashboardOrders(periodFilter.orders),
    [periodFilter.orders],
  )
  const compareKpi = useMemo(
    () => periodFilter.compareOrders.length > 0 ? computeKPIs(periodFilter.compareOrders) : null,
    [periodFilter.compareOrders],
  )

  const mainChartData = useMemo(
    () => computeChartData(periodFilter.orders, periodFilter.period.start, periodFilter.period.end),
    [periodFilter.orders, periodFilter.period.start, periodFilter.period.end],
  )
  const compareChartData = useMemo(
    () => periodFilter.comparePeriod
      ? computeChartData(periodFilter.compareOrders, periodFilter.comparePeriod.start, periodFilter.comparePeriod.end)
      : null,
    [periodFilter.compareOrders, periodFilter.comparePeriod],
  )

  const donutData = useMemo(
    () => computeDonutData(periodFilter.orders),
    [periodFilter.orders],
  )
  const compareDonutData = useMemo(
    () => periodFilter.compareOrders.length > 0 ? computeDonutData(periodFilter.compareOrders) : null,
    [periodFilter.compareOrders],
  )

  const topPublishers = useMemo(
    () => computeTopPublishers(periodFilter.orders),
    [periodFilter.orders],
  )

  const otherPublishers = useMemo(() => {
    const activeOrders = periodFilter.orders.filter(order => !order.cancelled)
    const displayedTotal = topPublishers.reduce((sum, publisher) => sum + publisher.montant, 0)
    const montant = Math.round((kpi.montantTotal - displayedTotal) * 100) / 100
    const count = new Set(activeOrders.map(order => order.publisher)).size - topPublishers.length

    return montant > 0
      ? { count, montant, pct: Math.round((montant / kpi.montantTotal) * 100) }
      : null
  }, [kpi.montantTotal, periodFilter.orders, topPublishers])

  const nbEnvoyees  = kpi.nbActive
  const nbAnnulees  = kpi.nbCancelled
  const cmpEnvoyees = compareKpi ? compareKpi.nbActive    : null
  const cmpAnnulees = compareKpi ? compareKpi.nbCancelled : null

  /* Raccourci / → focus champ de recherche du header */
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== '/') return
      const active = document.activeElement
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) return
      e.preventDefault()
      const headerInput = document.getElementById('header-search-input') as HTMLInputElement | null
      headerInput?.focus()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  function updateNovArrows() {
    const el = novelRef.current
    if (!el) return
    setCanNovRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 4)
  }

  useEffect(() => {
    const el = novelRef.current
    if (!el) return
    updateNovArrows()
    el.addEventListener('scroll', updateNovArrows)
    return () => el.removeEventListener('scroll', updateNovArrows)
  }, [])

  useEffect(() => {
    if (!exportDropdownOpen) return
    const close = () => setExportDropdownOpen(false)
    document.addEventListener('click', close)
    return () => document.removeEventListener('click', close)
  }, [exportDropdownOpen])

  function handleDragStart(zone: DashboardZone, id: string) {
    cardDragRef.current = { zone, id }
    setCardDrag({ zone, id })
  }

  function handleDragOver(e: React.DragEvent, zone: DashboardZone, id: string) {
    e.preventDefault()
    if (cardDragRef.current?.zone === zone) setCardDrop({ zone, id })
  }

  function handleDrop(zone: DashboardZone, toId: string) {
    const drag = cardDragRef.current
    if (!drag || drag.zone !== zone) return
    if (drag.id !== toId) {
      const items = dashConfig.config[zone]
      const fromIdx = items.findIndex(i => i.id === drag.id)
      const toIdx   = items.findIndex(i => i.id === toId)
      if (fromIdx !== -1 && toIdx !== -1) dashConfig.reorder(zone, fromIdx, toIdx)
    }
    cardDragRef.current = null
    setCardDrag(null)
    setCardDrop(null)
  }

  function handleDragEnd() {
    cardDragRef.current = null
    setCardDrag(null)
    setCardDrop(null)
  }

  function scrollNovBy(delta: number) {
    novelRef.current?.scrollBy({ left: delta, behavior: 'smooth' })
    setTimeout(updateNovArrows, 50)
  }

  const actionCardDefs: Record<string, ActionCardDef> = {
    'action-offices': {
      icon: '📦',
      iconBg: theme.colors.successLight, iconColor: theme.colors.success,
      count: 1,
      label: 'office à valider',
      deadline: 'Limite : 13 mai 2027',
      route: '/offices',
    },
    'action-panier': {
      icon: '🛒',
      iconBg: cartCount === 0 ? '#F3F4F6' : theme.colors.warningLight,
      iconColor: cartCount === 0 ? '#9CA3AF' : theme.colors.warning,
      count: cartCount,
      label: cartCount === 0 ? 'Panier vide' : cartCount <= 1 ? 'Ouvrage dans le panier' : 'Ouvrages dans le panier',
      route: '/panier',
      empty: cartCount === 0,
    },
    'action-commandes': {
      icon: '📋',
      iconBg: theme.colors.warningLight, iconColor: theme.colors.warning,
      count: ediCounts.orders, label: ediCounts.orders <= 1 ? 'commande à vérifier' : 'commandes à vérifier',
      route: '/edi?filter=ORDRSP#historique',
    },
    'action-edi-error': {
      icon: '⚠️',
      iconBg: theme.colors.errorLight, iconColor: theme.colors.error,
      count: ediCounts.errors, label: ediCounts.errors <= 1 ? 'erreur EDI à traiter' : 'erreurs EDI à traiter',
      route: '/edi#flux-en-cours',
    },
    'action-expeditions': {
      icon: '🚚',
      iconBg: '#EFF6FF', iconColor: '#2563EB',
      count: 3,
      label: 'expéditions en retard',
      route: '/edi?filter=DESADV#historique',
    },
  }

  const totalActionCount = dashConfig.config.actionCards
    .filter(c => c.visible)
    .reduce((sum, c) => {
      const def = actionCardDefs[c.id]
      if (!def || def.empty) return sum
      return sum + (typeof def.count === 'number' ? def.count : 0)
    }, 0)

  const kpiCardDefs: Record<string, KpiCardDef> = {
    'kpi-commandes': {
      icon: '🛒',
      iconBg: theme.colors.successLight, iconColor: theme.colors.success,
      label: 'Commandes passées',
      value: kpi.nbActive,
      trend: compareKpi
        ? <KpiTrendLine current={kpi.nbActive} compare={compareKpi.nbActive} mode={periodFilter.compareMode} />
        : undefined,
      link: <KPILink onClick={() => setKpiDetailsOpen(true)}>Voir les commandes →</KPILink>,
    },
    'kpi-montant': {
      icon: '€',
      iconBg: theme.colors.successLight, iconColor: theme.colors.success,
      label: 'Montant total net commandé (TTC)',
      tooltip: 'Montant net TTC des commandes confirmées : les remises sont déjà déduites et les annulations exclues.',
      value: fmtEur(kpi.montantTotal),
      trend: compareKpi
        ? <KpiTrendLine current={kpi.montantTotal} compare={compareKpi.montantTotal} mode={periodFilter.compareMode} />
        : undefined,
      link: <KPILink onClick={() => setKpiDetailsOpen(true)}>Voir les commandes →</KPILink>,
    },
    'kpi-exemplaires': {
      icon: '📦',
      iconBg: theme.colors.successLight, iconColor: theme.colors.success,
      label: 'Exemplaires commandés',
      value: kpi.nbExemplaires.toLocaleString('fr-FR'),
      trend: compareKpi
        ? <KpiTrendLine current={kpi.nbExemplaires} compare={compareKpi.nbExemplaires} mode={periodFilter.compareMode} />
        : undefined,
      link: <KPILink onClick={() => setKpiDetailsOpen(true)}>Voir les commandes →</KPILink>,
    },
    'kpi-panier-moyen': {
      icon: '📊',
      iconBg: '#EDE9FE', iconColor: '#7C3AED',
      label: 'Panier moyen net TTC (hors annulées)',
      tooltip: 'Montant total net TTC des commandes confirmées, divisé par leur nombre. Les remises sont déjà déduites.',
      value: fmtEur(kpi.panierMoyen),
      trend: compareKpi
        ? <KpiTrendLine current={kpi.panierMoyen} compare={compareKpi.panierMoyen} mode={periodFilter.compareMode} />
        : undefined,
      link: <KPILink onClick={() => setKpiDetailsOpen(true)}>Voir les commandes →</KPILink>,
    },
    'kpi-delai': {
      icon: '⏱',
      iconBg: theme.colors.warningLight, iconColor: theme.colors.warning,
      label: 'Délai moyen de livraison',
      value: `${kpi.delaiMoyen.toFixed(1).replace('.', ',')} j`,
      trend: compareKpi
        ? <KpiTrendLine current={kpi.delaiMoyen} compare={compareKpi.delaiMoyen} mode={periodFilter.compareMode} invert />
        : undefined,
    },
    'kpi-rupture': {
      icon: '✕',
      iconBg: theme.colors.errorLight, iconColor: theme.colors.error,
      label: 'Taux d’annulation',
      tooltip: 'Pourcentage de commandes annulées sur la période.',
      value: `${(kpi.tauxAnnulation * 100).toFixed(1).replace('.', ',')} %`,
      trend: compareKpi
        ? <KpiTrendLine current={kpi.tauxAnnulation} compare={compareKpi.tauxAnnulation} mode={periodFilter.compareMode} invert />
        : undefined,
    },
    'kpi-references': {
      icon: '📚',
      iconBg: '#EFF6FF', iconColor: '#2563EB',
      label: 'Références distinctes commandées',
      value: kpi.nbReferences.toLocaleString('fr-FR'),
      trend: compareKpi
        ? <KpiTrendLine current={kpi.nbReferences} compare={compareKpi.nbReferences} mode={periodFilter.compareMode} />
        : undefined,
    },
  }

  return (
    <Page>
      <Content>

        {/* 1 : Greeting + raccourcis groupés */}
        <TopSection>
          <GreetingRow>
            <div>
              <GreetingTitle>
                {greeting} {user?.nomLibrairie ?? 'Librairie'} 👋
              </GreetingTitle>
              <GreetingSub>
                Votre activité du mois de{' '}
                {now.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}
              </GreetingSub>
            </div>
            <DateBlock>
              <DateText>
                <DateLabel>{dateLabel}</DateLabel>
                <DateValue>{dateValue}</DateValue>
              </DateText>
            </DateBlock>
          </GreetingRow>

          <ShortcutsLabel>Raccourcis</ShortcutsLabel>
          <QuickActionsGrid>
            {([
              { icon: <IconUpcoming />,    label: 'À paraître',                    to: '/a-paraitre' },
              { icon: <IconNewTag />,      label: 'Nouveautés du mois',             to: '/nouveautes' },
              { icon: <IconTrophy />,      label: 'Top ventes',                     to: '/top-ventes' },
              { icon: <IconChecklist />,   label: 'Sélections',                     to: '/selections' },
              { icon: <IconSync />,        label: 'Offices',                        to: '/offices'    },
              { icon: <IconCart />,        label: 'Panier',                         to: '/panier'     },
              { icon: <IconMonitorList />, label: 'Historique commandes/retours',   to: '/historique' },
              { icon: <IconBarChart />,    label: 'Facturation',                    to: '/facturation'},
            ]).map(({ icon, label, to }) => (
              <QuickActionCard key={to} to={to}>
                <QuickActionIconWrap>{icon}</QuickActionIconWrap>
                <QuickActionLabel>{label}</QuickActionLabel>
                <QuickActionChevron><IconChevron dir="right" /></QuickActionChevron>
              </QuickActionCard>
            ))}
          </QuickActionsGrid>
        </TopSection>

        {/* 2-5 : Sections réordonnables */}
        {dashConfig.config.sectionOrder.map((sectionId, sectionIdx) => {
          const isFirst = sectionIdx === 0
          const isLast  = sectionIdx === dashConfig.config.sectionOrder.length - 1

          const sectionControls = (
            <SectionControls>
              <SectionArrowBtn
                type="button"
                title="Remonter"
                aria-label="Remonter cette section"
                $disabled={isFirst}
                disabled={isFirst}
                onClick={() => dashConfig.reorderSection(sectionId, 'up')}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="18 15 12 9 6 15" />
                </svg>
              </SectionArrowBtn>
              <SectionArrowBtn
                type="button"
                title="Descendre"
                aria-label="Descendre cette section"
                $disabled={isLast}
                disabled={isLast}
                onClick={() => dashConfig.reorderSection(sectionId, 'down')}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                  strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </SectionArrowBtn>
            </SectionControls>
          )

          if (sectionId === 'actions') {
            const visibleActionCards = dashConfig.config.actionCards
              .filter(c => c.visible)
              .filter(c => {
                const def = actionCardDefs[c.id]
                if (!def) return false
                return typeof def.count === 'number' ? def.count > 0 : true
              })
            if (visibleActionCards.length === 0) return null
            return (
        <SectionWrap key="actions">
          {sectionControls}
        <ActionsBox id="tour-actions" aria-label="Actions en attente">
          <ActionsHeader>
            <ActionsLeft>
              <ActionsTitleRow>
                <ActionsTitle>Actions en attente</ActionsTitle>
                <ActionsBadge>{totalActionCount}</ActionsBadge>
              </ActionsTitleRow>
              <ActionsSubtitle>Éléments nécessitant votre attention</ActionsSubtitle>
            </ActionsLeft>
            <PanelExportBtn
                      aria-label="Exporter ces données en CSV"
              onClick={() => exportActionsCSV(
                dashConfig.config.actionCards
                  .filter(c => c.visible)
                  .map(c => actionCardDefs[c.id])
                  .filter((d): d is NonNullable<typeof d> => !!d && !d.empty)
                  .map(d => ({ label: d.label, count: Number(d.count) || 0, deadline: d.deadline }))
              )}
            >
              <IconDownload />
            </PanelExportBtn>
          </ActionsHeader>
          <ActionsGrid>
            {visibleActionCards
              .map(c => {
                const def = actionCardDefs[c.id]
                if (!def) return null
                return (
                  <ActionCardWrap
                    key={c.id}
                    draggable
                    onDragStart={() => handleDragStart('actionCards', c.id)}
                    onDragOver={e => handleDragOver(e, 'actionCards', c.id)}
                    onDrop={() => handleDrop('actionCards', c.id)}
                    onDragEnd={handleDragEnd}
                  >
                    <CardDragHandle title="Déplacer" aria-hidden="true">
                      <IconGrip />
                    </CardDragHandle>
                    <ActionCard
                      $empty={def.empty}
                      $dragging={cardDrag?.id === c.id}
                      $dropTarget={cardDrop?.id === c.id}
                      onClick={!def.empty && def.route ? () => navigate(def.route!) : undefined}
                    >
                      <ActionIconWrap $bg={def.iconBg} $color={def.iconColor}>
                        {def.icon}
                      </ActionIconWrap>
                      <ActionBody>
                        <ActionCount>{def.count}</ActionCount>
                        <ActionLabel>{def.label}</ActionLabel>
                        {def.deadline && <ActionDeadline>{def.deadline}</ActionDeadline>}
                      </ActionBody>
                      {!def.empty && def.route && <ActionArrow>→</ActionArrow>}
                    </ActionCard>
                  </ActionCardWrap>
                )
              })
            }
          </ActionsGrid>
        </ActionsBox>
        </SectionWrap>
            )
          }

          if (sectionId === 'kpi') return (
        <SectionWrap key="kpi">
          {sectionControls}
        <BilanSection id="tour-dashboard" aria-label="Tableau de bord">
          <BilanHeader>
            <BilanTitleRow>
              <BilanTitle>Tableau de bord</BilanTitle>
              <CustomizeBtn type="button" style={{ marginTop: '5px', color: theme.colors.navy, borderColor: theme.colors.navy }} onClick={() => setCustomizerOpen(true)}>
                <IconLayout /> Personnaliser
              </CustomizeBtn>
            </BilanTitleRow>
            <DashboardControls>
              <ControlsLeft>
                <PeriodSelector
                  preset={periodFilter.preset}
                  setPreset={periodFilter.setPreset}
                  period={periodFilter.period}
                  compareMode={periodFilter.compareMode}
                  comparePeriod={periodFilter.comparePeriod}
                />
                <ComparaisonToggle
                  compareMode={periodFilter.compareMode}
                  setCompareMode={periodFilter.setCompareMode}
                  comparePeriod={periodFilter.comparePeriod}
                  customCompareStart={periodFilter.customCompareStart}
                  setCustomCompareStart={periodFilter.setCustomCompareStart}
                  customCompareEnd={periodFilter.customCompareEnd}
                  setCustomCompareEnd={periodFilter.setCustomCompareEnd}
                />
                <ResetLink
                  type="button"
                  $visible={!periodFilter.isDefault}
                  onClick={periodFilter.resetToDefault}
                >
                  <IconReset /> Réinitialiser
                </ResetLink>
              </ControlsLeft>
              <CustomizeBtn type="button" onClick={() =>
                exportDashboardExcel(
                  kpi,
                  periodFilter.orders,
                  periodFilter.period,
                  periodFilter.preset,
                  periodFilter.comparePeriod
                    ? {
                        orders: periodFilter.compareOrders,
                        period: periodFilter.comparePeriod,
                        label: periodFilter.compareMode === 'year-ago' ? 'N-1' : 'Période comparée',
                      }
                    : undefined,
                )
              }>
                <IconDownload /> Exporter Excel
              </CustomizeBtn>
            </DashboardControls>
            {periodFilter.preset === 'custom' && (
              <DashboardCustomRow>
                <DatePicker
                  value={periodFilter.customStart}
                  onChange={periodFilter.setCustomStart}
                  max={periodFilter.customEnd || new Date().toISOString().slice(0, 10)}
                  placeholder="Début"
                />
                <DashCustomSep>→</DashCustomSep>
                <DatePicker
                  value={periodFilter.customEnd}
                  onChange={periodFilter.setCustomEnd}
                  min={periodFilter.customStart}
                  max={new Date().toISOString().slice(0, 10)}
                  placeholder="Fin"
                />
                {periodFilter.compareMode !== 'none' && periodFilter.comparePeriod && (
                  <>
                    <DashCompareSep>·</DashCompareSep>
                    <DashCompareText>vs {rangeLabel(periodFilter.comparePeriod)}</DashCompareText>
                  </>
                )}
              </DashboardCustomRow>
            )}
          </BilanHeader>
          <KPIExportBar>
            <BtnTooltipWrap>
              <PanelExportBtn
                      aria-label="Exporter ces données en CSV"
                onClick={() => exportKPIOnlyCSV(kpi, periodFilter.period, periodFilter.preset)}
              >
                <IconDownload />
              </PanelExportBtn>
              <BtnTooltip>Télécharger uniquement les KPIs</BtnTooltip>
            </BtnTooltipWrap>
          </KPIExportBar>
          <KPIGrid>
            {dashConfig.config.kpiCards
              .filter(c => c.visible)
              .map(c => {
                const def = kpiCardDefs[c.id]
                if (!def) return null
                return (
                  <KPICard
                    key={c.id}
                    $dragging={cardDrag?.id === c.id}
                    $dropTarget={cardDrop?.id === c.id}
                    draggable
                    onDragStart={() => handleDragStart('kpiCards', c.id)}
                    onDragOver={e => handleDragOver(e, 'kpiCards', c.id)}
                    onDrop={() => handleDrop('kpiCards', c.id)}
                    onDragEnd={handleDragEnd}
                  >
                    <CardDragHandle title="Déplacer" aria-hidden="true">
                      <IconGrip />
                    </CardDragHandle>
                    <KPITop>
                      <KPIIconWrap $bg={def.iconBg} $color={def.iconColor}>
                        {def.icon}
                      </KPIIconWrap>
                      <KPILabel>
                        {def.label}
                        {def.tooltip && <TooltipInfo text={def.tooltip} />}
                      </KPILabel>
                    </KPITop>
                    <KPIValue>{def.value}</KPIValue>
                    {def.trend}
                    {def.link}
                  </KPICard>
                )
              })
            }
          </KPIGrid>
          {kpiDetailsOpen && (
            <KPIDetailPanel aria-labelledby="kpi-details-title">
              <KPIDetailHeader>
                <div>
                  <KPIDetailTitle id="kpi-details-title">Détail des commandes de la période</KPIDetailTitle>
                  <KPIDetailSubtitle>
                    {rangeLabel(periodFilter.period)} · ces lignes correspondent exactement aux indicateurs affichés ci-dessus.
                  </KPIDetailSubtitle>
                </div>
                <KPIDetailClose type="button" onClick={() => setKpiDetailsOpen(false)} aria-label="Fermer le détail des commandes">
                  Fermer
                </KPIDetailClose>
              </KPIDetailHeader>
              <KPIDetailTotals>
                <span><strong>{kpi.nbActive}</strong> commande{kpi.nbActive > 1 ? 's' : ''} confirmée{kpi.nbActive > 1 ? 's' : ''}</span>
                {kpi.nbCancelled > 0 && <span><strong>{kpi.nbCancelled}</strong> annulée{kpi.nbCancelled > 1 ? 's' : ''} · hors montant total</span>}
                <span>Montant confirmé : <strong>{fmtEur(kpi.montantTotal)}</strong></span>
              </KPIDetailTotals>
              <KPIDetailList aria-label="Commandes prises en compte dans les indicateurs">
                {kpiDetails.map(order => {
                  const isExpanded = expandedKpiOrderId === order.orderId
                  return (
                    <React.Fragment key={order.orderId}>
                      <KPIDetailRow $cancelled={order.cancelled}>
                        <KPIDetailCell>
                          <span>Date</span>
                          <strong>{new Date(`${order.date}T12:00:00`).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}</strong>
                        </KPIDetailCell>
                        <KPIDetailCell>
                          <span>Éditeur · univers</span>
                          <strong>{order.publishers.join(', ')} · {order.universes.join(', ')}</strong>
                        </KPIDetailCell>
                        <KPIDetailCell>
                          <span>Exemplaires</span>
                          <strong>{order.nbExemplaires}</strong>
                        </KPIDetailCell>
                        <KPIDetailCell>
                          <span>Montant total net TTC</span>
                          <strong>{fmtEur(order.montantTTC)}</strong>
                        </KPIDetailCell>
                        <KPIDetailCell>
                          <span>Statut</span>
                          <strong>{order.cancelled ? 'Annulée' : 'Confirmée'}</strong>
                        </KPIDetailCell>
                        <KPIDetailExpand
                          type="button"
                          aria-expanded={isExpanded}
                          aria-controls={`kpi-order-${order.orderId}`}
                          aria-label={`${isExpanded ? 'Masquer' : 'Afficher'} les titres de la commande du ${new Date(`${order.date}T12:00:00`).toLocaleDateString('fr-FR')}`}
                          onClick={() => setExpandedKpiOrderId(isExpanded ? null : order.orderId)}
                        >
                          <IconDetailChevron open={isExpanded} />
                        </KPIDetailExpand>
                      </KPIDetailRow>
                      {isExpanded && (
                        <KPIDetailItems id={`kpi-order-${order.orderId}`} aria-label={`Titres de la commande du ${new Date(`${order.date}T12:00:00`).toLocaleDateString('fr-FR')}`}>
                          <KPIDetailItemsTitle>{order.items.length} titre{order.items.length > 1 ? 's' : ''} commandé{order.items.length > 1 ? 's' : ''}</KPIDetailItemsTitle>
                          {order.items.map(item => (
                            <KPIDetailItemRow key={`${item.isbn}-${item.title}`}>
                              <KPIDetailItemTitle>
                                {item.title}
                                <span>ISBN {item.isbn}</span>
                              </KPIDetailItemTitle>
                              <KPIDetailItemValue>
                                <span>Éditeur</span>
                                <strong>{item.publisher}</strong>
                              </KPIDetailItemValue>
                              <KPIDetailItemValue>
                                <span>Qté</span>
                                <strong>{item.quantity}</strong>
                              </KPIDetailItemValue>
                              <KPIDetailItemValue>
                                <span>Prix unitaire TTC avant remise</span>
                                <strong>{fmtEur(item.unitPriceTTC)}</strong>
                              </KPIDetailItemValue>
                              <KPIDetailItemValue>
                                <span>Total ligne TTC après remise</span>
                                <strong>{fmtEur(item.montantTTC)}</strong>
                                {item.discountRate && item.discountRate > 0 && (
                                  <KPIDetailDiscount>
                                    Remise {Math.round(item.discountRate * 100)} %
                                  </KPIDetailDiscount>
                                )}
                              </KPIDetailItemValue>
                            </KPIDetailItemRow>
                          ))}
                        </KPIDetailItems>
                      )}
                    </React.Fragment>
                  )
                })}
              </KPIDetailList>
              <KPIDetailFooter>
                <span>Total des commandes confirmées</span>
                <strong>{fmtEur(kpi.montantTotal)}</strong>
              </KPIDetailFooter>
            </KPIDetailPanel>
          )}
        </BilanSection>
        </SectionWrap>
          )

          if (sectionId === 'mainPanels') return (
        <SectionWrap key="mainPanels">
          {sectionControls}
          <SectionLabel>Analyse détaillée</SectionLabel>
        <AnalysisPanelsGrid>
          {dashConfig.config.mainPanels
            .filter(c => c.visible)
            .map(c => {
              if (c.id === 'panel-evolution') return (
                <PanelCard
                  key={c.id}
                  $fullWidth
                  $dragging={cardDrag?.id === c.id}
                  $dropTarget={cardDrop?.id === c.id}
                  draggable
                  onDragStart={() => handleDragStart('mainPanels', c.id)}
                  onDragOver={e => handleDragOver(e, 'mainPanels', c.id)}
                  onDrop={() => handleDrop('mainPanels', c.id)}
                  onDragEnd={handleDragEnd}
                >
                  <CardDragHandle title="Déplacer" aria-hidden="true">
                    <IconGrip />
                  </CardDragHandle>
                  <PanelHeader>
                    <PanelTitle>📈 Évolution des commandes</PanelTitle>
                    <PanelExportBtn
                      aria-label="Exporter ces données en CSV"

                      onClick={() => exportEvolutionCSV(mainChartData, periodFilter.period)}
                    >
                      <IconDownload />
                    </PanelExportBtn>
                  </PanelHeader>
                  {compareChartData && (
                    <ChartLegend>
                      <ChartLegendItem>
                        <ChartLegendLine $color={theme.colors.success} />
                        Période sélectionnée
                      </ChartLegendItem>
                      <ChartLegendItem>
                        <ChartLegendLine $color={theme.colors.accent} $dashed />
                        Même période {compareModeShort(periodFilter.compareMode)}
                      </ChartLegendItem>
                    </ChartLegend>
                  )}
                  <ChartExplanation>
                    La courbe indique le cumul des commandes confirmées depuis le début de la période. Les annulations sont comptées à part et ne font pas monter la courbe.
                  </ChartExplanation>
                  <ChartInner>
                    <ChartSvgWrap>
                      <ChartEvolution main={mainChartData} compare={compareChartData} />
                    </ChartSvgWrap>
                    <ChartStatsList>
                      <ChartStatRow>
                        <ChartStatLabel>Commandes envoyées</ChartStatLabel>
                        <ChartStatValueRow>
                          <ChartStatIcon $bg={theme.colors.successLight} $color={theme.colors.success}>↑</ChartStatIcon>
                          <ChartStatNum>{nbEnvoyees}</ChartStatNum>
                          {cmpEnvoyees !== null && (
                            <ChartStatDelta $up={nbEnvoyees >= cmpEnvoyees}>
                              {nbEnvoyees >= cmpEnvoyees ? '▲' : '▼'}
                              {cmpEnvoyees > 0
                                ? ` ${Math.abs(Math.round(((nbEnvoyees - cmpEnvoyees) / cmpEnvoyees) * 100))}%`
                                : ''}
                            </ChartStatDelta>
                          )}
                        </ChartStatValueRow>
                      </ChartStatRow>
                      <ChartStatRow>
                        <ChartStatLabel>Commandes annulées</ChartStatLabel>
                        <ChartStatValueRow>
                          <ChartStatIcon $bg={theme.colors.errorLight} $color={theme.colors.error}>✕</ChartStatIcon>
                          <ChartStatNum>{nbAnnulees}</ChartStatNum>
                          {cmpAnnulees !== null && (
                            <ChartStatDelta $up={nbAnnulees <= cmpAnnulees}>
                              {nbAnnulees <= cmpAnnulees ? '▼' : '▲'}
                              {cmpAnnulees > 0
                                ? ` ${Math.abs(Math.round(((nbAnnulees - cmpAnnulees) / cmpAnnulees) * 100))}%`
                                : ''}
                            </ChartStatDelta>
                          )}
                        </ChartStatValueRow>
                      </ChartStatRow>
                      <ChartStatRow>
                        <ChartStatLabel>Taux d'annulation</ChartStatLabel>
                        <ChartStatValueRow>
                          <ChartStatIcon $bg={theme.colors.errorLight} $color={theme.colors.error}>%</ChartStatIcon>
                          <ChartStatNum>{(kpi.tauxAnnulation * 100).toFixed(1).replace('.', ',')} %</ChartStatNum>
                          {compareKpi && (
                            <ChartStatDelta $up={kpi.tauxAnnulation <= compareKpi.tauxAnnulation}>
                              {kpi.tauxAnnulation <= compareKpi.tauxAnnulation ? '▼' : '▲'}
                              {' '}{Math.abs(Math.round((kpi.tauxAnnulation - compareKpi.tauxAnnulation) * 1000) / 10).toFixed(1)} pts
                            </ChartStatDelta>
                          )}
                        </ChartStatValueRow>
                      </ChartStatRow>
                    </ChartStatsList>
                  </ChartInner>
                </PanelCard>
              )
              if (c.id === 'panel-donut') return (
                <PanelCard
                  key={c.id}
                  $dragging={cardDrag?.id === c.id}
                  $dropTarget={cardDrop?.id === c.id}
                  draggable
                  onDragStart={() => handleDragStart('mainPanels', c.id)}
                  onDragOver={e => handleDragOver(e, 'mainPanels', c.id)}
                  onDrop={() => handleDrop('mainPanels', c.id)}
                  onDragEnd={handleDragEnd}
                >
                  <CardDragHandle title="Déplacer" aria-hidden="true">
                    <IconGrip />
                  </CardDragHandle>
                  <PanelHeader>
                    <PanelTitle>🍩 Répartition achats</PanelTitle>
                    <PanelExportBtn
                      aria-label="Exporter ces données en CSV"

                      onClick={() => exportRepartitionCSV(donutData, periodFilter.period)}
                    >
                      <IconDownload />
                    </PanelExportBtn>
                  </PanelHeader>
                  <DonutInner>
                    <ChartDonut main={donutData} compare={compareDonutData} />
                    <DonutLegend>
                      {donutData.map((seg, i) => {
                        const cmpSeg = compareDonutData?.[i]
                        return (
                          <LegendItem key={seg.label}>
                            <LegendDot $color={seg.color} />
                            <LegendLabel>{seg.label}</LegendLabel>
                            <LegendPct>{seg.percent}%</LegendPct>
                            {cmpSeg && (
                              <LegendPctCompare>vs {cmpSeg.percent}%</LegendPctCompare>
                            )}
                          </LegendItem>
                        )
                      })}
                    </DonutLegend>
                  </DonutInner>
                </PanelCard>
              )
              if (c.id === 'panel-editeurs') return (
                <PanelCard
                  key={c.id}
                  $dragging={cardDrag?.id === c.id}
                  $dropTarget={cardDrop?.id === c.id}
                  draggable
                  onDragStart={() => handleDragStart('mainPanels', c.id)}
                  onDragOver={e => handleDragOver(e, 'mainPanels', c.id)}
                  onDrop={() => handleDrop('mainPanels', c.id)}
                  onDragEnd={handleDragEnd}
                >
                  <CardDragHandle title="Déplacer" aria-hidden="true">
                    <IconGrip />
                  </CardDragHandle>
                  <PanelHeader>
                    <PanelTitle>🏅 Top éditeurs</PanelTitle>
                    <PanelExportBtn
                      aria-label="Exporter ces données en CSV"

                      onClick={() => exportTopEditeursCSV(topPublishers, periodFilter.period)}
                    >
                      <IconDownload />
                    </PanelExportBtn>
                  </PanelHeader>
                  <TopEdList>
                    {topPublishers.map(({ name, pct, montant }, i) => (
                      <TopEdRow key={name}>
                        <TopEdRank>{i + 1}</TopEdRank>
                        <TopEdName>{name}</TopEdName>
                        <TopEdPct>{pct}%</TopEdPct>
                        <TopEdAmount>{fmtEur(montant)}</TopEdAmount>
                      </TopEdRow>
                    ))}
                    {otherPublishers && (
                      <TopEdOtherRow>
                        <TopEdRank>—</TopEdRank>
                        <TopEdName>Autres éditeurs ({otherPublishers.count})</TopEdName>
                        <TopEdPct>{otherPublishers.pct}%</TopEdPct>
                        <TopEdAmount>{fmtEur(otherPublishers.montant)}</TopEdAmount>
                      </TopEdOtherRow>
                    )}
                  </TopEdList>
                  <TopEdTotal>
                    <span>
                      Montant net TTC
                      <TooltipInfo text="Montants TTC après remises appliquées." />
                    </span>
                    <strong>{fmtEur(kpi.montantTotal)}</strong>
                  </TopEdTotal>
                </PanelCard>
              )
              return null
            })
          }
        </AnalysisPanelsGrid>
        </SectionWrap>
          )

          if (sectionId === 'bottomPanels') return (
        <SectionWrap key="bottomPanels">
          {sectionControls}
          <SectionLabel>Flux &amp; opérations</SectionLabel>
        <ThreeColRow $count={dashConfig.config.bottomPanels.filter(c => c.visible).length}>
          {dashConfig.config.bottomPanels
            .filter(c => c.visible)
            .map(c => {
              if (c.id === 'panel-edi') return (
                <PanelCard
                  key={c.id}
                  $dragging={cardDrag?.id === c.id}
                  $dropTarget={cardDrop?.id === c.id}
                  draggable
                  onDragStart={() => handleDragStart('bottomPanels', c.id)}
                  onDragOver={e => handleDragOver(e, 'bottomPanels', c.id)}
                  onDrop={() => handleDrop('bottomPanels', c.id)}
                  onDragEnd={handleDragEnd}
                >
                  <CardDragHandle title="Déplacer" aria-hidden="true">
                    <IconGrip />
                  </CardDragHandle>
                  <PanelHeader>
                    <PanelTitle>🔗 Suivi des flux EDI</PanelTitle>
                    <PanelExportBtn
                      aria-label="Exporter ces données en CSV"

                      onClick={() => exportEDICSV(ediCounts)}
                    >
                      <IconDownload />
                    </PanelExportBtn>
                  </PanelHeader>
                  <EdiStatsGrid>
                    <EdiStatItem>
                      <EdiStatIcon $bg={theme.colors.successLight} $color={theme.colors.success}>↑</EdiStatIcon>
                      <div>
                        <EdiStatNum>12</EdiStatNum>
                        <EdiStatLabel>Commandes envoyées</EdiStatLabel>
                      </div>
                    </EdiStatItem>
                    <EdiStatItem>
                      <EdiStatIcon $bg="#EFF6FF" $color="#2563EB">🚚</EdiStatIcon>
                      <div>
                        <EdiStatNum>5</EdiStatNum>
                        <EdiStatLabel>Expéditions en cours</EdiStatLabel>
                      </div>
                    </EdiStatItem>
                    <EdiStatItem>
                      <EdiStatIcon $bg={theme.colors.warningLight} $color={theme.colors.warning}>📄</EdiStatIcon>
                      <div>
                        <EdiStatNum>3</EdiStatNum>
                        <EdiStatLabel>Factures reçues</EdiStatLabel>
                      </div>
                    </EdiStatItem>
                    <EdiStatItem>
                      <EdiStatIcon $bg={theme.colors.errorLight} $color={theme.colors.error}>⚠️</EdiStatIcon>
                      <div>
                        <EdiStatNum>1</EdiStatNum>
                        <EdiStatLabel>Erreur à traiter</EdiStatLabel>
                      </div>
                    </EdiStatItem>
                  </EdiStatsGrid>
                  <EdiMetricsRow>
                    <div>
                      <EdiMetricLabel>Délai moyen de livraison</EdiMetricLabel>
                      <EdiMetricValue>3,2 jours</EdiMetricValue>
                    </div>
                    <div>
                      <EdiMetricLabel>Taux de réception</EdiMetricLabel>
                      <EdiMetricValue>92%</EdiMetricValue>
                    </div>
                  </EdiMetricsRow>
                  <EdiLink onClick={() => navigate('/edi')}>Accéder au suivi EDI →</EdiLink>
                </PanelCard>
              )
              if (c.id === 'panel-nouveautes') return (
                <PanelCard
                  id="tour-nouveautes"
                  key={c.id}
                  $dragging={cardDrag?.id === c.id}
                  $dropTarget={cardDrop?.id === c.id}
                  draggable
                  onDragStart={() => handleDragStart('bottomPanels', c.id)}
                  onDragOver={e => handleDragOver(e, 'bottomPanels', c.id)}
                  onDrop={() => handleDrop('bottomPanels', c.id)}
                  onDragEnd={handleDragEnd}
                >
                  <CardDragHandle title="Déplacer" aria-hidden="true">
                    <IconGrip />
                  </CardDragHandle>
                  <PanelHeader>
                    <PanelTitle>✨ Nouveautés du mois</PanelTitle>
                    <PanelHeaderRight>
                      <PanelExportBtn
                      aria-label="Exporter ces données en CSV"
  
                        onClick={() => exportNouveautesCSV(nouveautes)}
                      >
                        <IconDownload />
                      </PanelExportBtn>
                      <PanelSeeAll onClick={() => navigate('/nouveautes')}>Voir tout →</PanelSeeAll>
                    </PanelHeaderRight>
                  </PanelHeader>
                  <NovelPanelWrap>
                    <NovelArrow $side="right" $visible={canNovRight}
                      onClick={() => scrollNovBy(120)} aria-label="Suivant">
                      <IconChevron dir="right" />
                    </NovelArrow>
                    <NovelScroll ref={novelRef}>
                      {nouveautes.map(book => {
                        const badge = UNIVERSE_BADGE_COLOR[book.universe] ?? { bg: '#6B7280', text: theme.colors.white }
                        return (
                          <MiniCard key={book.id} onClick={() => navigate(`/livre/${book.id}`)}>
                            <MiniCoverWrap>
                              <BookCover
                                isbn={book.isbn}
                                alt={book.title}
                                width={110}
                                height={150}
                                universe={book.universe}
                                authors={book.authors}
                                coverUrl={book.coverUrl}
                              />
                            </MiniCoverWrap>
                            <UniverseBadge $bg={badge.bg} $text={badge.text}>
                              {book.universe}
                            </UniverseBadge>
                            <MiniTitle>{book.title}</MiniTitle>
                            <MiniAuthor>{book.authors[0]}</MiniAuthor>
                            <MiniPrice>{book.priceTTC.toFixed(2).replace('.', ',')} €</MiniPrice>
                          </MiniCard>
                        )
                      })}
                    </NovelScroll>
                  </NovelPanelWrap>
                </PanelCard>
              )
              if (c.id === 'panel-raccourcis') return null
              return null
            })
          }
        </ThreeColRow>
        </SectionWrap>
          )

          return null
        })}

        {/* Reminder À paraître */}
        <ReminderCard>
          <ReminderIcon>📅</ReminderIcon>
          <ReminderText>
            <strong>Catalogue À paraître disponible</strong>
            <p>
              Consultez les {aParaitreCount} titre{aParaitreCount > 1 ? 's' : ''} actuellement à paraître.
              Commandes auprès de votre représentant.
            </p>
          </ReminderText>
          <ReminderBtn onClick={() => navigate('/a-paraitre')}>
            Voir le catalogue
          </ReminderBtn>
        </ReminderCard>

        <CustomizerDrawer
          open={customizerOpen}
          onClose={() => setCustomizerOpen(false)}
          config={dashConfig.config}
          onReorder={dashConfig.reorder}
          onToggle={dashConfig.toggle}
          onReset={dashConfig.reset}
        />

      </Content>

    </Page>
  )
}
