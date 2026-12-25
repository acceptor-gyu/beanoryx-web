import { useState } from 'react'
import { convertClicks, describeClicks, findGrinder, type Grinder, GRINDERS } from './grinders'
import { Field } from './ui'

const STORAGE_KEY = 'beanoryx.grinder'

/** 이 기기에 저장해 두는 내 그라인더 */
export function useMyGrinder(): [Grinder, (id: string) => void] {
  const [id, setId] = useState(() => localStorage.getItem(STORAGE_KEY))
  return [
    findGrinder(id) ?? GRINDERS[0]!,
    (next) => {
      localStorage.setItem(STORAGE_KEY, next)
      setId(next)
    },
  ]
}

export function GrinderConverter() {
  const [mine, setMine] = useMyGrinder()
  const [clicks, setClicks] = useState(20)
  const [fromId, setFromId] = useState(mine.id)
  const from = findGrinder(fromId)!
  const options = GRINDERS.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)
  return (
    <>
      <div className="toolbar"><h2>분쇄도 변환</h2></div>
      <section className="card">
        <Field label="내 그라인더 (레시피에 변환 값이 함께 표시됩니다)">
          <select value={mine.id} onChange={(e) => setMine(e.target.value)}>{options}</select>
        </Field>
        <div className="row">
          <Field label="기준 그라인더"><select value={fromId} onChange={(e) => setFromId(e.target.value)}>{options}</select></Field>
          <Field label="총 클릭 (영점부터)"><input type="number" min={0} max={9999} value={clicks} onChange={(e) => setClicks(Math.max(0, Math.round(Number(e.target.value))))} /></Field>
        </div>
        <table>
          <tbody>
            {GRINDERS.filter((g) => g.id !== fromId).map((g) => (
              <tr key={g.id} className={g.id === mine.id ? 'mine' : ''}>
                <th scope="row">{g.name}</th>
                <td>약 {describeClicks(g, convertClicks(from, g, clicks))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="muted">
          <a href="https://honestcoffeeguide.com/pour-over-grind-size/" target="_blank" rel="noreferrer">Honest Coffee Guide</a>의
          그라인더별 권장 범위로 계산한 어림값입니다. 영점과 개체 차이가 있으니 시작점으로만 쓰고 맛을 보며 맞추세요.
        </p>
      </section>
    </>
  )
}
