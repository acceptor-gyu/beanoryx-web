import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react'

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  )
}

/** 저장에 성공하면(onSubmit이 true) 닫히는 입력 창 */
export function FormDialog(props: {
  title: string
  children: ReactNode
  onClose: () => void
  onSubmit: (form: FormData) => Promise<boolean>
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [state, setState] = useState<'idle' | 'saving' | 'failed'>('idle')
  useEffect(() => dialog.current?.showModal(), [])

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setState('saving')
    if (await props.onSubmit(form)) props.onClose()
    else setState('failed')
  }

  return (
    <dialog ref={dialog} aria-label={props.title} onClose={props.onClose}>
      <form onSubmit={(e) => void submit(e)}>
        <h2>{props.title}</h2>
        {props.children}
        {state === 'failed' && (
          <p className="error" role="alert">저장하지 못했습니다. 입력값과 서버 상태를 확인해 주세요.</p>
        )}
        <div className="actions">
          <button type="button" onClick={props.onClose}>취소</button>
          <button className="primary" disabled={state === 'saving'}>저장</button>
        </div>
      </form>
    </dialog>
  )
}

export const text = (form: FormData, key: string) => String(form.get(key) ?? '').trim()

export const optionalNumber = (form: FormData, key: string) => {
  const value = text(form, key)
  return value === '' ? null : Number(value)
}

export const confirmDelete = (name: string) => confirm(`"${name}" 삭제할까요? 되돌릴 수 없습니다.`)
