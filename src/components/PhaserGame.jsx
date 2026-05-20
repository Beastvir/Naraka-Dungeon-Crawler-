import { useEffect, useRef } from 'react'
import Phaser from 'phaser'
import LobbyScene from '../scenes/LobbyScene.js'
import CombatAnimationScene from '../scenes/CombatAnimationScene.js'
import FireMasterScene from '../scenes/FireMasterScene.js'

/**
 * PhaserGame — mounts a Phaser 3 game instance into a React-managed DOM node.
 * Cleans up on unmount to avoid memory leaks.
 */
export default function PhaserGame() {
  const gameRef = useRef(null)
  const containerRef = useRef(null)

  useEffect(() => {
    if (gameRef.current) return // prevent double-init in StrictMode

    const config = {
      type: Phaser.AUTO,
      width: 540,
      height: 640,
      parent: containerRef.current,
      backgroundColor: '#0e0e18',
      scene: [LobbyScene, CombatAnimationScene, FireMasterScene],
      pixelArt: true,
      resolution: window.devicePixelRatio || 1,
      scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
    }

    gameRef.current = new Phaser.Game(config)

    return () => {
      if (gameRef.current) {
        gameRef.current.destroy(true)
        gameRef.current = null
      }
    }
  }, [])

  return <div ref={containerRef} id="phaser-game-container" />
}
