import React, { useState } from 'react';
import { Satellite, AlertTriangle, RefreshCw, Eye, EyeOff } from 'lucide-react';
import { useSimulationStore } from '../store/simulationStore';
import { SIMULATED_SATELLITES, SIM_STATES } from '../simulation/stateMachine';
import { soundEngine } from '../audio/soundEngine';

export function SatelliteInspectorPanel() {
  const currentScene = useSimulationStore((s) => s.currentScene);
  const selectedSatelliteId = useSimulationStore((s) => s.selectedSatelliteId);
  const satelliteLinkAvailable = useSimulationStore((s) => s.satelliteLinkAvailable);
  const satPacketProgress = useSimulationStore((s) => s.satPacketProgress);
  const scene4Time = useSimulationStore((s) => s.scene4Time);
  const simState = useSimulationStore((s) => s.simState);
  const activePacket = useSimulationStore((s) => s.activePacket);

  const selectSatellite = useSimulationStore((s) => s.selectSatellite);
  const simulateSatelliteFailure = useSimulationStore((s) => s.simulateSatelliteFailure);
  const restoreSatelliteLink = useSimulationStore((s) => s.restoreSatelliteLink);
  const [compactHidden, setCompactHidden] = useState(false);

  if (currentScene !== 4) return null;

  const sat =
    SIMULATED_SATELLITES.find((s) => s.id === selectedSatelliteId) ||
    SIMULATED_SATELLITES.find((s) => s.primary);

  const simLat = (18.4 + Math.sin(scene4Time * 0.35) * 14.2).toFixed(2);
  const simLon = (72.8 + scene4Time * 1.4).toFixed(2);

  return (
    <div className="hw-stage-wrap">
      <button
        type="button"
        className="hud-btn hw-mobile-toggle sim-hud-interactive"
        onClick={() => setCompactHidden((v) => !v)}
      >
        {compactHidden ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
        <span>{compactHidden ? 'Show Satellite Panel' : 'Focus 3D Orbit'}</span>
      </button>

      {!compactHidden && (
        <div className="hw-panels-row">
          {/* Left: Simulated Satellite Telemetry & Constellation Selector */}
          <aside className="hw-panel hw-panel-left sim-hud-interactive" aria-label="Simulated LEO Satellite Info">
            <div className="hw-panel-header">
              <span className="hw-badge">SIMULATED LEO NETWORK</span>
              <span
                style={{
                  fontSize: '0.66rem',
                  fontWeight: 700,
                  color: satelliteLinkAvailable ? '#34d399' : '#f87171',
                }}
              >
                {satelliteLinkAvailable ? 'LINK ACTIVE (SIM)' : 'LINK LOST (SIM)'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
              <div className="hw-icon-box" aria-hidden="true">
                <Satellite size={17} color="#56ccf2" />
              </div>
              <div>
                <h2 style={{ margin: 0, fontSize: '0.9rem', fontWeight: 700 }}>{sat.id}</h2>
                <p style={{ margin: 0, fontSize: '0.68rem', color: '#94a3b8' }}>
                  Illustrative LEO Constellation · Simulated Telemetry
                </p>
              </div>
            </div>

            <div className="hw-telemetry-grid">
              <div>
                <span>Message ID</span>
                <strong>{activePacket?.messageId || 'IT-10025'}</strong>
              </div>
              <div>
                <span>Altitude (Sim)</span>
                <strong>{sat.altitudeKm} km LEO</strong>
              </div>
              <div>
                <span>Sim Position</span>
                <strong>{simLat}° N, {simLon}° E</strong>
              </div>
              <div>
                <span>Visibility</span>
                <strong>{sat.visibility}</strong>
              </div>
              <div>
                <span>Link Status</span>
                <strong style={{ color: satelliteLinkAvailable ? '#34d399' : '#f87171' }}>
                  {satelliteLinkAvailable ? sat.linkStatus : 'UNAVAILABLE (Simulated)'}
                </strong>
              </div>
              <div>
                <span>Transmission</span>
                <strong>{simState} ({Math.round(satPacketProgress * 100)}%)</strong>
              </div>
            </div>

            <div className="hw-subblock">
              <div className="hw-subblock-title">Click Satellite to Inspect</div>
              <div className="hw-module-pills">
                {SIMULATED_SATELLITES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="hw-module-pill"
                    data-active={selectedSatelliteId === s.id}
                    onClick={() => {
                      soundEngine.playUiTap();
                      selectSatellite(s.id);
                    }}
                  >
                    {s.id.replace(' (Sim)', '')}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          {/* Right: Satellite Link Failure & Recovery Control */}
          <section className="hw-panel hw-panel-right sim-hud-interactive" aria-label="Satellite Link Failure Simulation">
            <div className="hw-panel-header">
              <span className="hw-badge" style={{ color: '#ebb86c', borderColor: 'rgba(235,184,108,0.45)' }}>
                SIMULATED LINK CONTROL
              </span>
            </div>

            <p style={{ margin: '0 0 10px', fontSize: '0.74rem', color: '#cbd5e1', lineHeight: 1.45 }}>
              Test orbital resilience: interrupt the simulated satellite pass and watch{' '}
              <strong>HUB_A</strong> queue <strong>IT-10025</strong> safely until link restoration.
            </p>

            {satelliteLinkAvailable ? (
              <button
                type="button"
                className="phone-sos-btn"
                style={{ fontSize: '0.76rem', minBlockSize: 40 }}
                onClick={() => {
                  soundEngine.playUiTap();
                  simulateSatelliteFailure();
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <AlertTriangle size={15} aria-hidden="true" />
                  SIMULATE SATELLITE LINK FAILURE
                </span>
              </button>
            ) : (
              <>
                <div
                  className="phone-card alert-banner"
                  style={{ marginBottom: 10, padding: '9px 10px' }}
                >
                  <strong style={{ fontSize: '0.73rem', color: '#fda4af', display: 'block', marginBottom: 4 }}>
                    STATUS: PENDING · QUEUED IN HUB_A
                  </strong>
                  <p style={{ margin: 0, fontSize: '0.7rem', color: '#fecdd3', lineHeight: 1.4 }}>
                    Satellite link is unavailable. IT-10025 is retained safely in HUB_A’s queue
                    (Retries: {activePacket?.retryCount || 0}) and orbital transmission is paused.
                  </p>
                </div>
                <button
                  type="button"
                  className="hud-btn primary"
                  style={{ width: '100%', minBlockSize: 40 }}
                  onClick={() => {
                    soundEngine.playSosTransmission();
                    restoreSatelliteLink();
                  }}
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  RESTORE SATELLITE LINK
                </button>
              </>
            )}

            <div className="hw-note-box">
              Simulated LEO constellation, illustrative orbital parameters, and simulated ground
              gateway—no live satellite telemetry is claimed.
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
