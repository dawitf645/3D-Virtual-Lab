import * as THREE from 'three';

// 1. Programmatic Studio Environment Map Generator
export const createStudioEnvironment = (renderer: THREE.WebGLRenderer): THREE.Texture => {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x020408);

  // Add high-contrast glowing neon light sources
  const mainWhite = new THREE.Mesh(
    new THREE.BoxGeometry(12, 12, 1),
    new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
  );
  mainWhite.position.set(0, 15, -15);

  const neonCyan = new THREE.Mesh(
    new THREE.BoxGeometry(8, 8, 1),
    new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide })
  );
  neonCyan.position.set(-15, 6, 10);

  const neonRed = new THREE.Mesh(
    new THREE.BoxGeometry(8, 8, 1),
    new THREE.MeshBasicMaterial({ color: 0xe11d48, side: THREE.DoubleSide })
  );
  neonRed.position.set(15, 6, 10);

  const neonPurple = new THREE.Mesh(
    new THREE.BoxGeometry(10, 2, 10),
    new THREE.MeshBasicMaterial({ color: 0xa855f7, side: THREE.DoubleSide })
  );
  neonPurple.position.set(0, -8, 5);

  envScene.add(mainWhite, neonCyan, neonRed, neonPurple);

  const renderTarget = new THREE.WebGLCubeRenderTarget(256, {
    generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });

  const cubeCamera = new THREE.CubeCamera(1, 100, renderTarget);
  cubeCamera.update(renderer, envScene);

  // Clean up envScene geometries and materials
  envScene.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) obj.material.dispose();
    }
  });

  return renderTarget.texture;
};

// 2. High-Fidelity Studio Materials Helper
export const getUpgradeMaterial = (
  type: 'chrome' | 'brass' | 'glass' | 'carbon' | 'neon' | 'rubber' | 'coils' | 'dielectric' | 'wood' | 'default',
  colorHex: number = 0x64748b,
  emissiveIntensity: number = 0.0
): THREE.Material => {
  switch (type) {
    case 'chrome':
      return new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.10,
        metalness: 0.95,
        envMapIntensity: 1.5,
      });
    case 'brass':
      return new THREE.MeshStandardMaterial({
        color: 0xd97706, // Brass gold
        roughness: 0.20,
        metalness: 0.85,
        envMapIntensity: 1.2,
      });
    case 'glass':
      return new THREE.MeshPhysicalMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.4,
        roughness: 0.05,
        transmission: 0.95,
        ior: 1.52,
        thickness: 0.5,
        envMapIntensity: 1.8,
      });
    case 'carbon':
      return new THREE.MeshStandardMaterial({
        color: 0x1e293b,
        roughness: 0.6,
        metalness: 0.4,
      });
    case 'neon':
      return new THREE.MeshStandardMaterial({
        color: colorHex,
        emissive: colorHex,
        emissiveIntensity: emissiveIntensity || 1.5,
        roughness: 0.1,
        metalness: 0.1,
      });
    case 'rubber':
      return new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        roughness: 0.85,
        metalness: 0.1,
      });
    case 'coils':
      return new THREE.MeshStandardMaterial({
        color: 0xb45309, // Copper orange
        roughness: 0.15,
        metalness: 0.9,
        envMapIntensity: 1.2,
      });
    case 'dielectric':
      return new THREE.MeshPhysicalMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.7,
        roughness: 0.3,
        transmission: 0.2,
        ior: 1.8,
      });
    case 'wood':
      return new THREE.MeshStandardMaterial({
        color: 0x78350f, // Warm wood brown
        roughness: 0.75,
        metalness: 0.05,
      });
    default:
      return new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.4,
        metalness: 0.3,
      });
  }
};

// 3. Shockwave & Spark Impact VFX Generator
export const triggerImpactVFX = (scene: THREE.Scene, position: THREE.Vector3, colorHex: number) => {
  // Spark points
  const sparkCount = 35;
  const positions = new Float32Array(sparkCount * 3);
  const velocities: THREE.Vector3[] = [];

  for (let i = 0; i < sparkCount; i++) {
    positions[i * 3] = position.x;
    positions[i * 3 + 1] = position.y;
    positions[i * 3 + 2] = position.z;

    const angle = Math.random() * Math.PI * 2;
    const speed = 1.0 + Math.random() * 3.0;
    velocities.push(
      new THREE.Vector3(
        Math.cos(angle) * speed,
        (0.5 + Math.random()) * speed * 1.5, // upward force
        Math.sin(angle) * speed
      )
    );
  }

  const sparkGeo = new THREE.BufferGeometry();
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const sparkMat = new THREE.PointsMaterial({
    color: colorHex,
    size: 0.18,
    transparent: true,
    opacity: 1.0,
    blending: THREE.AdditiveBlending,
  });

  const sparks = new THREE.Points(sparkGeo, sparkMat);
  scene.add(sparks);

  // Expanding shockwave ring
  const ringGeo = new THREE.RingGeometry(0.01, 0.05, 32);
  const ringMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.8,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(position);
  ring.position.y += 0.02; // elevate slightly above floor
  scene.add(ring);

  // Animation tracker
  let elapsed = 0;
  const duration = 0.8; // seconds

  const animateVFX = (dt: number) => {
    elapsed += dt;
    if (elapsed >= duration) {
      scene.remove(sparks);
      scene.remove(ring);
      sparkGeo.dispose();
      sparkMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      return true; // Finished
    }

    // Update sparks position
    const posAttr = sparkGeo.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < sparkCount; i++) {
      const vx = velocities[i].x;
      const vy = velocities[i].y - 9.8 * elapsed; // gravity downward pull
      const vz = velocities[i].z;

      posAttr.setX(i, posAttr.getX(i) + vx * dt);
      posAttr.setY(i, posAttr.getY(i) + vy * dt);
      posAttr.setZ(i, posAttr.getZ(i) + vz * dt);
    }
    posAttr.needsUpdate = true;
    sparkMat.opacity = 1.0 - elapsed / duration;

    // Update ring size and fade
    const scale = 1.0 + elapsed * 8.0;
    ring.scale.set(scale, scale, scale);
    ringMat.opacity = (1.0 - elapsed / duration) * 0.8;

    return false; // Continue
  };

  return animateVFX;
};

