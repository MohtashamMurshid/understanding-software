import type { CSSProperties, ReactNode } from "react";
import styles from "./diagrams.module.css";
import {
  disc,
  cylinderWall,
  iso,
  plate,
  plateCell,
  plateCellCenter,
  plateGrid,
  polygon,
  polyline,
  segment,
  slab,
  surfaceQuads,
  type Point,
} from "./iso";

/** Tint a quad without leaving it translucent, so overpainting hides what is behind it. */
const tint = (percent: number) =>
  `color-mix(in srgb, var(--blue) ${Math.round(percent)}%, var(--paper))`;

/** Inline custom properties, which React's CSSProperties does not model. */
const cssVars = (vars: Record<string, string | number>) => vars as CSSProperties;

type FrameProps = {
  readonly children: ReactNode;
  readonly className?: string;
  readonly descriptionId: string;
  readonly figure: string;
  readonly height: number;
  readonly id: string;
  readonly margin?: string;
  readonly summary: string;
  readonly title: string;
  readonly titleId: string;
  readonly width: number;
};

/**
 * The bordered plate every figure sits on: hairline rule, edge ticks every 24
 * units, and captions set into the vertical margins.
 */
function Frame({
  children,
  className,
  descriptionId,
  figure,
  height,
  id,
  margin,
  summary,
  title,
  titleId,
  width,
}: FrameProps) {
  const ticks: string[] = [];

  for (let x = 24; x < width; x += 24) {
    ticks.push(`M${x} 0 v5`, `M${x} ${height} v-5`);
  }

  return (
    <svg
      aria-labelledby={`${titleId} ${descriptionId}`}
      className={`${styles.diagram} ${className ?? ""}`}
      role="img"
      viewBox={`0 0 ${width} ${height}`}
    >
      <title id={titleId}>{title}</title>
      <desc id={descriptionId}>{summary}</desc>

      <g className={styles.frame}>
        <rect height={height - 1} width={width - 1} x={0.5} y={0.5} />
        <path d={ticks.join(" ")} />
      </g>

      <g className={styles.margin}>
        <text transform={`rotate(-90 16 ${height - 18})`} x={16} y={height - 18}>
          {figure}
        </text>
        {margin ? (
          <text textAnchor="end" transform={`rotate(-90 ${width - 12} 18)`} x={width - 12} y={18}>
            {margin}
          </text>
        ) : null}
      </g>

      <g id={id}>{children}</g>
    </svg>
  );
}

type CalloutProps = {
  readonly arrow: string;
  readonly edge: number;
  readonly index?: string;
  /** Where the label sits, when it cannot line up with the part it points at. */
  readonly labelY?: number;
  readonly side: "left" | "right";
  readonly sub?: string;
  readonly target: Point;
  readonly title: string;
};

/**
 * A leader line with an arrowhead on the part, plus its label stacked against
 * the plate margin so every callout in a figure shares one alignment. The
 * leader runs level with the label, then elbows towards the part.
 */
function Callout({ arrow, edge, index, labelY, side, sub, target, title }: CalloutProps) {
  const level = labelY ?? target[1];
  const start = side === "left" ? edge + 12 : edge - 12;
  const bend =
    side === "left" ? Math.min(start + 22, target[0]) : Math.max(start - 22, target[0]);

  return (
    <g>
      <path
        className={styles.leader}
        d={polyline([[start, level], [bend, level], target])}
        markerEnd={`url(#${arrow})`}
      />
      <text
        className={styles.leaderText}
        textAnchor={side === "left" ? "end" : "start"}
        x={edge}
        y={level - (sub ? 5 : -3)}
      >
        {index ? <tspan className={styles.leaderIndex}>{index} </tspan> : null}
        {title}
      </text>
      {sub ? (
        <text
          className={styles.leaderSub}
          textAnchor={side === "left" ? "end" : "start"}
          x={edge}
          y={level + 11}
        >
          {sub}
        </text>
      ) : null}
    </g>
  );
}

function ArrowMarker({ id }: { readonly id: string }) {
  return (
    <marker
      id={id}
      markerHeight="8"
      markerWidth="8"
      orient="auto-start-reverse"
      refX="7"
      refY="3"
      viewBox="0 0 8 6"
    >
      <path d="M0 0 7 3 0 6 1.6 3z" fill="var(--blue)" />
    </marker>
  );
}

