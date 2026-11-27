import { Power, Sun, ShieldCheck } from 'lucide-react';
import { WorldMap } from '../components/WorldMap';
import type { GroundState, TelemetryPoint } from '../types/telemetry';
import type { OrbitData } from '../App';

interface MissionControlPageProps {
  groundState: GroundState;
  history: TelemetryPoint[];
  selectedSat: string;
  onSendCommand: (action: string) => Promise<void>;
  orbitData: OrbitData;
}

function MiniLineChart({
  title,
  unit,
  value,
  data,
  color,
  min,
  max,
}: {
  title: string;
  unit: string;
  value: string;
  data: number[];
  color: string;
  min: number;
  max: number;
}) {
  const width = 260;
  const height = 46;
  const range = max - min || 1;
  const points =
    data.length > 1
      ? data
          .map((v, i) => {
            const x = (i / (data.length - 1)) * width;
            const y = height - Math.max(0, Math.min(1, (v - min) / range)) * (height - 8) - 4;
            return `${x.toFixed(1)},${y.toFixed(1)}`;
          })
          .join(' ')
      : `0,${height / 2} ${width},${height / 2}`;

  return (
    <div className="bg-[#111419] border border-[#1F242D] rounded px-3 py-2.5 flex flex-col justify-between">
      <div className="flex items-baseline justify-between">
        <span className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#8B949E]">
          {title}
        </span>
        <span className="text-base font-mono-tabular font-bold text-white">
          {value} <span className="text-[10px] font-normal text-[#6E7681]">{unit}</span>
        </span>
      </div>
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-11 overflow-visible mt-1">
        <line x1="0" y1={height / 2} x2={width} y2={height / 2} stroke="#1F242D" strokeDasharray="3 3" />
        <polyline
          fill="none"
          stroke={color}
          strokeWidth="1.75"
          strokeLinejoin="round"
          strokeLinecap="round"
          points={points}
        />
      </svg>
    </div>
  );
}

