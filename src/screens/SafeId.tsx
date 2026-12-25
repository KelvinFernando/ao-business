import { Switch, Match } from 'solid-js'
import { useState, type ViewContent } from '../runtime'
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@ui-sdk/solid/collapsible'
import { Button as UiButton } from '@ui-sdk/solid/button'
import { useLocation } from '../runtime'
import {
  Check,
  ChevronRight,
  IdCard,
  Landmark,
  LockKeyhole,
  MessageSquare,
  Minus,
  Plus,
  ShieldCheck,
  Smartphone,
} from '../icons'
import { ActionBar, Alert, Button, Field, LinkButton, Modal } from '../components/ui'
import { sectionConfigs } from '../flow/sections'
import { text, useApp } from '../state/AppState'
import { PageHeader } from './shared'
function QRCode() {
  return (
    <div class="qr" role="img" aria-label="QR code to continue identity verification on your phone">
      {Array.from(
        {
          length: 121,
        },
        (_, i) => (
          <i
            style={{
              opacity: (i * 17 + (i % 7) * 13) % 5 < 2 || i < 20 || i > 100 ? 1 : 0,
            }}
          />
        ),
      )}
    </div>
  )
}
function SafeIdMobileHandoffModal(inputProps: {
  defaultPhone: string
  onClose: () => void
  onComplete: (via: 'sms' | 'qr') => void
}) {
  const [phone, setPhone] = useState(inputProps.defaultPhone)
  const [error, setError] = useState<string | undefined>()
  const sendLink = () => {
    if (phone().replace(/\D/g, '').length < 10) {
      setError('Enter a valid 10-digit Canadian mobile number.')
      return
    }
    setError(undefined)
    inputProps.onComplete('sms')
  }
  return (
    <Modal
      title="Continue on your mobile phone to take your photos"
      onClose={inputProps.onClose}
      class="safeid-modal safeid-handoff-modal"
    >
      <div class="safeid-handoff-grid">
        <div class="safeid-handoff-col">
          <span class="safeid-hero-icon" aria-hidden="true">
            <Smartphone size={32} />
          </span>
          <h3 class="safeid-handoff-heading">Send me an SMS</h3>
          <p class="small muted">A secure link will be sent to you by text</p>
          <div class="safeid-handoff-field">
            <Field
              id="safeid-mobile-number"
              label="Mobile number"
              type="tel"
              width="full"
              placeholder="Enter your mobile number"
              value={phone()}
              onChange={(value) => {
                setPhone(value)
                if (error()) setError(undefined)
              }}
              helper="Only Canadian numbers are accepted"
              helperPosition="after"
              error={error()}
            />
          </div>
          <Button onClick={sendLink}>Send me the link</Button>
        </div>

        <div class="safeid-handoff-or" aria-hidden="true">
          <span>OR</span>
        </div>

        <div class="safeid-handoff-col">
          <QRCode />
          <h3 class="safeid-handoff-heading">Scan the QR code</h3>
          <ol class="safeid-handoff-steps">
            <li>1. Open your phone’s camera app</li>
            <li>2. Point your phone at the QR code. You’ll be redirected automatically to the next step.</li>
          </ol>
          <LinkButton onClick={() => inputProps.onComplete('qr')}>Simulate mobile scan complete</LinkButton>
        </div>
      </div>
    </Modal>
  )
}
function SafeIdMethodHeroCard(inputProps: {
  icon: ViewContent
  title: string
  lead?: string
  bullets: string[]
  note?: string
  steps: ViewContent
}) {
  const [open, setOpen] = useState(false)
  return (
    <section class="card safeid-hero-card">
      <div class="safeid-hero-row">
        <span class="safeid-hero-icon" aria-hidden="true">
          {inputProps.icon}
        </span>
        <div class="safeid-hero-copy">
          <h2>{inputProps.title}</h2>
          {inputProps.lead && <p>{inputProps.lead}</p>}
          <ul class="check-list">
            {inputProps.bullets.map((item) => (
              <li>
                <Check size={16} aria-hidden="true" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
          {inputProps.note && <p class="small muted">{inputProps.note}</p>}
        </div>
      </div>
      <Collapsible class="safeid-steps-collapsible" open={open()} onOpenChange={setOpen}>
        <CollapsibleTrigger class="safeid-steps-trigger">
          <span>Read the steps carefully</span>
          {open() ? <Minus size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
        </CollapsibleTrigger>
        <CollapsiblePanel class="safeid-steps-panel">{inputProps.steps}</CollapsiblePanel>
      </Collapsible>
    </section>
  )
}
function SafeIdConsentList(inputProps: {
  items: {
    icon: ViewContent
    title: string
    body: string
  }[]
  footerLines: ViewContent[]
}) {
  return (
    <div class="safeid-consent">
      <h2 class="safeid-consent-title">Consent to verify your identity remotely</h2>
      <div class="safeid-consent-list">
        {inputProps.items.map((item) => (
          <div class="safeid-consent-item">
            <span class="safeid-consent-icon" aria-hidden="true">
              {item.icon}
            </span>
            <div class="stack-xs">
              <strong class="small">{item.title}</strong>
              <p class="small muted">{item.body}</p>
            </div>
          </div>
        ))}
      </div>
      <div class="safeid-consent-footer">
        {inputProps.footerLines.map((line, _index) => (
          <p class="small">{line}</p>
        ))}
      </div>
    </div>
  )
}
export function SafeIdLandingScreen(inputProps: {
  signer?: boolean
  variant?: 'default' | 'error' | 'one-option'
  onPhoto?: () => void
}) {
  const _App = useApp()
  const { go } = _App
  const location = useLocation()
  const jumpOpts = location.state?.prototypeJump
    ? {
        prototypeJump: true,
      }
    : undefined
  const queryVariant = new URLSearchParams(location.search).get('v')
  const variant = () =>
    inputProps.variant ??
    (queryVariant === 'error' ? 'error' : queryVariant === 'one-option' ? 'one-option' : 'default')
  const photoDisabled = () => variant() === 'error'
  const chooseBranch = () => {
    _App.setIdvResult('assisted', inputProps.signer)
    if (inputProps.signer) return go('11-7-signer-agreement', 'default', jumpOpts)
    _App.setSection('you_id', { status: 'complete' })
    go('07-1-tax-residency', 'default', jumpOpts)
  }
  return (
    <>
      {variant() === 'error' && (
        <Alert tone="error" title="Sorry, we couldn’t verify your identity">
          Select another verification method.
        </Alert>
      )}
      <PageHeader
        eyebrow={(inputProps.signer ?? false) ? 'Step 3 of 4' : `${sectionConfigs.you_id.label} · Part 2 of 2`}
        title="Verify your identity"
        lead={
          variant() === 'error'
            ? 'To help protect against identity theft, we verify your identity securely.'
            : 'We need to verify your identity for security reasons.'
        }
      />
      <div class="stack-sm">
        <p class="safeid-choose-label">Choose the verification method that works best for you:</p>
        <div class="card safeid-method-card">
          <UiButton
            class={`safeid-method-row ${photoDisabled() ? 'disabled' : ''}`}
            disabled={photoDisabled()}
            onClick={inputProps.onPhoto ?? (() => go('06-2-idv-photo', 'default', jumpOpts))}
          >
            <span class="safeid-icon-badge" aria-hidden="true">
              <IdCard size={24} />
            </span>
            <span class="safeid-method-copy">
              <span class="safeid-method-title">Take a photo of a piece of ID and a photo of yourself</span>
              <span class="small muted">We’ll compare the two photos to verify your identity.</span>
            </span>
            <ChevronRight size={20} class="safeid-method-chevron" aria-hidden="true" />
          </UiButton>
          <UiButton class="safeid-method-row" onClick={chooseBranch}>
            <span class="safeid-icon-badge" aria-hidden="true">
              <Landmark size={24} />
            </span>
            <span class="safeid-method-copy">
              <span class="safeid-method-title">Continue and verify at a branch</span>
              <span class="small muted">
                After you {inputProps.signer ? 'sign' : 'submit your application'}, you’ll need to visit a National Bank
                branch with valid photo ID to verify your identity.
              </span>
            </span>
            <ChevronRight size={20} class="safeid-method-chevron" aria-hidden="true" />
          </UiButton>
        </div>
      </div>
      <div class="safeid-secure-row">
        <ShieldCheck size={20} class="safeid-secure-icon" aria-hidden="true" />
        <div class="stack-xs">
          <strong class="small">Secure space</strong>
          <p class="small muted">Your data is encrypted and verified securely.</p>
        </div>
      </div>
      <ActionBar back={(inputProps.signer ?? false) ? '11-5-signer-personal-info' : '06-0-personal-info'} />
    </>
  )
}
export function SafeIdPhotoScreen(inputProps: { signer?: boolean; onBack?: () => void; onStart?: () => void }) {
  const _App2 = useApp()
  const { go, set, setIdvResult } = _App2
  const location = useLocation()
  const jumpOpts = location.state?.prototypeJump
    ? {
        prototypeJump: true,
      }
    : undefined
  const [handoffOpen, setHandoffOpen] = useState(false)
  const defaultPhone = () =>
    (inputProps.signer ?? false)
      ? text(_App2.state.data.signerMobile, '(514) 555-0177')
      : text(_App2.state.data.mobile, '(514) 555-0142')
  const handleStart = () => {
    set('safeIdMethod', 'photo')
    setHandoffOpen(true)
  }
  const handleHandoffComplete = () => {
    setHandoffOpen(false)
    setIdvResult('verified', inputProps.signer)
    if (inputProps.onStart) {
      inputProps.onStart()
      return
    }
    go((inputProps.signer ?? false) ? '11-7-signer-agreement' : '06-4-idv-verified', 'default', jumpOpts)
  }
  return (
    <>
      <PageHeader
        eyebrow={(inputProps.signer ?? false) ? 'Step 3 of 4' : `${sectionConfigs.you_id.label} · Part 2 of 2`}
        title="Verify your identity"
      />
      <SafeIdMethodHeroCard
        icon={<Smartphone size={32} />}
        title="You chose to take photos with your mobile phone:"
        bullets={['Take a photo of an accepted piece of ID', 'Then take a photo of yourself']}
        note="We’ll compare both photos and the information you provided to verify your identity."
        steps={
          <div class="stack-sm">
            <div class="stack-xs">
              <strong class="small">Here are the steps to verify your identity:</strong>
              <ol class="safeid-steps-list">
                <li>We’ll ask you to take a photo of one of your pieces of ID. See the list of accepted ID below.</li>
                <li>
                  Next, we’ll ask you to take a photo of yourself with your mobile phone. If you started your
                  application on a computer, we’ll send you a text message so you can continue on your mobile phone.
                </li>
                <li>
                  We compare both photos and the information you provided to confirm it’s really you. Afterwards, we
                  delete the photos.
                </li>
              </ol>
            </div>
            <div class="stack-xs">
              <strong class="small">Accepted pieces of ID:</strong>
              <p class="small muted">
                Only government-issued ID from a federal, provincial, or territorial government is valid:
              </p>
              <ul class="safeid-bullet-list">
                <li>Canadian passport</li>
                <li>Canadian driver’s licence</li>
                <li>Permanent resident card</li>
                <li>Provincial or federal ID card (except Quebec)</li>
                <li>Health insurance card (new model with photo)</li>
              </ul>
            </div>
          </div>
        }
      />
      <SafeIdConsentList
        items={[
          {
            icon: <IdCard size={20} />,
            title: 'Taking photos',
            body: 'The photo of your ID will not be used for any other purpose and will be deleted once the comparison is complete.',
          },
          {
            icon: <ShieldCheck size={20} />,
            title: 'Data encrypted and verified securely',
            body: 'We only retain the necessary information to comply with our legal obligation to verify your identity: name, verification date, document type, number, issuing territory or country, and expiry date.',
          },
          {
            icon: <MessageSquare size={20} />,
            title: 'Sending a text',
            body: 'You must agree to National Bank of Canada communicating with you by text message (short code: 262-258). Certain charges may apply depending on your phone plan. For details, consult National Bank’s Short Code Terms and Conditions.',
          },
        ]}
        footerLines={[
          <>
            By clicking <strong>Start</strong>, I confirm that I have read and understood the information above.
          </>,
        ]}
      />
      <ActionBar
        back={inputProps.onBack ?? (() => go('06-1-idv-get-ready', 'default', jumpOpts))}
        continueLabel="Start"
        onContinue={handleStart}
      />
      {handoffOpen() && (
        <SafeIdMobileHandoffModal
          defaultPhone={defaultPhone()}
          onClose={() => setHandoffOpen(false)}
          onComplete={handleHandoffComplete}
        />
      )}
    </>
  )
}
export function SafeIdFlinksScreen(inputProps: { signer?: boolean; smsError?: boolean; onContinue?: () => void }) {
  const _App4 = useApp()
  const { go } = _App4
  const location = useLocation()
  const jumpOpts = location.state?.prototypeJump
    ? {
        prototypeJump: true,
      }
    : undefined
  const smsError = () => inputProps.smsError ?? new URLSearchParams(location.search).get('v') === 'sms-error'
  const handleContinue = () => {
    if (inputProps.onContinue) {
      inputProps.onContinue()
      return
    }
    go('06-3f-idv-flinks-bank', 'default', jumpOpts)
  }
  return (
    <>
      {smsError() && (
        <Alert tone="warning" title="We could not send you a verification code by text">
          Use another financial institution to verify your identity instead.
        </Alert>
      )}
      <PageHeader
        eyebrow={(inputProps.signer ?? false) ? 'Step 3 of 4' : `${sectionConfigs.you_id.label} · Part 2 of 2`}
        title="Verify your identity"
        lead={smsError() ? undefined : 'One last step to complete this process.'}
      />
      <SafeIdMethodHeroCard
        icon={<Landmark size={32} />}
        title="Connect to another financial institution"
        bullets={[
          'You must hold a chequing or savings account in Canadian dollars',
          'Your sign-in credentials are not saved and will be processed securely',
          'We will compare your personal information with the information you provided.',
        ]}
        steps={
          <div class="stack-xs">
            <strong class="small">Here are the steps to verify your identity:</strong>
            <ol class="safeid-steps-list">
              <li>Select your Canadian financial institution from the secure connection window.</li>
              <li>Sign in using your online banking credentials. Your credentials are never stored.</li>
              <li>We confirm your personal information against the details in your application.</li>
            </ol>
          </div>
        }
      />
      <div class="action-bar">
        <LinkButton onClick={() => go('06-1-idv-get-ready', 'default', jumpOpts)}>Choose another method</LinkButton>
        <div class="action-group">
          <Button onClick={handleContinue}>Continue</Button>
        </div>
      </div>
    </>
  )
}
const FLINKS_INSTITUTIONS: {
  id: string
  name: string
  domain: string
  abbr: string
  bg: string
}[] = [
  {
    id: 'flinks',
    name: 'Flinks Capital',
    domain: 'flinks.com',
    abbr: 'FC',
    bg: '#0EA5E9',
  },
  {
    id: 'td',
    name: 'TD',
    domain: 'td.ca',
    abbr: 'TD',
    bg: '#008A20',
  },
  {
    id: 'cibc',
    name: 'CIBC',
    domain: 'cibc.com',
    abbr: 'CI',
    bg: '#B0112A',
  },
  {
    id: 'desjardins',
    name: 'Desjardins',
    domain: 'desjardins.com',
    abbr: 'DJ',
    bg: '#00874E',
  },
  {
    id: 'laurentian',
    name: 'Laurentian',
    domain: 'laurentianbank.ca',
    abbr: 'LB',
    bg: '#0B2D52',
  },
  {
    id: 'rbc',
    name: 'RBC',
    domain: 'rbcroyalbank.com',
    abbr: 'RB',
    bg: '#003D8E',
  },
  {
    id: 'scotiabank',
    name: 'Scotiabank',
    domain: 'scotiaonline.scotiabank.com',
    abbr: 'SB',
    bg: '#EC111A',
  },
  {
    id: 'tangerine',
    name: 'Tangerine',
    domain: 'tangerine.ca',
    abbr: 'TG',
    bg: '#EA6B20',
  },
]
export function SafeIdFlinksBankScreen(inputProps: { signer?: boolean; onBack?: () => void; onVerified?: () => void }) {
  const _App5 = useApp()
  const { go, set, setIdvResult } = _App5
  const location = useLocation()
  const jumpOpts = location.state?.prototypeJump
    ? {
        prototypeJump: true,
      }
    : undefined
  const selectInstitution = (name: string) => {
    set('safeIdInstitution', name)
    setIdvResult('verified', inputProps.signer)
    if (inputProps.onVerified) {
      inputProps.onVerified()
      return
    }
    go((inputProps.signer ?? false) ? '11-7-signer-agreement' : '06-4-idv-verified', 'default', jumpOpts)
  }
  return (
    <>
      <PageHeader
        eyebrow={(inputProps.signer ?? false) ? 'Step 3 of 4' : `${sectionConfigs.you_id.label} · Part 2 of 2`}
        title="Connect to your institution"
        lead="Select an institution below to authorize a secure connection."
      />
      <section class="card safeid-flinks-card">
        <div class="safeid-flinks-head">
          <span class="icon-circle grey" aria-hidden="true">
            <LockKeyhole size={20} />
          </span>
          <p class="small muted">Your sign-in credentials are never saved.</p>
        </div>
        <div class="safeid-flinks-list">
          {FLINKS_INSTITUTIONS.map((bank) => (
            <UiButton class="safeid-flinks-row" onClick={() => selectInstitution(bank.name)}>
              <span
                class="safeid-bank-badge"
                style={{
                  background: bank.bg,
                }}
                aria-hidden="true"
              >
                {bank.abbr}
              </span>
              <span class="safeid-method-copy">
                <span class="safeid-bank-name">{bank.name}</span>
                <span class="xsmall muted">{bank.domain}</span>
              </span>
              <ChevronRight size={18} class="safeid-method-chevron" aria-hidden="true" />
            </UiButton>
          ))}
        </div>
      </section>
      <div class="action-bar">
        <Button
          variant="secondary"
          onClick={() => (inputProps.onBack ? inputProps.onBack() : go('06-3d-idv-flinks', 'default', jumpOpts))}
        >
          Back
        </Button>
        <LinkButton onClick={() => go('06-1-idv-get-ready', 'default', jumpOpts)}>Choose another method</LinkButton>
      </div>
    </>
  )
}
export function SignerSafeIdScreen() {
  const _App6 = useApp()
  const { go } = _App6
  const [photo, setPhoto] = useState(false)
  return (
    <Switch fallback={<SafeIdLandingScreen signer onPhoto={() => setPhoto(true)} />}>
      <Match when={photo()}>
        <SafeIdPhotoScreen signer onBack={() => setPhoto(false)} onStart={() => go('11-7-signer-agreement')} />
      </Match>
    </Switch>
  )
}
