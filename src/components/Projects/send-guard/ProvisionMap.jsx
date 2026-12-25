import { useEffect, useRef, useState } from 'react';
import { clusterPoints, hasLocation, project } from './provision';

export default function ProvisionMap({ records, selected, onSelect, origin }) {
  const ref = useRef(null);
  const drag = useRef(null);
  const [width, setWidth] = useState(700);
  const [zoom, setZoom] = useState(10);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState({ lat: 50.89, lng: -1.29 });
  const selectedRecord = records.find(s => s.id === selected);
  useEffect(() => {
    if (selectedRecord && hasLocation(selectedRecord)) {
      setView({ lat: selectedRecord.lat, lng: selectedRecord.lng });
      setOffset({ x: 0, y: 0 });
    }
  }, [selectedRecord?.id, selectedRecord?.lat, selectedRecord?.lng]);
  useEffect(() => { const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width)); observer.observe(ref.current); return () => observer.disconnect(); }, []);
  const center = project(view.lat, view.lng, zoom);
  const left = center.x - width / 2 + offset.x, top = center.y - 220 + offset.y;
  const tiles = [];
  for (let x = Math.floor(left / 256); x <= Math.floor((left + width) / 256); x++) {
    for (let y = Math.floor(top / 256); y <= Math.floor((top + 440) / 256); y++) {
      tiles.push(<img key={`${zoom}-${x}-${y}`} alt="" draggable="false" onError={() => setFailed(true)} src={`https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`} style={{ left: x * 256 - left, top: y * 256 - top }} />);
    }
  }
  const position = point => { const p = project(point.lat, point.lng, zoom); return { left: p.x - left, top: p.y - top }; };
  const changeZoom = delta => { setZoom(z => Math.min(16, Math.max(9, z + delta))); setOffset({ x: 0, y: 0 }); };
  const points = records.flatMap((record, i) => {
    if (!hasLocation(record) || record.id === selected) return [];
    const p = position(record);
    return p.left >= 18 && p.left <= width - 18 && p.top >= 18 && p.top <= 410
      ? [{ record, number: i + 1, x: p.left, y: p.top }] : [];
  });
  const clusters = clusterPoints(points);
  const [expanded, setExpanded] = useState(null);
  useEffect(() => { setExpanded(null); }, [zoom, offset.x, offset.y, records.map(s => s.id).join(',')]);
  const reset = () => { setOffset({ x: 0, y: 0 }); setZoom(10); setView({ lat: 50.89, lng: -1.29 }); };
  return <section className="sg-panel" aria-label="South Hampshire map">
    <div className="sg-row"><h2>South Hampshire</h2><span className="sg-muted">GIAS locations · {records.filter(hasLocation).length} mapped records</span></div>
    <p className="sg-muted">Drag to pan. Use zoom controls or focus the map and use arrow keys.</p>
    <div className="sg-map" ref={ref} tabIndex={0} aria-label="Interactive map. Arrow keys pan, plus and minus zoom." onKeyDown={e => {
      const directions = { ArrowLeft: [-80, 0], ArrowRight: [80, 0], ArrowUp: [0, -80], ArrowDown: [0, 80] };
      if (directions[e.key]) { e.preventDefault(); const [x, y] = directions[e.key]; setOffset(o => ({ x: o.x + x, y: o.y + y })); }
      if (e.key === '+' || e.key === '=') changeZoom(1); if (e.key === '-') changeZoom(-1);
    }} onPointerDown={e => { if (e.target.closest('button,a')) return; drag.current = { x: e.clientX, y: e.clientY, offset }; e.currentTarget.setPointerCapture(e.pointerId); }} onPointerMove={e => { if (drag.current) setOffset({ x: drag.current.offset.x + drag.current.x - e.clientX, y: drag.current.offset.y + drag.current.y - e.clientY }); }} onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }}>
      {tiles}
      <span className="sg-origin" title={`Search centre: ${origin.name}`} style={position(origin)}>◎</span>
      {clusters.map(cluster => cluster.members.length === 1
        ? <button key={cluster.members[0].record.id} className="sg-pin" style={{ left: cluster.x, top: cluster.y }} aria-label={`View ${cluster.members[0].record.name}`} title={cluster.members[0].record.name} onClick={() => onSelect(cluster.members[0].record.id)}>{cluster.members[0].number}</button>
        : <button key={cluster.members.map(p => p.record.id).join('-')} className="sg-pin sg-cluster" style={{ left: cluster.x, top: cluster.y }} aria-label={`Explore group of ${cluster.members.length} establishments`} onClick={() => {
          if (zoom < 16) {
            setView({ lat: cluster.members.reduce((n, p) => n + p.record.lat, 0) / cluster.members.length, lng: cluster.members.reduce((n, p) => n + p.record.lng, 0) / cluster.members.length });
            setOffset({ x: 0, y: 0 }); setZoom(z => Math.min(16, z + 2));
          } else setExpanded(cluster.members);
        }}>{cluster.members.length}</button>)}
      {selectedRecord && hasLocation(selectedRecord) && <button className="sg-pin is-selected" style={position(selectedRecord)} aria-label={`View ${selectedRecord.name}`} onClick={() => onSelect(selectedRecord.id)}>{records.findIndex(s => s.id === selected) + 1}</button>}
      {expanded && <div className="sg-map-list"><button onClick={() => setExpanded(null)}>Close map group</button>{expanded.map(p => <button key={p.record.id} onClick={() => { onSelect(p.record.id); setExpanded(null); }}>{p.record.name}</button>)}</div>}
      <div className="sg-map-controls"><button aria-label="Zoom in" onClick={() => changeZoom(1)} disabled={zoom === 16}>+</button><button aria-label="Zoom out" onClick={() => changeZoom(-1)} disabled={zoom === 9}>−</button><button onClick={reset}>Reset map</button></div>
      <a className="sg-attribution" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a>
    </div>
    {failed && <p role="status">Map tiles could not load. Institution markers remain available; use the matching numbered list for discovery.</p>}
    <p className="sg-muted">◎ Search centre · Solid pins show result numbers; outlined groups show a count. Select a group to zoom in. {records.filter(s => !hasLocation(s)).length} records have no coordinates and remain in the results list. Locations are approximate school-site points, not entrances. Pan to see settings outside the current view.</p>
    <p className="sg-muted">Seven southern Hampshire districts, including Southampton and Portsmouth, form the study area; this is not an administrative county boundary.</p>
  </section>;
}