const CONTACT_COLUMN = 5;
const CONTACT_ROW = 2;

/** FIG.001 — a tap crossing three planes and arriving as a coordinate. */
export function SignalGrid({ className }: { readonly className?: string }) {
  const half = 72;
  const thickness = 7;
  const planes = [
    { y: 46, label: "INTERFACE", sub: "PIXELS + TOUCH" },
    { y: 0, label: "LOGIC", sub: "EVENT + INTENT" },
    { y: -46, label: "SYSTEM", sub: "MEMORY + STATE" },
  ];

  const contact = plateCellCenter(half, half, planes[0].y, 8, CONTACT_COLUMN, CONTACT_ROW);
  const landing = plateCellCenter(half, half, planes[2].y, 8, CONTACT_COLUMN, CONTACT_ROW);

  return (
    <Frame
      className={className}
      descriptionId="fig-signal-desc"
      figure="FIG.001"
      height={300}
      id="fig-signal"
      margin="ONE TAP / THREE TRANSLATIONS"
      summary="An isometric diagram of three stacked planes. A touch lands on a single cell of the top grid and travels straight down through the logic and system planes."
      title="A tap travelling down through three layers of software"
      titleId="fig-signal-title"
      width={520}
    >
      <defs>
        <ArrowMarker id="arrow-signal" />
      </defs>

      <g transform="translate(150 150)">
        {planes
          .slice()
          .reverse()
          .map((plane) => {
            const body = slab(half, half, plane.y, thickness);
            const isSurface = plane.y === planes[0].y;

            return (
              <g key={plane.label}>
                <path className={styles.wall} d={body.leftWall} />
                <path className={styles.wall} d={body.rightWall} />
                <path className={styles.face} d={body.face} />
                <path
                  className={styles.hairline}
                  d={plateGrid(half, half, plane.y, isSurface ? 8 : 4)}
                />
                {isSurface ? (
                  <g className={styles.fill}>
                    <path d={plateCell(half, half, plane.y, 8, CONTACT_COLUMN, CONTACT_ROW)} />
                    <path
                      d={plateCell(half, half, plane.y, 8, CONTACT_COLUMN - 1, CONTACT_ROW)}
                      opacity=".55"
                    />
                    <path
                      d={plateCell(half, half, plane.y, 8, CONTACT_COLUMN, CONTACT_ROW + 1)}
                      opacity=".55"
                    />
                    <path
                      d={plateCell(half, half, plane.y, 8, CONTACT_COLUMN - 1, CONTACT_ROW + 1)}
                      opacity=".3"
                    />
                  </g>
                ) : null}
                <path className={styles.edge} d={body.outline} />
              </g>
            );
          })}

        {/* The descent runs inside the solids, so it is drawn last as hidden detail. */}
        <path
          className={styles.trace}
          d={segment([contact[0], contact[1] - 34], [landing[0], landing[1] + 46])}
          markerEnd="url(#arrow-signal)"
        />

        <g className={styles.mark}>
          <ellipse cx={contact[0]} cy={contact[1]} rx={13} ry={7.5} />
          <ellipse cx={contact[0]} cy={contact[1]} rx={22} ry={12.7} opacity=".45" />
        </g>
        <circle className={styles.node} cx={contact[0]} cy={contact[1]} r={3} />

        {planes.map((plane, index) => (
          <Callout
            arrow="arrow-signal"
            edge={230}
            index={`0${index + 1}`}
            key={plane.label}
            side="right"
            sub={plane.sub}
            target={iso(half, plane.y, -half * 0.9)}
            title={plane.label}
          />
        ))}

        <text className={styles.note} x={contact[0] + 28} y={contact[1] - 26}>
          tap
        </text>
        <text className={styles.note} x={landing[0] + 10} y={landing[1] + 52}>
          x, y
        </text>
      </g>
    </Frame>
  );
}

/** The schematic spring symbol: a zigzag closing on the coil axis at both ends. */
function springPath(
  axis: number,
  top: number,
  bottom: number,
  halfWidth: number,
  turns: number
): string {
  const step = (bottom - top) / turns;
  const points: Point[] = [[axis, top]];

  for (let turn = 0; turn < turns; turn += 1) {
    points.push([axis + (turn % 2 === 0 ? halfWidth : -halfWidth), top + step * (turn + 0.5)]);
  }

  points.push([axis, bottom]);

  return polyline(points);
}

