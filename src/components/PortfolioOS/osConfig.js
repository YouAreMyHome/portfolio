/**
 * Widow 11 Pro Max - Configuration & Data
 * Central configuration for the Fluent modern web OS experience
 */

import { personalInfo, aboutMe, skills, projects } from '../../data/portfolio'

export const OS_NAME = 'Widow 11 Pro Max'
export const OS_BUILD = 'Build 26100.ProMax'

// OS Theme
export const OS_THEME = {
  // Fluent Mica Dark inspired tokens
  desktop: '#0b1020',
  taskbar: '#111827',
  taskbarDark: '#090d16',
  window: '#141a29',
  windowTitle: '#1e293b',
  windowTitleText: '#f8fafc',
  text: '#f1f5f9',
  textLight: '#94a3b8',
  border3dLight: '#334155',
  border3dDark: '#1e293b',
  border3dDarker: '#0f172a',

  // Terminal colors
  terminalBg: '#0a0a0a',
  terminalText: '#00ff00',
  terminalCursor: '#00ff00',
  terminalError: '#ff4444',
  terminalInfo: '#00aaff',
  terminalWarning: '#ffaa00',
}

// Desktop & Launcher Icons Configuration
export const DESKTOP_ICONS = [
  {
    id: 'my-projects',
    name: 'My Projects',
    subtitle: 'Full-stack Showcase',
    keywords: 'projects du an portfolio react threejs case study',
    accent: '#38bdf8',
    pinned: true,
    icon: '□',
    app: 'projects',
    position: { x: 20, y: 100 },
  },
  {
    id: 'my-computer',
    name: 'System & Skills',
    subtitle: 'Tech Stack Specs',
    keywords: 'my computer skills ky nang specs frontend backend',
    accent: '#818cf8',
    pinned: true,
    icon: '▣',
    app: 'skills',
    position: { x: 20, y: 20 },
  },
  {
    id: 'about-me',
    name: 'About Me',
    subtitle: 'Bio & Profile',
    keywords: 'about me bio gioi thieu profile developer',
    accent: '#34d399',
    pinned: true,
    icon: '≡',
    app: 'about',
    position: { x: 20, y: 260 },
  },
  {
    id: 'terminal',
    name: 'Terminal',
    subtitle: 'CLI & NOVA42',
    keywords: 'terminal bash cmd nova42 unlock build holo',
    accent: '#22c55e',
    pinned: true,
    icon: '■',
    app: 'terminal',
    position: { x: 20, y: 180 },
  },
  {
    id: 'code-lab',
    name: 'CodeLab',
    subtitle: 'A* & Sorting',
    keywords: 'codelab algorithm astar quicksort visualizer',
    accent: '#a855f7',
    pinned: true,
    icon: '⌘',
    app: 'codelab',
    position: { x: 105, y: 20 },
  },
  {
    id: 'beat-maker',
    name: 'Lo-Fi Studio',
    subtitle: '16-Step Synth',
    keywords: 'lofi beats music sequencer synth drum',
    accent: '#f59e0b',
    pinned: true,
    icon: '♫',
    app: 'beatmaker',
    position: { x: 105, y: 100 },
  },
  {
    id: 'bbs-chat',
    name: 'Room BBS',
    subtitle: 'Realtime Lobby',
    keywords: 'bbs chat message lobby community',
    accent: '#ec4899',
    pinned: true,
    icon: '💬',
    app: 'bbs',
    position: { x: 20, y: 340 },
  },
  {
    id: 'recycle-bin',
    name: 'Recycle Bin',
    subtitle: 'Archived Ideas',
    keywords: 'recycle bin trash abandoned jokes',
    accent: '#64748b',
    pinned: false,
    icon: '✕',
    app: 'recycle',
    position: { x: 20, y: 260 },
  },
  {
    id: 'admin-console',
    name: 'Admin CMS',
    subtitle: 'Studio Data',
    keywords: 'admin cms dashboard manage settings projects skills playlist guestbook telemetry quan tri',
    accent: '#0ea5e9',
    pinned: true,
    icon: '⚙',
    app: 'admin',
    position: { x: 20, y: 420 },
  },
]

