export const SIM_STATES = {
  EMERGENCY_DETECTED: 'EMERGENCY_DETECTED',
  SOS_CREATED: 'SOS_CREATED',
  LORA_TRANSMITTING: 'LORA_TRANSMITTING',
  UNOQ_PROCESSING: 'UNOQ_PROCESSING',
  SATELLITE_CONNECTING: 'SATELLITE_CONNECTING',
  SATELLITE_TRANSMITTING: 'SATELLITE_TRANSMITTING',
  GATEWAY_RECEIVED: 'GATEWAY_RECEIVED',
  RESCUE_RECEIVED: 'RESCUE_RECEIVED',
  ACKNOWLEDGEMENT_SENT: 'ACKNOWLEDGEMENT_SENT',
  ACKNOWLEDGEMENT_RETURNING: 'ACKNOWLEDGEMENT_RETURNING',
  PHONE_ACKNOWLEDGED: 'PHONE_ACKNOWLEDGED',
  RESCUE_RESPONSE_STARTED: 'RESCUE_RESPONSE_STARTED',
  // Failure & Recovery states
  LORA_FAILED: 'LORA_FAILED',
  HUB_UNAVAILABLE: 'HUB_UNAVAILABLE',
  SATELLITE_UNAVAILABLE: 'SATELLITE_UNAVAILABLE',
  MESSAGE_PENDING: 'MESSAGE_PENDING',
  RETRYING_TRANSMISSION: 'RETRYING_TRANSMISSION',
  ACKNOWLEDGEMENT_PENDING: 'ACKNOWLEDGEMENT_PENDING',
};

export const FAILURE_MODES = {
  NONE: 'NONE',
  CELLULAR_UNAVAILABLE: 'CELLULAR_UNAVAILABLE',
  LORA_FAILED: 'LORA_FAILED',
  HUB_UNAVAILABLE: 'HUB_UNAVAILABLE',
  SATELLITE_UNAVAILABLE: 'SATELLITE_UNAVAILABLE',
};

export const SCENES = [
  { id: 1, key: 'emergency', title: '1. Flood', subtitle: 'Disaster & smartphone reveal', implemented: true, durationSec: 45 },
  { id: 2, key: 'smartphone', title: '2. iTantra App', subtitle: 'Offline SOS & LoRa send', implemented: true, durationSec: 45 },
  { id: 3, key: 'hardware', title: '3. UNO Q Hub', subtitle: 'HUB_A · UNO Q, LoRa & Modem', implemented: true, durationSec: 60 },
  { id: 4, key: 'satellite', title: '4. LEO Orbit', subtitle: 'Earth & simulated LEO relay', implemented: true, durationSec: 80 },
  { id: 5, key: 'gateway', title: '5. Gateway', subtitle: 'Simulated ground station', implemented: true, durationSec: 45 },
  { id: 6, key: 'rescue', title: '6. Rescue HQ', subtitle: 'Operations room & alert ACK', implemented: true, durationSec: 65 },
  { id: 7, key: 'return_ack', title: '7. Return ACK', subtitle: 'ACK returns to survivor phone', implemented: true, durationSec: 50 },
  { id: 8, key: 'confirmation', title: '8. Relief', subtitle: 'Survivor reads confirmation', implemented: true, durationSec: 35 },
  { id: 9, key: 'ending', title: '9. Response', subtitle: 'Simulated rescue & finale', implemented: true, durationSec: 45 },
];

export const EMERGENCY_TYPES = [
  { id: 'FLOOD', label: 'Flood', intentCode: 'RESCUE_FLOOD_STRANDED', severity: 'CRITICAL', packetBytes: 42 },
  { id: 'LANDSLIDE', label: 'Landslide', intentCode: 'RESCUE_LANDSLIDE_BLOCKED', severity: 'CRITICAL', packetBytes: 46 },
  { id: 'MEDICAL', label: 'Medical', intentCode: 'MEDICAL_ASSISTANCE', severity: 'CRITICAL', packetBytes: 44 },
];

