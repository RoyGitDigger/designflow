export function mount(el: HTMLElement) {
  el.innerHTML = '<div data-testid="mock-notification-center">Mock Notifications</div>'
  return {
    unmount: () => {
      el.innerHTML = ''
    }
  }
}
