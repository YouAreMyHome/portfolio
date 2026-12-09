/**
 * Neon Space Invaders - Self-contained 60 FPS Pixel Shooter mini-game
 */
import { CANVAS_WIDTH, CANVAS_HEIGHT, GAME_COLORS, FONTS, drawUtils, getGameLang } from './constants'

export const PLAYER_W = 28
export const PLAYER_H = 12
export const PLAYER_Y = CANVAS_HEIGHT - 22
const PLAYER_SPEED = 5.4

const ALIEN_ROWS = 4
const ALIEN_COLS = 8
const ALIEN_W = 22
const ALIEN_H = 14
const ALIEN_GAP_X = 18
const ALIEN_GAP_Y = 12
const ALIEN_START_X = 68
const ALIEN_START_Y = 34

const ROW_COLORS = ['#f472b6', '#a855f7', '#22d3ee', '#4ade80']
const ROW_POINTS = [40, 30, 20, 10]

const STARFIELD = Array.from({ length: 24 }, (_, i) => ({
  x: (i * 73 + 19) % (CANVAS_WIDTH - 8),
  y: ((i * 47 + 29) % (CANVAS_HEIGHT - 40)) + 22,
  size: i % 3 === 0 ? 2 : 1,
}))

function createAliensWave() {
  const aliens = []
  for (let r = 0; r < ALIEN_ROWS; r += 1) {
    for (let c = 0; c < ALIEN_COLS; c += 1) {
      aliens.push({
        row: r,
        col: c,
        x: ALIEN_START_X + c * (ALIEN_W + ALIEN_GAP_X),
        y: ALIEN_START_Y + r * (ALIEN_H + ALIEN_GAP_Y),
        w: ALIEN_W,
        h: ALIEN_H,
        color: ROW_COLORS[r],
        points: ROW_POINTS[r],
        alive: true,
      })
    }
  }
  return aliens
}

export function createInvadersState() {
  return {
    playerX: (CANVAS_WIDTH - PLAYER_W) / 2,
    moveLeft: false,
    moveRight: false,
    fireRequested: false,
    fireHeld: false,
    fireCooldown: 0,
    enemyFireTimer: 36,
    tick: 0,
    aliens: createAliensWave(),
    alienDir: 1,
    alienSpeed: 0.72,
    bullets: [],
    enemyBullets: [],
    score: 0,
    lives: 3,
    wave: 1,
    gameOver: false,
  }
}