export const HARDWARE_MODULES = {
  unoq: {
    id: 'unoq',
    name: 'Arduino UNO Q',
    role: 'Central Processing & Command Hub',
    badge: 'CENTRAL CORE · HUB_A',
    points: [
      'Receives compact S-NeTRA packets arriving from the SX1262 LoRa module over SPI.',
      'Coordinates connected environmental sensors and attaches local flood telemetry.',
      'Validates CRC-16, prioritizes CRITICAL distress frames, and forwards via UART to the Satellite Modem.',
    ],
    note: 'Approximate 3D model representing Arduino UNO Q as the central hub (no ESP32).',
  },
  lora: {
    id: 'lora',
    name: 'SX1262 LoRa Module',
    role: 'Local IN865 Radio Interface',
    badge: 'LOCAL LINK · 865.2 MHz',
    points: [
      'Receives IT-10025 from the stranded survivor’s smartphone over local LoRa.',
      'Transfers the binary payload across 4-wire SPI into the Arduino UNO Q hub.',
      'Does NOT connect directly to LEO satellites—satellite uplink is handled solely by the Satellite Modem.',
    ],
    note: 'India IN865 band · SF9 · 125 kHz bandwidth · Local hop only.',
  },
  sensors: {
    id: 'sensors',
    name: 'Environmental Sensors Array',
    role: 'Threshold-Based Local Telemetry',
    badge: 'ILLUSTRATIVE READINGS',
    points: [
      'Water-Level Probe: 1.42 m (THRESHOLD EXCEEDED — road submerged)',
      'Soil-Moisture: 96% · Temperature: 24.8 °C · Gas: 18 ppm · Tilt: 4.2°',
      'Provides contextual hazard readings to the UNO Q and triggers threshold-based alerts.',
    ],
    note: 'Readings are illustrative and threshold-based; sensors do not independently predict disasters.',
  },
  modem: {
    id: 'modem',
    name: 'Satellite Modem',
    role: 'Dedicated Satellite Communication Interface',
    badge: 'UART -> SIMULATED UPLINK',
    points: [
      'Separate transceiver module linked to the Arduino UNO Q over shielded UART serial.',
      'Receives the processed IT-10025 distress frame and queues it for transmission.',
      'Modulates short emergency messages onto the simulated LEO satellite link via the coaxial RF feed.',
    ],
    note: 'Satellite network, orbital link, and delivery route are simulated for demonstration.',
  },
  antenna: {
    id: 'antenna',
    name: 'Satellite Antenna',
    role: 'Skyward L-Band RF Uplink Radiator',
    badge: 'SIMULATED LEO UPLINK',
    points: [
      'Connected via low-loss coaxial RF cable directly to the Satellite Modem.',
      'Angled skyward above the flood enclosure to maintain line-of-sight toward passing simulated LEO satellites.',
      'Visual launch point for Scene 4’s ascent into LEO orbit.',
    ],
    note: 'Click "Launch to LEO Orbit" or let the sequence advance into Scene 4.',
  },
};

export const SIMULATED_SATELLITES = [
  { id: 'LEO-SAT-01 (Sim)', inclination: 53.2, phaseOffset: 0.4, altitudeKm: 535, visibility: 'HORIZON', linkStatus: 'STANDBY (Simulated)' },
  { id: 'LEO-SAT-02 (Sim)', inclination: 74.0, phaseOffset: 1.9, altitudeKm: 552, visibility: 'OUT OF CONE', linkStatus: 'STANDBY (Simulated)' },
  { id: 'LEO-SAT-03 (Sim)', inclination: 45.0, phaseOffset: 3.1, altitudeKm: 528, visibility: 'LOW ELEVATION', linkStatus: 'STANDBY (Simulated)' },
  { id: 'LEO-SAT-04 (Sim)', inclination: 51.6, phaseOffset: 0.0, altitudeKm: 540, visibility: 'IN LINE-OF-SIGHT (Simulated)', linkStatus: 'ACTIVE RELAY (Simulated)', primary: true },
  { id: 'LEO-SAT-05 (Sim)', inclination: 86.4, phaseOffset: 4.5, altitudeKm: 560, visibility: 'OCCLUDED', linkStatus: 'STANDBY (Simulated)' },
  { id: 'LEO-SAT-06 (Sim)', inclination: 62.5, phaseOffset: 5.2, altitudeKm: 546, visibility: 'APPROACHING', linkStatus: 'STANDBY (Simulated)' },
];

