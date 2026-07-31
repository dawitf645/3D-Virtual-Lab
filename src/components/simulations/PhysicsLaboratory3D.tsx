import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  createStudioEnvironment,
  getUpgradeMaterial,
  triggerImpactVFX,
  buildHeatmapSpringPoints,
  createVolumetricArrow,
  createMotionTrail,
  createBubbleParticleSystem,
  createPrecipitationCloud,
} from './experimentVisualUpgrade';

interface Props {
  experimentId: string;
  physicsParams: any;
  isPlaying: boolean;
  wireframe: boolean;
  autoRotate: boolean;
  currentLang: string;
}

export const PhysicsLaboratory3D: React.FC<Props> = ({
  experimentId,
  physicsParams,
  isPlaying,
  wireframe,
  autoRotate,
  currentLang,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);

  // References to active simulation objects for animation
  const simObjectsRef = useRef<{ [key: string]: any }>({});

  useEffect(() => {
    if (!containerRef.current) return;

    // 1. Scene Setup
    const isLightMode = document.documentElement.classList.contains('light-mode');
    const bgColor = isLightMode ? 0xf1f5f9 : 0x020408;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(bgColor);
    sceneRef.current = scene;

    // Fog for depth
    scene.fog = new THREE.FogExp2(bgColor, isLightMode ? 0.012 : 0.015);

    // 2. Camera Setup
    const width = containerRef.current.clientWidth || 800;
    const height = containerRef.current.clientHeight || 580;
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(0, 5, 12);
    cameraRef.current = camera;

    // 3. Renderer Setup
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    // WebGL Context Loss & Recovery Handling
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      if (animationFrameIdRef.current) {
        cancelAnimationFrame(animationFrameIdRef.current);
      }
      console.warn('WebGL context lost. Pausing 3D render loop...');
    };

    const handleContextRestored = () => {
      console.info('WebGL context restored. Resuming 3D scene...');
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };

    const domElem = renderer.domElement;
    domElem.addEventListener('webglcontextlost', handleContextLost, false);
    domElem.addEventListener('webglcontextrestored', handleContextRestored, false);

    // Clear previous contents
    containerRef.current.innerHTML = '';
    containerRef.current.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // 4. Controls Setup
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.maxPolarAngle = Math.PI / 2 - 0.05; // Prevent camera going below ground
    controls.minDistance = 2;
    controls.maxDistance = 30;
    controlsRef.current = controls;

    // Setup Programmatic Studio Environment Reflections for PBR
    const studioEnv = createStudioEnvironment(renderer);
    scene.environment = studioEnv;

    // 5. Lighting Setup (Cinematic Multi-Point Studio Lights)
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.25);
    scene.add(ambientLight);

    // Main Golden Key Light with high-res soft shadows
    const dirLight = new THREE.DirectionalLight(0xfff7ed, 1.5);
    dirLight.position.set(12, 18, 8);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 2048;
    dirLight.shadow.mapSize.height = 2048;
    dirLight.shadow.camera.near = 0.5;
    dirLight.shadow.camera.far = 40;
    dirLight.shadow.bias = -0.0005;
    const d = 10;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    scene.add(dirLight);

    // Fill Cyan Point Light
    const cyanFill = new THREE.PointLight(0x06b6d4, 2.5, 20);
    cyanFill.position.set(-8, 4, -5);
    scene.add(cyanFill);

    // Rim Violet Point Light
    const violetRim = new THREE.PointLight(0x8b5cf6, 3.0, 15);
    violetRim.position.set(6, -2, -6);
    scene.add(violetRim);

    // Laboratory Desk / Grid Floor
    const gridHelper = new THREE.GridHelper(30, 30, 0x06b6d4, 0x1e293b);
    gridHelper.position.y = -2;
    scene.add(gridHelper);

    // Desk Base Surface - Glossy Dark Tech Finish
    const floorGeo = new THREE.PlaneGeometry(60, 60);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x090d16,
      roughness: 0.25,
      metalness: 0.8,
      envMapIntensity: 0.8,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.01;
    floor.receiveShadow = true;
    scene.add(floor);

    // Clean dictionary of mesh references for the current experiment
    const meshes: { [key: string]: any } = {};
    simObjectsRef.current = meshes;

    // Upgraded PBR material delegates leveraging our visual helpers
    const getMaterial = (color: number, emissive: number = 0, roughness = 0.4, metalness = 0.3) => {
      return new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        emissive: emissive > 0 ? color : 0,
        emissiveIntensity: emissive,
        wireframe,
      });
    };

    const getPBRMaterial = (
      type: 'chrome' | 'brass' | 'glass' | 'carbon' | 'neon' | 'rubber' | 'coils' | 'dielectric' | 'wood' | 'default',
      color: number = 0x64748b,
      emissiveIntensity: number = 0.0
    ) => {
      const mat = getUpgradeMaterial(type, color, emissiveIntensity);
      if (mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial) {
        mat.wireframe = wireframe;
      }
      return mat;
    };

    // 6. BUILD SPECIFIC EXPERIMENT GEOMETRIES
    if (experimentId === 'physics-pendulum') {
      // Stand base
      const baseGeo = new THREE.BoxGeometry(4, 0.2, 4);
      const baseMesh = new THREE.Mesh(baseGeo, getPBRMaterial('carbon', 0x111827));
      baseMesh.position.set(0, -1.9, 0);
      baseMesh.receiveShadow = true;
      scene.add(baseMesh);

      // Stand pillar (Chrome)
      const pillarGeo = new THREE.CylinderGeometry(0.08, 0.08, 6);
      const pillarMesh = new THREE.Mesh(pillarGeo, getPBRMaterial('chrome', 0x94a3b8));
      pillarMesh.position.set(0, 1, -1.5);
      pillarMesh.castShadow = true;
      scene.add(pillarMesh);

      // Support arm (Chrome)
      const armGeo = new THREE.CylinderGeometry(0.06, 0.06, 2);
      const armMesh = new THREE.Mesh(armGeo, getPBRMaterial('chrome', 0x64748b));
      armMesh.rotation.x = Math.PI / 2;
      armMesh.position.set(0, 4, -0.5);
      armMesh.castShadow = true;
      scene.add(armMesh);

      // Bob sphere (Polished reflective chrome!)
      const bobGeo = new THREE.SphereGeometry(0.5, 32, 32);
      const bobMesh = new THREE.Mesh(bobGeo, getPBRMaterial('chrome', 0x22d3ee));
      bobMesh.castShadow = true;
      scene.add(bobMesh);
      meshes.bob = bobMesh;

      // Pendulum string line (Braided steel wire line)
      const stringGeo = new THREE.BufferGeometry();
      const stringPoints = [new THREE.Vector3(0, 4, 0), new THREE.Vector3(0, 0, 0)];
      stringGeo.setFromPoints(stringPoints);
      const stringMat = new THREE.LineBasicMaterial({ color: 0x06b6d4, linewidth: 2.5 });
      const stringMesh = new THREE.Line(stringGeo, stringMat);
      scene.add(stringMesh);
      meshes.string = stringMesh;

      // Motion trail ribbon overlay
      const trail = createMotionTrail(35, 0x22d3ee);
      scene.add(trail);
      meshes.trail = trail;
      meshes.bobHistory = [];

    } else if (experimentId === 'physics-circuit') {
      // Circuit Board
      const boardGeo = new THREE.BoxGeometry(8, 0.3, 6);
      const board = new THREE.Mesh(boardGeo, getPBRMaterial('carbon', 0x0f172a));
      board.position.y = -1.8;
      scene.add(board);

      // Battery
      const batGeo = new THREE.CylinderGeometry(0.4, 0.4, 1.5, 16);
      const batMesh = new THREE.Mesh(batGeo, getPBRMaterial('rubber', 0xe11d48));
      batMesh.rotation.z = Math.PI / 2;
      batMesh.position.set(-2.5, -1.4, 1.5);
      scene.add(batMesh);

      // Battery positive cap
      const capGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.2, 16);
      const capMesh = new THREE.Mesh(capGeo, getPBRMaterial('chrome', 0xf59e0b));
      capMesh.rotation.z = Math.PI / 2;
      capMesh.position.set(-1.6, -1.4, 1.5);
      scene.add(capMesh);

      // Resistor body
      const resGeo = new THREE.CylinderGeometry(0.35, 0.35, 1.8, 16);
      const resMesh = new THREE.Mesh(resGeo, getPBRMaterial('rubber', 0xd97706));
      resMesh.rotation.z = Math.PI / 2;
      resMesh.position.set(2.5, -1.4, 1.5);
      scene.add(resMesh);

      // Resistor rings
      const ringGeo = new THREE.CylinderGeometry(0.37, 0.37, 0.15, 16);
      const ring1 = new THREE.Mesh(ringGeo, getPBRMaterial('rubber', 0x10b981));
      ring1.rotation.z = Math.PI / 2;
      ring1.position.set(2.1, -1.4, 1.5);
      scene.add(ring1);

      const ring2 = new THREE.Mesh(ringGeo, getPBRMaterial('rubber', 0xef4444));
      ring2.rotation.z = Math.PI / 2;
      ring2.position.set(2.5, -1.4, 1.5);
      scene.add(ring2);

      // Lightbulb base (Polished brass)
      const bulbBaseGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.6, 16);
      const bulbBase = new THREE.Mesh(bulbBaseGeo, getPBRMaterial('brass'));
      bulbBase.position.set(0, -1.3, -1.5);
      scene.add(bulbBase);

      // Lightbulb glass sphere (Refractive physical crystal glass!)
      const bulbGeo = new THREE.SphereGeometry(0.6, 32, 32);
      const bulbMesh = new THREE.Mesh(bulbGeo, getPBRMaterial('glass', 0xffffff));
      bulbMesh.position.set(0, -0.6, -1.5);
      scene.add(bulbMesh);
      meshes.bulb = bulbMesh;

      // Filament (Inside the bulb - Glowing neon wire)
      const filGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.4);
      const filMesh = new THREE.Mesh(filGeo, getPBRMaterial('neon', 0xf59e0b, 1.5));
      filMesh.position.set(0, -0.7, -1.5);
      scene.add(filMesh);
      meshes.filament = filMesh;

      // Electrons Particle System along the copper paths
      const electronGeo = new THREE.SphereGeometry(0.08, 8, 8);
      const electrons: THREE.Mesh[] = [];
      const particlePathPoints = [
        new THREE.Vector3(-2.5, -1.4, 1.5),
        new THREE.Vector3(-2.5, -1.4, -1.5),
        new THREE.Vector3(0, -1.4, -1.5),
        new THREE.Vector3(2.5, -1.4, -1.5),
        new THREE.Vector3(2.5, -1.4, 1.5),
        new THREE.Vector3(0, -1.4, 1.5),
      ];

      // Draw wire lines
      const wireGeo = new THREE.BufferGeometry().setFromPoints([
        ...particlePathPoints,
        particlePathPoints[0],
      ]);
      const wireMat = new THREE.LineBasicMaterial({ color: 0x06b6d4, linewidth: 2.5 });
      const wireLine = new THREE.Line(wireGeo, wireMat);
      scene.add(wireLine);

      for (let i = 0; i < 15; i++) {
        const electron = new THREE.Mesh(electronGeo, getPBRMaterial('neon', 0x22d3ee, 2.0));
        electron.position.copy(particlePathPoints[0]);
        scene.add(electron);
        electrons.push(electron);
      }
      meshes.electrons = electrons;
      meshes.electronPath = particlePathPoints;

    } else if (experimentId === 'physics-buoyancy') {
      // Beaker container (High-transmission glass)
      const beakerGeo = new THREE.CylinderGeometry(2.0, 2.0, 4.0, 32, 1, true);
      const beakerMat = getPBRMaterial('glass', 0xffffff);
      const beaker = new THREE.Mesh(beakerGeo, beakerMat);
      beaker.position.set(0, 0, 0);
      scene.add(beaker);

      // Water liquid inside beaker (Physical depth-tinted water shader effect)
      const waterGeo = new THREE.CylinderGeometry(1.95, 1.95, 2.6, 32);
      const waterMat = new THREE.MeshPhysicalMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.75,
        roughness: 0.1,
        transmission: 0.8,
        ior: 1.333,
        thickness: 1.0,
      });
      const water = new THREE.Mesh(waterGeo, waterMat);
      water.position.set(0, -0.6, 0);
      scene.add(water);
      meshes.water = water;

      // Submerged box (Polished warm redwood blocks)
      const boxGeo = new THREE.BoxGeometry(1.2, 1.2, 1.2);
      const boxMesh = new THREE.Mesh(boxGeo, getPBRMaterial('wood'));
      boxMesh.castShadow = true;
      scene.add(boxMesh);
      meshes.floatingBlock = boxMesh;

      // Rising water bubbles (Points system)
      const bubbleGeo = new THREE.BufferGeometry();
      const bubbleCount = 25;
      const bubblePos = new Float32Array(bubbleCount * 3);
      for (let i = 0; i < bubbleCount; i++) {
        bubblePos[i * 3] = (Math.random() - 0.5) * 3.0;
        bubblePos[i * 3 + 1] = -1.9 + Math.random() * 2.5;
        bubblePos[i * 3 + 2] = (Math.random() - 0.5) * 3.0;
      }
      bubbleGeo.setAttribute('position', new THREE.BufferAttribute(bubblePos, 3));
      const bubbleMat = new THREE.PointsMaterial({
        color: 0xe0f2fe,
        size: 0.08,
        transparent: true,
        opacity: 0.6,
      });
      const bubbles = new THREE.Points(bubbleGeo, bubbleMat);
      scene.add(bubbles);
      meshes.bubbles = bubbles;

      // Force Vector Arrows (Volumetric glowing indicators)
      const buoyArrow = createVolumetricArrow(scene, 0x10b981, 1.2);
      buoyArrow.position.set(1.5, 0.5, 0);
      scene.add(buoyArrow);
      meshes.buoyArrow = buoyArrow;

      const gravArrow = createVolumetricArrow(scene, 0xef4444, 1.2);
      gravArrow.position.set(1.5, -0.5, 0);
      scene.add(gravArrow);
      meshes.gravArrow = gravArrow;

    } else if (experimentId === 'physics-prism') {
      // 3D Triangular Prism (High-IOR refractive crystal glass!)
      const shape = new THREE.Shape();
      shape.moveTo(-1.5, -1.5);
      shape.lineTo(1.5, -1.5);
      shape.lineTo(0, 1.5);
      shape.closePath();

      const extrudeSettings = { depth: 3, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.05, bevelThickness: 0.05 };
      const prismGeo = new THREE.ExtrudeGeometry(shape, extrudeSettings);
      prismGeo.center();
      const prismMat = getPBRMaterial('glass', 0xe0f2fe);
      const prism = new THREE.Mesh(prismGeo, prismMat);
      prism.position.set(0, 0, 0);
      scene.add(prism);
      meshes.prism = prism;

      // Incident laser beam (Thick glowing red laser!)
      const incRayGeo = new THREE.BufferGeometry();
      const incPoints = [new THREE.Vector3(-6, 0.5, 0), new THREE.Vector3(-0.6, 0.2, 0)];
      incRayGeo.setFromPoints(incPoints);
      const incRay = new THREE.Line(incRayGeo, new THREE.LineBasicMaterial({ color: 0xef4444, linewidth: 4 }));
      scene.add(incRay);
      meshes.incRay = incRay;

      // Dispersion spectrum rays (Seven intense glowing neon bands!)
      const colors = [0xff0000, 0xff7f00, 0xffff00, 0x00ff00, 0x0000ff, 0x4b0082, 0x9400d3];
      const outRays: THREE.Line[] = [];
      colors.forEach((col, index) => {
        const rGeo = new THREE.BufferGeometry();
        // Slightly diverging rays representing diffraction spectrum
        const dev = -0.15 - index * 0.08;
        const pts = [
          new THREE.Vector3(-0.6, 0.2, 0), // prism entrance
          new THREE.Vector3(0.5, -0.1 + dev * 0.1, 0), // inside prism
          new THREE.Vector3(6, -2 + dev * 0.4, 0), // spectrum on wall
        ];
        rGeo.setFromPoints(pts);
        const ray = new THREE.Line(rGeo, new THREE.LineBasicMaterial({ color: col, linewidth: 2 }));
        scene.add(ray);
        outRays.push(ray);
      });
      meshes.outRays = outRays;

    } else if (experimentId === 'physics-freefall') {
      // Height pole scale (Brushed aluminum)
      const poleGeo = new THREE.CylinderGeometry(0.06, 0.06, 8);
      const pole = new THREE.Mesh(poleGeo, getPBRMaterial('chrome', 0x64748b));
      pole.position.set(-2, 2, 0);
      scene.add(pole);

      // Meter markings (Neon illuminated)
      for (let i = 0; i <= 8; i++) {
        const markGeo = new THREE.BoxGeometry(0.4, 0.05, 0.2);
        const mark = new THREE.Mesh(markGeo, getPBRMaterial('neon', 0x06b6d4, 1.0));
        mark.position.set(-2, -2 + i, 0);
        scene.add(mark);
      }

      // Sphere 1 (Polished heavy mirror Chrome Ball!)
      const ball1Geo = new THREE.SphereGeometry(0.35, 32, 32);
      const ball1 = new THREE.Mesh(ball1Geo, getPBRMaterial('chrome', 0xffffff));
      ball1.position.set(-0.5, 5, 0);
      ball1.castShadow = true;
      scene.add(ball1);
      meshes.ball1 = ball1;

      // Sphere 2 (Feather-weight polymer ball - Translucent dielectric material!)
      const ball2 = new THREE.Mesh(ball1Geo, getPBRMaterial('dielectric', 0x10b981));
      ball2.position.set(0.5, 5, 0);
      ball2.castShadow = true;
      scene.add(ball2);
      meshes.ball2 = ball2;

      // Spark/shockwave trigger queue
      meshes.impactQueue = [];
      meshes.ball1Landed = false;
      meshes.ball2Landed = false;

    } else if (experimentId === 'physics-pulley') {
      // Table board (Warm premium varnished wood)
      const tableGeo = new THREE.BoxGeometry(7, 0.2, 3);
      const table = new THREE.Mesh(tableGeo, getPBRMaterial('wood'));
      table.position.set(-1, -0.5, 0);
      scene.add(table);

      // Table legs (Steel supports)
      for (let x of [-4, 2]) {
        for (let z of [-1, 1]) {
          const legGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.5);
          const leg = new THREE.Mesh(legGeo, getPBRMaterial('chrome', 0x334155));
          leg.position.set(x, -1.25, z);
          scene.add(leg);
        }
      }

      // Cart (Carbon fiber high-tech cart!)
      const cartGeo = new THREE.BoxGeometry(1.5, 0.6, 1.0);
      const cart = new THREE.Mesh(cartGeo, getPBRMaterial('carbon'));
      cart.position.set(-2, -0.1, 0);
      cart.castShadow = true;
      scene.add(cart);
      meshes.cart = cart;

      // Wheels (Realistic vulcanized rubber)
      const wheelGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.15, 16);
      const wheels: THREE.Mesh[] = [];
      const wheelOffsets = [
        [-0.5, -0.3, 0.5],
        [0.5, -0.3, 0.5],
        [-0.5, -0.3, -0.5],
        [0.5, -0.3, -0.5],
      ];
      wheelOffsets.forEach(([dx, dy, dz]) => {
        const wheel = new THREE.Mesh(wheelGeo, getPBRMaterial('rubber'));
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(-2 + dx, -0.1 + dy, dz);
        scene.add(wheel);
        wheels.push(wheel);
      });
      meshes.wheels = wheels;
      meshes.wheelOffsets = wheelOffsets;

      // Pulley cylinder (Chrome cylinder)
      const pullGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.3, 24);
      const pulley = new THREE.Mesh(pullGeo, getPBRMaterial('chrome', 0x94a3b8));
      pulley.rotation.x = Math.PI / 2;
      pulley.position.set(2.8, -0.3, 0);
      scene.add(pulley);
      meshes.pulley = pulley;

      // Hanging counterweight (Polished solid brass!)
      const hangGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.6, 16);
      const hanging = new THREE.Mesh(hangGeo, getPBRMaterial('brass'));
      hanging.position.set(2.8, -1.2, 0);
      hanging.castShadow = true;
      scene.add(hanging);
      meshes.hangingWeight = hanging;

      // String line
      const stringGeo = new THREE.BufferGeometry();
      const stringPoints = [
        new THREE.Vector3(-2, -0.1, 0),
        new THREE.Vector3(2.8, -0.1, 0),
        new THREE.Vector3(2.8, -1.2, 0),
      ];
      stringGeo.setFromPoints(stringPoints);
      const strLine = new THREE.Line(stringGeo, new THREE.LineBasicMaterial({ color: 0xffffff, linewidth: 2 }));
      scene.add(strLine);
      meshes.pulleyString = strLine;

    } else if (experimentId === 'physics-hookes') {
      // Anchoring vertical board (High-tech carbon block)
      const boardGeo = new THREE.BoxGeometry(0.3, 5, 3);
      const board = new THREE.Mesh(boardGeo, getPBRMaterial('carbon', 0x1e293b));
      board.position.set(-4, 0.5, 0);
      scene.add(board);

      // Helical Spring tube mesh with vertex colors heatmap shader
      const springLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ vertexColors: true, linewidth: 4 }));
      scene.add(springLine);
      meshes.spring = springLine;

      // Attached Mass Box (Solid heavy brass block!)
      const massBoxGeo = new THREE.BoxGeometry(1.2, 1.2, 1.2);
      const massBox = new THREE.Mesh(massBoxGeo, getPBRMaterial('brass', 0xeab308));
      massBox.position.set(0, 0.5, 0);
      massBox.castShadow = true;
      scene.add(massBox);
      meshes.massBox = massBox;

    } else if (experimentId === 'physics-capacitor') {
      // Metallic Plates (Anodized red/blue metallic chrome!)
      const plateGeo = new THREE.BoxGeometry(4, 0.15, 3);
      const topPlate = new THREE.Mesh(plateGeo, getPBRMaterial('chrome', 0xef4444)); // Red (Positive)
      topPlate.position.set(0, 1.5, 0);
      scene.add(topPlate);
      meshes.topPlate = topPlate;

      const botPlate = new THREE.Mesh(plateGeo, getPBRMaterial('chrome', 0x3b82f6)); // Blue (Negative)
      botPlate.position.set(0, -1.5, 0);
      scene.add(botPlate);
      meshes.botPlate = botPlate;

      // Dielectric Slab (Translucent green polymer dielectric slab!)
      const dielGeo = new THREE.BoxGeometry(3.6, 2.7, 2.8);
      const dielMat = getPBRMaterial('dielectric', 0x10b981);
      const diel = new THREE.Mesh(dielGeo, dielMat);
      diel.position.set(0, 0, 0);
      scene.add(diel);
      meshes.dielectric = diel;

      // Electric Field Lines (Cyan arrows)
      const arrowsGroup = new THREE.Group();
      for (let x = -1.5; x <= 1.5; x += 0.75) {
        for (let z = -1; z <= 1; z += 1) {
          const arrGeo = new THREE.ConeGeometry(0.1, 0.3, 8);
          const stemGeo = new THREE.CylinderGeometry(0.03, 0.03, 2.4);
          const stem = new THREE.Mesh(stemGeo, getPBRMaterial('neon', 0x22d3ee, 1.2));
          const head = new THREE.Mesh(arrGeo, getPBRMaterial('neon', 0x22d3ee, 1.2));
          head.rotation.x = Math.PI;
          head.position.y = -1.1;
          const arrow = new THREE.Group();
          arrow.add(stem, head);
          arrow.position.set(x, 0, z);
          arrowsGroup.add(arrow);
        }
      }
      scene.add(arrowsGroup);
      meshes.fieldArrows = arrowsGroup;

    } else if (experimentId === 'physics-magnet') {
      // Bar Magnet (Heavy polished anodized metal halves!)
      const magnet = new THREE.Group();
      const northHalfGeo = new THREE.BoxGeometry(2, 0.8, 1);
      const northMesh = new THREE.Mesh(northHalfGeo, getPBRMaterial('chrome', 0xef4444));
      northMesh.position.x = 1.0;
      const southMesh = new THREE.Mesh(northHalfGeo, getPBRMaterial('chrome', 0x3b82f6));
      southMesh.position.x = -1.0;

      magnet.add(northMesh, southMesh);
      scene.add(magnet);
      meshes.magnet = magnet;

      // Compass Needles Grid (3D Compass array)
      const needlesGroup = new THREE.Group();
      const needleGeo = new THREE.ConeGeometry(0.08, 0.35, 8);
      needleGeo.translate(0, 0.175, 0);

      const spacing = 1.6;
      for (let x = -6; x <= 6; x += spacing) {
        for (let y = -2; y <= 4; y += spacing) {
          for (let z = -3; z <= 3; z += spacing) {
            // Avoid needle inside magnet
            if (Math.abs(x) < 2.5 && Math.abs(y) < 1.0 && Math.abs(z) < 1.5) continue;

            const needle = new THREE.Group();
            const redHalf = new THREE.Mesh(needleGeo, getPBRMaterial('neon', 0xef4444, 1.0)); // North tip (glowing)
            redHalf.rotation.x = Math.PI / 2;
            const silverHalf = new THREE.Mesh(needleGeo, getPBRMaterial('chrome', 0xe2e8f0)); // South tip (chrome)
            silverHalf.rotation.x = -Math.PI / 2;
            needle.add(redHalf, silverHalf);
            needle.position.set(x, y, z);
            needlesGroup.add(needle);
          }
        }
      }
      scene.add(needlesGroup);
      meshes.needles = needlesGroup;

    } else if (experimentId === 'physics-lens') {
      // Optics Bench rail (Anodized dark carbon fiber rail)
      const railGeo = new THREE.BoxGeometry(10, 0.1, 0.4);
      const rail = new THREE.Mesh(railGeo, getPBRMaterial('carbon', 0x475569));
      rail.position.y = -1.5;
      scene.add(rail);

      // Lens mesh (Convex refractive crown glass)
      const lensGeo = new THREE.CylinderGeometry(1.5, 1.5, 0.2, 32);
      const lensMat = getPBRMaterial('glass', 0xe0f2fe);
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.rotation.z = Math.PI / 2;
      lens.position.set(0, 0, 0);
      scene.add(lens);
      meshes.lens = lens;

      // Focal indicator balls
      const f1 = new THREE.Mesh(new THREE.SphereGeometry(0.12), getMaterial(0xfacc15, 1.0));
      f1.position.set(-2.5, -1.4, 0);
      const f2 = new THREE.Mesh(new THREE.SphereGeometry(0.12), getMaterial(0xfacc15, 1.0));
      f2.position.set(2.5, -1.4, 0);
      scene.add(f1, f2);
      meshes.f1 = f1;
      meshes.f2 = f2;

      // Source Arrow Object (Red)
      const arrowGeo = new THREE.CylinderGeometry(0.04, 0.04, 1.5);
      const tipGeo = new THREE.ConeGeometry(0.15, 0.4, 16);
      const sourceGroup = new THREE.Group();
      const stem = new THREE.Mesh(arrowGeo, getMaterial(0xef4444, 0.5));
      const tip = new THREE.Mesh(tipGeo, getMaterial(0xef4444, 0.5));
      tip.position.y = 0.75;
      sourceGroup.add(stem, tip);
      sourceGroup.position.set(-3.5, -0.75, 0);
      scene.add(sourceGroup);
      meshes.sourceArrow = sourceGroup;

      // Image projection mesh (Blue, Inverted)
      const imageGroup = new THREE.Group();
      const stemI = new THREE.Mesh(arrowGeo, getMaterial(0x3b82f6, 0.5));
      const tipI = new THREE.Mesh(tipGeo, getMaterial(0x3b82f6, 0.5));
      tipI.position.y = 0.75;
      imageGroup.add(stemI, tipI);
      imageGroup.rotation.z = Math.PI; // Inverted
      imageGroup.position.set(4.3, -2.25, 0);
      scene.add(imageGroup);
      meshes.imageArrow = imageGroup;

      // Optical beam paths
      const lineMat = new THREE.LineBasicMaterial({ color: 0xff0000 });
      const beamLine1 = new THREE.Line(new THREE.BufferGeometry(), lineMat);
      const beamLine2 = new THREE.Line(new THREE.BufferGeometry(), lineMat);
      scene.add(beamLine1, beamLine2);
      meshes.beamLine1 = beamLine1;
      meshes.beamLine2 = beamLine2;

    } else if (experimentId === 'physics-slit') {
      // Wave emitter plate (Dark carbon composite)
      const emitPlate = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4, 4), getPBRMaterial('carbon', 0x1e293b));
      emitPlate.position.set(-4.5, 0, 0);
      scene.add(emitPlate);

      // Slit plate (Brushed aluminum slit divider)
      const slitPlate = new THREE.Mesh(new THREE.BoxGeometry(0.15, 4, 4), getPBRMaterial('chrome', 0x475569));
      slitPlate.position.set(-1.0, 0, 0);
      scene.add(slitPlate);

      // Target projection screen (Premium carbon dark surface)
      const screenGeo = new THREE.BoxGeometry(0.1, 4.2, 5.2);
      const screenMat = getPBRMaterial('carbon', 0x0f172a);
      const screen = new THREE.Mesh(screenGeo, screenMat);
      screen.position.set(4.5, 0, 0);
      scene.add(screen);
      meshes.fringeScreen = screen;

      // Ripple wavefront lines (circles expansion)
      const rippleGroup = new THREE.Group();
      scene.add(rippleGroup);
      meshes.rippleGroup = rippleGroup;

    } else if (experimentId === 'physics-projectile') {
      // Cannon Base & Pipe (Brushed Gunmetal & Steel!)
      const cannonGroup = new THREE.Group();
      const baseMesh = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 16), getPBRMaterial('chrome', 0x475569));
      const pipeGeo = new THREE.CylinderGeometry(0.3, 0.35, 2.2, 16);
      pipeGeo.translate(0, 1.1, 0);
      const pipeMesh = new THREE.Mesh(pipeGeo, getPBRMaterial('chrome', 0x1e293b));
      pipeMesh.rotation.z = -Math.PI / 4; // 45 degrees
      cannonGroup.add(baseMesh, pipeMesh);
      cannonGroup.position.set(-5, -1.3, 0);
      scene.add(cannonGroup);
      meshes.cannon = cannonGroup;
      meshes.cannonPipe = pipeMesh;

      // Flying projectile ball (Polished high-vis anodized red metal sphere)
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.25, 32, 32), getPBRMaterial('chrome', 0xef4444));
      ball.position.set(-5, -1.3, 0);
      ball.castShadow = true;
      scene.add(ball);
      meshes.ball = ball;

      // Parabola path ribbon
      const ribbonGeo = new THREE.BufferGeometry();
      const ribbonMat = new THREE.LineBasicMaterial({ color: 0x22d3ee, linewidth: 3 });
      const ribbon = new THREE.Line(ribbonGeo, ribbonMat);
      scene.add(ribbon);
      meshes.ribbon = ribbon;

    } else if (experimentId === 'physics-gas') {
      // Gas Container Cylinder (Refractive crystal glass container)
      const boxGeo = new THREE.BoxGeometry(4, 5, 4);
      const boxMat = getPBRMaterial('glass', 0xffffff);
      const container = new THREE.Mesh(boxGeo, boxMat);
      container.position.set(0, 0.5, 0);
      scene.add(container);

      // Moving Piston top lid (Brushed Aluminum piston block)
      const lidGeo = new THREE.BoxGeometry(3.9, 0.2, 3.9);
      const lid = new THREE.Mesh(lidGeo, getPBRMaterial('chrome', 0x94a3b8));
      lid.position.set(0, 3, 0);
      scene.add(lid);
      meshes.piston = lid;

      // Molecules (50 spheres bouncing - glowing high-energy neon thermal atoms!)
      const count = 60;
      const moleculeGeo = new THREE.SphereGeometry(0.08, 8, 8);
      const molecules: { mesh: THREE.Mesh; vel: THREE.Vector3 }[] = [];
      for (let i = 0; i < count; i++) {
        const mesh = new THREE.Mesh(moleculeGeo, getPBRMaterial('neon', Math.random() > 0.5 ? 0x06b6d4 : 0xf43f5e, 1.5));
        mesh.position.set(
          (Math.random() - 0.5) * 3.6,
          -1.8 + Math.random() * 4.5,
          (Math.random() - 0.5) * 3.6
        );
        scene.add(mesh);
        
        // Random velocity vector
        const vel = new THREE.Vector3(
          (Math.random() - 0.5) * 0.1,
          (Math.random() - 0.5) * 0.1,
          (Math.random() - 0.5) * 0.1
        );
        molecules.push({ mesh, vel });
      }
      meshes.molecules = molecules;

    } else if (experimentId === 'physics-inclined') {
      // Base platform (Rigid black carbon-fiber plate)
      const base = new THREE.Mesh(new THREE.BoxGeometry(8, 0.2, 3), getPBRMaterial('carbon', 0x111827));
      base.position.set(0, -1.9, 0);
      scene.add(base);

      // Rotatable ramp board (Warm premium oak wood)
      const rampGeo = new THREE.BoxGeometry(6, 0.15, 2.5);
      // Align pivot to left end
      rampGeo.translate(3, 0.075, 0);
      const ramp = new THREE.Mesh(rampGeo, getPBRMaterial('wood'));
      ramp.position.set(-3, -1.8, 0);
      scene.add(ramp);
      meshes.ramp = ramp;

      // Sliding box (Grippy vulcanized rubber slideblock!)
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), getPBRMaterial('rubber', 0xef4444));
      box.castShadow = true;
      scene.add(box);
      meshes.box = box;

      // Vector arrows (Force components)
      const forceArrowG = new THREE.Group();
      scene.add(forceArrowG);
      meshes.forceArrows = forceArrowG;

    } else if (experimentId === 'physics-hydraulic') {
      // Left Cylinder (Small area - Refractive transparent glass)
      const cyl1 = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 3.0, 24, 1, true), getPBRMaterial('glass', 0xffffff));
      cyl1.position.set(-1.8, -0.4, 0);
      scene.add(cyl1);

      // Right Cylinder (Large area - Refractive transparent glass)
      const cyl2 = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 3.0, 24, 1, true), getPBRMaterial('glass', 0xffffff));
      cyl2.position.set(1.8, -0.4, 0);
      scene.add(cyl2);

      // Connected channel fluid tube
      const connector = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.8, 1.0), getPBRMaterial('glass', 0xffffff));
      connector.position.set(0, -1.5, 0);
      scene.add(connector);

      // Pistons (Left and Right - Anodized polished metals)
      const piston1 = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 0.3), getPBRMaterial('chrome', 0xe11d48));
      piston1.position.set(-1.8, 0.5, 0);
      scene.add(piston1);
      meshes.piston1 = piston1;

      const piston2 = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.3), getPBRMaterial('chrome', 0x06b6d4));
      piston2.position.set(1.8, -0.5, 0);
      scene.add(piston2);
      meshes.piston2 = piston2;

      // Translucent liquid inside pistons (Physical fluid reflection & depth)
      const liquid1Mat = new THREE.MeshPhysicalMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.7,
        roughness: 0.1,
        transmission: 0.8,
        ior: 1.333,
      });
      const liquid1 = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 2.0), liquid1Mat);
      liquid1.position.set(-1.8, -0.9, 0);
      const liquid2 = new THREE.Mesh(new THREE.CylinderGeometry(1.19, 1.19, 2.0), liquid1Mat);
      liquid2.position.set(1.8, -0.9, 0);
      scene.add(liquid1, liquid2);
      meshes.liquid1 = liquid1;
      meshes.liquid2 = liquid2;

    } else if (experimentId === 'physics-doppler') {
      // Doppler moving source sphere (Intense glowing orange-red wave emitter!)
      const source = new THREE.Mesh(new THREE.SphereGeometry(0.4, 32, 32), getPBRMaterial('neon', 0xf97316, 2.0));
      source.position.set(-6, 0, 0);
      scene.add(source);
      meshes.source = source;

      // Array to hold wave ring meshes
      const waves: THREE.Mesh[] = [];
      meshes.waves = waves;

    } else if (experimentId === 'physics-bernoulli') {
      // Venturi pipe (drawn as 3 linked segments - Refractive clear glass wind tunnel!)
      const widePipe1 = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 2.5, 24, 1, true), getPBRMaterial('glass', 0xffffff));
      widePipe1.rotation.z = Math.PI / 2;
      widePipe1.position.set(-2.5, 0, 0);

      const narrowPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 2.0, 24, 1, true), getPBRMaterial('glass', 0xffffff));
      narrowPipe.rotation.z = Math.PI / 2;
      narrowPipe.position.set(0, 0, 0);

      const widePipe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 2.5, 24, 1, true), getPBRMaterial('glass', 0xffffff));
      widePipe2.rotation.z = Math.PI / 2;
      widePipe2.position.set(2.5, 0, 0);

      scene.add(widePipe1, narrowPipe, widePipe2);

      // Manometer vertical glass indicators showing liquid levels
      const glass1 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.0), getPBRMaterial('glass', 0xffffff));
      glass1.position.set(-2.5, 1.2, 0);
      const glass2 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.0), getPBRMaterial('glass', 0xffffff));
      glass2.position.set(0, 1.2, 0);
      scene.add(glass1, glass2);

      const waterCol1Mat = new THREE.MeshPhysicalMaterial({
        color: 0x0ea5e9,
        transparent: true,
        opacity: 0.8,
        transmission: 0.85,
        ior: 1.333,
      });
      const waterCol1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.5), waterCol1Mat);
      waterCol1.position.set(-2.5, 0.95, 0);
      const waterCol2 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.5), waterCol1Mat);
      waterCol2.position.set(0, 0.45, 0);
      scene.add(waterCol1, waterCol2);
      meshes.waterCol1 = waterCol1;
      meshes.waterCol2 = waterCol2;

      // Moving fluid particles representing speed variation
      const fluidParticles: THREE.Mesh[] = [];
      const particleGeo = new THREE.SphereGeometry(0.06, 8, 8);
      for (let i = 0; i < 24; i++) {
        const p = new THREE.Mesh(particleGeo, getMaterial(0x60a5fa, 0.5));
        p.position.set(-4 + Math.random() * 8, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4);
        scene.add(p);
        fluidParticles.push(p);
      }
      meshes.particles = fluidParticles;

    } else if (experimentId === 'physics-photoelectric') {
      // Electrodes (Emitter Left, Collector Right) inside vacuum tube (Polished Metals)
      const emitter = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.15), getPBRMaterial('chrome', 0x4b5563));
      emitter.rotation.z = Math.PI / 2;
      emitter.position.set(-3, 0, 0);
      scene.add(emitter);

      const collector = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.0, 0.15), getPBRMaterial('chrome', 0x9ca3af));
      collector.rotation.z = Math.PI / 2;
      collector.position.set(3, 0, 0);
      scene.add(collector);

      // Vacuum Tube transparent shield (Double-sided physical clear glass)
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 7.0, 32, 1, true), getPBRMaterial('glass', 0xffffff));
      shield.rotation.z = Math.PI / 2;
      scene.add(shield);

      // Incoming Light waves/photons particles (Glowing golden spheres)
      const photons: THREE.Mesh[] = [];
      const photonGeo = new THREE.SphereGeometry(0.06, 8, 8);
      for (let i = 0; i < 10; i++) {
        const photon = new THREE.Mesh(photonGeo, getPBRMaterial('neon', 0xeab308, 1.8));
        photon.position.set(-5 - i * 0.5, 2 - i * 0.2, 0);
        scene.add(photon);
        photons.push(photon);
      }
      meshes.photons = photons;

      // Ejected Electrons particles flying to collector (Glowing blue spheres)
      const electrons: THREE.Mesh[] = [];
      const electronGeo = new THREE.SphereGeometry(0.05, 8, 8);
      for (let i = 0; i < 15; i++) {
        const electron = new THREE.Mesh(electronGeo, getPBRMaterial('neon', 0x22d3ee, 1.8));
        electron.position.set(-3, (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.5);
        scene.add(electron);
        electrons.push(electron);
      }
      meshes.electrons = electrons;

    } else if (experimentId === 'physics-centripetal') {
      // Rotating shaft pillar (Polished steel pillar)
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3), getPBRMaterial('chrome', 0x94a3b8));
      shaft.position.y = -0.5;
      scene.add(shaft);

      // Horizontal rotating arm (Steel girder)
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5.0), getPBRMaterial('chrome', 0x475569));
      arm.rotation.z = Math.PI / 2;
      scene.add(arm);
      meshes.rotatingArm = arm;

      // Tethered mass sphere (Glossy cyan reflecting bob!)
      const bob = new THREE.Mesh(new THREE.SphereGeometry(0.4, 32, 32), getPBRMaterial('chrome', 0x06b6d4));
      bob.castShadow = true;
      scene.add(bob);
      meshes.bob = bob;

      // Center force tension arrow pointing inward (Volumetric indicator)
      const arrow = createVolumetricArrow(scene, 0xef4444, 1.2);
      arrow.position.set(0, 0, 0);
      scene.add(arrow);
      meshes.tensionArrow = arrow;

    } else if (experimentId === 'physics-induction') {
      // Solenoid coils mesh (Inductive glowing copper coils!)
      const solenoid = new THREE.Group();
      for (let i = -1.5; i <= 1.5; i += 0.3) {
        const ringGeo = new THREE.TorusGeometry(1.0, 0.08, 16, 100);
        const ring = new THREE.Mesh(ringGeo, getPBRMaterial('coils', 0xd97706));
        ring.rotation.y = Math.PI / 2;
        ring.position.x = i;
        solenoid.add(ring);
      }
      scene.add(solenoid);

      // Galvanometer analog display dial (Carbon casing)
      const dialBase = new THREE.Mesh(new THREE.BoxGeometry(2, 1.5, 0.2), getPBRMaterial('carbon', 0x1e293b));
      dialBase.position.set(0, -1.2, -2.5);
      scene.add(dialBase);

      const dialNeedle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.8), getPBRMaterial('chrome', 0xef4444));
      dialNeedle.position.set(0, -1.2, -2.3);
      dialNeedle.rotation.z = 0; // neutral center
      scene.add(dialNeedle);
      meshes.needle = dialNeedle;

      // Moving bar magnet passing through solenoid center (Chrome North/South poles!)
      const magnet = new THREE.Group();
      const nHalf = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.5, 0.5), getPBRMaterial('chrome', 0xef4444));
      nHalf.position.x = 0.625;
      const sHalf = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.5, 0.5), getPBRMaterial('chrome', 0x3b82f6));
      sHalf.position.x = -0.625;
      magnet.add(nHalf, sHalf);
      magnet.position.set(-4.0, 0, 0);
      scene.add(magnet);
      meshes.magnet = magnet;

    } else if (experimentId.startsWith('chem-')) {
      // Chemistry Lab Apparatus: Beakers, Flasks, Burners, Galvanic Cells, Gas Syringes, & Molecules
      const standBase = new THREE.Mesh(new THREE.BoxGeometry(4, 0.2, 4), getPBRMaterial('carbon', 0x111827));
      standBase.position.set(0, -1.9, 0);
      standBase.receiveShadow = true;
      scene.add(standBase);

      if (experimentId === 'chem-periodic') {
        const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 24), getPBRMaterial('neon', 0xef4444, 1.8));
        scene.add(nucleus);
        meshes.nucleus = nucleus;
        const eGroup = new THREE.Group();
        for (let i = 0; i < 3; i++) {
          const ringGeo = new THREE.TorusGeometry(1.2 + i * 0.6, 0.02, 16, 64);
          const ringMat = getPBRMaterial('neon', 0x22d3ee, 0.8);
          const ring = new THREE.Mesh(ringGeo, ringMat);
          ring.rotation.x = Math.PI / 3 * i;
          eGroup.add(ring);
          const electron = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 16), getPBRMaterial('neon', 0x22d3ee, 2.0));
          electron.position.set(1.2 + i * 0.6, 0, 0);
          eGroup.add(electron);
        }
        scene.add(eGroup);
        meshes.eGroup = eGroup;
      } else if (experimentId === 'chem-titration') {
        const standRod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5), getPBRMaterial('chrome', 0x64748b));
        standRod.position.set(-1.2, 0.5, 0);
        scene.add(standRod);
        const burette = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 3.0, 24, 1, true), getPBRMaterial('glass', 0xffffff));
        burette.position.set(0, 1.2, 0);
        scene.add(burette);
        meshes.burette = burette;
        
        const flask = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 1.3, 1.8, 32), getPBRMaterial('glass', 0xffffff));
        flask.position.set(0, -0.8, 0);
        scene.add(flask);
        const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 1.25, 1.2, 32), getPBRMaterial('neon', 0x10b981, 0.8));
        liquid.position.set(0, -0.9, 0);
        scene.add(liquid);
        meshes.liquid = liquid;
      } else if (experimentId === 'chem-bonding') {
        const latticeGroup = new THREE.Group();
        for (let x = -1; x <= 1; x++) {
          for (let y = -1; y <= 1; y++) {
            for (let z = -1; z <= 1; z++) {
              const isNa = (x + y + z) % 2 === 0;
              const sphere = new THREE.Mesh(
                new THREE.SphereGeometry(isNa ? 0.25 : 0.35, 16, 16),
                getPBRMaterial('neon', isNa ? 0x3b82f6 : 0x10b981, 1.2)
              );
              sphere.position.set(x * 0.9, y * 0.9, z * 0.9);
              latticeGroup.add(sphere);
            }
          }
        }
        scene.add(latticeGroup);
        meshes.molGroup = latticeGroup;
      } else if (experimentId === 'chem-thermal') {
        const beaker = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.2, 32, 1, true), getPBRMaterial('glass', 0xffffff));
        beaker.position.set(0, -0.6, 0);
        scene.add(beaker);
        const liquid = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 1.5, 32), getPBRMaterial('neon', 0xef4444, 0.8));
        liquid.position.set(0, -0.9, 0);
        scene.add(liquid);
        meshes.liquid = liquid;
        const thermo = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 3.2, 16), getPBRMaterial('glass', 0xffffff));
        thermo.position.set(0.5, 0.2, 0);
        scene.add(thermo);
        const thermoLiquid = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.0, 16), getPBRMaterial('neon', 0xef4444, 2.0));
        thermoLiquid.position.set(0.5, 0.0, 0);
        scene.add(thermoLiquid);
        meshes.thermoLiquid = thermoLiquid;
      } else if (experimentId === 'chem-electrolysis') {
        const beaker = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.5, 32, 1, true), getPBRMaterial('glass', 0xffffff));
        beaker.position.set(0, -0.6, 0);
        scene.add(beaker);
        const liquid = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 1.8, 32), getPBRMaterial('neon', 0x3b82f6, 0.6));
        liquid.position.set(0, -0.9, 0);
        scene.add(liquid);
        meshes.liquid = liquid;
        const bubbles = createBubbleParticleSystem(60);
        bubbles.position.set(0, -0.8, 0);
        scene.add(bubbles);
        meshes.bubbles = bubbles;
      } else if (experimentId === 'chem-kinetics') {
        const flask = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.5, 2.0, 32), getPBRMaterial('glass', 0xffffff));
        flask.position.set(-1.0, -0.6, 0);
        scene.add(flask);
        const syringe = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 2.5, 24), getPBRMaterial('chrome', 0x94a3b8));
        syringe.rotation.z = Math.PI / 2;
        syringe.position.set(1.2, 0.2, 0);
        scene.add(syringe);
        meshes.syringe = syringe;
      } else if (experimentId === 'chem-gaslaws') {
        const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 2.8, 32, 1, true), getPBRMaterial('glass', 0xffffff));
        cylinder.position.set(0, -0.4, 0);
        scene.add(cylinder);
        const piston = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 0.2, 32), getPBRMaterial('chrome', 0x64748b));
        piston.position.set(0, 0.5, 0);
        scene.add(piston);
        meshes.piston = piston;
        const bubbles = createBubbleParticleSystem(40);
        bubbles.position.set(0, -0.6, 0);
        scene.add(bubbles);
        meshes.bubbles = bubbles;
      } else if (experimentId === 'chem-precipitation') {
        const beaker = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 2.5, 32, 1, true), getPBRMaterial('glass', 0xffffff));
        beaker.position.set(0, -0.6, 0);
        scene.add(beaker);
        const liquid = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 1.8, 32), getPBRMaterial('neon', 0xfacc15, 0.5));
        liquid.position.set(0, -0.9, 0);
        scene.add(liquid);
        meshes.liquid = liquid;
        const cloud = createPrecipitationCloud(100, 0xfef08a);
        cloud.position.set(0, -0.8, 0);
        scene.add(cloud);
        meshes.cloud = cloud;
      } else if (experimentId === 'chem-flametest') {
        const burnerBase = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.7, 1.2, 24), getPBRMaterial('brass', 0xd97706));
        burnerBase.position.set(0, -1.3, 0);
        scene.add(burnerBase);
        const flameGeo = new THREE.ConeGeometry(0.5, 2.0, 24);
        const flameMat = getPBRMaterial('neon', 0x3b82f6, 2.0);
        const flame = new THREE.Mesh(flameGeo, flameMat);
        flame.position.set(0, -0.1, 0);
        scene.add(flame);
        meshes.flame = flame;
      } else if (experimentId === 'chem-electrochem') {
        const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.8, 24, 1, true), getPBRMaterial('glass', 0xffffff));
        b1.position.set(-1.2, -0.8, 0);
        const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.8, 24, 1, true), getPBRMaterial('glass', 0xffffff));
        b2.position.set(1.2, -0.8, 0);
        scene.add(b1, b2);
        const bridge = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.1, 16, 32, Math.PI), getPBRMaterial('glass', 0xffffff));
        bridge.position.set(0, -0.3, 0);
        scene.add(bridge);
        const meter = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.8, 0.4), getPBRMaterial('brass', 0xb45309));
        meter.position.set(0, 1.0, 0);
        scene.add(meter);
      } else if (experimentId === 'chem-vsepr') {
        const molGroup = new THREE.Group();
        const center = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 24), getPBRMaterial('neon', 0x3b82f6, 1.5));
        molGroup.add(center);
        for (let i = 0; i < 4; i++) {
          const arm = new THREE.Mesh(new THREE.SphereGeometry(0.3, 16, 16), getPBRMaterial('neon', 0xffffff, 1.2));
          const angle = (i / 4) * Math.PI * 2;
          arm.position.set(Math.cos(angle) * 1.1, (i % 2 === 0 ? 0.6 : -0.6), Math.sin(angle) * 1.1);
          molGroup.add(arm);
        }
        scene.add(molGroup);
        meshes.molGroup = molGroup;
      } else if (experimentId === 'chem-crystal') {
        const latticeGroup = new THREE.Group();
        for (let x = 0; x < 2; x++) {
          for (let y = 0; y < 2; y++) {
            for (let z = 0; z < 2; z++) {
              const atom = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 16), getPBRMaterial('neon', 0xa855f7, 1.4));
              atom.position.set((x - 0.5) * 1.8, (y - 0.5) * 1.8, (z - 0.5) * 1.8);
              latticeGroup.add(atom);
            }
          }
        }
        scene.add(latticeGroup);
        meshes.molGroup = latticeGroup;
      } else if (experimentId === 'chem-radioactive') {
        const gridGroup = new THREE.Group();
        for (let i = 0; i < 16; i++) {
          const x = (i % 4) * 0.8 - 1.2;
          const y = Math.floor(i / 4) * 0.8 - 1.2;
          const atom = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 16), getPBRMaterial('neon', 0x8b5cf6, 1.6));
          atom.position.set(x, y, 0);
          gridGroup.add(atom);
        }
        scene.add(gridGroup);
        meshes.molGroup = gridGroup;
      } else {
        const beakerGeo = new THREE.CylinderGeometry(1.2, 1.2, 2.5, 32, 1, true);
        const beaker = new THREE.Mesh(beakerGeo, getPBRMaterial('glass', 0xffffff));
        beaker.position.set(0, -0.6, 0);
        scene.add(beaker);
        meshes.beaker = beaker;

        const liquidGeo = new THREE.CylinderGeometry(1.15, 1.15, 1.8, 32);
        const liquidMat = getPBRMaterial('neon', 0x10b981, 0.5);
        const liquid = new THREE.Mesh(liquidGeo, liquidMat);
        liquid.position.set(0, -0.9, 0);
        scene.add(liquid);
        meshes.liquid = liquid;

        const molGroup = new THREE.Group();
        for (let i = 0; i < 5; i++) {
          const atomGeo = new THREE.SphereGeometry(0.35, 16, 16);
          const atomMat = getPBRMaterial('neon', i % 2 === 0 ? 0x3b82f6 : 0xef4444, 1.2);
          const atom = new THREE.Mesh(atomGeo, atomMat);
          const angle = (i / 5) * Math.PI * 2;
          atom.position.set(Math.cos(angle) * 1.5, 1.0 + Math.sin(i) * 0.5, Math.sin(angle) * 1.5);
          molGroup.add(atom);
        }
        scene.add(molGroup);
        meshes.molGroup = molGroup;
      }

    } else if (experimentId.startsWith('bio-')) {
      // Biology Lab 3D Specimen & Cellular Engine
      const basePlatform = new THREE.Mesh(new THREE.BoxGeometry(4, 0.2, 4), getPBRMaterial('carbon', 0x1f2937));
      basePlatform.position.set(0, -1.9, 0);
      basePlatform.receiveShadow = true;
      scene.add(basePlatform);

      if (experimentId === 'bio-cell') {
        const cellMembrane = new THREE.Mesh(new THREE.SphereGeometry(1.6, 32, 32), getPBRMaterial('glass', 0x10b981));
        cellMembrane.position.set(0, 0, 0);
        scene.add(cellMembrane);
        meshes.cellMembrane = cellMembrane;

        const organelleGroup = new THREE.Group();
        const nucleus = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 24), getPBRMaterial('neon', 0x8b5cf6, 1.5));
        nucleus.position.set(0, 0.2, 0);
        organelleGroup.add(nucleus);

        for (let i = 0; i < 4; i++) {
          const mito = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.4, 4, 16), getPBRMaterial('neon', 0xef4444, 1.2));
          const angle = (i / 4) * Math.PI * 2;
          mito.position.set(Math.cos(angle) * 0.9, -0.3, Math.sin(angle) * 0.9);
          organelleGroup.add(mito);
        }
        scene.add(organelleGroup);
        meshes.organelleGroup = organelleGroup;
      } else if (experimentId === 'bio-dna') {
        const dnaGroup = new THREE.Group();
        for (let i = 0; i < 12; i++) {
          const y = (i - 6) * 0.25;
          const angle = i * 0.5;
          const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), getPBRMaterial('neon', 0x3b82f6, 1.2));
          s1.position.set(Math.cos(angle) * 0.8, y, Math.sin(angle) * 0.8);
          const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), getPBRMaterial('neon', 0xef4444, 1.2));
          s2.position.set(Math.cos(angle + Math.PI) * 0.8, y, Math.sin(angle + Math.PI) * 0.8);
          dnaGroup.add(s1, s2);
        }
        scene.add(dnaGroup);
        meshes.dnaGroup = dnaGroup;
      } else if (experimentId === 'bio-photosynthesis') {
        const chloroplast = new THREE.Mesh(new THREE.SphereGeometry(1.4, 32, 16), getPBRMaterial('glass', 0x10b981));
        chloroplast.scale.set(1.3, 0.7, 1.0);
        scene.add(chloroplast);
        const thylakoidGroup = new THREE.Group();
        for (let i = 0; i < 3; i++) {
          const tDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.1, 24), getPBRMaterial('neon', 0x22c55e, 1.5));
          tDisk.position.set((i - 1) * 0.6, 0, 0);
          thylakoidGroup.add(tDisk);
        }
        scene.add(thylakoidGroup);
        meshes.organelleGroup = thylakoidGroup;
      } else if (experimentId === 'bio-heart') {
        const heart = new THREE.Mesh(new THREE.SphereGeometry(1.2, 32, 32), getPBRMaterial('neon', 0xef4444, 1.8));
        heart.position.set(0, 0, 0);
        scene.add(heart);
        meshes.heart = heart;
        const bloodStream = createBubbleParticleSystem(40);
        bloodStream.position.set(0, 0, 0);
        scene.add(bloodStream);
        meshes.bloodStream = bloodStream;
      } else if (experimentId === 'bio-mitosis') {
        const cellGroup = new THREE.Group();
        const c1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.8, 4, 16), getPBRMaterial('neon', 0x8b5cf6, 1.6));
        c1.position.set(-0.4, 0, 0);
        const c2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.8, 4, 16), getPBRMaterial('neon', 0xec4899, 1.6));
        c2.position.set(0.4, 0, 0);
        cellGroup.add(c1, c2);
        scene.add(cellGroup);
        meshes.organelleGroup = cellGroup;
      } else if (experimentId === 'bio-enzyme') {
        const enzymeMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2, 2), getPBRMaterial('neon', 0x3b82f6, 1.4));
        scene.add(enzymeMesh);
        const substrate = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 16), getPBRMaterial('neon', 0xfacc15, 1.6));
        substrate.position.set(0, 1.2, 0);
        scene.add(substrate);
        meshes.coreBio = enzymeMesh;
      } else if (experimentId === 'bio-brain') {
        const brainMesh = new THREE.Mesh(new THREE.SphereGeometry(1.3, 32, 32), getPBRMaterial('neon', 0xec4899, 1.4));
        brainMesh.scale.set(1.2, 0.9, 1.0);
        scene.add(brainMesh);
        meshes.coreBio = brainMesh;
      } else if (experimentId === 'bio-neuron') {
        const soma = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 24), getPBRMaterial('neon', 0x06b6d4, 1.8));
        soma.position.set(-1.5, 0, 0);
        const axon = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.0), getPBRMaterial('neon', 0x06b6d4, 1.2));
        axon.rotation.z = Math.PI / 2;
        axon.position.set(0, 0, 0);
        scene.add(soma, axon);
        meshes.coreBio = soma;
      } else if (experimentId === 'bio-respiratory') {
        const lungLeft = new THREE.Mesh(new THREE.SphereGeometry(0.8, 24, 24), getPBRMaterial('neon', 0xf43f5e, 1.5));
        lungLeft.position.set(-0.7, 0, 0);
        lungLeft.scale.set(0.8, 1.3, 0.8);
        const lungRight = new THREE.Mesh(new THREE.SphereGeometry(0.8, 24, 24), getPBRMaterial('neon', 0xf43f5e, 1.5));
        lungRight.position.set(0.7, 0, 0);
        lungRight.scale.set(0.8, 1.3, 0.8);
        scene.add(lungLeft, lungRight);
        meshes.heart = lungLeft;
      } else if (experimentId === 'bio-microscope') {
        const scopeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.0, 0.4, 24), getPBRMaterial('brass', 0xd97706));
        scopeBase.position.set(0, -1.5, 0);
        const scopeArm = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.8), getPBRMaterial('chrome', 0x64748b));
        scopeArm.position.set(-0.6, 0, 0);
        const eyepiece = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 1.2), getPBRMaterial('chrome', 0x1e293b));
        eyepiece.position.set(0, 1.0, 0);
        scene.add(scopeBase, scopeArm, eyepiece);
        meshes.coreBio = scopeBase;
      } else if (experimentId === 'bio-protein') {
        const ribo = new THREE.Mesh(new THREE.SphereGeometry(1.0, 24, 24), getPBRMaterial('neon', 0x8b5cf6, 1.4));
        scene.add(ribo);
        const chainGroup = new THREE.Group();
        for (let i = 0; i < 6; i++) {
          const aa = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), getPBRMaterial('neon', 0x10b981, 1.6));
          aa.position.set(Math.sin(i) * 0.8, 1.0 + i * 0.3, Math.cos(i) * 0.8);
          chainGroup.add(aa);
        }
        scene.add(chainGroup);
        meshes.organelleGroup = chainGroup;
      } else if (experimentId === 'bio-skeleton') {
        const joint = new THREE.Mesh(new THREE.SphereGeometry(0.6, 24, 24), getPBRMaterial('chrome', 0xe2e8f0));
        joint.position.set(0, 0, 0);
        const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.8), getPBRMaterial('chrome', 0xf8fafc));
        b1.position.set(0, 1.0, 0);
        const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 1.8), getPBRMaterial('chrome', 0xf8fafc));
        b2.position.set(0, -1.0, 0);
        scene.add(joint, b1, b2);
        meshes.coreBio = joint;
      } else if (experimentId === 'bio-ecosystem') {
        const p1 = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.8, 4), getPBRMaterial('neon', 0x22c55e, 1.2));
        p1.position.set(0, -1.2, 0);
        const p2 = new THREE.Mesh(new THREE.ConeGeometry(1.2, 0.8, 4), getPBRMaterial('neon', 0xeab308, 1.2));
        p2.position.set(0, -0.3, 0);
        const p3 = new THREE.Mesh(new THREE.ConeGeometry(0.7, 0.8, 4), getPBRMaterial('neon', 0xef4444, 1.2));
        p3.position.set(0, 0.6, 0);
        scene.add(p1, p2, p3);
        meshes.coreBio = p1;
      } else if (experimentId === 'bio-virus') {
        const capsid = new THREE.Mesh(new THREE.IcosahedronGeometry(1.0, 1), getPBRMaterial('neon', 0xa855f7, 1.8));
        scene.add(capsid);
        const legsGroup = new THREE.Group();
        for (let i = 0; i < 6; i++) {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.2), getPBRMaterial('neon', 0xa855f7, 1.2));
          const angle = (i / 6) * Math.PI * 2;
          leg.position.set(Math.cos(angle) * 0.8, -1.0, Math.sin(angle) * 0.8);
          legsGroup.add(leg);
        }
        scene.add(legsGroup);
        meshes.coreBio = capsid;
      } else if (experimentId === 'bio-bacteria') {
        const bac = new THREE.Mesh(new THREE.CapsuleGeometry(0.6, 1.8, 8, 24), getPBRMaterial('neon', 0x10b981, 1.5));
        scene.add(bac);
        meshes.coreBio = bac;
      } else if (experimentId === 'bio-transpiration') {
        const g1 = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.3, 16, 32, Math.PI), getPBRMaterial('neon', 0x22c55e, 1.4));
        g1.position.set(-0.2, 0, 0);
        const g2 = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.3, 16, 32, Math.PI), getPBRMaterial('neon', 0x22c55e, 1.4));
        g2.rotation.z = Math.PI;
        g2.position.set(0.2, 0, 0);
        scene.add(g1, g2);
        meshes.coreBio = g1;
      } else {
        const coreBio = new THREE.Mesh(new THREE.DodecahedronGeometry(1.2, 1), getPBRMaterial('neon', 0xa855f7, 1.5));
        scene.add(coreBio);
        meshes.coreBio = coreBio;
      }

    } else {
      // 7. DEFAULT STANDBY ATOM MODEL (Glowing neon core nucleus!)
      const core = new THREE.Mesh(new THREE.SphereGeometry(1.2, 32, 32), getPBRMaterial('neon', 0x06b6d4, 1.5));
      scene.add(core);

      // Atomic orbits (rings rotated at angles)
      const orbits: THREE.Mesh[] = [];
      const angles = [
        [0, 0, 0],
        [Math.PI / 4, Math.PI / 4, 0],
        [-Math.PI / 4, Math.PI / 4, 0],
      ];
      angles.forEach(([rx, ry, rz]) => {
        const ringGeo = new THREE.TorusGeometry(3.0, 0.06, 16, 100);
        const ring = new THREE.Mesh(ringGeo, getMaterial(0x06b6d4, 0.2));
        ring.rotation.set(rx, ry, rz);
        scene.add(ring);
        orbits.push(ring);

        // Orbiting electron ball
        const eBall = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 16), getMaterial(0xfacc15, 1.0));
        scene.add(eBall);
        orbits.push(eBall);
      });
      meshes.orbits = orbits;
    }

    // 8. RESIZE EVENT LISTENER
    const handleResize = () => {
      if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
      const w = containerRef.current.clientWidth;
      const h = containerRef.current.clientHeight;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // 9. ANIMATION LOOP FUNCTION
    let lastTime = 0;
    const animate = (time: number) => {
      const dt = (time - lastTime) / 1000;
      lastTime = time;

      const runSim = isPlaying;

      if (controlsRef.current) controlsRef.current.update();

      if (autoRotate && cameraRef.current) {
        const speed = 0.003;
        const x = cameraRef.current.position.x;
        const z = cameraRef.current.position.z;
        cameraRef.current.position.x = x * Math.cos(speed) - z * Math.sin(speed);
        cameraRef.current.position.z = x * Math.sin(speed) + z * Math.cos(speed);
      }

      // Handle individual animation calculations
      if (experimentId === 'physics-pendulum') {
        const bob = meshes.bob;
        const string = meshes.string;
        const trail = meshes.trail;
        const history = meshes.bobHistory;
        if (bob && string) {
          const L = physicsParams.pendulumLength ?? 2.5;
          const g = physicsParams.pendulumGravity ?? 9.81;
          const maxTheta = (physicsParams.pendulumAngle ?? 30) * (Math.PI / 180);

          // theta(t) = theta0 * cos(sqrt(g/L)*t)
          const omega = Math.sqrt(g / L);
          const theta = runSim ? maxTheta * Math.cos(omega * (time / 1000)) : maxTheta;

          // Bob position
          const x = L * Math.sin(theta);
          const y = 4.0 - L * Math.cos(theta); // Pivot is at Y=4.0
          bob.position.set(x, y, 0);

          // Update string line vertices
          const pts = [new THREE.Vector3(0, 4, 0), new THREE.Vector3(x, y, 0)];
          string.geometry.setFromPoints(pts);

          if (runSim && trail && history) {
            history.unshift(new THREE.Vector3(x, y, 0));
            if (history.length > 35) history.pop();
            const posAttr = trail.geometry.getAttribute('position') as THREE.BufferAttribute;
            for (let i = 0; i < history.length; i++) {
              posAttr.setXYZ(i, history[i].x, history[i].y, history[i].z);
            }
            posAttr.needsUpdate = true;
          }
        }

      } else if (experimentId === 'physics-circuit') {
        const bulb = meshes.bulb;
        const filament = meshes.filament;
        const electrons = meshes.electrons;
        const path = meshes.electronPath;

        const V = physicsParams.circuitVoltage ?? 12.0;
        const R = physicsParams.circuitResistance ?? 10.0;
        const closed = physicsParams.circuitSwitchClosed ?? true;
        const I = closed ? V / R : 0;
        const P = closed ? (V * V) / R : 0;

        // Bulb glow intensity proportional to electrical Power
        if (bulb && filament) {
          const glow = Math.min(P / 15, 1.8);
          bulb.material.color.setHex(closed ? 0xfef08a : 0xfffbeb);
          bulb.material.emissiveIntensity = glow;
          bulb.material.opacity = closed ? 0.9 : 0.6;
          filament.material.emissiveIntensity = closed ? 2.0 : 0.1;
        }

        // Electrons flowing speed proportional to Current
        if (electrons && path && runSim && closed) {
          electrons.forEach((elec: THREE.Mesh, index: number) => {
            const speed = 0.5 * I;
            const progress = ((time / 1000) * speed + index * 0.4) % path.length;
            const segmentIdx = Math.floor(progress);
            const ratio = progress - segmentIdx;

            const pStart = path[segmentIdx];
            const pEnd = path[(segmentIdx + 1) % path.length];
            if (pStart && pEnd) {
              elec.position.lerpVectors(pStart, pEnd, ratio);
              elec.visible = true;
            }
          });
        } else if (electrons && !closed) {
          electrons.forEach((elec: THREE.Mesh) => {
            elec.visible = false;
          });
        }

      } else if (experimentId === 'physics-buoyancy') {
        const block = meshes.floatingBlock;
        const buoyArr = meshes.buoyArrow;
        const gravArr = meshes.gravArrow;

        const fluidD = physicsParams.buoyancyDensity ?? 1000;
        const objD = physicsParams.buoyancyObjectDensity ?? 500;

        if (block) {
          // Calculate floating Y level based on Archimedes density displacement ratio
          const submergedRatio = Math.min(objD / fluidD, 1.0);
          const equilibriumY = -0.6 + (0.6 - submergedRatio * 1.2);
          
          let y = equilibriumY;
          if (runSim) {
            // Harmonic bobbing on waves
            y += Math.sin(time / 200) * 0.12 * (1.0 - submergedRatio * 0.3);
          }
          block.position.set(0, y, 0);

          // Force Arrows scaling
          if (buoyArr && gravArr) {
            buoyArr.scale.set(1, submergedRatio * 1.5, 1);
            gravArr.scale.set(1, (objD / 1000) * 1.2, 1);
            buoyArr.position.y = y + 1.2;
            gravArr.position.y = y - 1.2;
          }
        }

      } else if (experimentId === 'physics-freefall') {
        const ball1 = meshes.ball1;
        const ball2 = meshes.ball2;
        const h0 = physicsParams.freefallHeight ?? 50;
        const g = physicsParams.freefallGravity ?? 9.81;
        const drag = physicsParams.freefallAirResistance ?? true;

        if (ball1 && ball2) {
          const tSim = runSim ? (time / 1000) % 6 : 0;

          // Metal Ball (Heavy, basically ignoring drag)
          const y1 = Math.max(-1.7, 5.0 - 0.5 * g * tSim * tSim);
          ball1.position.y = y1;

          // Plastic / Feather ball with drag (Reaches terminal velocity fast)
          const vt = drag ? 3.0 : 999.0; // Terminal velocity
          let y2 = 5.0;
          if (drag) {
            y2 = Math.max(-1.7, 5.0 - vt * tSim + (vt * vt / g) * (1 - Math.exp(-g * tSim / vt)));
          } else {
            y2 = y1;
          }
          ball2.position.y = y2;

          // Spark particle triggers upon ground impact
          if (y1 <= -1.7 && !meshes.ball1Landed) {
            triggerImpactVFX(scene, new THREE.Vector3(-0.5, -1.7, 0), 0x22d3ee);
            meshes.ball1Landed = true;
          }
          if (y2 <= -1.7 && !meshes.ball2Landed) {
            triggerImpactVFX(scene, new THREE.Vector3(0.5, -1.7, 0), 0x10b981);
            meshes.ball2Landed = true;
          }
          // Reset landing state when simulation restarts
          if (tSim < 0.1) {
            meshes.ball1Landed = false;
            meshes.ball2Landed = false;
          }
        }

      } else if (experimentId === 'physics-pulley') {
        const cart = meshes.cart;
        const hang = meshes.hangingWeight;
        const wheels = meshes.wheels;
        const offsets = meshes.wheelOffsets;
        const str = meshes.pulleyString;

        const m1 = physicsParams.pulleyCartMass ?? 5.0;
        const m2 = physicsParams.pulleyHangingMass ?? 2.0;
        const mu = physicsParams.pulleyFriction ?? 0.1;
        const g = 9.81;

        if (cart && hang && str) {
          const tSim = runSim ? (time / 1000) % 5 : 0;
          const forceGravity = m2 * g;
          const forceFriction = mu * m1 * g;
          const acc = Math.max(0, (forceGravity - forceFriction) / (m1 + m2));

          const dist = Math.min(4.4, 0.5 * acc * tSim * tSim); // travel max distance before hitting boundary

          // Cart movement (moves right)
          const cartX = -2.5 + dist;
          cart.position.x = cartX;

          // Wheels rotation
          if (wheels && offsets) {
            wheels.forEach((w: THREE.Mesh, i: number) => {
              w.position.set(cartX + offsets[i][0], -0.4, offsets[i][2]);
              w.rotation.y = -dist * 4;
            });
          }

          // Hanging mass movement (moves down)
          const hangY = -0.5 - dist;
          hang.position.y = hangY;

          // Pulley String vertex update
          const pts = [
            new THREE.Vector3(cartX, -0.1, 0),
            new THREE.Vector3(2.8, -0.1, 0),
            new THREE.Vector3(2.8, hangY, 0),
          ];
          str.geometry.setFromPoints(pts);
        }

      } else if (experimentId === 'physics-hookes') {
        const spring = meshes.spring;
        const box = meshes.massBox;

        const k = physicsParams.hookesK ?? 50;
        const m = physicsParams.hookesMass ?? 2.0;
        const x0 = physicsParams.hookesX0 ?? 1.5;

        if (spring && box) {
          const omega = Math.sqrt(k / m);
          const x = runSim ? x0 * Math.cos(omega * (time / 1000)) : x0;

          // Box horizontal position
          const posX = -1.0 + x;
          box.position.x = posX;

          const tensionFactor = (x - x0) / x0;
          const { points, colors } = buildHeatmapSpringPoints(-3.8, posX - 0.6, 24, 0.35, tensionFactor);
          spring.geometry.setFromPoints(points);
          spring.geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
        }

      } else if (experimentId === 'physics-capacitor') {
        const top = meshes.topPlate;
        const bot = meshes.botPlate;
        const field = meshes.fieldArrows;

        const d = physicsParams.capacitorDistance ?? 0.02; // meters
        const v = physicsParams.capacitorVoltage ?? 100;

        // Visual plate distance mapping
        const visualDist = d * 150; // map 0.01-0.05m to visual scale
        if (top && bot) {
          top.position.y = visualDist / 2;
          bot.position.y = -visualDist / 2;
        }

        // Electric field density visualization
        if (field) {
          const eField = v / d;
          field.scale.set(1, visualDist / 3.0, 1);
          field.visible = v > 0;
        }

      } else if (experimentId === 'physics-lens') {
        const src = meshes.sourceArrow;
        const img = meshes.imageArrow;
        const f = physicsParams.lensFocalLength ?? 15;
        const d_o = physicsParams.lensObjectDistance ?? 30;

        if (src && img) {
          // Lens formula: 1/f = 1/d_o + 1/d_i => d_i = (f * d_o) / (d_o - f)
          const d_i = d_o !== f ? (f * d_o) / (d_o - f) : 999;
          const mag = -d_i / d_o;

          // Visual coordinates scale
          const visScale = 0.12;
          const visObjDist = -d_o * visScale;
          const visImgDist = d_i * visScale;

          src.position.x = visObjDist;

          if (Math.abs(d_o - f) < 1.0) {
            // Infinite image at focus boundary
            img.visible = false;
          } else {
            img.visible = true;
            img.position.x = visImgDist;
            img.scale.set(Math.abs(mag), mag, 1); // scaling sets size & inverted orientation
          }

          // Optics rays paths updates
          const b1 = meshes.beamLine1;
          const b2 = meshes.beamLine2;
          if (b1 && b2) {
            const h = 0.75; // arrow height
            const p1 = [
              new THREE.Vector3(visObjDist, h, 0),
              new THREE.Vector3(0, h, 0),
              new THREE.Vector3(visImgDist, h * mag, 0),
            ];
            b1.geometry.setFromPoints(p1);

            const p2 = [
              new THREE.Vector3(visObjDist, h, 0),
              new THREE.Vector3(0, 0, 0),
              new THREE.Vector3(visImgDist, h * mag, 0),
            ];
            b2.geometry.setFromPoints(p2);
          }
        }

      } else if (experimentId === 'physics-slit') {
        const rippleG = meshes.rippleGroup;
        const d = physicsParams.slitDistance ?? 0.05;
        const lambda = physicsParams.slitWavelength ?? 650;

        if (rippleG && runSim) {
          // Clear older ripples
          rippleG.children.forEach((c: THREE.Object3D) => {
            scene.remove(c);
          });
          rippleG.clear();

          // Spawn periodic circular expanding wave wavefronts
          const timeSec = time / 1000;
          const waveSpeed = 2.0;
          for (let offset of [-0.6 - d * 10, -0.6 + d * 10]) { // two slit positions
            for (let i = 0; i < 5; i++) {
              const r = ((timeSec * waveSpeed + i * 0.8) % 4.0);
              const ringG = new THREE.RingGeometry(r, r + 0.05, 32);
              const ringM = new THREE.MeshBasicMaterial({
                color: lambda > 600 ? 0xef4444 : lambda > 500 ? 0x10b981 : 0x3b82f6,
                transparent: true,
                opacity: Math.max(0, 1.0 - r / 4.0) * 0.3,
                side: THREE.DoubleSide,
              });
              const ring = new THREE.Mesh(ringG, ringM);
              ring.rotation.y = Math.PI / 2;
              ring.position.set(-1.0, 0, offset);
              rippleG.add(ring);
            }
          }
        }

      } else if (experimentId === 'physics-projectile') {
        const ball = meshes.ball;
        const ribbon = meshes.ribbon;
        const thetaDeg = physicsParams.projectileAngle ?? 45;
        const v0 = physicsParams.projectileVelocity ?? 20;
        const g = physicsParams.projectileGravity ?? 9.81;

        if (ball && ribbon) {
          const theta = thetaDeg * (Math.PI / 180);
          const tMax = (2 * v0 * Math.sin(theta)) / g;
          const tSim = runSim ? (time / 1000) % (tMax + 1) : 0;

          // Parabolic trajectory formula
          const visScale = 0.35; // mapping real metrics to Three viewport
          const x = v0 * Math.cos(theta) * tSim;
          const y = v0 * Math.sin(theta) * tSim - 0.5 * g * tSim * tSim;

          const px = -5.0 + x * visScale;
          const py = -1.3 + y * visScale;

          if (tSim <= tMax) {
            ball.position.set(px, py, 0);
          } else {
            ball.position.set(-5.0, -1.3, 0); // resets at impact
          }

          // Build ribbon path
          const pathPts = [];
          for (let t = 0; t <= tMax; t += tMax / 50) {
            const rx = v0 * Math.cos(theta) * t;
            const ry = v0 * Math.sin(theta) * t - 0.5 * g * t * t;
            pathPts.push(new THREE.Vector3(-5.0 + rx * visScale, -1.3 + ry * visScale, 0));
          }
          ribbon.geometry.setFromPoints(pathPts);
        }

      } else if (experimentId === 'physics-gas') {
        const molecules = meshes.molecules;
        const piston = meshes.piston;
        const temp = physicsParams.gasTemperature ?? 300;
        const vol = physicsParams.gasVolume ?? 10;

        // Piston visual level scales with Volume
        const visualPistonY = -1.8 + (vol * 0.45);
        if (piston) {
          piston.position.y = visualPistonY;
        }

        if (molecules && runSim) {
          const velFactor = Math.sqrt(temp / 300) * 1.5; // gas molecule kinetic speed scales with sqrt(T)
          molecules.forEach((m: { mesh: THREE.Mesh; vel: THREE.Vector3 }) => {
            m.mesh.position.addScaledVector(m.vel, velFactor);

            // Bouncing limits
            const limitX = 1.9;
            const limitZ = 1.9;
            const limitYBottom = -1.75;
            const limitYTop = visualPistonY - 0.15;

            if (Math.abs(m.mesh.position.x) > limitX) {
              m.vel.x *= -1;
              m.mesh.position.x = Math.sign(m.mesh.position.x) * limitX;
            }
            if (Math.abs(m.mesh.position.z) > limitZ) {
              m.vel.z *= -1;
              m.mesh.position.z = Math.sign(m.mesh.position.z) * limitZ;
            }
            if (m.mesh.position.y < limitYBottom || m.mesh.position.y > limitYTop) {
              m.vel.y *= -1;
              m.mesh.position.y = m.mesh.position.y < limitYBottom ? limitYBottom : limitYTop;
            }
          });
        }

      } else if (experimentId === 'physics-doppler') {
        const source = meshes.source;
        const waves = meshes.waves;
        const sourceSpeed = physicsParams.dopplerSourceSpeed ?? 30;
        const soundSpeed = physicsParams.dopplerSoundSpeed ?? 343;

        if (source) {
          const tSim = runSim ? (time / 400) % 12 : 0;
          const posX = -6.0 + tSim;
          source.position.x = posX;

          // procedurally spawn soundwave expanding circles
          if (runSim && Math.floor(time) % 20 === 0 && waves) {
            const circleGeo = new THREE.RingGeometry(0.1, 0.15, 32);
            circleGeo.translate(posX, 0, 0); // fixed epicenter
            const circleMat = new THREE.MeshBasicMaterial({
              color: 0x38bdf8,
              transparent: true,
              opacity: 0.4,
              side: THREE.DoubleSide,
            });
            const mesh = new THREE.Mesh(circleGeo, circleMat);
            mesh.rotation.y = Math.PI / 2;
            scene.add(mesh);
            waves.push(mesh);
          }

          // animate waves expanding outwards
          if (waves && runSim) {
            for (let i = waves.length - 1; i >= 0; i--) {
              const w = waves[i];
              w.scale.addScalar(0.04); // expand
              // fade out
              if (w.material instanceof THREE.MeshBasicMaterial) {
                w.material.opacity -= 0.008;
                if (w.material.opacity <= 0) {
                  scene.remove(w);
                  waves.splice(i, 1);
                }
              }
            }
          }
        }

      } else if (experimentId === 'physics-bernoulli') {
        const particles = meshes.particles;
        const speedRatio = physicsParams.bernoulliVelocity1 ?? 2.0;

        if (particles && runSim) {
          particles.forEach((p: THREE.Mesh) => {
            // Speed up inside the narrowing section (X inside [-1, 1])
            const inNarrow = Math.abs(p.position.x) < 1.0;
            const velocity = inNarrow ? speedRatio * 2.5 : speedRatio;
            p.position.x += velocity * 0.015;

            // Loop particles back to beginning
            if (p.position.x > 3.8) {
              p.position.x = -3.8;
              p.position.y = (Math.random() - 0.5) * 0.4;
              p.position.z = (Math.random() - 0.5) * 0.4;
            }
          });
        }

      } else if (experimentId === 'physics-photoelectric') {
        const photons = meshes.photons;
        const electrons = meshes.electrons;
        const freq = physicsParams.photoelectricFrequency ?? 6.0e14;
        const workF = physicsParams.photoelectricWorkFunction ?? 2.3;
        const intensity = physicsParams.photoelectricIntensity ?? 50;

        // Light energy E = hf (h in eVs is 4.14e-15)
        const photonEnergy = (4.14e-15) * freq;
        const hasEmission = photonEnergy > workF;

        if (photons && runSim) {
          photons.forEach((p: THREE.Mesh, i: number) => {
            p.position.x += 0.08;
            p.position.y -= 0.032;
            if (p.position.x > -3.0) { // hits emitter plate
              p.position.set(-6 - i * 0.5, 2 - i * 0.2, 0); // respawn
            }
          });
        }

        if (electrons && runSim) {
          electrons.forEach((e: THREE.Mesh, i: number) => {
            if (hasEmission && i < intensity * 0.15) {
              e.visible = true;
              e.position.x += 0.06 * (photonEnergy - workF + 0.5); // speed scales with excess energy
              if (e.position.x > 3.0) { // hits collector
                e.position.set(-3, (Math.random() - 0.5) * 1.5, (Math.random() - 0.5) * 1.5);
              }
            } else {
              e.visible = false;
            }
          });
        }

      } else if (experimentId === 'physics-centripetal') {
        const arm = meshes.rotatingArm;
        const bob = meshes.bob;
        const arrow = meshes.tensionArrow;

        const omega = physicsParams.centripetalOmega ?? 5;
        const r = physicsParams.centripetalRadius ?? 1.5;

        if (arm && bob && arrow) {
          const theta = runSim ? omega * (time / 1000) : 0;

          // Rotate the metal arm
          arm.rotation.y = theta;

          // Bob position along circular path
          const bx = r * Math.cos(theta);
          const bz = r * Math.sin(theta);
          bob.position.set(bx, 0, bz);

          // Rotate center tension vector pointing straight inward to center shaft
          arrow.position.set(bx, 0, bz);
          arrow.rotation.y = theta + Math.PI; // point 180 degrees opposite of displacement vector
          arrow.scale.set(1, 0.4 + omega * 0.1, 1); // tension scales with angular velocity
        }

      } else if (experimentId === 'physics-induction') {
        const magnet = meshes.magnet;
        const needle = meshes.needle;
        const velocity = physicsParams.inductionVelocity ?? 1.0;

        if (magnet && needle) {
          const cycle = (time / 1500) * velocity;
          const posX = -4.0 + Math.sin(cycle) * 2.8; // move magnet in and out of coil
          magnet.position.x = posX;

          // Galvanometer current needle rotates based on Rate of change of magnetic flux dPhi/dt
          // which is proportional to velocity * cos(cycle)
          if (runSim) {
            const currentInduced = Math.abs(posX) < 1.8 ? velocity * Math.cos(cycle) * 1.2 : 0;
            needle.rotation.z = currentInduced;
          } else {
            needle.rotation.z = 0;
          }
        }

      } else if (experimentId.startsWith('chem-')) {
        const molGroup = meshes.molGroup;
        const liquid = meshes.liquid;
        const flame = meshes.flame;
        const bubbles = meshes.bubbles;
        const cloud = meshes.cloud;

        if (molGroup && runSim) {
          molGroup.rotation.y += 0.01;
        }
        if (liquid && experimentId === 'chem-titration') {
          const baseAdded = physicsParams.baseAdded ?? 12.5;
          const tColor = baseAdded > 25 ? 0xec4899 : 0x10b981;
          if (liquid.material instanceof THREE.MeshStandardMaterial) {
            liquid.material.color.setHex(tColor);
            liquid.material.emissive.setHex(tColor);
          }
        }
        if (flame && experimentId === 'chem-flametest') {
          const salt = physicsParams.flameSalt ?? 'Cu';
          let fColor = 0x22d3ee; // default blue/green
          if (salt === 'Li') fColor = 0xef4444; // Crimson
          else if (salt === 'Na') fColor = 0xfacc15; // Yellow
          else if (salt === 'Cu') fColor = 0x10b981; // Green
          else if (salt === 'K') fColor = 0xa855f7; // Lilac
          if (flame.material instanceof THREE.MeshStandardMaterial) {
            flame.material.color.setHex(fColor);
            flame.material.emissive.setHex(fColor);
            flame.scale.y = 1.0 + Math.sin(time * 0.01) * 0.15;
          }
        }
        if (bubbles && runSim) {
          const posAttr = bubbles.geometry.getAttribute('position') as THREE.BufferAttribute;
          const speedAttr = bubbles.geometry.getAttribute('speed') as THREE.BufferAttribute;
          for (let i = 0; i < posAttr.count; i++) {
            let y = posAttr.getY(i) + speedAttr.getX(i) * 0.02;
            if (y > 0.8) y = -1.2;
            posAttr.setY(i, y);
          }
          posAttr.needsUpdate = true;
        }
        if (cloud && runSim) {
          cloud.rotation.y += 0.005;
        }

      } else if (experimentId.startsWith('bio-')) {
        const organelleGroup = meshes.organelleGroup;
        const dnaGroup = meshes.dnaGroup;
        const heart = meshes.heart;
        const bloodStream = meshes.bloodStream;
        const coreBio = meshes.coreBio;

        if (organelleGroup && runSim) {
          organelleGroup.rotation.y += 0.008;
        }
        if (dnaGroup && runSim) {
          dnaGroup.rotation.y += 0.015;
        }
        if (heart && runSim) {
          const bpm = physicsParams.bpm || 75;
          const pulse = 1.0 + Math.sin(time * 0.005 * (bpm / 60)) * 0.12;
          heart.scale.set(pulse, pulse, pulse);
        }
        if (bloodStream && runSim) {
          const posAttr = bloodStream.geometry.getAttribute('position') as THREE.BufferAttribute;
          for (let i = 0; i < posAttr.count; i++) {
            let y = posAttr.getY(i) + 0.02;
            if (y > 1.2) y = -1.2;
            posAttr.setY(i, y);
          }
          posAttr.needsUpdate = true;
        }
        if (coreBio && runSim) {
          coreBio.rotation.x += 0.005;
          coreBio.rotation.y += 0.01;
        }

      } else {
        // DEFAULT ATOM INTERACTIVE ROTATION
        const orbits = meshes.orbits;
        if (orbits) {
          const speed = time / 1000;
          orbits.forEach((orb: THREE.Mesh, idx: number) => {
            if (idx % 2 === 0) { // ring rotation
              orb.rotation.y = speed * 0.3;
            } else { // electron ball orbiting
              const angle = speed * 1.8 + idx;
              orb.position.set(
                3.0 * Math.cos(angle),
                Math.sin(angle) * 1.5 * (idx === 1 ? 1 : -1),
                3.0 * Math.sin(angle)
              );
            }
          });
        }
      }

      // Pause rendering if tab is hidden (saves GPU power)
      if (document.hidden) {
        animationFrameIdRef.current = requestAnimationFrame(animate);
        return;
      }

      renderer.render(scene, camera);
      animationFrameIdRef.current = requestAnimationFrame(animate);
    };

    animationFrameIdRef.current = requestAnimationFrame(animate);

    // 10. CLEANUP ON UNMOUNT OR CHANGE
    return () => {
      window.removeEventListener('resize', handleResize);
      domElem.removeEventListener('webglcontextlost', handleContextLost);
      domElem.removeEventListener('webglcontextrestored', handleContextRestored);
      if (animationFrameIdRef.current) cancelAnimationFrame(animationFrameIdRef.current);

      // Traversal and disposal of all geometries and materials
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (obj.geometry) obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else if (obj.material) {
            obj.material.dispose();
          }
        }
      });

      if (rendererRef.current) {
        rendererRef.current.dispose();
      }
    };
  }, [experimentId, isPlaying, wireframe, autoRotate, physicsParams]);

  return (
    <div
      ref={containerRef}
      className="w-full h-full rounded-2xl overflow-hidden relative shadow-inner bg-black"
    />
  );
};
