import React, { useEffect, useRef } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, RotateCcw } from 'lucide-react';
import { useSimulationStore } from '../store/simulationStore';
import { soundEngine } from '../audio/soundEngine';

const FAILURE_STEPS = [
  { key: 'cellular_fail', label: '1. Cellular Network Failure' },
  { key: 'lora_fail', label: '2. Local LoRa Failure' },
  { key: 'hub_fail', label: '3. UNO Q Hub Unavailable' },
  { key: 'sat_fail', label: '4. Satellite Link Unavailable' },
  { key: 'queue_msg', label: '5. Message Queuing (PENDING)' },
  { key: 'restore_sat', label: '6. Restore Sat Link & Retry' },
  { key: 'gateway_ok', label: '7. Ground Gateway Receipt' },
  { key: 'rescue_ack', label: '8. Rescue Acknowledgement' },
  { key: 'ack_return', label: '9. Return ACK to Smartphone' },
];

export function FailureSimulatorModal() {
  const failureLabOpen = useSimulationStore((s) => s.failureLabOpen);
  const setFailureLabOpen = useSimulationStore((s) => s.setFailureLabOpen);
  const simState = useSimulationStore((s) => s.simState);
  const activePacket = useSimulationStore((s) => s.activePacket);
  const failureLabState = useSimulationStore((s) => s.failureLabState);
  const triggerFailureScenario = useSimulationStore((s) => s.triggerFailureScenario);
  const resetFailureLab = useSimulationStore((s) => s.resetFailureLab);

  const dialogRef = useRef(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (failureLabOpen && !dlg.open) {
      dlg.showModal();
    } else if (!failureLabOpen && dlg.open) {
      dlg.close();
    }
  }, [failureLabOpen]);

  return (
    <dialog
      ref={dialogRef}
      className="sim-dialog sim-hud-interactive"
      style={{ maxWidth: 'min(680px, 94vw)' }}
      aria-labelledby="failure-dialog-title"
      closedby="any"
      onClose={() => setFailureLabOpen(false)}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 8 }}>
        <h1 id="failure-dialog-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertTriangle size={20} color="#ebb86c" aria-hidden="true" />
          WHAT IF COMMUNICATION FAILS?
        </h1>
        <span className="hw-badge">STATE: {simState}</span>
      </div>

      <p style={{ marginTop: 0 }}>
        Test how <strong>iTantra Edge</strong> handles component failures across the real
        architecture for <strong>{activePacket?.messageId || 'IT-10025'}</strong> without inventing
        unimplemented bypass routes.
      </p>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 7, marginBottom: 14 }}>
        {FAILURE_STEPS.map((step) => (
          <button
            key={step.key}
            type="button"
            className="hud-btn"
            style={{ justifyContent: 'flex-start', textAlign: 'left' }}
            onClick={() => {
              soundEngine.playUiTap();
              triggerFailureScenario(step.key);
            }}
          >
            {step.label}
          </button>
        ))}
      </div>

      <div className="hw-telemetry-grid" style={{ marginBottom: 12 }}>
        <div>
          <span>Affected Component</span>
          <strong>{failureLabState.affectedComponent}</strong>
        </div>
        <div>
          <span>Message Retained?</span>
          <strong style={{ color: '#34d399' }}>
            {failureLabState.messageRetained ? 'YES (IT-10025 Queued)' : 'NO'}
          </strong>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <span>What Failed / Resolved</span>
          <strong>{failureLabState.whatFailed}</strong>
        </div>
        <div style={{ gridColumn: '1 / -1' }}>
          <span>Route / Recovery Path</span>
          <strong>{failureLabState.alternativeRoute}</strong>
        </div>
        <div>
          <span>Retry Possible?</span>
          <strong>{failureLabState.retryPossible ? 'YES' : 'Completed'}</strong>
        </div>
        <div>
          <span>Retry Count / Delivered</span>
          <strong style={{ color: failureLabState.delivered ? '#34d399' : '#ebb86c' }}>
            Retries: {activePacket?.retryCount || 0} ·{' '}
            {failureLabState.delivered ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                <CheckCircle2 size={12} /> DELIVERED
              </span>
            ) : (
              'NOT YET DELIVERED'
            )}
          </strong>
        </div>
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <button
          type="button"
          className="hud-btn"
          onClick={() => {
            soundEngine.playUiTap();
            resetFailureLab();
          }}
        >
          <RotateCcw size={14} aria-hidden="true" />
          Reset Failure Lab
        </button>

        <form method="dialog" style={{ margin: 0 }}>
          <button type="submit" className="hud-btn primary" autoFocus>
            <RefreshCw size={14} aria-hidden="true" />
            Return to Simulation
          </button>
        </form>
      </div>
    </dialog>
  );
}
