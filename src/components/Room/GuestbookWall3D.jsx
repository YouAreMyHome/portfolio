import { useEffect, useState, memo } from 'react'
import * as THREE from 'three'
import InteractiveObject from './InteractiveObject'
import useStore from '../../store/useStore'
import { eventBus, APP_EVENTS } from '../../utils/eventBus'

const noteGeo = new THREE.PlaneGeometry(0.18, 0.18)
const pinGeo = new THREE.SphereGeometry(0.013, 8, 8)
const pinMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.25, metalness: 0.4 })

const _noteMatCache = new Map()
function getNoteMat(color = '#fef08a') {
  let mat = _noteMatCache.get(color)
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({ color, roughness: 0.72 })
    _noteMatCache.set(color, mat)
  }
  return mat
}

const NOTE_SLOTS = [
  { pos: [0, 0.14, -0.22], rotZ: 0.07 },
  { pos: [0, 0.16, 0.0], rotZ: -0.05 },
  { pos: [0, 0.13, 0.22], rotZ: 0.08 },
  { pos: [0, -0.1, -0.18], rotZ: -0.07 },
  { pos: [0, -0.08, 0.04], rotZ: 0.04 },
  { pos: [0, -0.12, 0.24], rotZ: -0.06 },
]

function GuestbookWall3D() {
  const openGuestbook = useStore((state) => state.openGuestbook)
  const hasEnteredRoom = useStore((state) => state.hasEnteredRoom)
  const [notes, setNotes] = useState([
    { id: 'seed_1', color: '#fef08a' },
    { id: 'seed_2', color: '#bae6fd' },
    { id: 'seed_3', color: '#fbcfe8' },
  ])

  useEffect(() => {
    const unsubLocal = eventBus.on(APP_EVENTS.GUESTBOOK_UPDATED, (newNote) => {
      if (!newNote) return
      setNotes((prev) => [newNote, ...prev].slice(0, 6))
    })

    if (!hasEnteredRoom) {
      return () => {
        unsubLocal()
      }
    }

    let active = true
    let unsubLive = null

    import('../../services/dataService')
      .then(({ dataService }) => {
        dataService.getGuestbookNotes().then((list) => {
          if (active && Array.isArray(list) && list.length > 0) {
            setNotes(list.slice(0, 6))
          }
        })

        unsubLive = dataService.subscribeGuestbook((newNote) => {
          if (!active || !newNote) return
          setNotes((prev) => [newNote, ...prev].slice(0, 6))
        })
      })
      .catch(() => {})

    return () => {
      active = false
      unsubLocal()
      unsubLive?.()
    }
  }, [hasEnteredRoom])

  return (
    <InteractiveObject name="guestbook" onClick={openGuestbook} hoverLift={0.04}>
      <group position={[-3.88, 1.36, 1.05]}>
        {notes.slice(0, NOTE_SLOTS.length).map((note, idx) => {
          const slot = NOTE_SLOTS[idx]
          return (
            <group key={note.id || idx} position={slot.pos} rotation={[slot.rotZ, 0, 0]}>
              <mesh
                rotation={[0, Math.PI / 2, 0]}
                castShadow
                geometry={noteGeo}
                material={getNoteMat(note.color || '#fef08a')}
              />
              <mesh position={[0.006, 0.065, 0]} geometry={pinGeo} material={pinMat} />
            </group>
          )
        })}
      </group>
    </InteractiveObject>
  )
}

export default memo(GuestbookWall3D)
