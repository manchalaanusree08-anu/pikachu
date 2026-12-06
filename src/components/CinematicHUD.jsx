import React, { useEffect, useRef } from 'react';
import {
  RotateCcw,
  RefreshCw,
  Subtitles,
  Info,
  ArrowRight,
  Smartphone,
  AlertTriangle,
} from 'lucide-react';
import { useSimulationStore } from '../store/simulationStore';
import { SCENES, SIM_STATES } from '../simulation/stateMachine';
import { soundEngine } from '../audio/soundEngine';
import { ITantraLogo } from './ITantraLogo';

export function CinematicTopBar() {
  const currentScene = useSimulationStore((s) => s.currentScene);
  const simState = useSimulationStore((s) => s.simState);
  const jumpToScene = useSimulationStore((s) => s.jumpToScene);

  const isEmergency =
    simState === SIM_STATES.SOS_CREATED ||
    simState === SIM_STATES.LORA_TRANSMITTING ||
    simState === SIM_STATES.UNOQ_PROCESSING ||
    simState === SIM_STATES.SATELLITE_CONNECTING ||
    simState === SIM_STATES.SATELLITE_TRANSMITTING ||
    simState === SIM_STATES.RESCUE_RECEIVED ||
    simState === SIM_STATES.MESSAGE_PENDING;

  return (
    <header className="hud-topbar">
      <div className="brand-pill sim-hud-interactive">
        <ITantraLogo size={30} showWordmark showEdge />
      </div>

      <nav className="scene-stepper sim-hud-interactive" aria-label="Storyboard scenes">
        {SCENES.map((scene) => {
          const active = currentScene === scene.id;
          return (
            <button
              key={scene.id}
              type="button"
              className="scene-step-btn"
              data-active={active}
              aria-current={active ? 'step' : undefined}
              title={scene.subtitle}
              onClick={() => {
                soundEngine.startRainAmbience();
                soundEngine.playUiTap();
                jumpToScene(scene.id);
              }}
            >
              <span className="scene-step-dot" aria-hidden="true" />
              <span>{scene.title}</span>
            </button>
          );
        })}
      </nav>

      <div className="state-chip sim-hud-interactive" role="status" aria-live="polite">
        <span
          className="state-pulse"
          data-severity={isEmergency ? 'emergency' : 'normal'}
          aria-hidden="true"
        />
        <span>{simState}</span>
      </div>
    </header>
  );
}

