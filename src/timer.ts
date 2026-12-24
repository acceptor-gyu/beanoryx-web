import type { RecipeStep } from './api'

/** 경과 시간에 해당하는 단계. 모두 끝났으면 index가 steps.length와 같다. */
export function stepAt(steps: RecipeStep[], elapsed: number): { index: number; remaining: number } {
  let end = 0
  for (const [index, step] of steps.entries()) {
    end += step.durationSec
    if (elapsed < end) return { index, remaining: end - elapsed }
  }
  return { index: steps.length, remaining: 0 }
}

export const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`
