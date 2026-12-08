/**
 * Neon Breakout Game - Self-contained 60 FPS Brick Breaker mini-game
 */
import { CANVAS_WIDTH, CANVAS_HEIGHT, GAME_COLORS, FONTS, drawUtils, getGameLang } from './constants'

const PADDLE_W = 72
const PADDLE_H = 8
const PADDLE_Y = CANVAS_HEIGHT - 20
const PADDLE_SPEED = 6.5

const BRICK_ROWS = 5
const BRICK_COLS = 9
const BRICK_W = 42
const BRICK_H = 12
const BRICK_GAP = 5
const BRICK_OFFSET_X = 20
const BRICK_OFFSET_Y = 34

const ROW_COLORS = ['#f472b6', '#a855f7', '#22d3ee', '#4ade80', '#fbbf24']
const ROW_POINTS = [50, 40, 30, 20, 10]

function createBricks() {
  const bricks = []
  for (let r = 0; r < BRICK_ROWS; r++) {
    for (let c = 0; c < BRICK_COLS; c++) {
      bricks.push({
        x: BRICK_OFFSET_X + c * (BRICK_W + BRICK_GAP),
        y: BRICK_OFFSET_Y + r * (BRICK_H + BRICK_GAP),
        w: BRICK_W,
        h: BRICK_H,
        color: ROW_COLORS[r],
        points: ROW_POINTS[r],
        alive: true,
      })
    }
  }
  return bricks
}

export function createBreakoutState() {
  return {
    paddleX: (CANVAS_WIDTH - PADDLE_W) / 2,
    moveLeft: false,
    moveRight: false,
    ballX: CANVAS_WIDTH / 2,
    ballY: PADDLE_Y - 8,
    ballR: 5,
    vx: 2.8,
    vy: -3.2,
    bricks: createBricks(),
    score: 0,
    lives: 3,
    level: 1,
    gameOver: false,
  }
}

export function updateBreakout(state) {
  if (state.gameOver) return

  if (state.moveLeft) {
    state.paddleX = Math.max(8, state.paddleX - PADDLE_SPEED)
  }
  if (state.moveRight) {
    state.paddleX = Math.min(CANVAS_WIDTH - PADDLE_W - 8, state.paddleX + PADDLE_SPEED)
  }

  state.ballX += state.vx
  state.ballY += state.vy

  // Side walls
  if (state.ballX - state.ballR <= 4) {
    state.ballX = 4 + state.ballR
    state.vx = Math.abs(state.vx)
  } else if (state.ballX + state.ballR >= CANVAS_WIDTH - 4) {
    state.ballX = CANVAS_WIDTH - 4 - state.ballR
    state.vx = -Math.abs(state.vx)
  }

  // Ceiling
  if (state.ballY - state.ballR <= 24) {
    state.ballY = 24 + state.ballR
    state.vy = Math.abs(state.vy)
  }

  // Paddle bounce
  if (
    state.vy > 0 &&
    state.ballY + state.ballR >= PADDLE_Y &&
    state.ballY - state.ballR <= PADDLE_Y + PADDLE_H &&
    state.ballX >= state.paddleX - 4 &&
    state.ballX <= state.paddleX + PADDLE_W + 4
  ) {
    const hitOffset = (state.ballX - (state.paddleX + PADDLE_W / 2)) / (PADDLE_W / 2)
    const speed = Math.min(5.6, Math.hypot(state.vx, state.vy) * 1.015)
    const angle = hitOffset * (Math.PI / 3)
    state.vx = Math.sin(angle) * speed
    state.vy = -Math.cos(angle) * speed
    state.ballY = PADDLE_Y - state.ballR
  }

  // Brick collision
  let aliveCount = 0
  for (let i = 0; i < state.bricks.length; i++) {
    const b = state.bricks[i]
    if (!b.alive) continue
    if (
      state.ballX + state.ballR > b.x &&
      state.ballX - state.ballR < b.x + b.w &&
      state.ballY + state.ballR > b.y &&
      state.ballY - state.ballR < b.y + b.h
    ) {
      b.alive = false
      state.score += b.points
      const overlapX = Math.min(
        state.ballX + state.ballR - b.x,
        b.x + b.w - (state.ballX - state.ballR)
      )
      const overlapY = Math.min(
        state.ballY + state.ballR - b.y,
        b.y + b.h - (state.ballY - state.ballR)
      )
      if (overlapX < overlapY) {
        state.vx = -state.vx
      } else {
        state.vy = -state.vy
      }
      break
    } else {
      aliveCount++
    }
  }

  // Re-count alive bricks if one just broke
  if (aliveCount === state.bricks.length - 1 || state.bricks.every((b) => !b.alive)) {
    const anyAlive = state.bricks.some((b) => b.alive)
    if (!anyAlive) {
      state.level += 1
      state.score += 100
      state.bricks = createBricks()
      state.ballX = state.paddleX + PADDLE_W / 2
      state.ballY = PADDLE_Y - 10
      const spdBoost = Math.min(1.4, 1 + (state.level - 1) * 0.08)
      state.vx = (state.vx >= 0 ? 2.8 : -2.8) * spdBoost
      state.vy = -3.2 * spdBoost
    }
  }

  // Bottom miss
  if (state.ballY - state.ballR > CANVAS_HEIGHT) {
    state.lives -= 1
    if (state.lives <= 0) {
      state.gameOver = true
    } else {
      state.ballX = state.paddleX + PADDLE_W / 2
      state.ballY = PADDLE_Y - 10
      state.vx = state.ballX > CANVAS_WIDTH / 2 ? -2.8 : 2.8
      state.vy = -3.2
    }
  }
}

