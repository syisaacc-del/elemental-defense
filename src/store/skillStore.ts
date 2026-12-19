import { create } from 'zustand'
import { BLINK_CHARGES, type CharacterId } from '../data/characters.ts'

type SkillStore = {
  character: CharacterId
  remoteCharacter: CharacterId
  eReadyAt: number
  fReadyAt: number
  blinkCharges: number
  blinkGapUntil: number
  droneUntil: number
  stimUntil: number
  stealthUntil: number
  patch: (part: Partial<SkillStore>) => void
  reset: (character?: CharacterId) => void
}

export const useSkillStore = create<SkillStore>((set, get) => ({
  character: 'scout',
  remoteCharacter: 'scout',
  eReadyAt: 0,
  fReadyAt: 0,
  blinkCharges: BLINK_CHARGES,
  blinkGapUntil: 0,
  droneUntil: 0,
  stimUntil: 0,
  stealthUntil: 0,
  patch: set,
  reset: (character) =>
    set({
      character: character ?? get().character,
      eReadyAt: 0,
      fReadyAt: 0,
      blinkCharges: BLINK_CHARGES,
      blinkGapUntil: 0,
      droneUntil: 0,
      stimUntil: 0,
      stealthUntil: 0,
    }),
}))

export function stimActive(now = performance.now()) {
  return now < useSkillStore.getState().stimUntil
}

export function stealthActive(now = performance.now()) {
  return now < useSkillStore.getState().stealthUntil
}

export function droneActive(now = performance.now()) {
  return now < useSkillStore.getState().droneUntil
}
