'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { defaultAppearance, initialSettings, intervalFields, presetColors, presetIcons, validLibrary, type Appearance, type Settings } from '@/lib/timer-settings'
import { deletePreset, loadPresets, savePreset } from './timer-actions'

const icons = {
  timer: <><circle cx="12" cy="14" r="7"/><path d="M9 2h6m-3 5V2m5 7 2-2m-7 3v4l2 1"/></>,
  play: <path d="m9 5 11 7-11 7z" fill="currentColor" strokeLinejoin="round"/>,
  pause: <path d="M9 5v14m6-14v14" strokeWidth="3"/>,
  reset: <><path d="M4 11a8 8 0 1 1 2 6M4 5v6h6"/></>,
  minus: <path d="M6 12h12"/>,
  plus: <path d="M6 12h12m-6-6v12"/>,
  bolt: <path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>,
  rest: <><path d="M7 4v16M17 4v16"/></>,
  repeat: <><path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3"/></>,
  bookmark: <path d="M6 4h12v16l-6-4-6 4z"/>,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  settings: <><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="#302d28"/><circle cx="16" cy="12" r="2" fill="#302d28"/><circle cx="10" cy="18" r="2" fill="#302d28"/></>,
  more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  edit: <><path d="m14 5 5 5M4 20l1-5L16 4a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L9 19z"/></>,
  trash: <><path d="M4 7h16M9 7V4h6v3m3 0-1 13H7L6 7m4 4v5m4-5v5"/></>,
}
function Icon({ name, size = 20 }: { name: keyof typeof icons; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">{icons[name]}</svg>
}

function clock(seconds: number) {
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

const stepIcons = ['bolt', 'rest', 'repeat'] as const
const help = ['Time in each round', 'Break between rounds', 'Number of work intervals']
type Field = (typeof intervalFields)[number]
type Preset = NonNullable<Awaited<ReturnType<typeof loadPresets>>['presets']>[number]
const control = 'grid size-11 shrink-0 place-items-center rounded-lg border border-[#e9e3dc] bg-white text-ink transition-colors hover:bg-[#f5ede5] disabled:opacity-45'
const tabs = [
  { id: 'timer', name: 'Timer', icon: 'timer' },
  { id: 'settings', name: 'Settings & presets', icon: 'settings' },
] as const
const roundControl = 'grid size-12 shrink-0 place-items-center rounded-full border transition-colors focus-visible:outline-[#ffb698] disabled:opacity-40 sm:size-14'
const palette = {
  peach: { label: 'Peach', badge: 'bg-[#fbe8dc] text-[#943a1d]', swatch: 'bg-[#efaa88]' },
  sage: { label: 'Sage', badge: 'bg-[#e8eee5] text-[#40573e]', swatch: 'bg-[#a5bd9b]' },
  lavender: { label: 'Lavender', badge: 'bg-[#ece9f2] text-[#594a71]', swatch: 'bg-[#baa7db]' },
  sky: { label: 'Sky', badge: 'bg-[#e2edf4] text-[#315874]', swatch: 'bg-[#a2c4dc]' },
  gold: { label: 'Gold', badge: 'bg-[#f8edcf] text-[#74550f]', swatch: 'bg-[#e9c377]' },
}
const presetIconLabels = { timer: 'Timer', bolt: 'Lightning', rest: 'Pause', repeat: 'Repeat', bookmark: 'Bookmark' }

function PresetCard({ preset, selected, open, onToggle, onSelect, onEdit, onDelete }: {
  preset: Preset; selected: boolean; open: boolean; onToggle: (open: boolean) => void
  onSelect: () => void; onEdit: () => void; onDelete: () => void
}) {
  const actionId = useId()
  const gesture = useRef<{ x: number; y: number } | null>(null)
  const swiped = useRef(false)
  const menu = useRef<HTMLButtonElement>(null)
  return (
    <li className="rounded-2xl border border-line bg-panel focus-within:border-[#b65333]" onKeyDown={(event) => {
      if (event.key === 'Escape' && open) { onToggle(false); menu.current?.focus() }
    }}>
      <div className="flex items-center gap-1 p-1">
        <button type="button" aria-pressed={selected} className="flex min-w-0 flex-1 touch-pan-y items-center gap-3 rounded-xl p-2 text-left hover:bg-[#f6f0e9]"
          onPointerDown={(event) => {
            if (!event.isPrimary || event.button !== 0) return
            swiped.current = false
            gesture.current = { x: event.clientX, y: event.clientY }
          }}
          onPointerCancel={() => { gesture.current = null }}
          onPointerLeave={() => { gesture.current = null }}
          onPointerUp={(event) => {
            const start = gesture.current
            gesture.current = null
            if (!start) return
            const dx = event.clientX - start.x
            if (Math.abs(dx) < 35 || Math.abs(dx) < 1.4 * Math.abs(event.clientY - start.y)) return
            swiped.current = true
            onToggle(dx > 0)
          }}
          onClick={(event) => {
            if (swiped.current && event.detail > 0) { swiped.current = false; return }
            onSelect()
          }}>
          <span className={`grid size-10 shrink-0 place-items-center rounded-[11px] ${palette[preset.color].badge}`}><Icon name={preset.icon} size={18}/></span>
          <span className="min-w-0 flex-1"><span className="block font-bold wrap-break-word">{preset.name}</span><span className="block text-sm text-muted">{clock(preset.work)} work · {clock(preset.rest)} rest · {preset.rounds} {preset.rounds === 1 ? 'round' : 'rounds'}</span></span>
          {selected && <Icon name="check" size={17}/>}
        </button>
        <button ref={menu} type="button" aria-expanded={open} aria-controls={actionId} aria-label={`Options for ${preset.name}`} className="grid size-11 shrink-0 place-items-center rounded-lg text-muted hover:bg-[#f2ede5]" onClick={() => onToggle(!open)}><Icon name="more"/></button>
      </div>
      <div id={actionId} hidden={!open} className="border-t border-line px-2 py-1">
        <div className="flex flex-wrap gap-1">
          <button type="button" onClick={onEdit} className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-bold hover:bg-[#f2ede5]"><Icon name="edit" size={16}/>Edit</button>
          <button type="button" onClick={onDelete} className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm font-bold text-[#952e28] hover:bg-[#fbe7e4]"><Icon name="trash" size={16}/>Delete</button>
        </div>
      </div>
    </li>
  )
}

function IntervalRow({ field, index, value, update }: { field: Field; index: number; value: number; update: (value: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const display = field.key === 'rounds' ? String(value) : clock(value)
  function commit(raw: string) {
    const parts = raw.trim().split(':')
    if (raw.trim() && parts.length <= 2 && parts.every((part) => /^\d+$/.test(part))) {
      const next = parts.length === 2 && field.key !== 'rounds' ? Number(parts[0]) * 60 + Number(parts[1]) : parts.length === 1 ? Number(parts[0]) : value
      update(Math.min(field.max, Math.max(field.min, next)))
    }
    setDraft(null)
  }
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-line py-4">
      <div className="flex items-center gap-3">
        <span className={`grid size-10 shrink-0 place-items-center rounded-[11px] ${['bg-[#fbe8dc] text-[#943a1d]', 'bg-[#e8eee5] text-[#40573e]', 'bg-[#ece9f2] text-[#594a71]'][index]}`}><Icon name={stepIcons[index]} size={18}/></span>
        <div><div className="font-bold leading-tight">{field.label}</div><div className="mt-1 text-sm text-muted">{help[index]}</div></div>
      </div>
      <div className="flex items-center gap-1">
        <button type="button" className={control} aria-label={`Decrease ${field.label.toLowerCase()}`} disabled={value <= field.min} onClick={() => update(Math.max(field.min, value - field.step))}><Icon name="minus" size={16}/></button>
        <input aria-label={field.key === 'rounds' ? 'Number of rounds' : `${field.label} duration in seconds or minutes:seconds`} className="h-11 w-[60px] rounded-md bg-transparent text-center text-lg font-bold tabular-nums hover:bg-[#f6f0e9]" type="text" inputMode="numeric" value={draft ?? display}
          onFocus={(event) => event.currentTarget.select()} onChange={(event) => setDraft(event.target.value)}
          onBlur={(event) => commit(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur() }}/>
        <button type="button" className={control} aria-label={`Increase ${field.label.toLowerCase()}`} disabled={value >= field.max} onClick={() => update(Math.min(field.max, value + field.step))}><Icon name="plus" size={16}/></button>
      </div>
    </div>
  )
}

export default function HomePage() {
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('timer')
  const [settings, setSettings] = useState(initialSettings)
  const [extraRounds, setExtraRounds] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [started, setStarted] = useState<number | null>(null)
  const [offset, setOffset] = useState(0)
  const [presets, setPresets] = useState<Preset[]>([])
  const [active, setActive] = useState<Preset | null>(null)
  const [loadState, setLoadState] = useState<'idle' | 'loading' | 'error'>('idle')
  const [message, setMessage] = useState('')
  const [name, setName] = useState('')
  const [draft, setDraft] = useState<Settings>(initialSettings)
  const [appearance, setAppearance] = useState<Appearance>(defaultAppearance)
  const [editing, setEditing] = useState<Preset | null>(null)
  const [deleting, setDeleting] = useState<Preset | null>(null)
  const [openActions, setOpenActions] = useState<Preset['id'] | null>(null)
  const [saveError, setSaveError] = useState('')
  const [saving, setSaving] = useState(false)
  const library = useRef('')
  const dialog = useRef<HTMLDialogElement>(null)
  const dial = useRef<HTMLButtonElement>(null)
  const saveButton = useRef<HTMLButtonElement>(null)
  const { work, rest } = settings
  const rounds = settings.rounds + extraRounds
  const configuredTotal = work * settings.rounds + rest * (settings.rounds - 1)
  const total = configuredTotal + extraRounds * (work + rest)
  const done = elapsed >= total * 1000
  const running = started !== null && !done
  const cycle = (work + rest) * 1000
  const round = Math.min(rounds, Math.floor(elapsed / cycle) + 1)
  const within = elapsed % cycle
  const resting = !done && within >= work * 1000 && round < rounds
  const duration = resting ? rest : work
  const left = done ? 0 : Math.max(0, duration - (within - (resting ? work * 1000 : 0)) / 1000)
  const phase = done ? 'Complete' : resting ? 'Rest interval' : 'Work interval'
  const ringFill = done ? 0 : (resting ? 1 - left / duration : left / duration) * 100

  useEffect(() => {
    if (started === null || done) return
    const tick = () => {
      const elapsedNow = Math.min(total * 1000, offset + performance.now() - started)
      setElapsed(elapsedNow)
      if (elapsedNow >= total * 1000) setStarted(null)
    }
    const handle = window.setInterval(tick, 80)
    return () => window.clearInterval(handle)
  }, [started, done, total, offset])

  function refreshPresets() {
    if (!library.current) {
      try {
        const stored = localStorage.getItem('interval-preset-library')
        if (!validLibrary(stored)) return
        library.current = stored
      } catch { setLoadState('error'); return }
    }
    setLoadState('loading')
    loadPresets(library.current).then((result) => {
      if (result.presets) { setPresets(result.presets); setLoadState('idle') }
      else setLoadState('error')
    }).catch(() => setLoadState('error'))
  }

  useEffect(() => { refreshPresets() }, [])

  function reset() { setStarted(null); setOffset(0); setElapsed(0); setExtraRounds(0) }
  function toggle() {
    if (running && started !== null) {
      setElapsed(Math.min(total * 1000, offset + performance.now() - started))
      setStarted(null)
    } else {
      const resume = done ? 0 : elapsed
      if (done) setExtraRounds(0)
      setElapsed(resume)
      setOffset(resume)
      setStarted(performance.now())
    }
  }

  function restartRound() {
    const now = performance.now()
    const current = started === null ? elapsed : Math.min(total * 1000, offset + now - started)
    const currentRound = Math.min(rounds - 1, Math.floor(current / cycle))
    const startOfRound = currentRound * cycle
    setElapsed(startOfRound)
    setOffset(startOfRound)
    setStarted(started !== null && current < total * 1000 ? now : null)
    setMessage(`Round ${currentRound + 1} restarted.`)
  }

  function addRound() {
    if (done || rounds >= intervalFields[2].max) return
    setExtraRounds((count) => Math.min(intervalFields[2].max - settings.rounds, count + 1))
    setMessage(`Round added. ${rounds + 1} rounds total.`)
  }

  function selectPreset(preset: Preset) {
    reset()
    setSettings(preset)
    setActive(preset)
    setMessage(`Loaded “${preset.name}”.`)
    setTab('timer')
    setOpenActions(null)
    requestAnimationFrame(() => dial.current?.focus())
  }

  function openEditor(preset: Preset | null, remove = false) {
    setEditing(remove ? null : preset)
    setDeleting(remove ? preset : null)
    setName(preset?.name ?? '')
    setDraft(preset ?? settings)
    const style = preset ?? active ?? defaultAppearance
    setAppearance({ color: style.color, icon: style.icon })
    setSaveError('')
    dialog.current?.showModal()
    requestAnimationFrame(() => document.getElementById(remove ? 'cancel-preset-dialog' : 'preset-name')?.focus())
  }

  async function submitPreset(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setSaveError('')
    try {
      if (deleting) {
        const result = await deletePreset(library.current, deleting.id)
        if (result.error) { setSaveError(result.error); return }
        setPresets((list) => list.filter((preset) => preset.id !== deleting.id))
        setActive((current) => current?.id === deleting.id ? null : current)
        setOpenActions(null)
        setMessage(`Deleted “${deleting.name}”.`)
        dialog.current?.close()
        requestAnimationFrame(() => saveButton.current?.focus())
        return
      }
      if (!library.current) {
        const stored = localStorage.getItem('interval-preset-library')
        const key = validLibrary(stored) ? stored : crypto.randomUUID()
        localStorage.setItem('interval-preset-library', key)
        library.current = key
      }
      const result = await savePreset(library.current, name, draft, appearance, editing?.id)
      if (!result.presets) { setSaveError(result.error); return }
      const preset = result.presets[0]
      setPresets((list) => editing ? list.map((item) => item.id === preset.id ? preset : item) : [preset, ...list])
      if (!editing) setActive(preset)
      else if (active?.id === preset.id) {
        const timingChanged = intervalFields.some(({ key }) => preset[key] !== settings[key])
        if (!timingChanged) setActive(preset)
        else if (started === null && elapsed === 0) { reset(); setSettings(preset); setActive(preset) }
        else setActive(null)
      }
      setMessage(`${editing ? 'Updated' : 'Saved'} “${preset.name}”.`)
      dialog.current?.close()
    } catch {
      setSaveError(deleting ? 'Could not delete your preset. Try again.' : 'Could not save your preset. Try again.')
    } finally { setSaving(false) }
  }

  const accent = resting ? '#b4d5ae' : '#ff9d75'
  const timerAction = running ? 'Pause timer' : done ? 'Start again' : elapsed ? 'Resume timer' : 'Start timer'
  return (
    <div className="min-h-screen bg-paper font-sans text-ink">
      <main>
        <section id="timer-panel" role="tabpanel" aria-labelledby="timer-tab" hidden={tab !== 'timer'} className="relative isolate min-h-svh bg-[#232321] text-[#fff8ef]">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_50%_48%,#39332b_0%,#232321_68%)]" aria-hidden="true"/>
          <h1 className="sr-only">Interval Timer</h1>
          <div className="absolute top-[max(1.25rem,env(safe-area-inset-top))] left-[max(1.25rem,env(safe-area-inset-left))] z-10 max-w-[calc(100%-2.5rem)] sm:top-8 sm:left-8">
            <span className="flex items-center gap-2 rounded-full border border-[#5d554c] bg-[#302d28] px-3.5 py-2 text-sm font-semibold">{active ? <span className={`grid size-6 shrink-0 place-items-center rounded-full ${palette[active.color].badge}`}><Icon name={active.icon} size={14}/></span> : <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: accent }}/>}<span className="truncate">{active?.name ?? 'Custom interval'}</span></span>
          </div>
          <div className="grid min-h-svh place-items-center">
            <div className="relative grid size-[clamp(11rem,min(76vw,54svh),27rem)] place-items-center">
              <svg aria-hidden="true" viewBox="0 0 264 264" className="pointer-events-none absolute inset-0 size-full">
                <circle cx="132" cy="132" r="129" fill="none" stroke="#776857" strokeWidth="1" strokeDasharray="1 5"/>
                <circle cx="132" cy="132" r="115" fill="none" stroke="#54493e" strokeWidth="4"/>
                {ringFill > 0 && <circle cx="132" cy="132" r="115" fill="none" stroke={accent} strokeWidth="4" pathLength="100" strokeDasharray={`${ringFill} 100`} strokeLinecap="round" transform="rotate(-90 132 132)"/>}
              </svg>
              <div className="pointer-events-none relative flex flex-col items-center gap-1">
                <span aria-live="polite" className="text-sm leading-none font-bold tracking-[0.13em] uppercase" style={{ color: accent }}>{phase}</span>
                <span role="timer" className="text-[clamp(2.75rem,min(14vw,10svh),7rem)] leading-[1.08] font-bold tracking-[-0.085em] tabular-nums">{clock(Math.ceil(left))}</span>
                <span className="text-sm font-medium text-[#e4d9ca] sm:text-base">Round {round} of {rounds}</span>
                <span aria-hidden="true" className="mt-2 text-[#ffd2ba]"><Icon name={running ? 'pause' : 'play'} size={17}/></span>
              </div>
              <button ref={dial} type="button" onClick={toggle} aria-label={timerAction} title={timerAction} className="absolute inset-0 touch-manipulation rounded-full transition-colors hover:bg-white/4 focus-visible:outline-[#ffb698]"/>
            </div>
          </div>
          <div className="absolute right-[max(1.25rem,env(safe-area-inset-right))] bottom-[calc(max(1rem,env(safe-area-inset-bottom))+4.5rem)] flex flex-col gap-2.5 sm:right-8 sm:bottom-8">
            <button type="button" onClick={restartRound} disabled={!running && !elapsed} className={`${roundControl} border-[#685b50] bg-[#34302a] text-[#fff8ef] hover:bg-[#4b4239]`} title="Restart current round" aria-label="Restart current round"><Icon name="reset" size={22}/></button>
            <button type="button" onClick={addRound} disabled={done || rounds >= intervalFields[2].max} className={`${roundControl} border-transparent bg-[#ffa27b] text-[#29201b] hover:bg-[#ffb698]`} title="Add a round" aria-label="Add a round"><Icon name="plus" size={24}/></button>
          </div>
        </section>
        <section id="settings-panel" role="tabpanel" aria-labelledby="settings-tab" hidden={tab !== 'settings'} className="mx-auto min-h-svh max-w-[720px] px-5 pt-9 pb-28 sm:px-8 sm:pt-14">
          <h1 className="mb-6 text-[clamp(2rem,6vw,3.5rem)] leading-none font-extrabold tracking-[-0.07em]">Settings &amp; presets</h1>
          <section aria-labelledby="settings" className="rounded-[24px] border border-line bg-panel p-5 sm:p-6">
            <h2 id="settings" className="text-[25px] leading-tight font-extrabold tracking-[-0.055em]">Timer settings</h2>
            <p className="mt-1 text-sm text-muted">Make the intervals your own.</p>
            <div className="mt-2">
              {intervalFields.map((field, index) => <IntervalRow key={field.key} field={field} index={index} value={settings[field.key]} update={(value) => {
                if (value === settings[field.key]) return
                reset(); setActive(null); setSettings({ ...settings, [field.key]: value })
              }}/>)}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#f2ede5] px-3 py-2">
              <div className="flex min-h-9 items-center gap-2 text-sm font-semibold text-muted"><Icon name="timer" size={17}/>Total time</div>
              <span className="text-lg font-extrabold tabular-nums">{clock(configuredTotal)}</span>
            </div>
            <button ref={saveButton} type="button" className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-lg font-bold text-[#973c23] transition-colors hover:bg-[#faece1]" onClick={() => openEditor(null)}><Icon name="bookmark" size={17}/>Save as preset</button>
          </section>
        <section aria-labelledby="presets" className="mt-8 sm:mt-9">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <h2 id="presets" className="flex items-center gap-2.5 text-[26px] leading-tight font-extrabold tracking-[-0.055em]"><Icon name="bookmark" size={21}/> Saved presets</h2>
              <p className="mt-1 text-sm text-muted">{presets.length ? 'Swipe right or use the options button to manage a preset.' : 'Your go-to routines, ready when you are.'}</p>
            </div>
            <span className="rounded-full border border-line bg-panel px-3 py-1 text-sm font-semibold text-muted">{presets.length} saved</span>
          </div>
          {loadState === 'error' && <div className="mb-2 flex flex-wrap items-center gap-3 text-sm text-[#973c23]"><p>Could not load presets.</p><button type="button" className="min-h-11 underline" onClick={refreshPresets}>Try again</button></div>}
          {loadState === 'loading' && !presets.length ? <p className="py-4 text-sm text-muted" role="status">Loading presets…</p> : !presets.length ? (
            <div className="flex items-center gap-3 rounded-2xl border border-dashed border-[#d5c9bb] bg-[#faf6ef] px-4 py-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-[11px] bg-[#fbe8dc] text-[#943a1d]"><Icon name="bookmark" size={18}/></span>
              <div><p className="font-bold">No presets yet</p><p className="text-sm text-muted">Save your current settings to use them again from this browser.</p></div>
            </div>
          ) : <ul className="grid gap-3 sm:grid-cols-2">
            {presets.map((preset) => <PresetCard key={preset.id} preset={preset} selected={preset.id === active?.id} open={openActions === preset.id}
              onToggle={(open) => setOpenActions(open ? preset.id : null)} onSelect={() => selectPreset(preset)}
              onEdit={() => openEditor(preset)} onDelete={() => openEditor(preset, true)}/>)}
          </ul>}
        </section>
        </section>
      </main>
      <div role="tablist" aria-label="Interval timer views" className="fixed z-20 bottom-[max(1rem,env(safe-area-inset-bottom))] left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full border border-[#5d554c] bg-[#302d28] p-1 shadow-lg sm:bottom-8">
        {tabs.map(({ id, name: label, icon }) => <button key={id} id={`${id}-tab`} type="button" role="tab" aria-controls={`${id}-panel`} aria-selected={id === tab} tabIndex={id === tab ? 0 : -1} onClick={() => setTab(id)} onKeyDown={(event) => {
          if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
          event.preventDefault()
          const target = event.key === 'Home' ? 'timer' : event.key === 'End' ? 'settings' : id === 'timer' ? 'settings' : 'timer'
          setTab(target)
          document.getElementById(`${target}-tab`)?.focus()
        }} className="flex h-11 shrink-0 items-center gap-2 rounded-full px-3.5 text-sm font-bold whitespace-nowrap text-[#e4d9ca] transition-colors hover:bg-[#463d33] focus-visible:outline-[#ffb698] aria-selected:bg-[#ffa27b] aria-selected:text-[#29201b]"><Icon name={icon} size={17}/>{label}</button>)}
      </div>
      <div role="status" className="sr-only">{message}</div>
      <dialog ref={dialog} aria-labelledby="save-heading" onCancel={(event) => { if (saving) event.preventDefault() }} className="m-auto max-h-[90svh] w-[min(92vw,464px)] overflow-y-auto rounded-[24px] border border-line bg-panel p-5 text-ink shadow-2xl backdrop:bg-black/45 sm:p-6">
        <form onSubmit={submitPreset}>
          <h2 id="save-heading" className="text-2xl font-extrabold tracking-tight">{deleting ? 'Delete preset?' : editing ? 'Edit preset' : 'Save preset'}</h2>
          {deleting ? <p className="mt-2 text-sm text-muted wrap-break-word">“{deleting.name}” will be removed from your saved presets. This can’t be undone.</p> : <>
            <p className="mt-1 mb-4 text-sm text-muted">{editing ? 'Update the intervals or change how this preset looks.' : `${clock(draft.work)} work · ${clock(draft.rest)} rest · ${draft.rounds} ${draft.rounds === 1 ? 'round' : 'rounds'}`}</p>
            <label htmlFor="preset-name" className="mb-2 block text-sm font-bold">Preset name</label>
            <input id="preset-name" placeholder="e.g. Morning stretch" required maxLength={48} value={name} onChange={(event) => setName(event.target.value)} className="min-h-11 w-full rounded-lg border border-[#bbae9e] bg-white px-3 placeholder:text-muted"/>
            {editing && <div className="mt-1">
              {intervalFields.map((field, index) => <IntervalRow key={field.key} field={field} index={index} value={draft[field.key]} update={(value) => setDraft((current) => ({ ...current, [field.key]: value }))}/>)}
            </div>}
            <fieldset className="mt-4">
              <legend className="mb-2 text-sm font-bold">Color</legend>
              <div className="flex flex-wrap gap-2">
                {presetColors.map((color) => <label key={color} className="relative grid size-11 cursor-pointer place-items-center">
                  <input type="radio" name="preset-color" value={color} className="peer sr-only" checked={appearance.color === color} onChange={() => setAppearance({ ...appearance, color })}/>
                  <span className={`grid size-10 place-items-center rounded-full text-ink ring-offset-2 ring-offset-panel peer-checked:ring-2 peer-checked:ring-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 ${palette[color].swatch}`}>{appearance.color === color && <Icon name="check" size={17}/>}</span>
                  <span className="sr-only">{palette[color].label}</span>
                </label>)}
              </div>
            </fieldset>
            <fieldset className="mt-4">
              <legend className="mb-2 text-sm font-bold">Icon</legend>
              <div className="flex flex-wrap gap-2">
                {presetIcons.map((icon) => <label key={icon} className="relative grid size-11 cursor-pointer place-items-center">
                  <input type="radio" name="preset-icon" value={icon} className="peer sr-only" checked={appearance.icon === icon} onChange={() => setAppearance({ ...appearance, icon })}/>
                  <span className="grid size-11 place-items-center rounded-lg border border-line bg-white peer-checked:border-[#9b4c31] peer-checked:bg-[#fbe8dc] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2"><Icon name={icon} size={20}/></span>
                  <span className="sr-only">{presetIconLabels[icon]}</span>
                </label>)}
              </div>
            </fieldset>
          </>}
          {saveError && <p role="alert" className="mt-2 text-sm font-semibold text-[#973c23]">{saveError}</p>}
          <div className="mt-5 flex justify-end gap-2">
            <button id="cancel-preset-dialog" type="button" onClick={() => dialog.current?.close()} disabled={saving} className="min-h-11 rounded-lg px-4 font-bold hover:bg-[#f2ede5]">Cancel</button>
            <button type="submit" disabled={saving} className={`min-h-11 rounded-lg px-4 font-extrabold disabled:opacity-70 ${deleting ? 'bg-[#952e28] text-white hover:bg-[#7e211c]' : 'bg-[#ffa27b] text-ink hover:bg-[#ffb698]'}`}>{deleting ? (saving ? 'Deleting…' : 'Delete preset') : saving ? 'Saving…' : editing ? 'Save changes' : 'Save preset'}</button>
          </div>
        </form>
      </dialog>
    </div>
  )
}