// Failed/Recycled Projects (Fun content)
export const RECYCLED_PROJECTS = [
  {
    id: 'rp1',
    name: 'TODO_app_final_v3_REAL.zip',
    reason: 'Bỏ vì phát hiện đã có 10000 app TODO khác rồi',
    reasonEn: 'Abandoned after discovering 10,000 other TODO apps already exist',
    date: '2023-06-15',
  },
  {
    id: 'rp2',
    name: 'blockchain_startup_idea.docx',
    reason: 'Hóa ra không phải mọi thứ đều cần blockchain',
    reasonEn: "Turns out not everything needs blockchain",
    date: '2023-04-20',
  },
  {
    id: 'rp3',
    name: 'ai_girlfriend_chatbot.py',
    reason: 'Không comment...',
    reasonEn: 'No comment...',
    date: '2023-03-01',
  },
  {
    id: 'rp4',
    name: 'facebook_clone_better.zip',
    reason: 'Nhận ra cần cả ngàn engineers để làm Facebook',
    reasonEn: 'Realized it takes thousands of engineers to build Facebook',
    date: '2022-12-10',
  },
  {
    id: 'rp5',
    name: 'crypto_trading_bot.js',
    reason: 'Lỗ 50$ sau 2 ngày test. RIP tiền...',
    reasonEn: 'Lost $50 after 2 days of testing. RIP money...',
    date: '2022-08-05',
  },
]

