import * as THREE from 'three'

const GREEN = 0x00ff00
const material = new THREE.LineBasicMaterial({ color: GREEN })

export interface Projectile {
  mesh: THREE.Line
  velocity: THREE.Vector3
  age: number
  maxAge: number
  isPlayerShot: boolean
}

export function createProjectile(
  origin: THREE.Vector3,
  direction: THREE.Vector3,
  isPlayerShot: boolean
): Projectile {
  // Short line segment representing the projectile
  const length = 1.5
  const points = [
    new THREE.Vector3(0, 0, 0),
    direction.clone().normalize().multiplyScalar(length),
  ]
  const geo = new THREE.BufferGeometry().setFromPoints(points)
  const mesh = new THREE.Line(geo, material)
  mesh.position.copy(origin)

  return {
    mesh,
    velocity: direction.clone().normalize().multiplyScalar(80),
    age: 0,
    maxAge: 3,
    isPlayerShot,
  }
}

export function updateProjectile(p: Projectile, delta: number): boolean {
  p.age += delta
  if (p.age >= p.maxAge) return false

  p.mesh.position.addScaledVector(p.velocity, delta)
  return true
}

// Simple sphere-based collision check
export function checkHit(
  projectilePos: THREE.Vector3,
  targetPos: THREE.Vector3,
  hitRadius: number
): boolean {
  const dx = projectilePos.x - targetPos.x
  const dz = projectilePos.z - targetPos.z
  return dx * dx + dz * dz < hitRadius * hitRadius
}
