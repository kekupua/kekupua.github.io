import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Hand,
  Maximize,
  Minimize,
  Minus,
  Pause,
  Plus,
  Rotate3D,
  RotateCcw,
  Trees,
  Triangle,
  Waves,
  Pointer,
} from "lucide-react";
import { collection, isShark, type Model } from "./collection";
import { Contours, Seal } from "./Artwork";
import type { createViewer } from "./viewer";

const poster = (model: Model) => `/gallery/${model.id}.webp`;
const colors = (model: Model) => ({ "--tint": model.tint, "--ink": model.ink }) as CSSProperties;
const indexFromHash = () =>
  Math.max(
    0,
    collection.findIndex((m) => m.id === location.hash.slice(1)),
  );
const pad = (value: number) => String(value).padStart(2, "0");

function Stage({ model }: { model: Model }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const viewer = useRef<ReturnType<typeof createViewer>>();
  const [state, setState] = useState<"loading" | "ready" | "unavailable">("loading");
  const [attempt, setAttempt] = useState(0);
  const [spin, setSpin] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const expand = useRef<HTMLButtonElement>(null);
  const press = useRef<[number, number]>();
  const ocean = isShark(model);
  const ready = state === "ready";

  useEffect(() => {
    return () => {
      viewer.current?.dispose();
      viewer.current = undefined;
    };
  }, [attempt]);

  useEffect(() => {
    let current = true;
    setSpin(false);
    setState("loading");
    async function load() {
      const target = canvas.current;
      if (!target.getContext("webgl2", { alpha: true, antialias: true }))
        throw new Error("WebGL is unavailable");
      const { createViewer } = await import("./viewer");
      if (!current) return;
      viewer.current ??= createViewer(target, () => setState("unavailable"));
      await viewer.current.load(model);
      if (current) setState("ready");
    }
    load().catch(() => {
      if (current) setState("unavailable");
    });
    return () => {
      current = false;
    };
  }, [model, attempt]);

  // Wait until React has made the canvas visible before drawing the first frame.
  useLayoutEffect(() => {
    if (ready) viewer.current?.present();
  }, [ready]);

  useEffect(() => {
    if (!expanded) return;
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        setExpanded(false);
        expand.current?.focus();
      }
    };
    const other = document.querySelectorAll("header, .collection, footer");
    other.forEach((node) => node.setAttribute("inert", ""));
    document.addEventListener("keydown", escape);
    return () => {
      other.forEach((node) => node.removeAttribute("inert"));
      document.removeEventListener("keydown", escape);
    };
  }, [expanded]);

  function toggleSpin() {
    viewer.current?.spin(!spin);
    setSpin(!spin);
  }
  function reset() {
    setSpin(false);
    viewer.current?.reset();
  }
  function keys(e: KeyboardEvent) {
    const commands: Record<string, () => void> = {
      ArrowRight: () => viewer.current?.rotate(1, 0),
      ArrowLeft: () => viewer.current?.rotate(-1, 0),
      ArrowUp: () => viewer.current?.rotate(0, 1),
      ArrowDown: () => viewer.current?.rotate(0, -1),
      "+": () => viewer.current?.zoom(1.2),
      "-": () => viewer.current?.zoom(1 / 1.2),
      Home: reset,
      Enter: () => viewer.current?.poke(),
    };
    if (!e.ctrlKey && !e.metaKey && commands[e.key]) {
      e.preventDefault();
      commands[e.key]();
    }
  }
  const fullscreen = expanded ? "Exit expanded view" : "Expand view";
  return (
    <section
      className={`stage ${expanded ? "expanded" : ""}`}
      style={colors(model)}
      aria-label="Model viewer"
    >
      <Contours />
      <div className="label" aria-live="polite">
        <div className="origin micro">
          {ocean ? (
            <>
              <Waves />
              Oʻahu, Hawaiʻi
            </>
          ) : (
            <>
              <Trees />
              Pacific Northwest
            </>
          )}
        </div>
        <h2 className={model.name.length > 12 ? "long" : undefined}>{model.name}</h2>
        <p>{model.note}</p>
      </div>

      <div className="image" data-state={state}>
        <div className="shadow" />
        {!ready && <img className="poster" alt={model.name} src={poster(model)} />}
        <canvas
          key={attempt}
          ref={canvas}
          tabIndex={ready ? 0 : -1}
          aria-label={`${model.name} in 3D. Arrow keys rotate, plus and minus zoom, Home resets.${ocean ? " Enter sends a ripple." : ""}`}
          onKeyDown={keys}
          onPointerDown={(e) => {
            press.current = e.isPrimary ? [e.clientX, e.clientY] : undefined;
          }}
          onPointerCancel={() => {
            press.current = undefined;
          }}
          onPointerUp={(e) => {
            const start = press.current;
            press.current = undefined;
            if (ocean && start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 6)
              viewer.current?.poke(e.nativeEvent);
          }}
        />
      </div>

      <div className="actions">
        {state === "unavailable" ? (
          <div role="status">
            Still preview · 3D unavailable{" "}
            <button onClick={() => setAttempt((n) => n + 1)}>Retry</button>
          </div>
        ) : (
          <>
            {ocean && (
              <button disabled={!ready} className="primary" onClick={() => viewer.current?.poke()}>
                <Pointer />
                Poke shark
              </button>
            )}
            <button
              disabled={!ready}
              className={ocean ? "outline" : "primary"}
              aria-pressed={spin}
              onClick={toggleSpin}
            >
              {spin ? <Pause /> : <Rotate3D />}
              {spin ? "Pause" : "Spin"}
            </button>
          </>
        )}
      </div>

      <div className="facts micro">
        <Triangle />
        {model.triangles.toLocaleString("en-US")} triangles <i /> GLB
      </div>
      <div className="hint">
        {state === "loading" && <span role="status">Loading 3D…</span>}
        {ready && (
          <>
            <Hand />
            Drag to rotate <span className="pinch">· Pinch to zoom</span>
          </>
        )}
      </div>
      <div className="tools">
        <button
          title="Zoom out"
          aria-label="Zoom out"
          disabled={!ready}
          onClick={() => viewer.current?.zoom(1 / 1.2)}
        >
          <Minus />
        </button>
        <button
          title="Zoom in"
          aria-label="Zoom in"
          disabled={!ready}
          onClick={() => viewer.current?.zoom(1.2)}
        >
          <Plus />
        </button>
        <button title="Reset view" aria-label="Reset view" disabled={!ready} onClick={reset}>
          <RotateCcw />
        </button>
        <button
          title={fullscreen}
          aria-label={fullscreen}
          ref={expand}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? <Minimize /> : <Maximize />}
        </button>
      </div>
    </section>
  );
}

