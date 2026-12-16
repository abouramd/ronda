import { RondaModule } from './ronda/RondaModule.js'
import { spectator } from './ronda/spectator.js'

export const modules = [RondaModule]

export const options = [spectator.option]

export const playerColors = [
  '#e07a3f', // saffron clay
  '#5b9bd5' // Majorelle, lightened to read on green
]

export const gameName = 'MoroccanRonda'
