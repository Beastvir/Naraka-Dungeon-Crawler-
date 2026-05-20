/**
 * Data Persistence Manager for Aether Crawler
 * Handles browser localStorage saving and loading.
 */

export function saveGameState(scene) {
  if (!scene || !scene.registry) return

  // Sync current scene's playerStats (if active in combat) to the registry first
  if (scene.playerStats) {
    scene.registry.set('maxHp', scene.playerStats.maxHp)
    scene.registry.set('currentHp', scene.playerStats.currentHp)
  }

  const coins = scene.registry.get('coins') || 0
  const maxHp = scene.registry.get('maxHp') || 200
  const currentHp = scene.registry.get('currentHp') || 200
  const inventory = scene.registry.get('inventory') || {}
  const activeWeaponKey = Object.keys(inventory).find(k => inventory[k].isEquipped) || 'starter'
  const dailyQuests = scene.registry.get('dailyQuests') || []
  const lastResetDate = scene.registry.get('lastResetDate') || ''
  const highestLevelCleared = scene.registry.get('highestLevelCleared') || 0
  const quests = scene.registry.get('quests') || []
  const hasUnlockedFire = scene.registry.get('hasUnlockedFire') || false

  const data = {
    coins,
    maxHp,
    currentHp,
    activeWeaponKey,
    inventory,
    dailyQuests,
    lastResetDate,
    highestLevelCleared,
    quests,
    hasUnlockedFire
  }

  localStorage.setItem('aether_crawler_save', JSON.stringify(data))
}

export function loadGameState(scene) {
  if (!scene || !scene.registry) return false

  const raw = localStorage.getItem('aether_crawler_save')
  if (raw) {
    try {
      const data = JSON.parse(raw)
      
      scene.registry.set('coins', data.coins !== undefined ? data.coins : 150)
      scene.registry.set('maxHp', data.maxHp !== undefined ? data.maxHp : 200)
      scene.registry.set('currentHp', data.currentHp !== undefined ? data.currentHp : 200)
      scene.registry.set('inventory', data.inventory || {
        'starter': { id: 'starter', name: 'Starter Blade', atk: 25, count: 1, isEquipped: true }
      })
      scene.registry.set('dailyQuests', data.dailyQuests || [])
      scene.registry.set('lastResetDate', data.lastResetDate || '')
      scene.registry.set('highestLevelCleared', data.highestLevelCleared || 0)
      scene.registry.set('quests', data.quests || [])
      scene.registry.set('hasUnlockedFire', data.hasUnlockedFire !== undefined ? data.hasUnlockedFire : false)
      
      return true
    } catch (e) {
      console.error("Failed to parse game save state from localStorage:", e)
    }
  }

  // Graceful fallback to default starter setup
  scene.registry.set('coins', 0)
  scene.registry.set('maxHp', 200)
  scene.registry.set('currentHp', 200)
  scene.registry.set('inventory', {
    'starter': { id: 'starter', name: 'Starter Blade', atk: 25, count: 1, isEquipped: true }
  })
  scene.registry.set('hasUnlockedFire', false)
  
  const today = new Date().toDateString()
  scene.registry.set('dailyQuests', [
    { id: 1, desc: 'Defeat 10 Enemies', target: 10, progress: 0, reward: 150, lastCompletedDate: '' },
    { id: 2, desc: 'Reach Stage 5', target: 5, progress: 0, reward: 150, lastCompletedDate: '' },
    { id: 3, desc: 'Defeat Stage 10 Boss', target: 1, progress: 0, reward: 200, lastCompletedDate: '' }
  ])
  scene.registry.set('lastResetDate', today)
  scene.registry.set('highestLevelCleared', 0)
  scene.registry.set('quests', [
    { id: 1, text: 'Clear Level 1', target: 1, progress: 0, reward: 50, completed: false }
  ])

  return false
}
