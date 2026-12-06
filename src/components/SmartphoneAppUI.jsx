import React, { useEffect } from 'react';
import {
  CheckCircle2,
  MapPin,
  Radio,
  Satellite,
  ShieldAlert,
  SignalZero,
  Smartphone,
  Waves,
  Mountain,
  HeartPulse,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import { useSimulationStore } from '../store/simulationStore';
import { EMERGENCY_TYPES, SIM_STATES } from '../simulation/stateMachine';
import { soundEngine } from '../audio/soundEngine';
import { ITantraLogo } from './ITantraLogo';

const TYPE_ICONS = {
  FLOOD: Waves,
  LANDSLIDE: Mountain,
  MEDICAL: HeartPulse,
};

export function SmartphoneAppUI() {
  const currentScene = useSimulationStore((s) => s.currentScene);
  const simState = useSimulationStore((s) => s.simState);
  const phoneStep = useSimulationStore((s) => s.phoneStep);
  const emergencyType = useSimulationStore((s) => s.emergencyType);
  const locationConfirmed = useSimulationStore((s) => s.locationConfirmed);
  const satelliteRelaySelected = useSimulationStore((s) => s.satelliteRelaySelected);
  const locationLabel = useSimulationStore((s) => s.locationLabel);
  const activePacket = useSimulationStore((s) => s.activePacket);
  const sosSent = useSimulationStore((s) => s.sosSent);
  const packetProgress = useSimulationStore((s) => s.packetProgress);

  const finishPhoneSplash = useSimulationStore((s) => s.finishPhoneSplash);
  const openSosComposer = useSimulationStore((s) => s.openSosComposer);
  const setEmergencyType = useSimulationStore((s) => s.setEmergencyType);
  const toggleLocationConfirmed = useSimulationStore((s) => s.toggleLocationConfirmed);
  const toggleSatelliteRelay = useSimulationStore((s) => s.toggleSatelliteRelay);
  const sendSos = useSimulationStore((s) => s.sendSos);
  const jumpToScene = useSimulationStore((s) => s.jumpToScene);

  // Automatic smooth splash-to-SOS transition after official itantra logo settles
  useEffect(() => {
    if (currentScene !== 2 || phoneStep !== 'splash') return undefined;
    const timer = setTimeout(() => {
      finishPhoneSplash();
    }, 2200);
    return () => clearTimeout(timer);
  }, [currentScene, phoneStep, finishPhoneSplash]);

  if (currentScene !== 2) return null;

  const isTransmitting = simState === SIM_STATES.LORA_TRANSMITTING;
  const canSend = locationConfirmed && satelliteRelaySelected && !sosSent;

  const handleSend = () => {
    soundEngine.startRainAmbience();
    const ok = sendSos();
    if (ok) {
      soundEngine.playSosTransmission();
    }
  };

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: isTransmitting ? 'flex-start' : 'center',
        pointerEvents: 'none',
        transition: 'justify-content 0.6s ease',
      }}
    >
      <section
        aria-label="Simulated iTantra Smartphone Application"
        className="phone-viewport-frame phone-screen-enter sim-hud-interactive"
      >
        {/* Status Bar */}
        <div className="phone-statusbar">
          <span>19:07</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: '#f87171' }}>
            <SignalZero size={13} aria-hidden="true" />
            CELLULAR: NO SERVICE
          </span>
          <span style={{ color: '#56ccf2' }}>LoRa READY</span>
        </div>

        {/* Shot 4: Official itantra Logo Application Launch Splash */}
        {phoneStep === 'splash' ? (
          <div className="phone-splash-screen">
            <div className="phone-splash-logo-wrap">
              <ITantraLogo size={82} vertical showWordmark showEdge={false} />
            </div>
            <p className="phone-splash-sub">iTantra Edge · Offline Disaster Radio</p>
            <div className="phone-splash-bar" aria-hidden="true">
              <div className="phone-splash-bar-fill" />
            </div>
            <button
              type="button"
              className="hud-btn"
              style={{ marginTop: 18, fontSize: '0.72rem' }}
              onClick={() => {
                soundEngine.playUiTap();
                finishPhoneSplash();
              }}
            >
              Enter App
            </button>
          </div>
        ) : (
          <>
            {/* App Header featuring Official Circular Dark-Green itantra Logo */}
            <header className="phone-app-header">
              <ITantraLogo size={34} showWordmark showEdge={false} />
              <span className="phone-offline-pill">
                <span
                  style={{
                    width: 6,
                    height: 6,
                    borderRadius: '50%',
                    background: '#ebb86c',
                  }}
                  aria-hidden="true"
                />
                OFFLINE
              </span>
            </header>

            {/* Scrollable Screen Content */}
            <div className="phone-scroll-body">
              {/* Required Cellular Unavailability Explanation Banner */}
              <div className="phone-card alert-banner">
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                  <SignalZero size={16} color="#f87171" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                  <p style={{ margin: 0, fontSize: '0.72rem', lineHeight: 1.4, color: '#fecdd3' }}>
                    <strong>Cellular connectivity is unavailable.</strong> Your emergency message will be
                    transmitted through the nearby <strong>iTantra Edge hub (HUB_A)</strong>.
                  </p>
                </div>
              </div>

              {phoneStep === 'home' && (
                <>
                  {/* Prominent EMERGENCY SOS Button Card */}
                  <div className="phone-card alert-banner" style={{ padding: '13px 13px' }}>
                    <div
                      style={{
                        fontSize: '0.65rem',
                        fontWeight: 800,
                        letterSpacing: '0.1em',
                        color: '#f87171',
                        marginBottom: 4,
                      }}
                    >
                      I AM IN DANGER
                    </div>
                    <div style={{ fontSize: '0.92rem', fontWeight: 700, marginBottom: 4 }}>
                      Send SOS to the nearest iTantra Edge Hub
                    </div>
                    <p style={{ margin: '0 0 11px', fontSize: '0.71rem', color: '#cbd5e1', lineHeight: 1.4 }}>
                      S-NeTRA compresses your distress payload into a compact binary frame for LoRa →
                      Arduino UNO Q → Satellite Modem relay.
                    </p>
                    <button
                      type="button"
                      className="phone-sos-btn"
                      onClick={() => {
                        soundEngine.playUiTap();
                        openSosComposer();
                      }}
                    >
                      EMERGENCY SOS
                    </button>
                  </div>

              {/* Network & Relay Status Block */}
              <div className="phone-card" style={{ display: 'grid', gap: 5, fontSize: '0.71rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>CELLULAR:</span>
                  <strong style={{ color: '#f87171' }}>NO SERVICE</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>LOCAL iTANTRA LINK:</span>
                  <strong style={{ color: '#34d399' }}>READY</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: '#94a3b8' }}>SATELLITE RELAY:</span>
                  <strong style={{ color: '#56ccf2' }}>AVAILABLE (SIMULATED)</strong>
                </div>
              </div>

              {/* Nearby iTantra Devices */}
              <div className="phone-card">
                <div style={{ fontSize: '0.71rem', fontWeight: 700, color: '#94a3b8', marginBottom: 7 }}>
                  NEARBY iTANTRA DEVICES
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem' }}>
                    <span>
                      <strong>HUB_A</strong> · Arduino UNO Q Hub
                    </span>
                    <span style={{ color: '#56ccf2', fontSize: '0.67rem', fontWeight: 700 }}>
                      140m · READY
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.74rem', color: '#94a3b8' }}>
                    <span>Relay-B · Field Handset</span>
                    <span style={{ fontSize: '0.67rem' }}>STANDBY</span>
                  </div>
                </div>
              </div>

              {/* Simulated Location */}
              <div className="phone-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.72rem' }}>
                  <MapPin size={14} color="#ebb86c" aria-hidden="true" />
                  <span>{locationLabel}</span>
                </div>
              </div>
            </>
          )}

          {phoneStep === 'compose' && (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#ebb86c' }}>
                  CONFIGURE EMERGENCY SOS
                </span>
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.playUiTap();
                    jumpToScene(1);
                  }}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: '#94a3b8',
                    fontSize: '0.71rem',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    cursor: 'pointer',
                  }}
                >
                  <ArrowLeft size={13} aria-hidden="true" /> Scene 1
                </button>
              </div>

              {/* Emergency Type */}
              <fieldset
                className="phone-card"
                style={{ margin: 0, border: '1px solid rgba(255,255,255,0.12)' }}
              >
                <legend style={{ fontSize: '0.7rem', fontWeight: 700, color: '#cbd5e1', padding: '0 4px' }}>
                  1. Emergency Type
                </legend>
                <div className="phone-option-row">
                  {EMERGENCY_TYPES.map((type) => {
                    const Icon = TYPE_ICONS[type.id];
                    return (
                      <label key={type.id} className="phone-type-label" htmlFor={`sos-${type.id}`}>
                        <input
                          id={`sos-${type.id}`}
                          type="radio"
                          name="emergencyType"
                          value={type.id}
                          checked={emergencyType === type.id}
                          onChange={() => {
                            soundEngine.playUiTap();
                            setEmergencyType(type.id);
                          }}
                        />
                        <Icon size={16} aria-hidden="true" />
                        <span>{type.label}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              {/* Confirm Simulated Location */}
              <div className="phone-card">
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#cbd5e1', marginBottom: 6 }}>
                  2. Confirm Location
                </div>
                <button
                  type="button"
                  className="phone-toggle-btn"
                  aria-pressed={locationConfirmed}
                  onClick={() => {
                    soundEngine.playUiTap();
                    toggleLocationConfirmed();
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, textAlign: 'left' }}>
                    <MapPin size={15} color={locationConfirmed ? '#56ccf2' : '#ebb86c'} aria-hidden="true" />
                    <span style={{ fontSize: '0.7rem' }}>{locationLabel}</span>
                  </span>
                  <CheckCircle2 size={16} color={locationConfirmed ? '#34d399' : '#64748b'} aria-hidden="true" />
                </button>
              </div>

              {/* Select Satellite Relay */}
              <div className="phone-card">
                <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#cbd5e1', marginBottom: 6 }}>
                  3. Select Satellite Relay
                </div>
                <button
                  type="button"
                  className="phone-toggle-btn"
                  aria-pressed={satelliteRelaySelected}
                  onClick={() => {
                    soundEngine.playUiTap();
                    toggleSatelliteRelay();
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, textAlign: 'left' }}>
                    <Satellite size={15} color={satelliteRelaySelected ? '#56ccf2' : '#94a3b8'} aria-hidden="true" />
                    <span style={{ fontSize: '0.7rem' }}>
                      Satellite Relay (via LoRa → UNO Q Hub)
                    </span>
                  </span>
                  <CheckCircle2 size={16} color={satelliteRelaySelected ? '#34d399' : '#64748b'} aria-hidden="true" />
                </button>
              </div>

              {/* SEND SOS */}
              <div className="phone-card amber-card">
                {!canSend && (
                  <p style={{ margin: '0 0 8px', fontSize: '0.69rem', color: '#fcd34d' }}>
                    Confirm location and select Satellite Relay to transmit SOS.
                  </p>
                )}
                <button type="button" className="phone-sos-btn" disabled={!canSend} onClick={handleSend}>
                  SEND SOS
                </button>
              </div>
            </>
          )}

          {phoneStep === 'transmitting' && activePacket && (
            <>
              <div className="phone-card success-card">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 5 }}>
                  <ShieldAlert size={17} color="#34d399" aria-hidden="true" />
                  <strong style={{ fontSize: '0.82rem', color: '#6ee7b7' }}>
                    EMERGENCY SOS DISPATCHED
                  </strong>
                </div>
                <p style={{ margin: 0, fontSize: '0.71rem', color: '#d1fae5', lineHeight: 1.4 }}>
                  Camera follows <strong>{activePacket.messageId}</strong> over local LoRa IN865 to{' '}
                  <strong>HUB_A (Arduino UNO Q)</strong>...
                </p>
              </div>

              <div className="phone-card" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem' }}>
                <div style={{ color: '#ebb86c', fontWeight: 700, marginBottom: 6 }}>
                  TRANSMITTED EMERGENCY PACKET
                </div>
                <div style={{ display: 'grid', gap: 4, color: '#dbeafe' }}>
                  <div>Message ID: <strong>{activePacket.messageId}</strong></div>
                  <div>Hub ID: <strong>{activePacket.hubId}</strong></div>
                  <div>Emergency: <strong>{activePacket.emergencyType}</strong></div>
                  <div>Priority: <strong style={{ color: '#f87171' }}>{activePacket.priority}</strong></div>
                  <div>Codec: {activePacket.magic} ({activePacket.wireSizeBytes} B)</div>
                  <div>Route: {activePacket.route}</div>
                  <div>LoRa Hop Progress: <strong>{Math.round(packetProgress * 100)}%</strong></div>
                </div>
              </div>

              <button
                type="button"
                className="hud-btn primary"
                style={{ width: '100%' }}
                onClick={() => {
                  soundEngine.playUiTap();
                  jumpToScene(3);
                }}
              >
                <span>Follow Packet to UNO Q Hub</span>
                <ArrowRight size={15} aria-hidden="true" />
              </button>
            </>
          )}
            </div>

            {/* Bottom Navigation Pill */}
            <nav className="phone-bottom-nav" aria-label="Phone application sections">
              <div className="phone-nav-item">
                <Smartphone size={15} aria-hidden="true" />
                <span>Chats</span>
              </div>
              <div className="phone-nav-item" data-active="true">
                <Radio size={15} aria-hidden="true" />
                <span>Link / SOS</span>
              </div>
              <div className="phone-nav-item">
                <HeartPulse size={15} aria-hidden="true" />
                <span>Health</span>
              </div>
            </nav>
          </>
        )}
      </section>
    </div>
  );
}