const ALLOWED_TRANSITIONS = {
  [SIM_STATES.EMERGENCY_DETECTED]: [SIM_STATES.SOS_CREATED, SIM_STATES.LORA_FAILED],
  [SIM_STATES.SOS_CREATED]: [SIM_STATES.LORA_TRANSMITTING, SIM_STATES.LORA_FAILED],
  [SIM_STATES.LORA_TRANSMITTING]: [SIM_STATES.UNOQ_PROCESSING, SIM_STATES.LORA_FAILED, SIM_STATES.HUB_UNAVAILABLE],
  [SIM_STATES.LORA_FAILED]: [SIM_STATES.RETRYING_TRANSMISSION, SIM_STATES.MESSAGE_PENDING],
  [SIM_STATES.UNOQ_PROCESSING]: [SIM_STATES.SATELLITE_CONNECTING, SIM_STATES.HUB_UNAVAILABLE],
  [SIM_STATES.HUB_UNAVAILABLE]: [SIM_STATES.RETRYING_TRANSMISSION, SIM_STATES.MESSAGE_PENDING],
  [SIM_STATES.SATELLITE_CONNECTING]: [SIM_STATES.SATELLITE_TRANSMITTING, SIM_STATES.SATELLITE_UNAVAILABLE, SIM_STATES.MESSAGE_PENDING],
  [SIM_STATES.SATELLITE_TRANSMITTING]: [SIM_STATES.GATEWAY_RECEIVED, SIM_STATES.SATELLITE_UNAVAILABLE, SIM_STATES.MESSAGE_PENDING],
  [SIM_STATES.SATELLITE_UNAVAILABLE]: [SIM_STATES.MESSAGE_PENDING, SIM_STATES.RETRYING_TRANSMISSION],
  [SIM_STATES.MESSAGE_PENDING]: [SIM_STATES.RETRYING_TRANSMISSION, SIM_STATES.SATELLITE_TRANSMITTING],
  [SIM_STATES.RETRYING_TRANSMISSION]: [SIM_STATES.LORA_TRANSMITTING, SIM_STATES.UNOQ_PROCESSING, SIM_STATES.SATELLITE_TRANSMITTING],
  [SIM_STATES.GATEWAY_RECEIVED]: [SIM_STATES.RESCUE_RECEIVED],
  [SIM_STATES.RESCUE_RECEIVED]: [SIM_STATES.ACKNOWLEDGEMENT_SENT, SIM_STATES.ACKNOWLEDGEMENT_PENDING],
  [SIM_STATES.ACKNOWLEDGEMENT_PENDING]: [SIM_STATES.ACKNOWLEDGEMENT_SENT],
  [SIM_STATES.ACKNOWLEDGEMENT_SENT]: [SIM_STATES.ACKNOWLEDGEMENT_RETURNING],
  [SIM_STATES.ACKNOWLEDGEMENT_RETURNING]: [SIM_STATES.PHONE_ACKNOWLEDGED],
  [SIM_STATES.PHONE_ACKNOWLEDGED]: [SIM_STATES.RESCUE_RESPONSE_STARTED],
  [SIM_STATES.RESCUE_RESPONSE_STARTED]: [],
};

export function canTransition(fromState, toState) {
  if (fromState === toState) return false;
  const allowed = ALLOWED_TRANSITIONS[fromState] || [];
  return allowed.includes(toState);
}

export function buildSimulatedSnetraPacket({ messageId, emergencyType, locationLabel }) {
  const typeMeta = EMERGENCY_TYPES.find((t) => t.id === emergencyType) || EMERGENCY_TYPES[0];
  return {
    messageId,
    sourceDevice: 'SURVIVOR_DEVICE',
    hubId: 'HUB_A',
    destination: 'RESCUE_CENTRE_01',
    magic: '0x53 0x4E (~sn1:)',
    protocolVersion: 'v1 / Sealed v4 (ECDH + AES-256-GCM)',
    emergencyType: typeMeta.id,
    intentCode: typeMeta.intentCode,
    priority: typeMeta.severity,
    route: 'LoRa -> UNO Q -> Satellite Modem',
    location: locationLabel,
    wireSizeBytes: typeMeta.packetBytes,
    crc16: '0x4A9F',
    sensorReadings: {
      waterLevel: '1.42 m (HIGH)',
      soilMoisture: '96%',
      temperature: '24.8 °C',
      gas: '18 ppm',
      tilt: '4.2°',
    },
    deliveryStatus: 'SOS_CREATED',
    acknowledgementStatus: 'NOT_SENT',
    retryCount: 0,
  };
}