export function drawBreakoutMenu(ctx, highScore) {
  const isEn = getGameLang() === 'en'
  drawUtils.clearCanvas(ctx)

  drawUtils.drawCenteredText(ctx, 'NEON BREAKOUT', 72, {
    font: FONTS.title,
    color: '#f472b6',
    glow: true,
    glowColor: '#ec4899',
  })

  drawUtils.drawCenteredText(
    ctx,
    isEn ? 'LEFT/RIGHT or A/D to Move' : 'TRÁI/PHẢI hoặc A/D để Di chuyển',
    120,
    { font: FONTS.small, color: '#22d3ee' }
  )

  drawUtils.drawCenteredText(
    ctx,
    isEn ? `HIGH SCORE: ${highScore}` : `ĐIỂM CAO NHẤT: ${highScore}`,
    162,
    { font: FONTS.body, color: GAME_COLORS.textHighlight }
  )

  drawUtils.drawMenuFooter(ctx, isEn ? 'Press SPACE to Start' : 'Nhấn SPACE để Bắt đầu')
}

export function drawBreakoutGame(ctx, state, highScore) {
  drawUtils.clearCanvas(ctx)

  // HUD strip
  ctx.font = 'bold 13px "Courier New", monospace'
  ctx.fillStyle = '#22d3ee'
  ctx.textAlign = 'left'
  ctx.fillText(`SCORE: ${state.score}`, 10, 18)

  ctx.textAlign = 'center'
  ctx.fillStyle = '#f472b6'
  ctx.fillText(`LV.${state.level}  LIVES:${'♥'.repeat(Math.max(0, state.lives))}`, CANVAS_WIDTH / 2, 18)

  ctx.textAlign = 'right'
  ctx.fillStyle = GAME_COLORS.textHighlight
  ctx.fillText(`HIGH: ${Math.max(highScore, state.score)}`, CANVAS_WIDTH - 10, 18)

  // Bricks
  for (let i = 0; i < state.bricks.length; i++) {
    const b = state.bricks[i]
    if (!b.alive) continue
    ctx.fillStyle = b.color
    ctx.fillRect(b.x, b.y, b.w, b.h)
    ctx.fillStyle = 'rgba(255,255,255,0.22)'
    ctx.fillRect(b.x, b.y, b.w, 3)
  }

  // Paddle
  ctx.fillStyle = '#22d3ee'
  ctx.shadowColor = '#22d3ee'
  ctx.shadowBlur = 8
  ctx.fillRect(state.paddleX, PADDLE_Y, PADDLE_W, PADDLE_H)
  ctx.shadowBlur = 0

  // Ball
  ctx.fillStyle = '#ffffff'
  ctx.shadowColor = '#f472b6'
  ctx.shadowBlur = 10
  ctx.beginPath()
  ctx.arc(state.ballX, state.ballY, state.ballR, 0, Math.PI * 2)
  ctx.fill()
  ctx.shadowBlur = 0
}

export function drawBreakoutPaused(ctx, state) {
  const isEn = getGameLang() === 'en'
  drawBreakoutGame(ctx, state, state.score)
  drawUtils.drawOverlay(ctx)
  drawUtils.drawCenteredText(ctx, isEn ? 'PAUSED' : 'TẠM DỪNG', 120, {
    font: FONTS.subtitle,
    color: GAME_COLORS.textHighlight,
  })
  drawUtils.drawCenteredText(ctx, isEn ? 'Press P to Resume' : 'Nhấn P để Tiếp tục', 155, {
    font: FONTS.small,
    color: '#22d3ee',
  })
}

export function drawBreakoutGameOver(ctx, state, isNewRecord) {
  const isEn = getGameLang() === 'en'
  drawBreakoutGame(ctx, state, state.score)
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
  if (isNewRecord) {
    drawUtils.drawCenteredText(ctx, isEn ? 'NEW HIGH SCORE!' : 'KỶ LỤC MỚI!', 172, {
      font: FONTS.small,
      color: '#4ade80',
    })
  }
  drawUtils.drawMenuFooter(ctx, isEn ? 'SPACE: Play Again | ESC: Menu' : 'SPACE: Chơi lại | ESC: Menu')
}
