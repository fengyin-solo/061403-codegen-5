<template>
  <div class="cooking-station">
    <h3 class="panel-title">🍳 烹饪台</h3>
    
    <div class="cooking-info">
      <div class="info-row">
        <span class="info-label">已烹饪:</span>
        <span class="info-value">{{ cookedMeals }} 份</span>
      </div>
      <div v-if="activeMealEffect" class="active-effect">
        <span class="effect-icon">✨</span>
        <span class="effect-text">{{ activeMealEffect.name }} (剩余 {{ activeMealEffect.remainingDuration }} 周期)</span>
      </div>
    </div>

    <div class="recipes-section">
      <h4 class="section-title">食谱</h4>
      <div class="recipes-list">
        <div 
          v-for="recipe in recipes" 
          :key="recipe.id" 
          class="recipe-card"
          :class="{ disabled: !canCook(recipe) }"
        >
          <div class="recipe-header">
            <span class="recipe-icon">{{ recipe.icon }}</span>
            <span class="recipe-name">{{ recipe.name }}</span>
          </div>
          <p class="recipe-desc">{{ recipe.description }}</p>
          
          <div class="recipe-ingredients">
            <span class="ingredients-label">材料:</span>
            <span 
              v-for="(amount, resource) in recipe.ingredients" 
              :key="resource" 
              class="ingredient-tag"
              :class="{ insufficient: getResourceAmount(resource) < amount }"
            >
              {{ getResourceIcon(resource) }} {{ amount }}
            </span>
          </div>
          
          <div class="recipe-effects">
            <span v-if="recipe.tempRestore > 0" class="effect-tag temp">体温+{{ recipe.tempRestore }}</span>
            <span v-if="recipe.satietyGain > 0" class="effect-tag satiety">饱腹+{{ recipe.satietyGain }}</span>
            <span v-if="recipe.heatBonus > 0" class="effect-tag heat">热量+{{ recipe.heatBonus }}</span>
            <span v-if="recipe.nightResist > 0" class="effect-tag resist">耐寒{{ Math.round(recipe.nightResist * 100) }}%</span>
            <span class="effect-tag duration">持续{{ recipe.duration }}周期</span>
          </div>
          
          <div class="recipe-actions">
            <button 
              class="cook-btn"
              :disabled="!canCook(recipe) || gameOver"
              @click="$emit('cook', recipe.id)"
            >
              烹饪
            </button>
            <button 
              class="eat-btn"
              :disabled="cookedMeals < 1 || gameOver"
              @click="$emit('eat', recipe.id)"
            >
              食用
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
const props = defineProps({
  recipes: { type: Array, default: () => [] },
  cookedMeals: { type: Number, default: 0 },
  activeMealEffect: { type: Object, default: null },
  gameOver: { type: Boolean, default: false },
  food: { type: Number, default: 0 },
  wood: { type: Number, default: 0 },
  hide: { type: Number, default: 0 },
  tools: { type: Number, default: 0 }
})

const emit = defineEmits(['cook', 'eat'])

function canCook(recipe) {
  for (const [resource, amount] of Object.entries(recipe.ingredients)) {
    if (getResourceAmount(resource) < amount) return false
  }
  return true
}

function getResourceAmount(resource) {
  switch (resource) {
    case 'food': return props.food
    case 'wood': return props.wood
    case 'hide': return props.hide
    case 'tools': return props.tools
    default: return 0
  }
}

function getResourceIcon(resource) {
  switch (resource) {
    case 'food': return '🍖'
    case 'wood': return '🪵'
    case 'hide': return '🦊'
    case 'tools': return '🔪'
    default: return '❓'
  }
}
</script>

<style scoped>
.cooking-station {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 15px;
  padding: 20px;
  backdrop-filter: blur(10px);
  border: 2px solid rgba(255, 255, 255, 0.2);
}

.panel-title {
  color: white;
  font-size: 18px;
  margin-bottom: 15px;
  text-align: center;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
}

