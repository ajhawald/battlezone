import { useEffect, useRef } from 'react'

interface RadarProps {
  enemies: { x: number; z: number }[]
  playerRotation: number
}

const RADAR_SIZE = 160
const RADAR_RANGE = 80 // world units visible on radar

export default function Radar({ enemies, playerRotation }: RadarProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const cx = RADAR_SIZE / 2
    const cy = RADAR_SIZE / 2
    const radius = RADAR_SIZE / 2 - 4

    // Clear
    ctx.clearRect(0, 0, RADAR_SIZE, RADAR_SIZE)

    // Radar circle outline
    ctx.strokeStyle = '#00ff00'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.stroke()

    // Cross hairs
    ctx.strokeStyle = '#004400'
    ctx.lineWidth = 0.5
    ctx.beginPath()
    ctx.moveTo(cx, cy - radius)
    ctx.lineTo(cx, cy + radius)
    ctx.moveTo(cx - radius, cy)
    ctx.lineTo(cx + radius, cy)
    ctx.stroke()

    // Range ring at 50%
    ctx.beginPath()
    ctx.arc(cx, cy, radius / 2, 0, Math.PI * 2)
    ctx.stroke()

    // Player dot (center)
    ctx.fillStyle = '#00ff00'
    ctx.beginPath()
    ctx.arc(cx, cy, 3, 0, Math.PI * 2)
    ctx.fill()

    // Player direction indicator
    ctx.strokeStyle = '#00ff00'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.lineTo(cx, cy - 12)
    ctx.stroke()

    // Enemy blips — rotated relative to player facing direction
    ctx.fillStyle = '#00ff00'
    for (const e of enemies) {
      // Rotate enemy position by player rotation so "up" on radar = player facing direction
      const cos = Math.cos(playerRotation)
      const sin = Math.sin(playerRotation)
      const rx = e.x * cos - e.z * sin
      const rz = e.x * sin + e.z * cos

      const scale = radius / RADAR_RANGE
      const px = cx + rx * scale
      const py = cy + rz * scale

      // Only draw if within radar circle
      const dx = px - cx
      const dy = py - cy
      if (dx * dx + dy * dy > radius * radius) continue

      ctx.beginPath()
      ctx.arc(px, py, 3, 0, Math.PI * 2)
      ctx.fill()
    }
  }, [enemies, playerRotation])

  return (
    <canvas
      ref={canvasRef}
      width={RADAR_SIZE}
      height={RADAR_SIZE}
      className="radar"
    />
  )
}
