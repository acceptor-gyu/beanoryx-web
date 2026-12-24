import { type PointerEvent, useState } from 'react'
import type { Act, Data } from './App'
import type { BrewDraft, BrewLog } from './api'
import { clock } from './timer'
import { confirmDelete, Field, FormDialog, optionalNumber, text } from './ui'

const stars = (rating: number) => '★'.repeat(rating) + '☆'.repeat(5 - rating)

export function Brews({ brews, act, onAdd }: { brews: BrewLog[]; act: Act; onAdd: () => void }) {
  return (
    <>
      <div className="toolbar">
        <h2>추출 기록</h2>
        <button className="primary" onClick={onAdd}>기록 추가</button>
      </div>
      {brews.length === 0 && <p className="empty">아직 기록이 없습니다. 레시피에서 추출을 시작하면 바로 기록할 수 있습니다.</p>}
      <div className="grid">
        {brews.map((brew) => (
          <article key={brew.id} className="card brew">
            <div>
              <h3>{brew.beanName ?? '원두 미지정'}</h3>
              <p className="muted">
                {new Date(brew.brewedAt).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' })}
              </p>
              <p><span role="img" aria-label={`별점 ${brew.rating}점`}>{stars(brew.rating)}</span></p>
              <p>
                {[brew.recipeName, `${brew.doseG}g`, brew.seconds !== null && clock(brew.seconds)].filter(Boolean).join(' · ')}
              </p>
              {brew.memo && <p>{brew.memo}</p>}
              <button onClick={() => confirmDelete(brew.beanName ?? '이 기록') && void act('DELETE', `/brews/${brew.id}`)}>삭제</button>
            </div>
            <FlavorMap acidity={brew.acidity} body={brew.body} />
          </article>
        ))}
      </div>
    </>
  )
}

function FlavorMap(props: { acidity: number; body: number; onPick?: (acidity: number, body: number) => void }) {
  const pick = (event: PointerEvent<HTMLDivElement>) => {
    if (!props.onPick || (event.type === 'pointermove' && event.buttons === 0)) return
    const box = event.currentTarget.getBoundingClientRect()
    const scale = (ratio: number) => Math.min(10, Math.max(0, Math.round(ratio * 10)))
    props.onPick(scale((event.clientX - box.left) / box.width), scale(1 - (event.clientY - box.top) / box.height))
  }
  return (
    <div
      className={`flavor ${props.onPick ? 'pickable' : ''}`}
      role="img"
      aria-label={`맛 좌표: 산미 ${props.acidity}, 바디 ${props.body}`}
      onPointerDown={pick}
      onPointerMove={pick}
    >
      <span className="axis-y">바디</span>
      <span className="axis-x">산미</span>
      <i style={{ left: `${props.acidity * 10}%`, bottom: `${props.body * 10}%` }} />
    </div>
  )
}

export function BrewForm(props: {
  data: Data
  initial: BrewDraft
  onClose: () => void
  onSave: (brew: BrewDraft) => Promise<boolean>
}) {
  const { data, initial } = props
  const [flavor, setFlavor] = useState({ acidity: initial.acidity, body: initial.body })
  const save = (form: FormData) =>
    props.onSave({
      beanId: optionalNumber(form, 'beanId'),
      recipeId: optionalNumber(form, 'recipeId'),
      doseG: Number(text(form, 'doseG')),
      seconds: optionalNumber(form, 'seconds'),
      rating: Number(text(form, 'rating')),
      ...flavor,
      memo: text(form, 'memo'),
    })
  return (
    <FormDialog title="추출 기록" onClose={props.onClose} onSubmit={save}>
      <Field label="원두 (쓴 만큼 재고에서 빠집니다)">
        <select name="beanId" defaultValue={initial.beanId ?? ''}>
          <option value="">선택 안 함</option>
          {data.beans.filter((b) => b.remainingG > 0).map((b) => <option key={b.id} value={b.id}>{b.name} ({b.remainingG}g)</option>)}
        </select>
      </Field>
      <Field label="레시피">
        <select name="recipeId" defaultValue={initial.recipeId ?? ''}>
          <option value="">선택 안 함</option>
          {data.recipes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
        </select>
      </Field>
      <div className="row">
        <Field label="원두 양 (g)"><input name="doseG" type="number" min={0.1} max={99999} step="0.1" required defaultValue={initial.doseG} /></Field>
        <Field label="추출 시간 (초)"><input name="seconds" type="number" min={0} max={999999} defaultValue={initial.seconds ?? ''} /></Field>
      </div>
      <Field label="별점">
        <select name="rating" defaultValue={initial.rating}>
          {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{stars(n)}</option>)}
        </select>
      </Field>
      <div className="flavor-input">
        <FlavorMap {...flavor} onPick={(acidity, body) => setFlavor({ acidity, body })} />
        <div>
          <Field label={`산미 ${flavor.acidity}`}><input type="range" min={0} max={10} value={flavor.acidity} onChange={(e) => setFlavor({ ...flavor, acidity: Number(e.target.value) })} /></Field>
          <Field label={`바디 ${flavor.body}`}><input type="range" min={0} max={10} value={flavor.body} onChange={(e) => setFlavor({ ...flavor, body: Number(e.target.value) })} /></Field>
        </div>
      </div>
      <Field label="메모"><textarea name="memo" rows={2} maxLength={1000} /></Field>
    </FormDialog>
  )
}
