import { useMemo, useState } from 'react';
import { geoEquirectangular, geoPath, geoGraticule } from 'd3-geo';
import { feature } from 'topojson-client';
import type { Topology, GeometryCollection } from 'topojson-specification';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import worldData from 'world-atlas/countries-110m.json';

interface WorldMapProps {
  satLat?: number;
  satLon?: number;
  track?: [number, number][];
}

export function WorldMap({ satLat = 12.0, satLon = 24.0, track = [] }: WorldMapProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  const { countries, graticulePath, projection } = useMemo(() => {
    const proj = geoEquirectangular().fitSize([800, 360], { type: 'Sphere' });
    const pathGen = geoPath(proj);
    const topo = worldData as unknown as Topology<{
      countries: GeometryCollection;
    }>;
    const geo = feature(topo, topo.objects.countries);
    const grat = pathGen(geoGraticule().step([30, 30])()) || '';
    const countryPaths = geo.features.map((f, idx) => ({
      id: f.id ?? idx,
      d: pathGen(f) || '',
    }));
    return { countries: countryPaths, graticulePath: grat, projection: proj };
  }, []);

  const gsCoords = projection([72.5714, 23.0225]) || [560, 134];
  const satCoords = projection([satLon, satLat]) || [453, 156];

  const trackPoints = track
    .map((pt) => projection(pt))
    .filter((p): p is [number, number] => p !== null);

  const trackPath =
    trackPoints.length > 1
      ? trackPoints
          .map((p, i) => {
            if (i === 0) return `M ${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
            const prev = trackPoints[i - 1];
            // Break line on antimeridian wrap
            if (Math.abs(p[0] - prev[0]) > 300) {
              return `M ${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
            }
            return `L ${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
          })
          .join(' ')
      : '';

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    setZoom((z) => Math.min(6, Math.max(1, Number((z + delta).toFixed(2)))));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };

  const handleMouseUp = () => setDragging(false);

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  return (
    <div
      className="relative w-full h-full overflow-hidden cursor-grab active:cursor-grabbing select-none"
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
    >
      {/* Zoom / Pan Controls */}
      <div className="absolute top-2 right-2 z-10 flex items-center gap-1 bg-[#0E1116]/90 border border-[#1F242D] rounded p-1">
        <button
          onClick={() => setZoom((z) => Math.min(6, z + 0.5))}
          title="Zoom In"
          className="p-1 rounded hover:bg-[#1F242D] text-[#8B949E] hover:text-white"
        >
          <ZoomIn className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => setZoom((z) => Math.max(1, z - 0.5))}
          title="Zoom Out"
          className="p-1 rounded hover:bg-[#1F242D] text-[#8B949E] hover:text-white"
        >
          <ZoomOut className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={resetView}
          title="Reset View"
          className="p-1 rounded hover:bg-[#1F242D] text-[#8B949E] hover:text-white"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <span className="text-[10px] font-mono-tabular text-[#6E7681] px-1">
          {zoom.toFixed(1)}x
        </span>
      </div>

      <svg
        viewBox="0 0 800 360"
        className="w-full h-full transition-transform duration-75"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          transformOrigin: 'center center',
        }}
      >
        <path d={graticulePath} fill="none" stroke="#141820" strokeWidth="0.75" />

        <g fill="#151B23" stroke="#252E3B" strokeWidth="0.6">
          {countries.map((c) => (
            <path key={c.id} d={c.d} />
          ))}
        </g>

        {trackPath && (
          <path
            d={trackPath}
            fill="none"
            stroke="#06B6D4"
            strokeWidth="1.75"
            strokeDasharray="4 4"
          />
        )}

        {/* Ahmedabad Ground Station */}
        <circle
          cx={gsCoords[0]}
          cy={gsCoords[1]}
          r="24"
          fill="#22C55E"
          fillOpacity="0.07"
          stroke="#22C55E"
          strokeOpacity="0.4"
        />
        <circle cx={gsCoords[0]} cy={gsCoords[1]} r="3.5" fill="#22C55E" />
        <text
          x={gsCoords[0] + 7}
          y={gsCoords[1] - 5}
          fill="#E6EDF3"
          fontSize="9"
          fontFamily="JetBrains Mono"
          fontWeight="600"
        >
          AHMEDABAD GS
        </text>

        {/* Live Satellite Footprint & Marker */}
        <circle
          cx={satCoords[0]}
          cy={satCoords[1]}
          r="30"
          fill="#06B6D4"
          fillOpacity="0.08"
          stroke="#06B6D4"
          strokeOpacity="0.4"
          strokeDasharray="3 3"
        />
        <circle cx={satCoords[0]} cy={satCoords[1]} r="4.5" fill="#06B6D4" />
      </svg>
    </div>
  );
}
