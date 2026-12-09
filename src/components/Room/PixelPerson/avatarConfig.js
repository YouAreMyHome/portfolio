import * as THREE from 'three'

export const FLANNEL_PALETTES = {
  navy: { primary: '#1E3A8A', secondary: '#2563EB', dark: '#172554' },
  sage: { primary: '#166534', secondary: '#15803D', dark: '#14532D' },
  terracotta: { primary: '#9A3412', secondary: '#C2410C', dark: '#7C2D12' },
  charcoal: { primary: '#334155', secondary: '#475569', dark: '#1E293B' },
  lavender: { primary: '#5B21B6', secondary: '#7C3AED', dark: '#4C1D95' },
}

export const C = {
  // Hair & Brows – layered espresso & obsidian
  hairDeep: '#18181B',
  hairBase: '#24201D',
  hairMid: '#362E28',
  hairLight: '#4A3F37',

  // Skin tones – warm, healthy, glowing tone
  skin: '#E5A377',
  skinSoft: '#EDA97F',
  skinShadow: '#CB885E',
  skinEar: '#D68E63',
  lip: '#C96B5B',
  blush: '#FB7185',

  // Eyes – deep expressive sapphire anime aesthetic
  eyeWhite: '#FDFEFE',
  eyeShadow: '#E2E8F0',
  eyeRim: '#0F172A',
  eyeIrisTop: '#1E293B',
  eyeIrisMid: '#2563EB',
  eyeIrisLight: '#38BDF8',
  eyeHighlight: '#FFFFFF',

  // Inner shirt – organic cotton off-white / oat milk
  shirtCream: '#F8F6F0',
  shirtRib: '#ECE6DA',
  shirtShadow: '#DDD5C5',

  // Outer Flannel – Premium French Navy & Royal Indigo check
  flannelNavy: '#1E3A8A',
  flannelBlue: '#2563EB',
  flannelDark: '#172554',
  flannelSlate: '#334155',
  flannelOat: '#E2D9C8',
  buttonSilver: '#94A3B8',
  penSilver: '#CBD5E1',

  // Pants – Selvedge indigo raw denim
  pantsDenim: '#223249',
  pantsDark: '#172230',
  pantsCuff: '#4B5E76',
  beltLeather: '#3E2723',
  beltBuckle: '#D4AF37',

  // Retro High-Top Sneakers (Air Jordan 1 Chicago / Royal Aesthetic)
  shoeSoleWhite: '#FFFFFF',
  shoeMidsole: '#F1F5F9',
  shoeBlack: '#0F172A',
  shoeRed: '#DC2626',
  shoeLace: '#FFFFFF',
}

export const SCENARIOS = {
  morning: {
    position: [0.75, 0.007, 0.65],
    rotationY: 0.15,
    sound: 'charHappy',
    expression: 'happy',
  },
  sunset: {
    position: [0.60, 0.007, 0.50],
    rotationY: -Math.PI * 0.50,
    sound: 'meow',
    expression: 'happy',
  },
  rainy: {
    position: [-0.85, 0.007, -2.15],
    rotationY: -Math.PI * 0.78,
    sound: 'charPop',
    expression: 'neutral',
  },
  night: {
    bedsidePos: [-1.62, 0.007, 1.86],
    bedsideRotY: Math.PI * 0.5,
    bedSleepPos: [-2.585, 0.455, 1.86],
    bedSleepRot: [-Math.PI / 2, 0, Math.PI / 2],
    sound: 'charTired',
    expression: 'sleeping',
  },
}

export const ROOM_WAYPOINTS = {
  bedSleep: [-2.585, 0.455, 1.86],
  bedside: [-1.62, 0.007, 1.86],
  hallwayWest: [-1.15, 0.007, 0.70],
  centerRug: [0.15, 0.007, 0.60],
  morning: [0.75, 0.007, 0.65],
  sunset: [0.60, 0.007, 0.50],
  windowHall: [-0.45, 0.007, -0.90],
  rainy: [-0.85, 0.007, -2.15],
}

export function computeNavPath(startPos, targetKey) {
  const targetPos = ROOM_WAYPOINTS[targetKey] || ROOM_WAYPOINTS.morning
  const dist2D = (p1, p2) => Math.hypot(p1[0] - p2[0], p1[2] - p2[2])

  const nodes = ['bedside', 'hallwayWest', 'centerRug', 'morning', 'sunset', 'windowHall', 'rainy']
  let nearestStart = 'centerRug'
  let minDist = 9999
  for (const n of nodes) {
    const d = dist2D(startPos, ROOM_WAYPOINTS[n])
    if (d < minDist) {
      minDist = d
      nearestStart = n
    }
  }

  if (nearestStart === targetKey) {
    return [new THREE.Vector3(...targetPos)]
  }

  const graph = {
    bedside: ['hallwayWest'],
    hallwayWest: ['bedside', 'centerRug', 'windowHall'],
    centerRug: ['hallwayWest', 'morning', 'sunset', 'windowHall'],
    morning: ['centerRug', 'sunset'],
    sunset: ['centerRug', 'morning'],
    windowHall: ['hallwayWest', 'centerRug', 'rainy'],
    rainy: ['windowHall'],
  }

  const queue = [[nearestStart]]
  const visited = new Set([nearestStart])
  let found = null

  while (queue.length > 0) {
    const path = queue.shift()
    const tail = path[path.length - 1]
    if (tail === targetKey) {
      found = path
      break
    }
    for (const nxt of graph[tail] || []) {
      if (!visited.has(nxt)) {
        visited.add(nxt)
        queue.push([...path, nxt])
      }
    }
  }

  const res = []
  if (found) {
    for (let i = 1; i < found.length; i++) {
      res.push(new THREE.Vector3(...ROOM_WAYPOINTS[found[i]]))
    }
  } else {
    res.push(new THREE.Vector3(...targetPos))
  }
  return res
}