export function MissionControlPage({
  groundState,
  history,
  selectedSat,
  onSendCommand,
  orbitData,
}: MissionControlPageProps) {
  const { telemetry, connected } = groundState;
  const latest = history[history.length - 1];
  const ledOn = telemetry.status.led === 'ON';
  const solarDeployed = telemetry.status.solar === 'DEPLOYED';
  const isAuto = telemetry.status.mode === 'AUTO';

  const subsystems = [
    { name: 'ADCS', detail: `P:${telemetry.pitch.toFixed(1)}° R:${telemetry.roll.toFixed(1)}°`, ok: true },
    { name: 'EPS', detail: `SOLAR: ${telemetry.status.solar}`, ok: solarDeployed },
    { name: 'OBC', detail: `MODE: ${telemetry.status.mode}`, ok: true },
    { name: 'COMMS', detail: connected ? '115200 BAUD LOCKED' : 'SIMULATION', ok: connected },
    { name: 'PAYLOAD', detail: `LED: ${telemetry.status.led}`, ok: ledOn },
  ];

  return (
    <div className="h-full flex flex-col gap-3 min-h-0">
      {/* Top KPI Strip */}
      <div className="grid grid-cols-4 gap-3 shrink-0">
        {[
          { label: 'TARGET', value: selectedSat, sub: `LEO · ${orbitData.source}`, accent: 'text-white', border: 'border-t-white/40' },
          { label: 'ALTITUDE', value: `${orbitData.alt_km} km`, sub: `VEL: ${orbitData.vel_kms} km/s`, accent: 'text-cyan-400', border: 'border-t-cyan-400/60' },
          { label: 'SUB-SAT POINT', value: `${orbitData.lat.toFixed(2)}°, ${orbitData.lon.toFixed(2)}°`, sub: '437.500 MHz', accent: 'text-emerald-400', border: 'border-t-emerald-400/60' },
          { label: 'NEXT AOS', value: '00:04:22', sub: 'MAX EL: 67.4°', accent: 'text-amber-400', border: 'border-t-amber-400/60' },
        ].map((kpi) => (
          <div key={kpi.label} className={`bg-[#111419] border border-[#1F242D] border-t-2 ${kpi.border} rounded px-3.5 py-2.5`}>
            <div className="font-display text-[11px] font-semibold uppercase tracking-widest text-[#8B949E]">
              {kpi.label}
            </div>
            <div className={`mt-0.5 text-lg font-mono-tabular font-bold truncate ${kpi.accent}`}>
              {kpi.value}
            </div>
            <div className="text-[10px] font-mono-tabular text-[#6E7681]">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Middle Row: Ground Track Map + Subsystem Health & Quick C2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 flex-1 min-h-0">
        {/* World Map Ground Track */}
        <div className="lg:col-span-2 bg-[#111419] border border-[#1F242D] rounded p-3 flex flex-col min-h-0">
          <div className="flex items-center justify-between mb-2 shrink-0">
            <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#E6EDF3] font-semibold">
              Ground Track // Sub-Satellite Projection
            </span>
            <span className="text-[11px] font-mono-tabular text-cyan-400">
              GS: 23.02°N, 72.57°E
            </span>
          </div>

          <div className="relative flex-1 min-h-0 bg-[#080A0D] border border-[#1F242D] rounded overflow-hidden">
            <WorldMap satLat={orbitData.lat} satLon={orbitData.lon} track={orbitData.track} />
          </div>
        </div>

        {/* Right Column: Subsystem Health + Quick ON/OFF Controls */}
        <div className="bg-[#111419] border border-[#1F242D] rounded p-2.5 flex flex-col justify-between min-h-0 overflow-y-auto">
          <div>
            <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#E6EDF3] font-semibold mb-1.5">
              Subsystem Health & C2
            </div>
            <div className="space-y-1">
              {subsystems.map((sub) => (
                <div
                  key={sub.name}
                  className="flex items-center justify-between px-2.5 py-1 bg-[#0E1116] border border-[#1F242D] rounded"
                >
                  <div>
                    <div className="text-[11px] font-mono-tabular font-semibold text-[#E6EDF3]">
                      {sub.name}
                    </div>
                    <div className="text-[10px] font-mono-tabular text-[#6E7681]">{sub.detail}</div>
                  </div>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      sub.ok ? 'bg-emerald-400' : 'bg-amber-400'
                    }`}
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Quick ON/OFF Uplink Buttons */}
          <div className="pt-2.5 mt-2 border-t border-[#1F242D] space-y-1.5 shrink-0">
            <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#6E7681]">
              Quick Uplink Controls
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => onSendCommand(ledOn ? 'LED_OFF' : 'LED_ON')}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded border text-[11px] font-mono-tabular font-semibold transition-colors ${
                  ledOn
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                    : 'bg-[#0E1116] border-[#2D3542] text-[#E6EDF3] hover:border-cyan-500/50'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {ledOn ? 'PAYLOAD: ON' : 'PAYLOAD: OFF'}
              </button>

              <button
                onClick={() => onSendCommand(solarDeployed ? 'SOLAR_RETRACT' : 'SOLAR_DEPLOY')}
                className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded border text-[11px] font-mono-tabular font-semibold transition-colors ${
                  solarDeployed
                    ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                    : 'bg-[#0E1116] border-[#2D3542] text-[#E6EDF3] hover:border-cyan-500/50'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
                {solarDeployed ? 'SOLAR: OUT' : 'SOLAR: IN'}
              </button>
            </div>
            <button
              onClick={() => onSendCommand(isAuto ? 'MODE_MANUAL' : 'MODE_AUTO')}
              className="w-full flex items-center justify-center gap-1.5 py-1.5 px-2 rounded border border-[#2D3542] bg-[#0E1116] hover:border-amber-500/50 text-[11px] font-mono-tabular text-[#8B949E] hover:text-[#E6EDF3] transition-colors"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              MODE: {telemetry.status.mode} (CLICK TO TOGGLE)
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Row: 4 Telemetry Plots */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 shrink-0">
        <MiniLineChart
          title="Pitch Attitude"
          unit="deg"
          value={telemetry.pitch.toFixed(1)}
          data={history.map((h) => h.pitch)}
          color="#06B6D4"
          min={-45}
          max={45}
        />
        <MiniLineChart
          title="Roll Attitude"
          unit="deg"
          value={telemetry.roll.toFixed(1)}
          data={history.map((h) => h.roll)}
          color="#22C55E"
          min={-45}
          max={45}
        />
        <MiniLineChart
          title="Solar LDR"
          unit="lux"
          value={String(telemetry.light)}
          data={history.map((h) => h.light)}
          color="#F59E0B"
          min={0}
          max={1024}
        />
        <MiniLineChart
          title="Downlink RSSI"
          unit="dBm"
          value={latest ? latest.rssi.toFixed(0) : '-84'}
          data={history.map((h) => h.rssi)}
          color="#E6EDF3"
          min={-110}
          max={-60}
        />
      </div>
    </div>
  );
}
