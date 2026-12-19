import { useEffect, useState } from 'react'
import { BLINK_CHARGES, getCharacter } from '../data/characters.ts'
import { ELEMENT_COLORS } from '../data/elements.ts'
import { getWeapon } from '../data/weapons.ts'
import { leaveVersus, requestRematch, useVersusStore, VERSUS_HP, VERSUS_WINS_NEEDED } from '../game/net/peer.ts'
import { useIsTouch } from '../game/useIsTouch.ts'
import { localizedWeapon, useT } from '../i18n/index.ts'
import { formatKey, useSettingsStore } from '../store/settingsStore.ts'
import { useGameStore } from '../store/gameStore.ts'
import { useSkillStore } from '../store/skillStore.ts'
import { Crosshair, ReloadHint } from './Hud.tsx'
import { VersusMinimap } from './VersusMinimap.tsx'

function HpBar({ label, hp, color }: { label: string; hp: number; color: string }) {
  const pct = Math.max(0, Math.min(1, hp / VERSUS_HP))
  return (
    <div className="w-40 md:w-56">
      <div className="mb-1 flex justify-between text-[11px] font-semibold text-white/70">
        <span>{label}</span>
        <span>{hp}</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-white/15">
        <div
          className="h-full rounded-full transition-[width] duration-200"
          style={{ width: `${pct * 100}%`, background: color }}
        />
      </div>
    </div>
  )
}

function SkillChip({
  keyName,
  name,
  ready,
  extra,
}: {
  keyName: string
  name: string
  ready: boolean
  extra: string
}) {
  return (
    <div
      className={`min-w-36 rounded-2xl border px-3 py-2 ${
        ready ? 'border-amber-200/40 bg-black/55' : 'border-white/10 bg-black/40'
      }`}
    >
      <div className="text-[10px] text-white/50">
        {keyName} · {extra}
      </div>
      <div className={`text-sm font-bold ${ready ? 'text-amber-100' : 'text-white/55'}`}>{name}</div>
    </div>
  )
}

function Stars({ wins }: { wins: number }) {
  return (
    <span className="tracking-widest text-amber-300">
      {Array.from({ length: VERSUS_WINS_NEEDED }, (_, i) => (i < wins ? '★' : '☆')).join('')}
    </span>
  )
}

