import { useState, useRef, useEffect, useMemo } from 'react'
import { NotificationBell } from '@/components/layout/NotificationBell'
import { createPortal } from 'react-dom'
import styled from 'styled-components'
import { useNavigate, Link } from 'react-router-dom'
import { Wordmark } from '@/components/brand/Wordmark'
import {
  GENRE_BY_UNIVERSE,
  PRICE_RANGES,
  LANGUAGES,
  getCatalogueBooks,
  searchBooks,
  type Book,
  type Universe,
} from '@/data/mockBooks'
import { useWishlist } from '@/contexts/WishlistContext'
import { useCart } from '@/contexts/CartContext'
import { theme } from '@/lib/theme'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { NotedTitleModal } from '@/components/ui/NotedTitleModal'
import { needsNotedConfirmation, buildNotedMessage, buildAddedToCartMessage, isInCart } from '@/components/layout/listCartActions'
import { useToast } from '@/contexts/ToastContext'
import { IconTrash, IconCart, IconSearch } from '@/components/ui/icons'
import { exportToCSV } from '@/lib/csv'
import {
  hasExactIsbn, matchesFormat, matchesReliure, getFormatLabel, getReliureLabel,
  FORMAT_OPTIONS, RELIURE_OPTIONS,
} from '@/lib/bookUtils'

const GOLD = theme.colors.accent

const UNIVERSES: Universe[] = ['Littérature', 'BD/Mangas', 'Jeunesse', 'Adulte-pratique']
/* Deux axes distincts : la categorie commerciale et la reliure. Les 5
   pastilles d'origine les melangeaient dans une seule liste de choix
   exclusifs, alors qu'un roman est presque toujours grand format ET broche. */
const FORMATS = FORMAT_OPTIONS
const RELIURES_LABELS = RELIURE_OPTIONS

/* ── Header bar ── */
const HeaderBar = styled.header`
  /* Mobile : dark comme avant */
  position: sticky;
  top: 0;
  left: 0;
  right: 0;
  height: ${({ theme }) => theme.layout.mobileHeaderHeight};
  background-color: ${({ theme }) => theme.colors.navy};
  border-bottom: 1px solid rgba(255,255,255,0.10);
  display: flex;
  align-items: center;
  padding: 0 ${({ theme }) => theme.spacing.md};
  gap: 12px;
  z-index: 100;
  flex-wrap: wrap;
  padding: 14px ${({ theme }) => theme.spacing.md};
  gap: 8px 0;
  align-items: center;

  /* Desktop : blanc */
  @media (min-width: ${({ theme }) => theme.breakpoints.mobile}) {
    background-color: ${({ theme }) => theme.colors.white};
    border-bottom: 1px solid ${({ theme }) => theme.colors.gray[200]};
    height: ${({ theme }) => theme.layout.headerHeight};
    flex-wrap: nowrap;
    padding: 0 ${({ theme }) => theme.spacing.md};
    gap: 12px;
    align-items: center;
  }
`

const LogoWrap = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
  order: 1;

  /* Desktop : masqué : le logo est dans la sidebar */
  @media (min-width: ${({ theme }) => theme.breakpoints.mobile}) {
    display: none;
  }
`

const BurgerBtn = styled.button`
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 5px;
  width: 36px;
  height: 36px;
  background: rgba(255,255,255,0.10);
  border: none;
  border-radius: ${({ theme }) => theme.radii.md};
  cursor: pointer;
  padding: 8px;
  flex-shrink: 0;
  transition: background 0.15s;

  span {
    display: block;
    width: 100%;
    height: 2px;
    background: ${({ theme }) => theme.colors.white};
    border-radius: ${({ theme }) => theme.radii.sm};
  }

  &:hover { background: rgba(255,255,255,0.18); }
  &:active { background: rgba(255,255,255,0.25); }

  @media (min-width: ${({ theme }) => theme.breakpoints.mobile}) {
    display: none;
  }
`

const RightSection = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;

  @media (max-width: calc(${({ theme }) => theme.breakpoints.mobile} - 1px)) {
    order: 2;
    margin-left: auto;
    gap: 8px;
  }
`

const NavSeparator = styled.div`
  display: none;

  @media (min-width: ${({ theme }) => theme.breakpoints.mobile}) {
    display: block;
    width: 1px;
    height: 18px;
    background: ${({ theme }) => theme.colors.gray[200]};
    margin: 0 6px;
    flex-shrink: 0;
  }
`

/* ── Search container (wraps input + filters btn + panel) ── */
const SearchContainer = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex: 1;

  @media (max-width: calc(${({ theme }) => theme.breakpoints.mobile} - 1px)) {
    order: 3;
    flex: none;
    width: 100%;
    margin-top: 4px;
    justify-content: flex-start;
  }
`

const SearchIconWrap = styled.span`
  position: absolute;
  left: 11px;
  display: flex;
  align-items: center;
  pointer-events: none;
  color: rgba(255,255,255,0.7);

  @media (min-width: ${({ theme }) => theme.breakpoints.mobile}) {
    color: ${({ theme }) => theme.colors.gray[400]};
  }
`

const SearchInput = styled.input`
  flex: 1;
  min-width: 0;
  padding: 9px 10px 9px 34px;
  background: transparent;
  border: none;
  color: ${({ theme }) => theme.colors.white};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 13px;
  outline: none;
  appearance: none;

  &::placeholder { color: rgba(255,255,255,0.6); font-size: 13px; }
  &::-webkit-search-cancel-button { display: none; }

  @media (min-width: ${({ theme }) => theme.breakpoints.mobile}) {
    color: ${({ theme }) => theme.colors.gray[800]};
    &::placeholder { color: ${({ theme }) => theme.colors.gray[400]}; }
  }
`

/* ── Input Group (search + filter bouton intégré) ── */
const SearchGroup = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  background: rgba(255,255,255,0.18);
  border-radius: ${({ theme }) => theme.radii.md};
  overflow: hidden;
  flex: 1;
  max-width: 520px;
  transition: background 0.15s;

  &:focus-within { background: rgba(255,255,255,0.24); }

  @media (max-width: calc(${({ theme }) => theme.breakpoints.mobile} - 1px)) {
    max-width: none;
    width: 100%;
  }

  @media (min-width: ${({ theme }) => theme.breakpoints.mobile}) {
    background: ${({ theme }) => theme.colors.gray[50]};
    border: 1.5px solid ${({ theme }) => theme.colors.gray[200]};
    border-radius: 20px;
    max-width: 480px;

    &:focus-within {
      background: ${({ theme }) => theme.colors.gray[50]};
      border-color: #b0a898;
    }
  }
`

