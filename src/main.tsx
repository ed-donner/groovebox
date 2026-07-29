import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

import { useTransportStore } from './store/transport';
import { useSequencerStore } from './store/sequencer';
import { useVoicesStore } from './store/voices';
import { usePatchesStore } from './store/patches';

(window as unknown as Record<string, unknown>).__GROOVEBOX = {
  transport: useTransportStore,
  sequencer: useSequencerStore,
  voices: useVoicesStore,
  patches: usePatchesStore,
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);