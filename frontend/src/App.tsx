import { useEffect, useState } from 'react';
import { TopBar } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { MissionControlPage } from './pages/MissionControlPage';
import { PassPredictorPage } from './pages/PassPredictorPage';
import { DataVaultPage } from './pages/DataVaultPage';
import { HilTwinPage } from './pages/HilTwinPage';
import type { GroundState, PageId, TelemetryPoint } from './types/telemetry';

const DEFAULT_STATE: GroundState = {
  connected: false,
  last_packet_time: 0,
  telemetry: {
    pitch: 0,
    roll: 0,
    accel_z: 9.8,
    light: 640,
    status: { led: 'OFF', solar: 'DEPLOYED', mode: 'AUTO' },
  },
};

export interface OrbitData {
  lat: number;
  lon: number;
  alt_km: number;
  vel_kms: number;
  track: [number, number][];
  source: string;
}

export function App() {
  const [activePage, setActivePage] = useState<PageId>('mission-control');
  const [selectedSat, setSelectedSat] = useState<string>('ISS (ZARYA)');
  const [satellites, setSatellites] = useState<string[]>(['ISS (ZARYA)', 'GTUSAT-1', 'NOAA 19']);
  const [groundState, setGroundState] = useState<GroundState>(DEFAULT_STATE);
  const [history, setHistory] = useState<TelemetryPoint[]>([]);
  const [commandLog, setCommandLog] = useState<{ time: string; cmd: string; status: string }[]>([]);
  const [dataSourceMode, setDataSourceMode] = useState<'SIM' | 'HIL'>('SIM');
  const [telemetryEnabled, setTelemetryEnabled] = useState<boolean>(true);
  const [orbitData, setOrbitData] = useState<OrbitData>({
    lat: 12.0,
    lon: 24.0,
    alt_km: 418.4,
    vel_kms: 7.66,
    track: [],
    source: 'SGP4',
  });

  useEffect(() => {
    fetch('/api/satellites')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.satellites) && data.satellites.length > 0) {
          setSatellites(data.satellites.map((s: { name: string }) => s.name));
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!telemetryEnabled) return;
    const poll = () => {
      fetch('/status')
        .then((r) => r.json())
        .then((data: GroundState) => {
          setGroundState(data);
          setHistory((prev) => [
            ...prev.slice(-39),
            {
              time: new Date().toISOString().slice(11, 19),
              pitch: data.telemetry.pitch,
              roll: data.telemetry.roll,
              light: data.telemetry.light,
              voltage: 7.4 + Math.sin(Date.now() / 3000) * 0.15,
              rssi: -82 + Math.cos(Date.now() / 2000) * 4,
            },
          ]);
        })
        .catch(() => {});
    };
    poll();
    const id = setInterval(poll, 500);
    return () => clearInterval(id);
  }, [telemetryEnabled]);

  useEffect(() => {
    const fetchOrbit = () => {
      fetch(`/api/orbit/live?satellite=${encodeURIComponent(selectedSat)}`)
        .then((r) => r.json())
        .then((data) => {
          if (typeof data.lat === 'number') setOrbitData(data);
        })
        .catch(() => {});
    };
    fetchOrbit();
    const id = setInterval(fetchOrbit, 3000);
    return () => clearInterval(id);
  }, [selectedSat]);

  const handleToggleDataSource = async (mode: 'SIM' | 'HIL') => {
    setDataSourceMode(mode);
    try {
      await fetch('/api/mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode }),
      });
    } catch {
      // ignore
    }
  };

  const handleSendCommand = async (action: string) => {
    const time = new Date().toISOString().slice(11, 19);
    try {
      const res = await fetch('/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      });
      const data = await res.json();
      setCommandLog((prev) => [{ time, cmd: action, status: data.status || 'sent' }, ...prev.slice(0, 29)]);
    } catch {
      setCommandLog((prev) => [{ time, cmd: action, status: 'offline' }, ...prev.slice(0, 29)]);
    }
  };

  return (
    <div className="h-screen overflow-hidden flex flex-col">
      <TopBar
        connected={groundState.connected}
        selectedSat={selectedSat}
        onSelectSat={setSelectedSat}
        satellites={satellites}
        dataSourceMode={dataSourceMode}
        onToggleDataSource={handleToggleDataSource}
        telemetryEnabled={telemetryEnabled}
        onToggleTelemetry={() => setTelemetryEnabled((v) => !v)}
      />
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar activePage={activePage} onNavigate={setActivePage} />
        <main className="flex-1 p-3.5 overflow-hidden flex flex-col min-h-0">
          {activePage === 'mission-control' && (
            <MissionControlPage
              groundState={groundState}
              history={history}
              selectedSat={selectedSat}
              onSendCommand={handleSendCommand}
              orbitData={orbitData}
            />
          )}
          {activePage === 'pass-predictor' && <PassPredictorPage selectedSat={selectedSat} />}
          {activePage === 'data-vault' && <DataVaultPage />}
          {activePage === 'hil-twin' && (
            <HilTwinPage
              groundState={groundState}
              onSendCommand={handleSendCommand}
              commandLog={commandLog}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