const KEY_AXIS = 300;

/** FIG.004 — a section rather than a projection, so the inside is visible. */
export function KeyswitchSection({ className }: { readonly className?: string }) {
  return (
    <Frame
      className={className}
      descriptionId="fig-key-desc"
      figure="FIG.004"
      height={400}
      id="fig-key"
      margin="SECTION A—A / SWITCH AT REST"
      summary="A cutaway section through a mechanical key switch: keycap, stem, return spring, contacts, and the circuit board beneath. A dashed line follows the signal from the contacts out of the drawing as a scancode."
      title="Section through a key switch, from keycap to scancode"
      titleId="fig-key-title"
      width={780}
    >
      <defs>
        <ArrowMarker id="arrow-key" />
        <pattern
          height="7"
          id="hatch-key"
          patternTransform="rotate(45)"
          patternUnits="userSpaceOnUse"
          width="7"
        >
          {/* Centred in the tile so the stroke is not clipped at the tile edge. */}
          <path className={styles.hatchLine} d="M3.5 0V7" />
        </pattern>
      </defs>

      <path className={styles.centerline} d="M300 26V336" />

      {/* Hatch is applied as an attribute: a url() fragment in an external
          stylesheet resolves against the stylesheet, not this document. */}
      <g className={styles.cut} fill="url(#hatch-key)">
        <path d="M204 152H272V176H230V268H370V176H328V152H396V286H204Z" />
        <path d="M150 286H520V312H150Z" />
      </g>

      {/* Metal reads solid against hatched material. */}
      <g className={styles.metal}>
        <path d="M240 266H250V322H240Z" />
        <path d="M350 266H360V322H350Z" />
      </g>

      {/* Behind the stem, so the coil reads as wrapping it rather than crossing it. */}
      <path
        className={styles.spring}
        d={springPath(KEY_AXIS, 186, 246, 30, 4)}
        style={cssVars({ "--pivot": "246px" })}
      />

      <g className={styles.keyTravel} fill="url(#hatch-key)">
        <path
          className={styles.cut}
          d="M200 48Q300 62 400 48L418 104H182ZM213 60Q300 73 387 60L399 92H201Z"
          fillRule="evenodd"
        />
        <path className={styles.cut} d="M280 104H320V236L312 252H288L280 236Z" />
      </g>

      <path className={`${styles.contact} ${styles.contactLeft}`} d="M245 266H276L292 252" />
      <path className={`${styles.contact} ${styles.contactRight}`} d="M355 266H324L308 252" />

      <path className={styles.trace} d="M355 322V352H588" markerEnd="url(#arrow-key)" />

      <Callout
        arrow="arrow-key"
        edge={130}
        index="01"
        side="left"
        sub="WHAT YOU TOUCH"
        target={[191, 76]}
        title="KEYCAP"
      />
      <Callout
        arrow="arrow-key"
        edge={130}
        index="02"
        side="left"
        sub="TRAVEL 4 MM"
        target={[280, 130]}
        title="STEM"
      />
      <Callout
        arrow="arrow-key"
        edge={130}
        index="03"
        side="left"
        sub="RETURNS THE KEY"
        target={[270, 209]}
        title="SPRING"
      />
      <Callout
        arrow="arrow-key"
        edge={600}
        index="04"
        side="right"
        sub="CIRCUIT CLOSES"
        target={[358, 266]}
        title="CONTACTS"
      />
      <Callout
        arrow="arrow-key"
        edge={600}
        index="05"
        side="right"
        sub="COPPER + FIBREGLASS"
        target={[500, 299]}
        title="BOARD"
      />

      <text className={styles.leaderText} x={600} y={348}>
        <tspan className={styles.leaderIndex}>06 </tspan>
        SCANCODE
      </text>
      <text className={styles.leaderSub} x={600} y={362}>
        NOW IT IS SOFTWARE
      </text>
    </Frame>
  );
}

const PEAKS = [
  { u: -0.14, v: -0.08, spread: 0.17, weight: 1 },
  { u: 0.46, v: 0.34, spread: 0.32, weight: 0.58 },
  { u: -0.58, v: 0.52, spread: 0.12, weight: 0.42 },
  { u: 0.62, v: -0.52, spread: 0.1, weight: 0.32 },
];

