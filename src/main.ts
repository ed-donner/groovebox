// App bootstrap: engine, transport, board, patch load, fit-to-window scaling.

import './style.css';
import '@fontsource/orbitron/700.css';
import '@fontsource/orbitron/900.css';
import '@fontsource/share-tech-mono';
import { Engine } from './audio/engine';
import { Voices } from './audio/voices';
import { Transport } from './transport';
import { Board } from './ui/board';
import { state } from './state';

const rig = document.getElementById('rig')!;

const eng = new Engine();
const voices = new Voices(eng);
const transport = new Transport(eng, voices);
const board = new Board(rig, eng, voices, transport);

// default mixer levels -> engine
eng.setMasterLevel(state.mixer.master);
eng.setUnitLevel('drums', state.mixer.drums);
eng.setUnitLevel('bass', state.mixer.bass);
eng.setUnitLevel('pads', state.mixer.pads);
eng.setUnitLevel('lead', state.mixer.lead);
// fixed ambience sends for drums; bass stays dry
eng.setReverbSend('drums', 0.22);

// open with patch 1 loaded — first press of PLAY makes music
board.loadPatch(0);

// ---- fit the 1680x945 rig into any window --------------------------------
const DESIGN_W = 1680;
const DESIGN_H = 945;
function fit(): void {
  const s = Math.min(window.innerWidth / DESIGN_W, window.innerHeight / DESIGN_H);
  rig.style.transform = `translate(-50%, -50%) scale(${s})`;
}
window.addEventListener('resize', fit);
fit();

// test hooks
(window as unknown as Record<string, unknown>).__groove = { state, eng, transport, board };
