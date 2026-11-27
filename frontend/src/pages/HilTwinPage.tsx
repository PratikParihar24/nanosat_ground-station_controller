import { useState } from 'react';
import { Send, Power, Sun, ShieldCheck } from 'lucide-react';
import type { GroundState } from '../types/telemetry';

interface HilTwinPageProps {
  groundState: GroundState;
  onSendCommand: (action: string) => Promise<void>;
  commandLog: { time: string; cmd: string; status: string }[];
}

export function HilTwinPage({ groundState, onSendCommand, commandLog }: HilTwinPageProps) {
  const { telemetry } = groundState;
  const [customCmd, setCustomCmd] = useState('');

  const ledOn = telemetry.status.led === 'ON';
  const solarDeployed = telemetry.status.solar === 'DEPLOYED';
  const isAuto = telemetry.status.mode === 'AUTO';

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customCmd.trim()) return;
    await onSendCommand(customCmd.trim());
    setCustomCmd('');
  };

  return (
    <div className="h-full grid grid-cols-1 lg:grid-cols-3 gap-3 min-h-0">
      {/* 3D CubeSat Digital Twin */}
      <div className="lg:col-span-2 bg-[#111419] border border-[#1F242D] rounded p-3.5 flex flex-col min-h-0">
        <div className="flex items-center justify-between mb-2 shrink-0">
          <span className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#E6EDF3] font-semibold">
            HIL Digital Twin // 3D CubeSat Telemetry Model
          </span>
          <span className="text-[11px] font-mono-tabular text-cyan-400">
            PITCH {telemetry.pitch.toFixed(1)}° · ROLL {telemetry.roll.toFixed(1)}°
          </span>
        </div>

        {/* 3D Viewport */}
        <div className="flex-1 min-h-0 bg-[#080A0D] border border-[#1F242D] rounded flex items-center justify-center relative overflow-hidden">
          {/* Subtle crosshair */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
            <div className="w-64 h-64 rounded-full border border-dashed border-[#1F242D]" />
          </div>

          <div style={{ perspective: '900px' }} className="flex items-center justify-center">
            <div
              className="relative w-24 h-36 transition-transform duration-150"
              style={{
                transformStyle: 'preserve-3d',
                transform: `rotateX(${telemetry.pitch}deg) rotateZ(${telemetry.roll}deg) rotateY(28deg)`,
              }}
            >
              {/* Antenna Mast (+Y top) */}
              <div
                style={{ transform: 'translateY(-44px) translateZ(0px)' }}
                className="absolute left-1/2 -translate-x-1/2 w-0.5 h-11 bg-cyan-400/80"
              >
                <div className="w-2 h-2 rounded-full bg-cyan-300 -ml-[3px] -mt-1" />
              </div>

              {/* Left Solar Wing */}
              <div
                style={{
                  transformOrigin: 'right center',
                  transform: `translateX(-112px) translateY(16px) rotateY(${solarDeployed ? 0 : 88}deg)`,
                }}
                className="absolute w-28 h-24 border border-cyan-400/60 bg-[#0D1926]/90 transition-transform duration-500 grid grid-cols-3 grid-rows-4 gap-0.5 p-1"
              >
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="bg-cyan-500/20 border border-cyan-400/30" />
                ))}
              </div>

              {/* Right Solar Wing */}
              <div
                style={{
                  transformOrigin: 'left center',
                  transform: `translateX(96px) translateY(16px) rotateY(${solarDeployed ? 0 : -88}deg)`,
                }}
                className="absolute w-28 h-24 border border-cyan-400/60 bg-[#0D1926]/90 transition-transform duration-500 grid grid-cols-3 grid-rows-4 gap-0.5 p-1"
              >
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="bg-cyan-500/20 border border-cyan-400/30" />
                ))}
              </div>

              {/* CubeSat Bus Faces */}
              {/* Front (+Z) with Payload LED */}
              <div
                style={{ transform: 'translateZ(48px)' }}
                className="absolute inset-0 border-2 border-[#3B4656] bg-[#141922]/95 flex flex-col items-center justify-between p-2.5"
              >
                <span className="text-[9px] font-mono-tabular text-[#6E7681]">NGSC-1U</span>
                {/* Payload LED Beacon */}
                <div className="flex flex-col items-center gap-1">
                  <div
                    className={`w-4 h-4 rounded-full border transition-all duration-200 ${
                      ledOn
                        ? 'bg-emerald-400 border-emerald-200 shadow-[0_0_14px_#22C55E]'
                        : 'bg-[#1F242D] border-[#2D3542]'
                    }`}
                  />
                  <span className="text-[8px] font-mono-tabular text-[#8B949E]">
                    LED {ledOn ? 'ON' : 'OFF'}
                  </span>
                </div>
                <div className="w-full h-1.5 bg-[#1F242D] rounded-sm" />
              </div>

              {/* Back (-Z) */}
              <div
                style={{ transform: 'rotateY(180deg) translateZ(48px)' }}
                className="absolute inset-0 border border-[#2D3542] bg-[#10141B]/95"
              />
              {/* Right (+X) */}
              <div
                style={{ transform: 'rotateY(90deg) translateZ(48px)' }}
                className="absolute inset-0 border border-[#2D3542] bg-[#12161E]/95"
              />
              {/* Left (-X) */}
              <div
                style={{ transform: 'rotateY(-90deg) translateZ(48px)' }}
                className="absolute inset-0 border border-[#2D3542] bg-[#12161E]/95"
              />
              {/* Top (+Y) */}
              <div
                style={{ transform: 'rotateX(90deg) translateZ(48px)', height: '96px' }}
                className="absolute inset-x-0 top-0 border border-[#2D3542] bg-[#161B24]/95"
              />
              {/* Bottom (-Y) */}
              <div
                style={{ transform: 'rotateX(-90deg) translateZ(96px)', height: '96px' }}
                className="absolute inset-x-0 top-0 border border-[#2D3542] bg-[#0D1016]/95"
              />
            </div>
          </div>

          {/* Bottom Telemetry Overlay */}
          <div className="absolute bottom-3 left-3 right-3 flex justify-between text-[11px] font-mono-tabular">
            <span className={solarDeployed ? 'text-cyan-400' : 'text-[#6E7681]'}>
              SOLAR ARRAY: {telemetry.status.solar}
            </span>
            <span className="text-amber-400">LDR: {telemetry.light} / 1024</span>
            <span className={ledOn ? 'text-emerald-400' : 'text-[#6E7681]'}>
              PAYLOAD LED: {telemetry.status.led}
            </span>
          </div>
        </div>
      </div>

      {/* Command Uplink Console */}
      <div className="bg-[#111419] border border-[#1F242D] rounded p-3.5 flex flex-col gap-3 min-h-0">
        <div className="text-[11px] font-mono-tabular uppercase tracking-wider text-[#E6EDF3] font-semibold">
          Command Uplink Console
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onSendCommand('LED_ON')}
            className={`py-2 px-2.5 rounded border text-[11px] font-mono-tabular font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              ledOn
                ? 'bg-emerald-500/20 border-emerald-500/60 text-emerald-300'
                : 'bg-[#0E1116] border-[#1F242D] text-[#E6EDF3] hover:border-emerald-500/40'
            }`}
          >
            <Power className="w-3.5 h-3.5" /> LED ON
          </button>
          <button
            onClick={() => onSendCommand('LED_OFF')}
            className={`py-2 px-2.5 rounded border text-[11px] font-mono-tabular font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              !ledOn
                ? 'bg-[#161B22] border-[#3B4656] text-white'
                : 'bg-[#0E1116] border-[#1F242D] text-[#8B949E] hover:border-[#3B4656]'
            }`}
          >
            LED OFF
          </button>
          <button
            onClick={() => onSendCommand('SOLAR_DEPLOY')}
            className={`py-2 px-2.5 rounded border text-[11px] font-mono-tabular font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              solarDeployed
                ? 'bg-cyan-500/20 border-cyan-500/60 text-cyan-300'
                : 'bg-[#0E1116] border-[#1F242D] text-[#E6EDF3] hover:border-cyan-500/40'
            }`}
          >
            <Sun className="w-3.5 h-3.5" /> DEPLOY SOLAR
          </button>
          <button
            onClick={() => onSendCommand('SOLAR_RETRACT')}
            className={`py-2 px-2.5 rounded border text-[11px] font-mono-tabular font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              !solarDeployed
                ? 'bg-[#161B22] border-[#3B4656] text-white'
                : 'bg-[#0E1116] border-[#1F242D] text-[#8B949E] hover:border-[#3B4656]'
            }`}
          >
            RETRACT SOLAR
          </button>
          <button
            onClick={() => onSendCommand('MODE_AUTO')}
            className={`py-2 px-2.5 rounded border text-[11px] font-mono-tabular font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              isAuto
                ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                : 'bg-[#0E1116] border-[#1F242D] text-[#8B949E]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" /> MODE AUTO
          </button>
          <button
            onClick={() => onSendCommand('MODE_MANUAL')}
            className={`py-2 px-2.5 rounded border text-[11px] font-mono-tabular font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              !isAuto
                ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                : 'bg-[#0E1116] border-[#1F242D] text-[#8B949E]'
            }`}
          >
            MODE MANUAL
          </button>
        </div>

        <form onSubmit={handleCustomSubmit} className="flex gap-2">
          <input
            type="text"
            value={customCmd}
            onChange={(e) => setCustomCmd(e.target.value)}
            placeholder="Custom command..."
            className="flex-1 bg-[#0B0D10] border border-[#1F242D] rounded px-2.5 py-1.5 text-xs font-mono-tabular text-[#E6EDF3] focus:outline-none focus:border-cyan-500/50"
          />
          <button
            type="submit"
            className="px-3 py-1.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25 transition-colors"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>

        <div className="flex-1 min-h-0 bg-[#0B0D10] border border-[#1F242D] rounded p-2.5 overflow-y-auto font-mono-tabular text-[11px] space-y-1">
          {commandLog.map((entry, idx) => (
            <div key={idx} className="flex justify-between gap-2">
              <span className="text-[#6E7681]">[{entry.time}]</span>
              <span className="text-[#E6EDF3] flex-1 truncate">{entry.cmd}</span>
              <span className={entry.status === 'success' ? 'text-emerald-400' : 'text-amber-400'}>
                {entry.status.toUpperCase()}
              </span>
            </div>
          ))}
          {commandLog.length === 0 && (
            <div className="text-[#6E7681]">Awaiting uplink commands...</div>
          )}
        </div>
      </div>
    </div>
  );
}