.cooking-info {
  background: rgba(0, 0, 0, 0.2);
  border-radius: 10px;
  padding: 12px;
  margin-bottom: 15px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.info-row:last-child {
  margin-bottom: 0;
}

.info-label {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
}

.info-value {
  color: white;
  font-weight: bold;
  font-size: 16px;
}

.active-effect {
  display: flex;
  align-items: center;
  gap: 8px;
  background: rgba(255, 200, 100, 0.2);
  border: 1px solid rgba(255, 200, 100, 0.4);
  border-radius: 8px;
  padding: 8px 12px;
  margin-top: 8px;
}

.effect-icon {
  font-size: 18px;
}

.effect-text {
  color: #ffd700;
  font-size: 13px;
  font-weight: 500;
}

.section-title {
  color: rgba(255, 255, 255, 0.9);
  font-size: 15px;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.2);
}

.recipes-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 500px;
  overflow-y: auto;
  padding-right: 5px;
}

.recipes-list::-webkit-scrollbar {
  width: 6px;
}

.recipes-list::-webkit-scrollbar-track {
  background: rgba(0, 0, 0, 0.1);
  border-radius: 3px;
}

.recipes-list::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.3);
  border-radius: 3px;
}

.recipe-card {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.15), rgba(255, 255, 255, 0.05));
  border: 2px solid rgba(255, 255, 255, 0.2);
  border-radius: 12px;
  padding: 15px;
  transition: all 0.3s ease;
}

.recipe-card:hover:not(.disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 25px rgba(0, 0, 0, 0.3);
  border-color: rgba(255, 200, 100, 0.5);
}

.recipe-card.disabled {
  opacity: 0.5;
  filter: grayscale(0.3);
}

.recipe-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
}

.recipe-icon {
  font-size: 28px;
}

.recipe-name {
  color: white;
  font-size: 16px;
  font-weight: bold;
}

.recipe-desc {
  color: rgba(255, 255, 255, 0.7);
  font-size: 12px;
  margin-bottom: 12px;
  line-height: 1.4;
}

.recipe-ingredients {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
}

.ingredients-label {
  color: rgba(255, 255, 255, 0.6);
  font-size: 12px;
  margin-right: 4px;
}

.ingredient-tag {
  background: rgba(255, 255, 255, 0.15);
  padding: 4px 8px;
  border-radius: 6px;
  font-size: 11px;
  color: white;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.ingredient-tag.insufficient {
  background: rgba(255, 100, 100, 0.2);
  border-color: rgba(255, 100, 100, 0.4);
  color: #ff9999;
}

.recipe-effects {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  margin-bottom: 12px;
}

.effect-tag {
  padding: 3px 8px;
  border-radius: 5px;
  font-size: 10px;
  font-weight: 500;
}

.effect-tag.temp {
  background: rgba(255, 100, 100, 0.3);
  color: #ff9999;
  border: 1px solid rgba(255, 100, 100, 0.4);
}

.effect-tag.satiety {
  background: rgba(100, 255, 100, 0.3);
  color: #99ff99;
  border: 1px solid rgba(100, 255, 100, 0.4);
}

.effect-tag.heat {
  background: rgba(255, 150, 50, 0.3);
  color: #ffcc99;
  border: 1px solid rgba(255, 150, 50, 0.4);
}

.effect-tag.resist {
  background: rgba(100, 200, 255, 0.3);
  color: #99ddff;
  border: 1px solid rgba(100, 200, 255, 0.4);
}

.effect-tag.duration {
  background: rgba(200, 100, 255, 0.3);
  color: #dd99ff;
  border: 1px solid rgba(200, 100, 255, 0.4);
}

.recipe-actions {
  display: flex;
  gap: 10px;
}

.cook-btn,
.eat-btn {
  flex: 1;
  padding: 8px 12px;
  border: none;
  border-radius: 8px;
  font-size: 13px;
  font-weight: bold;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: inherit;
}

.cook-btn {
  background: linear-gradient(135deg, #ff9933, #ff6600);
  color: white;
  border: 2px solid rgba(255, 150, 50, 0.5);
}

.cook-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(255, 150, 50, 0.4);
}

.cook-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.eat-btn {
  background: linear-gradient(135deg, #33cc66, #009933);
  color: white;
  border: 2px solid rgba(50, 200, 100, 0.5);
}

.eat-btn:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 4px 15px rgba(50, 200, 100, 0.4);
}

.eat-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