// 4. Heatmap Spring Generator
export const buildHeatmapSpringPoints = (
  startX: number,
  endX: number,
  coils: number = 22,
  radius: number = 0.35,
  tensionFactor: number = 0.0 // -1 to 1 representing compression to tension
): { points: THREE.Vector3[]; colors: number[] } => {
  const points: THREE.Vector3[] = [];
  const colors: number[] = [];
  const segments = 200;
  const len = endX - startX;

  for (let i = 0; i <= segments; i++) {
    const tRatio = i / segments;
    const px = startX + tRatio * len;
    const theta = tRatio * coils * Math.PI * 2;
    const py = 0.5 + Math.sin(theta) * radius;
    const pz = Math.cos(theta) * radius;
    points.push(new THREE.Vector3(px, py, pz));

    // Map tension factor to RGB colors (red = tension, blue = compression, cyan = neutral)
    if (tensionFactor > 0.1) {
      // Transition cyan -> red
      const r = Math.min(tensionFactor * 1.5, 1.0);
      const g = Math.max(0.8 - tensionFactor, 0.0);
      const b = Math.max(0.9 - tensionFactor, 0.0);
      colors.push(r, g, b);
    } else if (tensionFactor < -0.1) {
      // Transition cyan -> deep blue
      const r = 0.0;
      const g = Math.max(0.8 + tensionFactor, 0.0);
      const b = 1.0;
      colors.push(r, g, b);
    } else {
      // Cyan neutral
      colors.push(0.13, 0.8, 0.93);
    }
  }

  return { points, colors };
};

// 5. Volumetric Vector Arrow Generator
export const createVolumetricArrow = (
  scene: THREE.Scene,
  colorHex: number,
  length: number = 1.5
): THREE.Group => {
  const arrowGroup = new THREE.Group();

  const stemGeo = new THREE.CylinderGeometry(0.04, 0.04, length, 12);
  stemGeo.translate(0, length / 2, 0); // pivot at base
  const stemMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.6,
    metalness: 0.3,
    roughness: 0.3,
  });
  const stem = new THREE.Mesh(stemGeo, stemMat);

  const headGeo = new THREE.ConeGeometry(0.12, 0.35, 16);
  headGeo.translate(0, length + 0.175, 0);
  const headMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.8,
    metalness: 0.3,
    roughness: 0.3,
  });
  const head = new THREE.Mesh(headGeo, headMat);

  arrowGroup.add(stem, head);
  return arrowGroup;
};

// 6. Translucent Motion Trail Ribbon Generator
export const createMotionTrail = (maxPoints: number = 30, colorHex: number = 0x22d3ee): THREE.Line => {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(maxPoints * 3);
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  
  const material = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.5,
    linewidth: 2,
    blending: THREE.AdditiveBlending,
  });

  const line = new THREE.Line(geometry, material);
  return line;
};

// 7. Particle Stream Generator for Energy & Fluid Flows
export const createParticleStream = (count: number = 20, colorHex: number = 0x06b6d4, size: number = 0.08): THREE.Points => {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count * 3; i++) positions[i] = 0;
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    color: colorHex,
    size: size,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
  });

  return new THREE.Points(geometry, material);
};

// 8. Chemistry Bubble Effervescence Particle System
export const createBubbleParticleSystem = (count: number = 40): THREE.Points => {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 1.6;
    positions[i * 3 + 1] = -1.2 + Math.random() * 1.5;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 1.6;
    speeds[i] = 0.5 + Math.random() * 1.5;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('speed', new THREE.BufferAttribute(speeds, 1));

  const material = new THREE.PointsMaterial({
    color: 0xe0f2fe,
    size: 0.08,
    transparent: true,
    opacity: 0.7,
    blending: THREE.AdditiveBlending,
  });

  return new THREE.Points(geometry, material);
};

// 9. Chemical Precipitation Cloud Particle System
export const createPrecipitationCloud = (count: number = 80, colorHex: number = 0xfacc15): THREE.Points => {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 1.8;
    positions[i * 3 + 1] = -0.2 + Math.random() * 1.2;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 1.8;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const material = new THREE.PointsMaterial({
    color: colorHex,
    size: 0.12,
    transparent: true,
    opacity: 0.85,
  });

  return new THREE.Points(geometry, material);
};

