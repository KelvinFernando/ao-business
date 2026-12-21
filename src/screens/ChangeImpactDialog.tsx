import { Alert, DialogButton, Modal } from '../components/ui'
export function ChangeImpactDialog(inputProps: {
  changeLabel: string
  sectionLabel: string
  question: string
  onKeep: () => void
  onSave: () => void
}) {
  return (
    <Modal
      title="This change affects another section"
      class="change-impact-dialog"
      onClose={inputProps.onKeep}
      footer={
        <>
          <DialogButton variant="secondary" onClick={inputProps.onKeep}>
            Keep my old answer
          </DialogButton>
          <DialogButton onClick={inputProps.onSave}>Save and answer now</DialogButton>
        </>
      }
    >
      <p>{inputProps.changeLabel} We’ll need 1 more answer before you can sign.</p>
      <Alert tone="warning" title={`${inputProps.sectionLabel} · 1 new question`}>
        {inputProps.question}
      </Alert>
      <p class="small muted">Everything else stays complete. Review and sign will unlock again once you answer.</p>
    </Modal>
  )
}