const SearchGroupDivider = styled.span`
  width: 1px;
  height: 18px;
  background: rgba(255,255,255,0.22);
  flex-shrink: 0;

  @media (min-width: ${({ theme }) => theme.breakpoints.mobile}) {
    background: ${({ theme }) => theme.colors.gray[200]};
  }
`

const FilterIconBtn = styled.button<{ $active: boolean }>`
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 0 12px;
  height: 100%;
  min-height: 38px;
  background: ${({ $active }) => $active ? 'rgba(255,255,255,0.12)' : 'transparent'};
  border: none;
  cursor: pointer;
  color: rgba(255,255,255,0.75);
  font-family: inherit;
  font-size: 12px;
  font-weight: 500;
  flex-shrink: 0;
  white-space: nowrap;
  transition: background 0.15s;

  &:hover { background: rgba(255,255,255,0.08); }

  @media (min-width: ${({ theme }) => theme.breakpoints.mobile}) {
    color: ${({ $active, theme }) => $active ? theme.colors.navy : theme.colors.gray[400]};
    background: ${({ $active }) => $active ? 'rgba(35,47,62,0.08)' : 'transparent'};
    &:hover { background: rgba(35,47,62,0.06); color: ${({ theme }) => theme.colors.navy}; }
  }
`

const ActiveBadge = styled.span`
  background: ${GOLD};
  color: #3d2f00;
  font-size: 9px;
  font-weight: 700;
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: 0 5px;
  line-height: 1.8;
`

/* ── Modale filtres ── */
const FilterBackdrop = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(0,0,0,0.40);
  backdrop-filter: blur(4px);
  -webkit-backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 300;
  padding: 16px;
`

const FilterModal = styled.div`
  background: ${({ theme }) => theme.colors.white};
  border-radius: ${({ theme }) => theme.radii.xl};
  width: 520px;
  max-width: 100%;
  max-height: calc(100dvh - 64px);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  box-shadow: 0 24px 64px rgba(0,0,0,0.18);
`

const FilterModalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px 14px;
  border-bottom: 1px solid ${({ theme }) => theme.colors.gray[100]};
  flex-shrink: 0;
`

const FilterModalTitle = styled.span`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 15px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.navy};
`

const FilterModalClose = styled.button`
  width: 36px; height: 36px;
  display: flex; align-items: center; justify-content: center;
  background: ${({ theme }) => theme.colors.gray[100]};
  border: none;
  border-radius: 50%;
  cursor: pointer;
  font-size: 15px;
  color: ${({ theme }) => theme.colors.gray[600]};
  transition: background 0.15s;
  &:hover { background: ${({ theme }) => theme.colors.gray[200]}; }
`

const FilterModalBody = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 18px;
  -webkit-overflow-scrolling: touch;
`

const FilterModalFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px 16px;
  border-top: 1px solid ${({ theme }) => theme.colors.gray[100]};
  flex-shrink: 0;
`

const PanelSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`

const PanelLabel = styled.p`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: ${({ theme }) => theme.colors.gray[400]};
`

const ChipGroup = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`

const Chip = styled.button<{ $active: boolean }>`
  padding: 5px 12px;
  border-radius: ${({ theme }) => theme.radii.xl};
  border: 1.5px solid ${({ $active, theme }) => $active ? theme.colors.navy : theme.colors.gray[200]};
  background: ${({ $active, theme }) => $active ? theme.colors.navy : theme.colors.white};
  color: ${({ $active, theme }) => $active ? theme.colors.white : theme.colors.gray[800]};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 12px;
  font-weight: 400;
  cursor: pointer;
  transition: all .12s;

  &:hover:not(:disabled) {
    border-color: ${({ theme }) => theme.colors.navy};
    color: ${({ $active, theme }) => $active ? theme.colors.white : theme.colors.navy};
  }

  &:disabled {
    opacity: 0.32;
    cursor: not-allowed;
    background: ${({ theme }) => theme.colors.gray[100]};
    border-color: ${({ theme }) => theme.colors.gray[100]};
    color: ${({ theme }) => theme.colors.gray[400]};
  }
`

const PanelDivider = styled.div`
  height: 1px;
  background: ${({ theme }) => theme.colors.gray[100]};
`


const ResultCount = styled.span`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 13px;
  font-weight: 500;
  color: ${({ theme }) => theme.colors.navy};
`

const ResultCountSub = styled.span`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 12px;
  color: ${({ theme }) => theme.colors.gray[600]};
`

const ResetLink = styled.button`
  background: none;
  border: none;
  padding: 0;
  color: ${({ theme }) => theme.colors.gray[600]};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 12px;
  cursor: pointer;
  text-decoration: underline;
  transition: color .12s;
  &:hover { color: ${({ theme }) => theme.colors.navy}; }
`

const ApplyBtn = styled.button`
  padding: 9px 22px;
  border: none;
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.navy};
  color: ${({ theme }) => theme.colors.white};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: background .12s;
  &:hover { background: ${({ theme }) => theme.colors.primaryHover}; }
`


/* ── Desktop-only icons ── */
const DesktopOnly = styled.div`
  display: none;
  align-items: center;
  gap: 8px;

  @media (min-width: ${({ theme }) => theme.breakpoints.mobile}) {
    display: flex;
  }
`

/* ── Panier ── */
const CartLabel = styled.span`
  @media (max-width: 479px) {
    display: none;
  }
`

