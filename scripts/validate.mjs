import { preview } from 'vite'
import { chromium } from 'playwright-core'
import { readFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const source = await readFile(`${root}src/flow/registry.ts`, 'utf8')
const routes = [...source.matchAll(/\bs\('([^']+)'/g)].map((match) => match[1])
const server = await preview({ root, preview: { host: '0.0.0.0', port: 4173, strictPort: true }, logLevel: 'error' })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH,
  headless: true,
  chromiumSandbox: process.env.CHROMIUM_SANDBOX === '1',
})
const errors = []
const validationDir = process.env.VALIDATION_DIR ?? `${root}validation`
await mkdir(validationDir, { recursive: true })
const failures = []
// Each part gets its own page and session, so the parts can overlap. The parts share only `failures` and `errors`.
async function openPage(viewport = { width: 1440, height: 1000 }) {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1 })
  page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(`console: ${message.text()}`)
  })
  page.setDefaultTimeout(5000)
  await page.route('https://fonts.googleapis.com/**', (route) => route.fulfill({ contentType: 'text/css', body: '' }))
  // Native legends sit outside flex layout. Check the rendered gap, including wrapped questions.
  async function checkFieldSpacing(route) {
    const crowded = await page.locator('main .field-label').evaluateAll((labels) =>
      labels.flatMap((label) => {
        const next = label.nextElementSibling
        if (!next || !label.offsetHeight || !next.offsetHeight) return []
        const a = label.getBoundingClientRect()
        const b = next.getBoundingClientRect()
        if (b.left >= a.right || b.top < a.top || b.top - a.bottom >= 4) return []
        return [label.textContent.trim()]
      }),
    )
    for (const label of crowded)
      failures.push(`${route}: missing space after "${label}" at ${page.viewportSize().width}px`)
  }
  const clickButton = async (name) => {
    await page.getByRole('button', { name, exact: true }).click()
    await page.waitForTimeout(100)
  }
  // The presenter panel can run taller than the viewport; its actions are dev-only, so click them through the DOM.
  const glassAction = async (name) => {
    await page
      .locator('[data-prototype-control]')
      .getByRole('button', { name, exact: true })
      .evaluate((button) => button.click())
    await page.waitForTimeout(100)
  }
  const pickOption = async (trigger, option) => {
    await page.locator(trigger).click()
    await page.getByRole('option', { name: option, exact: true }).click()
    await page.waitForTimeout(100)
  }
  return { page, checkFieldSpacing, clickButton, glassAction, pickOption }
}
// Every part starts from a preset (`?v=ready`, `midway` or `fresh`) or a cleared session, which replaces the whole state.
async function desktopRoutes({ page, checkFieldSpacing }) {
  await page.goto('http://127.0.0.1:4173/#/01-0-overview?v=ready')
  await page.waitForTimeout(100)
  for (const route of routes) {
    await page.goto(`http://127.0.0.1:4173/#/${route}?v=default`)
    await page
      .locator('h1')
      .first()
      .waitFor({ state: 'visible', timeout: 1500 })
      .catch(() => {})
    const h1 = await page.locator('h1').count()
    if (h1 !== 1) failures.push(`${route}: expected 1 H1, found ${h1}`)
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    )
    await checkFieldSpacing(route)
    if (overflow) failures.push(`${route}: horizontal overflow`)
  }
  for (const route of [
    '02-1-prequal',
    '04-1-business-details',
    '05-1-people-under',
    '09-1-review',
    '09-2-edit-business',
    '10-1-status-waiting-signer',
    '11-5-signer-personal-info',
  ]) {
    await page.goto(`http://127.0.0.1:4173/#/${route}?v=default`)
    await page.screenshot({ path: `${validationDir}/${route}.png`, fullPage: false })
  }
}
async function newApplication({ page, clickButton }) {
  await page.goto('http://127.0.0.1:4173/#/02-0-start?v=default')
  await page.evaluate(() => sessionStorage.clear())
  await page.reload()
  await clickButton('Start application')
  if (!page.url().includes('02-1-prequal')) failures.push('happy path: start did not reach prequalification')
  const PREQUAL_START_BLANK = /PREQUAL_START_BLANK = true/.test(
    await readFile(new URL('../src/config/placeholders.ts', import.meta.url), 'utf8'),
  )
  const prequalGroups = ['applicantOwner', 'applicantSigner', 'signersAllOwners', 'onBehalf', 'usedForTrust']
  const checkedGates = await page.locator('.question-cards input[type=radio]:checked').count()
  if (checkedGates !== (PREQUAL_START_BLANK ? 0 : prequalGroups.length + 1))
    failures.push(`prequal: fresh start has ${checkedGates} answered gates`)
  if (PREQUAL_START_BLANK) {
    await clickButton('Continue')
    if ((await page.locator('.error-summary').count()) !== 1 || !page.url().includes('02-1-prequal'))
      failures.push('prequal: unanswered gates did not block')
  }
  await page.getByText('Yes, all of these apply', { exact: true }).click()
  for (const name of prequalGroups)
    await page
      .locator(`.question-row#${name}`)
      .getByText(['onBehalf', 'usedForTrust'].includes(name) ? 'No' : 'Yes', { exact: true })
      .click()
  await clickButton('Continue')
  if (!page.url().includes('02-5-about-you'))
    failures.push('happy path: prequalification did not go straight to About you')
  if (!(await page.locator('main').textContent()).includes('Good news, you can apply online'))
    failures.push('about you: qualification success message missing')
  await page.locator('#verificationConsent').uncheck({ force: true })
  await clickButton('Continue')
  if ((await page.locator('.error-summary').count()) !== 1)
    failures.push('consent: required verification consent did not block')
  await page.locator('#verificationConsent').check({ force: true })
  if (await page.locator('#marketingConsent').isChecked()) failures.push('consent: marketing should start unchecked')
  await clickButton('Continue')
  if (!page.url().includes('02-6-verify-phone')) failures.push('consent: marketing (optional) blocked Continue')
  if ((await page.getByRole('textbox', { name: 'Verification code' }).inputValue()) !== '123456')
    failures.push('happy path: phone code was not prefilled')
  await clickButton('Confirm')
  if (!page.url().includes('01-0-overview')) failures.push('happy path: verified phone did not reach the overview')
  if (!(await page.locator('.overview-row').first().textContent()).includes('Complete'))
    failures.push('overview: About you not shown as complete')
  if ((await page.locator('.who-act-card').count()) !== 0) failures.push('overview: Who needs to act should be removed')
  // Overview: one card, rows show “About N minutes”, no document prep note.
  const overviewText = await page.locator('main').textContent()
  if (!/About \d+ minutes/.test(overviewText)) failures.push('overview: next row lost its About N minutes estimate')
  if (/You’ll need to grab some documents/.test(overviewText))
    failures.push('overview: document prep note should be removed')
  if ((await page.locator('.overview-row .btn').count()) !== 1)
    failures.push('overview: only the next section should have an action')
  await page.goto('http://127.0.0.1:4173/#/07-1-tax-residency?v=default')
  await page.waitForTimeout(100)
  if (!page.url().includes('01-0-overview')) failures.push('linear: direct URL skipped Business')
  await page.goto('http://127.0.0.1:4173/#/02-1-prequal?v=default')
  await page.getByText('No, one or more doesn’t apply', { exact: true }).click()
  await clickButton('Continue')
  if (!page.url().includes('02-3-assistance')) failures.push('prequal: failed ownership confirmation did not stop the digital route')
  if ((await page.getByRole('button', { name: /change my answers/i }).count()) !== 0)
    failures.push('not eligible: Change my answers should be removed')
}
async function owners({ page, clickButton }) {
  await page.goto('http://127.0.0.1:4173/#/01-0-overview?v=midway')
  await page.waitForTimeout(100)
  await page.goto('http://127.0.0.1:4173/#/05-1-people-under?v=default')
  await clickButton('Continue')
  if ((await page.locator('.error-summary').count()) !== 1) failures.push('ownership: under 100 did not block')
}
async function sections({ page, clickButton, glassAction }) {
  await page.goto('http://127.0.0.1:4173/#/01-0-overview?v=ready')
  await page.waitForTimeout(100)
  await page.goto('http://127.0.0.1:4173/#/05-1-people-exact?v=default')
  await clickButton('Continue')
  if (!page.url().includes('05-3-signing')) failures.push('ownership: exact 100 did not continue')
  await clickButton('Finish Owners and signers')
  if (!page.url().includes('06-0-personal-info'))
    failures.push('flow: finishing Owners did not open You and your ID part 1')
  if ((await page.getByText('Verify your ID · Part 1 of 2', { exact: true }).count()) !== 1)
    failures.push('flow: Verify your ID part 1 eyebrow missing')
  if (await page.getByRole('button', { name: 'Save changes', exact: true }).count()) {
    await clickButton('Save changes')
    await page.goto('http://127.0.0.1:4173/#/06-1-idv-get-ready?v=default')
  } else await clickButton('Continue')
  if (!page.url().includes('06-1-idv-get-ready'))
    failures.push('flow: personal information did not reach identity verification')
  await page.getByRole('button', { name: /Take a photo of a piece of ID/i }).click()
  await clickButton('Start')
  await clickButton('Send me the link')
  if (!page.url().includes('06-4-idv-verified')) failures.push('flow: identity check did not reach verified result')
  await clickButton('Continue')
  if (!page.url().includes('07-1-tax-residency')) failures.push('flow: verified identity did not continue to Tax')
  await page.goto('http://127.0.0.1:4173/#/07-1-tax-residency?v=default')
  for (const name of ['usPerson', 'thirdParty', 'pep']) {
    await page.locator(`input[name="${name}"][value="No"]`).check({ force: true })
  }
  await clickButton('Continue')
  if ((await page.locator('.error-summary').count()) !== 0) failures.push('happy path: default Tax showed an error')
  await page.goto('http://127.0.0.1:4173/#/07-3-declarations-error?v=error')
  await clickButton('Continue')
  if ((await page.locator('.error-summary').count()) !== 1)
    failures.push('declarations: unanswered PEP did not show error')
  await page.locator('input[name="pep"][value="No"]').check({ force: true })
  await clickButton('Continue')
  if ((await page.locator('.error-summary').count()) !== 0)
    failures.push('declarations: answering PEP did not clear the error')
  await page.goto('http://127.0.0.1:4173/#/04-2-address?v=default')
  await page.locator('.screen-jump').click()
  await glassAction('No results')
  if (
    (await page
      .getByText('No addresses found. Check what you typed or fill in the fields below.', { exact: true })
      .count()) !== 1
  )
    failures.push('address: no-results simulation failed')
  await glassAction('Show suggestions')
  const addressOptions = await page.locator('.address-results').getByRole('option').allTextContents()
  if (addressOptions.length !== 1 || !addressOptions[0].includes('1250 boul. Saint-Martin'))
    failures.push(`address: suggestion simulation failed ${JSON.stringify(addressOptions)}`)
  // Merge flow: Package is out of the main flow, so finishing business opens Owners and signers.
  await page.goto('http://127.0.0.1:4173/#/04-5-documents?v=default')
  await clickButton('Finish business details')
  if (!page.url().includes('05-1-people')) failures.push('happy path: finishing business did not open Owners and signers')
  await page.goto('http://127.0.0.1:4173/#/04-5-documents?v=default')
  await page.locator('.screen-jump').click()
  await glassAction('Upload fails')
  await clickButton('Finish business details')
  if (!page.url().includes('04-6-documents-error')) failures.push('documents: failed upload did not reach error state')
  if ((await page.getByRole('heading', { name: 'Legal forms', exact: true }).count()) !== 1)
    failures.push('documents: required Legal forms row is hidden on the error screen')
  await page.locator('.screen-jump').click()
  await glassAction('Upload succeeds')
  await clickButton('Finish business details')
  if (!page.url().includes('05-1-people')) failures.push('documents: successful error recovery did not continue')
}
async function reviewEdits({ page, clickButton }) {
  await page.goto('http://127.0.0.1:4173/#/01-0-overview?v=ready')
  await page.goto('http://127.0.0.1:4173/#/04-1-business-details?v=edit-review')
  await clickButton('Save and return to review')
  if (!page.url().includes('09-1-review')) failures.push('review edit: Business did not return to Review')
  await page.goto('http://127.0.0.1:4173/#/05-3-signing?v=edit-review')
  await clickButton('Finish Owners and signers')
  if (!page.url().includes('09-1-review')) failures.push('review edit: Owners did not return to Review')
  await page.goto('http://127.0.0.1:4173/#/01-0-overview?v=ready')
  await page.goto('http://127.0.0.1:4173/#/07-1-tax-residency?v=default')
  await clickButton('Continue')
  if (!page.url().includes('09-1-review')) failures.push('flow: finishing the last section did not open Review')
}
async function industryChange({ page, clickButton, pickOption }) {
  await page.goto('http://127.0.0.1:4173/#/01-0-overview?v=ready')
  await page.goto('http://127.0.0.1:4173/#/04-4-industry?v=default')
  // Merge board P5: dependent selects. Changing a parent clears its children; picking a cash-intensive leaf asks first.
  await pickOption('#industrySector', 'Accommodation and food services')
  if (!(await page.locator('#industryLeaf').isDisabled()))
    failures.push('industry: Industry select is not disabled after its parent changed')
  await pickOption('#industrySubsector', 'Food services and drinking places')
  await pickOption('#industryLeaf', 'Full-service restaurants (722511)')
  if ((await page.getByRole('dialog').count()) !== 1) failures.push('review edit: change-impact dialog did not open')
  await clickButton('Save and answer now')
  // M2: dialog buttons play the 150ms exit before their action runs, so wait for the navigation.
  await page.waitForURL(/07-1-tax-residency/, { timeout: 2000 }).catch(() => {})
  await page.waitForTimeout(100)
  if (!page.url().includes('07-1-tax-residency')) failures.push('review edit: dependency did not open Tax')
  if ((await page.getByText('Cash your business handles in a typical month', { exact: true }).count()) !== 1)
    failures.push('review edit: new cash question missing')
}
async function reviewAndSign({ page, clickButton, glassAction }) {
  await page.goto('http://127.0.0.1:4173/#/01-0-overview?v=ready')
  // A17 / A27: 09-1 is review only, five native disclosure rows, rail sub-step marked.
  await page.goto('http://127.0.0.1:4173/#/09-1-review?v=default')
  await page.waitForTimeout(100)
  if ((await page.locator('h1').textContent()) !== 'Review your answers')
    failures.push('review: 09-1 title is not Review your answers')
  if ((await page.getByText('Review and submit · Part 1 of 2', { exact: true }).count()) !== 1)
    failures.push('review: Part 1 of 2 eyebrow missing')
  if ((await page.locator('main input[type="checkbox"], main #signature').count()) !== 0)
    failures.push('review: agreement or signature still on 09-1')
  // Merge board P12: one card per topic; identity verification is locked, every other card has Edit.
  if ((await page.locator('main .review-card').count()) !== 6)
    failures.push(`review: expected 6 review cards, found ${await page.locator('main .review-card').count()}`)
  const cardsWithoutEdit = await page
    .locator('main .review-card')
    .evaluateAll((cards) =>
      cards
        .filter((card) => !card.querySelector('.review-card-head .review-card-edit'))
        .map((card) => card.querySelector('h2')?.textContent),
    )
  if (JSON.stringify(cardsWithoutEdit) !== '["Identity verification"]')
    failures.push(`review: cards without Edit ${JSON.stringify(cardsWithoutEdit)}; only Identity verification is locked`)
  if (/PROCESS TO BE CONFIRMED|\{[^}]*\}/.test(await page.locator('main').innerText()))
    failures.push('review: annotation or {token} visible on 09-1')
  if ((await page.locator('.sidebar .substeps li.current').first().textContent()) !== 'Review your answers')
    failures.push('review: rail does not mark Review your answers')
  // A21: continue opens the sign step and stays there.
  await clickButton('Continue to sign')
  await page.waitForTimeout(100)
  if (!page.url().includes('09-6-agreement')) failures.push('review: continue did not open 09-6')
  if ((await page.locator('h1').textContent()) !== 'Sign and submit your application')
    failures.push('sign: 09-6 title is not Sign and submit your application')
  if ((await page.getByText('Review and submit · Part 2 of 2', { exact: true }).count()) !== 1)
    failures.push('sign: Part 2 of 2 eyebrow missing')
  if ((await page.locator('.sidebar .substeps li.current').first().textContent()) !== 'Sign and submit')
    failures.push('sign: rail does not mark Sign and submit')
  // A23 (COMBINED_AGREEMENT_CHECK on): one checkbox; submitting unchecked shows and focuses the error summary.
  if ((await page.locator('main input[type="checkbox"]').count()) !== 1)
    failures.push('sign: expected one combined agreement checkbox')
  // Dec 7, 2026 (prototype): the agreement starts checked and signed so a demo can click straight through.
  if (!(await page.locator('#agreement-check-0').isChecked()))
    failures.push('sign: combined agreement is not pre-ticked on 09-6')
  if ((await page.locator('#signature').inputValue()) !== 'Marie Tremblay')
    failures.push('sign: signature is not pre-filled on 09-6')
  await page.locator('#agreement-check-0').uncheck({ force: true })
  await clickButton('Sign and submit application')
  if ((await page.locator('.error-summary').count()) !== 1) failures.push('sign: unchecked agreement did not block')
  if (!(await page.evaluate(() => document.activeElement?.classList.contains('error-summary'))))
    failures.push('sign: error summary did not take focus')
  await page.locator('#agreement-check-0').check({ force: true })
  await page.locator('#signature').fill('Marie T')
  await clickButton('Sign and submit application')
  if ((await page.getByText('Type your full legal name exactly as shown: Marie Tremblay.').count()) < 1)
    failures.push('sign: wrong name did not block')
  await page.locator('#signature').fill('Marie Tremblay')
  await page.locator('.screen-jump').click()
  await glassAction('Next submit fails')
  await clickButton('Sign and submit application')
  await page.waitForTimeout(1350)
  if (!page.url().includes('09-5-submit-failed'))
    failures.push('agreement: simulated submission failure did not open failure state')
  if ((await page.locator('h1').textContent()) !== 'Sign and submit your application')
    failures.push('agreement: failure state is not the sign step')
  await clickButton('Sign and submit application')
  await page.waitForTimeout(1350)
  if (!page.url().includes('09-4-submitted')) failures.push('agreement: retry after failure did not succeed')
  const submittedText = await page.locator('main').innerText()
  if (/\{[^}]*\}/.test(submittedText)) failures.push('09-4: {token} visible')
  if (/dashboard/i.test(submittedText)) failures.push('09-4: "dashboard" still shown')
  if (/Waiting for another signer/.test(submittedText) || !/Send reminder/.test(submittedText))
    failures.push('09-4: expected an inline reminder instead of a waiting banner')
  if ((await page.locator('main .status-tracker .status-stage').count()) !== 4)
    failures.push('09-4: shared StatusTracker missing')
  if (!/\d{2}\/\d{2}\/\d{4}, \d{2}:\d{2}/.test(submittedText)) failures.push('09-4: expected MM/DD/YYYY and time')
  // Fix 2 · N3: the lead never prints a double period after a legal name ending in "." (inc.).
  if (/\.\./.test(submittedText)) failures.push('09-4: double period ("inc..") in text')
  // Fix 1 · item 6: status meta lines and the tracker carry no {tokens}; item 1 on status pages.
  for (const route of [
    '10-1-status-waiting-signer',
    '10-2-action-required',
    '10-3-under-review',
    '10-4-account-open',
    '10-5-not-approved',
  ]) {
    await page.goto(`http://127.0.0.1:4173/#/${route}?v=default`)
    await page
      .locator('h1')
      .first()
      .waitFor({ state: 'visible', timeout: 1500 })
      .catch(() => {})
    const text = await page.locator('main').innerText()
    if (/Updated \{date\}|Approved \{date\}|\{support email\}/.test(text))
      failures.push(`${route}: {date} or {support email} token visible`)
    if (/\{[^}]*\}/.test(await page.locator('main .status-tracker').innerText()))
      failures.push(`${route}: {token} in tracker`)
  }
  // Fix 2 · T1: 10.5 link labels carry no {link}; "When can I apply again?" appears once; 10.4 has no {Next step 2}.
  await page.goto('http://127.0.0.1:4173/#/10-5-not-approved?v=default')
  await page
    .locator('h1')
    .first()
    .waitFor({ state: 'visible', timeout: 1500 })
    .catch(() => {})
  const declinedText = await page.locator('main').innerText()
  if (
    (await page.getByRole('link', { name: 'Book a meeting', exact: true }).count()) !== 1 ||
    (await page.getByRole('link', { name: 'See other ways we can help your business', exact: true }).count()) !== 1 ||
    /\{link\}/.test(declinedText)
  )
    failures.push('10-5: link labels still carry {link}')
  if ((declinedText.match(/When can I apply again\?/g) ?? []).length !== 1)
    failures.push('10-5: "When can I apply again?" should appear once')
  await page.goto('http://127.0.0.1:4173/#/10-4-account-open?v=default')
  await page
    .locator('h1')
    .first()
    .waitFor({ state: 'visible', timeout: 1500 })
    .catch(() => {})
  if (/\{Next step 2\}|\{Short explanation\}/.test(await page.locator('main').innerText()))
    failures.push('10-4: {Next step 2} still shown')
  await page.goto('http://127.0.0.1:4173/#/10-1-status-waiting-signer?v=default')
  await clickButton('Update Luc’s contact details')
}
async function statusAndSigner({ page, clickButton }) {
  // Keep the specific issue alongside the neutral status.
  await page.goto('http://127.0.0.1:4173/#/01-0-overview?v=midway')
  await page.waitForTimeout(100)
  if (
    (await page.locator('.overview-row .btn').count()) !== 1 ||
    (await page.locator('.overview-row .btn').textContent())?.trim() !== 'Fix ownership in Owners and signers'
  )
    failures.push('overview: midway next action is not Fix ownership in Owners and signers')
  const reason = await page.locator('.overview-row.is-next').innerText()
  if (!reason.includes('15% of the business isn’t assigned to anyone') || !reason.includes('In progress'))
    failures.push(`overview: incomplete section needs a clear reason ${reason}`)
  // A30: the status tracker has four stages and names who still has to sign.
  await page.goto('http://127.0.0.1:4173/#/10-1-status-waiting-signer?v=default')
  await page.waitForTimeout(100)
  if ((await page.getByRole('heading', { name: 'Where things stand', exact: true }).count()) !== 1)
    failures.push('status: tracker title is not Where things stand')
  if ((await page.locator('.status-tracker .status-stage').count()) !== 4)
    failures.push('status: tracker should have 4 stages')
  if (!(await page.locator('.tracker-signers').innerText()).match(/Luc Gagnon[\s\S]*not started/))
    failures.push('status: Luc not listed as not started')
  if (/\{[^}]*\}/.test(await page.locator('main').innerText())) failures.push('status: {token} visible on 10-1')
  await page.goto('http://127.0.0.1:4173/#/02-7-verify-phone-wrong-code?v=wrong')
  await page.getByRole('textbox', { name: 'Verification code' }).fill('123456')
  if ((await page.locator('.field-error').count()) !== 0)
    failures.push('phone: correct code did not clear the wrong-code error')
  await clickButton('Confirm')
  if (!page.url().includes('01-0-overview')) failures.push('phone: wrong-code recovery did not continue')
  await page.goto('http://127.0.0.1:4173/#/10-2-action-required?v=default')
  await clickButton('Upload document')
  await page.waitForTimeout(1700)
  if (!page.url().includes('10-3-under-review')) failures.push('happy path: document request upload did not complete')
  await page.goto('http://127.0.0.1:4173/#/11-1-invitation-email?v=default')
  await clickButton('Continue my application')
  if (!page.url().includes('11-2-verify-code')) failures.push('signer: invitation did not reach code screen')
  await clickButton('Confirm')
  if (!page.url().includes('11-3-signer-overview'))
    failures.push('happy path: signer phone confirmation did not continue')
  await clickButton('Start')
  await clickButton('Agree and continue')
  if (!page.url().includes('11-5-signer-personal-info')) failures.push('happy path: signer consent did not continue')
  await clickButton('Continue to identity check')
  if (!page.url().includes('11-6-signer-identity'))
    failures.push('happy path: default signer personal info did not reach identity')
  await page.getByRole('button', { name: /Take a photo of a piece of ID/i }).click()
  await clickButton('Start')
  await clickButton('Send me the link')
  if (!page.url().includes('11-7-signer-agreement'))
    failures.push('signer: identity continuation did not reach agreement')
  // A26 / R14: the signer agreement keeps its own form (three checks, Review and sign title).
  if (
    (await page.locator('main input[type="checkbox"]').count()) !== 3 ||
    (await page.locator('h1').textContent()) !== 'Review and sign'
  )
    failures.push('signer: 11-7 agreement changed')
  await clickButton('Sign and submit')
  await page.waitForTimeout(1350)
  if (!page.url().includes('11-8-signer-done')) failures.push('happy path: signer agreement did not complete')
  // Fix 1 · item 8: the signer's tracker says Marie submitted, never "You submitted".
  const signerDone = await page.locator('main').innerText()
  if (/You submitted/.test(signerDone) || !/Marie submitted the application/.test(signerDone))
    failures.push('11-8: tracker stage 1 is not "Marie submitted the application"')
  if (/\{[^}]*\}/.test(signerDone)) failures.push('11-8: {token} visible')
  // Fix 2 · N2: the signer's Decision stage does not promise Luc the emails Marie gets.
  if (
    /We email you and update this page/.test(signerDone) ||
    !/We email Marie and let you know the result\./.test(signerDone)
  )
    failures.push('11-8: Decision stage still says "We email you"')
  await page.goto('http://127.0.0.1:4173/#/02-1-prequal?v=default')
  await page.locator('.screen-jump').click()
  await page.getByLabel('Find a screen').fill('Account open')
  await page.getByRole('option').click()
  if (!page.url().includes('10-4-account-open')) failures.push('glass: searchable jumper failed')
  await page.keyboard.press('Alt+ArrowRight')
  await page.waitForTimeout(150)
  if (!page.url().includes('10-5-not-approved')) failures.push(`glass: Alt+ArrowRight failed at ${page.url()}`)
  await page.goto('http://127.0.0.1:4173/#/02-1-prequal?clean=1')
  if ((await page.locator('[data-prototype-control]').count()) !== 0)
    failures.push('clean mode: presenter control is still visible')
}
async function lockedReview({ page }) {
  // Audit F1: one status vocabulary. On a fresh overview, sections not open yet say "Not started"; only Review and submit says "Locked".
  await page.goto('http://127.0.0.1:4173/#/01-0-overview?v=fresh')
  await page.waitForTimeout(150)
  const statusRows = await page.evaluate(() =>
    [...document.querySelectorAll('.overview-row')].map((row) => ({
      title: row.querySelector('h3')?.textContent?.trim(),
      word: row.querySelector('.overview-row-copy p')?.textContent?.split(' · ')[0],
    })),
  )
  const railWords = await page.evaluate(() =>
    [...document.querySelectorAll('.section-rail .rail-item')].map((item) => ({
      title: item.querySelector('.rail-label')?.textContent?.trim(),
      word: item.querySelector('.status-line')?.textContent?.split(' · ')[0],
    })),
  )
  for (const row of statusRows) {
    const rail = railWords.find((item) => item.title === row.title)
    if (rail && rail.word !== row.word && row.title !== 'About you')
      failures.push(`F1: ${row.title} says "${row.word}" in the overview but "${rail.word}" in the rail`)
    if (row.word === 'Locked' && row.title !== 'Review and submit') failures.push(`F1: ${row.title} says Locked`)
  }
  if (statusRows.find((row) => row.title === 'Review and submit')?.word !== 'Locked')
    failures.push('F1: Review and submit does not say Locked')
  // Audit F2: locked Review lists every unfinished section in a full sentence, no lowercase reason.
  await page.goto('http://127.0.0.1:4173/#/09-1-review?v=default')
  await page.waitForTimeout(100)
  const lockedText = await page.locator('main').innerText()
  if (
    !/Finish 4 more sections to review and submit\./.test(lockedText) ||
    (await page.locator('main .overview-row').count()) !== 4
  )
    failures.push('F2: locked Review does not list the 4 unfinished sections')
  await page.locator('main .overview-row').first().getByRole('button').click()
  await page.waitForTimeout(100)
  if (!page.url().includes('04-1-business-details'))
    failures.push(`F2: locked Review link did not open Business information (${page.url()})`)
}
async function saveControl({ page }) {
  // Audit F3: "Save and finish later" appears once, in the header.
  await page.goto('http://127.0.0.1:4173/#/01-0-overview?v=ready')
  await page.waitForTimeout(100)
  for (const route of [
    '04-1-business-details',
    '04-4-industry',
    '05-1-people-exact',
    '06-1-idv-get-ready',
    '06-3b-idv-taking-longer',
    '09-6-agreement',
  ]) {
    await page.goto(`http://127.0.0.1:4173/#/${route}?v=default`)
    await page
      .locator('h1')
      .first()
      .waitFor({ state: 'visible', timeout: 1500 })
      .catch(() => {})
    const count = await page.getByText('Save and finish later', { exact: true }).count()
    if (count !== 1) failures.push(`F3: ${route} shows ${count} "Save and finish later" controls`)
  }
}
// Audit N5: no {token} placeholders on any route.
// Single-word tokens always fail. Multi-word tokens fail too (Copy-1 G7: "{business hours}" slipped past the
// single-word check while ADVISOR_HOURS already held the value), except the intentional Legal/Compliance and
// unsourced placeholders below, which Copy Review lists for Kelvin.
const intentionalTokens = new Set([
  '{Branch hours}',
  '{Video call hours}',
  '{IDV vendor}',
  '{Accepted document 1}',
  '{Accepted document 2}',
  '{Accepted document 3}',
  '{document requested}',
  '{what happens}',
  '{last 4}',
  '{Error reference}',
  '{Answer pending}',
  // Runtime content from the reviewer or the customer's upload, not a value the prototype holds.
  '{Reviewer’s explanation of what’s needed and why.}',
  '{file name}',
  '{Reason, e.g. part of the document is cut off or the image is blurry}',
])
const intentionalToken = (token) =>
  intentionalTokens.has(token) || /Compliance|consent|Bureau names|How to switch between/.test(token)