export function updateInvaders(state) {
  if (!state || state.gameOver) return
  state.tick += 1

  // Move player ship
  if (state.moveLeft) {
    state.playerX = Math.max(8, state.playerX - PLAYER_SPEED)
  }
  if (state.moveRight) {
    state.playerX = Math.min(CANVAS_WIDTH - PLAYER_W - 8, state.playerX + PLAYER_SPEED)
  }

  // Cooldown & player laser fire
  if (state.fireCooldown > 0) state.fireCooldown -= 1
  if ((state.fireRequested || state.fireHeld) && state.fireCooldown <= 0 && state.bullets.length < 3) {
    state.bullets.push({
      x: state.playerX + PLAYER_W / 2 - 1.5,
      y: PLAYER_Y - 8,
      w: 3,
      h: 9,
      vy: -6.4,
    })
    state.fireCooldown = 12
  }
  state.fireRequested = false

  // Advance player bullets
  for (let i = state.bullets.length - 1; i >= 0; i -= 1) {
    state.bullets[i].y += state.bullets[i].vy
    if (state.bullets[i].y + state.bullets[i].h < 22) {
      state.bullets.splice(i, 1)
    }
  }

  // Advance alien formation
  let aliveAliens = 0
  let hitEdge = false
  const stepX = state.alienDir * state.alienSpeed

  for (let i = 0; i < state.aliens.length; i += 1) {
    const a = state.aliens[i]
    if (!a.alive) continue
    aliveAliens += 1
    a.x += stepX
    if (a.x <= 12 || a.x + a.w >= CANVAS_WIDTH - 12) {
      hitEdge = true
    }
  }

  if (hitEdge) {
    state.alienDir *= -1
    for (let i = 0; i < state.aliens.length; i += 1) {
      const a = state.aliens[i]
      if (!a.alive) continue
      a.y += 10
      if (a.y + a.h >= PLAYER_Y - 2) {
        state.gameOver = true
      }
    }
  }

  // Check player bullets vs aliens
  for (let bi = state.bullets.length - 1; bi >= 0; bi -= 1) {
    const b = state.bullets[bi]
    let hit = false
    for (let ai = 0; ai < state.aliens.length; ai += 1) {
      const a = state.aliens[ai]
      if (!a.alive) continue
      if (b.x < a.x + a.w && b.x + b.w > a.x && b.y < a.y + a.h && b.y + b.h > a.y) {
        a.alive = false
        state.score += a.points
        aliveAliens -= 1
        hit = true
        break
      }
    }
    if (hit) {
      state.bullets.splice(bi, 1)
    }
  }

  // Dynamic speed-up as fewer aliens survive
  if (aliveAliens > 0) {
    const killedRatio = 1 - aliveAliens / (ALIEN_ROWS * ALIEN_COLS)
    state.alienSpeed = (0.7 + (state.wave - 1) * 0.2) * (1 + killedRatio * 0.95)
  } else {
    state.wave += 1
    state.score += 50
    state.aliens = createAliensWave()
    state.alienDir = 1
    state.bullets = []
    state.enemyBullets = []
    return
  }

  // Enemy plasma fire
  state.enemyFireTimer -= 1
  if (state.enemyFireTimer <= 0 && aliveAliens > 0) {
    const bottomByCol = new Map()
    for (let i = 0; i < state.aliens.length; i += 1) {
      const a = state.aliens[i]
      if (!a.alive) continue
      const cur = bottomByCol.get(a.col)
      if (!cur || a.y > cur.y) bottomByCol.set(a.col, a)
    }
    const shooters = Array.from(bottomByCol.values())
    if (shooters.length > 0) {
      const chosen = shooters[state.tick % shooters.length]
      state.enemyBullets.push({
        x: chosen.x + chosen.w / 2 - 1.5,
        y: chosen.y + chosen.h + 2,
        w: 3,
        h: 8,
        vy: 3.1 + Math.min(1.4, (state.wave - 1) * 0.25),
      })
    }
    state.enemyFireTimer = Math.max(24, 52 - state.wave * 5)
  }

  // Advance enemy bullets & player collision
  for (let i = state.enemyBullets.length - 1; i >= 0; i -= 1) {
    const eb = state.enemyBullets[i]
    eb.y += eb.vy
    if (eb.y > CANVAS_HEIGHT) {
      state.enemyBullets.splice(i, 1)
      continue
    }
    if (
      eb.x < state.playerX + PLAYER_W &&
      eb.x + eb.w > state.playerX &&
      eb.y + eb.h >= PLAYER_Y &&
      eb.y <= PLAYER_Y + PLAYER_H
    ) {
      state.enemyBullets.splice(i, 1)
      state.lives -= 1
      if (state.lives <= 0) {
        state.gameOver = true
      }
    }
  }
}

export function drawInvadersMenu(ctx, highScore) {
  const isEn = getGameLang() === 'en'
  drawUtils.clearCanvas(ctx)

  drawUtils.drawCenteredText(ctx, '👾 SPACE INVADERS', 70, {
    font: FONTS.subtitle,
    color: '#38bdf8',
    glow: true,
    glowColor: '#0284c7',
  })

  drawUtils.drawCenteredText(
    ctx,
    isEn ? 'LEFT/RIGHT Move  •  SPACE/W Shoot' : 'TRÁI/PHẢI Di chuyển  •  SPACE/W Bắn',
    120,
    { font: FONTS.small, color: '#4ade80' }
  )

  drawUtils.drawCenteredText(
    ctx,
    isEn ? `HIGH SCORE: ${highScore}` : `ĐIỂM CAO NHẤT: ${highScore}`,
    162,
    { font: FONTS.body, color: GAME_COLORS.textHighlight }
  )

  drawUtils.drawMenuFooter(ctx, isEn ? 'Press SPACE to Start' : 'Nhấn SPACE để Bắt đầu')
}

