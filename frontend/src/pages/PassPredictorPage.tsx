import { useEffect, useState } from 'react';
import type { PassWindow } from '../types/telemetry';

interface PassPredictorPageProps {
  selectedSat: string;
}

export function PassPredictorPage({ selectedSat }: PassPredictorPageProps) {
  const [passes, setPasses] = useState<PassWindow[]>([]);
  const [station, setStation] = useState<string>('Ahmedabad, IN (23.0225°N, 72.5714°E)');

  useEffect(() => {
    fetch(`/api/passes?satellite=${encodeURIComponent(selectedSat)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.passes) setPasses(data.passes);
        if (data.station) setStation(data.station);
      })
      .catch(() => {});
  }, [selectedSat]);

  return (
    <div className="space-y-4">
      <div className="bg-[#111419] border border-[#1F242D] rounded p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-mono-tabular font-semibold text-[#E6EDF3]">
            PASS PREDICTOR // {selectedSat}
          </h2>
          <p className="text-xs font-mono-tabular text-[#6E7681] mt-0.5">
            Observer: {station}
          </p>
        </div>
        <span className="text-[11px] font-mono-tabular px-2.5 py-1 rounded bg-[#0E1116] border border-[#1F242D] text-[#8B949E]">
          MIN ELEVATION: 10.0°
        </span>
      </div>

      <div className="bg-[#111419] border border-[#1F242D] rounded overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1F242D] bg-[#0E1116] text-[11px] font-mono-tabular uppercase tracking-wider text-[#6E7681]">
                <th className="py-3 px-4">#</th>
                <th className="py-3 px-4">AOS (UTC)</th>
                <th className="py-3 px-4">LOS (UTC)</th>
                <th className="py-3 px-4">Duration</th>
                <th className="py-3 px-4">Max El</th>
                <th className="py-3 px-4">AOS Az</th>
                <th className="py-3 px-4">LOS Az</th>
                <th className="py-3 px-4">Quality</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F242D] text-xs font-mono-tabular">
              {passes.map((p) => (
                <tr key={p.id} className="hover:bg-[#161B22]/60 transition-colors">
                  <td className="py-3 px-4 text-[#6E7681]">0{p.id}</td>
                  <td className="py-3 px-4 text-[#E6EDF3]">{p.aos_utc}</td>
                  <td className="py-3 px-4 text-[#E6EDF3]">{p.los_utc}</td>
                  <td className="py-3 px-4 text-[#8B949E]">{p.duration_min} min</td>
                  <td className="py-3 px-4 text-cyan-400 font-semibold">{p.max_elevation_deg}°</td>
                  <td className="py-3 px-4 text-[#8B949E]">{p.aos_azimuth_deg}°</td>
                  <td className="py-3 px-4 text-[#8B949E]">{p.los_azimuth_deg}°</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] border ${
                        p.quality === 'EXCELLENT'
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                          : p.quality === 'GOOD'
                          ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
                          : 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                      }`}
                    >
                      {p.quality}
                    </span>
                  </td>
                </tr>
              ))}
              {passes.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-[#6E7681]">
                    Loading pass predictions...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
