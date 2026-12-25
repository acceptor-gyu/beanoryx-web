import { useState } from 'react'
import type { Act } from './App'
import type { BrewMethod, Recipe, RecipeStep } from './api'
import { BrewTimer } from './BrewTimer'
import { convertClicks, describeClicks, findGrinder, GRINDERS } from './grinders'
import { useMyGrinder } from './GrinderConverter'
import { clock } from './timer'
import { confirmDelete, Field, FormDialog, optionalNumber, text } from './ui'

const METHODS: Record<BrewMethod, string> = { DRIP: '드립', ESPRESSO: '에스프레소', OTHER: '기타' }

type Editing = { mode: 'new' | 'edit' | 'variant'; recipe?: Recipe }

export function Recipes(props: { recipes: Recipe[]; act: Act; onBrewed: (recipe: Recipe, seconds: number) => void }) {
  const { recipes, act } = props
  const [query, setQuery] = useState('')
  const [method, setMethod] = useState<BrewMethod | ''>('')
  const [editing, setEditing] = useState<Editing>()
  const [brewing, setBrewing] = useState<Recipe>()

  const needle = query.trim().toLowerCase()
  const shown = recipes.filter(
    (r) => (!method || r.method === method) && `${r.name} ${r.memo}`.toLowerCase().includes(needle),
  )

  if (brewing) {
    return (
      <BrewTimer
        recipe={brewing}
        onClose={() => setBrewing(undefined)}
        onDone={(seconds) => {
          setBrewing(undefined)
          props.onBrewed(brewing, seconds)
        }}
      />
    )
  }

  return (
    <>
      <div className="toolbar">
        <h2>레시피</h2>
        <button className="primary" onClick={() => setEditing({ mode: 'new' })}>레시피 추가</button>
      </div>
      {recipes.length === 0 && <p className="empty">아직 레시피가 없습니다. 자주 쓰는 레시피를 추가해 보세요.</p>}
      {recipes.length > 0 && (
        <div className="filters">
          <input type="search" aria-label="레시피 검색" placeholder="이름, 메모 검색" value={query} onChange={(e) => setQuery(e.target.value)} />
          <select aria-label="추출 방식" value={method} onChange={(e) => setMethod(e.target.value as BrewMethod | '')}>
            <option value="">전체 방식</option>
            {Object.entries(METHODS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </div>
      )}
      {recipes.length > 0 && shown.length === 0 && <p className="empty">조건에 맞는 레시피가 없습니다.</p>}
      <div className="grid">
        {shown.map((recipe) => (
          <article key={recipe.id} className="card">
            <h3>{recipe.name}</h3>
            <p className="muted">
              {METHODS[recipe.method]}
              {recipe.parentId && ` · ${recipes.find((r) => r.id === recipe.parentId)?.name}의 변형`}
            </p>
            <p>
              원두 {recipe.doseG}g · 물 {recipe.waterG}g · 1:{(recipe.waterG / recipe.doseG).toFixed(1)}
              {recipe.tempC !== null && ` · ${recipe.tempC}°C`}
            </p>
            <Grind recipe={recipe} />
            {recipe.steps.length > 0 && (
              <ol className="steps">
                {recipe.steps.map((s, i) => (
                  <li key={i}>{s.label} <span className="muted">{clock(s.durationSec)}{s.waterToG !== null && `, ${s.waterToG}g까지`}</span></li>
                ))}
              </ol>
            )}
            {recipe.memo && <p>{recipe.memo}</p>}
            <div className="actions">
              <button className="primary" onClick={() => setBrewing(recipe)}>추출 시작</button>
              <button onClick={() => setEditing({ mode: 'variant', recipe })}>변형</button>
              <button onClick={() => setEditing({ mode: 'edit', recipe })}>수정</button>
              <button onClick={() => confirmDelete(recipe.name) && void act('DELETE', `/recipes/${recipe.id}`)}>삭제</button>
            </div>
          </article>
        ))}
      </div>
      {editing && <RecipeForm {...editing} act={act} onClose={() => setEditing(undefined)} />}
    </>
  )
}

/** 레시피의 분쇄도. 내 그라인더가 다르면 변환한 값도 보여 준다. */
function Grind({ recipe }: { recipe: Recipe }) {
  const [mine] = useMyGrinder()
  const from = findGrinder(recipe.grinder)
  if (!from || recipe.grindClicks === null) return null
  return (
    <p>
      {from.name} {describeClicks(from, recipe.grindClicks)}
      {mine.id !== from.id && (
        <><br /><strong>내 {mine.name}: 약 {describeClicks(mine, convertClicks(from, mine, recipe.grindClicks))}</strong></>
      )}
    </p>
  )
}

function RecipeForm({ mode, recipe, act, onClose }: Editing & { act: Act; onClose: () => void }) {
  const [mine] = useMyGrinder()
  const [steps, setSteps] = useState<(RecipeStep & { key: number })[]>(() =>
    (recipe?.steps ?? [{ label: '뜸 들이기', durationSec: 30, waterToG: 40 }]).map((s, key) => ({ ...s, key })),
  )
  const patch = (key: number, change: Partial<RecipeStep>) =>
    setSteps(steps.map((s) => (s.key === key ? { ...s, ...change } : s)))
  const addStep = () =>
    setSteps([...steps, { key: Math.max(-1, ...steps.map((s) => s.key)) + 1, label: `${steps.length}차 푸어`, durationSec: 40, waterToG: null }])

  const save = (form: FormData) => {
    const grindClicks = optionalNumber(form, 'grindClicks')
    const body = {
      name: text(form, 'name'),
      method: text(form, 'method'),
      doseG: Number(text(form, 'doseG')),
      waterG: Number(text(form, 'waterG')),
      tempC: optionalNumber(form, 'tempC'),
      grinder: grindClicks === null ? null : text(form, 'grinder'),
      grindClicks,
      memo: text(form, 'memo'),
      parentId: mode === 'variant' ? recipe!.id : null,
      steps: steps.map(({ key: _, ...step }) => step),
    }
    return mode === 'edit' ? act('PUT', `/recipes/${recipe!.id}`, body) : act('POST', '/recipes', body)
  }

  return (
    <FormDialog title={{ new: '레시피 추가', edit: '레시피 수정', variant: '레시피 변형' }[mode]} onClose={onClose} onSubmit={save}>
      <Field label="이름">
        <input name="name" required maxLength={100} defaultValue={mode === 'variant' ? `${recipe!.name} 변형`.slice(0, 100) : recipe?.name} />
      </Field>
      <div className="row">
        <Field label="추출 방식">
          <select name="method" defaultValue={recipe?.method ?? 'DRIP'}>
            {Object.entries(METHODS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>
        </Field>
        <Field label="물 온도 (°C)"><input name="tempC" type="number" min={0} max={100} defaultValue={recipe ? recipe.tempC ?? '' : 93} /></Field>
      </div>
      <div className="row">
        <Field label="원두 (g)"><input name="doseG" type="number" min={0.1} max={99999} step="0.1" required defaultValue={recipe?.doseG ?? 20} /></Field>
        <Field label="물 또는 추출량 (g)"><input name="waterG" type="number" min={0.1} max={99999} step="0.1" required defaultValue={recipe?.waterG ?? 300} /></Field>
      </div>
      <div className="row">
        <Field label="그라인더">
          <select name="grinder" defaultValue={recipe?.grinder ?? mine.id}>
            {GRINDERS.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
        </Field>
        <Field label="분쇄도 (영점부터 총 클릭)"><input name="grindClicks" type="number" min={0} max={9999} defaultValue={recipe?.grindClicks ?? ''} /></Field>
      </div>
      <fieldset>
        <legend>추출 단계</legend>
        {steps.map((s, i) => (
          <div key={s.key} className="step-row">
            <input aria-label={`${i + 1}단계 이름`} required maxLength={100} value={s.label} onChange={(e) => patch(s.key, { label: e.target.value })} />
            <input aria-label={`${i + 1}단계 시간(초)`} placeholder="초" type="number" min={1} max={86400} required value={s.durationSec || ''} onChange={(e) => patch(s.key, { durationSec: Number(e.target.value) })} />
            <input aria-label={`${i + 1}단계 누적 물(g)`} placeholder="누적 g" type="number" min={0} max={99999} step="0.1" value={s.waterToG ?? ''} onChange={(e) => patch(s.key, { waterToG: e.target.value === '' ? null : Number(e.target.value) })} />
            <button type="button" aria-label={`${i + 1}단계 삭제`} onClick={() => setSteps(steps.filter((x) => x.key !== s.key))}>×</button>
          </div>
        ))}
        <p className="muted">이름, 시간(초), 단계가 끝날 때의 누적 물 무게(g)</p>
        {steps.length < 30 && <button type="button" onClick={addStep}>단계 추가</button>}
      </fieldset>
      <Field label="메모"><textarea name="memo" rows={2} maxLength={1000} defaultValue={recipe?.memo} /></Field>
    </FormDialog>
  )
}
