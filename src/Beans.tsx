import { useState } from 'react'
import type { Act, Data } from './App'
import type { Bean, PriceQuote } from './api'
import { addDays, restCalendar, restWindow, shortDate, today } from './dates'
import { confirmDelete, Field, FormDialog, text } from './ui'

const CALENDAR_DAYS = 28

export function Beans({ data, act }: { data: Data; act: Act }) {
  const [editing, setEditing] = useState<Bean | 'new'>()
  const [pricing, setPricing] = useState<Bean>()
  const [query, setQuery] = useState('')
  const now = today()

  const needle = query.trim().toLowerCase()
  const shown = data.beans.filter((b) =>
    [b.name, b.roaster, b.origin, b.variety, b.process, b.tastingNotes].join(' ').toLowerCase().includes(needle),
  )
  const stocked = data.beans.filter((b) => b.remainingG > 0 && b.roastedOn)
  const ready = stocked.filter((b) => restWindow(b, now).state === 'ready')

  return (
    <>
      <div className="toolbar">
        <h2>원두</h2>
        <button className="primary" onClick={() => setEditing('new')}>원두 추가</button>
      </div>

      {stocked.length > 0 && (
        <section className="card">
          <h3>디개싱 캘린더</h3>
          <p>{ready.length ? `오늘 마시기 좋은 원두: ${ready.map((b) => b.name).join(', ')}` : '오늘 마시기 좋은 원두가 없습니다.'}</p>
          <div className="calendar">
            <span />
            <div className="ticks">
              {[0, 7, 14, 21].map((d) => <span key={d}>{d === 0 ? '오늘' : shortDate(addDays(now, d))}</span>)}
            </div>
            {stocked.map((b) => <CalendarRow key={b.id} bean={b} now={now} />)}
          </div>
        </section>
      )}

      {data.beans.length > 0 && (
        <input type="search" aria-label="원두 검색" placeholder="이름, 로스터, 산지, 노트 검색" value={query} onChange={(e) => setQuery(e.target.value)} />
      )}
      {data.beans.length === 0 && <p className="empty">아직 원두가 없습니다. 가지고 있는 원두부터 추가해 보세요.</p>}
      {data.beans.length > 0 && shown.length === 0 && <p className="empty">검색 결과가 없습니다.</p>}

      <div className="grid">
        {shown.map((bean) => (
          <BeanCard
            key={bean.id}
            bean={bean}
            prices={data.prices.filter((p) => p.beanId === bean.id)}
            act={act}
            onEdit={() => setEditing(bean)}
            onAddPrice={() => setPricing(bean)}
          />
        ))}
      </div>

      {editing && <BeanForm bean={editing === 'new' ? undefined : editing} act={act} onClose={() => setEditing(undefined)} />}
      {pricing && <PriceForm bean={pricing} act={act} onClose={() => setPricing(undefined)} />}
    </>
  )
}

function CalendarRow({ bean, now }: { bean: Bean; now: string }) {
  const window = restWindow(bean, now)
  return (
    <>
      <span className="calendar-name">{bean.name}</span>
      <div className="days" role="img" aria-label={`${bean.name}: ${shortDate(window.from)}부터 ${shortDate(window.to)}까지 마시기 좋음`}>
        {Array.from({ length: CALENDAR_DAYS }, (_, i) => {
          const { state } = restWindow(bean, addDays(now, i))
          return <i key={i} className={state} />
        })}
      </div>
    </>
  )
}

function BeanCard(props: { bean: Bean; prices: PriceQuote[]; act: Act; onEdit: () => void; onAddPrice: () => void }) {
  const { bean, act } = props
  const window = restWindow(bean, today())
  const per100 = (p: PriceQuote) => (p.priceWon / p.weightG) * 100
  const prices = props.prices.toSorted((a, b) => per100(a) - per100(b))

  const downloadCalendar = () => {
    const url = URL.createObjectURL(new Blob([restCalendar(bean)], { type: 'text/calendar' }))
    const link = Object.assign(document.createElement('a'), { href: url, download: `${bean.name}.ics` })
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <article className="card">
      <h3>{bean.name}</h3>
      <p className="muted">{[bean.roaster, bean.origin, bean.variety, bean.process].filter(Boolean).join(' · ')}</p>
      {bean.tastingNotes && <p>{bean.tastingNotes}</p>}
      <p>
        <span className={`badge ${window.state}`}>{window.label}</span>
        {window.from && <span className="muted"> {shortDate(window.from)} ~ {shortDate(window.to)}</span>}
      </p>
      <label className="stock">
        <span>{bean.remainingG}g / {bean.weightG}g</span>
        <meter max={bean.weightG} value={bean.remainingG} />
      </label>
      {prices.length > 0 && (
        <ul className="prices">
          {prices.map((p) => (
            <li key={p.id}>
              {p.url ? <a href={p.url} target="_blank" rel="noreferrer">{p.seller}</a> : p.seller}
              <span>{Math.round(per100(p)).toLocaleString()}원/100g</span>
              <span className="muted">{shortDate(p.checkedOn)}</span>
              <button aria-label={`${p.seller} 가격 삭제`} onClick={() => confirmDelete(p.seller) && void act('DELETE', `/prices/${p.id}`)}>×</button>
            </li>
          ))}
        </ul>
      )}
      <div className="actions">
        <button onClick={props.onAddPrice}>가격 추가</button>
        {bean.roastedOn && <button onClick={downloadCalendar}>알림 일정 받기</button>}
        <button onClick={props.onEdit}>수정</button>
        <button onClick={() => confirmDelete(bean.name) && void act('DELETE', `/beans/${bean.id}`)}>삭제</button>
      </div>
    </article>
  )
}