const CartBtn = styled.button<{ $hasItems: boolean }>`
  display: flex;
  align-items: center;
  gap: 6px;
  height: 38px;
  padding: 0 16px;
  border-radius: ${({ theme }) => theme.radii.md};
  cursor: pointer;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 12px;
  font-weight: 600;
  flex-shrink: 0;
  transition: background 0.15s;
  white-space: nowrap;

  /* Mobile : style doré si items, transparent sinon */
  ${({ $hasItems }) => $hasItems ? `
    background: ${theme.colors.accent};
    border: 1.5px solid ${theme.colors.accent};
    color: ${theme.colors.navy};
    box-shadow: 0 2px 8px rgba(212,168,67,0.35);
    &:hover { background: #E0B84A; border-color: #E0B84A; }
  ` : `
    background: transparent;
    border: 1.5px solid rgba(212,168,67,0.5);
    color: ${theme.colors.accent};
    &:hover { background: rgba(212,168,67,0.12); }
  `}

  /* Desktop : toujours navy/blanc comme le mockup */
  @media (min-width: ${({ theme }) => theme.breakpoints.mobile}) {
    background: ${({ theme }) => theme.colors.navy};
    border: none;
    color: ${({ theme }) => theme.colors.white};
    box-shadow: none;

    &:hover { background: ${({ theme }) => theme.colors.primaryHover}; }
  }
`

const CartBadge = styled.span`
  background: ${({ theme }) => theme.colors.navy};
  color: ${({ theme }) => theme.colors.white};
  font-size: 10px;
  font-weight: 700;
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: 1px 6px;
  line-height: 1.6;

  @media (min-width: ${({ theme }) => theme.breakpoints.mobile}) {
    background: ${({ theme }) => theme.colors.accent};
    color: #2a2a00;
  }
`

/* ── Bouton Listes ── */
const ListsBtn = styled.button<{ $hasLists: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  width: 38px;
  height: 38px;
  padding: 0;
  border-radius: ${({ theme }) => theme.radii.md};
  cursor: pointer;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 12px;
  font-weight: 600;
  flex-shrink: 0;
  transition: all .15s;
  white-space: nowrap;

  /* Mobile : style doré */
  ${({ $hasLists }) => $hasLists ? `
    background: rgba(212,168,67,0.15);
    border: 1.5px solid ${theme.colors.accent};
    color: ${theme.colors.accent};
    &:hover { background: rgba(212,168,67,0.25); }
  ` : `
    background: transparent;
    border: 1.5px solid rgba(255,255,255,0.25);
    color: rgba(255,255,255,0.7);
    &:hover { background: rgba(255,255,255,0.08); border-color: rgba(255,255,255,0.4); }
  `}

  /* Desktop */
  @media (min-width: ${({ theme }) => theme.breakpoints.mobile}) {
    background: transparent;
    border: 1.5px solid ${({ theme }) => theme.colors.gray[200]};
    color: ${({ theme }) => theme.colors.gray[400]};
    box-shadow: none;

    &:hover {
      border-color: ${({ theme }) => theme.colors.navy};
      color: ${({ theme }) => theme.colors.navy};
      background: transparent;
    }

    ${({ $hasLists }) => $hasLists && `
      width: auto;
      padding: 0 12px;
      border-color: rgba(212,168,67,0.6);
      color: ${theme.colors.accent};
      &:hover { border-color: ${theme.colors.accent}; color: ${theme.colors.accent}; background: rgba(212,168,67,0.06); }
    `}
  }
`

const ListsBadge = styled.span`
  background: ${GOLD};
  color: ${({ theme }) => theme.colors.navy};
  font-family: ${({ theme }) => theme.typography.fontFamilyMono};
  font-size: 10px;
  font-weight: 700;
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: 1px 7px;
  line-height: 1.6;
`

const ListsLabel = styled.span<{ $show: boolean }>`
  display: ${({ $show }) => $show ? 'inline' : 'none'};
`

/* ── Panneau Listes ── */
const ListsPanel = styled.div<{ $top: number; $right: number }>`
  position: fixed;
  top: ${({ $top }) => $top}px;
  right: ${({ $right }) => $right}px;
  z-index: 9999;
  background: ${({ theme }) => theme.colors.white};
  border-radius: 0 0 ${({ theme }) => theme.radii.lg} ${({ theme }) => theme.radii.lg};
  box-shadow: 0 12px 40px rgba(28,58,95,0.20), 0 2px 8px rgba(28,58,95,0.08);
  border: 1px solid rgba(28,58,95,0.08);
  width: 320px;
  max-width: calc(100vw - 16px);
  padding: 0;
  overflow: hidden;
  overflow: hidden;
`

const ListsPanelHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px 12px;
  border-bottom: 1px solid rgba(28,58,95,0.08);
`

const ListsPanelTitle = styled.span`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 13px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.navy};
`

const ListsPanelClose = styled.button`
  width: 36px; height: 36px;
  display: flex; align-items: center; justify-content: center;
  background: ${({ theme }) => theme.colors.gray[100]};
  border: none; border-radius: 50%;
  cursor: pointer; font-size: 14px;
  color: ${({ theme }) => theme.colors.gray[600]};
  transition: background 0.15s;
  &:hover { background: ${({ theme }) => theme.colors.gray[200]}; }
`

const ListsPanelBody = styled.div`
  max-height: 360px;
  overflow-y: auto;
  padding: 8px 0;
`

const ListsPanelEmpty = styled.p`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 13px;
  color: ${({ theme }) => theme.colors.gray[400]};
  text-align: center;
  padding: 24px 16px;
  font-style: italic;
`

const ListRow = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 16px;
  cursor: pointer;
  transition: background 0.12s;
  border-bottom: 1px solid rgba(28,58,95,0.05);

  &:last-child { border-bottom: none; }
  &:hover { background: rgba(28,58,95,0.04); }
`

const ListRowIcon = styled.div`
  width: 34px; height: 34px;
  border-radius: ${({ theme }) => theme.radii.md};
  background: rgba(212,168,67,0.12);
  border: 1px solid rgba(212,168,67,0.3);
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
`

const ListRowInfo = styled.div`
  flex: 1;
  min-width: 0;
`

/*
  Le nom de la liste est le bouton qui ouvre son détail. La ligne entière reste
  cliquable à la souris, mais c'est ce bouton qui la rend atteignable au
  clavier : la ligne ne peut pas se déclarer « bouton » elle-même, puisqu'elle
  contient déjà le bouton de suppression.
*/
const ListRowName = styled.button`
  display: block;
  width: 100%;
  padding: 0;
  border: none;
  background: none;
  text-align: left;
  cursor: pointer;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 13px;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.navy};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.navy};
    outline-offset: 2px;
    border-radius: 2px;
  }
`

const ListRowCount = styled.p`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 12px;
  color: ${({ theme }) => theme.colors.gray[400]};
  margin-top: 1px;
`

const ListRowDelete = styled.button`
  width: 36px; height: 36px;
  display: flex; align-items: center; justify-content: center;
  background: none;
  border: none;
  cursor: pointer;
  color: ${({ theme }) => theme.colors.gray[400]};
  border-radius: ${({ theme }) => theme.radii.md};
  flex-shrink: 0;
  font-size: 14px;
  transition: color 0.12s, background 0.12s;

  &:hover {
    color: ${({ theme }) => theme.colors.error};
    background: rgba(226,75,74,0.08);
  }
`


/* ── Vue détail d'une liste ── */
const DetailHead = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 14px 10px;
  border-bottom: 1px solid rgba(28,58,95,0.08);
`

