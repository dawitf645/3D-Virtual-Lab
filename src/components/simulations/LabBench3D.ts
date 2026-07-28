import * as THREE from 'three';

/**
 * Creates a photorealistic 3D Laboratory Bench / Workbench with polished surface,
 * metallic frame legs, calibration grid, and subtle lighting accents.
 */
export function createLaboratoryBench(
  scene: THREE.Scene,
  width = 14,
  height = 0.4,
  depth = 9,
  posY = -1.5
): THREE.Group {
  const benchGroup = new THREE.Group();
  benchGroup.name = 'LaboratoryBenchGroup';

  // 1. High-end Polished Composite / Granite Lab Table Top
  const tableGeo = new THREE.BoxGeometry(width, height, depth);
  const tableMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a, // Deep slate dark blue-gray
    roughness: 0.2,
    metalness: 0.15,
    clearcoat: 0.8,
    clearcoatRoughness: 0.1,
    reflectivity: 0.9,
  });

  const tableTop = new THREE.Mesh(tableGeo, tableMat);
  tableTop.position.set(0, posY, 0);
  tableTop.receiveShadow = true;
  tableTop.castShadow = true;
  benchGroup.add(tableTop);

  // 2. Beveled Metallic Edge Trim
  const edgeGeo = new THREE.BoxGeometry(width + 0.1, 0.08, depth + 0.1);
  const edgeMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7, // Cyan/blue metallic rim accent
    metalness: 0.9,
    roughness: 0.3,
    emissive: 0x0369a1,
    emissiveIntensity: 0.2,
  });
  const edgeTrim = new THREE.Mesh(edgeGeo, edgeMat);
  edgeTrim.position.set(0, posY + height / 2, 0);
  benchGroup.add(edgeTrim);

  // 3. Grid Calibration Mat / Overlay on Bench Surface
  const gridHelper = new THREE.GridHelper(Math.min(width, depth) - 1, 16, 0x38bdf8, 0x1e293b);
  gridHelper.position.set(0, posY + height / 2 + 0.01, 0);
  benchGroup.add(gridHelper);

  // 4. Heavy-duty Stainless Steel Table Legs
  const legHeight = 5;
  const legRadius = 0.18;
  const legGeo = new THREE.CylinderGeometry(legRadius, legRadius, legHeight, 16);
  const legMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    metalness: 0.9,
    roughness: 0.2,
  });

  const xOffset = width / 2 - 0.6;
  const zOffset = depth / 2 - 0.6;
  const legY = posY - height / 2 - legHeight / 2;

  [
    [-xOffset, legY, -zOffset],
    [xOffset, legY, -zOffset],
    [-xOffset, legY, zOffset],
    [xOffset, legY, zOffset],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(legGeo, legMat);
    leg.position.set(lx, ly, lz);
    leg.castShadow = true;
    benchGroup.add(leg);
  });

  // 5. Subtle Ambient LED Glow Under Table Surface
  const benchLight = new THREE.PointLight(0x06b6d4, 0.8, 8);
  benchLight.position.set(0, posY - 0.5, 0);
  benchGroup.add(benchLight);

  scene.add(benchGroup);
  return benchGroup;
}
