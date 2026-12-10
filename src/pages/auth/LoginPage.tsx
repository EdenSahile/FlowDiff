import { useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useLocation } from 'react-router-dom'
import styled from 'styled-components'
import { useAuth } from '@/hooks/useAuth'
import { loginSchema, getZodErrors, getSafeRedirectPath, type LoginInput } from '@/lib/authUtils'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { DemoBanner } from '@/components/ui/DemoBanner'
import { Wordmark } from '@/components/brand/Wordmark'
import { theme } from '@/lib/theme'
import {
  AuthLogo,
  AuthTitle,
  AuthSubtitle,
  AuthForm,
  AuthError,
  AuthLink,
  PasswordWrapper,
  SplitPage,
  BrandPanel,
  BrandPanelDotGrid,
  BrandLine,
  BrandName,
  BrandTagline,
  BrandHeadline,
  BrandSub,
  BrandStatsRow,
  BrandStatItem,
  BrandStatNum,
  BrandStatLabel,
  BrandStatSep,
  BrandQuote,
  BrandFooter,
  FormPanel,
  FormPanelInner,
  DemoAccountBox,
  DemoAccountTitle,
  DemoAccountText,
} from '@/components/auth/AuthLayout'

/* ── Blocked modal ── */
const Overlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 24px;
`

const Modal = styled.div`
  background: ${({ theme }) => theme.colors.white};
  border-radius: ${({ theme }) => theme.radii.xl};
  padding: 32px 28px 24px;
  max-width: 360px;
  width: 100%;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18);
  text-align: center;
`

const ModalIcon = styled.div`
  width: 52px;
  height: 52px;
  background: #FFF3E0;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 16px;
  font-size: 24px;
`

const ModalTitle = styled.p`
  font-size: 1rem;
  font-weight: 700;
  color: ${({ theme }) => theme.colors.navy};
  margin-bottom: 8px;
`

const ModalBody = styled.p`
  font-size: 0.875rem;
  color: ${({ theme }) => theme.colors.gray[600]};
  line-height: 1.5;
  margin-bottom: 24px;
`

const ModalClose = styled.button`
  background: ${({ theme }) => theme.colors.navy};
  color: ${({ theme }) => theme.colors.white};
  border: none;
  border-radius: ${({ theme }) => theme.radii.md};
  padding: 11px 32px;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;

  &:hover {
    background: ${({ theme }) => theme.colors.primaryHover};
  }
