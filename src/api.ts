export interface Bean {
  id: number
  name: string
  roaster: string
  origin: string
  variety: string
  process: string
  tastingNotes: string
  roastedOn: string | null
  restFromDays: number
  restToDays: number
  weightG: number
  remainingG: number
}

export interface PriceQuote {
  id: number
  beanId: number
  seller: string
  priceWon: number
  weightG: number
  url: string
  checkedOn: string
}

export type BrewMethod = 'DRIP' | 'ESPRESSO' | 'OTHER'

export interface RecipeStep {
  label: string
  durationSec: number
  waterToG: number | null
}

export interface Recipe {
  id: number
  name: string
  method: BrewMethod
  doseG: number
  waterG: number
  tempC: number | null
  grinder: string | null
  grindClicks: number | null
  memo: string
  parentId: number | null
  steps: RecipeStep[]
}

export interface BrewLog {
  id: number
  beanId: number | null
  beanName: string | null
  recipeId: number | null
  recipeName: string | null
  brewedAt: string
  doseG: number
  seconds: number | null
  rating: number
  acidity: number
  body: number
  memo: string
}

export type BrewDraft = Omit<BrewLog, 'id' | 'beanName' | 'recipeName' | 'brewedAt'>

export async function send<T>(method: string, path: string, body?: unknown): Promise<T> {
  let response: Response
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch {
    throw new Error('서버에 연결할 수 없습니다. 실행 중인지 확인해 주세요.')
  }
  if (!response.ok) {
    const problem = await response.json().catch(() => null)
    throw new Error(
      problem?.detail && problem.detail !== 'Invalid request content.'
        ? problem.detail
        : `입력값을 확인해 주세요. (${response.status})`,
    )
  }
  return response.status === 204 ? (undefined as T) : response.json()
}
