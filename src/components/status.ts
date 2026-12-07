import type { Status } from '../state/AppState'

export interface StatusWordOptions {
  /** Who the section is waiting on. The first name is shown: “Waiting for Luc”. */
  waitingOn?: string[]
  /** A complete Review and sign row reads “Ready”. */
  ready?: boolean
  /** Only Review and sign says “Locked”. Application sections that are not open yet say “Not started”;
      the lock shows through the icon and the missing link, not the word (audit F1, decision D1). */
  gate?: boolean
}

/** The one glyph rule for a ready Review and submit row: rail, spine and overview all draw it the same way (CD-19). */
export const showsReadyGlyph = (status: Status, ready = false) => ready && status === 'complete'

/** The one status vocabulary for the rail, its spine tooltips, the phone summary and the overview. */
export const statusWord = (status: Status, { waitingOn, ready = false, gate = false }: StatusWordOptions = {}) => {
  switch (status) {
    case 'complete': return ready ? 'Ready' : 'Complete'
    case 'in_progress': return 'In progress'
    case 'needs_attention': return 'Needs attention'
    case 'waiting': return `Waiting for ${waitingOn?.[0] ?? 'someone'}`
    case 'locked': return gate ? 'Locked' : 'Not started'
    default: return 'Not started'
  }
}