export function CinematicBottomBar() {
  const currentScene = useSimulationStore((s) => s.currentScene);
  const phoneTakenOut = useSimulationStore((s) => s.phoneTakenOut);
  const isMuted = useSimulationStore((s) => s.isMuted);
  const narrationEnabled = useSimulationStore((s) => s.narrationEnabled);
  const captionsEnabled = useSimulationStore((s) => s.captionsEnabled);
  const caption = useSimulationStore((s) => s.caption);

  const toggleCaptions = useSimulationStore((s) => s.toggleCaptions);
  const replayCurrentScene = useSimulationStore((s) => s.replayCurrentScene);
  const restartScenario = useSimulationStore((s) => s.restartScenario);
  const inspectSmartphone = useSimulationStore((s) => s.inspectSmartphone);
  const launchToSatelliteScene = useSimulationStore((s) => s.launchToSatelliteScene);
  const setArchitectureModalOpen = useSimulationStore((s) => s.setArchitectureModalOpen);
  const setFailureLabOpen = useSimulationStore((s) => s.setFailureLabOpen);

  const toolbarRef = useRef(null);

  // Preserve internal audio & narration state sync without cluttering the visible HUD
  useEffect(() => {
    soundEngine.setMuted(isMuted);
  }, [isMuted]);

  useEffect(() => {
    if (caption?.text) {
      soundEngine.speakNarration(caption.text, narrationEnabled && !isMuted);
    }
  }, [caption?.text, narrationEnabled, isMuted]);

  useEffect(() => {
    const bar = toolbarRef.current;
    if (!bar || 'focusGroup' in HTMLElement.prototype) return;

    const items = Array.from(bar.querySelectorAll('button'));
    items.forEach((b, i) => {
      b.tabIndex = i === 0 ? 0 : -1;
    });

    const onFocusIn = (e) => {
      if (items.includes(e.target)) {
        items.forEach((b) => {
          b.tabIndex = b === e.target ? 0 : -1;
        });
      }
    };

    const onKeyDown = (e) => {
      const idx = items.indexOf(document.activeElement);
      if (idx === -1) return;
      let nextIdx = idx;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % items.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + items.length) % items.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = items.length - 1;
      else return;
      e.preventDefault();
      items[nextIdx].focus();
    };

    bar.addEventListener('focusin', onFocusIn);
    bar.addEventListener('keydown', onKeyDown);
    return () => {
      bar.removeEventListener('focusin', onFocusIn);
      bar.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  return (
    <div className="hud-bottom">
      {captionsEnabled && caption?.text && (
        <div className="caption-box" role="region" aria-label="Story captions" aria-live="polite">
          <span className="caption-speaker">{caption.speaker}</span>
          <p className="caption-text">{caption.text}</p>
        </div>
      )}

      <div
        ref={toolbarRef}
        className="controls-toolbar sim-hud-interactive"
        role="toolbar"
        aria-label="Simulation story controls"
      >
        {currentScene === 1 && phoneTakenOut && (
          <button
            type="button"
            className="hud-btn primary"
            onClick={() => {
              soundEngine.startRainAmbience();
              soundEngine.playUiTap();
              inspectSmartphone();
            }}
          >
            <Smartphone size={14} aria-hidden="true" />
            <span>Continue</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        )}

        {currentScene === 3 && (
          <button
            type="button"
            className="hud-btn primary"
            onClick={() => {
              soundEngine.playSosTransmission();
              launchToSatelliteScene();
            }}
          >
            <span>Continue</span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          className="hud-btn"
          onClick={() => {
            soundEngine.startRainAmbience();
            soundEngine.playUiTap();
            replayCurrentScene();
          }}
        >
          <RotateCcw size={14} aria-hidden="true" />
          <span>Replay Scene</span>
        </button>

        <button
          type="button"
          className="hud-btn"
          onClick={() => {
            soundEngine.startRainAmbience();
            soundEngine.playUiTap();
            restartScenario();
          }}
        >
          <RefreshCw size={14} aria-hidden="true" />
          <span>Restart Experience</span>
        </button>

        <button
          type="button"
          className="hud-btn"
          aria-pressed={captionsEnabled}
          onClick={toggleCaptions}
        >
          <Subtitles size={14} aria-hidden="true" />
          <span>Captions</span>
        </button>

        <button
          type="button"
          className="hud-btn"
          onClick={() => {
            soundEngine.playUiTap();
            setFailureLabOpen(true);
          }}
        >
          <AlertTriangle size={14} color="#ebb86c" aria-hidden="true" />
          <span>Failure Simulation</span>
        </button>

        <button
          type="button"
          className="hud-btn"
          onClick={() => {
            soundEngine.playUiTap();
            setArchitectureModalOpen(true);
          }}
        >
          <Info size={14} aria-hidden="true" />
          <span>Architecture</span>
        </button>
      </div>
    </div>
  );
}

export function ArchitectureDialog() {
  const architectureModalOpen = useSimulationStore((s) => s.architectureModalOpen);
  const setArchitectureModalOpen = useSimulationStore((s) => s.setArchitectureModalOpen);
  const dialogRef = useRef(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (architectureModalOpen && !dlg.open) {
      dlg.showModal();
    } else if (!architectureModalOpen && dlg.open) {
      dlg.close();
    }
  }, [architectureModalOpen]);

  return (
    <dialog
      ref={dialogRef}
      className="sim-dialog sim-hud-interactive"
      aria-labelledby="arch-dialog-title"
      closedby="any"
      onClose={() => setArchitectureModalOpen(false)}
    >
      <div style={{ marginBottom: 10 }}>
        <ITantraLogo size={36} showWordmark showEdge />
      </div>
      <h1 id="arch-dialog-title">Complete End-to-End Architecture</h1>
      <p>
        <strong>Communication Path:</strong> Human → Smartphone (iTantra S-NeTRA) → Local LoRa
        IN865 (SX1262) → Arduino UNO Q Edge Hub (HUB_A) → Satellite Modem → Satellite Antenna → LEO
        Satellite Network (Simulated) → Simulated Ground Gateway → Rescue Coordination Centre →
        Return Acknowledgement.
      </p>
      <ul>
        <li>
          <strong>No ESP32 / No Direct Phone-to-Satellite:</strong> The Arduino UNO Q is the sole
          central hub, SX1262 handles local IN865 LoRa only, and the separate Satellite Modem
          handles the simulated orbital link.
        </li>
        <li>
          <strong>Single Persistent Packet (IT-10025):</strong> Guarded state machine prevents
          duplicate SOS creation, premature acknowledgements, and invalid transitions across all 9
          scenes.
        </li>
      </ul>
      <form method="dialog" style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
        <button type="submit" className="hud-btn primary" autoFocus>
          Close
        </button>
      </form>
    </dialog>
  );
}
