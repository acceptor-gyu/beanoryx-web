import { describe, expect, it } from 'vitest'
import type { Bean } from './api'
import { restCalendar, restWindow } from './dates'
import { convertClicks, describeClicks, findGrinder, GRINDERS } from './grinders'
import { stepAt } from './timer'

const bean: Bean = {
  id: 1, name: '예가체프, 내추럴', roaster: '', origin: '', variety: '', process: '', tastingNotes: '',
  roastedOn: '2026-12-20', restFromDays: 7, restToDays: 30, weightG: 200, remainingG: 200,
}

describe('디개싱', () => {
  it('기간의 첫날과 마지막 날을 모두 포함한다', () => {
    expect(restWindow(bean, '2026-12-26')).toMatchObject({ state: 'resting', label: '디개싱 중, 1일 남음' })
    expect(restWindow(bean, '2026-12-27').state).toBe('ready')
    expect(restWindow(bean, '2027-01-19').state).toBe('ready')
    expect(restWindow(bean, '2027-01-20')).toMatchObject({ state: 'past', label: '1일 지남' })
  })

  it('일정 파일의 종료일은 마지막 날 다음 날이다', () => {
    const ics = restCalendar(bean)
    expect(ics).toContain('DTSTART;VALUE=DATE:20261227')
    expect(ics).toContain('DTEND;VALUE=DATE:20270120')
    expect(ics).toContain('SUMMARY:예가체프\\, 내추럴')
  })
})

describe('분쇄도 변환', () => {
  const c40 = findGrinder('c40')!

  it('표의 지점은 그대로 옮긴다', () => {
    expect(convertClicks(c40, findGrinder('jx-pro')!, 16)).toBe(90)
    expect(convertClicks(findGrinder('k-ultra')!, c40, 54)).toBe(16)
  })

  it('굵어질수록 모든 그라인더의 클릭이 늘어난다', () => {
    for (const to of GRINDERS) {
      const converted = Array.from({ length: 35 }, (_, i) => convertClicks(c40, to, i + 6))
      expect(converted).toEqual([...converted].sort((a, b) => a - b))
    }
  })

  it('바퀴 수를 함께 보여 준다', () => {
    expect(describeClicks(findGrinder('jx-pro')!, 90)).toBe('90클릭 (2바퀴 + 10클릭)')
  })
})

describe('타이머', () => {
  const steps = [
    { label: '뜸', durationSec: 30, waterToG: 40 },
    { label: '1차', durationSec: 40, waterToG: 160 },
  ]

  it('경계 시각에는 다음 단계로 넘어간다', () => {
    expect(stepAt(steps, 29.9)).toMatchObject({ index: 0 })
    expect(stepAt(steps, 30)).toMatchObject({ index: 1, remaining: 40 })
    expect(stepAt(steps, 70)).toMatchObject({ index: 2 })
  })
})
