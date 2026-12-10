import { useState, useEffect, useRef } from 'react'
import { TERMINAL_COMMANDS, TERMINAL_WELCOME } from '../osConfig'
import { personalInfo } from '../../../data/portfolio'
import {
  SECRET_CIPHER_CODE,
  ROOM_LANDMARKS,
  HIDDEN_COLLECTIBLES,
  STORY_CHAPTERS,
  ARCADE_TROPHIES,
  getExplorerRank,
} from '../../../data/explorationData'
import useStore from '../../../store/useStore'
import { requestOSApp } from '../../../utils/eventBus'

const EXTRA_COMMANDS = [
  'clues',
  'unlock',
  'holo',
  'act2',
  'build',
  'deploy',
  'rig',
  'weather',
  'stats',
  'cat',
  'radio',
  'codelab',
  'beats',
  'admin',
]

export default function TerminalApp() {
  const [history, setHistory] = useState([{ type: 'success', content: TERMINAL_WELCOME }])
  const [input, setInput] = useState('')
  const [commandHistory, setCommandHistory] = useState([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [showMatrix, setShowMatrix] = useState(false)
  const [showHack, setShowHack] = useState(false)
  const inputRef = useRef(null)
  const outputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight
    }
  }, [history])

  const executeCommand = (cmd) => {
    const parts = cmd.trim().split(' ')
    const command = parts[0].toLowerCase()
    const args = parts.slice(1)

    // Add to history
    setHistory((prev) => [...prev, { type: 'input', content: `nghia@portfolio:~$ ${cmd}` }])

    if (!command) return

    setCommandHistory((prev) => [...prev, cmd])
    setHistoryIndex(-1)

    if (command === 'clues') {
      const st = useStore.getState()
      setHistory((prev) => [
        ...prev,
        {
          type: 'info',
          content: `\n=== ROOM CIPHER PROTOCOL ===\n① 📋 PlanBoard   (Left Wall)\n② 🗄️ Top Drawer  (Right Cabinet)\n③ 🌙 Floor Runes (Night / Radar [Q])\n\nCombine fragments and run:  unlock <CODE>\nStatus: ${st.holoBlueprintUnlocked ? 'UNLOCKED [NOVA42]' : 'LOCKED'}\n`,
        },
      ])
      return
    }

    if (command === 'unlock') {
      const code = args.join('').replace(/[^a-z0-9]/gi, '').toUpperCase()
      if (!code) {
        setHistory((prev) => [
          ...prev,
          { type: 'error', content: "Usage: unlock <CODE> — type 'clues' to inspect hidden room fragments." },
        ])
        return
      }
      if (code === SECRET_CIPHER_CODE) {
        useStore.getState().unlockCipherReward()
        setHistory((prev) => [
          ...prev,
          {
            type: 'success',
            content:
              '\n╔═══════════════════════════════════════════════╗\n║   🔷 PROTOCOL NOVA42 :: ACCESS GRANTED!       ║\n╠═══════════════════════════════════════════════╣\n║  • Holo Blueprint Mode   : ACTIVE             ║\n║  • Secret Polaroid Story : UNLOCKED           ║\n║  • Bonus Experience      : +200 XP            ║\n╚═══════════════════════════════════════════════╝\n',
          },
        ])
      } else {
        setHistory((prev) => [
          ...prev,
          { type: 'error', content: `Invalid cipher "${code}". Type 'clues' for room hints.` },
        ])
      }
      return
    }

    if (command === 'holo') {
      const st = useStore.getState()
      if (!st.holoBlueprintUnlocked) {
        setHistory((prev) => [
          ...prev,
          { type: 'error', content: "Holo Blueprint is locked. Run 'clues' & 'unlock <CODE>' first." },
        ])
        return
      }
      st.toggleHoloBlueprint()
      const nowOn = useStore.getState().holoBlueprintOn
      setHistory((prev) => [
        ...prev,
        { type: 'success', content: `Holo Blueprint Overlay: ${nowOn ? 'ON' : 'OFF'}` },
      ])
      return
    }

    if (command === 'weather') {
      const target = (args[0] || '').toLowerCase()
      const st = useStore.getState()
      const allowed = ['morning', 'sunset', 'rainy', 'night', 'aurora']
      if (!allowed.includes(target)) {
        setHistory((prev) => [
          ...prev,
          {
            type: 'info',
            content: `Current sky: ${st.isNightMode ? 'night' : st.lightingPreset}\nUsage: weather <morning|sunset|rainy|night|aurora>`,
          },
        ])
        return
      }
      if (target === 'aurora' && !st.auroraUnlocked) {
        setHistory((prev) => [
          ...prev,
          { type: 'error', content: 'Aurora sky is locked until all 4 Story Sparks are awakened.' },
        ])
        return
      }
      st.setLightingPreset(target)
      setHistory((prev) => [
        ...prev,
        { type: 'success', content: `Room atmosphere switched to [${target.toUpperCase()}].` },
      ])
      return
    }

    if (command === 'stats') {
      const st = useStore.getState()
      const rank = getExplorerRank(st.xp)
      setHistory((prev) => [
        ...prev,
        {
          type: 'info',
          content: `\n=== PIXEL ROOM LIVE TELEMETRY ===\n• Explorer Rank : ${rank.badge} ${rank.id.toUpperCase()} (${st.xp} XP)\n• Landmarks     : ${st.discoveredIds.length}/${ROOM_LANDMARKS.length}\n• Relics        : ${st.collectedIds.length}/${HIDDEN_COLLECTIBLES.length}\n• Story Sparks  : ${st.collectedShards.length}/${STORY_CHAPTERS.length}\n• Arcade Trophies: ${st.unlockedTrophies.length}/${ARCADE_TROPHIES.length}\n• Online Now    : ${st.onlineCount} (${st.cloudStatus})\n• Act I Cipher  : ${st.holoBlueprintUnlocked ? 'UNLOCKED' : 'LOCKED'}\n• Act II Rig    : ${st.goldenRigUnlocked ? (st.goldenRigOn ? 'ACTIVE' : 'UNLOCKED (OFF)') : 'LOCKED'}\n`,
        },
      ])
      return
    }

    if (command === 'cat' && args.length === 0) {
      const st = useStore.getState()
      st.recordCatPet()
      const nextCount = useStore.getState().catPetTotal
      setHistory((prev) => [
        ...prev,
        {
          type: 'success',
          content: `🐱 *Purr!* (${st.catTheme} coat) — Companion cat petted! Total pets: ${nextCount}`,
        },
      ])
      return
    }

    if (command === 'radio') {
      const st = useStore.getState()
      st.setShowMusicPlayer(true)
      setHistory((prev) => [
        ...prev,
        {
          type: 'success',
          content: `🎵 Lo-Fi Vinyl Station opened (Sync Radio: ${st.radioSyncEnabled ? 'ON' : 'OFF'}).`,
        },
      ])
      return
    }

    if (command === 'act2') {
      const st = useStore.getState()
      const c1 = st.holoBlueprintUnlocked
      const c2 = st.isNightMode || st.lightingPreset === 'night' || st.lightingPreset === 'rainy'
      const c3 = st.unlockedTrophies.length >= 1
      setHistory((prev) => [
        ...prev,
        {
          type: 'info',
          content: `\n=== STORY ACT II :: THE MIDNIGHT BUILD ===\n[${c1 ? 'x' : ' '}] 1. Decode Act I Protocol (run: unlock NOVA42)\n[${c2 ? 'x' : ' '}] 2. Work during Night or Rainy weather (run: weather night)\n[${c3 ? 'x' : ' '}] 3. Win >= 1 Arcade Trophy on the 3D TV\n\nOnce all 3 checks pass, run:  build\n`,
        },
      ])
      return
    }

    if (command === 'build' || command === 'deploy') {
      const st = useStore.getState()
      const c1 = st.holoBlueprintUnlocked
      const c2 = st.isNightMode || st.lightingPreset === 'night' || st.lightingPreset === 'rainy'
      const c3 = st.unlockedTrophies.length >= 1
      if (!c1 || !c2 || !c3) {
        const missing = []
        if (!c1) missing.push('unlock NOVA42')
        if (!c2) missing.push('weather night|rainy')
        if (!c3) missing.push('earn >= 1 TV Trophy')
        setHistory((prev) => [
          ...prev,
          {
            type: 'error',
            content: `Midnight Build aborted. Missing requirements: ${missing.join(', ')}. Type 'act2' for details.`,
          },
        ])
        return
      }

      st.unlockMidnightBuild()
      setHistory((prev) => [
        ...prev,
        {
          type: 'success',
          content:
            '\n╔═══════════════════════════════════════════════╗\n║   ⚡ ACT II :: THE MIDNIGHT BUILD COMPLETE!    ║\n╠═══════════════════════════════════════════════╣\n║  • Golden Dev Rig Desk : EQUIPPED             ║\n║  • Golden Core Trophy  : ON OAK CABINET       ║\n║  • Bonus Experience    : +300 XP              ║\n╚═══════════════════════════════════════════════╝\n',
        },
      ])
      return
    }

    if (command === 'rig') {
      const st = useStore.getState()
      if (!st.goldenRigUnlocked) {
        setHistory((prev) => [
          ...prev,
          { type: 'error', content: "Golden Dev Rig is locked. Run 'act2' & complete requirements first." },
        ])
        return
      }
      st.toggleGoldenRig()
      const nowOn = useStore.getState().goldenRigOn
      setHistory((prev) => [
        ...prev,
        { type: 'success', content: `Golden Dev Rig: ${nowOn ? 'ON' : 'OFF'}` },
      ])
      return
    }

    if (command === 'codelab') {
      requestOSApp('codelab')
      setHistory((prev) => [
        ...prev,
        { type: 'success', content: 'Launching CodeLab (A* Room Pathfinder & Sorting Lab)...' },
      ])
      return
    }

    if (command === 'beats') {
      requestOSApp('beatmaker')
      setHistory((prev) => [
        ...prev,
        { type: 'success', content: 'Launching Lo-Fi Beat Maker (Web Audio Step Sequencer)...' },
      ])
      return
    }

    if (command === 'admin') {
      requestOSApp('admin')
      setHistory((prev) => [
        ...prev,
        { type: 'success', content: 'Launching Admin CMS inside Widow 11 Pro Max...' },
      ])
      return
    }

    const handler = TERMINAL_COMMANDS[command]
    if (handler) {
      const result = handler.execute(args)

      if (result.type === 'clear') {
        setHistory([])
      } else if (result.type === 'matrix') {
        setShowMatrix(true)
        setTimeout(() => setShowMatrix(false), 5000)
      } else if (result.type === 'hack') {
        setShowHack(true)
        setTimeout(() => setShowHack(false), 3000)
      } else {
        setHistory((prev) => [...prev, result])
      }
    } else {
      setHistory((prev) => [
        ...prev,
        {
          type: 'error',
          content: `Command not found: ${command}. Type 'help' for available commands.`,
        },
      ])
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      executeCommand(input)
      setInput('')
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (commandHistory.length > 0) {
        const newIndex = historyIndex < commandHistory.length - 1 ? historyIndex + 1 : historyIndex
        setHistoryIndex(newIndex)
        setInput(commandHistory[commandHistory.length - 1 - newIndex] || '')
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (historyIndex > 0) {
        const newIndex = historyIndex - 1
        setHistoryIndex(newIndex)
        setInput(commandHistory[commandHistory.length - 1 - newIndex] || '')
      } else {
        setHistoryIndex(-1)
        setInput('')
      }
    } else if (e.key === 'Tab') {
      e.preventDefault()
      const commands = [...Object.keys(TERMINAL_COMMANDS), ...EXTRA_COMMANDS]
      const match = commands.find((c) => c.startsWith(input.toLowerCase()))
      if (match) setInput(match)
    }
  }

  return (
    <div className="window-content terminal-content" onClick={() => inputRef.current?.focus()}>
      {showMatrix && (
        <div className="matrix-overlay">
          {Array.from({ length: 20 }).map((_, i) => (
            <div
              key={i}
              className="matrix-column"
              style={{
                left: `${i * 5}%`,
                animationDelay: `${Math.random() * 2}s`,
                animationDuration: `${2 + Math.random() * 2}s`,
              }}
            >
              {'01'
                .repeat(50)
                .split('')
                .map((_c, j) => (
                  <span key={j} style={{ opacity: Math.random() }}>
                    {Math.random() > 0.5 ? '1' : '0'}
                  </span>
                ))}
            </div>
          ))}
        </div>
      )}

      {showHack && (
        <div className="hack-overlay">
          <div className="hack-text">
            ACCESS GRANTED
            <br />
            Welcome back, {personalInfo.name}
            <br />
            <br />
            System unlocked
            <br />
            <br />
            Just kidding, this is just a portfolio
          </div>
        </div>
      )}

      <div className="terminal-output" ref={outputRef}>
        {history.map((line, i) => (
          <div key={i} className={`terminal-line ${line.type}`}>
            {line.content}
          </div>
        ))}
      </div>
      <div className="terminal-input-line">
        <span className="terminal-prompt">nghia@portfolio:~$</span>
        <input
          ref={inputRef}
          type="text"
          className="terminal-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoComplete="off"
        />
      </div>
    </div>
  )
}

