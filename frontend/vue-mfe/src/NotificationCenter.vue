<template>
  <div class="relative">
    <button
      @click="isOpen = !isOpen"
      class="p-2 hover:bg-slate-100 rounded-lg transition-colors"
    >
      <Bell :size="24" />
      <span
        v-if="unreadCount > 0"
        class="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center"
      >
        {{ unreadCount }}
      </span>
    </button>

    <div
      v-if="isOpen"
      class="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-slate-200 z-50"
    >
      <div class="p-4 border-b border-slate-200">
        <h3 class="font-semibold text-slate-900">Notifications</h3>
      </div>
      <div class="max-h-96 overflow-y-auto">
        <div
          v-for="notification in notifications"
          :key="notification.id"
          @click="markAsRead(notification.id)"
          :class="[
            'p-4 border-b border-slate-100 cursor-pointer hover:bg-slate-50 transition-colors',
            !notification.read ? 'bg-blue-50' : ''
          ]"
        >
          <p class="text-sm text-slate-700">{{ notification.message }}</p>
          <p class="text-xs text-slate-400 mt-1">{{ formatTime(notification.createdAt) }}</p>
        </div>
        <div v-if="notifications.length === 0" class="p-4 text-center text-slate-500">
          No notifications
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'

interface Notification {
  id: string
  message: string
  read: boolean
  createdAt: string
}

const isOpen = ref(false)
const notifications = ref<Notification[]>([])
let ws: WebSocket | null = null

const unreadCount = computed(() => notifications.value.filter(n => !n.read).length)

const fetchNotifications = async () => {
  try {
    const res = await fetch('http://localhost:3000/notifications')
    if (res.ok) {
      notifications.value = await res.json()
    }
  } catch (error) {
    console.error('Failed to fetch notifications:', error)
  }
}

const markAsRead = async (id: string) => {
  const notification = notifications.value.find(n => n.id === id)
  if (notification && !notification.read) {
    notification.read = true
    try {
      await fetch(`http://localhost:3000/notifications/${id}/read`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' }
      })
    } catch (error) {
      console.error('Failed to mark notification as read:', error)
    }
  }
}

const connectWebSocket = () => {
  ws = new WebSocket('ws://localhost:3000')

  ws.onmessage = (event) => {
    try {
      const payload = JSON.parse(event.data)
      if (payload.type === 'notification') {
        notifications.value.unshift(payload.data)
      }
    } catch (err) {
      console.error('Error parsing WS message:', err)
    }
  }

  ws.onclose = () => {
    console.log('WS connection closed. Reconnecting in 5s...')
    setTimeout(connectWebSocket, 5000)
  }

  ws.onerror = (err) => {
    console.error('WS error:', err)
    ws?.close()
  }
}

onMounted(() => {
  fetchNotifications()
  connectWebSocket()
})

onUnmounted(() => {
  if (ws) {
    ws.close()
  }
})

const formatTime = (dateString: string) => {
  const date = new Date(dateString)
  const now = new Date()
  const diff = now.getTime() - date.getTime()
  const hours = Math.floor(diff / 3600000)
  
  if (hours < 1) return 'Just now'
  if (hours < 24) return `${hours}h ago`
  return date.toLocaleDateString()
}
</script>

<script lang="ts">
import { Bell } from 'lucide-vue-next'

export default {
  components: {
    Bell,
  },
}
</script>
