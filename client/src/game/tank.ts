import * as THREE from 'three'

const GREEN = 0x00ff00
const material = new THREE.LineBasicMaterial({ color: GREEN })

export type AIState = 'advance' | 'strafe' | 'retreat' | 'idle'

export interface EnemyTank {
  mesh: THREE.Group
  speed: number
  rotationSpeed: number
  alive: boolean
  shootTimer: number
  state: AIState
  stateTimer: number
  strafeDir: 1 | -1
}

export function createEnemyTank(): THREE.Group {
  const tank = new THREE.Group()

  // Hull — flat box shape
  const hullWidth = 2.5
  const hullHeight = 1.0
  const hullDepth = 3.5
  const hullGeo = new THREE.BoxGeometry(hullWidth, hullHeight, hullDepth)
  const hullEdges = new THREE.EdgesGeometry(hullGeo)
  const hull = new THREE.LineSegments(hullEdges, material)
  hull.position.y = hullHeight / 2
  tank.add(hull)

  // Turret — smaller box on top
  const turretWidth = 1.5
  const turretHeight = 0.8
  const turretDepth = 1.8
  const turretGeo = new THREE.BoxGeometry(turretWidth, turretHeight, turretDepth)
  const turretEdges = new THREE.EdgesGeometry(turretGeo)
  const turret = new THREE.LineSegments(turretEdges, material)
  turret.position.y = hullHeight + turretHeight / 2
  tank.add(turret)

  // Cannon barrel — line extending from turret
  const barrelPoints = [
    new THREE.Vector3(0, hullHeight + turretHeight / 2, -turretDepth / 2),
    new THREE.Vector3(0, hullHeight + turretHeight / 2, -turretDepth / 2 - 2.5),
  ]
  const barrelGeo = new THREE.BufferGeometry().setFromPoints(barrelPoints)
  const barrel = new THREE.LineSegments(barrelGeo, material)
  tank.add(barrel)

  // Tracks — lines along the bottom sides
  const trackY = 0.15
  const trackPoints = [
    // Left track
    new THREE.Vector3(-hullWidth / 2 - 0.2, trackY, -hullDepth / 2),
    new THREE.Vector3(-hullWidth / 2 - 0.2, trackY, hullDepth / 2),
    new THREE.Vector3(-hullWidth / 2 - 0.2, trackY + 0.5, -hullDepth / 2),
    new THREE.Vector3(-hullWidth / 2 - 0.2, trackY + 0.5, hullDepth / 2),
    // Left track vertical edges
    new THREE.Vector3(-hullWidth / 2 - 0.2, trackY, -hullDepth / 2),
    new THREE.Vector3(-hullWidth / 2 - 0.2, trackY + 0.5, -hullDepth / 2),
    new THREE.Vector3(-hullWidth / 2 - 0.2, trackY, hullDepth / 2),
    new THREE.Vector3(-hullWidth / 2 - 0.2, trackY + 0.5, hullDepth / 2),
    // Right track
    new THREE.Vector3(hullWidth / 2 + 0.2, trackY, -hullDepth / 2),
    new THREE.Vector3(hullWidth / 2 + 0.2, trackY, hullDepth / 2),
    new THREE.Vector3(hullWidth / 2 + 0.2, trackY + 0.5, -hullDepth / 2),
    new THREE.Vector3(hullWidth / 2 + 0.2, trackY + 0.5, hullDepth / 2),
    // Right track vertical edges
    new THREE.Vector3(hullWidth / 2 + 0.2, trackY, -hullDepth / 2),
    new THREE.Vector3(hullWidth / 2 + 0.2, trackY + 0.5, -hullDepth / 2),
    new THREE.Vector3(hullWidth / 2 + 0.2, trackY, hullDepth / 2),
    new THREE.Vector3(hullWidth / 2 + 0.2, trackY + 0.5, hullDepth / 2),
  ]
  const trackGeo = new THREE.BufferGeometry().setFromPoints(trackPoints)
  const tracks = new THREE.LineSegments(trackGeo, material)
  tank.add(tracks)

  return tank
}

export function spawnEnemyTank(): EnemyTank {
  const mesh = createEnemyTank()

  // Random position 30–60 units away from origin
  const angle = Math.random() * Math.PI * 2
  const dist = 30 + Math.random() * 30
  mesh.position.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist)

  // Face toward the center
  mesh.lookAt(0, 0, 0)

  return {
    mesh,
    speed: 3 + Math.random() * 3,
    rotationSpeed: 0.5 + Math.random() * 0.5,
    alive: true,
    shootTimer: 2 + Math.random() * 3,
    state: 'advance',
    stateTimer: 2 + Math.random() * 3,
    strafeDir: Math.random() > 0.5 ? 1 : -1,
  }
}
