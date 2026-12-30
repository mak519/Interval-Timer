'use server'

import { getPayload } from 'payload'
import config from '@/payload.config'
import { defaultAppearance, intervalFields, presetColors, presetIcons, validInterval, validLibrary } from '@/lib/timer-settings'
import type { Appearance, Settings } from '@/lib/timer-settings'
import type { TimerPreset } from '@/payload-types'

type Preset = Pick<TimerPreset, 'id' | 'name' | 'work' | 'rest' | 'rounds'> & Appearance
type Result = { presets: Preset[]; error?: never } | { error: string; presets?: never }
const collection = 'timer-presets' as const
const serialize = ({ id, name, work, rest, rounds, color, icon }: TimerPreset): Preset => ({
  id, name, work, rest, rounds, color: color ?? defaultAppearance.color, icon: icon ?? defaultAppearance.icon,
})
const validID = (id: unknown) => (typeof id === 'string' && id.trim().length > 0 && id.length <= 128) || (typeof id === 'number' && Number.isSafeInteger(id))

export async function loadPresets(library: unknown): Promise<Result> {
  if (!validLibrary(library)) return { error: 'Presets are unavailable in this browser.' }
  try {
    const payload = await getPayload({ config })
    const { docs } = await payload.find({
      collection, context: { timerLibrary: library }, overrideAccess: false, sort: '-createdAt', limit: 50,
    })
    return { presets: docs.map(serialize) }
  } catch {
    return { error: 'Could not load presets. Try again.' }
  }
}

export async function savePreset(library: unknown, title: unknown, settings: Settings, appearance: Appearance, id?: TimerPreset['id']): Promise<Result> {
  if (!validLibrary(library)) return { error: 'Presets are unavailable in this browser.' }
  const name = typeof title === 'string' ? title.trim() : ''
  if (!name || name.length > 48) return { error: 'Enter a name between 1 and 48 characters.' }
  if (!settings || !intervalFields.every(({ key, min, max }) => validInterval(settings[key], min, max))) {
    return { error: 'Check your interval settings and try again.' }
  }
  if (!appearance || !presetColors.includes(appearance.color) || !presetIcons.includes(appearance.icon)) {
    return { error: 'Choose a preset color and icon.' }
  }
  if (id !== undefined && !validID(id)) return { error: 'Preset unavailable.' }
  try {
    const payload = await getPayload({ config })
    const context = { timerLibrary: library }
    const { work, rest, rounds } = settings
    const { color, icon } = appearance
    const data = { name, work, rest, rounds, color, icon }
    if (id !== undefined) {
      const doc = await payload.update({ collection, context, overrideAccess: false, id, data })
      return { presets: [serialize(doc)] }
    }
    const { totalDocs } = await payload.count({ collection, context, overrideAccess: false })
    if (totalDocs >= 50) return { error: 'This browser has reached its 50-preset limit.' }
    const doc = await payload.create({ collection, context, overrideAccess: false, data: { ...data, library } })
    return { presets: [serialize(doc)] }
  } catch {
    return { error: 'Could not save your preset. Try again.' }
  }
}

export async function deletePreset(library: unknown, id: TimerPreset['id']): Promise<{ error?: string }> {
  if (!validLibrary(library) || !validID(id)) return { error: 'Preset unavailable.' }
  try {
    const payload = await getPayload({ config })
    await payload.delete({ collection, context: { timerLibrary: library }, overrideAccess: false, id })
    return {}
  } catch {
    return { error: 'Could not delete your preset. Try again.' }
  }
}
