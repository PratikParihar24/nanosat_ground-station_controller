import { Activity, CalendarClock, Database, Cpu } from 'lucide-react';
import type { PageId } from '../types/telemetry';

interface SidebarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
}

const NAV_ITEMS: { id: PageId; label: string; sub: string; icon: typeof Activity }[] = [
  { id: 'mission-control', label: 'Mission Control', sub: 'Orbital & Telemetry', icon: Activity },
  { id: 'pass-predictor', label: 'Pass Predictor', sub: 'AOS / LOS Windows', icon: CalendarClock },
  { id: 'data-vault', label: 'Data Vault', sub: 'Black Box CSVs', icon: Database },
  { id: 'hil-twin', label: 'HIL Digital Twin', sub: '3D Attitude & C2', icon: Cpu },
];

export function Sidebar({ activePage, onNavigate }: SidebarProps) {
  return (
    <aside className="w-56 border-r border-[#1F242D] bg-[#0E1116]/80 flex flex-col justify-between shrink-0">
      <div className="p-3 space-y-1">
        <div className="px-2.5 py-1.5 text-[10px] font-mono-tabular uppercase tracking-widest text-[#6E7681]">
          Operations
        </div>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-2.5 py-2 rounded text-left transition-colors border ${
                isActive
                  ? 'bg-[#161B22] border-[#2D3542] text-[#E6EDF3]'
                  : 'border-transparent text-[#8B949E] hover:bg-[#111419] hover:text-[#E6EDF3]'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-cyan-400' : 'text-[#6E7681]'}`} />
              <div className="min-w-0">
                <div className="text-xs font-medium truncate">{item.label}</div>
                <div className="text-[10px] font-mono-tabular text-[#6E7681] truncate">{item.sub}</div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="p-3 border-t border-[#1F242D] text-[11px] font-mono-tabular text-[#6E7681] space-y-1">
        <div className="flex justify-between">
          <span>GS LOC</span>
          <span className="text-[#8B949E]">23.02°N 72.57°E</span>
        </div>
        <div className="flex justify-between">
          <span>STATION</span>
          <span className="text-[#8B949E]">AHMEDABAD</span>
        </div>
        <div className="flex justify-between">
          <span>BUILD</span>
          <span className="text-[#8B949E]">NGSC V3.0</span>
        </div>
      </div>
    </aside>
  );
}
