import type { ParamSpec, UnitId } from './types'
import { VOICINGS } from './music'

const pct = (v: number) => `${Math.round(v * 100)}`

function knob(key: string, label: string, format = pct): ParamSpec {
  return { key, label, kind: 'knob', min: 0, max: 1, format }
}

function slider(key: string, label: string): ParamSpec {
  return { key, label, kind: 'slider', min: 0, max: 1, format: pct }
}

function selector(key: string, label: string, options: string[]): ParamSpec {
  return {
    key,
    label,
    kind: 'knob',
    min: 0,
    max: options.length - 1,
    options,
    format: (v) => options[Math.round(v)] ?? options[0],
  }
}

const DRUMS: ParamSpec[] = [
  knob('kickTune', 'KICK TUNE'),
  knob('kickDecay', 'KICK DECAY'),
  knob('kickPunch', 'PUNCH'),
  knob('snareTune', 'SNR TUNE'),
  knob('snareSnap', 'SNR SNAP'),
  knob('snareDecay', 'SNR DECAY'),
  knob('hatTone', 'HAT TONE'),
  knob('hatDecay', 'HAT DECAY'),
  knob('percTune', 'PERC TUNE'),
  knob('drive', 'DRIVE'),
  knob('space', 'SPACE'),
  knob('level', 'LEVEL'),
  slider('lvKick', 'BD'),
  slider('lvSnare', 'SD'),
  slider('lvClap', 'CP'),
  slider('lvHat', 'CH'),
  slider('lvOhat', 'OH'),
  slider('lvPerc', 'PC'),
]

const BASS: ParamSpec[] = [
  selector('wave', 'WAVE', ['SAW', 'SQUARE', 'PULSE']),
  knob('sub', 'SUB'),
  knob('cutoff', 'CUTOFF'),
  knob('reso', 'RESO'),
  knob('env', 'ENV AMT'),
  knob('decay', 'DECAY'),
  knob('glide', 'GLIDE'),
  knob('drive', 'DRIVE'),
  slider('level', 'LVL'),
  slider('echo', 'ECHO'),
  slider('space', 'SPC'),
]

const PADS: ParamSpec[] = [
  selector('voicing', 'VOICING', VOICINGS),
  knob('detune', 'DETUNE'),
  knob('cutoff', 'CUTOFF'),
  knob('reso', 'RESO'),
  knob('attack', 'ATTACK'),
  knob('release', 'RELEASE'),
  knob('motion', 'MOTION'),
  knob('rate', 'RATE'),
  slider('level', 'LVL'),
  slider('echo', 'ECHO'),
  slider('space', 'SPC'),
]

const LEAD: ParamSpec[] = [
  selector('wave', 'WAVE', ['SAW', 'PULSE', 'TRI', 'FM']),
  knob('tone', 'SHAPE'),
  knob('cutoff', 'CUTOFF'),
  knob('reso', 'RESO'),
  knob('env', 'ENV AMT'),
  knob('decay', 'DECAY'),
  knob('glide', 'GLIDE'),
  knob('drive', 'DRIVE'),
  slider('level', 'LVL'),
  slider('echo', 'ECHO'),
  slider('space', 'SPC'),
]

export const UNIT_PARAMS: Record<UnitId, ParamSpec[]> = {
  drums: DRUMS,
  bass: BASS,
  pads: PADS,
  lead: LEAD,
}

export const UNIT_META: Record<UnitId, { name: string; model: string; accent: string }> = {
  drums: { name: 'RHYTHM', model: 'DR-16', accent: 'amber' },
  bass: { name: 'BASS', model: 'MB-1', accent: 'green' },
  pads: { name: 'PADS', model: 'PX-4', accent: 'purple' },
  lead: { name: 'LEAD', model: 'LX-2', accent: 'blue' },
}