const complexity = (u: number, v: number) =>
  Math.min(
    1,
    PEAKS.reduce(
      (total, peak) =>
        total +
        peak.weight *
          Math.exp(-(((u - peak.u) ** 2 + (v - peak.v) ** 2) / peak.spread)),
      0
    )
  );

/** FIG.002 — the same system drawn as a cost surface rather than a diagram. */
export function SystemLandscape({ className }: { readonly className?: string }) {
  const half = 112;
  const divisions = 14;
  const amplitude = 84;
  const floor = -24;
  const quads = surfaceQuads(half, half, divisions, amplitude, complexity);

  /** Samples along one visible boundary, running towards the front vertex. */
  const edgePoints = (axis: "x" | "z"): Point[] =>
    Array.from({ length: divisions + 1 }, (_, step) => {
      const ratio = (step / divisions) * 2 - 1;
      const along = half * ratio;
      const height =
        (axis === "x" ? complexity(1, ratio) : complexity(ratio, 1)) * amplitude;

      return axis === "x" ? iso(half, height, along) : iso(along, height, half);
    });

  /** The wall dropped from a boundary to the base, closed at the two floor corners. */
  const skirt = (axis: "x" | "z") =>
    polygon([
      ...edgePoints(axis),
      iso(half, floor, half),
      axis === "x" ? iso(half, floor, -half) : iso(-half, floor, half),
    ]);

  const peak = iso(-16, complexity(-0.14, -0.08) * amplitude, -9);
  const ridge = iso(half, complexity(1, 0.34) * amplitude, half * 0.34);
  const base = iso(half, floor, half * 0.5);

  return (
    <Frame
      className={className}
      descriptionId="fig-surface-desc"
      figure="FIG.002"
      height={320}
      id="fig-surface"
      margin="COST SURFACE / NOT TO SCALE"
      summary="An isometric surface plot with one dominant peak and three smaller ridges rising from a flat base, drawn as a shaded mesh."
      title="A software system drawn as a landscape of cost and complexity"
      titleId="fig-surface-title"
      width={520}
    >
      <defs>
        <ArrowMarker id="arrow-surface" />
      </defs>

      <g transform="translate(258 158)">
        <path className={styles.ghost} d={plate(half, half, floor)} />

        <path className={styles.skirt} d={skirt("z")} />
        <path className={styles.skirt} d={skirt("x")} />

        <g className={styles.mesh}>
          {quads.map((quad) => (
            <path
              d={quad.path}
              key={quad.path}
              style={cssVars({ "--tint": tint(5 + quad.level * 40) })}
            />
          ))}
        </g>

        <path className={styles.edge} d={polyline(edgePoints("x"))} />
        <path className={styles.edge} d={polyline(edgePoints("z"))} />

        <Callout
          arrow="arrow-surface"
          edge={-140}
          index="01"
          labelY={-116}
          side="left"
          sub="ONE HARD PROBLEM"
          target={peak}
          title="PEAK"
        />
        <Callout
          arrow="arrow-surface"
          edge={142}
          index="02"
          side="right"
          sub="WHAT IT TOUCHES"
          target={ridge}
          title="RIDGE"
        />
        <Callout
          arrow="arrow-surface"
          edge={142}
          index="03"
          side="right"
          sub="WHAT YOU SEE"
          target={base}
          title="BASELINE"
        />
      </g>
    </Frame>
  );
}

type StackLayer = {
  readonly detail: (y: number) => ReactNode;
  readonly index: string;
  readonly side: "left" | "right";
  readonly sub: string;
  readonly title: string;
  readonly y: number;
};

const STACK_HALF = 112;
const STACK_THICKNESS = 11;

function faceRings(y: number, radii: readonly number[]) {
  return radii.map((radius) => {
    const ring = disc(radius, y);

    return <ellipse cx={ring.cx} cy={ring.cy} key={radius} rx={ring.rx} ry={ring.ry} />;
  });
}

