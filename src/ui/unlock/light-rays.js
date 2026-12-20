import { mergeClasses } from "../vendor/classes.js";
import { Mesh, Program, Renderer, Triangle } from "../vendor/ogl.js";
import {
  ErrorBoundary, createComponent, createEffect, createRenderEffect, createSignal, mergeProps, onCleanup, onMount,
} from "../runtime/solid-reactivity.js";
import { fragmentShader, vertexShader } from "./light-rays-shaders.js";

const CONTAINER = "w-full h-full pointer-events-none z-[3] overflow-hidden relative";
const FALLBACK = "bg-linear-to-b from-primary-200/15 to-zinc-950";
const defaults = {
  raysOrigin: "top-center", raysColor: "#ffffff", raysSpeed: 1, lightSpread: 1, rayLength: 2,
  pulsating: false, fadeDistance: 1, saturation: 1, followMouse: true, mouseInfluence: 0.1,
  noiseAmount: 0, distortion: 0, class: "",
};

function colorChannels(color) {
  const channels = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(color);
  return channels ? channels.slice(1).map(channel => parseInt(channel, 16) / 255) : [1, 1, 1];
}

function rayOrigin(origin, width, height) {
  const top = -0.2 * height;
  const bottom = 1.2 * height;
  switch (origin) {
    case "top-left": return { anchor: [0, top], direction: [0, 1] };
    case "top-right": return { anchor: [width, top], direction: [0, 1] };
    case "left": return { anchor: [-0.2 * width, 0.5 * height], direction: [1, 0] };
    case "right": return { anchor: [1.2 * width, 0.5 * height], direction: [-1, 0] };
    case "bottom-left": return { anchor: [0, bottom], direction: [0, -1] };
    case "bottom-center": return { anchor: [0.5 * width, bottom], direction: [0, -1] };
    case "bottom-right": return { anchor: [width, bottom], direction: [0, -1] };
    default: return { anchor: [0.5 * width, top], direction: [0, 1] };
  }
}

function createContainer(className) {
  const node = document.createElement("div");
  createRenderEffect(() => { node.className = className(); });
  return node;
}

function WebGLLightRays(input) {
  const props = mergeProps(defaults, input);
  const container = createContainer(() => mergeClasses(CONTAINER, props.class));
  const [visible, setVisible] = createSignal(false);
  let pointerX = 0.5;
  let pointerY = 0.5;
  let smoothedX = 0.5;
  let smoothedY = 0.5;

  onMount(() => {
    const observer = new IntersectionObserver(entries => setVisible(entries[0].isIntersecting), { threshold: 0.1 });
    observer.observe(container);
    onCleanup(() => observer.disconnect());
  });

  createEffect(() => {
    if (!props.followMouse) return;
    function trackPointer(event) {
      const bounds = container.getBoundingClientRect();
      pointerX = (event.clientX - bounds.left) / bounds.width;
      pointerY = (event.clientY - bounds.top) / bounds.height;
    }
    window.addEventListener("mousemove", trackPointer);
    onCleanup(() => window.removeEventListener("mousemove", trackPointer));
  });

  createEffect(() => {
    if (!visible()) return;
    const pixelRatio = () => Math.min(window.devicePixelRatio, 2);
    const renderer = new Renderer({ dpr: pixelRatio(), alpha: true });
    const { gl } = renderer;
    const { canvas } = gl;
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    container.appendChild(canvas);

    const uniforms = {
      iTime: { value: 0 },
      iResolution: { value: [1, 1] },
      rayPos: { value: [0, 0] },
      rayDir: { value: [0, 1] },
      mousePos: { value: [0.5, 0.5] },
      raysColor: { value: colorChannels(props.raysColor) },
      raysSpeed: { value: props.raysSpeed },
      lightSpread: { value: props.lightSpread },
      rayLength: { value: props.rayLength },
      pulsating: { value: props.pulsating ? 1 : 0 },
      fadeDistance: { value: props.fadeDistance },
      saturation: { value: props.saturation },
      mouseInfluence: { value: props.mouseInfluence },
      noiseAmount: { value: props.noiseAmount },
      distortion: { value: props.distortion },
    };
    const geometry = new Triangle(gl);
    const program = new Program(gl, { vertex: vertexShader, fragment: fragmentShader, uniforms });
    const scene = new Mesh(gl, { geometry, program });

    createEffect(() => { uniforms.raysColor.value = colorChannels(props.raysColor); });
    createEffect(() => { uniforms.pulsating.value = props.pulsating ? 1 : 0; });
    for (const key of [
      "raysSpeed", "lightSpread", "rayLength", "fadeDistance", "saturation", "mouseInfluence", "noiseAmount", "distortion",
    ]) {
      createEffect(() => { uniforms[key].value = props[key]; });
    }

    function resize() {
      renderer.dpr = pixelRatio();
      const { clientWidth, clientHeight } = container;
      renderer.setSize(clientWidth, clientHeight);
      const width = clientWidth * renderer.dpr;
      const height = clientHeight * renderer.dpr;
      const { anchor, direction } = rayOrigin(props.raysOrigin, width, height);
      uniforms.iResolution.value = [width, height];
      uniforms.rayPos.value = anchor;
      uniforms.rayDir.value = direction;
    }
    window.addEventListener("resize", resize);
    resize();

    function render(milliseconds) {
      uniforms.iTime.value = milliseconds * 0.001;
      if (props.followMouse && props.mouseInfluence > 0) {
        const smoothing = 0.92;
        smoothedX = smoothedX * smoothing + pointerX * (1 - smoothing);
        smoothedY = smoothedY * smoothing + pointerY * (1 - smoothing);
        uniforms.mousePos.value = [smoothedX, smoothedY];
      }
      try {
        renderer.render({ scene });
        animationFrame = requestAnimationFrame(render);
      } catch (error) {
        console.warn("WebGL rendering error:", error);
      }
    }

    let animationFrame = requestAnimationFrame(render);
    onCleanup(() => {
      if (animationFrame) cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      try {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        canvas.parentNode?.removeChild(canvas);
      } catch (error) {
        console.warn("Error during WebGL cleanup:", error);
      }
    });
  });

  return container;
}

export function LightRays(props) {
  return createComponent(ErrorBoundary, {
    get fallback() {
      return createContainer(() => mergeClasses(CONTAINER + " " + FALLBACK, props.class));
    },
    get children() {
      return createComponent(WebGLLightRays, props);
    },
  });
}
