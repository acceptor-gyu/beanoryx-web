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

/** 요청을 보내고 화면 데이터를 새로 읽는다. 성공하면 true. */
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

export function App() {
  const [tab, setTab] = useState(readTab)
  const [data, setData] = useState<Data>()
  const [error, setError] = useState('')
  const [draft, setDraft] = useState<BrewDraft>()

  const run = useCallback(async (work: () => Promise<unknown>) => {
    try {
      await work()
      setData(await load())
      setError('')
      return true
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      return false
    }
  }, [])
  const act: Act = (method, path, body) => run(() => send(method, path, body))

  useEffect(() => {
    void run(async () => {})
    const onHash = () => setTab(readTab())
    addEventListener('hashchange', onHash)
    return () => removeEventListener('hashchange', onHash)
  }, [run])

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
            {error} <button onClick={() => void run(async () => {})}>새로고침</button>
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