const BackBtn = styled.button`
  width: 36px; height: 36px;
  display: flex; align-items: center; justify-content: center;
  background: ${({ theme }) => theme.colors.gray[100]};
  border: none; border-radius: 50%;
  cursor: pointer; font-size: 14px;
  color: ${({ theme }) => theme.colors.navy};
  flex-shrink: 0;
  transition: background 0.15s;
  &:hover { background: ${({ theme }) => theme.colors.gray[200]}; }
`

const DetailTitle = styled.span`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 13px;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.navy};
  flex: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`

const BookRow = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid rgba(28,58,95,0.05);
  cursor: pointer;
  transition: background 0.12s;

  &:last-child { border-bottom: none; }
  &:hover { background: rgba(28,58,95,0.04); }
`

const BookRowCover = styled.div`
  width: 32px; height: 44px;
  border-radius: ${({ theme }) => theme.radii.sm};
  background: ${({ theme }) => theme.colors.gray[100]};
  flex-shrink: 0;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;

  img {
    width: 100%; height: 100%;
    object-fit: cover;
  }
`

const BookRowInfo = styled.div`
  flex: 1;
  min-width: 0;
`

/* Même principe que ListRowName, mais la cible est une URL : c'est un lien. */
const BookRowTitle = styled(Link)`
  display: block;
  text-decoration: none;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 12px;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.navy};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  &:hover { text-decoration: underline; }
  &:focus-visible {
    outline: 2px solid ${({ theme }) => theme.colors.navy};
    outline-offset: 2px;
    border-radius: 2px;
  }
`

const BookRowAuthor = styled.p`
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 12px;
  color: ${({ theme }) => theme.colors.gray[400]};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  margin-top: 1px;
`

const BookRowRemove = styled.button`
  width: 36px; height: 36px;
  display: flex; align-items: center; justify-content: center;
  background: none;
  border: none;
  cursor: pointer;
  color: ${({ theme }) => theme.colors.gray[400]};
  border-radius: ${({ theme }) => theme.radii.md};
  flex-shrink: 0;
  font-size: 14px;
  transition: color 0.12s, background 0.12s;

  &:hover {
    color: ${({ theme }) => theme.colors.error};
    background: rgba(226,75,74,0.08);
  }
`

const BookRowIsbn = styled.p`
  font-family: ${({ theme }) => theme.typography.fontFamilyMono};
  font-size: 10px;
  color: ${({ theme }) => theme.colors.gray[400]};
  margin-top: 1px;
`

const BookRowAddedBy = styled.span`
  display: inline-block;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 10px;
  color: #3d2f00;
  background: rgba(212,168,67,0.20);
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: 1px 7px;
  margin-top: 2px;
`

const BookRowInCart = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 10px;
  font-weight: 600;
  color: ${({ theme }) => theme.colors.success};
  background: ${({ theme }) => theme.colors.primaryLight};
  border-radius: ${({ theme }) => theme.radii.lg};
  padding: 1px 7px;
  margin-top: 2px;
`

const PrenomsBar = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
  padding: 8px 14px;
  border-bottom: 1px solid rgba(28,58,95,0.06);
  background: ${({ theme }) => theme.colors.gray[50]};
`

const PrenomChip = styled.button<{ $active: boolean }>`
  padding: 3px 10px;
  border-radius: ${({ theme }) => theme.radii.xl};
  border: 1.5px solid ${({ $active, theme }) => $active ? theme.colors.navy : theme.colors.gray[200]};
  background: ${({ $active, theme }) => $active ? theme.colors.navy : theme.colors.white};
  color: ${({ $active, theme }) => $active ? theme.colors.white : theme.colors.gray[600]};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  transition: all .12s;
  white-space: nowrap;

  &:hover {
    border-color: ${({ theme }) => theme.colors.navy};
    color: ${({ $active, theme }) => $active ? theme.colors.white : theme.colors.navy};
  }
`

const BookRowCartBtn = styled.button`
  width: 36px; height: 36px;
  display: flex; align-items: center; justify-content: center;
  background: ${({ theme }) => theme.colors.navy};
  border: none;
  cursor: pointer;
  color: ${({ theme }) => theme.colors.white};
  border-radius: ${({ theme }) => theme.radii.md};
  flex-shrink: 0;
  transition: background 0.12s;

  &:hover { background: ${({ theme }) => theme.colors.primaryHover}; }
`

const DetailFooter = styled.div`
  border-top: 1px solid rgba(28,58,95,0.08);
  padding: 10px 14px;
  background: #fafafa;
`

const AddAllBtn = styled.button`
  width: 100%;
  padding: 9px;
  border: none;
  border-radius: ${({ theme }) => theme.radii.md};
  background: ${({ theme }) => theme.colors.navy};
  color: ${({ theme }) => theme.colors.white};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: background 0.15s;

  &:hover { background: ${({ theme }) => theme.colors.primaryHover}; }
`

const ExportCsvBtn = styled.button`
  width: 100%;
  margin-top: 7px;
  padding: 8px;
  border: 1.5px solid rgba(28,58,95,0.18);
  border-radius: ${({ theme }) => theme.radii.md};
  background: transparent;
  color: ${({ theme }) => theme.colors.navy};
  font-family: ${({ theme }) => theme.typography.fontFamily};
  font-size: 11.5px;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: background 0.15s, border-color 0.15s;
  letter-spacing: 0.01em;

  &:hover {
    background: rgba(28,58,95,0.05);
    border-color: rgba(28,58,95,0.35);
  }