const STACK_LAYERS: StackLayer[] = [
  {
    index: "01",
    title: "INTERFACE",
    sub: "PIXELS + INPUT",
    side: "left",
    y: 356,
    detail: (y) => (
      <>
        <path className={styles.hairline} d={plateGrid(STACK_HALF, STACK_HALF, y, 8)} />
        <g className={styles.fill}>
          <path d={plateCell(STACK_HALF, STACK_HALF, y, 8, 5, 2)} />
          <path d={plateCell(STACK_HALF, STACK_HALF, y, 8, 4, 2)} opacity=".5" />
          <path d={plateCell(STACK_HALF, STACK_HALF, y, 8, 5, 3)} opacity=".5" />
          <path d={plateCell(STACK_HALF, STACK_HALF, y, 8, 2, 5)} opacity=".28" />
        </g>
      </>
    ),
  },
  {
    index: "02",
    title: "APPLICATION",
    sub: "RULES + INTENT",
    side: "right",
    y: 214,
    detail: (y) => {
      const nodes: Point[] = [
        iso(-58, y, -34),
        iso(4, y, -62),
        iso(62, y, -6),
        iso(18, y, 46),
        iso(-46, y, 40),
        iso(-4, y, -4),
      ];
      const links = [
        [0, 5],
        [1, 5],
        [2, 5],
        [3, 5],
        [4, 5],
        [0, 1],
        [2, 3],
        [3, 4],
      ];

      return (
        <>
          <path
            className={styles.hairline}
            d={links.map(([a, b]) => segment(nodes[a], nodes[b])).join(" ")}
          />
          {nodes.map(([x, z], position) => (
            <circle
              className={styles.node}
              cx={x}
              cy={z}
              key={`${x}-${z}`}
              r={position === nodes.length - 1 ? 5 : 3.4}
            />
          ))}
        </>
      );
    },
  },
  {
    index: "03",
    title: "RUNTIME",
    sub: "TIME + MEMORY",
    side: "left",
    y: 72,
    detail: (y) => {
      const ticks = Array.from({ length: 24 }, (_, step) => {
        const angle = (step / 24) * Math.PI * 2;
        const inner = disc(step % 6 === 0 ? 58 : 66, y);
        const outer = disc(74, y);

        return segment(
          [inner.rx * Math.cos(angle), inner.cy + inner.ry * Math.sin(angle)],
          [outer.rx * Math.cos(angle), outer.cy + outer.ry * Math.sin(angle)]
        );
      });

      return (
        <>
          <g className={styles.hairline}>{faceRings(y, [88, 74, 58])}</g>
          <path className={styles.hairline} d={ticks.join(" ")} />
          <g className={styles.fill}>{faceRings(y, [26])}</g>
        </>
      );
    },
  },
  {
    index: "04",
    title: "MODEL",
    sub: "MEANING + STATE",
    side: "right",
    y: -70,
    detail: (y) => (
      <>
        <path
          className={styles.hairline}
          d={[
            plate(76, 76, y),
            plate(42, 42, y),
            segment(iso(-76, y, 0), iso(76, y, 0)),
            segment(iso(0, y, -76), iso(0, y, 76)),
          ].join(" ")}
        />
        <g className={styles.fill}>
          <path d={plate(20, 20, y)} />
        </g>
        <g className={styles.node}>
          <circle cx={iso(76, y, 0)[0]} cy={iso(76, y, 0)[1]} r={3.4} />
          <circle cx={iso(-76, y, 0)[0]} cy={iso(-76, y, 0)[1]} r={3.4} />
          <circle cx={iso(0, y, 76)[0]} cy={iso(0, y, 76)[1]} r={3.4} />
          <circle cx={iso(0, y, -76)[0]} cy={iso(0, y, -76)[1]} r={3.4} />
        </g>
      </>
    ),
  },
  {
    index: "05",
    title: "DATA",
    sub: "STORAGE + RECALL",
    side: "left",
    y: -212,
    detail: () => null,
  },
  {
    index: "06",
    title: "MACHINE",
    sub: "SILICON + POWER",
    side: "right",
    y: -354,
    detail: (y) => {
      const pads = Array.from({ length: 8 }, (_, step) => {
        const ratio = (step / 7) * 2 - 1;

        return [
          segment(iso(34, y, 34 * ratio), iso(96, y, 96 * ratio)),
          segment(iso(34 * ratio, y, 34), iso(96 * ratio, y, 96)),
          segment(iso(-34, y, 34 * ratio), iso(-96, y, 96 * ratio)),
          segment(iso(34 * ratio, y, -34), iso(96 * ratio, y, -96)),
        ].join(" ");
      });

      return (
        <>
          <path className={styles.hairline} d={pads.join(" ")} />
          <g className={styles.fill}>
            <path d={plate(34, 34, y)} />
          </g>
          <path className={styles.edge} d={plate(34, 34, y)} />
          <path className={styles.hairline} d={plate(20, 20, y)} />
        </>
      );
    },
  },
];

