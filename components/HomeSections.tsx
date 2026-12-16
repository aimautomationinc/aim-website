"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Magnetic } from "./Magnetic";
import { Odometer } from "./Odometer";
import { useSound } from "./Sound";
import { usePin, usePrefersReduced } from "./usePin";
import { money } from "@/lib/money";
import type { CaseStudy, PublicSnapshot } from "@/lib/types";

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

const papers = [
  { id: "note", kind: "note", title: "call them back", body: "third time today", calmTitle: "Open jobs", calmBody: "12 on the board", x: 4, y: 6, r: -14, tx: 4, ty: 18 },
  { id: "mail", kind: "mail", title: "Re: re: re: invoice", body: "which copy is real", calmTitle: "This week", calmBody: "One list", x: 58, y: 2, r: 9, tx: 52, ty: 18 },
  { id: "sheet", kind: "sheet", title: "Q3 sheet", body: "who has the latest", calmTitle: "Invoices", calmBody: "Paid and due", x: 10, y: 58, r: 6, tx: 4, ty: 56 },
  { id: "grid", kind: "grid", title: "fourteen tabs", body: "none of them agree", calmTitle: "On hand", calmBody: "One count", x: 62, y: 52, r: -8, tx: 52, ty: 56 },
];

export function Chaos() {
  const ref = useRef<HTMLElement>(null);
  const reduced = usePrefersReduced();
  const p = usePin(ref, reduced);
  const calm = reduced ? 1 : Math.min(1, Math.max(0, (p - 0.12) / 0.7));
  return (
    <section className="section pin" ref={ref} id="calm" aria-label="From chaos to one desk">
      <div className="sticky-stage">
        <p className="kicker">The desk</p>
        <h2 className="lede">{calm > 0.72 ? "One place." : "Everything, everywhere."}</h2>
        <div className="desk" aria-hidden="true">
          <div className="dashboard" style={{ opacity: calm, transform: `scale(${lerp(0.96, 1, calm)})` }}>
            <div className="dashboard-bar">
              <span>Today</span>
              <span>Live</span>
            </div>
          </div>
          {papers.map((paper) => (
            <article
              key={paper.id}
              className={`paper ${paper.kind === "note" ? "note" : ""} ${calm > 0.85 ? "settled" : ""}`}
              style={{
                left: `${lerp(paper.x, paper.tx, calm)}%`,
                top: `${lerp(paper.y, paper.ty, calm)}%`,
                transform: `rotate(${lerp(paper.r, 0, calm)}deg)`,
                boxShadow: calm > 0.8 ? "none" : undefined,
              }}
            >
              <strong>{calm > 0.62 ? paper.calmTitle : paper.title}</strong>
              {paper.kind === "grid" && calm < 0.62 ? (
                <div className="grid-bits">{Array.from({ length: 12 }, (_, i) => <i key={i} />)}</div>
              ) : (
                <span>{calm > 0.62 ? paper.calmBody : paper.body}</span>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SiteBuilds() {
  const ref = useRef<HTMLElement>(null);
  const reduced = usePrefersReduced();
  const p = usePin(ref, reduced);
  const wire = 1;
  const fill = Math.min(1, Math.max(0, (p - 0.18) / 0.28));
  const type = Math.min(1, Math.max(0, (p - 0.42) / 0.22));
  const image = Math.min(1, Math.max(0, (p - 0.58) / 0.22));
  const motion = p > 0.82 || reduced;
  return (
    <section className="section pin" ref={ref} aria-label="A site builds itself">
      <div className="sticky-stage">
        <p className="kicker">The site</p>
        <h2 className="lede">{p < 0.45 ? "It starts as a wire." : "Then it is a place."}</h2>
        <div className="browser">
          <div className="browser-bar">
            <i /><i /><i />
            <span style={{ opacity: 0.4 + type * 0.6 }}>yourcompany.com</span>
          </div>
          <div className="canvas">
            <div className="block wide" style={{ opacity: wire }}>
              <div className="fill" style={{ opacity: fill * (1 - image * 0.35) }} />
              <div className="picture" style={{ opacity: image }}>
                <i className="pic-window" />
                <i className="pic-sill" />
                <i className="pic-desk" />
                <i className="pic-chair" />
              </div>
              <p style={{ opacity: type }}>Aim the work.</p>
              {motion ? <div className="motion-bar"><span /></div> : null}
            </div>
            <div className="block">
              <div className="fill" style={{ opacity: fill * 0.6, background: "var(--filament)" }} />
              <p style={{ opacity: type, fontSize: "1.2rem" }}>Book a call</p>
            </div>
            <div className="block">
              <div className="fill" style={{ opacity: fill * 0.35 }} />
              <p style={{ opacity: type, fontSize: "1.1rem" }}>The work, filed.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const blocks = [
  { id: "order", label: "New order", detail: "A paid checkout lands." },
  { id: "text", label: "Text customer", detail: "They get one clear sentence." },
  { id: "sheet", label: "Update sheet", detail: "The row writes itself." },
  { id: "invoice", label: "Create invoice", detail: "The books stay current." },
  { id: "notify", label: "Notify the team", detail: "One ping, not a thread." },
  { id: "archive", label: "File the record", detail: "It can be found later." },
];

export function Playground() {
  const [chain, setChain] = useState(["order", "text", "sheet"]);
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState(-1);
  const sound = useSound();
  const byId = useMemo(() => Object.fromEntries(blocks.map((block) => [block.id, block])), []);

  function add(id: string) {
    setChain((current) => (current.includes(id) ? current : [...current, id]));
    sound.play("click");
  }
  function move(index: number, dir: -1 | 1) {
    setChain((current) => {
      const next = [...current];
      const target = index + dir;
      if (target < 0 || target >= next.length) return current;
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item!);
      return next;
    });
  }
  function onDrop(index: number, id: string) {
    setChain((current) => {
      const without = current.filter((item) => item !== id);
      without.splice(index, 0, id);
      return without;
    });
  }
  function run() {
    if (running || chain.length === 0) return;
    setRunning(true);
    setStep(0);
    sound.play("packet");
    let i = 0;
    const timer = window.setInterval(() => {
      i += 1;
      if (i >= chain.length) {
        window.clearInterval(timer);
        setStep(chain.length);
        setRunning(false);
        return;
      }
      setStep(i);
      sound.play("packet");
    }, 700);
  }

  const active = step >= 0 && step < chain.length ? byId[chain[step]!] : null;

  return (
    <section className="section" id="playground" data-interactive="true">
      <p className="kicker">Try one</p>
      <h2 className="lede">Drag the afternoon into a line.</h2>
      <p className="sub">Put the blocks in the order the work actually happens. Then let a packet run through them.</p>
      <div className="play">
        <div className="palette">
          {blocks.map((block) => (
            <button
              key={block.id}
              className="token"
              type="button"
              draggable
              onDragStart={(event) => event.dataTransfer.setData("text/plain", block.id)}
              onClick={() => add(block.id)}
            >
              {block.label}
              <small>{chain.includes(block.id) ? "In the line" : "Add"}</small>
            </button>
          ))}
        </div>
        <div>
          <div
            className="chain"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const id = event.dataTransfer.getData("text/plain");
              if (id) onDrop(chain.length, id);
            }}
          >
            <div className={`flow ${running ? "is-running" : ""}`} aria-hidden="true">
              <div className="flow-rail" />
              {(running || step > 0) && chain.length > 0
                ? [0, 0.28, 0.56].map((offset) => (
                  <i
                    key={offset}
                    className="flow-packet"
                    style={{ top: `${Math.min(96, ((Math.max(step, 0) + offset) / chain.length) * 100)}%` }}
                  />
                ))
                : null}
            </div>
            {chain.map((id, index) => (
              <div
                key={id}
                className={`chain-item ${step > index ? "done" : ""} ${step === index ? "hot" : ""}`}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  const dropped = event.dataTransfer.getData("text/plain");
                  if (dropped) onDrop(index, dropped);
                }}
              >
                <div>
                  <strong>{byId[id]?.label}</strong>
                  <small>{byId[id]?.detail}</small>
                </div>
                <div className="chain-actions">
                  <button type="button" aria-label="Move up" onClick={() => move(index, -1)}>↑</button>
                  <button type="button" aria-label="Move down" onClick={() => move(index, 1)}>↓</button>
                  <button type="button" aria-label="Remove" onClick={() => setChain(chain.filter((item) => item !== id))}>×</button>
                </div>
              </div>
            ))}
          </div>
          <div className="runway">{active ? active.detail : step >= chain.length && chain.length > 0 ? "This is a Tuesday." : "Nothing is moving yet."}</div>
          <Magnetic>
            <button className="btn" type="button" onClick={run} disabled={running}>Run it</button>
          </Magnetic>
        </div>
      </div>
    </section>
  );
}

export function Calculator({ hourlyRate }: { hourlyRate: number }) {
  const [team, setTeam] = useState(6);
  const [hours, setHours] = useState(8);
  const yearly = team * hours * 52 * hourlyRate;
  return (
    <section className="section" id="calculator">
      <div className="calc">
        <div>
          <p className="kicker">A rough year</p>
          <h2 className="lede">What the busywork costs.</h2>
          <label className="slider">
            <span>People on the busywork <b>{team}</b></span>
            <input type="range" min={1} max={40} value={team} aria-label="Team size" onChange={(event) => setTeam(Number(event.target.value))} />
          </label>
          <label className="slider">
            <span>Hours each, every week <b>{hours}</b></span>
            <input type="range" min={1} max={30} value={hours} aria-label="Hours per week" onChange={(event) => setHours(Number(event.target.value))} />
          </label>
          <p className="note">Counted at {money(hourlyRate)} an hour. The real number is whatever those hours are worth to you.</p>
        </div>
        <div>
          <p className="kicker">A year of it</p>
          <p className="calc-number">{money(yearly)}</p>
          <Magnetic>
            <Link className="btn" href={`/contact?topic=savings&team=${team}&hours=${hours}&savings=${Math.round(yearly)}`}>Get this</Link>
          </Magnetic>
        </div>
      </div>
    </section>
  );
}

function Story({ study, index }: { study: CaseStudy; index: number }) {
  const ref = useRef<HTMLElement>(null);
  const reduced = usePrefersReduced();
  const p = usePin(ref, reduced);
  const phase = p < 0.34 ? 0 : p < 0.67 ? 1 : 2;
  const shown = phase === 2 || reduced ? study.metricValue : study.metricValue * Math.min(1, Math.max(0, (p - 0.67) / 0.25));
  return (
    <section className="story" ref={ref}>
      <div className="sticky-stage">
        <div className="story-stage">
          <div className="timeline">
            {["Before", "Built", "Result"].map((label, i) => (
              <span key={label} className={`node ${i <= phase ? "on" : ""}`}><i className="dot" /> {label}</span>
            ))}
          </div>
          <div>
            <p className="kicker">0{index + 1} · {study.sector}</p>
            {phase === 2 ? (
              <>
                <p className="metric">$<Odometer value={shown} /></p>
                <p>{study.metricLabel}. About {study.hours.toLocaleString("en-US")} hours back.</p>
                <p className="sub">{study.result}</p>
              </>
            ) : (
              <>
                <h2>{phase === 0 ? "Before." : "What we built."}</h2>
                <p className="sub">{phase === 0 ? study.before : study.built}</p>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

export function Stories({ cases }: { cases: CaseStudy[] }) {
  return (
    <div id="work">
      <section className="section">
        <p className="kicker">Work</p>
        <h2 className="lede">No names. The work is the point.</h2>
        <p className="sub">Client companies stay off this page. What follows is the shape of the job and what it returned.</p>
      </section>
      {cases.map((study, index) => (
        <Story key={study.id} study={study} index={index} />
      ))}
    </div>
  );
}

export function How() {
  return (
    <section className="section" id="how">
      <p className="kicker">How it goes</p>
      <h2 className="lede">Three steps. Then it is yours.</h2>
      <div className="steps">
        <article>
          <em>01</em>
          <h3>Listen</h3>
          <p>We learn where the hours actually go. Who touches the order. Which sheet is the real one.</p>
        </article>
        <article>
          <em>02</em>
          <h3>Build</h3>
          <p>Custom software, an app, a website, an automation. Often all four. You see it working before it is finished.</p>
        </article>
        <article>
          <em>03</em>
          <h3>Leave it running</h3>
          <p>You can operate it without us in the room. The portal shows what it cost and what it returned.</p>
        </article>
      </div>
    </section>
  );
}

export function HomeSections({ snap }: { snap: PublicSnapshot }) {
  return (
    <>
      <Chaos />
      <SiteBuilds />
      <Playground />
      <Calculator hourlyRate={snap.hourlyRate} />
      <Stories cases={snap.cases} />
      <How />
    </>
  );
}