export function drawInvadersGame(ctx, state, highScore) {
  drawUtils.clearCanvas(ctx)

  // Starfield backdrop
  ctx.fillStyle = 'rgba(148, 163, 184, 0.32)'
  for (let i = 0; i < STARFIELD.length; i += 1) {
    const st = STARFIELD[i]
    ctx.fillRect(st.x, st.y, st.size, st.size)
  }

  // HUD strip
  ctx.font = 'bold 13px "Courier New", monospace'
  ctx.fillStyle = '#38bdf8'
  ctx.textAlign = 'left'
  ctx.fillText(`SCORE: ${state.score}`, 10, 18)

  ctx.textAlign = 'center'
  ctx.fillStyle = '#4ade80'
  ctx.fillText(`WAVE ${state.wave}  LIVES:${'♥'.repeat(Math.max(0, state.lives))}`, CANVAS_WIDTH / 2, 18)

  ctx.textAlign = 'right'
  ctx.fillStyle = GAME_COLORS.textHighlight
  ctx.fillText(`HIGH: ${Math.max(highScore, state.score)}`, CANVAS_WIDTH - 10, 18)

  // Pixel aliens
  for (let i = 0; i < state.aliens.length; i += 1) {
    const a = state.aliens[i]
    if (!a.alive) continue
    ctx.fillStyle = a.color
    ctx.fillRect(a.x + 2, a.y + 3, a.w - 4, a.h - 4)
    ctx.fillRect(a.x, a.y + 6, a.w, a.h - 8)
    // Antennae
    ctx.fillRect(a.x + 4, a.y, 3, 3)
    ctx.fillRect(a.x + a.w - 7, a.y, 3, 3)
    // Pixel eyes
    ctx.fillStyle = '#090d16'
    ctx.fillRect(a.x + 5, a.y + 6, 3, 3)
    ctx.fillRect(a.x + a.w - 8, a.y + 6, 3, 3)
  }

  // Player laser bolts
  ctx.fillStyle = '#4ade80'
  for (let i = 0; i < state.bullets.length; i += 1) {
    const b = state.bullets[i]
    ctx.fillRect(b.x, b.y, b.w, b.h)
  }

  // Enemy plasma bolts
  ctx.fillStyle = '#f472b6'
  for (let i = 0; i < state.enemyBullets.length; i += 1) {
    const eb = state.enemyBullets[i]
    ctx.fillRect(eb.x, eb.y, eb.w, eb.h)
  }

  // Player starfighter ship
  ctx.fillStyle = '#38bdf8'
  ctx.fillRect(state.playerX, PLAYER_Y + 5, PLAYER_W, PLAYER_H - 5)
  ctx.fillRect(state.playerX + PLAYER_W / 2 - 3, PLAYER_Y, 6, 6)
}

export function drawInvadersPaused(ctx, state) {
  const isEn = getGameLang() === 'en'
  drawInvadersGame(ctx, state, state.score)
  drawUtils.drawOverlay(ctx)
  drawUtils.drawCenteredText(ctx, isEn ? 'PAUSED' : 'TẠM DỪNG', 120, {
    font: FONTS.subtitle,
    color: GAME_COLORS.textHighlight,
  })
  drawUtils.drawCenteredText(ctx, isEn ? 'Press P to Resume' : 'Nhấn P để Tiếp tục', 155, {
    font: FONTS.small,
    color: '#38bdf8',
  })
}

export function drawInvadersGameOver(ctx, state, highScore) {
  const isEn = getGameLang() === 'en'
  drawInvadersGame(ctx, state, highScore)
  drawUtils.drawOverlay(ctx, true)
  drawUtils.drawCenteredText(ctx, 'GAME OVER', 95, {
    font: FONTS.title,
    color: GAME_COLORS.textError,
    glow: true,
    glowColor: GAME_COLORS.textError,
  })
  drawUtils.drawCenteredText(ctx, `SCORE: ${state.score}`, 140, {
    font: FONTS.heading,
    color: GAME_COLORS.textHighlight,
  })
  if (state.score > highScore) {
    drawUtils.drawCenteredText(ctx, isEn ? 'NEW HIGH SCORE!' : 'KỶ LỤC MỚI!', 172, {
      font: FONTS.small,
      color: '#4ade80',
    })
  }
  drawUtils.drawMenuFooter(ctx, isEn ? 'SPACE: Play Again | ESC: Menu' : 'SPACE: Chơi lại | ESC: Menu')
}
