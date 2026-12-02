import { describe, expect, it } from 'vitest'
import {
  BASELINE_PAGE,
  PRIMARY_BUTTON_LABEL,
  pageText,
  runGuidedCommand,
} from './guidedEngine'

describe('BASELINE_PAGE and constants', () => {
  it('exports the expected default primary button label', () => {
    expect(PRIMARY_BUTTON_LABEL).toBe('Accept terms')
  })

  it('defines the initial page state structure and values', () => {
    expect(BASELINE_PAGE.heading).toBe('Terms stuff')
    expect(BASELINE_PAGE.explanation).toBeNull()
    expect(BASELINE_PAGE.prominentButton).toBe(false)
    expect(BASELINE_PAGE.calmTheme).toBe(false)
    expect(BASELINE_PAGE.sections).toHaveLength(3)
    expect(BASELINE_PAGE.sections.map((s) => s.id)).toEqual([
      'retention',
      'cancellation',
      'retention-repeat',
    ])
    for (const section of BASELINE_PAGE.sections) {
      expect(section.title.length).toBeGreaterThan(0)
      expect(section.body.length).toBeGreaterThan(0)
    }
  })
})

describe('runGuidedCommand', () => {
  it('answers a retention question from the page and highlights it', () => {
    const result = runGuidedCommand(
      'What does this page say about data retention?',
      BASELINE_PAGE,
    )
    expect(result.kind).toBe('answer')
    expect(result.reply).toContain('30 days')
    expect(result.highlight).toBe('retention')
    expect(result.next).toBe(BASELINE_PAGE)
    expect(result.steps).toEqual([
      { label: 'Read page', detail: 'Searched page text for retention' },
      {
        label: 'Highlight',
        detail: 'Highlighted the Data retention section',
      },
    ])
  })

  it('answers retention queries using alternative phrasing (how long / retain)', () => {
    const howLong = runGuidedCommand(
      'How long are deleted files kept?',
      BASELINE_PAGE,
    )
    expect(howLong.kind).toBe('answer')
    expect(howLong.highlight).toBe('retention')
    expect(howLong.reply).toContain('30 days')

    const retain = runGuidedCommand(
      'Do you retain customer data?',
      BASELINE_PAGE,
    )
    expect(retain.kind).toBe('answer')
    expect(retain.highlight).toBe('retention')
  })

  it('finds and highlights the cancellation policy with step details', () => {
    const result = runGuidedCommand(
      'Find the cancellation policy and highlight it.',
      BASELINE_PAGE,
    )
    expect(result.kind).toBe('answer')
    expect(result.highlight).toBe('cancellation')
    expect(result.reply).toContain('cancel at any time')
    expect(result.steps).toEqual([
      { label: 'Read page', detail: 'Searched page text for cancellation' },
      {
        label: 'Highlight',
        detail: 'Highlighted the Cancellation policy section',
      },
    ])
  })

  it('identifies the main button and primary action phrasing', () => {
    const result = runGuidedCommand(
      'Which button is the main action?',
      BASELINE_PAGE,
    )
    expect(result.kind).toBe('answer')
    expect(result.highlight).toBe('primary-button')
    expect(result.reply).toBe('The main action is the "Accept terms" button.')
    expect(result.steps).toEqual([
      { label: 'Read page', detail: 'Listed the buttons on the page' },
      { label: 'Highlight', detail: 'Highlighted the primary button' },
    ])

    const primaryAction = runGuidedCommand(
      'What is the primary action?',
      BASELINE_PAGE,
    )
    expect(primaryAction.highlight).toBe('primary-button')

    const primaryBtn = runGuidedCommand(
      'Find the primary button.',
      BASELINE_PAGE,
    )
    expect(primaryBtn.highlight).toBe('primary-button')
  })

  it('rewrites the heading and returns heading edit steps', () => {
    const result = runGuidedCommand(
      'Rewrite this heading to be clearer.',
      BASELINE_PAGE,
    )
    expect(result.kind).toBe('edit')
    expect(result.highlight).toBeNull()
    expect(result.reply).toBe(
      'Rewrote the heading. This is a temporary change to the preview only.',
    )
    expect(result.next.heading).toBe('How we handle your data and your plan')
    expect(BASELINE_PAGE.heading).toBe('Terms stuff')
    expect(result.steps).toEqual([
      { label: 'Read page', detail: 'Found the h1 heading' },
      { label: 'Edit text', detail: 'Replaced heading text in the preview' },
    ])

    const reword = runGuidedCommand('Reword the heading please', BASELINE_PAGE)
    expect(reword.kind).toBe('edit')
    expect(reword.next.heading).toBe('How we handle your data and your plan')

    const clearer = runGuidedCommand('Make the heading clearer', BASELINE_PAGE)
    expect(clearer.kind).toBe('edit')
    expect(clearer.next.heading).toBe('How we handle your data and your plan')
  })

  it('makes the button prominent with stand out phrasing and styling steps', () => {
    const button = runGuidedCommand(
      'Make the primary button more prominent.',
      BASELINE_PAGE,
    )
    expect(button.kind).toBe('edit')
    expect(button.highlight).toBe('primary-button')
    expect(button.reply).toBe(
      'Made the primary button larger and bolder in the preview.',
    )
    expect(button.next.prominentButton).toBe(true)
    expect(button.steps).toEqual([
      { label: 'Find element', detail: 'Located the primary button' },
      {
        label: 'Edit style',
        detail: 'Applied a prominent style to the preview',
      },
    ])

    const standOut = runGuidedCommand(
      'Make the button stand out more.',
      BASELINE_PAGE,
    )
    expect(standOut.kind).toBe('edit')
    expect(standOut.next.prominentButton).toBe(true)
  })

  it('adds an explanation or summary with insertion steps', () => {
    const explain = runGuidedCommand(
      'Add a short explanation under this section.',
      BASELINE_PAGE,
    )
    expect(explain.kind).toBe('edit')
    expect(explain.highlight).toBe('retention')
    expect(explain.reply).toBe(
      'Added a short explanation under the retention section.',
    )
    expect(explain.next.explanation).toContain('30 days')
    expect(explain.steps).toEqual([
      { label: 'Find section', detail: 'Located the data retention section' },
      {
        label: 'Insert text',
        detail: 'Added one sentence under it in the preview',
      },
    ])

    const summary = runGuidedCommand(
      'Add a summary under the retention policy.',
      BASELINE_PAGE,
    )
    expect(summary.kind).toBe('edit')
    expect(summary.next.explanation).toContain('30 days')
  })

  it('applies a calmer blue theme with styling steps', () => {
    const theme = runGuidedCommand(
      'Change the page to a calmer blue theme.',
      BASELINE_PAGE,
    )
    expect(theme.kind).toBe('edit')
    expect(theme.highlight).toBeNull()
    expect(theme.reply).toBe('Switched the preview to a calmer blue theme.')
    expect(theme.next.calmTheme).toBe(true)
    expect(theme.steps).toEqual([
      { label: 'Read page', detail: 'Found the preview colour scheme' },
      {
        label: 'Edit style',
        detail: 'Applied the calm blue theme to the preview',
      },
    ])

    const blue = runGuidedCommand('Switch to a blue theme.', BASELINE_PAGE)
    expect(blue.kind).toBe('edit')
    expect(blue.next.calmTheme).toBe(true)
  })

  it('removes the redundant paragraph once, then reports nothing to remove', () => {
    const first = runGuidedCommand(
      'Remove the redundant paragraph.',
      BASELINE_PAGE,
    )
    expect(first.kind).toBe('edit')
    expect(first.highlight).toBeNull()
    expect(first.reply).toBe(
      'Removed the paragraph that repeats the retention section.',
    )
    expect(first.next.sections.map((s) => s.id)).not.toContain(
      'retention-repeat',
    )
    expect(first.steps).toEqual([
      {
        label: 'Compare paragraphs',
        detail: 'Matched the repeat against Data retention',
      },
      { label: 'Remove element', detail: 'Removed it from the preview' },
    ])

    const second = runGuidedCommand(
      'Remove the duplicate paragraph.',
      first.next,
    )
    expect(second.kind).toBe('unknown')
    expect(second.reply).toBe('There is no redundant paragraph left to remove.')
    expect(second.highlight).toBeNull()
    expect(second.next).toBe(first.next)
    expect(second.steps).toEqual([
      { label: 'Read page', detail: 'No repeated paragraph found' },
    ])
  })

  it('says so when a request is not one of the guided examples', () => {
    const result = runGuidedCommand('Order me a pizza', BASELINE_PAGE)
    expect(result.kind).toBe('unknown')
    expect(result.reply).toMatch(/connect cuga/i)
    expect(result.highlight).toBeNull()
    expect(result.next).toBe(BASELINE_PAGE)
    expect(result.steps).toEqual([
      {
        label: 'Read request',
        detail: 'No guided demo matches this request',
      },
    ])
  })

  it('reports a missing section instead of inventing an answer', () => {
    const page = {
      ...BASELINE_PAGE,
      sections: BASELINE_PAGE.sections.filter(
        (s) => s.id !== 'retention' && s.id !== 'cancellation',
      ),
    }
    const retention = runGuidedCommand('data retention?', page)
    expect(retention.reply).toBe('The page does not mention data retention.')
    expect(retention.highlight).toBeNull()

    const cancel = runGuidedCommand('cancellation?', page)
    expect(cancel.reply).toBe('The page does not mention cancellation.')
    expect(cancel.highlight).toBeNull()
  })
})

describe('pageText', () => {
  it('generates text for the baseline page without explanation', () => {
    const text = pageText(BASELINE_PAGE)
    expect(text).toContain('Terms stuff')
    expect(text).toContain('Data retention: We keep your files')
    expect(text).toContain('Cancellation policy: You can cancel')
    expect(text).toContain('Retention (again): As said above')
    expect(text).toContain('Main button: Accept terms')
    expect(text).not.toContain('undefined')
    expect(text).not.toContain('null')
  })

  it('includes the heading, sections, button and any added explanation', () => {
    const text = pageText({ ...BASELINE_PAGE, explanation: 'Extra line.' })
    expect(text).toContain('Terms stuff')
    expect(text).toContain('Cancellation policy')
    expect(text).toContain('Accept terms')
    expect(text).toContain('Extra line.')
  })

  it('reflects updated page structure when sections are removed', () => {
    const updated = runGuidedCommand(
      'Remove the redundant paragraph.',
      BASELINE_PAGE,
    ).next
    const text = pageText(updated)
    expect(text).toContain('Data retention:')
    expect(text).toContain('Cancellation policy:')
    expect(text).not.toContain('Retention (again):')
  })
})