`

/* ── Icônes SVG ── */

function IconSliders() {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="4" y1="6" x2="20" y2="6"/>
      <line x1="4" y1="12" x2="20" y2="12"/>
      <line x1="4" y1="18" x2="20" y2="18"/>
      <circle cx="8" cy="6" r="2" fill="currentColor" stroke="none"/>
      <circle cx="16" cy="12" r="2" fill="currentColor" stroke="none"/>
      <circle cx="10" cy="18" r="2" fill="currentColor" stroke="none"/>
    </svg>
  )
}

function IconLists() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="8" y1="6" x2="21" y2="6"/>
      <line x1="8" y1="12" x2="21" y2="12"/>
      <line x1="8" y1="18" x2="21" y2="18"/>
      <line x1="3" y1="6" x2="3.01" y2="6"/>
      <line x1="3" y1="12" x2="3.01" y2="12"/>
      <line x1="3" y1="18" x2="3.01" y2="18"/>
    </svg>
  )
}

function IconStarSmall() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24"
      fill={GOLD} stroke={GOLD}
      strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
    </svg>
  )
}


/* ── Props ── */
interface HeaderProps {
  cartCount?: number
  onBurgerClick?: () => void
  onCartClick?: () => void
}

export function Header({ cartCount = 0, onBurgerClick, onCartClick }: HeaderProps) {
  const navigate = useNavigate()
  const { lists, deleteList, removeFromList } = useWishlist()
  const { addToCart, items: cartItems } = useCart()
  const { showToast } = useToast()
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // Ajout en attente de la confirmation « noté » (DEC-001), un titre ou une liste entière.
  const [pendingNoted, setPendingNoted] = useState<Book[] | null>(null)

  function addBooksToCart(books: Book[]) {
    books.forEach(book => addToCart(book, 1))
    showToast(buildAddedToCartMessage(books))
  }

  // Dès qu'un titre à paraître est concerné, la pop-in s'affiche avant l'ajout.
  function requestAddToCart(books: Book[]) {
    if (needsNotedConfirmation(books)) { setPendingNoted(books); return }
    addBooksToCart(books)
  }

  const [search, setSearch] = useState('')
  const [showPanel, setShowPanel]           = useState(false)
  const [showListsPanel, setShowListsPanel] = useState(false)
  const [selectedListId, setSelectedListId] = useState<string | null>(null)
  const [filterPrenom, setFilterPrenom]     = useState<string | null>(null)
  const listsPanelRef = useRef<HTMLDivElement>(null)
  const [selUniverse, setSelUniverse] = useState<Universe[]>([])
  const [selGenre, setSelGenre]       = useState<string[]>([])
  const [selLangue, setSelLangue]     = useState<string[]>([])
  const [selPrix, setSelPrix]         = useState<string[]>([])
  const [selFormat, setSelFormat]     = useState<string[]>([])
  const [selReliure, setSelReliure]   = useState<string[]>([])

  const containerRef  = useRef<HTMLDivElement>(null)
  const listsBtnRef   = useRef<HTMLButtonElement>(null)
  const [listsPanelPos, setListsPanelPos] = useState({ top: 0, right: 0 })

  /* Fermer panneau listes au clic extérieur */
  useEffect(() => {
    if (!showListsPanel) return
    function handler(e: MouseEvent) {
      if (listsPanelRef.current?.contains(e.target as Node)) return
      if (listsBtnRef.current?.contains(e.target as Node)) return
      setShowListsPanel(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [showListsPanel])

  function toggleListsPanel() {
    if (!showListsPanel && listsBtnRef.current) {
      const rect = listsBtnRef.current.getBoundingClientRect()
      const PANEL_W = 320
      const rawRight = window.innerWidth - rect.right
      const right = Math.max(8, Math.min(rawRight, window.innerWidth - 8 - PANEL_W))
      setListsPanelPos({ top: rect.bottom + 4, right })
      setSelectedListId(null)
      setFilterPrenom(null)
    }
    setShowListsPanel(v => !v)
  }

  function toggle<T>(arr: T[], val: T): T[] {
    return arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val]
  }

  const activeCount = selUniverse.length + selGenre.length + selLangue.length + selPrix.length + selFormat.length + selReliure.length

  /* ── Base books (by search query) ── */
  const baseBooks = useMemo(() =>
    search.trim() ? searchBooks(search) : getCatalogueBooks(),
    [search]
  )

  /* ── Helper: apply price range filter (multi) ── */
  function applyPrix(books: Book[], labels: string[]) {
    if (!labels.length) return books
    return books.filter(b => labels.some(label => {
      const r = PRICE_RANGES.find(r => r.label === label)
      return r && b.priceTTC >= r.min && b.priceTTC < r.max
    }))
  }

  /* ── For each group: books filtered by ALL OTHER groups ── */
  const booksForUniverse = useMemo(() => {
    let b = baseBooks
    if (selGenre.length)  b = b.filter(x => x.genre  && selGenre.includes(x.genre))
    if (selLangue.length) b = b.filter(x => x.language && selLangue.includes(x.language))
    b = applyPrix(b, selPrix)
    if (selFormat.length) b = b.filter(x => matchesFormat(x, selFormat))
    if (selReliure.length) b = b.filter(x => matchesReliure(x, selReliure))
    return b
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseBooks, selGenre, selLangue, selPrix, selFormat, selReliure])

  const booksForGenre = useMemo(() => {
    let b = baseBooks
    if (selUniverse.length) b = b.filter(x => selUniverse.includes(x.universe))
    if (selLangue.length)   b = b.filter(x => x.language && selLangue.includes(x.language))
    b = applyPrix(b, selPrix)
    if (selFormat.length)   b = b.filter(x => matchesFormat(x, selFormat))
    if (selReliure.length) b = b.filter(x => matchesReliure(x, selReliure))
    return b
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseBooks, selUniverse, selLangue, selPrix, selFormat, selReliure])

  const booksForLangue = useMemo(() => {
    let b = baseBooks
    if (selUniverse.length) b = b.filter(x => selUniverse.includes(x.universe))
    if (selGenre.length)    b = b.filter(x => x.genre && selGenre.includes(x.genre))
    b = applyPrix(b, selPrix)
    if (selFormat.length)   b = b.filter(x => matchesFormat(x, selFormat))
    if (selReliure.length) b = b.filter(x => matchesReliure(x, selReliure))
    return b
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseBooks, selUniverse, selGenre, selPrix, selFormat, selReliure])

  const booksForPrix = useMemo(() => {
    let b = baseBooks
    if (selUniverse.length) b = b.filter(x => selUniverse.includes(x.universe))
    if (selGenre.length)    b = b.filter(x => x.genre && selGenre.includes(x.genre))
    if (selLangue.length)   b = b.filter(x => x.language && selLangue.includes(x.language))
    if (selFormat.length)   b = b.filter(x => matchesFormat(x, selFormat))
    if (selReliure.length) b = b.filter(x => matchesReliure(x, selReliure))
    return b
  }, [baseBooks, selUniverse, selGenre, selLangue, selFormat, selReliure])

  /* Tous les filtres sauf ceux de l'axe concerne : chaque axe doit pouvoir se
     changer sans se griser lui-meme, mais reste limite par l'autre. */
  const booksForFormat = useMemo(() => {
    let b = baseBooks
    if (selUniverse.length) b = b.filter(x => selUniverse.includes(x.universe))
    if (selGenre.length)    b = b.filter(x => x.genre && selGenre.includes(x.genre))
    if (selLangue.length)   b = b.filter(x => x.language && selLangue.includes(x.language))
    b = applyPrix(b, selPrix)
    if (selReliure.length)  b = b.filter(x => matchesReliure(x, selReliure))
    return b
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseBooks, selUniverse, selGenre, selLangue, selPrix, selReliure])

  const booksForReliure = useMemo(() => {
    let b = baseBooks
    if (selUniverse.length) b = b.filter(x => selUniverse.includes(x.universe))
    if (selGenre.length)    b = b.filter(x => x.genre && selGenre.includes(x.genre))
    if (selLangue.length)   b = b.filter(x => x.language && selLangue.includes(x.language))
    b = applyPrix(b, selPrix)
    if (selFormat.length)   b = b.filter(x => matchesFormat(x, selFormat))
    return b
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseBooks, selUniverse, selGenre, selLangue, selPrix, selFormat])

  /* ── Available options per group ── */
  const availableUniverses = useMemo(() => new Set(booksForUniverse.map(b => b.universe)), [booksForUniverse])
  const availableGenres    = useMemo(() => new Set(booksForGenre.map(b => b.genre).filter(Boolean) as string[]), [booksForGenre])
  const availableLangues   = useMemo(() => new Set(booksForLangue.map(b => b.language).filter(Boolean) as string[]), [booksForLangue])
  const availablePrix      = useMemo(() => {
    const s = new Set<string>()
    PRICE_RANGES.forEach(r => {
      if (booksForPrix.some(b => b.priceTTC >= r.min && b.priceTTC < r.max)) s.add(r.label)
    })
    return s
  }, [booksForPrix])
  /* Une pastille n'est cliquable que si au moins un titre y répond.
     « Numérique » tient à la présence d'une offre ebook. */
  const availableFormats   = useMemo(() => {
    const labels = new Set(booksForFormat.map(b => getFormatLabel(b)).filter(Boolean) as string[])
    if (booksForFormat.some(b => b.ebooks?.length)) labels.add('Numérique')
    return labels
  }, [booksForFormat])
  const availableReliures  = useMemo(
    () => new Set(booksForReliure.map(b => getReliureLabel(b)).filter(Boolean) as string[]),
    [booksForReliure],
  )

  /* ── Auto-clear selections that become unavailable ──
     Note: setState-in-effect est intentionnel ici pour synchroniser
     les sélections filtrées avec les options disponibles.

     `keepAvailable` doit renvoyer `prev` quand rien ne tombe : un tableau
     filtré est toujours un nouvel objet, donc le poser dans l'état relance un
     rendu, qui recalcule les Set d'options, qui redéclenche ces effets. La
     boucle était infinie dès le premier clic sur une pastille, et bloquait le
     rendu de la page de résultats. */
  function keepAvailable(prev: string[], available: Set<string>): string[] {
    const next = prev.filter(v => available.has(v))
    return next.length === prev.length ? prev : next
  }

  /* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */
  useEffect(() => {
    setSelGenre(prev => keepAvailable(prev, availableGenres))
  }, [availableGenres])
  useEffect(() => {
    setSelLangue(prev => keepAvailable(prev, availableLangues))
  }, [availableLangues])
  useEffect(() => {
    setSelPrix(prev => keepAvailable(prev, availablePrix))
  }, [availablePrix])
  useEffect(() => {
    setSelFormat(prev => keepAvailable(prev, availableFormats))
  }, [availableFormats])
  useEffect(() => {
    setSelReliure(prev => keepAvailable(prev, availableReliures))
  }, [availableReliures])
  /* eslint-enable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps */

  /* ── Filtered count (all filters applied) ── */
  const filteredCount = useMemo(() => {
    let b = baseBooks
    if (selUniverse.length) b = b.filter(x => selUniverse.includes(x.universe))
    if (selGenre.length)    b = b.filter(x => x.genre && selGenre.includes(x.genre))
    if (selLangue.length)   b = b.filter(x => x.language && selLangue.includes(x.language))
    b = applyPrix(b, selPrix)
    if (selFormat.length)   b = b.filter(x => matchesFormat(x, selFormat))
    if (selReliure.length) b = b.filter(x => matchesReliure(x, selReliure))
    return b.length
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [baseBooks, selUniverse, selGenre, selLangue, selPrix, selFormat, selReliure])

  /* close panel on Escape (backdrop onClick gère le clic extérieur) */
  useEffect(() => {
    if (!showPanel) return
    function handler(e: KeyboardEvent) {
      if (e.key === 'Escape') setShowPanel(false)
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [showPanel])

  function handleReset() {
    setSelUniverse([])
    setSelGenre([])
    setSelLangue([])
    setSelPrix([])
    setSelFormat([])
    setSelReliure([])
  }

  function buildParams(q: string) {
    const params = new URLSearchParams()
    if (q.trim())           params.set('q',       q.trim())
    if (selUniverse.length) params.set('universe', selUniverse.join(','))
    if (selGenre.length)    params.set('genres',   selGenre.join(','))
    if (selLangue.length)   params.set('langues',  selLangue.join(','))
    if (selPrix.length)     params.set('prix',     selPrix.join(','))
    if (selFormat.length)   params.set('formats',  selFormat.join(','))
    if (selReliure.length)  params.set('reliures', selReliure.join(','))
    return params.toString()
  }

  function handleApply() {
    navigate(`/recherche?${buildParams(search)}`)
    setShowPanel(false)
  }

  function handleSearchKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key !== 'Enter') return
    const trimmed = search.trim()
    if (!trimmed && activeCount === 0) return

    const byIsbn = getCatalogueBooks().find(b => hasExactIsbn(b, trimmed))
    if (byIsbn) {
      navigate(`/livre/${byIsbn.id}`)
      setSearch('')
      return
    }

    navigate(`/recherche?${buildParams(search)}`)
    setSearch('')
  }

  return (
    <>
      <HeaderBar>
        <LogoWrap>
          <BurgerBtn onClick={onBurgerClick} aria-label="Ouvrir le menu">
            <span /><span /><span />
          </BurgerBtn>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none' }}>
            <Wordmark onDark size="sm" />
          </Link>
        </LogoWrap>

        <SearchContainer ref={containerRef}>
          <SearchGroup id="tour-search">
            <SearchIconWrap><IconSearch size={14} /></SearchIconWrap>
            <SearchInput
              id="header-search-input"
              type="search"
              placeholder="Titre, auteur, ISBN…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={handleSearchKey}
              aria-label="Recherche globale"
            />
            <SearchGroupDivider />
            <FilterIconBtn
              $active={showPanel || activeCount > 0}
              onClick={() => setShowPanel(v => !v)}
              aria-label="Filtres avancés"
              aria-expanded={showPanel}
            >
              <IconSliders />
              Filtres
              {activeCount > 0 && <ActiveBadge>{activeCount}</ActiveBadge>}
            </FilterIconBtn>
          </SearchGroup>
        </SearchContainer>

        <RightSection>
          <DesktopOnly>
            <NotificationBell />
          </DesktopOnly>

          <NavSeparator />

          {/* ─ Bouton Listes ─ */}
          <ListsBtn
            ref={listsBtnRef}
            $hasLists={lists.length > 0}
            onClick={toggleListsPanel}
            aria-label={`Mes listes : ${lists.length} liste${lists.length !== 1 ? 's' : ''}`}
          >
            <IconLists />
            <ListsLabel $show={lists.length > 0}>Listes</ListsLabel>
            {lists.length > 0 && (
              <ListsBadge>{lists.length}</ListsBadge>
            )}
          </ListsBtn>

          <CartBtn
            id="tour-cart"
            $hasItems={cartCount > 0}
            onClick={onCartClick}
            aria-label={`Panier : ${cartCount} article${cartCount !== 1 ? 's' : ''}`}
          >
            <IconCart size={16} filled={cartCount > 0} />
            <CartLabel>Panier</CartLabel>
            {cartCount > 0 && (
              <CartBadge>{cartCount > 99 ? '99+' : cartCount}</CartBadge>
            )}
          </CartBtn>
        </RightSection>
      </HeaderBar>

      {showPanel && createPortal(
        <FilterBackdrop onClick={() => setShowPanel(false)}>
          <FilterModal
            onClick={e => e.stopPropagation()}
            role="dialog"
            aria-label="Filtres de recherche avancée"
          >
            <FilterModalHeader>
              <FilterModalTitle>Filtres de recherche</FilterModalTitle>
              <FilterModalClose onClick={() => setShowPanel(false)} aria-label="Fermer les filtres">✕</FilterModalClose>
            </FilterModalHeader>

            <FilterModalBody>
              <PanelSection>
                <PanelLabel>Thématique</PanelLabel>
                <ChipGroup>
                  {UNIVERSES.map(u => (
                    <Chip
                      key={u}
                      $active={selUniverse.includes(u)}
                      disabled={!availableUniverses.has(u)}
                      onClick={() => {
                        const next = toggle(selUniverse, u)
                        setSelUniverse(next)
                        if (!next.includes(u)) setSelGenre(prev => prev.filter(g => next.flatMap(nu => GENRE_BY_UNIVERSE[nu]).includes(g)))
                      }}
                    >
                      {u}
                    </Chip>
                  ))}
                </ChipGroup>
              </PanelSection>

              {selUniverse.length > 0 && (
                <PanelSection>
                  <PanelLabel>Genre</PanelLabel>
                  <ChipGroup>
                    {[...new Set(selUniverse.flatMap(u => GENRE_BY_UNIVERSE[u]))].map(g => (
                      <Chip
                        key={g}
                        $active={selGenre.includes(g)}
                        disabled={!availableGenres.has(g)}
                        onClick={() => setSelGenre(toggle(selGenre, g))}
                      >
                        {g}
                      </Chip>
                    ))}
                  </ChipGroup>
                </PanelSection>
              )}

              <PanelDivider />

              <PanelSection>
                <PanelLabel>Langue</PanelLabel>
                <ChipGroup>
                  {LANGUAGES.map(l => (
                    <Chip
                      key={l}
                      $active={selLangue.includes(l)}
                      disabled={!availableLangues.has(l)}
                      onClick={() => setSelLangue(toggle(selLangue, l))}
                    >
                      {l}
                    </Chip>
                  ))}
                </ChipGroup>
              </PanelSection>

              <PanelSection>
                <PanelLabel>Prix</PanelLabel>
                <ChipGroup>
                  {PRICE_RANGES.map(r => (
                    <Chip
                      key={r.label}
                      $active={selPrix.includes(r.label)}
                      disabled={!availablePrix.has(r.label)}
                      onClick={() => setSelPrix(toggle(selPrix, r.label))}
                    >
                      {r.label}
                    </Chip>
                  ))}
                </ChipGroup>
              </PanelSection>

              <PanelSection>
                <PanelLabel>Format</PanelLabel>
                <ChipGroup>
                  {FORMATS.map(f => (
                    <Chip
                      key={f}
                      $active={selFormat.includes(f)}
                      disabled={!availableFormats.has(f)}
                      onClick={() => setSelFormat(toggle(selFormat, f))}
                    >
                      {f}
                    </Chip>
                  ))}
                </ChipGroup>
              </PanelSection>

              {/* Axe distinct du precedent : un grand format est presque
                  toujours broche, les 2 se cumulent au lieu de s'exclure. */}
              <PanelSection>
                <PanelLabel>Reliure</PanelLabel>
                <ChipGroup>
                  {RELIURES_LABELS.map(r => (
                    <Chip
                      key={r}
                      $active={selReliure.includes(r)}
                      disabled={!availableReliures.has(r)}
                      onClick={() => setSelReliure(toggle(selReliure, r))}
                    >
                      {r}
                    </Chip>
                  ))}
                </ChipGroup>
              </PanelSection>

              <PanelDivider />
            </FilterModalBody>

            <FilterModalFooter>
              <ResetLink onClick={handleReset}>Réinitialiser les filtres</ResetLink>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <ResultCount>
                  {filteredCount}{' '}
                  <ResultCountSub>ouvrage{filteredCount !== 1 ? 's' : ''}</ResultCountSub>
                </ResultCount>
                <ApplyBtn onClick={handleApply}>Voir les résultats</ApplyBtn>
              </div>
            </FilterModalFooter>
          </FilterModal>
        </FilterBackdrop>,
        document.body
      )}

      {showListsPanel && createPortal(
        <ListsPanel
          ref={listsPanelRef}
          $top={listsPanelPos.top}
          $right={listsPanelPos.right}
          role="dialog"
          aria-label="Mes listes de commandes"
        >
          {selectedListId ? (() => {
            const list = lists.find(l => l.id === selectedListId)
            if (!list) { setSelectedListId(null); return null }
            const prenoms = [...new Set(list.items.map(i => i.addedBy).filter(Boolean) as string[])]
            const visibleItems = filterPrenom
              ? list.items.filter(i => i.addedBy === filterPrenom)
              : list.items
            return (
              <>
                <DetailHead>
                  <BackBtn onClick={() => { setSelectedListId(null); setFilterPrenom(null) }} aria-label="Retour">←</BackBtn>
                  <DetailTitle>{list.name}</DetailTitle>
                  <ListsPanelClose onClick={() => { setShowListsPanel(false); setSelectedListId(null); setFilterPrenom(null) }} aria-label="Fermer">✕</ListsPanelClose>
                </DetailHead>
                {prenoms.length >= 2 && (
                  <PrenomsBar>
                    <PrenomChip $active={filterPrenom === null} onClick={() => setFilterPrenom(null)}>
                      Tous
                    </PrenomChip>
                    {prenoms.map(p => (
                      <PrenomChip
                        key={p}
                        $active={filterPrenom === p}
                        onClick={() => setFilterPrenom(prev => prev === p ? null : p)}
                      >
                        {p}
                      </PrenomChip>
                    ))}
                  </PrenomsBar>
                )}
                <ListsPanelBody>
                  {visibleItems.length === 0 ? (
                    <ListsPanelEmpty>Aucun titre ajouté par {filterPrenom}.</ListsPanelEmpty>
                  ) : (
                    visibleItems.map(({ book, addedBy }) => (
                      <BookRow key={book.id} onClick={() => { navigate(`/livre/${book.id}`); setShowListsPanel(false); setSelectedListId(null) }}>
                        <BookRowCover>
                          <span style={{ fontSize: 20 }}>📖</span>
                        </BookRowCover>
                        <BookRowInfo>
                          {/* Le lien navigue, il ferme donc le panneau comme le fait la ligne. */}
                          <BookRowTitle
                            to={`/livre/${book.id}`}
                            onClick={e => { e.stopPropagation(); setShowListsPanel(false); setSelectedListId(null) }}
                          >{book.title}</BookRowTitle>
                          <BookRowAuthor>{book.authors.join(', ')}</BookRowAuthor>
                          <BookRowIsbn>{book.isbn}</BookRowIsbn>
                          {addedBy && <BookRowAddedBy>{addedBy}</BookRowAddedBy>}
                          {isInCart(cartItems, book.id) && (
                            <BookRowInCart>✓ Ajouté au panier</BookRowInCart>
                          )}
                        </BookRowInfo>
                        <BookRowCartBtn
                          onClick={e => { e.stopPropagation(); requestAddToCart([book]) }}
                          aria-label={`Ajouter ${book.title} au panier`}
                          title="Ajouter au panier"
                        >
                          <IconCart size={16} filled={false} />
                        </BookRowCartBtn>
                        <BookRowRemove
                          onClick={e => { e.stopPropagation(); removeFromList(list.id, book.id) }}
                          aria-label={`Retirer ${book.title}`}
                          title="Retirer de la liste"
                        >
                          <IconTrash size={12} />
                        </BookRowRemove>
                      </BookRow>
                    ))
                  )}
                </ListsPanelBody>
                <DetailFooter>
                  {list.items.length > 0 && (
                    <AddAllBtn
                      onClick={() => requestAddToCart(list.items.map(i => i.book))}
                    >
                      <IconCart size={16} filled={false} />
                      Tout ajouter au panier
                    </AddAllBtn>
                  )}
                  <ExportCsvBtn
                    onClick={() => {
                      const headers = ['ISBN', 'Titre', 'Auteur', 'Prix TTC', 'Date parution', 'Nom de la liste', 'Ajouté par']
                      const rows = list.items.map(({ book, addedBy }) => [
                        book.isbn,
                        book.title,
                        book.authors.join(', '),
                        book.priceTTC.toFixed(2).replace('.', ','),
                        book.publicationDate,
                        list.name,
                        addedBy ?? '',
                      ])
                      exportToCSV(`${list.name.replace(/[^a-z0-9]/gi, '_')}.csv`, headers, rows)
                    }}
                    aria-label={`Exporter la liste "${list.name}" en CSV`}
                    title="Exporter en CSV"
                  >
                    ↓ Exporter la liste (.csv)
                  </ExportCsvBtn>
                </DetailFooter>
              </>
            )
          })() : (
            <>
              <ListsPanelHead>
                <ListsPanelTitle>Mes listes ({lists.length})</ListsPanelTitle>
                <ListsPanelClose onClick={() => setShowListsPanel(false)} aria-label="Fermer">✕</ListsPanelClose>
              </ListsPanelHead>
              <ListsPanelBody>
                {lists.length === 0 ? (
                  <ListsPanelEmpty>Aucune liste créée.<br />Cliquez sur ★ sur un livre pour commencer.</ListsPanelEmpty>
                ) : (
                  lists.map(list => (
                    <ListRow key={list.id} onClick={() => setSelectedListId(list.id)}>
                      <ListRowIcon><IconStarSmall /></ListRowIcon>
                      <ListRowInfo>
                        <ListRowName
                          onClick={e => { e.stopPropagation(); setSelectedListId(list.id) }}
                          aria-label={`Ouvrir la liste ${list.name}`}
                        >{list.name}</ListRowName>
                        <ListRowCount>{list.items.length} titre{list.items.length !== 1 ? 's' : ''}</ListRowCount>
                      </ListRowInfo>
                      <ListRowDelete
                        onClick={e => { e.stopPropagation(); setConfirmDeleteId(list.id) }}
                        aria-label={`Supprimer la liste ${list.name}`}
                        title="Supprimer cette liste"
                      >
                        <IconTrash size={12} />
                      </ListRowDelete>
                    </ListRow>
                  ))
                )}
              </ListsPanelBody>
            </>
          )}
        </ListsPanel>,
        document.body
      )}

      {(() => {
        const target = confirmDeleteId ? lists.find(l => l.id === confirmDeleteId) : null
        return (
          <ConfirmDialog
            open={!!confirmDeleteId}
            title="Supprimer la liste ?"
            message={target ? `« ${target.name} » et ses ${target.items.length} titre${target.items.length !== 1 ? 's' : ''} seront supprimés.` : ''}
            confirmLabel="Supprimer"
            destructive
            onConfirm={() => { if (confirmDeleteId) { deleteList(confirmDeleteId); setConfirmDeleteId(null) } }}
            onCancel={() => setConfirmDeleteId(null)}
          />
        )
      })()}

      <NotedTitleModal
        open={!!pendingNoted}
        message={pendingNoted ? buildNotedMessage(pendingNoted) : undefined}
        onConfirm={() => { if (pendingNoted) addBooksToCart(pendingNoted); setPendingNoted(null) }}
        onCancel={() => setPendingNoted(null)}
      />
    </>
  )
}
