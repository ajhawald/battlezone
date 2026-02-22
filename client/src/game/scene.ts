import * as THREE from 'three'
import { type EnemyTank, spawnEnemyTank } from './tank'
import { type Projectile, createProjectile, updateProjectile, checkHit } from './projectile'

const GREEN = 0x00ff00

export interface GameCallbacks {
  onScoreChange: (score: number) => void
  onLivesChange: (lives: number) => void
  onGameOver: (finalScore: number) => void
  onRadarUpdate: (enemies: { x: number; z: number }[], playerRotation: number) => void
}

export function initGame(container: HTMLElement, callbacks: GameCallbacks): () => void {
  // Renderer
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setSize(container.clientWidth, container.clientHeight)
  renderer.setPixelRatio(window.devicePixelRatio)
  renderer.setClearColor(0x000000)
  container.appendChild(renderer.domElement)

  // Scene
  const scene = new THREE.Scene()

  // Camera — first-person view from inside a tank
  const camera = new THREE.PerspectiveCamera(
    60,
    container.clientWidth / container.clientHeight,
    0.1,
    1000
  )
  camera.position.set(0, 2, 0) // eye height inside tank

  // Ground grid
  const gridSize = 200
  const gridDivisions = 40
  const gridMaterial = new THREE.LineBasicMaterial({ color: GREEN })

  const gridPoints: THREE.Vector3[] = []

  // Lines along X axis
  for (let i = 0; i <= gridDivisions; i++) {
    const z = (i / gridDivisions - 0.5) * gridSize
    gridPoints.push(new THREE.Vector3(-gridSize / 2, 0, z))
    gridPoints.push(new THREE.Vector3(gridSize / 2, 0, z))
  }

  // Lines along Z axis
  for (let i = 0; i <= gridDivisions; i++) {
    const x = (i / gridDivisions - 0.5) * gridSize
    gridPoints.push(new THREE.Vector3(x, 0, -gridSize / 2))
    gridPoints.push(new THREE.Vector3(x, 0, gridSize / 2))
  }

  const gridGeometry = new THREE.BufferGeometry().setFromPoints(gridPoints)
  const grid = new THREE.LineSegments(gridGeometry, gridMaterial)
  scene.add(grid)

  // Mountains on the horizon (wireframe triangles)
  const mountainMaterial = new THREE.LineBasicMaterial({ color: GREEN })
  const mountainGroup = new THREE.Group()

  function createMountain(x: number, z: number, width: number, height: number) {
    const points = [
      new THREE.Vector3(x - width / 2, 0, z),
      new THREE.Vector3(x, height, z),
      new THREE.Vector3(x, height, z),
      new THREE.Vector3(x + width / 2, 0, z),
      new THREE.Vector3(x + width / 2, 0, z),
      new THREE.Vector3(x - width / 2, 0, z),
    ]
    const geo = new THREE.BufferGeometry().setFromPoints(points)
    return new THREE.LineSegments(geo, mountainMaterial)
  }

  // Ring of mountains around the horizon
  for (let angle = 0; angle < Math.PI * 2; angle += 0.15) {
    const dist = 90 + Math.random() * 10
    const x = Math.cos(angle) * dist
    const z = Math.sin(angle) * dist
    const width = 8 + Math.random() * 12
    const height = 5 + Math.random() * 10

    const mountain = createMountain(0, 0, width, height)
    mountain.position.set(x, 0, z)
    mountain.lookAt(0, 0, 0)
    mountainGroup.add(mountain)
  }
  scene.add(mountainGroup)

  // Obstacles — wireframe pyramids and cubes scattered around
  const obstacleMaterial = new THREE.LineBasicMaterial({ color: GREEN })

  function createWireframePyramid(x: number, z: number, size: number, height: number) {
    const half = size / 2
    const points = [
      // Base
      new THREE.Vector3(-half, 0, -half), new THREE.Vector3(half, 0, -half),
      new THREE.Vector3(half, 0, -half), new THREE.Vector3(half, 0, half),
      new THREE.Vector3(half, 0, half), new THREE.Vector3(-half, 0, half),
      new THREE.Vector3(-half, 0, half), new THREE.Vector3(-half, 0, -half),
      // Edges to apex
      new THREE.Vector3(-half, 0, -half), new THREE.Vector3(0, height, 0),
      new THREE.Vector3(half, 0, -half), new THREE.Vector3(0, height, 0),
      new THREE.Vector3(half, 0, half), new THREE.Vector3(0, height, 0),
      new THREE.Vector3(-half, 0, half), new THREE.Vector3(0, height, 0),
    ]
    const geo = new THREE.BufferGeometry().setFromPoints(points)
    const pyramid = new THREE.LineSegments(geo, obstacleMaterial)
    pyramid.position.set(x, 0, z)
    return pyramid
  }

  function createWireframeCube(x: number, z: number, size: number) {
    const geometry = new THREE.BoxGeometry(size, size, size)
    const edges = new THREE.EdgesGeometry(geometry)
    const cube = new THREE.LineSegments(edges, obstacleMaterial)
    cube.position.set(x, size / 2, z)
    return cube
  }

  // Scatter some obstacles (track position and collision radius)
  interface ObstacleData {
    mesh: THREE.LineSegments
    position: THREE.Vector3
    radius: number
  }
  const obstacleData: ObstacleData[] = [
    { mesh: createWireframePyramid(15, -20, 4, 6), position: new THREE.Vector3(15, 0, -20), radius: 3 },
    { mesh: createWireframePyramid(-25, 10, 5, 8), position: new THREE.Vector3(-25, 0, 10), radius: 3.5 },
    { mesh: createWireframePyramid(30, 30, 3, 5), position: new THREE.Vector3(30, 0, 30), radius: 2.5 },
    { mesh: createWireframeCube(-15, -30, 3), position: new THREE.Vector3(-15, 0, -30), radius: 2.5 },
    { mesh: createWireframeCube(20, 15, 4), position: new THREE.Vector3(20, 0, 15), radius: 3 },
    { mesh: createWireframeCube(-35, -10, 3), position: new THREE.Vector3(-35, 0, -10), radius: 2.5 },
    { mesh: createWireframePyramid(-10, 40, 4, 7), position: new THREE.Vector3(-10, 0, 40), radius: 3 },
    { mesh: createWireframeCube(40, -15, 3), position: new THREE.Vector3(40, 0, -15), radius: 2.5 },
  ]
  obstacleData.forEach((o) => scene.add(o.mesh))

  // Enemy tanks
  const enemies: EnemyTank[] = []
  for (let i = 0; i < 4; i++) {
    const enemy = spawnEnemyTank()
    scene.add(enemy.mesh)
    enemies.push(enemy)
  }

  // Player state
  let gameOver = false
  const player = {
    position: new THREE.Vector3(0, 2, 0),
    rotation: 0, // Y-axis rotation in radians
    moveSpeed: 15,
    turnSpeed: 1,
    lives: 25,
    score: 0,
    invincibleTimer: 0,
  }
  callbacks.onLivesChange(player.lives)
  callbacks.onScoreChange(player.score)

  // Projectiles
  const projectiles: Projectile[] = []
  let shootCooldown = 0
  const SHOOT_INTERVAL = 0.5

  // Input tracking
  const keys: Record<string, boolean> = {}

  function onKeyDown(e: KeyboardEvent) {
    keys[e.code] = true
    // Shoot on Space
    if (e.code === 'Space' && shootCooldown <= 0 && !gameOver) {
      const dir = new THREE.Vector3(
        -Math.sin(player.rotation),
        0,
        -Math.cos(player.rotation)
      )
      const origin = player.position.clone()
      origin.y = 1.5 // barrel height
      const p = createProjectile(origin, dir, true)
      scene.add(p.mesh)
      projectiles.push(p)
      shootCooldown = SHOOT_INTERVAL
    }
  }
  function onKeyUp(e: KeyboardEvent) {
    keys[e.code] = false
  }
  window.addEventListener('keydown', onKeyDown)
  window.addEventListener('keyup', onKeyUp)

  // Mouse look — click to lock pointer, move mouse to look
  let isPointerLocked = false

  function onPointerLockChange() {
    isPointerLocked = document.pointerLockElement === renderer.domElement
  }
  document.addEventListener('pointerlockchange', onPointerLockChange)

  function onClick() {
    renderer.domElement.requestPointerLock()
  }
  renderer.domElement.addEventListener('click', onClick)

  function onMouseMove(e: MouseEvent) {
    if (!isPointerLocked) return
    player.rotation -= e.movementX * 0.002
  }
  document.addEventListener('mousemove', onMouseMove)

  // Clock for delta time
  const clock = new THREE.Clock()

  // Handle resize
  function onResize() {
    camera.aspect = container.clientWidth / container.clientHeight
    camera.updateProjectionMatrix()
    renderer.setSize(container.clientWidth, container.clientHeight)
  }
  window.addEventListener('resize', onResize)

  // Animation loop
  let animationId: number
  function animate() {
    animationId = requestAnimationFrame(animate)
    const delta = clock.getDelta()

    if (gameOver) {
      return
    }

    // Turning with A/D or Arrow keys
    if (keys['KeyA'] || keys['ArrowLeft']) {
      player.rotation += player.turnSpeed * delta
    }
    if (keys['KeyD'] || keys['ArrowRight']) {
      player.rotation -= player.turnSpeed * delta
    }

    // Forward/back direction based on rotation
    const forward = new THREE.Vector3(
      -Math.sin(player.rotation),
      0,
      -Math.cos(player.rotation)
    )

    // Movement with W/S or Arrow keys
    if (keys['KeyW'] || keys['ArrowUp']) {
      player.position.addScaledVector(forward, player.moveSpeed * delta)
    }
    if (keys['KeyS'] || keys['ArrowDown']) {
      player.position.addScaledVector(forward, -player.moveSpeed * delta)
    }

    // Invincibility timer
    if (player.invincibleTimer > 0) {
      player.invincibleTimer -= delta
      // Flash grid color during invincibility
      gridMaterial.color.setHex(Math.floor(player.invincibleTimer * 8) % 2 === 0 ? 0x004400 : GREEN)
    } else {
      gridMaterial.color.setHex(GREEN)
    }

    // Shoot cooldown
    shootCooldown -= delta

    // Respawn enemies when all are destroyed
    if (enemies.every((e) => !e.alive)) {
      for (let i = 0; i < 4; i++) {
        const enemy = spawnEnemyTank()
        // Spawn relative to current player position
        const angle = Math.random() * Math.PI * 2
        const dist = 40 + Math.random() * 30
        enemy.mesh.position.set(
          player.position.x + Math.cos(angle) * dist,
          0,
          player.position.z + Math.sin(angle) * dist
        )
        scene.add(enemy.mesh)
        enemies.push(enemy)
      }
    }

    // Enemy AI — state-based behavior
    for (const enemy of enemies) {
      if (!enemy.alive) continue

      const enemyPos = enemy.mesh.position
      const dirToPlayer = new THREE.Vector3()
        .subVectors(player.position, enemyPos)
        .setY(0)
      const dist = dirToPlayer.length()
      const dirNorm = dirToPlayer.clone().normalize()

      // Always face the player
      enemy.mesh.lookAt(player.position.x, 0, player.position.z)

      // State timer
      enemy.stateTimer -= delta
      if (enemy.stateTimer <= 0) {
        // Pick a new state based on distance
        if (dist > 50) {
          enemy.state = 'advance'
        } else if (dist < 12) {
          enemy.state = 'retreat'
        } else {
          // At mid range: strafe or idle
          const roll = Math.random()
          if (roll < 0.6) {
            enemy.state = 'strafe'
            enemy.strafeDir = Math.random() > 0.5 ? 1 : -1
          } else if (roll < 0.8) {
            enemy.state = 'advance'
          } else {
            enemy.state = 'idle'
          }
        }
        enemy.stateTimer = 1.5 + Math.random() * 2
      }

      // Execute state
      switch (enemy.state) {
        case 'advance':
          enemyPos.addScaledVector(dirNorm, enemy.speed * delta)
          break
        case 'retreat':
          enemyPos.addScaledVector(dirNorm, -enemy.speed * delta)
          break
        case 'strafe': {
          // Move perpendicular to the player direction
          const strafeVec = new THREE.Vector3(-dirNorm.z, 0, dirNorm.x)
          enemyPos.addScaledVector(strafeVec, enemy.speed * enemy.strafeDir * delta)
          // Also close distance slightly
          enemyPos.addScaledVector(dirNorm, enemy.speed * 0.3 * delta)
          break
        }
        case 'idle':
          // Stand still, just shoot
          break
      }

      // Enemy shoots periodically
      enemy.shootTimer -= delta
      if (enemy.shootTimer <= 0 && dist < 60) {
        const shotDir = dirNorm.clone()
        const shotOrigin = enemyPos.clone()
        shotOrigin.y = 1.5
        const p = createProjectile(shotOrigin, shotDir, false)
        scene.add(p.mesh)
        projectiles.push(p)
        enemy.shootTimer = 1.5 + Math.random() * 2
      }
    }

    // Update projectiles and check collisions
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i]
      const alive = updateProjectile(p, delta)

      if (!alive) {
        scene.remove(p.mesh)
        projectiles.splice(i, 1)
        continue
      }

      // Check if projectile hits an obstacle
      let hitObstacle = false
      for (const obs of obstacleData) {
        if (checkHit(p.mesh.position, obs.position, obs.radius)) {
          scene.remove(p.mesh)
          projectiles.splice(i, 1)
          hitObstacle = true
          break
        }
      }
      if (hitObstacle) continue

      if (p.isPlayerShot) {
        // Check if player projectile hits an enemy
        for (const enemy of enemies) {
          if (!enemy.alive) continue
          if (checkHit(p.mesh.position, enemy.mesh.position, 3)) {
            enemy.alive = false
            scene.remove(enemy.mesh)
            scene.remove(p.mesh)
            projectiles.splice(i, 1)
            player.score += 100
            callbacks.onScoreChange(player.score)
            break
          }
        }
      } else {
        // Check if enemy projectile hits the player
        if (checkHit(p.mesh.position, player.position, 2)) {
          scene.remove(p.mesh)
          projectiles.splice(i, 1)
          if (player.invincibleTimer <= 0) {
            player.lives--
            callbacks.onLivesChange(player.lives)
            player.invincibleTimer = 2 // 2 seconds of invulnerability
            if (player.lives <= 0) {
              gameOver = true
              callbacks.onGameOver(player.score)
            }
          }
        }
      }
    }

    // Radar update — send relative enemy positions
    const radarEnemies = enemies
      .filter((e) => e.alive)
      .map((e) => ({
        x: e.mesh.position.x - player.position.x,
        z: e.mesh.position.z - player.position.z,
      }))
    callbacks.onRadarUpdate(radarEnemies, player.rotation)

    // Apply to camera
    camera.position.copy(player.position)
    camera.rotation.set(0, player.rotation, 0)

    renderer.render(scene, camera)
  }
  animate()

  // Cleanup
  return () => {
    cancelAnimationFrame(animationId)
    window.removeEventListener('resize', onResize)
    window.removeEventListener('keydown', onKeyDown)
    window.removeEventListener('keyup', onKeyUp)
    document.removeEventListener('pointerlockchange', onPointerLockChange)
    document.removeEventListener('mousemove', onMouseMove)
    renderer.domElement.removeEventListener('click', onClick)
    renderer.dispose()
    container.removeChild(renderer.domElement)
  }
}
