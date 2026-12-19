import { remotePlayer } from '../game/net/peer.ts'
import { playerMotion } from '../game/playerMotion.ts'
import { useT } from '../i18n/index.ts'

const MAP_HALF = 48

function toMap(x: number, z: number) {
  const u = ((x + MAP_HALF) / (MAP_HALF * 2)) * 100
  const v = ((z + MAP_HALF) / (MAP_HALF * 2)) * 100
  return {
    left: `${Math.max(4, Math.min(96, u))}%`,
    top: `${Math.max(4, Math.min(96, v))}%`,
  }
}

export function VersusMinimap() {
  const t = useT()
  const me = toMap(playerMotion.x, playerMotion.z)
  const foe = toMap(remotePlayer.x, remotePlayer.z)

  return (
    <div className="absolute right-3 top-3 z-20 w-36 rounded-2xl border border-cyan-200/30 bg-black/70 p-2 shadow-lg backdrop-blur-sm md:right-5 md:top-5 md:w-44">
      <div className="mb-1 text-[10px] font-bold tracking-wide text-cyan-100">{t('skill.drone.map')}</div>
      <div className="relative h-28 overflow-hidden rounded-xl border border-white/10 bg-[#0b1a24] md:h-36">
        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'linear-gradient(#94a3b8 1px, transparent 1px), linear-gradient(90deg, #94a3b8 1px, transparent 1px)', backgroundSize: '25% 25%' }} />
        <div
          className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-cyan-300 shadow-[0_0_8px_#67e8f9]"
          style={me}
        />
        {remotePlayer.active && (
          <div
            className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-rose-400 shadow-[0_0_8px_#fb7185]"
            style={foe}
          />
        )}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-white/55">
        <span className="text-cyan-200">{t('versus.you')}</span>
        <span className="text-rose-200">{t('versus.foe')}</span>
      </div>
    </div>
  )
}
