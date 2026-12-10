/**
 * windowManager - Pure JS window positioning, snapping, z-index stacking & search helpers
 * Zero React/DOM dependencies so it is deterministically unit-testable.
 */

export const WALLPAPERS = {
  'bloom-midnight': { id: 'bloom-midnight', name: 'Midnight Bloom', theme: 'dark' },
  'bloom-aurora': { id: 'bloom-aurora', name: 'Aurora Indigo', theme: 'dark' },
  'bloom-pearl': { id: 'bloom-pearl', name: 'Pearl Daylight', theme: 'light' },
}

export const SNAP_MODES = ['left', 'right', 'maximize', 'center']

export function computeSnapRect(
  mode,
  viewportW = 1280,
  viewportH = 800,
  taskbarH = 54,
  defaultSize = { width: 680, height: 460 }
) {
  const safeW = Math.max(360, Number(viewportW) || 1280)
  const safeH = Math.max(320, Number(viewportH) || 800)
  const usableH = Math.max(240, safeH - taskbarH)

  if (mode === 'maximize') {
    return {
      x: 0,
      y: 0,
      width: safeW,
      height: usableH,
      isMaximized: true,
      snapMode: 'maximize',
    }
  }

  if (mode === 'left') {
    const halfW = Math.max(320, Math.floor(safeW / 2) - 9)
    return {
      x: 6,
      y: 6,
      width: halfW,
      height: Math.max(240, usableH - 12),
      isMaximized: false,
      snapMode: 'left',
    }
  }

  if (mode === 'right') {
    const halfW = Math.max(320, Math.floor(safeW / 2) - 9)
    return {
      x: Math.floor(safeW / 2) + 3,
      y: 6,
      width: halfW,
      height: Math.max(240, usableH - 12),
      isMaximized: false,
      snapMode: 'right',
    }
  }

  const targetW = Math.min(defaultSize.width || 680, Math.max(320, safeW - 24))
  const targetH = Math.min(defaultSize.height || 460, Math.max(240, usableH - 24))
  return {
    x: Math.max(8, Math.round((safeW - targetW) / 2)),
    y: Math.max(8, Math.round((usableH - targetH) / 2)),
    width: targetW,
    height: targetH,
    isMaximized: false,
    snapMode: null,
  }
}

export function clampWindowBounds(
  pos = { x: 0, y: 0 },
  size = { width: 600, height: 400 },
  viewportW = 1280,
  viewportH = 800,
  taskbarH = 54,
  minW = 360,
  minH = 260
) {
  const safeW = Math.max(minW, Number(viewportW) || 1280)
  const safeH = Math.max(minH + taskbarH, Number(viewportH) || 800)
  const usableH = Math.max(minH, safeH - taskbarH)

  const width = Math.max(minW, Math.min(safeW, Math.round(size.width || minW)))
  const height = Math.max(minH, Math.min(usableH, Math.round(size.height || minH)))

  const maxX = Math.max(0, safeW - Math.min(140, width))
  const maxY = Math.max(0, usableH - 44)
  const x = Math.max(0, Math.min(maxX, Math.round(pos.x || 0)))
  const y = Math.max(0, Math.min(maxY, Math.round(pos.y || 0)))

  return { x, y, width, height }
}

export function bringWindowToFront(windows = [], windowId) {
  if (!Array.isArray(windows) || windows.length === 0) return windows
  let maxZ = 100
  for (let i = 0; i < windows.length; i++) {
    const z = windows[i]?.zIndex || 100
    if (z > maxZ) maxZ = z
  }
  const nextZ = maxZ + 1
  return windows.map((win) =>
    win.id === windowId
      ? { ...win, zIndex: nextZ, isMinimized: false }
      : win
  )
}

function normalizeStr(val) {
  return String(val || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
}

export function filterLauncherItems(items = [], query = '') {
  const q = normalizeStr(query)
  if (!q) return items
  return items.filter((item) => {
    const hay = normalizeStr(`${item.name || ''} ${item.subtitle || ''} ${item.keywords || ''}`)
    return hay.includes(q)
  })
}
