import React, { useState } from 'react';
import { ShieldAlert, CheckCircle2, Radio, ChevronDown, ChevronUp, Eye, EyeOff } from 'lucide-react';
import { useSimulationStore } from '../store/simulationStore';
import { SIM_STATES } from '../simulation/stateMachine';
import { ITantraLogo } from './ITantraLogo';
import { soundEngine } from '../audio/soundEngine';

export function RescueDashboardPanel() {
  const currentScene = useSimulationStore((s) => s.currentScene);
  const simState = useSimulationStore((s) => s.simState);
  const activePacket = useSimulationStore((s) => s.activePacket);
  const gatewayProgress = useSimulationStore((s) => s.gatewayProgress);
  const rescueAlertOpened = useSimulationStore((s) => s.rescueAlertOpened);
  const rescueAcknowledged = useSimulationStore((s) => s.rescueAcknowledged);

  const openRescueAlert = useSimulationStore((s) => s.openRescueAlert);
  const acknowledgeEmergency = useSimulationStore((s) => s.acknowledgeEmergency);
  const [compactHidden, setCompactHidden] = useState(false);

  if (currentScene !== 5 && currentScene !== 6) return null;

  if (currentScene === 5) {
    return (
      <div className="hw-stage-wrap">
        <div className="hw-panels-row">
          <aside className="hw-panel hw-panel-left sim-hud-interactive" aria-label="Ground Gateway Telemetry">
            <div className="hw-panel-header">
              <span className="hw-badge">SIMULATED GATEWAY</span>
              <span style={{ fontSize: '0.67rem', color: '#34d399', fontWeight: 700 }}>RX LOCKED</span>
            </div>
            <div className="hw-telemetry-grid">
              <div>
                <span>Message ID</span>
                <strong>{activePacket?.messageId || 'IT-10025'}</strong>
              </div>
              <div>
                <span>Origin Hub</span>
                <strong>{activePacket?.hubId || 'HUB_A'}</strong>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <span>Station Status</span>
                <strong>Demodulating LEO Downlink → Backhaul to Rescue HQ</strong>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <span>Forwarding Progress</span>
                <strong>{Math.round(gatewayProgress * 100)}%</strong>
              </div>
            </div>
            <div className="hw-note-box">
              Simulated satellite ground gateway receiving packet IT-10025 from LEO-SAT-04 (Sim).
            </div>
          </aside>
        </div>
      </div>
    );
  }

  const canAck = simState === SIM_STATES.RESCUE_RECEIVED && !rescueAcknowledged;

  return (
    <div className="hw-stage-wrap">
      <button
        type="button"
        className="hud-btn hw-mobile-toggle sim-hud-interactive"
        onClick={() => setCompactHidden((v) => !v)}
      >
        {compactHidden ? <Eye size={14} aria-hidden="true" /> : <EyeOff size={14} aria-hidden="true" />}
        <span>{compactHidden ? 'Show Rescue Dashboard' : 'Focus 3D Command Room'}</span>
      </button>

      {!compactHidden && (
        <div className="hw-panels-row" style={{ justifyContent: 'flex-end' }}>
          <section
            aria-label="Simulated Rescue Coordination Dashboard"
            className="hw-panel hw-panel-right sim-hud-interactive"
            style={{ width: 'min(335px, 92vw)' }}
          >
            <div className="hw-panel-header">
              <ITantraLogo size={26} showWordmark showEdge={false} />
              <span
                className="hw-badge"
                style={{
                  color: rescueAcknowledged ? '#34d399' : '#f87171',
                  borderColor: rescueAcknowledged ? 'rgba(52,211,153,0.45)' : 'rgba(248,113,113,0.5)',
                }}
              >
                {rescueAcknowledged ? 'ACKNOWLEDGED' : 'INCOMING SOS'}
              </span>
            </div>

            <div
              className={`phone-card ${rescueAcknowledged ? 'success-card' : 'alert-banner'}`}
              style={{ marginBottom: 9 }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 800 }}>
                  {rescueAcknowledged ? (
                    <CheckCircle2 size={16} color="#34d399" aria-hidden="true" />
                  ) : (
                    <ShieldAlert size={16} color="#f87171" aria-hidden="true" />
                  )}
                  iTANTRA EMERGENCY ALERT
                </span>
                <button
                  type="button"
                  className="hw-icon-btn"
                  aria-label="Toggle alert details"
                  onClick={() => openRescueAlert()}
                >
                  {rescueAlertOpened ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                </button>
              </div>
            </div>

            {rescueAlertOpened && (
              <div className="hw-telemetry-grid" style={{ marginBottom: 10 }}>
                <div>
                  <span>Message ID</span>
                  <strong>{activePacket?.messageId || 'IT-10025'}</strong>
                </div>
                <div>
                  <span>Source</span>
                  <strong>{activePacket?.hubId || 'HUB_A'}</strong>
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
                  <span>Communication route</span>
                  <strong>Satellite relay (Simulated)</strong>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <span>Location</span>
                  <strong>{activePacket?.location || 'Simulated coordinates'}</strong>
                </div>
                <div>
                  <span>Status</span>
                  <strong style={{ color: rescueAcknowledged ? '#34d399' : '#fbbf24' }}>
                    {rescueAcknowledged ? 'ACKNOWLEDGED' : 'RECEIVED'}
                  </strong>
                </div>
                <div>
                  <span>Water Probe</span>
                  <strong>{activePacket?.sensorReadings?.waterLevel || '1.42 m (HIGH)'}</strong>
                </div>
              </div>
            )}

            <button
              type="button"
              className={rescueAcknowledged ? 'hud-btn' : 'phone-sos-btn'}
              style={{ width: '100%', minBlockSize: 42 }}
              disabled={!canAck}
              onClick={() => {
                soundEngine.playReliefChime();
                acknowledgeEmergency();
              }}
            >
              {rescueAcknowledged ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#6ee7b7' }}>
                  <Radio size={15} aria-hidden="true" />
                  ACKNOWLEDGEMENT DISPATCHED
                </span>
              ) : (
                'ACKNOWLEDGE EMERGENCY'
              )}
            </button>

            <div className="hw-note-box">
              Simulated rescue operations dashboard. Clicking ACKNOWLEDGE EMERGENCY dispatches the
              verified return confirmation for IT-10025.
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
