import { writeFileSync } from "node:fs";
// circuito de prueba (~3,2 km) con horquilla y chicane, en formato Overpass "out geom"
const lat0 = 41.57, lon0 = 2.26, M = 600, pts = [];
for (let i = 0; i < M; i++) { const t = i / M * Math.PI * 2; let r = 1 + 0.18 * Math.cos(2 * t + 0.4) + 0.1 * Math.cos(3 * t) + 0.05 * Math.sin(5 * t); const x = 700 * r * Math.cos(t), y = 480 * r * Math.sin(t); pts.push([x, y]); }
const nodo = (p) => ({ lat: lat0 + p[1] / 110574, lon: lon0 + p[0] / (111320 * Math.cos(lat0 * Math.PI / 180)) });
const ids = pts.map((_, i) => 1000 + i), cut = [0, 200, 420, 600];
const ways = []; for (let w = 0; w < 3; w++) { const idx = []; for (let i = cut[w]; i <= cut[w + 1]; i++) idx.push(i % M); let g = idx.map((i) => nodo(pts[i])), n = idx.map((i) => ids[i]); if (w === 1) { g = g.reverse(); n = n.reverse(); } ways.push({ type: "way", id: 10 + w, nodes: n, tags: { highway: "raceway" }, geometry: g }); }
ways.push({ type: "way", id: 90, nodes: [1, 2], tags: { highway: "raceway", service: "pit_lane" }, geometry: [nodo([-300, -400]), nodo([300, -400])] });
const k = []; for (let i = 0; i <= 40; i++) { const t = i / 40 * Math.PI * 2; k.push(nodo([2000 + 120 * Math.cos(t), 120 * Math.sin(t)])); } ways.push({ type: "way", id: 91, nodes: k.map((_, i) => 5000 + i), tags: { highway: "raceway" }, geometry: k });
writeFileSync(new URL("osm_fixture.json", import.meta.url), JSON.stringify({ elements: ways }));
