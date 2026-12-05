import React, { useState } from 'react';
import { Cpu, Radio, Thermometer, Satellite, Compass, Play, X, CheckCircle2, EyeOff, Eye, ArrowRight } from 'lucide-react';
import { useSimulationStore } from '../store/simulationStore';
import { HARDWARE_MODULES, SIM_STATES } from '../simulation/stateMachine';
import { soundEngine } from '../audio/soundEngine';

const MODULE_ICONS = {
  lora: Radio,
  unoq: Cpu,
  sensors: Thermometer,
  modem: Satellite,
  antenna: Compass,
};

const MODULE_ORDER = ['lora', 'unoq', 'sensors', 'modem', 'antenna'];

export function HardwareInspectorPanel() {
  const currentScene = useSimulationStore((s) => s.currentScene);
  const simState = useSimulationStore((s) => s.simState);
  const activePacket = useSimulationStore((s) => s.activePacket);
  const selectedHardware = useSimulationStore((s) => s.selectedHardware);
  const autoFollowHardware = useSimulationStore((s) => s.autoFollowHardware);
  const scene3Time = useSimulationStore((s) => s.scene3Time);

  const selectHardware = useSimulationStore((s) => s.selectHardware);
  const resumeHardwareTour = useSimulationStore((s) => s.resumeHardwareTour);
  const launchToSatelliteScene = useSimulationStore((s) => s.launchToSatelliteScene);
  const [compactHidden, setCompactHidden] = useState(false);

  if (currentScene !== 3) return null;

  let tourModuleId = 'unoq';
  if (scene3Time < 8) tourModuleId = 'lora';
  else if (scene3Time < 14.5) tourModuleId = 'unoq';
  else if (scene3Time < 19) tourModuleId = 'sensors';
  else if (scene3Time < 24) tourModuleId = 'modem';
  else tourModuleId = 'antenna';

  const displayId = selectedHardware || tourModuleId;
  const mod = HARDWARE_MODULES[displayId];
  const Icon = MODULE_ICONS[displayId] || Cpu;

  return (
    <div className="hw-stage-wrap">
      {/* Compact view toggle on narrow screens so 3D hardware stays clear */}
      <button
        type="button"
        className="hud-btn hw-mobile-toggle sim-hud-interactive"
        onClick={() => setCompactHidden((v) => !v)}
      >
        {compactHidden ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
        <span>{compactHidden ? 'Show Hardware Info' : 'Focus 3D Hardware'}</span>
      </button>

      {!compactHidden && (
        <div className="hw-panels-row">
          {/* Left: Live HUB_A Telemetry */}
          <aside
            aria-label="HUB_A Edge Processing Telemetry"
            className="hw-panel hw-panel-left sim-hud-interactive"
          >
            <div className="hw-panel-header">
              <span className="hw-badge">HUB_A TELEMETRY</span>
              <span style={{ fontSize: '0.67rem', color: '#34d399', fontWeight: 700 }}>
                {simState === SIM_STATES.SATELLITE_CONNECTING ? 'UPLINK READY' : 'PROCESSING'}
              </span>
            </div>

            <div className="hw-telemetry-grid">
              <div>
                <span>Hub ID</span>
                <strong>{activePacket?.hubId || 'HUB_A'}</strong>
              </div>
              <div>
                <span>Message ID</span>
                <strong>{activePacket?.messageId || 'IT-10025'}</strong>
              </div>
              <div>
                <span>Emergency</span>
                <strong style={{ color: '#f87171' }}>{activePacket?.emergencyType || 'FLOOD'}</strong>
              </div>
              <div>
                <span>Priority</span>
                <strong style={{ color: '#f87171' }}>{activePacket?.priority || 'CRITICAL'}</strong>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <span>Route</span>
                <strong>{activePacket?.route || 'Local LoRa -> UNO Q -> Satellite Modem'}</strong>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <span>Location</span>
                <strong>{activePacket?.location || '19.0760° N, 72.8777° E (Sim)'}</strong>
              </div>
            </div>

            <div className="hw-subblock">
              <div className="hw-subblock-title">Illustrative Sensor Readings</div>
              <div className="hw-sensor-chips">
                <span>Water: 1.42 m (HIGH)</span>
                <span>Soil: 96%</span>
                <span>Temp: 24.8 °C</span>
                <span>Gas: 18 ppm</span>
                <span>Tilt: 4.2°</span>
              </div>
            </div>

            <div className="hw-subblock">
              <div className="hw-subblock-title">Inspect Hardware Component</div>
              <div className="hw-module-pills">
                {MODULE_ORDER.map((id) => {
                  const info = HARDWARE_MODULES[id];
                  const isSelected = displayId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      className="hw-module-pill"
                      data-active={isSelected}
                      onClick={() => {
                        soundEngine.playUiTap();
                        selectHardware(id);
                      }}
                    >
                      {info.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Right: Selected Hardware Component Explanatory Panel */}
          {mod && (
            <section
              aria-label={`${mod.name} details`}
              className="hw-panel hw-panel-right sim-hud-interactive"
            >
              <div className="hw-panel-header">
                <span className="hw-badge" style={{ color: '#ebb86c', borderColor: 'rgba(235,184,108,0.45)' }}>
                  {mod.badge}
                </span>
                {selectedHardware && (
                  <button
                    type="button"
                    className="hw-icon-btn"
                    aria-label="Close manual selection and resume tour"
                    onClick={() => {
                      soundEngine.playUiTap();
                      resumeHardwareTour();
                    }}
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 6 }}>
                <div className="hw-icon-box" aria-hidden="true">
                  <Icon size={18} color="#56ccf2" />
                </div>
                <div>
                  <h2 style={{ margin: 0, fontSize: '0.94rem', fontWeight: 700 }}>{mod.name}</h2>
                  <p style={{ margin: 0, fontSize: '0.71rem', color: '#94a3b8' }}>{mod.role}</p>
                </div>
              </div>

              <ul className="hw-point-list">
                {mod.points.map((pt, i) => (
                  <li key={i}>
                    <CheckCircle2 size={13} color="#56ccf2" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>

              <div className="hw-note-box">{mod.note}</div>

              {!autoFollowHardware && (
                <button
                  type="button"
                  className="hud-btn primary"
                  style={{ width: '100%', marginTop: 10 }}
                  onClick={() => {
                    soundEngine.playUiTap();
                    resumeHardwareTour();
                  }}
                >
                  <Play size={14} aria-hidden="true" />
                  Resume Hardware Sequence
                </button>
              )}

              <button
                type="button"
                className="hud-btn"
                style={{ width: '100%', marginTop: 8, borderColor: 'rgba(86,204,242,0.45)' }}
                onClick={() => {
                  soundEngine.playSosTransmission();
                  launchToSatelliteScene();
                }}
              >
                <span>Launch Uplink to LEO Orbit</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
