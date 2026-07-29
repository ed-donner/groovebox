import type { UnitId } from '../types'
import { UNIT_IDS } from '../types'

export interface UnitChannel {
  /** voices connect here */
  input: GainNode
  level: GainNode
  mute: GainNode
  reverbSend: GainNode
  delaySend: GainNode
}

/** Soft saturation curve; drive 0 is close to linear, 1 is heavily folded. */
export function saturationCurve(drive: number): Float32Array<ArrayBuffer> {
  const n = 1024
  const curve = new Float32Array(n)
  const k = 1 + drive * 24
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1
    curve[i] = Math.tanh(x * k) / Math.tanh(k)
  }
  return curve
}

function noiseBuffer(ctx: AudioContext): AudioBuffer {
  const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
  const data = buf.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  return buf
}

/** Exponentially decaying stereo noise burst, used as the reverb impulse. */
function impulseResponse(ctx: AudioContext, size: number): AudioBuffer {
  const seconds = 0.6 + size * 3.4
  const len = Math.floor(ctx.sampleRate * seconds)
  const buf = ctx.createBuffer(2, len, ctx.sampleRate)
  const decay = 2.2 + size * 2.5
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch)
    for (let i = 0; i < len; i++) {
      const t = i / len
      const attack = Math.min(1, i / (ctx.sampleRate * 0.012))
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * attack
    }
  }
  return buf
}

export class Master {
  readonly ctx: AudioContext
  readonly channels: Record<UnitId, UnitChannel>
  readonly noise: AudioBuffer
  readonly out: GainNode

  private convolver: ConvolverNode
  private reverbIn: GainNode
  private delayL: DelayNode
  private delayR: DelayNode
  private feedback: GainNode
  private feedbackTone: BiquadFilterNode
  private shaper: WaveShaperNode
  private reverbSize = -1
  private drive = -1

  constructor(ctx: AudioContext) {
    this.ctx = ctx
    this.noise = noiseBuffer(ctx)

    this.out = ctx.createGain()
    this.out.gain.value = 0.8

    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -12
    comp.knee.value = 18
    comp.ratio.value = 3.5
    comp.attack.value = 0.006
    comp.release.value = 0.18

    this.shaper = ctx.createWaveShaper()
    this.shaper.curve = saturationCurve(0.12)
    this.shaper.oversample = '4x'

    const sum = ctx.createGain()
    sum.gain.value = 0.9
    sum.connect(this.shaper)
    this.shaper.connect(comp)
    comp.connect(this.out)
    this.out.connect(ctx.destination)

    // Reverb return
    this.reverbIn = ctx.createGain()
    this.convolver = ctx.createConvolver()
    const reverbDamp = ctx.createBiquadFilter()
    reverbDamp.type = 'highpass'
    reverbDamp.frequency.value = 220
    const reverbReturn = ctx.createGain()
    reverbReturn.gain.value = 0.9
    this.reverbIn.connect(this.convolver)
    this.convolver.connect(reverbDamp)
    reverbDamp.connect(reverbReturn)
    reverbReturn.connect(sum)
    this.setReverbSize(0.5)

    // Ping-pong delay return
    const delayIn = ctx.createGain()
    this.delayL = ctx.createDelay(2)
    this.delayR = ctx.createDelay(2)
    this.feedback = ctx.createGain()
    this.feedbackTone = ctx.createBiquadFilter()
    this.feedbackTone.type = 'lowpass'
    this.feedbackTone.frequency.value = 2600
    const panL = ctx.createStereoPanner()
    panL.pan.value = -0.75
    const panR = ctx.createStereoPanner()
    panR.pan.value = 0.75
    delayIn.connect(this.delayL)
    this.delayL.connect(panL)
    this.delayL.connect(this.delayR)
    this.delayR.connect(panR)
    this.delayR.connect(this.feedbackTone)
    this.feedbackTone.connect(this.feedback)
    this.feedback.connect(this.delayL)
    panL.connect(sum)
    panR.connect(sum)
    this.setDelay(0.28, 0.34, 0.5)

    this.channels = {} as Record<UnitId, UnitChannel>
    for (const id of UNIT_IDS) {
      const input = ctx.createGain()
      const level = ctx.createGain()
      const mute = ctx.createGain()
      const reverbSend = ctx.createGain()
      const delaySend = ctx.createGain()
      reverbSend.gain.value = 0
      delaySend.gain.value = 0
      input.connect(level)
      level.connect(mute)
      mute.connect(sum)
      mute.connect(reverbSend)
      mute.connect(delaySend)
      reverbSend.connect(this.reverbIn)
      delaySend.connect(delayIn)
      this.channels[id] = { input, level, mute, reverbSend, delaySend }
    }
  }

  setReverbSize(size: number) {
    const rounded = Math.round(size * 20) / 20
    if (rounded === this.reverbSize) return
    this.reverbSize = rounded
    this.convolver.buffer = impulseResponse(this.ctx, rounded)
  }

  setDelay(timeSec: number, feedback: number, tone: number) {
    const t = this.ctx.currentTime
    this.delayL.delayTime.setTargetAtTime(timeSec, t, 0.05)
    this.delayR.delayTime.setTargetAtTime(timeSec, t, 0.05)
    this.feedback.gain.setTargetAtTime(Math.min(0.85, feedback), t, 0.02)
    this.feedbackTone.frequency.setTargetAtTime(600 + tone * 6400, t, 0.02)
  }

  setMasterDrive(drive: number) {
    const rounded = Math.round(drive * 50) / 50
    if (rounded === this.drive) return
    this.drive = rounded
    this.shaper.curve = saturationCurve(rounded)
  }

  setVolume(v: number) {
    this.out.gain.setTargetAtTime(v, this.ctx.currentTime, 0.02)
  }

  setMute(id: UnitId, muted: boolean) {
    const g = this.channels[id].mute.gain
    g.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.012)
  }
}
