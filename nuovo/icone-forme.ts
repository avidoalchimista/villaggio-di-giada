import * as THREE from 'three';
/** Una fiamma a goccia un po' storta. */
export function tornitaCaramella() {
  const g = new THREE.LatheGeometry(new THREE.SplineCurve([[0.001, 0], [0.24, 0.05], [0.37, 0.24], [0.33, 0.5], [0.19, 0.76], [0.07, 0.98], [0.001, 1.1]].map(([a, b]) => new THREE.Vector2(a, b))).getPoints(30).map((v) => new THREE.Vector2(Math.max(0.001, v.x), v.y)), 36), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); p.setX(i, p.getX(i) + Math.sin(y * 4.2) * 0.06 * y); p.setZ(i, p.getZ(i) * 0.8); } g.computeVertexNormals(); return g;
}
