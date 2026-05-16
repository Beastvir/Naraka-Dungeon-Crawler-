import Phaser from 'phaser'

const WEAPONS_DB = {
  'starter': { id: 'starter', name: 'Starter Blade', atk: 25, cost: 0 },
  'broadsword': { id: 'broadsword', name: 'Trainee Broadsword', atk: 35, cost: 100 },
  'katana': { id: 'katana', name: 'Blood-Iron Katana', atk: 55, cost: 350 },
  'greatsword': { id: 'greatsword', name: 'Abyssal Greatsword', atk: 90, cost: 1000 },
}

export default class LobbyScene extends Phaser.Scene {
  constructor() { super({ key: 'LobbyScene' }) }

  preload() {
    const base = 'assets/fantasy'
    this.load.image('cardBacks_img', `${base}/cardBacks.png`)
    this.load.image('cardripFX_img', `${base}/cardripFX_spritesheet.png`)
    this.load.image('pixelCards', `${base}/pixelCardAssest.png`)
    this.load.image('shop_btn', 'assets/usable/shop.png')
    this.load.image('armoury_btn', 'assets/usable/armoury.png')
    this.load.image('quests_btn', 'assets/usable/quests.png')
    this.load.image('profile_btn', 'assets/usable/Profile.png')
    this.load.image('enter_btn', 'assets/usable/enter.png')
    this.load.image('item_broadsword', 'assets/usable/broadsword.png')
    this.load.image('item_katana', 'assets/usable/Katana.png')
    this.load.image('item_abyss', 'assets/usable/abyss.png')
    this.load.image('item_starter', 'assets/usable/Strater.png')
  }

  init() {
    // Phase 1: Global Game Data
    if (!this.registry.has('coins')) this.registry.set('coins', 150)
    if (!this.registry.has('highestLevelCleared')) this.registry.set('highestLevelCleared', 0)
    if (!this.registry.has('inventory')) {
      this.registry.set('inventory', {
        'starter': { id: 'starter', name: 'Starter Blade', atk: 25, count: 1, isEquipped: true }
      })
    }
    if (!this.registry.has('quests')) {
      this.registry.set('quests', [
        { id: 1, text: 'Clear Level 1', target: 1, progress: 0, reward: 50, completed: false }
      ])
    }
  }

  create() {
    const { width, height } = this.cameras.main
    this.W = width; this.H = height; this.CX = width / 2; this.CY = height / 2

    this.cameras.main.setBackgroundColor('#080812')
    this._drawGrid()

    if (!this.textures.exists('cardBacks_sheet')) {
      const cbTex = this.textures.get('cardBacks_img').getSourceImage()
      this.textures.addSpriteSheet('cardBacks_sheet', cbTex, { frameWidth: cbTex.width / 4, frameHeight: cbTex.height / 6 })
    }
    if (!this.textures.get('pixelCards').has('wooden_btn')) {
      const pTex = this.textures.get('pixelCards').getSourceImage();
      const t = this.textures.get('pixelCards');
      const cW = Math.floor(pTex.width / 6);
      const cH = Math.floor(pTex.height * 0.35);
      t.add('card_blue', 0, 0, 0, cW, cH);
      t.add('card_red', 0, cW, 0, cW, cH);
      t.add('card_grey', 0, cW * 2, 0, cW, cH);
      t.add('card_green', 0, cW * 3, 0, cW, cH);
      t.add('card_yellow', 0, cW * 4, 0, cW, cH);
      const btnW = Math.floor(pTex.width / 3);
      const btnH = Math.floor(pTex.height * 0.15);
      const btnY = Math.floor(pTex.height * 0.60);
      t.add('wooden_btn', 0, 0, btnY, btnW, btnH);
    }

    // Top Bar
    this.titleText = this.add.text(20, 20, 'THE GUILDHALL', {
      fontFamily: '"Inter", sans-serif', fontSize: '18px', fontStyle: 'bold', color: '#aaaaaa', letterSpacing: 4,
    })

    this.coinText = this.add.text(this.W - 20, 20, '', {
      fontFamily: '"JetBrains Mono", monospace', fontSize: '16px', color: '#ffd700', fontStyle: 'bold'
    }).setOrigin(1, 0)
    this._updateCoins()

    // Main Menu Container
    this.mainMenuContainer = this.add.container(0, 0)

    // Sub-Menu Container
    this.subMenuContainer = this.add.container(0, 0).setVisible(false)

    this._buildMainMenu()
  }

