/* Documents by business structure (merge boards P4, P11, Q).
   Corporation: Build A's upload slots, the only list A had (board Q interim: keep A's lists, P11 names).
   Sole proprietorship and partnership: Build B sample lists from board P4. Sample, pending approval by Compliance. */

export type Structure = 'Sole proprietorship' | 'Partnership' | 'Corporation'

export interface DocumentSlot { name: string; helper: string; sample: string }

const corporation: DocumentSlot[] = [
  { name: 'Certificate of incorporation', helper: 'Articles of incorporation or letters patent. All pages, clearly readable.', sample: 'certificat-constitution.pdf' },
  { name: 'Certificate of status', helper: 'From the business registry. It shows the business is active and in good standing.', sample: 'etat-renseignements.pdf' },
  { name: 'Legal forms', helper: 'The registry filings that list the directors and officers, like the latest annual declaration.', sample: 'declaration-annuelle.pdf' },
]

// Sample, pending approval (P4). Used as upload slots for these structures.
const soleProprietorship: DocumentSlot[] = [
  { name: 'Avis d’immatriculation/Registration confirmation (Quebec)', helper: 'Or a master business licence if the business is registered outside Quebec.', sample: 'avis-immatriculation.pdf' },
  { name: 'Declarations', helper: 'Declaration of registration, annual declaration or amended declaration.', sample: 'declarations.pdf' },
]
const partnership: DocumentSlot[] = [
  { name: 'Signed partnership agreement', helper: 'All pages, signed by every partner.', sample: 'partnership-agreement.pdf' },
  { name: 'Partnership registration confirmation', helper: 'Master Business Licence (Ontario), Avis d’immatriculation (Quebec), or provincial registration certificate matching your primary jurisdiction.', sample: 'partnership-registration.pdf' },
  { name: 'Partner ownership summary', helper: 'Shows each partner’s share totaling 100% (if not in the partnership agreement).', sample: 'ownership-summary.pdf' },
  { name: 'Declarations', helper: 'Declaration of registration, annual declaration or amended declaration.', sample: 'declarations.pdf' },
]

export const documentsFor = (structure: string): DocumentSlot[] =>
  structure === 'Sole proprietorship' ? soleProprietorship : structure === 'Partnership' ? partnership : corporation

/** Lower-case structure name for running copy: “For a corporation, …”. */
export const structureNoun = (structure: string) => structure ? structure.toLowerCase() : 'business'
