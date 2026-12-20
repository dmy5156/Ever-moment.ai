"use client";
import { useState, useEffect, useRef } from "react";
import {
  Stage,
  Layer,
  Rect,
  Circle,
  Text,
  Image as Photo,
  Line,
} from "react-konva";
import type Konva from "konva";
import { Ceremony, date, registry } from "@/packages/domain/design";
import { create } from "zustand";
type Layers = Ceremony["card"]["layers"];
export default function Card({
  e,
  names,
  locale,
  save,
  disabled,
  printing,
  photo,
}: {
  printing?: boolean;
  photo?: string;
  e: Ceremony;
  names: string;
  locale: string;
  save: (layers: Layers) => void;
  disabled: boolean;
}) {
  const [store] = useState(() =>
    create<{ past: Layers[]; future: Layers[] }>(() => ({
      past: [],
      future: [],
    })),
  );
  const { past, future } = store();
  const [i, select] = useState(0),
    [image, setImage] = useState<HTMLImageElement>(),
    [scale, resize] = useState(0.3);
  const stage = useRef<Konva.Stage>(null),
    box = useRef<HTMLDivElement>(null);
  const layers = e.card.layers,
    l = layers[i],
    theme = registry[e.page.style];
  useEffect(() => {
    if (printing) {
      resize(1);
      return;
    }
    const ob = new ResizeObserver(([a]) =>
      resize(Math.min(0.5, a.contentRect.width / 1080)),
    );
    ob.observe(box.current!);
    return () => ob.disconnect();
  }, []);
  useEffect(() => {
    setImage(undefined);
    if (!e.page.photo) return;
    const img = new window.Image();
    img.onload = () => setImage(img);
    img.src = photo || "/api/v1/media?id=" + e.page.photo;
    return () => {
      img.onload = null;
    };
  }, [e.page.photo]);
  function commit(next: Layers) {
    store.setState({ past: [...past.slice(-49), layers], future: [] });
    save(next);
  }
  function patch(changes: Partial<Layers[number]>, at = i) {
    commit(layers.map((a, b) => (b === at ? { ...a, ...changes } : a)));
  }
  const bindings = {
    names,
    date: e.start ? date(e, locale) : "",
    title: e.title,
    venue: e.venue,
    none: "",
  };
  async function download(pdf: boolean) {
    await document.fonts.ready;
    const data = stage.current!.toDataURL({ pixelRatio: 1 / scale });
    if (pdf) {
      const { jsPDF } = await import("jspdf");
      const doc = new jsPDF({ unit: "pt", format: [360, 540], compress: true });
      doc.addImage(data, "PNG", 0, 0, 360, 540);
      doc.save("invitation.pdf");
    } else {
      const a = document.createElement("a");
      a.download = "invitation.png";
      a.href = data;
      a.click();
    }
  }
  useEffect(() => {
    if (printing && scale === 1 && (!photo || image)) {
      document.fonts.ready.then(() => {
        stage.current?.draw();
        document.body.dataset.printable = "yes";
      });
    }
  }, [printing, scale, image]);
  return (
    <fieldset disabled={disabled} style={{ minWidth: 0 }}>
      <div className="row">
        <button
          disabled={!past.length}
          onClick={() => {
            store.setState({
              past: past.slice(0, -1),
              future: [layers, ...future],
            });
            save(past.at(-1)!);
            select(0);
          }}
        >
          Undo
        </button>
        <button
          disabled={!future.length}
          onClick={() => {
            store.setState({
              past: [...past, layers],
              future: future.slice(1),
            });
            save(future[0]);
            select(0);
          }}
        >
          Redo
        </button>
        {(["text", "circle", "box", "photo"] as const).map((type) => (
          <button
            key={type}
            disabled={layers.length >= 40 || (type === "photo" && !image)}
            onClick={() => {
              select(layers.length);
              commit([
                ...layers,
                {
                  id: crypto.randomUUID(),
                  type,
                  x: 200,
                  y: 220,
                  rotation: 0,
                  size: type === "text" ? 54 : 200,
                  text: "Your message",
                  color: theme.ink,
                  bind: "none",
                },
              ]);
            }}
          >
            + {type}
          </button>
        ))}
      </div>
      <div ref={box} style={{ maxWidth: 540, margin: "auto" }}>
        <Stage
          ref={stage}
          width={1080 * scale}
          height={1620 * scale}
          scaleX={scale}
          scaleY={scale}
        >
          <Layer>
            <Rect width={1080} height={1620} fill={theme.paper} />
            {[36, 52].map((n) => (
              <Rect
                key={n}
                x={n}
                y={n}
                width={1080 - 2 * n}
                height={1620 - 2 * n}
                stroke={theme.accent}
                strokeWidth={3}
              />
            ))}
            {[215, 1405].map((y) => (
              <Text
                key={y}
                y={y - 65}
                width={1080}
                align="center"
                text="✧"
                fontSize={130}
                fill={theme.accent}
              />
            ))}
            <Line
              points={[350, 870, 730, 870]}
              stroke={theme.accent}
              strokeWidth={2}
            />
            {layers.map((a, j) => {
              const props = {
                x: a.x,
                y: a.y,
                rotation: a.rotation,
                fill: a.color,
                draggable: !disabled,
                onPointerDown: () => select(j),
                onDragEnd: (ev: Konva.KonvaEventObject<DragEvent>) =>
                  patch(
                    {
                      x: Math.max(0, Math.min(1080, ev.target.x())),
                      y: Math.max(0, Math.min(1620, ev.target.y())),
                    },
                    j,
                  ),
              };
              return a.type === "text" ? (
                <Text
                  key={a.id}
                  {...props}
                  text={a.bind === "none" ? a.text : bindings[a.bind]}
                  fontFamily="Cormorant Garamond, Noto Sans Devanagari, serif"
                  width={Math.max(80, 1080 - a.x * 2)}
                  fontSize={a.size}
                  align="center"
                />
              ) : a.type === "circle" ? (
                <Circle key={a.id} {...props} radius={a.size / 2} />
              ) : a.type === "box" ? (
                <Rect key={a.id} {...props} width={a.size} height={a.size} />
              ) : image ? (
                <Photo
                  key={a.id}
                  {...props}
                  image={image}
                  width={a.size}
                  height={(a.size * image.height) / image.width}
                />
              ) : null;
            })}
          </Layer>
        </Stage>
      </div>
      <div className="row">
        <button onClick={() => download(false)}>Export PNG</button>
        <button onClick={() => download(true)}>Export PDF</button>
      </div>
      <label>
        Layer
        <select value={i} onChange={(a) => select(+a.target.value)}>
          {layers.map((a, j) => (
            <option key={a.id} value={j}>
              {j + 1} · {a.type} {a.bind}
            </option>
          ))}
        </select>
      </label>
      {l && (
        <>
          {l.type === "text" && (
            <>
              <label>
                Shared field
                <select
                  value={l.bind}
                  onChange={(a) =>
                    patch({ bind: a.target.value as typeof l.bind })
                  }
                >
                  {Object.keys(bindings).map((k) => (
                    <option key={k}>{k}</option>
                  ))}
                </select>
              </label>
              {l.bind === "none" && (
                <label>
                  Text
                  <input
                    maxLength={200}
                    value={l.text}
                    onChange={(a) => patch({ text: a.target.value })}
                  />
                </label>
              )}
            </>
          )}
          <div className="row">
            {(["size", "rotation", "x", "y"] as const).map((k) => (
              <label key={k}>
                {k}
                <input
                  type="range"
                  min={k === "size" ? 12 : k === "rotation" ? -360 : 0}
                  max={{ size: 500, rotation: 360, x: 1080, y: 1620 }[k]}
                  value={l[k]}
                  onChange={(a) => patch({ [k]: +a.target.value })}
                />
              </label>
            ))}
            <label>
              Color
              <input
                type="color"
                value={l.color}
                onChange={(a) => patch({ color: a.target.value })}
              />
            </label>
            <button
              onClick={() => {
                commit([...layers.filter((a) => a !== l), l]);
                select(layers.length - 1);
              }}
            >
              Bring forward
            </button>
            <button
              onClick={() => {
                commit(layers.filter((a) => a !== l));
                select(0);
              }}
            >
              Delete layer
            </button>
          </div>
        </>
      )}
    </fieldset>
  );
}