  _drawGrid() {
    const g = this.add.graphics(); g.lineStyle(1, 0xffffff, 0.02)
    for (let x = 0; x < this.W; x += 40) { g.moveTo(x, 0); g.lineTo(x, this.H) }
    for (let y = 0; y < this.H; y += 40) { g.moveTo(0, y); g.lineTo(this.W, y) }
    g.strokePath()
  }

  _updateCoins() {
    this.coinText.setText(`🪙 ${this.registry.get('coins')}`)
  }

  _flashCoins() {
    this.tweens.add({
      targets: this.coinText, scaleX: 1.2, scaleY: 1.2, duration: 100, yoyo: true,
      onComplete: () => this.coinText.setScale(1)
    })
  }

  // ── PHASE 2: MAIN MENU UI ──

  _makeImageBtn(x, y, targetHeight, imageKey, onClick) {
    const container = this.add.container(x, y)

    const bg = this.add.image(0, 0, imageKey)
    const scale = targetHeight / bg.height
    bg.setScale(scale)

    container.add(bg)

    const zone = this.add.zone(0, 0, bg.displayWidth, bg.displayHeight).setInteractive({ useHandCursor: true })
    container.add(zone)

    zone.on('pointerover', () => { bg.setTint(0xdddddd); this.tweens.add({ targets: container, scaleX: 1.05, scaleY: 1.05, duration: 100 }) })
    zone.on('pointerout', () => { bg.clearTint(); this.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 100 }) })
    zone.on('pointerdown', onClick)

    return container
  }

  _makeCard(x, y, w, h, title, subtitle, frameName, onClick) {
    const container = this.add.container(x, y)

    const bg = this.add.image(0, 0, 'pixelCards', frameName).setDisplaySize(w, h)

    const titleTxt = this.add.text(0, -10, title, {
      fontFamily: '"Inter", sans-serif', fontSize: '20px', fontStyle: 'bold', color: '#ffffff', letterSpacing: 3,
      stroke: '#000000', strokeThickness: 3,
    }).setOrigin(0.5)

    const subTxt = this.add.text(0, 20, subtitle, {
      fontFamily: '"JetBrains Mono", monospace', fontSize: '11px', color: '#ddddee',
      stroke: '#000000', strokeThickness: 2,
    }).setOrigin(0.5)

    container.add([bg, titleTxt, subTxt])

    const zone = this.add.zone(0, 0, w, h).setInteractive({ useHandCursor: true })
    container.add(zone)

    zone.on('pointerover', () => { bg.setTint(0xdddddd); this.tweens.add({ targets: container, scaleX: 1.05, scaleY: 1.05, duration: 100 }) })
    zone.on('pointerout', () => { bg.clearTint(); this.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 100 }) })
    zone.on('pointerdown', onClick)

    return container
  }

  _makeCompositeBtn(x, y, title, bgColor, iconKey, onClick) {
    const container = this.add.container(x, y)

    const w = 250, h = 80
    const bg = this.add.graphics()
    const drawBg = (hovered) => {
      bg.clear()
      bg.fillStyle(bgColor, 1)
      bg.fillRoundedRect(-w / 2, -h / 2, w, h, 16)
      bg.lineStyle(4, hovered ? 0xffffff : 0xcccccc, 1)
      bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 16)
    }
    drawBg(false)

    // Icon on the left
    const icon = this.add.image(-w / 2 + 50, 0, iconKey)
    const scale = 50 / icon.height // scale icon to 50px tall
    icon.setScale(scale)

    // Text beside the icon
    const text = this.add.text(-w / 2 + 95, 0, title, {
      fontFamily: '"Inter", sans-serif', fontSize: '22px', fontStyle: 'bold', color: '#ffffff', letterSpacing: 2,
      stroke: '#000000', strokeThickness: 4
    }).setOrigin(0, 0.5)

    container.add([bg, icon, text])

    const zone = this.add.zone(0, 0, w, h).setInteractive({ useHandCursor: true })
    container.add(zone)

    zone.on('pointerover', () => { drawBg(true); this.tweens.add({ targets: container, scaleX: 1.05, scaleY: 1.05, duration: 100 }) })
    zone.on('pointerout', () => { drawBg(false); this.tweens.add({ targets: container, scaleX: 1, scaleY: 1, duration: 100 }) })
    zone.on('pointerdown', onClick)

    return container
  }

  _buildMainMenu() {
    const topY = 180
    const midY = 280

    const c1 = this._makeCompositeBtn(this.CX - 135, topY, 'SHOP', 0x4a2a18, 'shop_btn', () => this._openSubMenu('shop'))
    const c2 = this._makeCompositeBtn(this.CX + 135, topY, 'ARMORY', 0x6a1a1a, 'armoury_btn', () => this._openSubMenu('armory'))

    const c3 = this._makeCompositeBtn(this.CX - 135, midY, 'QUESTS', 0x1a4a1a, 'quests_btn', () => this._openSubMenu('quests'))
    const c4 = this._makeCompositeBtn(this.CX + 135, midY, 'PROFILE', 0x3a4a5a, 'profile_btn', () => this._openSubMenu('profile'))

    // Enter Dungeon Button
    const enterBtn = this.add.image(this.CX, this.H - 100, 'enter_btn')
    const enterScale = 380 / enterBtn.width
    enterBtn.setScale(enterScale)
    enterBtn.setInteractive({ useHandCursor: true })

    enterBtn.on('pointerover', () => { enterBtn.setTint(0xdddddd); this.tweens.add({ targets: enterBtn, scaleX: enterScale * 1.05, scaleY: enterScale * 1.05, duration: 100 }) })
    enterBtn.on('pointerout', () => { enterBtn.clearTint(); this.tweens.add({ targets: enterBtn, scaleX: enterScale, scaleY: enterScale, duration: 100 }) })
    enterBtn.on('pointerdown', () => this._openSubMenu('loadout'))

    this.mainMenuContainer.add([c1, c2, c3, c4, enterBtn])
  }

  _openSubMenu(type) {
    this.mainMenuContainer.setVisible(false)
    this.subMenuContainer.removeAll(true)
    this.subMenuContainer.setVisible(true)

    // Common Back Button
    const backBg = this.add.graphics()
    const drawBack = (hovered) => {
      backBg.clear()
      // Inner fill
      backBg.fillStyle(hovered ? 0x3a3a4a : 0x20202a, 1)
      backBg.fillRect(10, this.H - 50, 180, 40)

      // Pixel art border
      backBg.lineStyle(2, hovered ? 0xffffff : 0x888899, 1)
      backBg.strokeRect(10, this.H - 50, 180, 40)

      // Add slightly brighter inner top/left edge for pixel art depth
      backBg.lineStyle(2, hovered ? 0x5a5a6a : 0x30303a, 1)
      backBg.lineBetween(12, this.H - 48, 188, this.H - 48) // top inner
      backBg.lineBetween(12, this.H - 48, 12, this.H - 12)  // left inner
    }
    drawBack(false)

    const backTxt = this.add.text(100, this.H - 30, '◄ BACK TO LOBBY', {
      fontFamily: '"Inter", sans-serif', fontSize: '14px', fontStyle: 'bold', color: '#ffffff'
    }).setOrigin(0.5)
    const backZone = this.add.zone(100, this.H - 30, 180, 40).setInteractive({ useHandCursor: true })

    backZone.on('pointerover', () => { drawBack(true); backTxt.setScale(1.05) })
    backZone.on('pointerout', () => { drawBack(false); backTxt.setScale(1) })
    backZone.on('pointerdown', () => {
      this.subMenuContainer.setVisible(false)
      this.mainMenuContainer.setVisible(true)
    })

    this.subMenuContainer.add([backBg, backTxt, backZone])

    if (type === 'shop') this._buildShop()
    else if (type === 'armory') this._buildArmory()
    else if (type === 'loadout') this._buildLoadout()
    else {
      // Placeholder for quests/profile
      this.subMenuContainer.add(this.add.text(this.CX, this.CY, 'COMING SOON', { fontSize: '24px', color: '#fff' }).setOrigin(0.5))
    }
  }

  // ── PHASE 3: SHOP ──

  _buildShop() {
    this.subMenuContainer.add(this.add.text(this.CX, 80, 'WEAPON SHOP', {
      fontFamily: '"Inter", sans-serif', fontSize: '24px', fontStyle: 'bold', color: '#4488ff', letterSpacing: 4
    }).setOrigin(0.5))

    const weaponsToBuy = ['broadsword', 'katana', 'greatsword']
    let startY = 160

    weaponsToBuy.forEach((id, i) => {
      const wData = WEAPONS_DB[id]
      const y = startY + i * 110

      const bg = this.add.graphics()
      bg.fillStyle(0x444444, 1)
      bg.fillRoundedRect(this.CX - 210, y - 40, 420, 80, 12)
      bg.lineStyle(2, 0xaaaaaa, 1)
      bg.strokeRoundedRect(this.CX - 210, y - 40, 420, 80, 12)

      let iconKey = 'item_broadsword'
      if (id === 'katana') iconKey = 'item_katana'
      else if (id === 'greatsword') iconKey = 'item_abyss'

      const swordImg = this.add.image(this.CX - 160, y, iconKey)
      const scale = 60 / swordImg.height
      swordImg.setScale(scale)

      const nameTxt = this.add.text(this.CX - 100, y - 15, wData.name, {
        fontFamily: '"Inter", sans-serif', fontSize: '18px', fontStyle: 'bold', color: '#ffffff'
      }).setOrigin(0, 0.5)
      const statsTxt = this.add.text(this.CX - 100, y + 15, `ATK: ${wData.atk}`, {
        fontFamily: '"JetBrains Mono", monospace', fontSize: '14px', color: '#dddddd', fontStyle: 'bold'
      }).setOrigin(0, 0.5)

      // Cost Text
      const costTxt = this.add.text(this.CX + 180, y, `${wData.cost} C`, {
        fontFamily: '"JetBrains Mono", monospace', fontSize: '18px', fontStyle: 'bold', color: '#ffd700'
      }).setOrigin(1, 0.5)

      const zone = this.add.zone(this.CX, y, 420, 80).setInteractive({ useHandCursor: true })

      zone.on('pointerdown', () => {
        let coins = this.registry.get('coins')
        if (coins >= wData.cost) {
          coins -= wData.cost
          this.registry.set('coins', coins)
          this._updateCoins()
          this._flashCoins()

          let inv = this.registry.get('inventory')
          if (inv[id]) {
            inv[id].count += 1
          } else {
            inv[id] = { id: id, name: wData.name, atk: wData.atk, count: 1, isEquipped: false }
          }
          this.registry.set('inventory', inv)

          // Feedback
          const fb = this.add.text(this.CX, y, 'PURCHASED!', { fontSize: '20px', color: '#44ff44', fontStyle: 'bold' }).setOrigin(0.5)
          this.tweens.add({ targets: fb, y: y - 30, alpha: 0, duration: 800, onComplete: () => fb.destroy() })
        } else {
          // Not enough coins
          const fb = this.add.text(this.CX, y, 'NOT ENOUGH COINS', { fontSize: '16px', color: '#ff4444', fontStyle: 'bold' }).setOrigin(0.5)
          this.tweens.add({ targets: fb, y: y - 30, alpha: 0, duration: 800, onComplete: () => fb.destroy() })
        }
      })

      this.subMenuContainer.add([bg, swordImg, nameTxt, statsTxt, costTxt, zone])
    })
  }

  // ── PHASE 4: ARMORY ──

  _buildArmory() {
    this.subMenuContainer.add(this.add.text(this.CX, 80, 'ARMORY', {
      fontFamily: '"Inter", sans-serif', fontSize: '24px', fontStyle: 'bold', color: '#ffaa44', letterSpacing: 4
    }).setOrigin(0.5))

    this._renderArmoryList()
  }

  _renderArmoryList() {
    // Clear previous armory items if re-rendering
    if (this.armoryItems) {
      this.armoryItems.forEach(item => item.destroy())
    }
    this.armoryItems = []

    const inv = this.registry.get('inventory')
    const keys = Object.keys(inv)
    let startY = 160

    keys.forEach((key, i) => {
      const item = inv[key]
      const y = startY + i * 110
      const container = this.add.container(0, 0)
      this.armoryItems.push(container)
      this.subMenuContainer.add(container)

      const bg = this.add.graphics()
      bg.fillStyle(item.isEquipped ? 0x334a33 : 0x444444, 1)
      bg.fillRoundedRect(this.CX - 240, y - 40, 480, 80, 12)
      bg.lineStyle(2, item.isEquipped ? 0x44ff44 : 0xaaaaaa, 1)
      bg.strokeRoundedRect(this.CX - 240, y - 40, 480, 80, 12)

      let iconKey = 'item_broadsword'
      if (key === 'katana') iconKey = 'item_katana'
      else if (key === 'greatsword') iconKey = 'item_abyss'
      else if (key === 'starter') iconKey = 'item_starter'

      const swordImg = this.add.image(this.CX - 190, y, iconKey)
      const scale = 60 / swordImg.height
      swordImg.setScale(scale)

      const nameTxt = this.add.text(this.CX - 140, y - 15, item.name, {
        fontFamily: '"Inter", sans-serif', fontSize: '18px', fontStyle: 'bold', color: item.isEquipped ? '#44ff44' : '#ffffff'
      }).setOrigin(0, 0.5)
      const statsTxt = this.add.text(this.CX - 140, y + 15, `ATK: ${item.atk}  |  OWNED: ${item.count}`, {
        fontFamily: '"JetBrains Mono", monospace', fontSize: '14px', color: '#dddddd', fontStyle: 'bold'
      }).setOrigin(0, 0.5)

      container.add([bg, swordImg, nameTxt, statsTxt])

      // EQUIP Button
      if (!item.isEquipped) {
        const eqBg = this.add.graphics()
        eqBg.fillStyle(0x3a5a3a, 1)
        eqBg.fillRoundedRect(this.CX + 130, y - 20, 90, 40, 6)
        eqBg.lineStyle(2, 0x66ff66, 1)
        eqBg.strokeRoundedRect(this.CX + 130, y - 20, 90, 40, 6)

        const eqTxt = this.add.text(this.CX + 175, y, 'EQUIP', { fontFamily: '"Inter", sans-serif', fontSize: '14px', fontStyle: 'bold', color: '#fff' }).setOrigin(0.5)
        const eqZone = this.add.zone(this.CX + 175, y, 90, 40).setInteractive({ useHandCursor: true })

        eqZone.on('pointerdown', () => {
          // Unequip all
          Object.values(inv).forEach(w => w.isEquipped = false)
          inv[key].isEquipped = true
          this.registry.set('inventory', inv)
          this._renderArmoryList() // refresh
        })
        container.add([eqBg, eqTxt, eqZone])
      } else {
        const eqTxt = this.add.text(this.CX + 175, y, 'EQUIPPED', { fontFamily: '"Inter", sans-serif', fontSize: '14px', fontStyle: 'bold', color: '#44ff44' }).setOrigin(0.5)
        container.add(eqTxt)
      }

      // MERGE Button
      if (item.count >= 2) {
        const mBg = this.add.graphics()
        mBg.fillStyle(0x8a3a3a, 1)
        mBg.fillRoundedRect(this.CX + 30, y - 20, 90, 40, 6)
        mBg.lineStyle(2, 0xff6666, 1)
        mBg.strokeRoundedRect(this.CX + 30, y - 20, 90, 40, 6)

        const mTxt = this.add.text(this.CX + 75, y, 'MERGE', { fontFamily: '"Inter", sans-serif', fontSize: '14px', fontStyle: 'bold', color: '#fff' }).setOrigin(0.5)
        const mZone = this.add.zone(this.CX + 75, y, 90, 40).setInteractive({ useHandCursor: true })

        mZone.on('pointerdown', () => {
          inv[key].count -= 1
          inv[key].atk += 20 // permanent upgrade
          this.registry.set('inventory', inv)

          // FX
          this.cameras.main.flash(200, 255, 200, 100)
          this._renderArmoryList() // refresh
        })
        container.add([mBg, mTxt, mZone])
      }
    })
  }

  // ── PHASE 5: LOADOUT & START ──

  _buildLoadout() {
    // Find equipped weapon
    const inv = this.registry.get('inventory')
    let equippedWeapon = Object.values(inv).find(w => w.isEquipped)
    if (!equippedWeapon) equippedWeapon = inv['starter'] // fallback

    // Main Panel Background
    const panelW = 500
    const panelH = 340
    const startY = 250 // Center Y roughly
    
    const bg = this.add.graphics()
    bg.fillStyle(0x444444, 1)
    bg.fillRoundedRect(this.CX - panelW/2, startY - panelH/2, panelW, panelH, 16)
    bg.lineStyle(2, 0xaaaaaa, 1)
    bg.strokeRoundedRect(this.CX - panelW/2, startY - panelH/2, panelW, panelH, 16)

    // Title at the top of the panel
    const titleTxt = this.add.text(this.CX, startY - panelH/2 + 30, 'LOADOUT CONFIRMATION', {
      fontFamily: '"Inter", sans-serif', fontSize: '24px', fontStyle: 'bold', color: '#ffffff', letterSpacing: 3
    }).setOrigin(0.5)

    // Dynamic Image on the Left
    let iconKey = 'item_broadsword'
    if (equippedWeapon.id === 'katana') iconKey = 'item_katana'
    else if (equippedWeapon.id === 'greatsword') iconKey = 'item_abyss'
    else if (equippedWeapon.id === 'starter') iconKey = 'item_starter'

    const swordImg = this.add.image(this.CX - 120, startY + 10, iconKey)
    const scale = 160 / swordImg.height // Scale it large enough to look good
    swordImg.setScale(scale)

    // Text Positioning on the Right
    const textX = this.CX + 20
    const txtConfig = { fontFamily: '"JetBrains Mono", monospace', fontSize: '16px', color: '#dddddd' }
    const valConfig = { fontFamily: '"JetBrains Mono", monospace', fontSize: '18px', fontStyle: 'bold', color: '#ffaaaa' }
    
    const t1 = this.add.text(textX, startY - 50, 'Current Blade:', txtConfig).setOrigin(0, 0.5)
    const v1 = this.add.text(textX, startY - 25, `Name: ${equippedWeapon.name}`, valConfig).setOrigin(0, 0.5)
    const v2 = this.add.text(textX, startY + 5, `ATK: ${equippedWeapon.atk}`, valConfig).setOrigin(0, 0.5)
    const v3 = this.add.text(textX, startY + 35, `Max HP: 200`, valConfig).setOrigin(0, 0.5)
    const v4 = this.add.text(textX, startY + 65, `Current HP: 200`, valConfig).setOrigin(0, 0.5)

    // START RUN Button at bottom center of panel
    const startBg = this.add.graphics()
    const drawStart = (hovered) => {
      startBg.clear()
      startBg.fillStyle(hovered ? 0xcc3333 : 0xaa2222, 1)
      startBg.fillRoundedRect(this.CX - 100, startY + panelH/2 - 65, 200, 50, 8)
      startBg.lineStyle(2, 0xffffff, 1)
      startBg.strokeRoundedRect(this.CX - 100, startY + panelH/2 - 65, 200, 50, 8)
    }
    drawStart(false)

    const startTxt = this.add.text(this.CX, startY + panelH/2 - 40, 'START RUN', { fontFamily: '"Inter", sans-serif', fontSize: '20px', fontStyle: 'bold', color: '#ffffff', letterSpacing: 2 }).setOrigin(0.5)
    const startZone = this.add.zone(this.CX, startY + panelH/2 - 40, 200, 50).setInteractive({ useHandCursor: true })

    startZone.on('pointerover', () => { drawStart(true); this.tweens.add({ targets: startTxt, scaleX: 1.05, scaleY: 1.05, duration: 100 }) })
    startZone.on('pointerout', () => { drawStart(false); this.tweens.add({ targets: startTxt, scaleX: 1, scaleY: 1, duration: 100 }) })
    startZone.on('pointerdown', () => {
      this.scene.start('CombatAnimationScene')
    })

    this.subMenuContainer.add([bg, titleTxt, swordImg, t1, v1, v2, v3, v4, startBg, startTxt, startZone])
  }
}