// Terminal Commands
export const TERMINAL_COMMANDS = {
  help: {
    description: 'Show available commands',
    execute: () => ({
      type: 'info',
      content: `
Available commands:
  help          - Show this help message
  whoami        - Display user information
  skills        - List technical skills
  projects      - List projects
  contact       - Show contact info
  education     - Show education history
  clear         - Clear terminal
  neofetch      - System info (cool style)
  cat <file>    - Read file contents
  ls            - List files
  pwd           - Print working directory
  echo <text>   - Echo text
  date          - Show current date
  fortune       - Get a random fortune
  cowsay <msg>  - Cow says something
  matrix        - Enter the matrix
  hack          - Hacker mode
  clues         - Inspect hidden room cipher hints
  unlock <code> - Decode secret room blueprint protocol
  holo          - Toggle Holo Blueprint mode
  act2          - Check Story Act II ("The Midnight Build")
  build         - Compile & unlock Golden Dev Rig reward
  rig           - Toggle Golden Dev Rig on/off
  weather <m>   - Change room sky (morning/sunset/rainy/night)
  stats         - Inspect live 3D room & explorer telemetry
  cat           - Pet the companion cat from terminal
  radio         - Open Lo-Fi Music Station
`,
    }),
  },
  
  whoami: {
    description: 'Display user information',
    execute: () => ({
      type: 'success',
      content: `
┌─────────────────────────────────────┐
│           ${personalInfo.name}             │
├─────────────────────────────────────┤
│   ${personalInfo.title}
│   ${personalInfo.location}
│   ${personalInfo.tagline}
│ 
│ ${aboutMe.intro}
└─────────────────────────────────────┘
`,
    }),
  },
  
  skills: {
    description: 'List technical skills',
    execute: () => {
      let output = '\n=== TECHNICAL SKILLS ===\n\n'
      
      output += '[Frontend]\n'
      skills.frontend.forEach(s => {
        const bar = '█'.repeat(Math.floor(s.level / 10)) + '░'.repeat(10 - Math.floor(s.level / 10))
        output += `   ${s.name.padEnd(12)} [${bar}] ${s.level}%\n`
      })
      
      output += '\n[Backend]\n'
      skills.backend.forEach(s => {
        const bar = '█'.repeat(Math.floor(s.level / 10)) + '░'.repeat(10 - Math.floor(s.level / 10))
        output += `   ${s.name.padEnd(12)} [${bar}] ${s.level}%\n`
      })
      
      output += '\n[Tools]\n'
      skills.tools.forEach(s => {
        const bar = '█'.repeat(Math.floor(s.level / 10)) + '░'.repeat(10 - Math.floor(s.level / 10))
        output += `   ${s.name.padEnd(12)} [${bar}] ${s.level}%\n`
      })
      
      return { type: 'success', content: output }
    },
  },
  
  projects: {
    description: 'List projects',
    execute: () => {
      let output = '\n=== MY PROJECTS ===\n\n'
      projects.forEach((p, i) => {
        output += `${i + 1}. ${p.featured ? '[Featured] ' : ''}${p.title}\n`
        output += `   ${p.description.substring(0, 60)}...\n`
        output += `   Tags: ${p.tags.slice(0, 3).join(', ')}\n\n`
      })
      return { type: 'success', content: output }
    },
  },
  
  contact: {
    description: 'Show contact info',
    execute: () => ({
      type: 'info',
      content: `
=== CONTACT INFO ===

Email:    ${personalInfo.email}
GitHub:   ${personalInfo.github}
LinkedIn: ${personalInfo.linkedin}
Website:  ${personalInfo.website}
Location: ${personalInfo.location}
`,
    }),
  },
  
  clear: {
    description: 'Clear terminal',
    execute: () => ({ type: 'clear' }),
  },
  
  neofetch: {
    description: 'Display system info',
    execute: () => ({
      type: 'success',
      content: `
        ████████╗██╗  ██╗███████╗
        ╚══██╔══╝██║  ██║██╔════╝
           ██║   ███████║█████╗  
           ██║   ██╔══██║██╔══╝  
           ██║   ██║  ██║███████╗
           ╚═╝   ╚═╝  ╚═╝╚══════╝
                                       
   ╔══════════════════════════════════════╗
   ║  ${personalInfo.name.padEnd(35)}║
   ╠══════════════════════════════════════╣
   ║  OS:      Widow 11 Pro Max           ║
   ║  Shell:   nghia-shell (Fluent)       ║
   ║  Theme:   Mica Dark Bloom            ║
   ║  CPU:     Brain @ ∞GHz               ║
   ║  Memory:  Coffee / ∞                 ║
   ║  Uptime:  ${new Date().getFullYear() - 2002} years                      ║
   ╚══════════════════════════════════════╝
`,
    }),
  },
  
  date: {
    description: 'Show current date',
    execute: () => ({
      type: 'info',
      content: new Date().toLocaleString('vi-VN', { 
        weekday: 'long', 
        year: 'numeric', 
        month: 'long', 
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
    }),
  },
  
  fortune: {
    description: 'Get a random fortune',
    execute: () => {
      const fortunes = [
        '"Code is like humor. When you have to explain it, it\'s bad." \n  \u2014 Cory House',
        '"First, solve the problem. Then, write the code." \n  \u2014 John Johnson',
        '"A programmer is a person who fixed a problem you didn\'t know you had, in a way you don\'t understand."',
        '"99 little bugs in the code, 99 little bugs...\n Take one down, patch it around... \n 127 little bugs in the code."',
        '"There are only 10 types of people in the world: \n those who understand binary and those who don\'t."',
        '"Deleted code is debugged code." \n  \u2014 Jeff Sickel',
        '"It works on my machine!" \n  \u2014 Every developer ever',
      ]
      return { 
        type: 'success', 
        content: '\n' + fortunes[Math.floor(Math.random() * fortunes.length)] + '\n'
      }
    },
  },
  
  cowsay: {
    description: 'Cow says something',
    execute: (args) => {
      const msg = args.join(' ') || 'Mooo!'
      const border = '-'.repeat(msg.length + 2)
      return {
        type: 'success',
        content: `
 ${border}
< ${msg} >
 ${border}
        \\   ^__^
         \\  (oo)\\_______
            (__)\\       )\\/\\
                ||----w |
                ||     ||
`,
      }
    },
  },
  
  pwd: {
    description: 'Print working directory',
    execute: () => ({ type: 'info', content: '/home/nghia/portfolio' }),
  },
  
  ls: {
    description: 'List files',
    execute: () => ({
      type: 'info',
      content: `
drwxr-xr-x  projects/
drwxr-xr-x  skills/
-rw-r--r--  about.txt
-rw-r--r--  contact.txt
-rw-r--r--  README.md
-rwx------  secret.sh
`,
    }),
  },
  
  cat: {
    description: 'Read file contents',
    execute: (args) => {
      const file = args[0]
      if (!file) return { type: 'error', content: 'Usage: cat <filename>' }
      
      const files = {
        'about.txt': aboutMe.intro + '\n\n' + aboutMe.highlights.join('\n'),
        'contact.txt': `Email: ${personalInfo.email}\nGitHub: ${personalInfo.github}`,
        'README.md': `# ${personalInfo.name}\n\n${personalInfo.tagline}\n\nWelcome to my portfolio!`,
        'secret.sh': '#!/bin/bash\n# PROTOCOL :: CIPHER\n# ① 📋 PlanBoard (Left Wall)\n# ② 🗄️ Top Drawer (Oak Cabinet)\n# ③ 🌙 Floor Runes (Night / Radar [Q])\n# Usage: unlock <CODE>',
      }
      
      if (files[file]) {
        return { type: 'success', content: files[file] }
      }
      return { type: 'error', content: `cat: ${file}: No such file or directory` }
    },
  },
  
  echo: {
    description: 'Echo text',
    execute: (args) => ({ type: 'info', content: args.join(' ') }),
  },
  
  matrix: {
    description: 'Enter the matrix',
    execute: () => ({ type: 'matrix' }),
  },
  
  hack: {
    description: 'Hacker mode',
    execute: () => ({ type: 'hack' }),
  },

  clues: {
    description: 'Show hidden room cipher hints',
    execute: () => ({ type: 'info', content: '' }),
  },

  unlock: {
    description: 'Unlock secret blueprint protocol',
    execute: () => ({ type: 'info', content: '' }),
  },

  holo: {
    description: 'Toggle Holo Blueprint overlay',
    execute: () => ({ type: 'info', content: '' }),
  },
  
  sudo: {
    description: 'Super user do',
    execute: () => ({
      type: 'error',
      content: 'Nice try! But you\'re not in the sudoers file. This incident will be reported.',
    }),
  },
  
  rm: {
    description: 'Remove files',
    execute: (args) => {
      if (args.includes('-rf') && args.includes('/')) {
        return { type: 'error', content: 'Nice try! This is a portfolio, not a real system.' }
      }
      return { type: 'error', content: 'Permission denied. Read-only portfolio.' }
    },
  },
}

// Default terminal welcome message
export const TERMINAL_WELCOME = `
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   ██████╗  ██████╗ ██████╗ ████████╗███████╗ ██████╗     ║
║   ██╔══██╗██╔═══██╗██╔══██╗╚══██╔══╝██╔════╝██╔═══██╗    ║
║   ██████╔╝██║   ██║██████╔╝   ██║   █████╗  ██║   ██║    ║
║   ██╔═══╝ ██║   ██║██╔══██╗   ██║   ██╔══╝  ██║   ██║    ║
║   ██║     ╚██████╔╝██║  ██║   ██║   ██║     ╚██████╔╝    ║
║   ╚═╝      ╚═════╝ ╚═╝  ╚═╝   ╚═╝   ╚═╝      ╚═════╝     ║
║                                                           ║
║           Welcome to Widow 11 Pro Max Terminal            ║
║          Type 'help' to see available commands            ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝

`
