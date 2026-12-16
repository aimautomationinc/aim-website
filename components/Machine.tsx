function seg(p: number, a: number, b: number) {
  return Math.min(1, Math.max(0, (p - a) / (b - a)));
}

function ease(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2;
}

export function Machine({ p }: { p: number }) {
  const software = ease(seg(p, 0.05, 0.28));
  const apps = ease(seg(p, 0.24, 0.48));
  const web = ease(seg(p, 0.44, 0.68));
  const auto = ease(seg(p, 0.62, 0.86));
  const power = ease(seg(p, 0.8, 1));
  const on = power > 0.85;

  return (
    <div className="machine-wrap" style={{ opacity: p < 0.02 ? 0 : 1, transform: `rotateX(${(1 - p) * 8}deg)`, transformOrigin: "center 70%" }}>
      <svg className="machine" viewBox="0 0 1200 640" role="img" aria-label="Machine assembling from software, an app, a website, and an automation">
        <line className="hair" x1="120" y1="470" x2="1080" y2="470" opacity={0.35 * (1 - software) + 0.15} pathLength={1} strokeDasharray="1" strokeDashoffset={1 - Math.max(software, 0.2)} />
        <g opacity={Math.max(software, 0.15)} transform={`translate(0 ${(1 - software) * 28})`}>
          <rect className="line" x="80" y="188" width="1040" height="300" rx="42" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - software} />
          <text className="tag" x="120" y="176" opacity={software}>Custom software</text>
        </g>

        <g opacity={apps} transform={`translate(${(1 - apps) * -70} 0)`}>
          <rect className="line wash" x="120" y="230" width="250" height="210" rx="24" />
          <rect className="line" x="120" y="230" width="250" height="210" rx="24" />
          <text className="tag" x="142" y="262">Apps</text>
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} className="line" x={146 + i * 52} y="284" width="36" height="36" rx="10" />
          ))}
          <rect className="hair" x="146" y="342" width="180" height="8" rx="4" />
          <rect className="hair" x="146" y="362" width="140" height="8" rx="4" />
          <rect className="hair" x="146" y="382" width="160" height="8" rx="4" />
          <circle className={on ? "core" : "line"} cx="168" cy="412" r="6" />
        </g>

        <g opacity={web} transform={`translate(0 ${(1 - web) * -60})`}>
          <rect className="line wash" x="400" y="226" width="390" height="220" rx="24" />
          <rect className="line" x="400" y="226" width="390" height="220" rx="24" />
          <text className="tag" x="424" y="258">Websites</text>
          <circle className="hair" cx="430" cy="286" r="4" />
          <circle className="hair" cx="446" cy="286" r="4" />
          <circle className="hair" cx="462" cy="286" r="4" />
          <rect className="hair" x="486" y="278" width="120" height="16" rx="8" />
          <rect className="line" x="424" y="312" width="200" height="78" rx="12" opacity={0.9} />
          <rect className="hair" x="640" y="312" width="120" height="34" rx="10" />
          <rect className="hair" x="640" y="356" width="120" height="34" rx="10" />
          <rect className="filament" x="424" y="406" width={210 * Math.max(web, power)} height="6" rx="3" opacity={0.9} />
        </g>

        <g opacity={auto} transform={`translate(${(1 - auto) * 70} 0)`}>
          <rect className="line wash" x="820" y="230" width="260" height="210" rx="24" />
          <rect className="line" x="820" y="230" width="260" height="210" rx="24" />
          <text className="tag" x="842" y="262">Automations</text>
          <path className="line" d="M950 292 V408" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - auto} />
          {[292, 350, 408].map((y, i) => (
            <g key={y}>
              <circle className="line" cx="950" cy={y} r="16" />
              <text className="tag" x="978" y={y + 4} style={{ fontSize: 11 }}>{["In", "Run", "Out"][i]}</text>
            </g>
          ))}
          {on && (
            <circle className="core" r="5" cx="950" cy="292">
              <animate attributeName="cy" values="292;350;408;292" dur="1.8s" repeatCount="indefinite" />
            </circle>
          )}
        </g>

        <g opacity={power}>
          <path className="filament" d="M600 488 V560" />
          <circle className="core" cx="600" cy="578" r={10 + power * 6} opacity={0.95} />
          <circle className="filament" cx="600" cy="578" r={22 + power * 10} opacity={0.7} />
        </g>
        {on && (
          <g>
            {[0, 1.1, 2.2].map((begin) => (
              <circle key={begin} className="core" r="4" cy="430" cx="160">
                <animate attributeName="cx" from="160" to="1040" dur="3.4s" begin={`${begin}s`} repeatCount="indefinite" />
              </circle>
            ))}
          </g>
        )}
      </svg>
    </div>
  );
}