const PLATTER_RADIUS = 118;
const PLATTER_THICKNESS = 6;
const SPINDLE_RADIUS = 15;

/**
 * The platter stack standing in for storage, drawn as solids rather than a slab.
 * The spindle is laid down first so the platters occlude it, leaving only the
 * hub above the top platter visible.
 */
function DataPlatters({ y }: { readonly y: number }) {
  const hub = disc(SPINDLE_RADIUS, y + 62);

  return (
    <g>
      <path className={styles.wall} d={cylinderWall(SPINDLE_RADIUS, y + 62, 42)} />
      <ellipse className={styles.fill} cx={hub.cx} cy={hub.cy} rx={hub.rx} ry={hub.ry} />
      <ellipse className={styles.edge} cx={hub.cx} cy={hub.cy} rx={hub.rx} ry={hub.ry} />

      {[y - 28, y, y + 28].map((level) => {
        const platter = disc(PLATTER_RADIUS, level);

        return (
          <g key={level}>
            <path
              className={styles.wall}
              d={cylinderWall(PLATTER_RADIUS, level, PLATTER_THICKNESS)}
            />
            <ellipse
              className={styles.face}
              cx={platter.cx}
              cy={platter.cy}
              rx={platter.rx}
              ry={platter.ry}
            />
            <g className={styles.hairline}>{faceRings(level, [88, 54])}</g>
            <ellipse
              className={styles.edge}
              cx={platter.cx}
              cy={platter.cy}
              rx={platter.rx}
              ry={platter.ry}
            />
          </g>
        );
      })}
    </g>
  );
}

/** FIG.003 — the hero: one request pulled apart into the layers it passes through. */
export function SoftwareStack({ className }: { readonly className?: string }) {
  const top = STACK_LAYERS[0].y;
  const bottom = STACK_LAYERS[STACK_LAYERS.length - 1].y;
  const right = iso(STACK_HALF, 0, -STACK_HALF)[0];

  return (
    <Frame
      className={className}
      descriptionId="fig-stack-desc"
      figure="FIG.003"
      height={1040}
      id="fig-stack"
      margin="EXPLODED VIEW / TRACE THE SIGNAL"
      summary="An exploded isometric drawing of six layers pulled apart along a single vertical axis: interface, application, runtime, model, data, and machine. Each layer is numbered and labelled with a leader line."
      title="Exploded view of the layers a single request passes through"
      titleId="fig-stack-title"
      width={860}
    >
      <defs>
        <ArrowMarker id="arrow-stack" />
      </defs>

      <g transform="translate(430 520)">
        <path
          className={styles.axis}
          d={[
            segment([0, -top - 200], [0, -bottom + 190]),
            segment([right, -top - 96], [right, -bottom + 150]),
            segment([-right, -top - 96], [-right, -bottom + 150]),
          ].join(" ")}
        />

        {STACK_LAYERS.slice()
          .reverse()
          .map((layer) => {
            const body = slab(STACK_HALF, STACK_HALF, layer.y, STACK_THICKNESS);

            return (
              <g
                className={styles.layer}
                key={layer.title}
                /* Pulls the stack further apart on hover, in proportion to height. */
                style={cssVars({ "--lift": `${(layer.y * -0.07).toFixed(1)}px` })}
              >
                {layer.title === "DATA" ? (
                  <DataPlatters y={layer.y} />
                ) : (
                  <>
                    <path className={styles.wall} d={body.leftWall} />
                    <path className={styles.wall} d={body.rightWall} />
                    <path className={styles.face} d={body.face} />
                    {layer.detail(layer.y)}
                    <path className={styles.edge} d={body.outline} />
                  </>
                )}
              </g>
            );
          })}

        {STACK_LAYERS.map((layer) => (
          <Callout
            arrow="arrow-stack"
            edge={layer.side === "left" ? -282 : 282}
            index={layer.index}
            key={layer.title}
            side={layer.side}
            sub={layer.sub}
            target={
              layer.side === "left"
                ? iso(-STACK_HALF, layer.y, STACK_HALF * 0.05)
                : iso(STACK_HALF, layer.y, -STACK_HALF * 0.05)
            }
            title={layer.title}
          />
        ))}
      </g>
    </Frame>
  );
}
