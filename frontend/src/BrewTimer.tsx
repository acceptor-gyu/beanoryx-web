import { useEffect, useRef, useState } from 'react'
import type { Recipe } from './api'
import { clock, stepAt } from './timer'

function beep(audio: AudioContext) {
  const tone = audio.createOscillator()
  const volume = audio.createGain()
  volume.gain.value = 0.2
  tone.frequency.value = 880
  tone.connect(volume).connect(audio.destination)
  tone.start()
  tone.stop(audio.currentTime + 0.2)
}

export function BrewTimer(props: { recipe: Recipe; onClose: () => void; onDone: (seconds: number) => void }) {
  const { recipe } = props
  const { steps } = recipe
  // 탭이 뒤로 가면 interval이 느려지므로, 횟수를 세지 않고 시작 시각과의 차이로 계산한다.
  const [startedAt, setStartedAt] = useState<number>()
  const [banked, setBanked] = useState(0)
  const [now, setNow] = useState(0)
  const audio = useRef<AudioContext>(undefined)

  const elapsed = banked + (startedAt === undefined ? 0 : Math.max(0, now - startedAt) / 1000)
  const running = startedAt !== undefined
  const { index, remaining } = stepAt(steps, elapsed)
  const step = steps[index]
  const next = steps[index + 1]

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setNow(Date.now()), 200)
    let released = false
    let lock: WakeLockSentinel | undefined
    // 화면 꺼짐 방지는 HTTPS나 localhost에서만 지원된다. 안 되면 없이 진행한다.
    navigator.wakeLock?.request('screen').then(
      (sentinel) => {
        if (released) void sentinel.release()
        else lock = sentinel
      },
      () => {},
    )
    return () => {
      released = true
      clearInterval(timer)
      void lock?.release()
    }
  }, [running])

  useEffect(() => {
    if (index === 0 || !audio.current) return
    beep(audio.current)
    navigator.vibrate?.(200)
  }, [index])

  useEffect(() => () => void audio.current?.close(), [])

  const toggle = () => {
    const at = Date.now()
    if (startedAt === undefined) {
      audio.current ??= new AudioContext()
      setNow(at)
      setStartedAt(at)
    } else {
      setBanked(banked + (at - startedAt) / 1000)
      setStartedAt(undefined)
    }
  }

  return (
    <section className="timer card">
      <h2>{recipe.name}</h2>
      <p className="muted">원두 {recipe.doseG}g · 물 {recipe.waterG}g{recipe.tempC !== null && ` · ${recipe.tempC}°C`}</p>
      <p className="clock" role="timer">{clock(elapsed)}</p>
      <div className="now" aria-live="polite">
        {step ? (
          <>
            <strong>{step.label}</strong>
            {step.waterToG !== null && <span>{step.waterToG}g까지</span>}
          </>
        ) : (
          <strong>{steps.length ? '추출 완료' : '자유 추출'}</strong>
        )}
      </div>
      {step && (
        <>
          <progress max={step.durationSec} value={step.durationSec - remaining} />
          <p className="muted">
            {Math.ceil(remaining)}초 남음{next && `, 다음은 ${next.label}${next.waterToG !== null ? ` ${next.waterToG}g` : ''}`}
          </p>
        </>
      )}
      <div className="actions">
        <button onClick={props.onClose}>나가기</button>
        <button className={running ? '' : 'primary'} onClick={toggle}>{running ? '일시정지' : elapsed ? '계속' : '시작'}</button>
        {elapsed > 0 && <button className={running ? 'primary' : ''} onClick={() => props.onDone(Math.round(elapsed))}>끝내고 기록</button>}
      </div>
    </section>
  )
}