export function VersusHud() {
  const t = useT()
  const language = useSettingsStore((state) => state.language)
  const phase = useGameStore((state) => state.phase)
  const mode = useGameStore((state) => state.mode)
  const isPointerLocked = useGameStore((state) => state.isPointerLocked)
  const versusPhase = useVersusStore((state) => state.phase)
  const myHp = useVersusStore((state) => state.myHp)
  const remoteHp = useVersusStore((state) => state.remoteHp)
  const myWins = useVersusStore((state) => state.myWins)
  const remoteWins = useVersusStore((state) => state.remoteWins)
  const round = useVersusStore((state) => state.round)
  const result = useVersusStore((state) => state.result)
  const invincibleUntil = useVersusStore((state) => state.invincibleUntil)
  const myAura = useVersusStore((state) => state.myAura)
  const loadout = useGameStore((state) => state.loadout)
  const currentSlot = useGameStore((state) => state.currentSlot)
  const isTouch = useIsTouch()
  const keys = useSettingsStore((state) => state.keys)
  const character = useSkillStore((state) => state.character)
  const eReadyAt = useSkillStore((state) => state.eReadyAt)
  const fReadyAt = useSkillStore((state) => state.fReadyAt)
  const blinkCharges = useSkillStore((state) => state.blinkCharges)
  const droneUntil = useSkillStore((state) => state.droneUntil)
  const stimUntil = useSkillStore((state) => state.stimUntil)
  const stealthUntil = useSkillStore((state) => state.stealthUntil)
  const myRematch = useVersusStore((state) => state.myRematch)
  const remoteRematch = useVersusStore((state) => state.remoteRematch)
  const bounceBomb = useGameStore((state) => state.bounceBomb)
  const [now, setNow] = useState(() => performance.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(performance.now()), 100)
    return () => window.clearInterval(timer)
  }, [])

  if (mode !== 'versus' || phase !== 'playing') return null

  const shieldLeft = Math.max(0, (invincibleUntil - now) / 1000)
  const ended = versusPhase === 'ended'
  const charDef = getCharacter(character)
  const droneOn = now < droneUntil
  const stimOn = now < stimUntil
  const stealthOn = now < stealthUntil

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {!isTouch && !isPointerLocked && !ended && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/35">
          <div className="rounded-2xl border border-white/15 bg-black/60 px-8 py-5 text-center">
            <p className="text-xl font-bold text-white">{t('versus.click')}</p>
            <p className="mt-2 text-sm text-white/65">
              {t('versus.hint', { reload: formatKey(keys.reload), camera: formatKey(keys.camera) })}
            </p>
          </div>
        </div>
      )}

      {(isTouch || isPointerLocked) && !ended && <Crosshair />}
      {!ended && <ReloadHint />}

      <div className="absolute left-1/2 top-2 flex -translate-x-1/2 flex-col items-center gap-2 md:top-5">
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/50 px-4 py-2">
          <div className="text-center">
            <div className="text-[10px] text-cyan-200/80">{t('versus.you')}</div>
            <div className="text-lg font-black leading-none text-white">{myWins}</div>
            <Stars wins={myWins} />
          </div>
          <div className="px-2 text-center">
            <div className="text-[10px] text-white/50">#</div>
            <div className="text-base font-black text-white/85">{round}</div>
            <div className="text-[10px] text-white/50">{t('versus.round')}</div>
          </div>
          <div className="text-center">
            <div className="text-[10px] text-rose-200/80">{t('versus.foe')}</div>
            <div className="text-lg font-black leading-none text-white">{remoteWins}</div>
            <Stars wins={remoteWins} />
          </div>
        </div>
        <div className="flex items-start gap-4">
          <HpBar label={t('versus.you')} hp={myHp} color="#22d3ee" />
          <HpBar label={t('versus.foe')} hp={remoteHp} color="#fb7185" />
        </div>
        {shieldLeft > 0 && (
          <div className="rounded-full border border-cyan-300/50 bg-cyan-400/15 px-4 py-1 text-sm font-bold text-cyan-100">
            {t('versus.shield', { sec: shieldLeft.toFixed(1) })}
          </div>
        )}
        {myAura && (
          <div
            className="rounded-full border px-4 py-1 text-sm font-bold"
            style={{
              borderColor: `${ELEMENT_COLORS[myAura]}88`,
              background: `${ELEMENT_COLORS[myAura]}22`,
              color: ELEMENT_COLORS[myAura],
            }}
          >
            {t('versus.aura', { el: t(`el.${myAura}`) })}
          </div>
        )}
        {stealthOn && (
          <div className="rounded-full border border-violet-300/50 bg-violet-400/20 px-4 py-1 text-sm font-bold text-violet-100">
            {t('skill.stealth.on', { sec: ((stealthUntil - now) / 1000).toFixed(1) })}
          </div>
        )}
        {stimOn && (
          <div className="rounded-full border border-emerald-300/50 bg-emerald-400/20 px-4 py-1 text-sm font-bold text-emerald-100">
            {t('skill.stim.on', { sec: ((stimUntil - now) / 1000).toFixed(1) })}
          </div>
        )}
      </div>

      {droneOn && !ended && <VersusMinimap />}

      {!ended && (
        <div className="absolute bottom-52 left-3 flex flex-col gap-2 md:bottom-8 md:left-5">
          <SkillChip
            keyName="E"
            name={t(`skill.${charDef.skillE}`)}
            ready={character === 'assault' ? blinkCharges > 0 : now >= eReadyAt}
            extra={
              character === 'assault'
                ? blinkCharges > 0
                  ? t('skill.charges', { n: blinkCharges, max: BLINK_CHARGES })
                  : now < eReadyAt
                    ? `${((eReadyAt - now) / 1000).toFixed(0)}s`
                    : t('skill.ready')
                : now < eReadyAt
                  ? `${((eReadyAt - now) / 1000).toFixed(0)}s`
                  : t('skill.ready')
            }
          />
          <SkillChip
            keyName="F"
            name={t(`skill.${charDef.skillF}`)}
            ready={now >= fReadyAt}
            extra={now < fReadyAt ? `${((fReadyAt - now) / 1000).toFixed(0)}s` : t('skill.ready')}
          />
        </div>
      )}

      {loadout && !ended && (
        <div className="absolute bottom-36 left-1/2 flex -translate-x-1/2 gap-2 md:bottom-8">
          {loadout.map((item, index) => {
            const itemWeapon = localizedWeapon(getWeapon(item.id), language)
            const active = index === currentSlot
            return (
              <div
                key={`${item.id}-${index}`}
                className={`min-w-32 rounded-2xl border px-3 py-2 ${
                  active ? 'border-cyan-300 bg-cyan-400/15' : 'border-white/10 bg-black/45'
                }`}
              >
                <div className="text-[10px] text-white/50">
                  {formatKey(index === 0 ? keys.weapon1 : keys.weapon2)} · {itemWeapon.elementLabel}
                </div>
                <div className="text-sm font-bold text-white">{itemWeapon.name}</div>
                <div className="text-xs text-white/65">
                  {itemWeapon.kind === 'melee'
                    ? t('versus.melee')
                    : t('versus.mag', { a: item.ammoInMag, b: itemWeapon.magazineSize })}
                </div>
                {item.id === 'fire-sticky' && active && (
                  <div className="mt-1 text-[10px] font-bold text-amber-200">
                    {bounceBomb ? t('bomb.bounce') : t('bomb.sticky')} · L
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {ended && (
        <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-black/60">
          <div className="rounded-3xl border border-white/15 bg-slate-900/90 px-10 py-8 text-center">
            <p className="text-4xl font-black text-white">
              {result === 'win' ? t('versus.win') : result === 'lose' ? t('versus.lose') : t('versus.left')}
            </p>
            <p className="mt-3 text-lg text-white/70">{t('versus.score', { a: myWins, b: remoteWins })}</p>
            {result !== 'left' && (
              <button
                type="button"
                onClick={() => requestRematch()}
                disabled={myRematch}
                className="mt-6 w-full rounded-full bg-emerald-400 px-8 py-3 text-base font-bold text-slate-950 transition hover:bg-emerald-300 disabled:opacity-60"
              >
                {myRematch ? t('versus.rematchWait') : t('versus.rematch')}
              </button>
            )}
            {result !== 'left' && remoteRematch && !myRematch && (
              <p className="mt-2 text-sm text-emerald-200">{t('versus.rematchFoe')}</p>
            )}
            {result !== 'left' && myRematch && !remoteRematch && (
              <p className="mt-2 text-sm text-white/60">{t('versus.rematchWait')}</p>
            )}
            <button
              type="button"
              onClick={() => leaveVersus()}
              className="mt-3 rounded-full bg-cyan-400 px-8 py-3 text-base font-bold text-slate-950 transition hover:bg-cyan-300"
            >
              {t('versus.lobby')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