`

function BlockedModal({ message, onClose }: { message: string; onClose: () => void }) {
  return createPortal(
    <Overlay onClick={onClose}>
      <Modal onClick={e => e.stopPropagation()}>
        <ModalIcon>🔒</ModalIcon>
        <ModalTitle>Accès restreint</ModalTitle>
        <ModalBody>{message}</ModalBody>
        <ModalClose onClick={onClose}>Fermer</ModalClose>
      </Modal>
    </Overlay>,
    document.body
  )
}

/*
  Compte de démonstration, assumé. L'application est un front statique sans
  backend : ces identifiants partent de toute façon dans le bundle, qui est
  public, et ils n'ouvrent sur aucune donnée réelle. Les masquer et désactiver
  les champs ne protégeait rien et laissait le visiteur emprunter un compte
  sans savoir lequel ni pourquoi.
*/
const DEMO_ACCOUNT: LoginInput = { identifier: 'LIB001', password: 'Libraire123!' }

/* ── Page ── */
export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const from = getSafeRedirectPath((location.state as { from?: string } | null)?.from)

  const [form, setForm] = useState<LoginInput>(DEMO_ACCOUNT)
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof LoginInput, string>>>({})
  const [serverError, setServerError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [blockedMsg, setBlockedMsg] = useState<string | null>(null)

  const handleChange = (field: keyof LoginInput) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }))
    if (fieldErrors[field]) setFieldErrors((prev) => ({ ...prev, [field]: undefined }))
    if (serverError) setServerError('')
  }

  const handleSubmit = async (e?: React.FormEvent | React.MouseEvent | React.KeyboardEvent) => {
    e?.preventDefault()

    const result = loginSchema.safeParse(form)
    if (!result.success) {
      setFieldErrors(getZodErrors(result))
      return
    }

    setIsSubmitting(true)
    setServerError('')

    const res = await login(result.data)

    if (!res.success) {
      if (res.fieldErrors) setFieldErrors(res.fieldErrors as Partial<Record<keyof LoginInput, string>>)
      else setServerError(res.error ?? 'Erreur de connexion.')
      setIsSubmitting(false)
      return
    }

    navigate(from, { replace: true })
  }

  return (
    <>
    <SplitPage>
      <BrandPanel>
        <BrandPanelDotGrid />
        <div style={{ position: 'relative', zIndex: 1 }}>
          <BrandLine />
          <BrandName>Flow<span>Diff</span></BrandName>
          <BrandTagline>La plateforme des libraires</BrandTagline>

          <BrandHeadline>
            La relation<br />diffuseur-libraire,<br />
            <em>simplifiée.</em>
          </BrandHeadline>

          <BrandSub>
            Commandez en ligne ou par EDI, consultez vos statistiques et gérez vos retours. La plateforme B2B pensée pour les libraires.
          </BrandSub>

          <BrandStatsRow>
            <BrandStatItem>
              <BrandStatNum>18 000+</BrandStatNum>
              <BrandStatLabel>Références</BrandStatLabel>
            </BrandStatItem>
            <BrandStatSep />
            <BrandStatItem>
              <BrandStatNum>400+</BrandStatNum>
              <BrandStatLabel>Points de vente</BrandStatLabel>
            </BrandStatItem>
            <BrandStatSep />
            <BrandStatItem>
              <BrandStatNum>J+5</BrandStatNum>
              <BrandStatLabel>Livraison</BrandStatLabel>
            </BrandStatItem>
          </BrandStatsRow>
        </div>

        <BrandQuote>
          <p>"On gagne un temps fou sur les commandes. Enfin un outil pensé pour nous."</p>
          <cite>— Librairie fictive, Paris 10e</cite>
        </BrandQuote>

        <BrandFooter>© 2026 FlowDiff : Accès réservé aux libraires</BrandFooter>
      </BrandPanel>

      <FormPanel>
        <FormPanelInner>
          <AuthLogo>
            <Wordmark size="lg" showBaseline responsiveOnDark />
          </AuthLogo>

          <AuthTitle>Connexion</AuthTitle>
          <AuthSubtitle>Accès réservé aux libraires professionnels.</AuthSubtitle>

          <DemoAccountBox aria-labelledby="demo-account-title">
            <DemoAccountTitle id="demo-account-title">Compte de démonstration</DemoAccountTitle>
            <DemoAccountText>
              Cette application est une démonstration sur données fictives. Les identifiants sont pré-remplis ci-dessous et volontairement visibles dans le code front : il n'y a ni backend ni donnée réelle à protéger.
            </DemoAccountText>
          </DemoAccountBox>

          {serverError && <AuthError role="alert">{serverError}</AuthError>}

          <AuthForm>
            <Input
              id="identifier"
              label="Code client ou email"
              type="text"
              placeholder="Votre code client ou email"
              value={form.identifier}
              onChange={handleChange('identifier')}
              error={fieldErrors.identifier}
              autoComplete="off"
              autoFocus
              readOnly
              onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
            />

            <div>
              <PasswordWrapper>
                <Input
                  id="password"
                  label="Mot de passe"
                  type="password"
                  placeholder="••••••••"
                  value={form.password}
                  onChange={handleChange('password')}
                  error={fieldErrors.password}
                  autoComplete="off"
                  readOnly
                  onKeyDown={(e) => e.key === 'Enter' && handleSubmit(e)}
                />
              </PasswordWrapper>
            </div>

            <div style={{ textAlign: 'right', marginTop: '-4px' }}>
              <a
                href="#"
                onClick={e => { e.preventDefault(); setBlockedMsg('La réinitialisation de mot de passe a été bloquée.') }}
                style={{ fontSize: '0.875rem', color: theme.colors.navy, textDecoration: 'underline', cursor: 'pointer' }}
              >
                Mot de passe oublié ?
              </a>
            </div>

            <Button type="button" $fullWidth disabled={isSubmitting} onClick={handleSubmit}>
              {isSubmitting ? 'Connexion…' : 'Se connecter'}
            </Button>
          </AuthForm>

          <AuthLink>
            <a
              href="#"
              onClick={e => { e.preventDefault(); setBlockedMsg('La création de compte a été bloquée.') }}
            >
              Demander un accès
            </a>
          </AuthLink>

        </FormPanelInner>
      </FormPanel>

      {blockedMsg && <BlockedModal message={blockedMsg} onClose={() => setBlockedMsg(null)} />}
    </SplitPage>
    <DemoBanner />
    </>
  )
}
