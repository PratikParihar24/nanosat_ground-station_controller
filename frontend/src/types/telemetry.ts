export type PageId = 'mission-control' | 'pass-predictor' | 'data-vault' | 'hil-twin';

export interface TelemetryStatus {
  led: 'ON' | 'OFF' | string;
  solar: 'DEPLOYED' | 'RETRACTED' | string;
  mode: 'AUTO' | 'MANUAL' | string;
}

export interface TelemetryData {
  pitch: number;
  roll: number;
  accel_z: number;
  light: number;
  status: TelemetryStatus;
}

export interface GroundState {
  connected: boolean;
  last_packet_time: number;
  telemetry: TelemetryData;
}

export interface TelemetryPoint {
  time: string;
  pitch: number;
  roll: number;
  light: number;
  voltage: number;
  rssi: number;
}

export interface PassWindow {
  id: number;
  satellite: string;
  aos_utc: string;
  los_utc: string;
  duration_min: number;
  max_elevation_deg: number;
  aos_azimuth_deg: number;
  los_azimuth_deg: number;
  quality: 'EXCELLENT' | 'GOOD' | 'LOW';
}

export interface VaultLogItem {
  id: string;
  folder: string;
  filename: string;
  size_bytes: number;
  modified: string;
}
