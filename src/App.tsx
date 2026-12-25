import { useCallback, useEffect, useState } from 'react'
import { type Bean, type BrewDraft, type BrewLog, type PriceQuote, type Recipe, send } from './api'
import { Beans } from './Beans'
import { BrewForm, Brews } from './Brews'
import { GrinderConverter } from './GrinderConverter'
import { Recipes } from './Recipes'

export interface Data {
  beans: Bean[]
  prices: PriceQuote[]
  recipes: Recipe[]
  brews: BrewLog[]
}

/** 요청을 보낸다. 저장되면 true이고, 화면 데이터는 이어서 따로 새로 읽는다. */
export type Act = (method: string, path: string, body?: unknown) => Promise<boolean>

const TABS = { beans: '원두', recipes: '레시피', brews: '기록', grinder: '분쇄도' } as const
type Tab = keyof typeof TABS

const readTab = (): Tab => {
  const hash = location.hash.slice(1)
  return hash in TABS ? (hash as Tab) : 'beans'
}

async function load(): Promise<Data> {
  const [beans, prices, recipes, brews] = await Promise.all([
    send<Bean[]>('GET', '/beans'),
    send<PriceQuote[]>('GET', '/prices'),
    send<Recipe[]>('GET', '/recipes'),
    send<BrewLog[]>('GET', '/brews'),
  ])
  return { beans, prices, recipes, brews }
}

const messageOf = (e: unknown) => (e instanceof Error ? e.message : String(e))

export function App() {
  const [tab, setTab] = useState(readTab)
  const [data, setData] = useState<Data>()
  const [error, setError] = useState('')
  const [draft, setDraft] = useState<BrewDraft>()

  const refresh = useCallback(async (notice = '') => {
    try {
      setData(await load())
      setError('')
    } catch (e) {
      setError(notice || messageOf(e))
    }
  }, [])
  const act: Act = async (method, path, body) => {
    try {
      await send(method, path, body)
    } catch (e) {
      setError(messageOf(e))
      return false
    }
    // 이미 저장됐으므로 새로 읽기가 느리거나 실패해도 저장 실패로 보이면 안 된다. 다시 저장하면 기록이 중복된다.
    void refresh('변경한 내용은 저장됐지만 목록을 새로 읽지 못했습니다.')
    return true
  }

  useEffect(() => {
    void refresh()
    const onHash = () => setTab(readTab())
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [refresh])

  const startLog = (recipe?: Recipe, seconds: number | null = null) =>
    setDraft({
      beanId: null, recipeId: recipe?.id ?? null, doseG: recipe?.doseG ?? 20, seconds,
      rating: 3, acidity: 5, body: 5, memo: '',
    })

  return (
    <>
      <header>
        <h1>Beanoryx</h1>
        <nav>
          {Object.entries(TABS).map(([key, label]) => (
            <a key={key} href={`#${key}`} aria-current={tab === key ? 'page' : undefined}>
              {label}
            </a>
          ))}
        </nav>
      </header>
      <main>
        {error && (
          <p className="error" role="alert">
            {error} <button onClick={() => void refresh()}>새로고침</button>
          </p>
        )}
        {!data && !error && <p>불러오는 중</p>}
        {data && tab === 'beans' && <Beans data={data} act={act} />}
        {data && tab === 'recipes' && <Recipes recipes={data.recipes} act={act} onBrewed={startLog} />}
        {data && tab === 'brews' && <Brews brews={data.brews} act={act} onAdd={() => startLog()} />}
        {tab === 'grinder' && <GrinderConverter />}
      </main>
      {data && draft && (
        <BrewForm
          data={data}
          initial={draft}
          onClose={() => setDraft(undefined)}
          onSave={async (brew) => {
            if (!(await act('POST', '/brews', brew))) return false
            location.hash = 'brews'
            return true
          }}
        />
      )}
    </>
  )
}
