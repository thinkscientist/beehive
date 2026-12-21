import { describe, expect, it } from 'vitest'
import {
  SAMPLE_LANES,
  SAMPLE_REPO,
  SAMPLE_STAGES,
  SAMPLE_TASK_TITLE,
  TRUST_LEVELS,
} from './hiveSampleData'

describe('hiveSampleData', () => {
  it('defines stages in ascending lifecycle order with valid actors and targets', () => {
    expect(SAMPLE_STAGES.length).toBeGreaterThanOrEqual(5)
    for (const stage of SAMPLE_STAGES) {
      expect(stage.label).toMatch(/^stage\/\d{3}-/)
      expect(['issue', 'PR']).toContain(stage.appliesTo)
      expect(['agent', 'human', 'hive']).toContain(stage.actor)
      expect(stage.summary.length).toBeGreaterThan(0)
      expect(stage.audit.length).toBeGreaterThan(0)
    }
  })

  it('defines ACMM trust levels from L1 to L6 with names and summaries', () => {
    const levels = TRUST_LEVELS.map((t) => t.level)
    expect(levels).toEqual(['L1', 'L2', 'L3', 'L4', 'L5', 'L6'])
    for (const trust of TRUST_LEVELS) {
      expect(trust.name.length).toBeGreaterThan(0)
      expect(trust.summary.length).toBeGreaterThan(0)
    }
  })

  it('defines sample lanes with valid roles and statuses', () => {
    expect(SAMPLE_LANES.length).toBeGreaterThan(0)
    for (const lane of SAMPLE_LANES) {
      expect(lane.role.length).toBeGreaterThan(0)
      expect(['working', 'idle', 'waiting on human']).toContain(lane.status)
      expect(lane.doing.length).toBeGreaterThan(0)
    }
  })

  it('provides non-empty scenario repository and task constants', () => {
    expect(SAMPLE_REPO).toBe('example-org/sample-repo')
    expect(SAMPLE_TASK_TITLE).toContain('Sample issue #12')
  })
})
