<template>
  <div ref="container" class="three-container"></div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch, toRefs } from 'vue';
import * as THREE from 'three';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import type { User } from '../../../types';

const props = defineProps<{
  users: User[];
  isRunning: boolean;
}>();

const { isRunning } = toRefs(props);

const container = ref<HTMLElement | null>(null);
let scene: THREE.Scene;
let camera: THREE.PerspectiveCamera;
let renderer: CSS3DRenderer;
let animationId: number;
const objects: CSS3DObject[] = [];
const group = new THREE.Group();

// Config
const radius = 375; // Halved radius for extreme compactness

const initThree = () => {
  if (!container.value) return;

  scene = new THREE.Scene();

  camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 1, 10000);
  camera.position.z = 2500;

  renderer = new CSS3DRenderer();
  renderer.setSize(window.innerWidth, window.innerHeight);
  container.value.appendChild(renderer.domElement);

  scene.add(group);
  group.position.y = -50; // Move sphere down by 50px

  window.addEventListener('resize', onWindowResize);
  animate();
};

const onWindowResize = () => {
  if (!camera || !renderer) return;
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
};

const colorPalette = [
  'rgba(0, 127, 255, 0.6)', 
  'rgba(0, 160, 255, 0.6)', 
  'rgba(0, 100, 255, 0.6)', 
  'rgba(30, 144, 255, 0.6)'
];

const getUserColor = (index: number) => {
  return colorPalette[index % colorPalette.length];
};

const createDomElement = (user: User, color: string) => {
  const element = document.createElement('div');
  element.className = 'element-card-3d';
  element.style.backgroundColor = color;

  // Inner container for content rotation fix
  const inner = document.createElement('div');
  inner.className = 'card-inner';
  
  const name = document.createElement('div');
  name.className = 'name';
  name.textContent = user.name;
  inner.appendChild(name);

  const details = document.createElement('div');
  details.className = 'details';
  details.innerHTML = `${user.dept || '部门'}<br/>${user.id}`;
  inner.appendChild(details);

  element.appendChild(inner);

  return element;
};

const updateUsers = () => {
  // Clear existing
  while(group.children.length > 0){ 
    const child = group.children[0];
    if(child) group.remove(child); 
  }
  objects.length = 0;

  // Filter pool users
  const poolUsers = props.users.filter(u => u.status === 'pool');

  poolUsers.forEach((user, i) => {
    const color = getUserColor(i);
    const element = createDomElement(user, color || 'rgba(0, 127, 255, 0.6)');
    
    const object = new CSS3DObject(element);
    
    // Spherical distribution (Fibonacci sphere)
    const phi = Math.acos(-1 + (2 * i) / poolUsers.length);
    const theta = Math.sqrt(poolUsers.length * Math.PI) * phi;

    const vector = new THREE.Vector3();
    vector.setFromSphericalCoords(radius, phi, theta);

    object.position.copy(vector);
    
    // Make object look away from origin (so text is readable from outside)
    const lookAtVector = vector.clone().multiplyScalar(2);
    object.lookAt(lookAtVector);

    // Force vertical alignment (no pitch/roll, only yaw)
    // Target has same Y as object, but X and Z are extended outwards
    // object.lookAt(vector.x * 2, object.position.y, vector.z * 2);

    group.add(object);
    objects.push(object);
  });
};

const targetRotationSpeedY = ref(0.002);
// const targetRotationSpeedX = ref(0.001); // Disable vertical rotation
const currentRotationSpeedY = ref(0.002);
// const currentRotationSpeedX = ref(0.001); // Disable vertical rotation

watch(isRunning, (running) => {
  console.log('ThreeScene: isRunning changed to', running);
  if (running) {
    targetRotationSpeedY.value = 0.3; // Faster rotation
    // targetRotationSpeedX.value = 0.05;
  } else {
    // Immediate stop
    targetRotationSpeedY.value = 0.002;
    // targetRotationSpeedX.value = 0.001;
    currentRotationSpeedY.value = 0.002;
    // currentRotationSpeedX.value = 0.001;
  }
});

const animate = () => {
  animationId = requestAnimationFrame(animate);
  
  // Smooth interpolation for speed
  currentRotationSpeedY.value += (targetRotationSpeedY.value - currentRotationSpeedY.value) * 0.1; // Faster acceleration
  // currentRotationSpeedX.value += (targetRotationSpeedX.value - currentRotationSpeedX.value) * 0.05;

  group.rotation.y += currentRotationSpeedY.value;
  // group.rotation.x += currentRotationSpeedX.value;

  renderer.render(scene, camera);
};

watch(() => props.users, () => {
  updateUsers();
}, { deep: true });

onMounted(() => {
  initThree();
  updateUsers();
});

onUnmounted(() => {
  window.removeEventListener('resize', onWindowResize);
  cancelAnimationFrame(animationId);
  if (container.value && renderer) {
    container.value.removeChild(renderer.domElement);
  }
});
</script>

<style>
/* Global styles for dynamically created 3D elements */
.element-card-3d {
  width: 120px;  /* Adjusted for compactness */
  height: 160px; /* Adjusted for compactness */
  box-shadow: 0 0 12px rgba(0, 255, 255, 0.5);
  border: 1px solid rgba(127, 255, 255, 0.25);
  font-family: Helvetica, sans-serif;
  text-align: center;
  line-height: normal;
  cursor: default;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  /* transition: transform 0.5s; */
  backface-visibility: visible; /* Show back side for transparency effect */
  color: rgba(127, 255, 255, 0.75);
  font-weight: bold;
}

.element-card-3d .name {
  font-size: 24px;
  color: #fff;
  text-shadow: 0 0 5px rgba(0, 255, 255, 0.8);
  margin-bottom: 10px;
}

.element-card-3d .details {
  font-size: 14px;
  color: rgba(127, 255, 255, 0.75);
}

.card-inner {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  /* Fix inverted text issue */
  /* transform: rotate(180deg); */
}

.element-card-3d:hover {
  box-shadow: 0 0 25px rgba(0, 255, 255, 0.8);
  border: 1px solid rgba(127, 255, 255, 0.75);
  z-index: 10; 
  transform: scale(1.1);
}
</style>

<style scoped>
.three-container {
  width: 100%;
  height: 100%;
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
  /* Allow clicks to pass through empty space, but catch on elements? 
     CSS3DRenderer elements catch clicks automatically. 
     Container should not block UI layer. */
}
</style>
