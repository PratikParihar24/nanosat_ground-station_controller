import { useEffect, useState } from 'react';
import { FileSpreadsheet } from 'lucide-react';
import type { VaultLogItem } from '../types/telemetry';

export function DataVaultPage() {
  const [logs, setLogs] = useState<VaultLogItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);

  useEffect(() => {
    fetch('/api/vault/logs')
      .then((r) => r.json())
      .then((data) => {
        if (data.logs) {
          setLogs(data.logs);
          if (data.logs.length > 0 && !selectedId) {
            setSelectedId(data.logs[0].id);
          }
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    fetch(`/api/vault/preview?id=${encodeURIComponent(selectedId)}&limit=40`)
      .then((r) => r.json())
      .then((data) => {
        setHeaders(data.headers || []);
        setRows(data.rows || []);
      })
      .catch(() => {});
  }, [selectedId]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      {/* File List */}
      <div className="bg-[#111419] border border-[#1F242D] rounded p-4 flex flex-col max-h-[600px]">
        <div className="text-xs font-mono-tabular uppercase tracking-wider text-[#8B949E] mb-3">
          Black Box Vault // CSV Logs
        </div>
        <div className="space-y-1.5 overflow-y-auto flex-1 pr-1">
          {logs.map((log) => (
            <button
              key={log.id}
              onClick={() => setSelectedId(log.id)}
              className={`w-full text-left p-2.5 rounded border transition-colors flex items-start gap-2.5 ${
                selectedId === log.id
                  ? 'bg-[#161B22] border-cyan-500/40 text-[#E6EDF3]'
                  : 'bg-[#0E1116] border-[#1F242D] text-[#8B949E] hover:border-[#2D3542]'
              }`}
            >
              <FileSpreadsheet className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-mono-tabular font-medium text-[#E6EDF3] truncate">
                  {log.filename}
                </div>
                <div className="text-[10px] font-mono-tabular flex justify-between items-center mt-1">
                  <span
                    className={`px-1.5 py-0.5 rounded border ${
                      log.folder === 'hil_side'
                        ? 'bg-cyan-500/10 border-cyan-500/30 text-cyan-300'
                        : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                    }`}
                  >
                    {log.folder}
                  </span>
                  <span className="text-[#8B949E]">{(log.size_bytes / 1024).toFixed(1)} KB</span>
                </div>
              </div>
            </button>
          ))}
          {logs.length === 0 && (
            <div className="text-xs font-mono-tabular text-[#6E7681] py-6 text-center">
              No telemetry logs found.
            </div>
          )}
        </div>
      </div>

      {/* CSV Preview */}
      <div className="lg:col-span-2 bg-[#111419] border border-[#1F242D] rounded overflow-hidden flex flex-col max-h-[600px]">
        <div className="px-4 py-3 border-b border-[#1F242D] bg-[#0E1116] flex items-center justify-between">
          <span className="text-xs font-mono-tabular text-[#E6EDF3] truncate">
            {selectedId || 'Select a log file'}
          </span>
          <span className="text-[10px] font-mono-tabular text-[#6E7681]">
            SHOWING FIRST {rows.length} ROWS
          </span>
        </div>
        <div className="overflow-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1F242D] bg-[#0E1116] text-[10px] font-mono-tabular uppercase text-[#6E7681]">
                {headers.map((h, i) => (
                  <th key={i} className="py-2 px-3 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F242D] text-[11px] font-mono-tabular">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-[#161B22]/50">
                  {row.map((cell, cIdx) => {
                    const val = cell.trim().toUpperCase();
                    const colorClass =
                      val === 'ON' || val === 'DEPLOYED'
                        ? 'text-emerald-400 font-semibold'
                        : val === 'AUTO'
                        ? 'text-cyan-400 font-semibold'
                        : val === 'MANUAL'
                        ? 'text-amber-400'
                        : 'text-[#C9D1D9]';
                    return (
                      <td key={cIdx} className={`py-1.5 px-3 whitespace-nowrap ${colorClass}`}>
                        {cell}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
