const listeners = new Set()
// Bots never see the viewer, so hiding a hand only hides the game from the person watching it.
let enabled = true

/** The viewer option that shows every hand face up, or only the watcher's own. */
export const spectator = {
  get enabled () {
    return enabled
  },

  onChange (listener) {
    listeners.clear()
    listeners.add(listener)
  },

  option: {
    title: 'HANDS',
    values: {
      HIDDEN: false,
      VISIBLE: true
    },
    default: true,
    get: () => enabled,
    set: value => {
      enabled = value
      listeners.forEach(listener => listener())
    }
  }
}