function BeanForm({ bean, act, onClose }: { bean?: Bean; act: Act; onClose: () => void }) {
  const save = (form: FormData) => {
    const remainingG = Number(text(form, 'remainingG'))
    const body = {
      ...Object.fromEntries(['name', 'roaster', 'origin', 'variety', 'process', 'tastingNotes'].map((k) => [k, text(form, k)])),
      roastedOn: text(form, 'roastedOn') || null,
      restFromDays: Number(text(form, 'restFromDays')),
      restToDays: Number(text(form, 'restToDays')),
      weightG: Number(text(form, 'weightG')),
      // 화면의 재고는 오래된 값일 수 있어 직접 고쳤을 때만 보낸다. 빠지면 서버가 현재 재고를 유지한다.
      ...(bean && remainingG !== bean.remainingG && { remainingG }),
    }
    return bean ? act('PUT', `/beans/${bean.id}`, body) : act('POST', '/beans', body)
  }
  return (
    <FormDialog title={bean ? '원두 수정' : '원두 추가'} onClose={onClose} onSubmit={save}>
      <Field label="이름"><input name="name" required maxLength={100} defaultValue={bean?.name} /></Field>
      <div className="row">
        <Field label="로스터"><input name="roaster" maxLength={100} defaultValue={bean?.roaster} /></Field>
        <Field label="산지"><input name="origin" maxLength={100} defaultValue={bean?.origin} /></Field>
      </div>
      <div className="row">
        <Field label="품종"><input name="variety" maxLength={100} defaultValue={bean?.variety} /></Field>
        <Field label="가공 방식"><input name="process" maxLength={100} defaultValue={bean?.process} /></Field>
      </div>
      <Field label="테이스팅 노트"><input name="tastingNotes" maxLength={500} defaultValue={bean?.tastingNotes} /></Field>
      <Field label="로스팅 날짜"><input name="roastedOn" type="date" defaultValue={bean?.roastedOn ?? ''} /></Field>
      <div className="row">
        <Field label="마시기 좋은 시작 (로스팅 후 일)"><input name="restFromDays" type="number" min={0} max={365} required defaultValue={bean?.restFromDays ?? 7} /></Field>
        <Field label="마시기 좋은 끝 (일)"><input name="restToDays" type="number" min={0} max={365} required defaultValue={bean?.restToDays ?? 30} /></Field>
      </div>
      <div className="row">
        <Field label="구매 무게 (g)"><input name="weightG" type="number" min={1} max={99999} step="0.1" required defaultValue={bean?.weightG ?? 200} /></Field>
        {bean && <Field label="남은 무게 (g)"><input name="remainingG" type="number" min={0} max={99999} step="0.1" required defaultValue={bean.remainingG} /></Field>}
      </div>
    </FormDialog>
  )
}

function PriceForm({ bean, act, onClose }: { bean: Bean; act: Act; onClose: () => void }) {
  const save = (form: FormData) =>
    act('POST', `/beans/${bean.id}/prices`, {
      seller: text(form, 'seller'),
      priceWon: Number(text(form, 'priceWon')),
      weightG: Number(text(form, 'weightG')),
      url: text(form, 'url'),
      checkedOn: today(),
    })
  return (
    <FormDialog title={`${bean.name} 가격 추가`} onClose={onClose} onSubmit={save}>
      <Field label="판매처"><input name="seller" required maxLength={100} /></Field>
      <div className="row">
        <Field label="가격 (원)"><input name="priceWon" type="number" min={1} max={99999999} required /></Field>
        <Field label="무게 (g)"><input name="weightG" type="number" min={1} max={99999} step="0.1" required defaultValue={bean.weightG} /></Field>
      </div>
      <Field label="링크 (선택)"><input name="url" type="url" pattern="https?://.+" maxLength={500} placeholder="https://" /></Field>
    </FormDialog>
  )
}
