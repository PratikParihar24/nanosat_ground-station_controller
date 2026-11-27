import { useEffect, useState } from 'react';
import { Radio, Satellite } from 'lucide-react';

interface TopBarProps {
  connected: boolean;
  selectedSat: string;
  onSelectSat: (sat: string) => void;
  satellites: string[];
  dataSourceMode: 'SIM' | 'HIL';
  onToggleDataSource: (mode: 'SIM' | 'HIL') => void;
  telemetryEnabled: boolean;
  onToggleTelemetry: () => void;
}

export function TopBar({
  connected,
  selectedSat,
  onSelectSat,
  satellites,
  dataSourceMode,
  onToggleDataSource,
  telemetryEnabled,
  onToggleTelemetry,
}: TopBarProps) {
  const [utcTime, setUtcTime] = useState<string>('');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setUtcTime(now.toISOString().slice(11, 19) + ' UTC');
    };
    updateClock();
    const timer = setInterval(updateClock, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="h-14 border-b border-[#1F242D] bg-[#0E1116]/90 backdrop-blur-sm px-5 flex items-center justify-between shrink-0">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-2 h-2 rounded-full bg-cyan-400" />
          <span className="font-mono-tabular text-sm font-semibold tracking-wider text-[#E6EDF3]">
            NGSC // MISSION CONTROL
          </span>
        </div>
        <span className="text-[#2D3542] text-xs">|</span>
        <div className="flex items-center gap-2 text-xs text-[#8B949E]">
          <Satellite className="w-3.5 h-3.5 text-[#8B949E]" />
          <select
            value={selectedSat}
            onChange={(e) => onSelectSat(e.target.value)}
            className="bg-[#111419] border border-[#1F242D] rounded px-2 py-1 text-xs font-mono-tabular text-[#E6EDF3] focus:outline-none focus:border-cyan-500/60"
          >
            {satellites.map((sat) => (
              <option key={sat} value={sat}>
                {sat}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {/* SIM vs HIL Mode Switcher */}
        <div className="flex items-center bg-[#111419] border border-[#1F242D] rounded p-0.5 text-[11px] font-mono-tabular">
          <button
            onClick={() => onToggleDataSource('SIM')}
            className={`px-2 py-0.5 rounded transition-colors ${
              dataSourceMode === 'SIM'
                ? 'bg-cyan-500/20 text-cyan-300 font-semibold'
                : 'text-[#6E7681] hover:text-[#E6EDF3]'
            }`}
          >
            SIM
          </button>
          <button
            onClick={() => onToggleDataSource('HIL')}
            className={`px-2 py-0.5 rounded transition-colors ${
              dataSourceMode === 'HIL'
                ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
                : 'text-[#6E7681] hover:text-[#E6EDF3]'
            }`}
          >
            HIL (USB)
          </button>
        </div>

        {/* Telemetry Stream ON / OFF */}
        <button
          onClick={onToggleTelemetry}
          className={`px-2.5 py-1 rounded border text-[11px] font-mono-tabular font-semibold transition-colors ${
            telemetryEnabled
              ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300'
              : 'bg-[#111419] border-[#2D3542] text-[#6E7681] hover:text-[#E6EDF3]'
          }`}
        >
          {telemetryEnabled ? 'TELEM: ON' : 'TELEM: OFF'}
        </button>

        <div className="font-mono-tabular text-xs text-[#8B949E] bg-[#111419] border border-[#1F242D] px-2.5 py-1 rounded">
          {utcTime}
        </div>

        <div
          className={`flex items-center gap-2 px-2.5 py-1 rounded border text-xs font-mono-tabular ${
            connected
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
              : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
          }`}
        >
          <Radio className="w-3.5 h-3.5" />
          <span>{connected ? 'LINK: LOCKED · 437.5 MHz' : 'LINK: STANDBY / SIM'}</span>
        </div>
      </div>
    </header>
  );
}
