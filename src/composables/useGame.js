import { ref, computed, onMounted, onUnmounted } from 'vue'

export function useGame() {
  const temperature = ref(80)
  const heat = ref(50)
  const wood = ref(10)
  const food = ref(5)
  const hide = ref(0)
  const tools = ref(0)
  const satiety = ref(50)
  const cookedMeals = ref([])
  const activeMealEffect = ref(null)

  let mealIdCounter = 0
  const isDay = ref(true)
  const dayCount = ref(1)
  const isBlizzard = ref(false)
  const gameOver = ref(false)
  const gameOverReason = ref('')
  const actionLog = ref([])

  const RECIPES = [
    {
      id: 'roasted_meat',
      name: '烤肉',
      icon: '🍖',
      description: '简单烤制的肉食，恢复体温并提供饱腹感',
      ingredients: { food: 1, wood: 1 },
      tempRestore: 15,
      satietyGain: 30,
      duration: 3,
      nightResist: 0,
      heatBonus: 5
    },
    {
      id: 'hot_soup',
      name: '热汤',
      icon: '🍲',
      description: '温暖的浓汤，夜间提供额外耐寒效果',
      ingredients: { food: 2, wood: 2 },
      tempRestore: 25,
      satietyGain: 50,
      duration: 5,
      nightResist: 0.2,
      heatBonus: 10
    },
    {
      id: 'hearty_stew',
      name: '丰盛炖菜',
      icon: '🥘',
      description: '营养丰富的炖菜，大幅提升夜间生存能力',
      ingredients: { food: 3, wood: 3, hide: 1 },
      tempRestore: 40,
      satietyGain: 80,
      duration: 8,
      nightResist: 0.4,
      heatBonus: 20
    },
    {
      id: 'grilled_skewer',
      name: '烤串',
      icon: '🍢',
      description: '使用工具精心烤制，恢复效果更稳定',
      ingredients: { food: 1, wood: 1, tools: 1 },
      tempRestore: 20,
      satietyGain: 40,
      duration: 4,
      nightResist: 0.1,
      heatBonus: 8
    }
  ]

  const DAY_DURATION = 30000
  const NIGHT_DURATION = 20000
  const HEAT_CONSUMPTION_RATE = 2
  const BLIZZARD_CHANCE = 0.15

  let dayNightTimer = null
  let nightConsumptionTimer = null
  let autoSaveTimer = null
  let satietyTimer = null
  let mealEffectTimer = null

  const isNight = computed(() => !isDay.value)
  const isDanger = computed(() => temperature.value < 30)
  const canMakeFire = computed(() => wood.value >= 3)
  const canHunt = computed(() => tools.value > 0)
  const huntSuccessRate = computed(() => 0.3 + tools.value * 0.15)
  const isHungry = computed(() => satiety.value < 30)
  const isStarving = computed(() => satiety.value <= 0)
  const cookedMealsCount = computed(() => cookedMeals.value.length)
  const currentNightResist = computed(() => {
    if (activeMealEffect.value) {
      return activeMealEffect.value.nightResist
    }
    return satiety.value > 50 ? 0.1 : 0
  })

  function canCook(recipe) {
    for (const [resource, amount] of Object.entries(recipe.ingredients)) {
      if (resource === 'food' && food.value < amount) return false
      if (resource === 'wood' && wood.value < amount) return false
      if (resource === 'hide' && hide.value < amount) return false
      if (resource === 'tools' && tools.value < amount) return false
    }
    return true
  }

  function addLog(message, type = 'info') {
    const timestamp = new Date().toLocaleTimeString()
    actionLog.value.unshift({ message, type, timestamp })
    if (actionLog.value.length > 20) {
      actionLog.value.pop()
    }
  }

  function checkGameOver() {
    if (temperature.value <= 20) {
      gameOver.value = true
      gameOverReason.value = '体温过低，你在严寒中失去了意识...'
      stopTimers()
      addLog('游戏结束：体温过低！', 'danger')
    }
    if (temperature.value >= 100) {
      temperature.value = 100
    }
  }

  function consumeHeat() {
    if (gameOver.value) return
    
    let multiplier = isBlizzard.value ? 2 : 1
    if (isNight.value) {
      multiplier *= (1 - currentNightResist.value)
    }
    if (isStarving.value) {
      multiplier *= 1.5
    }
    const consumption = HEAT_CONSUMPTION_RATE * multiplier
    
    if (heat.value >= consumption) {
      heat.value -= consumption
      if (temperature.value < 80) {
        temperature.value = Math.min(80, temperature.value + 1)
      }
    } else {
      heat.value = 0
      temperature.value = Math.max(0, temperature.value - consumption)
      addLog('热量不足！体温正在下降...', 'warning')
    }
    
    checkGameOver()
  }

  function consumeSatiety() {
    if (gameOver.value) return
    
    if (satiety.value > 0) {
      satiety.value = Math.max(0, satiety.value - 1)
    }
    
    if (isStarving.value) {
      temperature.value = Math.max(0, temperature.value - 2)
      addLog('你非常饥饿！体温正在加速下降...', 'danger')
    } else if (isHungry.value) {
      addLog('你感到有些饥饿...', 'warning')
    }
    
    checkGameOver()
  }

  function cook(recipeId) {
    if (gameOver.value) return
    
    const recipe = RECIPES.find(r => r.id === recipeId)
    if (!recipe) {
      addLog('未知的食谱', 'warning')
      return false
    }
    
    if (!canCook(recipe)) {
      addLog(`材料不足，无法制作 ${recipe.name}`, 'warning')
      return false
    }
    
    for (const [resource, amount] of Object.entries(recipe.ingredients)) {
      if (resource === 'food') food.value -= amount
      if (resource === 'wood') wood.value -= amount
      if (resource === 'hide') hide.value -= amount
      if (resource === 'tools') tools.value -= amount
    }
    
    mealIdCounter++
    const meal = {
      id: `meal_${mealIdCounter}_${Date.now()}`,
      recipeId: recipe.id,
      name: recipe.name,
      icon: recipe.icon,
      tempRestore: recipe.tempRestore,
      satietyGain: recipe.satietyGain,
      heatBonus: recipe.heatBonus,
      nightResist: recipe.nightResist,
      duration: recipe.duration,
      cookedAt: Date.now()
    }
    cookedMeals.value.push(meal)
    addLog(`烹饪成功：制作了 ${recipe.icon} ${recipe.name}！`, 'success')
    return meal
  }

  function eatCookedMeal(mealId) {
    if (gameOver.value || cookedMeals.value.length < 1) {
      addLog('没有熟食可以食用！', 'warning')
      return false
    }
    
    const mealIndex = cookedMeals.value.findIndex(m => m.id === mealId)
    if (mealIndex === -1) {
      addLog('找不到该餐食', 'warning')
      return false
    }
    
    const meal = cookedMeals.value[mealIndex]
    cookedMeals.value.splice(mealIndex, 1)
    
    temperature.value = Math.min(100, temperature.value + meal.tempRestore)
    satiety.value = Math.min(100, satiety.value + meal.satietyGain)
    heat.value = Math.min(100, heat.value + meal.heatBonus)
    
    activeMealEffect.value = {
      mealId: meal.id,
      recipeId: meal.recipeId,
      name: meal.name,
      nightResist: meal.nightResist,
      remainingDuration: meal.duration
    }
    
    const effects = []
    if (meal.tempRestore > 0) effects.push(`体温+${meal.tempRestore}`)
    if (meal.satietyGain > 0) effects.push(`饱腹+${meal.satietyGain}`)
    if (meal.heatBonus > 0) effects.push(`热量+${meal.heatBonus}`)
    if (meal.nightResist > 0) effects.push(`夜间耐寒${Math.round(meal.nightResist * 100)}%`)
    
    addLog(`享用了 ${meal.icon} ${meal.name}！${effects.join('，')}`, 'success')
    return true
  }

  function startNightCycle() {
    addLog(`夜幕降临，第 ${dayCount.value} 天结束`, 'info')
    nightConsumptionTimer = setInterval(() => {
      consumeHeat()
    }, 1000)
    
    if (activeMealEffect.value) {
      addLog(`${activeMealEffect.value.name} 提供的耐寒效果正在保护你`, 'info')
    }
    
    if (Math.random() < BLIZZARD_CHANCE) {
      triggerBlizzard()
    }
  }

  function startDayCycle() {
    dayCount.value++
    addLog(`天亮了，第 ${dayCount.value} 天开始`, 'success')
    isBlizzard.value = false
    if (nightConsumptionTimer) {
      clearInterval(nightConsumptionTimer)
      nightConsumptionTimer = null
    }
  }

  function updateMealEffect() {
    if (activeMealEffect.value) {
      activeMealEffect.value.remainingDuration--
      if (activeMealEffect.value.remainingDuration <= 0) {
        addLog(`${activeMealEffect.value.name} 的效果已经消退`, 'info')
        activeMealEffect.value = null
      }
    }
  }

  function toggleDayNight() {
    isDay.value = !isDay.value
    if (isDay.value) {
      startDayCycle()
    } else {
      startNightCycle()
    }
  }

  function triggerBlizzard() {
    isBlizzard.value = true
    addLog('⚠️ 暴风雪来袭！所有消耗加倍！', 'danger')
  }

  function chopWood() {
    if (gameOver.value || isNight.value) return
    
    const multiplier = isBlizzard.value ? 2 : 1
    const tempCost = 5 * multiplier
    
    temperature.value = Math.max(0, temperature.value - tempCost)
    const woodGained = Math.floor(Math.random() * 3) + 2
    wood.value += woodGained
    
    addLog(`砍柴：获得 ${woodGained} 木头，消耗 ${tempCost} 体温`, 'action')
    
    if (Math.random() < BLIZZARD_CHANCE * 0.5) {
      triggerBlizzard()
    }
    
    checkGameOver()
  }

  function hunt() {
    if (gameOver.value || isNight.value) return
    
    const multiplier = isBlizzard.value ? 2 : 1
    const tempCost = 8 * multiplier
    
    temperature.value = Math.max(0, temperature.value - tempCost)
    
    if (Math.random() < huntSuccessRate.value) {
      const foodGained = Math.floor(Math.random() * 3) + 2
      const hideGained = Math.floor(Math.random() * 2) + 1
      food.value += foodGained
      hide.value += hideGained
      addLog(`狩猎成功：获得 ${foodGained} 食物，${hideGained} 兽皮，消耗 ${tempCost} 体温`, 'success')
    } else {
      addLog(`狩猎失败：消耗 ${tempCost} 体温，空手而归`, 'warning')
    }
    
    if (Math.random() < BLIZZARD_CHANCE * 0.5) {
      triggerBlizzard()
    }
    
    checkGameOver()
  }

  function makeTools() {
    if (gameOver.value || isNight.value) return
    if (wood.value < 2 || hide.value < 1) {
      addLog('材料不足：需要 2 木头和 1 兽皮', 'warning')
      return
    }
    
    const multiplier = isBlizzard.value ? 2 : 1
    const tempCost = 6 * multiplier
    
    wood.value -= 2
    hide.value -= 1
    tools.value += 1
    temperature.value = Math.max(0, temperature.value - tempCost)
    
    addLog(`制作工具：获得 1 工具，消耗 ${tempCost} 体温`, 'success')
    checkGameOver()
  }

  function makeFire() {
    if (gameOver.value || !canMakeFire.value) {
      addLog('木头不足：生火需要 3 木头', 'warning')
      return
    }
    
    wood.value -= 3
    const heatGained = Math.floor(Math.random() * 20) + 25
    heat.value = Math.min(100, heat.value + heatGained)
    temperature.value = Math.min(100, temperature.value + 10)
    
    addLog(`生火：获得 ${heatGained} 热量，体温上升 10`, 'success')
  }

  function eatFood() {
    if (gameOver.value || food.value < 1) {
      addLog('没有食物了！', 'warning')
      return
    }
    
    food.value -= 1
    const tempGained = Math.floor(Math.random() * 10) + 5
    temperature.value = Math.min(100, temperature.value + tempGained)
    
    addLog(`进食：体温恢复 ${tempGained}`, 'success')
  }

  function startTimers() {
    dayNightTimer = setInterval(() => {
      toggleDayNight()
    }, isDay.value ? DAY_DURATION : NIGHT_DURATION)
    
    autoSaveTimer = setInterval(() => {
      saveGame('auto')
    }, 10000)
    
    satietyTimer = setInterval(() => {
      consumeSatiety()
    }, 3000)
    
    mealEffectTimer = setInterval(() => {
      updateMealEffect()
    }, 5000)
  }

  function stopTimers() {
    if (dayNightTimer) {
      clearInterval(dayNightTimer)
      dayNightTimer = null
    }
    if (nightConsumptionTimer) {
      clearInterval(nightConsumptionTimer)
      nightConsumptionTimer = null
    }
    if (autoSaveTimer) {
      clearInterval(autoSaveTimer)
      autoSaveTimer = null
    }
    if (satietyTimer) {
      clearInterval(satietyTimer)
      satietyTimer = null
    }
    if (mealEffectTimer) {
      clearInterval(mealEffectTimer)
      mealEffectTimer = null
    }
  }

  function saveGame(slot = 'manual') {
    const gameState = {
      temperature: temperature.value,
      heat: heat.value,
      wood: wood.value,
      food: food.value,
      hide: hide.value,
      tools: tools.value,
      satiety: satiety.value,
      cookedMeals: cookedMeals.value,
      activeMealEffect: activeMealEffect.value,
      isDay: isDay.value,
      dayCount: dayCount.value,
      isBlizzard: isBlizzard.value,
      savedAt: Date.now()
    }
    localStorage.setItem(`snowSurvival_${slot}`, JSON.stringify(gameState))
    addLog(`游戏已保存到存档位：${slot === 'auto' ? '自动存档' : slot}`, 'info')
  }

  function loadGame(slot = 'auto') {
    const saved = localStorage.getItem(`snowSurvival_${slot}`)
    if (!saved) {
      addLog('没有找到存档', 'warning')
      return false
    }
    
    try {
      const gameState = JSON.parse(saved)
      temperature.value = gameState.temperature
      heat.value = gameState.heat
      wood.value = gameState.wood
      food.value = gameState.food
      hide.value = gameState.hide
      tools.value = gameState.tools
      satiety.value = gameState.satiety ?? 50
      if (Array.isArray(gameState.cookedMeals)) {
        cookedMeals.value = gameState.cookedMeals
      } else if (typeof gameState.cookedMeals === 'number' && gameState.cookedMeals > 0) {
        cookedMeals.value = []
        for (let i = 0; i < gameState.cookedMeals; i++) {
          cookedMeals.value.push({
            id: `migrated_meal_${i}_${Date.now()}_${Math.random()}`,
            recipeId: 'roasted_meat',
            name: '烤肉',
            icon: '🍖',
            tempRestore: 15,
            satietyGain: 30,
            heatBonus: 5,
            nightResist: 0,
            duration: 3,
            cookedAt: Date.now()
          })
        }
      } else {
        cookedMeals.value = []
      }
      activeMealEffect.value = gameState.activeMealEffect ?? null
      isDay.value = gameState.isDay
      dayCount.value = gameState.dayCount
      isBlizzard.value = gameState.isBlizzard
      gameOver.value = false
      gameOverReason.value = ''
      actionLog.value = []
      
      stopTimers()
      startTimers()
      
      if (!isDay.value) {
        startNightCycle()
      }
      
      addLog(`成功加载存档：${slot === 'auto' ? '自动存档' : slot}`, 'success')
      return true
    } catch (e) {
      addLog('存档损坏，无法加载', 'danger')
      return false
    }
  }

  function getSaveSlots() {
    const slots = []
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i)
      if (key.startsWith('snowSurvival_')) {
        const slotName = key.replace('snowSurvival_', '')
        try {
          const data = JSON.parse(localStorage.getItem(key))
          slots.push({
            name: slotName,
            dayCount: data.dayCount,
            savedAt: data.savedAt
          })
        } catch (e) {}
      }
    }
    return slots
  }

  function deleteSave(slot) {
    localStorage.removeItem(`snowSurvival_${slot}`)
    addLog(`已删除存档：${slot}`, 'info')
  }

  function restartGame() {
    temperature.value = 80
    heat.value = 50
    wood.value = 10
    food.value = 5
    hide.value = 0
    tools.value = 0
    satiety.value = 50
    cookedMeals.value = []
    activeMealEffect.value = null
    mealIdCounter = 0
    isDay.value = true
    dayCount.value = 1
    isBlizzard.value = false
    gameOver.value = false
    gameOverReason.value = ''
    actionLog.value = []
    
    stopTimers()
    startTimers()
    
    addLog('新游戏开始！祝你好运！', 'success')
  }

  onMounted(() => {
    startTimers()
    addLog('欢迎来到雪地生存！白天收集资源，夜晚保持温暖。', 'info')
  })

  onUnmounted(() => {
    stopTimers()
  })

  return {
    temperature,
    heat,
    wood,
    food,
    hide,
    tools,
    satiety,
    cookedMeals,
    activeMealEffect,
    RECIPES,
    isDay,
    isNight,
    dayCount,
    isBlizzard,
    gameOver,
    gameOverReason,
    actionLog,
    isDanger,
    isHungry,
    isStarving,
    cookedMealsCount,
    currentNightResist,
    canMakeFire,
    canHunt,
    huntSuccessRate,
    canCook,
    chopWood,
    hunt,
    makeTools,
    makeFire,
    eatFood,
    cook,
    eatCookedMeal,
    saveGame,
    loadGame,
    getSaveSlots,
    deleteSave,
    restartGame
  }
}
