import { useEffect, useState, useCallback } from 'react';
import { useTransportStore } from './store/transport';
import { usePatchesStore } from './store/patches';
import { useVoicesStore } from './store/voices';
import { initAudio, stopTransport, updateVoicesLive } from './audio/engine';
import { Header } from './components/Header';
import { TransportBar } from './components/TransportBar';
import { UnitGrid } from './components/UnitGrid';

export default function App() {
  const [audioReady, setAudioReady] = useState(false);
  const isPlaying = useTransportStore((s) => s.isPlaying);
  const loadPatch = usePatchesStore((s) => s.loadPatch);

  const handleInit = useCallback(async () => {
    await initAudio();
    loadPatch(0);
    setAudioReady(true);
  }, [loadPatch]);

  useEffect(() => {
    if (!audioReady) return;

    const unsub = useVoicesStore.subscribe(() => {
      updateVoicesLive();
    });

    return () => unsub();
  }, [audioReady]);

  useEffect(() => {
    if (audioReady && !isPlaying) {
      stopTransport();
    }
  }, [isPlaying, audioReady]);

  if (!audioReady) {
    return (
      <div className="app">
        <div className="startup-screen">
          <div className="startup-logo">
            <div className="startup-icon">◈</div>
            <h1 className="startup-title">GROOVEBOX</h1>
            <p className="startup-sub">4-track step sequencer</p>
          </div>
          <button className="startup-btn" onClick={handleInit}>
            Launch
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <Header />
      <TransportBar />
      <UnitGrid />
    </div>
  );
}