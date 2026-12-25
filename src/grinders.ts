/**
 * 그라인더별 총 클릭 수(영점 기준)를 같은 분쇄도끼리 줄 세운 표.
 *
 * 클릭당 마이크론으로 환산하면 버 모양이 달라 실제 분쇄도와 어긋나므로,
 * honestcoffeeguide.com의 그라인더별 권장 범위에서 다섯 지점을 뽑아 그 사이를 직선으로 잇는다.
 * points 순서: 에스프레소 최소, 에스프레소 최대, 푸어오버 최소, 프렌치프레스 최소, 푸어오버 최대.
 */
export interface Grinder {
  id: string
  name: string
  clicksPerTurn: number
  points: number[]
}

export const GRINDERS: Grinder[] = [
  { id: 'c40', name: 'Comandante C40 MK4', clicksPerTurn: 12, points: [7, 13, 16, 26, 34] },
  { id: 'k-ultra', name: '1Zpresso K-Ultra', clicksPerTurn: 100, points: [24, 50, 54, 91] },
  { id: 'k-max', name: '1Zpresso K-Max / K-Pro', clicksPerTurn: 90, points: [23, 47, 51, 86, 115] },
  { id: 'j-ultra', name: '1Zpresso J-Ultra', clicksPerTurn: 100, points: [74, 154, 167, 281, 378] },
  { id: 'j-max', name: '1Zpresso J-Max', clicksPerTurn: 90, points: [69, 143, 156, 261, 351] },
  { id: 'jx-pro', name: '1Zpresso JX-Pro', clicksPerTurn: 40, points: [40, 83, 90, 151, 200] },
  { id: 'x-ultra', name: '1Zpresso X-Ultra', clicksPerTurn: 60, points: [36, 75, 82, 137, 184] },
  { id: 'q2', name: '1Zpresso Q2', clicksPerTurn: 30, points: [16, 33, 37, 61, 82] },
]

export const findGrinder = (id: string | null) => GRINDERS.find((g) => g.id === id)

/** 표 밖의 값은 가장 가까운 구간의 기울기로 늘려 어림한다. */
export function convertClicks(from: Grinder, to: Grinder, clicks: number): number {
  if (from.id === to.id) return clicks
  const last = Math.min(from.points.length, to.points.length) - 1
  let i = 0
  while (i < last - 1 && clicks > from.points[i + 1]!) i++
  const ratio = (clicks - from.points[i]!) / (from.points[i + 1]! - from.points[i]!)
  const result = to.points[i]! + ratio * (to.points[i + 1]! - to.points[i]!)
  return Math.max(0, Math.round(result))
}

export function describeClicks(grinder: Grinder, clicks: number): string {
  const turns = Math.floor(clicks / grinder.clicksPerTurn)
  const rest = clicks % grinder.clicksPerTurn
  return turns === 0 ? `${clicks}클릭` : `${clicks}클릭 (${turns}바퀴${rest ? ` + ${rest}클릭` : ''})`
}
