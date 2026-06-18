<template>
  <div class="resource-panel">
    <h3 class="panel-title">资源</h3>
    <div class="resources-grid">
      <div class="resource-item">
        <span class="resource-icon">🔥</span>
        <div class="resource-info">
          <span class="resource-name">热量</span>
          <div class="resource-bar-container">
            <div class="resource-bar" :style="{ width: heat + '%', background: getHeatColor() }"></div>
          </div>
          <span class="resource-value">{{ Math.round(heat) }}/100</span>
        </div>
      </div>
      <div class="resource-item" :class="{ 'low': satiety < 30, 'critical': satiety <= 0 }">
        <span class="resource-icon">🍽️</span>
        <div class="resource-info">
          <span class="resource-name">饱腹值</span>
          <div class="resource-bar-container">
            <div class="resource-bar" :style="{ width: satiety + '%', background: getSatietyColor() }"></div>
          </div>
          <span class="resource-value">{{ Math.round(satiety) }}/100</span>
        </div>
      </div>
      <div class="resource-item" v-if="cookedMeals.length > 0">
        <span class="resource-icon">🍳</span>
        <div class="resource-info">
          <span class="resource-name">熟食</span>
          <div class="meal-summary">
            <span 
              v-for="(count, icon) in mealSummary" 
              :key="icon"
              class="meal-count-tag"
            >
              {{ icon }} x{{ count }}
            </span>
          </div>
          <span class="resource-value-large">{{ cookedMeals.length }}</span>
        </div>
      </div>
      <div class="resource-item">
        <span class="resource-icon">🪵</span>
        <div class="resource-info">
          <span class="resource-name">木头</span>
          <span class="resource-value-large">{{ wood }}</span>
        </div>
      </div>
      <div class="resource-item">
        <span class="resource-icon">🍖</span>
        <div class="resource-info">
          <span class="resource-name">食物</span>
          <span class="resource-value-large">{{ food }}</span>
        </div>
      </div>
      <div class="resource-item">
        <span class="resource-icon">🦊</span>
        <div class="resource-info">
          <span class="resource-name">兽皮</span>
          <span class="resource-value-large">{{ hide }}</span>
        </div>
      </div>
      <div class="resource-item">
        <span class="resource-icon">🔪</span>
        <div class="resource-info">
          <span class="resource-name">工具</span>
          <span class="resource-value-large">{{ tools }}</span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  heat: { type: Number, default: 0 },
  satiety: { type: Number, default: 0 },
  cookedMeals: { type: Array, default: () => [] },
  wood: { type: Number, default: 0 },
  food: { type: Number, default: 0 },
  hide: { type: Number, default: 0 },
  tools: { type: Number, default: 0 }
})

const mealSummary = computed(() => {
  const summary = {}
  for (const meal of props.cookedMeals) {
    if (!summary[meal.icon]) {
      summary[meal.icon] = 0
    }
    summary[meal.icon]++
  }
  return summary
})

function getHeatColor() {
  if (props.heat > 60) return 'linear-gradient(to right, #ff6600, #ffcc00)'
  if (props.heat > 30) return 'linear-gradient(to right, #ff9933, #ffcc00)'
  return 'linear-gradient(to right, #cc3300, #ff6600)'
}

function getSatietyColor() {
  if (props.satiety > 60) return 'linear-gradient(to right, #33cc66, #66ff99)'
  if (props.satiety > 30) return 'linear-gradient(to right, #ffcc00, #ff9933)'
  return 'linear-gradient(to right, #cc3300, #ff6600)'
}
</script>

<style scoped>
.resource-panel {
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

.resources-grid {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.resource-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  background: rgba(0, 0, 0, 0.2);
  border-radius: 10px;
  transition: transform 0.2s;
}

.resource-item:hover {
  transform: translateX(5px);
  background: rgba(0, 0, 0, 0.3);
}

.resource-icon {
  font-size: 28px;
  width: 40px;
  text-align: center;
}

.resource-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.resource-name {
  color: rgba(255, 255, 255, 0.8);
  font-size: 12px;
}

.resource-bar-container {
  height: 8px;
  background: rgba(0, 0, 0, 0.3);
  border-radius: 4px;
  overflow: hidden;
}

.resource-bar {
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s ease;
}

.resource-value {
  color: white;
  font-size: 12px;
  font-weight: bold;
}

.resource-value-large {
  color: white;
  font-size: 24px;
  font-weight: bold;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.5);
}

.resource-item.low {
  border: 2px solid rgba(255, 200, 0, 0.5);
  animation: pulse-warning 2s ease-in-out infinite;
}

.resource-item.critical {
  border: 2px solid rgba(255, 50, 50, 0.6);
  animation: pulse-danger 1s ease-in-out infinite;
}

@keyframes pulse-warning {
  0%, 100% { background: rgba(0, 0, 0, 0.2); }
  50% { background: rgba(255, 200, 0, 0.15); }
}

@keyframes pulse-danger {
  0%, 100% { background: rgba(0, 0, 0, 0.2); }
  50% { background: rgba(255, 50, 50, 0.2); }
}

.meal-summary {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin: 4px 0;
}

.meal-count-tag {
  background: rgba(50, 200, 100, 0.25);
  border: 1px solid rgba(50, 200, 100, 0.4);
  padding: 2px 6px;
  border-radius: 5px;
  font-size: 11px;
  color: #aaffcc;
}
</style>
