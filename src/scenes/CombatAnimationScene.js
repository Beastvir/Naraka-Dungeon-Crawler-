import Phaser from 'phaser'
import { saveGameState } from '../utils/persistence.js'

const POWERUP_POOL = [
  { id: 'atk10', name: 'Sharpened Dagger', desc: '+10 Attack', effect: 'stat_change', stat: 'attack', value: 10, img: 'draft_dagger' },
  { id: 'hp20', name: 'Vitality Elixir', desc: '+20 Max HP', effect: 'stat_change', stat: 'maxHp', value: 20, img: 'draft_vitality' },
  { id: 'heal25', name: 'Restorative Draught', desc: 'Heal 25 HP', effect: 'heal', value: 25, img: 'draft_healing' },
]

export default class CombatAnimationScene extends Phaser.Scene {
  constructor(config) { super(config || { key: 'CombatAnimationScene' }) }

  preload() {
    const base = 'assets/fantasy'
    this.load.image('cardBacks_img', `${base}/cardBacks.png`)
    this.load.image('cardripFX_img', `${base}/cardripFX_spritesheet.png`)
    this.load.image('pixelCards', `${base}/pixelCardAssest.png`)

    this.load.image('draft_dagger', 'assets/usable/dagger.png')
    this.load.image('draft_vitality', 'assets/usable/Vitality.png')
    this.load.image('draft_healing', 'assets/usable/healing.png')
    this.load.image('attack_icon', 'assets/usable/attack.png')
    this.load.image('enemy_1', 'assets/enimies/enemy_1.png')
    this.load.image('enemy2', 'assets/enimies/enemy2.png')
    this.load.image('enemy3', 'assets/enimies/enemy3.png')
    this.load.image('enemy4', 'assets/enimies/enemy4.png')
    this.load.image('miniboss', 'assets/enimies/miniboss.png')
    this.load.image('enemy5', 'assets/enimies/enemy5.png')
    this.load.image('enemy6', 'assets/enimies/enemy6.png')
    this.load.image('enemy7', 'assets/enimies/enemy7.png')
    this.load.image('enemy8', 'assets/enimies/enemy8.png')
    this.load.image('boss', 'assets/enimies/boss.png')
    this.load.image('minions', 'assets/enimies/minions.png')
    this.load.image('next_btn_icon', 'assets/usable/next.png')
    this.load.image('confirm_btn', 'assets/usable/confirm.png')
  }

  create() {
    const { width, height } = this.cameras.main
    this.W = width; this.H = height; this.CX = width / 2

    // Dynamic spritesheet & frame generation
    if (!this.textures.exists('cardBacks_sheet')) {
      const cbTex = this.textures.get('cardBacks_img').getSourceImage()
      this.textures.addSpriteSheet('cardBacks_sheet', cbTex, { frameWidth: cbTex.width / 4, frameHeight: cbTex.height / 6 })
    }
    if (!this.textures.exists('cardripFX_sheet')) {
      const fxTex = this.textures.get('cardripFX_img').getSourceImage()
      this.textures.addSpriteSheet('cardripFX_sheet', fxTex, { frameWidth: fxTex.width / 6, frameHeight: fxTex.height / 2 })
    }
    if (!this.anims.exists('card_rip')) {
      this.anims.create({
        key: 'card_rip',
        frames: this.anims.generateFrameNumbers('cardripFX_sheet', { start: 0, end: 11 }),
        frameRate: 15,
        hideOnComplete: true
      })
    }
    if (!this.textures.get('pixelCards').has('wooden_btn')) {
      const pTex = this.textures.get('pixelCards').getSourceImage();
      const t = this.textures.get('pixelCards');
      // Wooden button at bottom-left
      const btnW = Math.floor(pTex.width / 3);
      const btnH = Math.floor(pTex.height * 0.15);
      const btnY = Math.floor(pTex.height * 0.60);
      t.add('wooden_btn', 0, 0, btnY, btnW, btnH);
    }

    // Phase 1: Player Stats & Tracking Variables
    let baseAtk = 25
    const inv = this.registry.get('inventory')
    if (inv) {
      const equipped = Object.values(inv).find(w => w.isEquipped)
      if (equipped) baseAtk = equipped.atk
    }
    
    const maxHp = this.registry.get('maxHp') || 200
    const currentHp = maxHp
    this.playerStats = { currentHp: currentHp, maxHp: maxHp, attack: baseAtk }
    this.registry.set('currentHp', maxHp)
    this.stageLevel = 1
    this.currentTurn = 'player'
    this.deathCount = this.registry.get('deathCount') || 0

    // Initialize/Reset Daily Quests data
    const today = new Date().toDateString()
    if (!this.registry.has('dailyQuests')) {
      this.registry.set('dailyQuests', [
        { id: 1, desc: 'Defeat 10 Enemies', target: 10, progress: 0, reward: 150, lastCompletedDate: '' },
        { id: 2, desc: 'Reach Stage 5', target: 5, progress: 0, reward: 150, lastCompletedDate: '' },
        { id: 3, desc: 'Defeat Stage 10 Boss', target: 1, progress: 0, reward: 200, lastCompletedDate: '' }
      ])
      this.registry.set('lastResetDate', today)
    } else {
      const lastReset = this.registry.get('lastResetDate')
      if (lastReset !== today) {
        const quests = this.registry.get('dailyQuests')
        quests.forEach(q => { q.progress = 0 })
        this.registry.set('dailyQuests', quests)
        this.registry.set('lastResetDate', today)
      }
    }

    // Set stage level 1 progress for Quest 2
    const dailyQuests = this.registry.get('dailyQuests')
    if (dailyQuests) {
      const q2 = dailyQuests.find(q => q.id === 2)
      if (q2) {
        q2.progress = Math.max(q2.progress, 1)
        this.registry.set('dailyQuests', dailyQuests)
      }
    }

    this.levelData = [
      { count: 1, hp: 40, atk: 6, imageKey: 'enemy_1' },
      { count: 1, hp: 60, atk: 8, imageKey: 'enemy2' },
      { count: 2, hp: 35, atk: 5, imageKey: 'enemy3' },
      { count: 2, hp: 50, atk: 7, imageKey: 'enemy4' },
      { count: 1, hp: 120, atk: 15, imageKey: 'miniboss' }, // Level 5 (Mini-Boss)
      { count: 3, hp: 40, atk: 6, imageKey: 'enemy5' },
      { count: 2, hp: 80, atk: 10, imageKey: 'enemy6' },
      { count: 3, hp: 60, atk: 8, imageKey: 'enemy7' },
      { count: 2, hp: 110, atk: 12, imageKey: 'enemy8' },
      { count: 3, isBoss: true, bossImageKey: 'boss', minionImageKey: 'minions' }     // Level 10 (Boss Stage)
    ]

    this.isAnimating = false
    this.selectedTarget = null
    this.enemies = []
    this.selectedCard = null
    this.draftCards = []
    this.draftObjects = []

    this.cameras.main.setBackgroundColor('#0e0e18')
    this._drawGrid()

    this.blurOverlay = this.add.graphics()
    this.blurOverlay.fillStyle(0x050510, 0.75)
    this.blurOverlay.fillRect(0, 0, width, height)
    this.blurOverlay.setAlpha(0).setDepth(50)

    this.stageLabel = this.add.text(this.CX, 22, 'STAGE 1', {
      fontFamily: '"JetBrains Mono", monospace', fontSize: '10px', color: '#444455', letterSpacing: 8,
    }).setOrigin(0.5)

    this.turnLabel = this.add.text(this.CX, 42, 'YOUR TURN', {
      fontFamily: '"JetBrains Mono", monospace', fontSize: '9px', color: '#88ccff', letterSpacing: 4,
    }).setOrigin(0.5)

    this.playerMP = 0
    this.usedFireThisTurn = false

    this._buildPlayerHUD()
    this._buildAttackButton()
    
    // Render MP Bar and Fire button conditionally
    if (this.scene.key !== 'FireMasterScene' && this.registry.get('hasUnlockedFire')) {
      this._buildFireButton()
      this._updateMPUI()
    }

    this._buildNextStageButton()
    this._buildConfirmButton()
    this._addCornerDecor()
    this._spawnEnemies()
  }

