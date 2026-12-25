import { REMINDER_WAIT_HOURS, REVIEW_TIME } from '../config/placeholders'
import { AlertCircle, Check, Clock3, X } from '../icons'
import { useApp } from '../state/AppState'
import { formatDate, formatTime, submittedAt } from './dates'
import { Button, Card } from './ui'
type TrackerMode = 'waiting' | 'action' | 'review' | 'approved' | 'declined' | 'submitted'
/* Four stages for every mode, so 09.4, 10.1-10.5 and 11.8 share one vocabulary.
   Done and not-started stages keep their status word as visually hidden text. */
/* viewer 'signer' (11.8): the applicant submitted, so stage 1 names them and “(you)” marks the signer. */
export function StatusTracker(inputProps: {
  mode?: TrackerMode
  title?: string
  compact?: boolean
  viewer?: 'applicant' | 'signer'
  reminder?: boolean
}) {
  const _App2 = useApp()
  const at = () => submittedAt(_App2.state.submitted)
  const day = () => formatDate(at(), _App2.dateLanguage)
  const submitted = () => inputProps.mode === 'submitted'
  const branch = () => submitted() && _App2.state.data.branchVerification === true
  const signers = () =>
    _App2.state.people.filter(
      (person) => person.signer && (person.primary || _App2.state.data.structure !== 'Sole proprietorship'),
    )
  const hasSigned = (id: string) => _App2.state.data[id + 'Signed'] === true
  const signerCheckPending = () =>
    submitted() &&
    _App2.state.data.signerBranchVerification === true &&
    signers().some((person) => person.id === 'luc' && hasSigned(person.id))
  const reminded = (id: string) =>
    (inputProps.reminder && id === 'luc') || Number(_App2.state.data[id + 'ReminderUntil']) > Date.now()
  const remind = (id: string) => _App2.set(id + 'ReminderUntil', Date.now() + REMINDER_WAIT_HOURS * 3600000)
  const others = () => signers().filter((person) => !person.primary && !hasSigned(person.id))
  const applicant = () => _App2.state.people.find((person) => person.primary)
  const isYou = (person: { primary?: boolean }) =>
    (inputProps.viewer ?? 'applicant') === 'signer' ? !person.primary : Boolean(person.primary)
  const signersSigning = () =>
    (inputProps.mode ?? 'waiting') === 'waiting' ||
    (submitted() && (others().length > 0 || branch() || signerCheckPending()))
  const reviewing = () => inputProps.mode === 'review' || (submitted() && !signersSigning())
  const signed = () => (signersSigning() ? signers().length - others().length : signers().length)
  const active = () =>
    signersSigning()
      ? 1
      : (inputProps.mode ?? 'waiting') === 'approved' || (inputProps.mode ?? 'waiting') === 'declined'
        ? 4
        : 2
  const names = () => signers().map((person) => `${person.firstName} ${person.lastName}`)
  const namesSigned = () =>
    names().length > 1
      ? `${names().slice(0, -1).join(', ')} and ${names()[names().length - 1]} signed`
      : `${names()[0] ?? 'Everyone'} signed`
  const stages: () => {
    title: string
    state?: string
    detail?: string
  }[] = () => [
    {
      title:
        (inputProps.viewer ?? 'applicant') === 'signer'
          ? `${applicant()?.firstName ?? 'Marie'} submitted the application`
          : 'You submitted the application',
      state: `${day()}, ${formatTime(at())}`,
    },
    {
      title: branch() || signerCheckPending() ? 'Identity verification and signatures' : 'Signers verify and sign',
      state: signersSigning()
        ? branch()
          ? 'Branch visit required'
          : signerCheckPending()
            ? 'Identity check pending'
            : submitted()
              ? `${others().length} left`
              : `${signed()} of ${signers().length} done`
        : undefined,
      detail: signersSigning() ? undefined : namesSigned(),
    },
    {
      title: 'We review the application',
      state:
        (inputProps.mode ?? 'waiting') === 'action'
          ? 'Paused · waiting for you'
          : reviewing()
            ? 'In progress'
            : undefined,
      detail:
        (inputProps.mode ?? 'waiting') === 'action'
          ? 'Send the document we asked for. The date is in the request above.'
          : reviewing()
            ? 'We’re reviewing. Nothing is needed from you.'
            : signersSigning()
              ? `Starts after all signatures and identity checks are complete. Usually ${REVIEW_TIME}.`
              : undefined,
    },
    {
      title: 'Decision',
      state:
        (inputProps.mode ?? 'waiting') === 'approved'
          ? 'Approved'
          : (inputProps.mode ?? 'waiting') === 'declined'
            ? 'Not approved'
            : undefined,
      detail:
        (inputProps.mode ?? 'waiting') === 'declined'
          ? 'See “What you can do next” above.'
          : (inputProps.mode ?? 'waiting') === 'approved'
            ? undefined
            : (inputProps.viewer ?? 'applicant') === 'signer'
              ? `We email ${applicant()?.firstName ?? 'Marie'} and let you know the result.`
              : 'We email you and update this page.',
    },
  ]
  return (
    <Card class={`status-tracker ${inputProps.mode ?? 'waiting'}`} title={inputProps.title ?? 'Where things stand'}>
      <ol class="status-list">
        {stages().map((stage, index) => {
          const declined = (inputProps.mode ?? 'waiting') === 'declined' && index === 3
          const done = !declined && (index < active() || ((inputProps.mode ?? 'waiting') === 'approved' && index === 3))
          const current = index === active() && active() < 4
          const future = !done && !current && !declined
          const spoken = done ? 'Completed' : current ? 'In progress' : declined ? 'Not approved' : 'Not started'
          return (
            <li
              class={`status-stage ${done ? 'done' : ''} ${current ? 'current' : ''} ${future ? 'muted-stage' : ''}`}
              aria-current={current ? 'step' : undefined}
            >
              <div class="status-stage-icon">
                <span
                  class={`icon-circle ${done ? 'success' : current ? ((inputProps.mode ?? 'waiting') === 'action' ? 'action-current' : 'waiting-current') : declined ? 'declined' : 'pending'}`}
                >
                  {done ? (
                    <Check size={17} aria-hidden="true" />
                  ) : current ? (
                    (inputProps.mode ?? 'waiting') === 'action' ? (
                      <AlertCircle size={17} aria-hidden="true" />
                    ) : (
                      <Clock3 size={17} aria-hidden="true" />
                    )
                  ) : declined ? (
                    <X size={16} aria-hidden="true" />
                  ) : null}
                </span>
              </div>
              <div class="status-stage-content">
                <div class="row-between">
                  <span class="status-stage-title">
                    {stage.title}
                    <span class="sr-only"> · {spoken}</span>
                  </span>
                  {stage.state && (
                    <span class={`status-stage-state ${done ? 'completed' : declined ? 'declined' : ''}`}>
                      {stage.state}
                    </span>
                  )}
                </div>
                {stage.detail && (!(inputProps.compact ?? false) || current) && (
                  <p class="small muted">{stage.detail}</p>
                )}
                {signersSigning() && index === 1 && (
                  <ul class="tracker-signers">
                    {signers().map((person) => (
                      <li>
                        <span class="tracker-signer-name">
                          {person.firstName} {person.lastName}
                          {isYou(person) ? ' (you)' : ''}
                        </span>
                        <span class="small muted">
                          {person.primary
                            ? `Signed ${day()}`
                            : hasSigned(person.id)
                              ? 'Signed'
                              : `Invited ${day()} · not started`}
                        </span>
                        {submitted() && !person.primary && !hasSigned(person.id) && (
                          <span role="status">
                            {reminded(person.id) ? (
                              <span class="small">
                                Reminder sent. You can send another in {REMINDER_WAIT_HOURS} hours.
                              </span>
                            ) : (
                              <Button
                                small
                                variant="secondary"
                                aria-label={`Send reminder to ${person.firstName} ${person.lastName}`}
                                onClick={() => remind(person.id)}
                              >
                                Send reminder
                              </Button>
                            )}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}

