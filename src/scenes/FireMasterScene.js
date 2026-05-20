import Phaser from 'phaser'
import CombatAnimationScene from './CombatAnimationScene.js'
import { saveGameState } from '../utils/persistence.js'


export default class FireMasterScene extends CombatAnimationScene {
  constructor() {
    super({ key: 'FireMasterScene' })
  }

  preload() {
    super.preload()
    this.load.image('fire_master_card', 'assets/enimies/firemaster.jpg')
  }

  create() {
    this.masterTurnCount = 0

    // Initialize all standard base elements (graphics, player HUD, action buttons, overlays, enemy spawn)
    super.create()

    // Ensure stageLevel reflects the final boss stage
    this.stageLevel = 10

    // Customize the boss enemy label to read 'FIRE MASTER'
    if (this.enemies && this.enemies[0]) {
      this.enemies[0].label.setText('FIRE MASTER')
    }

    // Set custom Stage label for Fire Master arena
    this.stageLabel.setText('MASTER 7 MISSION')

    // Freeze combat interaction during intro dialogue
    this.isAnimating = true
    this.atkBtn.zone.disableInteractive()
    this.atkBtn.txt.setAlpha(0.25)

    // Display the dialogue overlay
    this._showDialogueIntro()
  }

  _spawnEnemies() {
    // Intercept spawning to supply correct level and boss configuration
    this.stageLevel = 10
    this.levelData = Array(10).fill({ count: 1, hp: 150, atk: 20, imageKey: 'fire_master_card' })
    super._spawnEnemies()

    // Rescale high-res fire master card to match standard enemy scales perfectly
    if (this.enemies && this.enemies[0]) {
      const boss = this.enemies[0]
      const targetW = 120 // standard card width
      
      const scale = targetW / boss.body.width
      boss.body.setScale(scale)

      const bw = boss.body.displayWidth
      const bh = boss.body.displayHeight

      // Redraw selection border
      boss.selBorder.clear()
      boss.selBorder.lineStyle(3, 0xffffff, 1)
      boss.selBorder.strokeRoundedRect(-bw / 2 - 3, -bh / 2 - 3, bw + 6, bh + 6, 14)

      // Reposition overlay text items dynamically
      boss.container.list.forEach(child => {
        if (child instanceof Phaser.GameObjects.Text) {
          if (child.text.startsWith('FIRE MASTER') || child.text.startsWith('ENEMY')) {
            child.setY(-bh * 0.4)
          } else if (child.text.startsWith('HP:')) {
            child.setY(bh * 0.35)
          } else if (child.text.startsWith('ATK:')) {
            child.setY(bh * 0.45)
          }
        }
      })

      // Resize hitZone zone
      boss.hitZone.setSize(bw, bh)
    }
  }


  _showDialogueIntro() {
    // 1. Dark overlay tinting the screen
    const tint = this.add.graphics()
    tint.fillStyle(0x000000, 0.75)
    tint.fillRect(0, 0, this.W, this.H)
    tint.setDepth(90)

    // 2. Dialogue Container
    const dialogContainer = this.add.container(0, 0)
    dialogContainer.setDepth(95)

    // Rounded rectangle dialogue box at the bottom
    const boxW = this.W - 40
    const boxH = 110
    const boxX = this.CX
    const boxY = this.H - 85

    const boxBg = this.add.graphics()
    boxBg.fillStyle(0x222222, 1)
    boxBg.fillRoundedRect(boxX - boxW / 2, boxY - boxH / 2, boxW, boxH, 12)
    boxBg.lineStyle(3, 0xaaaaaa, 1)
    boxBg.strokeRoundedRect(boxX - boxW / 2, boxY - boxH / 2, boxW, boxH, 12)

    // Main Dialogue text
    const hasUnlocked = this.registry.get('hasUnlockedFire') || false
    const msgText = hasUnlocked ? 'ha ha ha i have revoked you of your elements' : 'Beat me to unlock the power of fire.'
    const textMsg = this.add.text(boxX - boxW / 2 + 25, boxY - 20, msgText, {
      fontFamily: '"Inter", sans-serif', fontSize: '16px', fontStyle: 'bold', color: '#ffffff',
      stroke: '#000000', strokeThickness: 3
    })

    // Pulsing continue indicator
    const continueTxt = this.add.text(boxX + boxW / 2 - 25, boxY + boxH / 2 - 22, '[ Tap anywhere to continue ]', {
      fontFamily: '"JetBrains Mono", monospace', fontSize: '11px', fontStyle: 'bold', color: '#ffd700'
    }).setOrigin(1, 0.5)

    // Pulse animation for continue text
    this.tweens.add({
      targets: continueTxt,
      alpha: 0.4,
      duration: 700,
      yoyo: true,
      repeat: -1
    })

    dialogContainer.add([boxBg, textMsg, continueTxt])

    // 3. Single tap anywhere to dismiss and start fight
    this.input.once('pointerdown', () => {
      // Clean up dialogue overlays
      tint.destroy()
      dialogContainer.destroy()

      // Enable combat actions
      this.isAnimating = false
      this.atkBtn.zone.setInteractive()
      this.atkBtn.txt.setAlpha(1)
    })
  }

