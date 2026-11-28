import styled, { css } from 'styled-components'
import { mq } from '@/lib/responsive'

type WordmarkSize = 'sm' | 'md' | 'lg'

interface WordmarkProps {
  onDark?: boolean
  responsiveOnDark?: boolean
  size?: WordmarkSize
  showBaseline?: boolean
}

const sizes: Record<WordmarkSize, { font: string; letterSpacing: string; tagFont: string; tagPad: string; tagBorder: string; baselineFont: string }> = {
  lg: { font: '38px', letterSpacing: '-1.2px', tagFont: '11px', tagPad: '3px 7px', tagBorder: '1.5px', baselineFont: '12px' },
  md: { font: '26px', letterSpacing: '-0.8px', tagFont: '9px',  tagPad: '2px 5px', tagBorder: '1.5px', baselineFont: '10px' },
  sm: { font: '18px', letterSpacing: '-0.5px', tagFont: '7px',  tagPad: '2px 4px', tagBorder: '1px',   baselineFont: '8px'  },
}

const Wrap = styled.div`
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  user-select: none;
  flex-shrink: 0;
`

const Row = styled.div`
  display: flex;
  align-items: baseline;
  gap: 8px;
`

const Text = styled.span<{ $size: WordmarkSize; $onDark: boolean; $responsiveOnDark?: boolean }>`
  font-size: ${({ $size }) => sizes[$size].font};
  font-weight: 800;
  letter-spacing: ${({ $size }) => sizes[$size].letterSpacing};
  line-height: 1;
  color: ${({ $onDark, theme }) => ($onDark ? theme.colors.white : theme.colors.navy)};
  ${({ $responsiveOnDark, theme }) => $responsiveOnDark && css`
    color: ${theme.colors.white};
    ${mq.md} { color: ${theme.colors.navy}; }
  `}
`

/*
  Le logo porte l'or du thème, le même que partout ailleurs dans l'app, et le
  garde quel que soit son fond : deux ors voisins se remarquaient, notamment
  sur la page de connexion où le wordmark surplombe des chiffres en `accent`.

  Il donne 5,22 sur navy et 2,21 sur fond clair. Le second est assumé : WCAG
  1.4.3 exempte le texte appartenant à un logo ou à un nom de marque, et le
  scan axe l'exclut par l'attribut data-logotype porté ici. L'exemption
  s'arrête au logo, la baseline en dessous restant du texte courant.
*/
const Diff = styled.span`
  color: ${({ theme }) => theme.colors.accent};
`

const ProTag = styled.span<{ $size: WordmarkSize }>`
  font-size: ${({ $size }) => sizes[$size].tagFont};
  font-weight: 700;
  letter-spacing: 2px;
  text-transform: uppercase;
  padding: ${({ $size }) => sizes[$size].tagPad};
  border-radius: ${({ theme }) => theme.radii.sm};
  line-height: 1;
  flex-shrink: 0;
  color: ${({ theme }) => theme.colors.accent};
  border: ${({ $size }) => sizes[$size].tagBorder} solid ${({ theme }) => theme.colors.accent};
`

/*
  La baseline était en rgba, donc aplatie par le navigateur sur son fond : son
  contraste réel n'apparaissait nulle part. Elle prend 2 couleurs opaques,
  calculables, qui tiennent le seuil sur leur fond respectif.
*/
const Baseline = styled.span<{ $size: WordmarkSize; $onDark: boolean; $responsiveOnDark?: boolean }>`
  font-size: ${({ $size }) => sizes[$size].baselineFont};
  font-weight: 500;
  letter-spacing: 0.3px;
  color: ${({ $onDark, theme }) => ($onDark ? theme.colors.mutedOnNavy : theme.colors.gray[600])};
  ${({ $responsiveOnDark, theme }) => $responsiveOnDark && css`
    color: ${theme.colors.mutedOnNavy};
    ${mq.md} { color: ${theme.colors.gray[600]}; }
  `}
`

export function Wordmark({ onDark = false, responsiveOnDark = false, size = 'md', showBaseline = false }: WordmarkProps) {
  return (
    <Wrap>
      <Row>
        <Text $size={size} $onDark={onDark} $responsiveOnDark={responsiveOnDark}>
          Flow<Diff data-logotype>Diff</Diff>
        </Text>
        <ProTag $size={size} data-logotype>PRO</ProTag>
      </Row>
      {showBaseline && (
        <Baseline $size={size} $onDark={onDark} $responsiveOnDark={responsiveOnDark}>
          La diffusion au service des libraires.
        </Baseline>
      )}
    </Wrap>
  )
}