  // ── UI HELPERS ──

  _drawGrid() {
    const g = this.add.graphics(); g.lineStyle(1, 0xffffff, 0.02)
    for (let x = 0; x < this.W; x += 40) { g.moveTo(x, 0); g.lineTo(x, this.H) }
    for (let y = 0; y < this.H; y += 40) { g.moveTo(0, y); g.lineTo(this.W, y) }
    g.strokePath()
  }

  _buildPlayerHUD() {
    const hasFire = this.scene.key !== 'FireMasterScene' && this.registry.get('hasUnlockedFire')
    const y = hasFire ? this.H - 180 : this.H - 120
    this.playerHpLabel = this.add.text(this.CX, y, '', {
      fontFamily: '"JetBrains Mono", monospace', fontSize: '12px', color: '#88ccff',
    }).setOrigin(0.5)
    this.playerAtkLabel = this.add.text(this.CX, y + 18, '', {
      fontFamily: '"JetBrains Mono", monospace', fontSize: '11px', color: '#aaaacc',
    }).setOrigin(0.5)
    this._updatePlayerHUD()
  }

  _updatePlayerHUD() {
    const p = this.playerStats
    this.playerHpLabel.setText(`♥ HP: ${p.currentHp} / ${p.maxHp}`)
    this.playerAtkLabel.setText(`⚔ ATK: ${p.attack}`)
  }

  _makeButton(label, x, y, color, hoverColor, borderColor) {
    const w = 180, h = 50
    const bg = this.add.image(x, y, 'pixelCards', 'wooden_btn').setDisplaySize(w, h)
    bg.setTint(color)
    const txt = this.add.text(x, y, label, {
      fontFamily: '"Inter", sans-serif', fontSize: '16px', fontStyle: 'bold', color: '#ffffff', letterSpacing: 3,
    }).setOrigin(0.5)
    const zone = this.add.zone(x, y, w, h).setInteractive({ useHandCursor: true })
    const draw = (hovered) => {
      bg.setTint(hovered ? hoverColor : color)
      bg.setDisplaySize(hovered ? w + 8 : w, hovered ? h + 8 : h)
    }
    draw(false)
    zone.on('pointerover', () => { draw(true); txt.setScale(1.05) })
    zone.on('pointerout', () => { draw(false); txt.setScale(1) })
    return { bg, txt, zone, draw }
  }

