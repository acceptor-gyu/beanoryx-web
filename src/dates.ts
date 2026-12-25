import type { Bean } from './api'

const DAY_MS = 86_400_000

const toUtc = (date: string) => Date.parse(`${date}T00:00:00Z`)

export const addDays = (date: string, days: number) =>
  new Date(toUtc(date) + days * DAY_MS).toISOString().slice(0, 10)

export const daysBetween = (from: string, to: string) => Math.round((toUtc(to) - toUtc(from)) / DAY_MS)

/** 사용자 기기의 시간대 기준 오늘 (YYYY-MM-DD) */
export function today(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export const shortDate = (date: string) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`

export type RestState = 'unknown' | 'resting' | 'ready' | 'past'

export interface RestWindow {
  state: RestState
  from: string
  to: string
  label: string
}

export function restWindow(bean: Bean, on: string): RestWindow {
  if (!bean.roastedOn) return { state: 'unknown', from: '', to: '', label: '로스팅 날짜 없음' }
  const from = addDays(bean.roastedOn, bean.restFromDays)
  const to = addDays(bean.roastedOn, bean.restToDays)
  if (on < from) return { state: 'resting', from, to, label: `디개싱 중, ${daysBetween(on, from)}일 남음` }
  if (on > to) return { state: 'past', from, to, label: `${daysBetween(to, on)}일 지남` }
  const left = daysBetween(on, to)
  return { state: 'ready', from, to, label: left === 0 ? '오늘까지 마시기 좋음' : `마시기 좋음, ${left}일 남음` }
}

const icsText = (text: string) => text.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n')

/** 휴대폰 캘린더에 넣으면 마시기 좋은 첫날 아침 9시에 알림이 울리는 일정 파일 */
export function restCalendar(bean: Bean, stamp = new Date()): string {
  const { from, to } = restWindow(bean, today())
  const compact = (date: string) => date.replaceAll('-', '')
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Beanoryx//KO',
    'BEGIN:VEVENT',
    `UID:bean-${bean.id}@beanoryx`,
    `DTSTAMP:${stamp.toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART;VALUE=DATE:${compact(from)}`,
    `DTEND;VALUE=DATE:${compact(addDays(to, 1))}`,
    `SUMMARY:${icsText(`${bean.name} 마시기 좋은 기간`)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${icsText(bean.name)}`,
    'TRIGGER:PT9H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n')
}