  _triggerEnemyTurn() {
    const alive = this.enemies.filter(e => e.stats.currentHp > 0)
    if (alive.length === 0) return

    const enemy = alive[0]

    // Increment turn counter specifically for the Fire Master
    this.masterTurnCount++

    const isFireAttack = this.masterTurnCount === 2
    // Every 2nd Turn: Fire Attack deals exactly 50 damage, otherwise basic 20 damage
    const damage = isFireAttack ? 50 : enemy.stats.attack

    if (isFireAttack) {
      this._playFireAnimation(this.CX, this.H - 110)
    }

    this.playerStats.currentHp -= damage
    this._updatePlayerHUD()

    // Flash player HP red
    this.playerHpLabel.setColor('#ff4444')
    this.tweens.add({
      targets: this.playerHpLabel, scaleX: 1.3, scaleY: 1.3, duration: 100, yoyo: true,
      onComplete: () => { this.playerHpLabel.setColor('#88ccff').setScale(1) },
    })

    // Show enemy attack indicator
    const textToShow = isFireAttack ? `FIRE ATTACK! -50` : `-${damage}`
    const textColor = isFireAttack ? '#ff3300' : '#ff8844'
    const atkInd = this.add.text(enemy.originX, enemy.originY + 90, textToShow, {
      fontFamily: '"JetBrains Mono", monospace', fontSize: isFireAttack ? '20px' : '18px', fontStyle: 'bold',
      color: textColor, stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5)
    this.tweens.add({ targets: atkInd, y: atkInd.y + 20, alpha: 0, duration: 800, onComplete: () => atkInd.destroy() })

    // Brief enemy lunge animation
    this.tweens.add({
      targets: enemy.container, y: enemy.originY + 12, duration: 80, yoyo: true, ease: 'Power2',
    })

    // Special visuals for Fire Attack
    if (isFireAttack) {
      // Red screen flash
      this.cameras.main.flash(200, 255, 0, 0)
      
      // Red tint effect
      const tint = this.add.graphics()
      tint.fillStyle(0xff0000, 0.4)
      tint.fillRect(0, 0, this.W, this.H)
      tint.setDepth(45)
      this.tweens.add({
        targets: tint,
        alpha: 0,
        duration: 400,
        onComplete: () => tint.destroy()
      })

      // Reset turn counter back to 0
      this.masterTurnCount = 0
    } else {
      // Camera shake
      this.cameras.main.shake(120, 0.005)
    }

    this.time.delayedCall(800, () => {
      if (this.playerStats.currentHp <= 0) {
        this._handlePlayerDeath()
      } else {
        this.currentTurn = 'player'
        this.usedFireThisTurn = false
        this.turnLabel.setText('YOUR TURN').setColor('#88ccff')
        this.isAnimating = false
        this.atkBtn.txt.setAlpha(1)
        this.atkBtn.zone.setInteractive({ useHandCursor: true })
      }
    })
  }

  _onVictory() {
    this.registry.set('deathCount', 0)

    // Disable standard action buttons and freeze interaction
    this.isAnimating = true
    this._hideBtn(this.atkBtn)

    // Victory Text Banner
    const defText = this.add.text(this.CX, this.H / 2 - 30, 'VICTORY - FIRE MASTER DEFEATED', {
      fontFamily: '"Inter", sans-serif', fontSize: '24px', fontStyle: 'bold',
      color: '#ffaa44', stroke: '#000', strokeThickness: 4, letterSpacing: 1,
    }).setOrigin(0.5).setAlpha(0).setDepth(60)

    this.tweens.add({
      targets: defText,
      alpha: 1,
      duration: 400,
      yoyo: true,
      hold: 1800,
      onComplete: () => {
        defText.destroy()
        this._showVictoryDialogue()
      }
    })
  }

  _showVictoryDialogue() {
    // 1. Dark overlay tinting the screen
    const tint = this.add.graphics()
    tint.fillStyle(0x000000, 0.75)
    tint.fillRect(0, 0, this.W, this.H)
    tint.setDepth(90)

    // 2. Dialogue Container
    const dialogContainer = this.add.container(0, 0)
    dialogContainer.setDepth(95)

    // Rounded rectangle dialogue box at the bottom
    const boxW = this.W - 40
    const boxH = 110
    const boxX = this.CX
    const boxY = this.H - 85

    const boxBg = this.add.graphics()
    boxBg.fillStyle(0x222222, 1)
    boxBg.fillRoundedRect(boxX - boxW / 2, boxY - boxH / 2, boxW, boxH, 12)
    boxBg.lineStyle(3, 0xaaaaaa, 1)
    boxBg.strokeRoundedRect(boxX - boxW / 2, boxY - boxH / 2, boxW, boxH, 12)

    // Main Dialogue text based on unlock status
    const hasUnlocked = this.registry.get('hasUnlockedFire') || false
    const msgText = hasUnlocked 
      ? 'ha ha ha... you have proven yourself again.' 
      : 'I now bestow upon you the power of fire.'

    const textMsg = this.add.text(boxX - boxW / 2 + 25, boxY - 20, msgText, {
      fontFamily: '"Inter", sans-serif', fontSize: '16px', fontStyle: 'bold', color: '#ffffff',
      stroke: '#000000', strokeThickness: 3
    })

    // Gold coin reward feedback text
    const coinMsg = this.add.text(boxX - boxW / 2 + 25, boxY + 10, '💰 +50 Coins acquired!', {
      fontFamily: '"Inter", sans-serif', fontSize: '14px', fontStyle: 'bold', color: '#ffd700',
      stroke: '#000000', strokeThickness: 3
    })

    // Pulsing continue indicator
    const continueTxt = this.add.text(boxX + boxW / 2 - 25, boxY + boxH / 2 - 22, '[ Tap anywhere to continue ]', {
      fontFamily: '"JetBrains Mono", monospace', fontSize: '11px', fontStyle: 'bold', color: '#ffd700'
    }).setOrigin(1, 0.5)

    // Pulse animation for continue text
    this.tweens.add({
      targets: continueTxt,
      alpha: 0.4,
      duration: 700,
      yoyo: true,
      repeat: -1
    })

    dialogContainer.add([boxBg, textMsg, coinMsg, continueTxt])

    // 3. Single tap anywhere to transition back to LobbyScene
    this.time.delayedCall(400, () => {
      this.input.once('pointerdown', () => {
        tint.destroy()
        dialogContainer.destroy()

        // Consistently reward player with 50 coins and save state
        const currentCoins = this.registry.get('coins') || 0
        this.registry.set('coins', currentCoins + 50)

        this.registry.set('hasUnlockedFire', true)
        saveGameState(this)
        this.scene.start('LobbyScene')
      })
    })
  }
}