  _buildAttackButton() {
    const x = this.CX
    const y = this.H - 50
    const w = 180, h = 50
    
    const container = this.add.container(x, y)
    
    const bgGraphics = this.add.graphics()
    const drawBg = (hovered) => {
      bgGraphics.clear()
      bgGraphics.fillStyle(hovered ? 0xcc0000 : 0x8B0000, 1)
      bgGraphics.fillRoundedRect(-w/2, -h/2, w, h, 10)
      bgGraphics.lineStyle(2, 0xffffff, 1)
      bgGraphics.strokeRoundedRect(-w/2, -h/2, w, h, 10)
    }
    drawBg(false)
    
    const icon = this.add.image(-w/2 + 35, 0, 'attack_icon')
    icon.setScale(35 / icon.height)
    
    const txt = this.add.text(-w/2 + 65, 0, 'ATTACK', {
      fontFamily: '"Inter", sans-serif', fontSize: '18px', fontStyle: 'bold', color: '#ffffff', letterSpacing: 2
    }).setOrigin(0, 0.5)
    
    const zone = this.add.zone(0, 0, w, h).setInteractive({ useHandCursor: true })
    container.add([bgGraphics, icon, txt, zone])
    
    zone.on('pointerover', () => { drawBg(true); this.tweens.add({ targets: container, scaleX: 1.05, scaleY: 1.05, duration: 100 }) })
    zone.on('pointerout', () => { drawBg(false); this.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 100 }) })
    zone.on('pointerdown', () => { if (!this.isAnimating) this._doAttack() })
    
    // Return a structured object compatible with existing _showBtn / _hideBtn logic
    this.atkBtn = {
      bg: container,
      txt: { 
        setVisible: () => {}, 
        setAlpha: (val) => container.setAlpha(val) 
      }, // Mock to prevent crashes and apply alpha to the whole button
      zone: zone, 
      draw: drawBg
    }
  }

  _buildNextStageButton() {
    const x = this.CX
    const y = this.H - 50
    const w = 420
    const h = 420
    const normalScale = 200 / w

    const container = this.add.container(x, y)

    // White background 10% smaller than the button (bgW/bgH = 378 x 378)
    const bgW = w * 0.9
    const bgH = h * 0.9
    const cornerRadius = bgW * 0.2

    const bgGraphics = this.add.graphics()
    const drawBg = (hovered) => {
      bgGraphics.clear()
      bgGraphics.fillStyle(hovered ? 0xdddddd : 0xffffff, 1)
      bgGraphics.fillRoundedRect(-bgW / 2, -bgH / 2, bgW, bgH, cornerRadius)
    }
    drawBg(false)

    const icon = this.add.image(0, 0, 'next_btn_icon')

    const zone = this.add.zone(0, 0, w, h).setInteractive({ useHandCursor: true })

    container.add([bgGraphics, icon, zone])
    container.setScale(normalScale)

    zone.on('pointerover', () => {
      drawBg(true)
      this.tweens.add({ targets: container, scaleX: normalScale * 1.05, scaleY: normalScale * 1.05, duration: 100 })
    })
    zone.on('pointerout', () => {
      drawBg(false)
      this.tweens.add({ targets: container, scaleX: normalScale, scaleY: normalScale, duration: 100 })
    })

    this.nextBtn = {
      bg: container,
      txt: {
        setVisible: () => {},
        setDepth: () => {},
        setAlpha: (val) => container.setAlpha(val)
      },
      zone: zone,
      draw: drawBg
    }

    this._hideBtn(this.nextBtn)
    this.nextBtn.zone.on('pointerdown', () => { if (!this.isAnimating) this._showDraftCards() })
  }

  _buildConfirmButton() {
    const btnImage = this.add.image(this.CX, this.H - 50, 'confirm_btn')
    const normalScale = 200 / 420
    btnImage.setScale(normalScale)

    btnImage.setInteractive({ useHandCursor: true })

    btnImage.on('pointerover', () => {
      this.tweens.add({ targets: btnImage, scaleX: normalScale * 1.05, scaleY: normalScale * 1.05, duration: 100 })
    })
    btnImage.on('pointerout', () => {
      this.tweens.add({ targets: btnImage, scaleX: normalScale, scaleY: normalScale, duration: 100 })
    })

    this.confirmBtn = {
      bg: btnImage,
      txt: {
        setVisible: () => {},
        setDepth: () => {},
        setAlpha: (val) => btnImage.setAlpha(val)
      },
      zone: btnImage,
      draw: () => {}
    }

    this._hideBtn(this.confirmBtn)
    this.confirmBtn.zone.on('pointerdown', () => { if (this.selectedCard && !this.isAnimating) this._confirmSelection() })
  }

  _showBtn(b) {
    b.bg.setVisible(true); 
    b.txt.setVisible(true); 
    b.zone.setInteractive({ useHandCursor: true }); 
    b.draw(false);
    if (b === this.atkBtn && this.fireBtnContainer) {
      this.fireBtnContainer.setVisible(true);
      this._updateFireButtonState();
    }
  }
  _hideBtn(b) {
    b.bg.setVisible(false); 
    b.txt.setVisible(false); 
    b.zone.disableInteractive();
    if (b === this.atkBtn && this.fireBtnContainer) {
      this.fireBtnContainer.setVisible(false);
    }
  }

  _buildFireButton() {
    const x = this.CX
    const y = this.H - 110
    const w = 180, h = 50

    this.fireBtnContainer = this.add.container(x, y)
    this.fireBtnBg = this.add.graphics()

    const drawBg = (hovered) => {
      this.fireBtnBg.clear()
      const baseColor = this.playerMP === 4 ? (hovered ? 0xff5500 : 0xd35400) : 0x444444
      this.fireBtnBg.fillStyle(baseColor, 1)
      this.fireBtnBg.fillRoundedRect(-w/2, -h/2, w, h, 10)
      
      const strokeColor = this.playerMP === 4 ? 0xffcc00 : 0x888888
      this.fireBtnBg.lineStyle(2, strokeColor, 1)
      this.fireBtnBg.strokeRoundedRect(-w/2, -h/2, w, h, 10)
    }
    drawBg(false)

    this.fireIcon = this.add.text(-w/2 + 35, 0, '🔥', { fontSize: '20px' }).setOrigin(0.5)
    this.fireTxt = this.add.text(-w/2 + 60, 0, 'FIRE ATTACK', {
      fontFamily: '"Inter", sans-serif', fontSize: '15px', fontStyle: 'bold', color: '#ffffff', letterSpacing: 1.5
    }).setOrigin(0, 0.5)

    this.fireZone = this.add.zone(0, 0, w, h)
    this.fireBtnContainer.add([this.fireBtnBg, this.fireIcon, this.fireTxt, this.fireZone])

    this.fireZone.on('pointerover', () => {
      if (this.playerMP === 4 && !this.isAnimating) {
        drawBg(true)
        this.tweens.add({ targets: this.fireBtnContainer, scaleX: 1.05, scaleY: 1.05, duration: 100 })
      }
    })
    this.fireZone.on('pointerout', () => {
      drawBg(false)
      this.tweens.add({ targets: this.fireBtnContainer, scaleX: 1, scaleY: 1, duration: 100 })
    })
    this.fireZone.on('pointerdown', () => {
      if (this.playerMP === 4 && !this.isAnimating) {
        this._doFireAttack()
      }
    })

    this._updateFireButtonState()
  }

  _updateFireButtonState() {
    if (!this.fireBtnContainer) return

    const w = 180, h = 50
    const isReady = this.playerMP === 4

    if (isReady) {
      this.fireBtnContainer.setAlpha(1.0)
      this.fireZone.setInteractive({ useHandCursor: true })
      
      this.fireBtnBg.clear()
      this.fireBtnBg.fillStyle(0xd35400, 1)
      this.fireBtnBg.fillRoundedRect(-w/2, -h/2, w, h, 10)
      this.fireBtnBg.lineStyle(2, 0xffcc00, 1)
      this.fireBtnBg.strokeRoundedRect(-w/2, -h/2, w, h, 10)
      
      this.fireTxt.setColor('#ffffff')
      this.fireIcon.setAlpha(1.0)
    } else {
      this.fireBtnContainer.setAlpha(0.4)
      this.fireZone.disableInteractive()
      
      this.fireBtnBg.clear()
      this.fireBtnBg.fillStyle(0x444444, 1)
      this.fireBtnBg.fillRoundedRect(-w/2, -h/2, w, h, 10)
      this.fireBtnBg.lineStyle(2, 0x888888, 1)
      this.fireBtnBg.strokeRoundedRect(-w/2, -h/2, w, h, 10)
      
      this.fireTxt.setColor('#aaaaaa')
      this.fireIcon.setAlpha(0.5)
    }
  }

  _updateMPUI() {
    if (this.scene.key === 'FireMasterScene' || !this.registry.get('hasUnlockedFire')) {
      if (this.mpBarGraphics) this.mpBarGraphics.setVisible(false);
      if (this.mpText) this.mpText.setVisible(false);
      return;
    }

    if (!this.mpBarGraphics) {
      this.mpBarGraphics = this.add.graphics();
      this.mpBarGraphics.setDepth(30);
    }
    if (!this.mpText) {
      this.mpText = this.add.text(this.W - 120, 45, '', {
        fontFamily: '"JetBrains Mono", monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#88ccff'
      }).setDepth(30);
    }

    this.mpBarGraphics.setVisible(true);
    this.mpText.setVisible(true);
    this.mpBarGraphics.clear();

    const barX = this.W - 120;
    const barY = 30;
    const barW = 80;
    const barH = 10;

    // Draw 4 segments
    const segW = 17.5;
    const gap = 3;
    for (let i = 0; i < 4; i++) {
      const segX = barX + i * (segW + gap);
      
      // Background segment
      this.mpBarGraphics.fillStyle(0x22222b, 1);
      this.mpBarGraphics.fillRoundedRect(segX, barY, segW, barH, 2);
      
      // If filled, draw cyan color
      if (i < this.playerMP) {
        this.mpBarGraphics.fillStyle(0x00ccff, 1);
        this.mpBarGraphics.fillRoundedRect(segX, barY, segW, barH, 2);
      }
      
      // Border around each segment
      this.mpBarGraphics.lineStyle(1.5, 0x444455, 1);
      this.mpBarGraphics.strokeRoundedRect(segX, barY, segW, barH, 2);
    }

    // Text
    this.mpText.setText(`MP: ${this.playerMP}/4`);
  }

  _doFireAttack() {
    if (this.currentTurn !== 'player' || !this.selectedTarget || this.isAnimating) return

    const enemy = this.selectedTarget
    if (enemy.stats.currentHp <= 0) return

    this.isAnimating = true
    this._isFireAttackActive = true

    // Disable standard Attack button zone
    this.atkBtn.txt.setAlpha(0.25)
    this.atkBtn.zone.disableInteractive()

    // Reset MP back to 0 immediately and update UI
    this.playerMP = 0
    this.usedFireThisTurn = true
    this._updateMPUI()
    this._updateFireButtonState()

    const ex = enemy.originX, ey = enemy.originY
    enemy.stats.currentHp -= 50

    // Play the fire animation!
    this._playFireAnimation(ex, ey)

    // Orange/yellow camera flash and shake
    this.cameras.main.flash(100, 255, 100, 0)
    this.cameras.main.shake(150, 0.008)

    // Red flash overlay on enemy
    const cf = this.add.graphics(); cf.fillStyle(0xff3300, 0.35); cf.fillRoundedRect(-60, -82, 120, 165, 12); cf.setPosition(ex, ey)
    this.tweens.add({ targets: cf, alpha: 0, duration: 250, ease: 'Power2', onComplete: () => cf.destroy() })

    // HP update and floating text
    const hpShow = Math.max(0, enemy.stats.currentHp)
    enemy.hpText.setText(`HP: ${hpShow}`)
    const dmg = this.add.text(ex, ey - 95, `-50`, {
      fontFamily: '"JetBrains Mono", monospace', fontSize: '36px', fontStyle: 'bold',
      color: '#ff3300', stroke: '#1a0000', strokeThickness: 5,
    }).setOrigin(0.5)

    this.tweens.add({
      targets: dmg, y: dmg.y - 40, alpha: 0, duration: 800, ease: 'Power1',
      onComplete: () => {
        dmg.destroy()
        this._isFireAttackActive = false
        this._afterPlayerAttack()
      },
    })
  }

  _addCornerDecor() {
    const d = (x, y, dx, dy) => {
      const g = this.add.graphics(); g.lineStyle(1, 0x333344, 0.4)
      g.beginPath(); g.moveTo(x, y + 18 * dy); g.lineTo(x, y); g.lineTo(x + 18 * dx, y); g.strokePath()
    }
    d(24, 50, 1, 1); d(this.W - 24, 50, -1, 1); d(24, this.H - 24, 1, -1); d(this.W - 24, this.H - 24, -1, -1)
  }

  // ── ENEMY SPAWNING ──

  _spawnEnemies() {
    // Phase 2: Spawning & Reset Logic
    this.enemies.forEach(e => e.container.destroy())
    this.enemies = []
    this.selectedTarget = null

    const stageData = this.levelData[this.stageLevel - 1]
    const count = stageData.count
    const cw = 150, ch = 205
    const gap = 15
    const totalW = count * cw + (count - 1) * gap
    const startX = this.CX - totalW / 2 + cw / 2
    const cy = this.H / 2 - 30

    for (let i = 0; i < count; i++) {
      const x = startX + i * (cw + gap)
      let eHp, eAtk, labelText

      if (stageData.isBoss) {
        if (i === 1) { // Center enemy is Boss
          eHp = 200; eAtk = 20; labelText = 'BOSS'
        } else { // Outer enemies are Minions
          eHp = 60; eAtk = 10; labelText = 'MINION'
        }
      } else {
        eHp = stageData.hp; eAtk = stageData.atk; labelText = `ENEMY ${i + 1}`
        if (this.stageLevel === 5) labelText = 'MINI-BOSS'
      }

      const stats = { currentHp: eHp, maxHp: eHp, attack: eAtk }

      const container = this.add.container(x, cy)

      // Enemy Image
      let imgKey = stageData.imageKey
      if (stageData.isBoss) {
        if (i === 1) imgKey = stageData.bossImageKey
        else imgKey = stageData.minionImageKey
      }
      const body = this.add.image(0, 0, imgKey).setScale(0.35)

      // Dynamic dimensions
      const bw = body.displayWidth
      const bh = body.displayHeight

      // Selection border (hidden)
      const selBorder = this.add.graphics()
      selBorder.lineStyle(3, 0xffffff, 1); selBorder.strokeRoundedRect(-bw / 2 - 3, -bh / 2 - 3, bw + 6, bh + 6, 14)
      selBorder.setVisible(false)

      // Label — positioned near the top/middle
      const label = this.add.text(0, -bh * 0.4, labelText, {
        fontFamily: '"Inter", sans-serif', fontSize: '12px', fontStyle: 'bold', color: '#ffffff', letterSpacing: 2,
        stroke: '#000000', strokeThickness: 3
      }).setOrigin(0.5)

      // HP text
      const hpText = this.add.text(0, bh * 0.35, `HP: ${eHp}`, {
        fontFamily: '"JetBrains Mono", monospace', fontSize: '12px', fontStyle: 'bold', color: '#ffaaaa',
        stroke: '#000000', strokeThickness: 3
      }).setOrigin(0.5)

      // ATK text
      const atkText = this.add.text(0, bh * 0.45, `ATK: ${eAtk}`, {
        fontFamily: '"JetBrains Mono", monospace', fontSize: '11px', fontStyle: 'bold', color: '#ff8888',
        stroke: '#000000', strokeThickness: 3
      }).setOrigin(0.5)

      container.add([body, selBorder, label, hpText, atkText])

      // Hit zone for targeting
      const hitZone = this.add.zone(0, 0, bw, bh).setInteractive({ useHandCursor: true })
      container.add(hitZone)

      const enemyObj = { stats, container, selBorder, hpText, label, body, hitZone, originX: x, originY: cy }

      hitZone.on('pointerdown', () => this._selectTarget(enemyObj))
      hitZone.on('pointerover', () => {
        if (this.currentTurn === 'player' && !this.isAnimating && stats.currentHp > 0) {
          this.tweens.add({ targets: container, scaleX: 1.05, scaleY: 1.05, duration: 80, ease: 'Back.easeOut' })
        }
      })
      hitZone.on('pointerout', () => {
        this.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 80 })
      })

      this.enemies.push(enemyObj)
    }
  }

  // ── TARGETING ──

  _selectTarget(enemy) {
    if (this.currentTurn !== 'player' || this.isAnimating) return
    if (enemy.stats.currentHp <= 0) return

    // Clear all highlights
    this.enemies.forEach(e => e.selBorder.setVisible(false))
    // Highlight selected
    enemy.selBorder.setVisible(true)
    this.selectedTarget = enemy
  }

  // ── PLAYER ATTACK ──

  _doAttack() {
    if (this.currentTurn !== 'player' || !this.selectedTarget || this.isAnimating) return

    const enemy = this.selectedTarget
    if (enemy.stats.currentHp <= 0) return

    this.isAnimating = true
    this.atkBtn.txt.setAlpha(0.25)
    this.atkBtn.zone.disableInteractive()

    const ex = enemy.originX, ey = enemy.originY
    enemy.stats.currentHp -= this.playerStats.attack

    // Slash
    const slash = this.add.graphics().setPosition(ex, ey)
    slash.lineStyle(4, 0xffffff, 1); slash.beginPath(); slash.moveTo(-40, 35); slash.lineTo(40, -35); slash.strokePath()
    slash.lineStyle(2, 0xffcccc, 0.6); slash.beginPath(); slash.moveTo(-35, 40); slash.lineTo(45, -30); slash.strokePath()
    slash.setScale(0.3)
    this.tweens.add({ targets: slash, scaleX: 1.6, scaleY: 1.6, alpha: 0, duration: 180, ease: 'Power2', onComplete: () => slash.destroy() })

    this.cameras.main.flash(60, 255, 255, 255, false, null, null, 0.1)

    // Shake
    this.tweens.add({
      targets: enemy.container,
      x: { value: ex + 7, duration: 35, yoyo: true, repeat: 3, ease: 'Sine.inOut' },
      duration: 280,
      onComplete: () => enemy.container.setPosition(ex, ey),
    })

    // Red flash
    const cf = this.add.graphics(); cf.fillStyle(0xff0000, 0.25); cf.fillRoundedRect(-60, -82, 120, 165, 12); cf.setPosition(ex, ey)
    this.tweens.add({ targets: cf, alpha: 0, duration: 200, ease: 'Power2', onComplete: () => cf.destroy() })

    // Damage text
    const hpShow = Math.max(0, enemy.stats.currentHp)
    enemy.hpText.setText(`HP: ${hpShow}`)
    const dmg = this.add.text(ex, ey - 95, `-${this.playerStats.attack}`, {
      fontFamily: '"JetBrains Mono", monospace', fontSize: '30px', fontStyle: 'bold',
      color: '#ff4444', stroke: '#1a0000', strokeThickness: 4,
    }).setOrigin(0.5)
    this.tweens.add({
      targets: dmg, y: dmg.y - 40, alpha: 0, duration: 800, ease: 'Power1',
      onComplete: () => { dmg.destroy(); this._afterPlayerAttack() },
    })

    // Particles
    for (let i = 0; i < 6; i++) {
      const p = this.add.graphics(); const s = Phaser.Math.Between(2, 5)
      p.fillStyle(Phaser.Math.Between(0, 1) ? 0xff6666 : 0xffaaaa, 1); p.fillRect(-s / 2, -s / 2, s, s); p.setPosition(ex, ey)
      const a = Phaser.Math.FloatBetween(0, Math.PI * 2), dist = Phaser.Math.Between(30, 80)
      this.tweens.add({ targets: p, x: ex + Math.cos(a) * dist, y: ey + Math.sin(a) * dist, alpha: 0, scaleX: 0.1, scaleY: 0.1, duration: Phaser.Math.Between(200, 450), ease: 'Power3', onComplete: () => p.destroy() })
    }
  }

  _afterPlayerAttack() {
    if (this.scene.key !== 'FireMasterScene' && this.registry.get('hasUnlockedFire')) {
      if (!this.usedFireThisTurn && this.playerMP < 4) {
        this.playerMP++
        this._updateMPUI()
        this._updateFireButtonState()
      }
    }

    const enemy = this.selectedTarget

    // Check if this enemy is dead
    if (enemy.stats.currentHp <= 0) {
      enemy.container.setVisible(false)
      const deathFx = this.add.sprite(enemy.originX, enemy.originY, 'cardripFX_sheet').setDisplaySize(120, 165)
      deathFx.play('card_rip')
      deathFx.on('animationcomplete', () => deathFx.destroy())
      
      enemy.hitZone.disableInteractive()
      enemy.selBorder.setVisible(false)
      this.selectedTarget = null

      // Quest 1 progress increment
      const dailyQuests = this.registry.get('dailyQuests')
      if (dailyQuests) {
        const q1 = dailyQuests.find(q => q.id === 1)
        if (q1 && q1.progress < q1.target) {
          q1.progress++
          this.registry.set('dailyQuests', dailyQuests)
        }
      }
    }

    // Check if ALL enemies are dead
    const allDead = this.enemies.every(e => e.stats.currentHp <= 0)
    if (allDead) {
      if (this.stageLevel === 10) {
        this._onVictory()
      } else {
        this._onAllDefeated()
      }
      return
    }

    // Still enemies alive — switch to enemy turn
    if (enemy.stats.currentHp <= 0 || enemy.stats.currentHp > 0) {
      // Deselect since we might need to re-target
      this.selectedTarget = null
      this.enemies.forEach(e => e.selBorder.setVisible(false))
    }

    this.currentTurn = 'enemy'
    this.turnLabel.setText('ENEMY TURN').setColor('#ff6666')
    this.isAnimating = true
    this.time.delayedCall(500, () => this._triggerEnemyTurn())
  }

  // ── ENEMY TURN ──

  _triggerEnemyTurn() {
    const alive = this.enemies.filter(e => e.stats.currentHp > 0)
    let delay = 0

    alive.forEach((enemy, i) => {
      this.time.delayedCall(delay, () => {
        this.playerStats.currentHp -= enemy.stats.attack
        this._updatePlayerHUD()

        // Flash player HP red
        this.playerHpLabel.setColor('#ff4444')
        this.tweens.add({
          targets: this.playerHpLabel, scaleX: 1.3, scaleY: 1.3, duration: 100, yoyo: true,
          onComplete: () => { this.playerHpLabel.setColor('#88ccff').setScale(1) },
        })

        // Show enemy attack indicator
        const atkInd = this.add.text(enemy.originX, enemy.originY + 90, `-${enemy.stats.attack}`, {
          fontFamily: '"JetBrains Mono", monospace', fontSize: '18px', fontStyle: 'bold',
          color: '#ff8844', stroke: '#000', strokeThickness: 3,
        }).setOrigin(0.5)
        this.tweens.add({ targets: atkInd, y: atkInd.y + 20, alpha: 0, duration: 600, onComplete: () => atkInd.destroy() })

        // Brief enemy lunge animation
        this.tweens.add({
          targets: enemy.container, y: enemy.originY + 12, duration: 80, yoyo: true, ease: 'Power2',
        })

        // Camera shake
        this.cameras.main.shake(120, 0.005)

        // After last enemy attacks
        if (i === alive.length - 1) {
          this.time.delayedCall(600, () => {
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
      })
      delay += 400
    })
  }

  // ── GAME OVER & REVIVE SYSTEM ──

  _handlePlayerDeath() {
    this.isAnimating = true;
    this.deathCount++;
    this.registry.set('deathCount', this.deathCount); // Persist across restarts

    // Apply red tint/blur
    this.deathOverlay = this.add.graphics()
    this.deathOverlay.fillStyle(0x330000, 0.85)
    this.deathOverlay.fillRect(0, 0, this.W, this.H)
    this.deathOverlay.setAlpha(0).setDepth(80)
    this.tweens.add({ targets: this.deathOverlay, alpha: 1, duration: 500 })

    // Hide combat UI
    this._hideBtn(this.atkBtn)
    this.playerHpLabel.setVisible(false)
    this.playerAtkLabel.setVisible(false)
    this.turnLabel.setVisible(false)

    // Game Over Text
    this.gameOverText = this.add.text(this.CX, this.H / 2 - 60, 'GAME OVER', {
      fontFamily: '"Inter", sans-serif', fontSize: '36px', fontStyle: 'bold',
      color: '#ff4444', stroke: '#000', strokeThickness: 6, letterSpacing: 8,
    }).setOrigin(0.5).setAlpha(0).setDepth(85)
    this.tweens.add({ targets: this.gameOverText, alpha: 1, duration: 600, ease: 'Power2' })

    this.time.delayedCall(800, () => {
      const restartY = this.H / 2 + 30;
      
      if (this.deathCount === 1) {
        // Show only LOBBY
        this.restartBtn = this._makeButton('🏠 LOBBY', this.CX, restartY, 0x114499, 0x2266cc, 0x4488ff)
        this.restartBtn.bg.setDepth(85); this.restartBtn.txt.setDepth(85); this.restartBtn.zone.setDepth(85)
        this._showBtn(this.restartBtn)
        
        this.restartBtn.zone.on('pointerdown', () => {
          this._giveRewardsAndReturnToLobby()
        })
      } else {
        // Show LOBBY and REVIVE side-by-side
        this.restartBtn = this._makeButton('🏠 LOBBY', this.CX - 100, restartY, 0x114499, 0x2266cc, 0x4488ff)
        this.restartBtn.bg.setDepth(85); this.restartBtn.txt.setDepth(85); this.restartBtn.zone.setDepth(85)
        this._showBtn(this.restartBtn)

        this.restartBtn.zone.on('pointerdown', () => {
          this._giveRewardsAndReturnToLobby()
        })

        this.reviveBtn = this._makeButton('⚡ REVIVE', this.CX + 100, restartY, 0x115511, 0x228822, 0x44ff44)
        this.reviveBtn.bg.setDepth(85); this.reviveBtn.txt.setDepth(85); this.reviveBtn.zone.setDepth(85)
        this._showBtn(this.reviveBtn)

        this.reviveBtn.zone.on('pointerdown', () => {
          // Revive Logic
          this.playerStats.currentHp = 50;
          this.registry.set('deathCount', 0); // Reset after using revive to prevent infinite revives
          
          // Cleanup UI
          this.deathOverlay.destroy()
          this.gameOverText.destroy()
          this.restartBtn.bg.destroy()
          this.restartBtn.txt.destroy()
          this.restartBtn.zone.destroy()
          this.reviveBtn.bg.destroy()
          this.reviveBtn.txt.destroy()
          this.reviveBtn.zone.destroy()

          // Restore Combat UI
          this.playerHpLabel.setVisible(true)
          this.playerAtkLabel.setVisible(true)
          this.turnLabel.setVisible(true)
          this._showBtn(this.atkBtn)
          this.atkBtn.txt.setAlpha(1)
          
          this._updatePlayerHUD()
          
          this.currentTurn = 'player'
          this.usedFireThisTurn = false
          this.turnLabel.setText('YOUR TURN').setColor('#88ccff')
          this.isAnimating = false
        })
      }
    })
  }

  // ── ALL ENEMIES DEFEATED / VICTORY ──

  _onAllDefeated() {
    const defText = this.add.text(this.CX, this.H / 2 - 30, 'ALL DEFEATED', {
      fontFamily: '"Inter", sans-serif', fontSize: '26px', fontStyle: 'bold',
      color: '#ff4444', stroke: '#000', strokeThickness: 4, letterSpacing: 6,
    }).setOrigin(0.5).setAlpha(0).setDepth(60)
    this.tweens.add({ targets: defText, alpha: 1, duration: 400, yoyo: true, hold: 600, onComplete: () => defText.destroy() })

    this.blurOverlay.setDepth(50)
    this.tweens.add({ targets: this.blurOverlay, alpha: 1, duration: 500, ease: 'Power2' })

    this._hideBtn(this.atkBtn)
    this.time.delayedCall(1200, () => {
      this.nextBtn.bg.setDepth(55); this.nextBtn.txt.setDepth(55); this.nextBtn.zone.setDepth(55)
      this._showBtn(this.nextBtn)
      this.isAnimating = false
    })
  }

  _onVictory() {
    this.registry.set('deathCount', 0); // Reset on full victory

    // Quest 3 progress update
    const dailyQuests = this.registry.get('dailyQuests')
    if (dailyQuests) {
      const q3 = dailyQuests.find(q => q.id === 3)
      if (q3 && q3.progress < q3.target) {
        q3.progress = 1
        this.registry.set('dailyQuests', dailyQuests)
      }
    }

    const defText = this.add.text(this.CX, this.H / 2 - 30, 'VICTORY - DUNGEON CLEARED', {
      fontFamily: '"Inter", sans-serif', fontSize: '26px', fontStyle: 'bold',
      color: '#44ff44', stroke: '#000', strokeThickness: 4, letterSpacing: 2,
    }).setOrigin(0.5).setAlpha(0).setDepth(60)
    this.tweens.add({ targets: defText, alpha: 1, duration: 400, yoyo: true, hold: 2000, onComplete: () => defText.destroy() })

    this.blurOverlay.setDepth(50)
    this.tweens.add({ targets: this.blurOverlay, alpha: 1, duration: 500, ease: 'Power2' })

    this._hideBtn(this.atkBtn)
    
    // Show LOBBY button
    this.time.delayedCall(2500, () => {
      this.lobbyBtn = this._makeButton('🏠 RETURN TO LOBBY', this.CX, this.H / 2 + 30, 0x114499, 0x2266cc, 0x4488ff)
      this.lobbyBtn.bg.setDepth(85); this.lobbyBtn.txt.setDepth(85); this.lobbyBtn.zone.setDepth(85)
      this._showBtn(this.lobbyBtn)
      this.lobbyBtn.zone.on('pointerdown', () => {
        this._giveRewardsAndReturnToLobby()
      })
    })
  }

  _giveRewardsAndReturnToLobby() {
    let stagesCleared = this.stageLevel - 1;
    if (this.playerStats.currentHp > 0 && this.stageLevel === 10) {
      stagesCleared = 10;
    }
    
    const coinsEarned = stagesCleared * 15;
    const currentCoins = this.registry.get('coins') || 0;
    this.registry.set('coins', currentCoins + coinsEarned);
    
    const highest = this.registry.get('highestLevelCleared') || 0;
    if (stagesCleared > highest) {
      this.registry.set('highestLevelCleared', stagesCleared);
    }

    this.registry.set('deathCount', 0);
    saveGameState(this);
    this.scene.start('LobbyScene');
  }

  // ── DRAFT (unchanged) ──

  _showDraftCards() {
    this.isAnimating = true
    this._hideBtn(this.nextBtn)
    const shuffled = Phaser.Utils.Array.Shuffle([...POWERUP_POOL])
    this.draftCards = shuffled.slice(0, 3)
    this.selectedCard = null
    this.draftObjects = []
    const cardW = 140, cardH = 190, gap = 16
    const totalW = cardW * 3 + gap * 2
    const startX = this.CX - totalW / 2 + cardW / 2
    const targetY = this.H / 2 - 30

    this.draftCards.forEach((data, i) => {
      const x = startX + i * (cardW + gap)
      const container = this.add.container(x, this.H + 150).setDepth(60)
      
      const bg = this.add.image(0, 0, data.img).setDisplaySize(cardW, cardH)
      
      const selBorder = this.add.graphics()
      selBorder.lineStyle(3, 0xffffff, 1); selBorder.strokeRoundedRect(-cardW / 2 - 2, -cardH / 2 - 2, cardW + 4, cardH + 4, 14)
      selBorder.setVisible(false)
      
      const nameText = this.add.text(0, -cardH / 2 + 20, data.name, {
        fontFamily: '"Inter", sans-serif', fontSize: '13px', fontStyle: 'bold', color: '#ffffff', align: 'center', wordWrap: { width: cardW - 10 },
        stroke: '#000000', strokeThickness: 3
      }).setOrigin(0.5)
      
      const descText = this.add.text(0, cardH / 2 - 20, data.desc, {
        fontFamily: '"JetBrains Mono", monospace', fontSize: '11px', color: '#88ffaa', align: 'center',
        stroke: '#000000', strokeThickness: 3
      }).setOrigin(0.5)
      
      container.add([bg, selBorder, nameText, descText])
      const hitZone = this.add.zone(0, 0, cardW, cardH).setInteractive({ useHandCursor: true })
      container.add(hitZone)
      hitZone.on('pointerover', () => { if (!this.isAnimating) this.tweens.add({ targets: container, scaleX: 1.06, scaleY: 1.06, duration: 100, ease: 'Back.easeOut' }) })
      hitZone.on('pointerout', () => { if (!this.isAnimating) this.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 100 }) })
      hitZone.on('pointerdown', () => {
        if (this.isAnimating) return
        this.draftObjects.forEach(o => o.selBorder.setVisible(false))
        selBorder.setVisible(true)
        this.selectedCard = data
        this.confirmBtn.bg.setDepth(60); this.confirmBtn.txt.setDepth(60); this.confirmBtn.zone.setDepth(60)
        this._showBtn(this.confirmBtn)
      })
      this.draftObjects.push({ container, selBorder, data })
      this.tweens.add({
        targets: container, y: targetY, duration: 500, delay: i * 100, ease: 'Back.easeOut',
        onComplete: () => { if (i === 2) this.isAnimating = false },
      })
    })
  }

  // ── CONFIRM & RESET ──

  _confirmSelection() {
    this.isAnimating = true
    this._hideBtn(this.confirmBtn)
    this._applyUpgrade(this.selectedCard)
    const fb = this.add.text(this.CX, 80, `${this.selectedCard.name} acquired!`, {
      fontFamily: '"Inter", sans-serif', fontSize: '16px', fontStyle: 'bold', color: '#88ffaa', stroke: '#000', strokeThickness: 3,
    }).setOrigin(0.5).setDepth(70).setAlpha(0)
    this.tweens.add({ targets: fb, alpha: 1, y: 65, duration: 400, yoyo: true, hold: 800, onComplete: () => fb.destroy() })
    this.draftObjects.forEach((obj, i) => {
      this.tweens.add({ targets: obj.container, y: this.H + 200, alpha: 0, duration: 400, delay: i * 80, ease: 'Power2', onComplete: () => obj.container.destroy() })
    })
    this.time.delayedCall(700, () => this._resetForNextStage())
  }

  _applyUpgrade(card) {
    const p = this.playerStats
    if (card.effect === 'stat_change') {
      p[card.stat] += card.value
      if (card.stat === 'maxHp') p.currentHp = Math.min(p.currentHp + card.value, p.maxHp)
    } else if (card.effect === 'heal') {
      p.currentHp = Math.min(p.currentHp + card.value, p.maxHp)
    }
    this._updatePlayerHUD()
  }

  _resetForNextStage() {
    this.stageLevel++
    this.stageLabel.setText(`STAGE ${this.stageLevel}`)

    // Quest 2 progress update
    const dailyQuests = this.registry.get('dailyQuests')
    if (dailyQuests) {
      const q2 = dailyQuests.find(q => q.id === 2)
      if (q2) {
        q2.progress = Math.max(q2.progress, Math.min(this.stageLevel, 5))
        this.registry.set('dailyQuests', dailyQuests)
      }
    }
    this.currentTurn = 'player'
    this.usedFireThisTurn = false
    this.turnLabel.setText('YOUR TURN').setColor('#88ccff')

    this.tweens.add({ targets: this.blurOverlay, alpha: 0, duration: 400, ease: 'Power2' })

    this._showBtn(this.atkBtn)
    this.atkBtn.txt.setAlpha(1)

    this.selectedCard = null
    this.draftCards = []
    this.draftObjects = []
    this.selectedTarget = null

    this._spawnEnemies()
    this.isAnimating = false
  }

  _playFireAnimation(x, y) {
    // 1. Central fire blast / glow background
    const blast = this.add.graphics()
    blast.fillStyle(0xff5500, 0.4)
    blast.fillCircle(0, 0, 50)
    blast.fillStyle(0xffaa00, 0.6)
    blast.fillCircle(0, 0, 30)
    blast.fillStyle(0xffff33, 0.8)
    blast.fillCircle(0, 0, 15)
    blast.setPosition(x, y)
    blast.setScale(0.1)
    blast.setDepth(48)

    this.tweens.add({
      targets: blast,
      scaleX: 2.2,
      scaleY: 2.2,
      alpha: 0,
      duration: 600,
      ease: 'Cubic.easeOut',
      onComplete: () => blast.destroy()
    })

    // 2. Emit 22 individual flame particles (red, orange, yellow, gold)
    const particleCount = 22
    const colors = [0xff2200, 0xff5500, 0xffaa00, 0xffff33, 0xffcc00]

    for (let i = 0; i < particleCount; i++) {
      const p = this.add.graphics()
      const size = Phaser.Math.Between(4, 10)
      const color = Phaser.Utils.Array.GetRandom(colors)
      
      p.fillStyle(color, 1)
      p.fillCircle(0, 0, size / 2)
      
      const startX = x + Phaser.Math.Between(-20, 20)
      const startY = y + Phaser.Math.Between(-15, 15)
      p.setPosition(startX, startY)
      p.setDepth(49)

      const targetX = startX + Phaser.Math.Between(-55, 55)
      const targetY = startY - Phaser.Math.Between(70, 140)
      const duration = Phaser.Math.Between(500, 800)

      this.tweens.add({
        targets: p,
        x: targetX,
        y: targetY,
        scaleX: 0.1,
        scaleY: 0.1,
        alpha: 0,
        duration: duration,
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy()
      })
    }
  }
}
