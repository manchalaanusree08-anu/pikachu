import React, { useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { FloodEnvironment } from './scenes/FloodEnvironment';
import { StylizedCharacter } from './components/StylizedCharacter';
import { LoraPacketPulse } from './components/LoraPacketPulse';
import { HardwareHubScene } from './components/hardware/HardwareHubScene';
import { SatelliteScene } from './scenes/SatelliteScene';
import { GroundGatewayScene } from './scenes/GroundGatewayScene';
import { RescueStationScene } from './scenes/RescueStationScene';
import { ReturnAckScene } from './scenes/ReturnAckScene';
import { RescueBoatResponse } from './components/RescueBoatResponse';
import { CameraRig } from './animations/CameraRig';
import { SmartphoneAppUI } from './components/SmartphoneAppUI';
import { HardwareInspectorPanel } from './components/HardwareInspectorPanel';
import { SatelliteInspectorPanel } from './components/SatelliteInspectorPanel';
import { RescueDashboardPanel } from './components/RescueDashboardPanel';
import { EndingSceneOverlay } from './components/EndingSceneOverlay';
import { FailureSimulatorModal } from './components/FailureSimulatorModal';
import { CinematicTopBar, CinematicBottomBar, ArchitectureDialog } from './components/CinematicHUD';
import { soundEngine } from './audio/soundEngine';

export default function App() {
  const phoneRef = useRef();

  useEffect(() => {
    const startAudio = () => {
      soundEngine.startRainAmbience();
    };
    window.addEventListener('pointerdown', startAudio, { once: true });
    window.addEventListener('keydown', startAudio, { once: true });
    return () => {
      window.removeEventListener('pointerdown', startAudio);
      window.removeEventListener('keydown', startAudio);
    };
  }, []);

  return (
    <div className="sim-shell">
      <main className="sim-canvas-wrap" aria-label="3D Disaster Communication Simulator Canvas">
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [4.4, 4.8, 8.2], fov: 44, near: 0.05, far: 180 }}
        >
          {/* Phases 1, 2 & 5 Ground World */}
          <FloodEnvironment>
            <HardwareHubScene />
          </FloodEnvironment>
          <StylizedCharacter phoneRef={phoneRef} />
          <LoraPacketPulse phoneRef={phoneRef} />
          <ReturnAckScene phoneRef={phoneRef} />
          <RescueBoatResponse />

          {/* Phase 3 Simulated LEO Space World */}
          <SatelliteScene />

          {/* Phase 4 Ground Gateway & Rescue Command Centre */}
          <GroundGatewayScene />
          <RescueStationScene />

          {/* Unified Cinematic Camera System */}
          <CameraRig phoneRef={phoneRef} />
        </Canvas>
      </main>

      <div className="sim-hud-layout">
        <CinematicTopBar />
        <div className="sim-middle-stage">
          <SmartphoneAppUI />
          <HardwareInspectorPanel />
          <SatelliteInspectorPanel />
          <RescueDashboardPanel />
          <EndingSceneOverlay />
        </div>
        <CinematicBottomBar />
      </div>

      <ArchitectureDialog />
      <FailureSimulatorModal />
    </div>
  );
}
