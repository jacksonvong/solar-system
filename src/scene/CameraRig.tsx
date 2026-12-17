import { CameraControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { Vector3 } from 'three'
import { simClock, useSimStore } from '../state/simStore'
import { bodyFocusDistance, bodyPosition } from './positions'

export const OVERVIEW_POSITION = new Vector3(0, 46, 124)
export const OVERVIEW_TARGET = new Vector3(0, 0, 0)

const _pos = new Vector3()
const _cam = new Vector3()
const _target = new Vector3()

export function CameraRig() {
  const controlsRef = useRef<CameraControls>(null)
  const framingRef = useRef(false)
  const focusedId = useSimStore((s) => s.focusedId)
  const focusSerial = useSimStore((s) => s.focusSerial)

  useEffect(() => {
    const controls = controlsRef.current
    if (!controls) return
    framingRef.current = true
    if (!focusedId) {
      void controls
        .setLookAt(
          OVERVIEW_POSITION.x,
          OVERVIEW_POSITION.y,
          OVERVIEW_POSITION.z,
          OVERVIEW_TARGET.x,
          OVERVIEW_TARGET.y,
          OVERVIEW_TARGET.z,
          true,
        )
        .then(() => {
          framingRef.current = false
        })
      return
    }
    bodyPosition(focusedId, simClock.jd, _pos)
    const dist = bodyFocusDistance(focusedId)
    void controls
      .setLookAt(
        _pos.x + dist * 0.72,
        _pos.y + dist * 0.38,
        _pos.z + dist * 0.86,
        _pos.x,
        _pos.y,
        _pos.z,
        true,
      )
      .then(() => {
        framingRef.current = false
      })
  }, [focusedId, focusSerial])

  useFrame(() => {
    const controls = controlsRef.current
    if (!controls || framingRef.current) return
    const followId = focusedId
    if (!followId) return
    bodyPosition(followId, simClock.jd, _pos)
    controls.getPosition(_cam)
    controls.getTarget(_target)
    const ox = _cam.x - _target.x
    const oy = _cam.y - _target.y
    const oz = _cam.z - _target.z
    void controls.setLookAt(_pos.x + ox, _pos.y + oy, _pos.z + oz, _pos.x, _pos.y, _pos.z, false)
  })

  return (
    <CameraControls
      ref={controlsRef}
      makeDefault
      smoothTime={0.55}
      minDistance={0.45}
      maxDistance={420}
      truckSpeed={0.8}
      dollyToCursor
    />
  )
}