export function Gallery() {
  const [index, setIndex] = useState(indexFromHash);
  const count = collection.length;
  const main = useRef<HTMLElement>(null);
  useEffect(() => {
    const sync = () => setIndex(indexFromHash());
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  function select(n: number) {
    const next = (n + count) % count;
    history.replaceState(null, "", "#" + collection[next].id);
    setIndex(next);
    if (main.current.getBoundingClientRect().top < 0)
      main.current.scrollIntoView({ block: "start" });
  }

  return (
    <div className="folio">
      <header>
        <Seal />
        <h1>
          Tide <em>&amp;</em> Timber
        </h1>
        <span className="micro">3D Model Gallery</span>
        <a href="/">
          <ArrowLeft />
          Portfolio
        </a>
      </header>
      <main ref={main}>
        <Stage model={collection[index]} />
        <section className="collection" aria-label="Model collection">
          <div className="shelf">
            <h2>Collection</h2>
            <span className="micro">
              {pad(index + 1)} <span>/ {pad(count)}</span>
            </span>
            <button aria-label="Previous model" onClick={() => select(index - 1)}>
              <ArrowLeft />
            </button>
            <button aria-label="Next model" onClick={() => select(index + 1)}>
              <ArrowRight />
            </button>
          </div>
          <div className="models">
            {collection.map((model, i) => (
              <button
                key={model.id}
                style={colors(model)}
                aria-pressed={index === i}
                onClick={() => select(i)}
              >
                <span className="print">
                  <img alt="" src={poster(model)} />
                  {i === index && <Check strokeWidth={3} />}
                </span>
                {model.name}
              </button>
            ))}
          </div>
        </section>
      </main>
      <footer>
        Sean Teramae <Waves /> Oʻahu <span>to</span> Pacific Northwest
      </footer>
    </div>
  );
}
