import * as THREE from 'three'
import { texturePool } from '../pools/TexturePool'

/**
 * Shared Flyweight geometries, materials, and quaternions for PixelPerson.
 * Keeps blob shadow texture generation lazy until character first mounts.
 */
export const _blobShadowGeo = new THREE.PlaneGeometry(0.44, 0.44)
export const _blobShadowMat = new THREE.MeshBasicMaterial({
  transparent: true,
  opacity: 0.9,
  depthWrite: false,
})

let _blobShadowAttached = false
export function ensureBlobShadowTexture() {
  if (_blobShadowAttached) return
  _blobShadowAttached = true
  const tex = texturePool.getBlobShadowTexture()
  if (tex) {
    _blobShadowMat.map = tex
    _blobShadowMat.needsUpdate = true
  }
}

export const _qSitBed = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI * 0.5, 0, 'XYZ'))
export const _qSleep = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI / 2, 'XYZ'))
export const _qTemp = new THREE.Quaternion()