async function placeholderTokens({ page }) {
  await page.goto('http://127.0.0.1:4173/#/01-0-overview?v=ready')
  await page.waitForTimeout(100)
  for (const route of routes) {
    await page.goto(`http://127.0.0.1:4173/#/${route}?v=default`)
    await page
      .locator('h1')
      .first()
      .waitFor({ state: 'visible', timeout: 1500 })
      .catch(() => {})
    await page.waitForTimeout(60)
    const text = await page.locator('body').innerText()
    const token = text.match(/\{[a-zA-Z]+\}/)
    if (token) failures.push(`N5: ${route} shows ${token[0]}`)
    for (const multi of text.match(/\{[^{}\n]*\s[^{}\n]*\}/g) ?? []) {
      if (!intentionalToken(multi)) failures.push(`N5: ${route} shows multi-word token ${multi}`)
    }
  }
}
async function verifiedWording({ page }) {
  // Merge board V / Q: an upload or ID check is never called "verified"; 06-4 title is "You’re verified" (Kelvin, Dec 7, 2026).
  await page.goto('http://127.0.0.1:4173/#/01-0-overview?v=ready')
  for (const route of ['09-1-review', '04-5-documents']) {
    await page.goto(`http://127.0.0.1:4173/#/${route}?v=default`)
    await page
      .locator('h1')
      .first()
      .waitFor({ state: 'visible', timeout: 1500 })
      .catch(() => {})
    const text = await page.locator('main').innerText()
    if (/\bverified\b/i.test(text)) failures.push(`V: ${route} says "verified"`)
  }
  if (
    (await page
      .goto('http://127.0.0.1:4173/#/06-4-idv-verified?v=default')
      .then(() => page.locator('h1').textContent())) !== 'You’re verified'
  )
    failures.push('V: 06-4 title is not You’re verified')
}
// Merge board X: responsive. No route scrolls sideways on a 390px phone.
async function phoneRoutes({ page, checkFieldSpacing }) {
  await page.goto('http://127.0.0.1:4173/#/01-0-overview?v=ready')
  await page.waitForTimeout(100)
  for (const route of routes) {
    await page.goto(`http://127.0.0.1:4173/#/${route}?v=default`)
    await page
      .locator('h1')
      .first()
      .waitFor({ state: 'visible', timeout: 1500 })
      .catch(() => {})
    await page.waitForTimeout(60)
    await checkFieldSpacing(route)
    if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth))
      failures.push(`X: ${route} overflows at 390px`)
  }
}
const parts = [
  desktopRoutes,
  placeholderTokens,
  phoneRoutes,
  reviewAndSign,
  statusAndSigner,
  sections,
  newApplication,
  industryChange,
  lockedReview,
  saveControl,
  verifiedWording,
  reviewEdits,
  owners,
]
// Longest first. A part that throws is a failure, and the rest still report.
const workers = Math.min(Number(process.env.WORKERS ?? 6), parts.length)
await Promise.all(
  Array.from({ length: workers }, async () => {
    for (let run = parts.shift(); run; run = parts.shift()) {
      const tools = await openPage(run === phoneRoutes ? { width: 390, height: 844 } : undefined)
      await run(tools).catch((error) =>
        failures.push(`${run.name} stopped at ${tools.page.url()}: ${String(error).split('\n')[0]}`),
      )
      await tools.page.close()
    }
  }),
)
console.log(JSON.stringify({ routes: routes.length, failures, errors: [...new Set(errors)] }, null, 2))
await browser.close()
await server.close()
if (failures.length || errors.length) process.exitCode = 1
