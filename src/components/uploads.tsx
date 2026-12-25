import { FileInput, FileInputDropzone, FileInputTrigger } from '@ui-sdk/solid/file-input'
import { UPLOAD_LIMIT } from '../config/placeholders'
import { CircleAlert, CloudUpload, FileText } from '../icons'
import { useId } from '../runtime'
import { LinkButton } from './ui'
export function UploadDrop(inputProps: {
  title?: string
  label?: string
  onUpload: (file?: File) => void
  error?: boolean
}) {
  return (
    <FileInput
      accept={['.pdf', '.jpg', '.jpeg', '.png']}
      onValueChange={(files) => {
        if (files[0]) inputProps.onUpload(files[0])
      }}
    >
      <FileInputDropzone class={`upload-drop ${inputProps.error ? 'error' : ''}`}>
        <CloudUpload size={40} color="var(--color-primary)" aria-hidden="true" />
        <div class="grow">
          <strong>{inputProps.title ?? 'Drag and drop a file here'}</strong>
          <p class="helper">PDF, JPG or PNG, up to {UPLOAD_LIMIT}</p>
        </div>
        <FileInputTrigger
          class="btn secondary small"
          aria-label={inputProps.label ? `Browse files for the ${inputProps.label}` : undefined}
        >
          Browse files
        </FileInputTrigger>
      </FileInputDropzone>
    </FileInput>
  )
}
export function FileRow(inputProps: {
  name: string
  state?: 'done' | 'uploading' | 'error'
  progress?: number
  onRemove?: () => void
  onRetry?: () => void
}) {
  const nameId = useId()
  return (
    <div class={`file-row ${(inputProps.state ?? 'done') === 'error' ? 'error' : ''}`} aria-live="polite">
      {(inputProps.state ?? 'done') === 'done' ? (
        <FileText size={24} color="var(--color-primary)" aria-hidden="true" />
      ) : (inputProps.state ?? 'done') === 'error' ? (
        <CircleAlert size={24} color="var(--color-error)" />
      ) : (
        <FileText size={24} color="var(--color-grey600)" />
      )}
      <div class="grow stack-sm">
        <strong id={nameId} class="small">
          {inputProps.name}
        </strong>
        {(inputProps.state ?? 'done') === 'done' && <span class="xsmall muted">Uploaded · 1.8 MB</span>}
        {(inputProps.state ?? 'done') === 'uploading' && (
          <>
            <div
              class="file-progress"
              role="progressbar"
              aria-labelledby={nameId}
              aria-valuenow={inputProps.progress ?? 64}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div
                style={
                  {
                    '--progress': (inputProps.progress ?? 64) / 100,
                  } as import('@solidjs/web').JSX.CSSProperties
                }
              />
            </div>
            <span class="xsmall muted">Uploading… {inputProps.progress ?? 64}%</span>
          </>
        )}
        {(inputProps.state ?? 'done') === 'error' && (
          <span class="xsmall text-error">This file type isn’t supported. Upload a PDF, JPG or PNG.</span>
        )}
      </div>
      {(inputProps.state ?? 'done') === 'done' && (
        <div class="row">
          <LinkButton
            aria-label={`View ${inputProps.name}`}
            onClick={() => window.open('about:blank', '_blank', 'noopener')}
          >
            View
          </LinkButton>
          <LinkButton aria-label={`Replace ${inputProps.name}`} onClick={inputProps.onRetry}>
            Replace
          </LinkButton>
          <LinkButton aria-label={`Remove ${inputProps.name}`} onClick={inputProps.onRemove}>
            Remove
          </LinkButton>
        </div>
      )}
      {(inputProps.state ?? 'done') === 'uploading' && (
        <LinkButton aria-label={`Cancel upload of ${inputProps.name}`} onClick={inputProps.onRemove}>
          Cancel
        </LinkButton>
      )}
      {(inputProps.state ?? 'done') === 'error' && (
        <LinkButton onClick={inputProps.onRetry}>Choose another file</LinkButton>
      )}
    </div>
  )
}
