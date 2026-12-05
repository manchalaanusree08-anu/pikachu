import React from 'react';
import { CheckCircle2, RotateCcw, RefreshCw, Info, AlertTriangle, ArrowRight } from 'lucide-react';
import { useSimulationStore } from '../store/simulationStore';
import { ITantraLogo } from './ITantraLogo';
import { soundEngine } from '../audio/soundEngine';

const RETURN_HOPS = [
  'Rescue Coordination Centre (ACK Generated)',
  'Simulated Ground Gateway',
  'LEO Satellite Network (Simulated)',
  'HUB_A · Satellite Modem & Arduino UNO Q',
  'Local LoRa IN865 (SX1262)',
  'Original Smartphone (SURVIVOR_DEVICE)',
];

export function EndingSceneOverlay() {
  const currentScene = useSimulationStore((s) => s.currentScene);
  const returnHopIndex = useSimulationStore((s) => s.returnHopIndex);
  const returnAckProgress = useSimulationStore((s) => s.returnAckProgress);
  const scene9Time = useSimulationStore((s) => s.scene9Time);
  const activePacket = useSimulationStore((s) => s.activePacket);

  const restartScenario = useSimulationStore((s) => s.restartScenario);
  const setArchitectureModalOpen = useSimulationStore((s) => s.setArchitectureModalOpen);
  const setFailureLabOpen = useSimulationStore((s) => s.setFailureLabOpen);

  // Scene 7: Return Acknowledgement Hop Tracker
  if (currentScene === 7) {
    return (
      <div className="hw-stage-wrap">
        <div className="hw-panels-row">
          <aside className="hw-panel hw-panel-left sim-hud-interactive" aria-label="Return Acknowledgement Route">
            <div className="hw-panel-header">
              <span className="hw-badge" style={{ color: '#34d399', borderColor: 'rgba(52,211,153,0.45)' }}>
                RETURN ACK · {activePacket?.messageId || 'IT-10025'}
              </span>
              <span style={{ fontSize: '0.67rem', color: '#34d399', fontWeight: 700 }}>
                {Math.round(returnAckProgress * 100)}%
              </span>
            </div>

            <ul className="hw-point-list" style={{ marginTop: 4 }}>
              {RETURN_HOPS.map((label, idx) => {
                const reached = idx <= returnHopIndex;
                return (
                  <li key={idx} style={{ color: reached ? '#ecfdf5' : '#64748b' }}>
                    <CheckCircle2
                      size={13}
                      color={reached ? '#34d399' : '#475569'}
                      style={{ flexShrink: 0, marginTop: 2 }}
                      aria-hidden="true"
                    />
                    <span>{label}</span>
                  </li>
                );
              })}
            </ul>
          </aside>
        </div>
      </div>
    );
  }

  // Scene 8: Smartphone Confirmation Notification Card
  if (currentScene === 8) {
    return (
      <div className="hw-stage-wrap">
        <div className="hw-panels-row" style={{ justifyContent: 'flex-end' }}>
          <section
            aria-label="Smartphone Acknowledgement Notification"
            className="hw-panel hw-panel-right sim-hud-interactive"
            style={{ width: 'min(330px, 92vw)', borderColor: 'rgba(52, 211, 153, 0.48)' }}
          >
            <div className="hw-panel-header">
              <ITantraLogo size={26} showWordmark showEdge={false} />
              <span className="hw-badge" style={{ color: '#34d399', borderColor: 'rgba(52,211,153,0.45)' }}>
                PHONE ACKNOWLEDGED
              </span>
            </div>

            <div className="phone-card success-card" style={{ padding: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 6 }}>
                <CheckCircle2 size={18} color="#34d399" aria-hidden="true" />
                <strong style={{ fontSize: '0.82rem', color: '#6ee7b7' }}>
                  RESCUE CONFIRMATION RECEIVED
                </strong>
              </div>
              <p style={{ margin: 0, fontSize: '0.84rem', fontWeight: 600, color: '#ffffff', lineHeight: 1.45 }}>
                “Your emergency alert has reached the rescue coordination centre. Help is being
                coordinated.”
              </p>
              <div style={{ marginTop: 8, fontSize: '0.68rem', fontFamily: 'var(--font-mono)', color: '#a7f3d0' }}>
                Message ID: {activePacket?.messageId || 'IT-10025'} · Status: PHONE_ACKNOWLEDGED
              </div>
            </div>
          </section>
        </div>
      </div>
    );
  }

  // Scene 9: Rescue Boat Response followed by Official iTantra Finale Card
  if (currentScene === 9 && scene9Time >= 11) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}
      >
        <section
          aria-label="iTantra Edge Final Brand Summary"
          className="hw-panel sim-hud-interactive"
          style={{
            width: 'min(620px, 94vw)',
            maxHeight: '100%',
            overflowY: 'auto',
            textAlign: 'center',
            padding: '22px 24px',
            background: 'rgba(8, 13, 22, 0.92)',
            borderColor: 'rgba(235, 184, 108, 0.38)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
            <ITantraLogo size={64} vertical showWordmark showEdge />
          </div>

          <h2 style={{ margin: '6px 0 4px', fontSize: '1.22rem', fontWeight: 800, color: '#ebb86c' }}>
            “Communication when conventional networks fail.”
          </h2>
          <p style={{ margin: '0 0 14px', fontSize: '0.78rem', color: '#cbd5e1', lineHeight: 1.45 }}>
            End-to-end simulated disaster communication &amp; rescue coordination complete for{' '}
            <strong>{activePacket?.messageId || 'IT-10025'}</strong>.
          </p>

          {/* Compact Architecture Summary Strip */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              padding: '10px 12px',
              borderRadius: 12,
              background: 'rgba(255,255,255,0.04)',
              border: '1px solid rgba(255,255,255,0.1)',
              fontSize: '0.68rem',
              fontFamily: 'var(--font-mono)',
              color: '#bae6fd',
              marginBottom: 16,
            }}
          >
            <span>Human</span>
            <ArrowRight size={11} />
            <span>Smartphone</span>
            <ArrowRight size={11} />
            <span>LoRa IN865</span>
            <ArrowRight size={11} />
            <span style={{ color: '#ebb86c' }}>Arduino UNO Q</span>
            <ArrowRight size={11} />
            <span>Sat Modem</span>
            <ArrowRight size={11} />
            <span>LEO (Sim)</span>
            <ArrowRight size={11} />
            <span>Gateway (Sim)</span>
            <ArrowRight size={11} />
            <span style={{ color: '#34d399' }}>Rescue HQ</span>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
            <button
              type="button"
              className="hud-btn primary"
              onClick={() => {
                soundEngine.playUiTap();
                restartScenario();
              }}
            >
              <RotateCcw size={15} aria-hidden="true" />
              Replay Entire Experience
            </button>

            <button
              type="button"
              className="hud-btn"
              onClick={() => {
                soundEngine.playUiTap();
                restartScenario();
              }}
            >
              <RefreshCw size={15} aria-hidden="true" />
              Restart Simulation
            </button>

            <button
              type="button"
              className="hud-btn"
              onClick={() => {
                soundEngine.playUiTap();
                setArchitectureModalOpen(true);
              }}
            >
              <Info size={15} aria-hidden="true" />
              Explore Architecture
            </button>

            <button
              type="button"
              className="hud-btn"
              onClick={() => {
                soundEngine.playUiTap();
                setFailureLabOpen(true);
              }}
            >
              <AlertTriangle size={15} color="#ebb86c" aria-hidden="true" />
              View Failure Simulation
            </button>
          </div>
        </section>
      </div>
    );
  }

  return null;
}
