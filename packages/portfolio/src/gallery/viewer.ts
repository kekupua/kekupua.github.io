import {
  Box3,
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  OrthographicCamera,
  Raycaster,
  Scene,
  Spherical,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { isShark, type Model } from "./collection";
import { createRipple } from "./ripple";
import { glaze } from "./glaze";

function release(mesh: Mesh, material: MeshStandardMaterial) {
  mesh.geometry.dispose();
  material.map?.dispose();
  material.map?.image?.close?.();
  material.dispose();
  if (mesh.material !== material && !Array.isArray(mesh.material)) mesh.material.dispose();
}

// The gallery owns one context. Only the selected GLB, its texture and its
// optional clips live on the GPU. Idle and off-screen scenes have no frame loop.
export function createViewer(canvas: HTMLCanvasElement, onLoss: () => void) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
  const camera = new OrthographicCamera(-1, 1, 1, -1, 0.01, 50);
  const scene = new Scene();
  const key = new DirectionalLight(0xfff3dc, 2.15);
  key.position.set(-3, 5, 4);
  const rim = new DirectionalLight(0xffefce, 1.7);
  rim.position.set(3, 3, -4);
  scene.add(key, rim, new HemisphereLight(0xfffaff, 0xffe1ce, 1.95));
  const orbit = new OrbitControls(camera, canvas);
  orbit.enablePan = false;
  orbit.rotateSpeed = 0.56;
  orbit.autoRotateSpeed = 2.8;
  orbit.minZoom = 0.7;
  orbit.maxZoom = 2.8;

  let active:
    | {
        mesh: Mesh;
        material: MeshStandardMaterial;
        size: Vector3;
        ripple?: ReturnType<typeof createRipple>;
      }
    | undefined;
  let request: AbortController | undefined;
  let visible = false;
  let presented = false;
  let frame = 0;
  let needsResize = true;
  let lastTime = 0;
  let playing = false;

  function schedule() {
    if (!frame && presented && visible && active && !document.hidden)
      frame = requestAnimationFrame(draw);
  }
  function draw(time: number) {
    if (!presented || !visible || !active || document.hidden) {
      frame = 0;
      return;
    }
    if (needsResize) resize();
    const elapsed = lastTime ? Math.min((time - lastTime) / 1000, 0.1) : 0;
    if (orbit.autoRotate) orbit.update(elapsed);
    if (playing) playing = active.ripple.advance(elapsed);
    renderer.render(scene, camera);
    frame = 0;
    lastTime = 0;
    if (playing || orbit.autoRotate) {
      lastTime = time;
      schedule();
    }
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w < 2 || h < 2 || !active) return;
    needsResize = false;
    const dpr = Math.min(devicePixelRatio, 2, Math.sqrt(1350000 / (w * h)));
    const width = Math.round(w * dpr),
      pixels = Math.round(h * dpr);
    if (canvas.width !== width || canvas.height !== pixels) renderer.setSize(width, pixels, false);
    const { x, y, z } = active.size;
    const height = Math.max(y * 1.29, (Math.max(x, z) * 1.1 * h) / w);
    const shadow = Math.min(0.68, ((Math.max(x, z) * h) / height / w) * 0.86);
    canvas.parentElement.style.setProperty("--shadow-width", shadow * 100 + "%");
    camera.top = height / 2;
    camera.bottom = -height / 2;
    camera.right = (height * w) / h / 2;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
  }
  // Resizing clears the WebGL buffer. Resize and draw together so a transient
  // layout size can never expose an empty frame while the viewer is idle.
  const bounds = new ResizeObserver(() => {
    needsResize = true;
    schedule();
  });
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    lastTime = 0;
    schedule();
  });
  visibility.observe(canvas);
  bounds.observe(canvas);
  document.addEventListener("visibilitychange", schedule);
  function lost() {
    clear();
    onLoss();
  }
  canvas.addEventListener("webglcontextlost", lost);
  orbit.addEventListener("change", schedule);

  function clear() {
    presented = false;
    request?.abort();
    lastTime = 0;
    playing = false;
    orbit.autoRotate = false;
    if (active) {
      const { mesh, material } = active;
      scene.remove(mesh);
      release(mesh, material);
      active = undefined;
    }
  }

  async function load(model: Model) {
    clear();
    request = new AbortController();
    const { signal } = request;
    const response = await fetch(`/gallery/${model.id}.glb`, { signal });
    if (!response.ok) throw new Error("Model unavailable");
    const gltf = await new GLTFLoader().parseAsync(await response.arrayBuffer(), "");
    const mesh = gltf.scene.children[0] as Mesh;
    const material = mesh.material as MeshStandardMaterial;
    if (signal.aborted || renderer.getContext().isContextLost()) {
      release(mesh, material);
      throw new Error("Model load interrupted");
    }
    if (isShark(model)) mesh.material = glaze(material.map!);
    const box = new Box3().setFromArray(mesh.geometry.getAttribute("position").array);
    mesh.position.copy(box.getCenter(new Vector3())).negate();
    scene.add(mesh);
    const ripple = isShark(model)
      ? createRipple(gltf.animations, mesh.morphTargetInfluences)
      : undefined;
    active = { mesh, material, size: box.getSize(new Vector3()), ripple };
    const [az, el] = model.view.map(MathUtils.degToRad);
    camera.position.setFromSpherical(new Spherical(8, Math.PI / 2 - el, az));
    camera.zoom = 1;
    orbit.update();
    orbit.saveState();
  }

  function poke(event?: MouseEvent) {
    if (!active?.ripple) return;
    let location = 0.104;
    if (event) {
      const rect = canvas.getBoundingClientRect();
      const ray = new Raycaster();
      ray.setFromCamera(
        new Vector2(
          (2 * (event.clientX - rect.left)) / rect.width - 1,
          1 - (2 * (event.clientY - rect.top)) / rect.height,
        ),
        camera,
      );
      const hit = ray.intersectObject(active.mesh)[0];
      if (!hit) return;
      location = active.mesh.worldToLocal(hit.point).x;
    }
    active.ripple.hit(location);
    playing = true;
    schedule();
  }

  return {
    load,
    poke,
    present() {
      presented = true;
      needsResize = true;
      schedule();
    },
    spin(value: boolean) {
      orbit.autoRotate = value;
      schedule();
    },
    zoom(factor: number) {
      camera.zoom = MathUtils.clamp(camera.zoom * factor, orbit.minZoom, orbit.maxZoom);
      camera.updateProjectionMatrix();
      schedule();
    },
    rotate(side: number, up: number) {
      const pose = new Spherical().setFromVector3(camera.position);
      pose.theta += (side * Math.PI) / 12;
      pose.phi = MathUtils.clamp(pose.phi - (up * Math.PI) / 12, 0.05, Math.PI - 0.05);
      camera.position.setFromSpherical(pose);
      orbit.update();
      schedule();
    },
    reset() {
      orbit.autoRotate = false;
      orbit.reset();
      active?.ripple?.reset();
      playing = false;
      schedule();
    },
    dispose() {
      clear();
      cancelAnimationFrame(frame);
      bounds.disconnect();
      visibility.disconnect();
      document.removeEventListener("visibilitychange", schedule);
      canvas.removeEventListener("webglcontextlost", lost);
      orbit.dispose();
      renderer.dispose();
    },
  };
}
