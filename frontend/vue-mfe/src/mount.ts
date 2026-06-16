import { createApp } from 'vue'
import NotificationCenter from './NotificationCenter.vue'

export function mount(el: HTMLElement) {
  const app = createApp(NotificationCenter)
  app.mount(el)
  
  return {
    unmount() {
      app.unmount()
    }
  }
}
