import type { Item, TrackId } from '../types'
import { ai } from './ai'
import { ai2 } from './ai2'
import { fundamentals } from './fundamentals'
import { infra } from './infra'
import { ml } from './ml'
import { quant } from './quant'
import { software } from './software'
import { software2 } from './software2'

export const BY_TRACK: Record<TrackId, Item[]> = {
  fundamentals,
  software: [...software, ...software2],
  infra,
  ml,
  ai: [...ai, ...ai2],
  quant,
}
export const ITEMS: Item[] = Object.values(BY_TRACK).flat()
export const itemById = (id: string) => ITEMS.find(i => i.id === id)
