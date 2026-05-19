import { useEffect } from 'react';
import { useApp, SCENE_ORDER } from '../store';
import { SCENE_META } from '../scenes/registry';
import { marketData, yieldData, manifest } from '../lib/data';
import { dates } from '../lib/data';
import { fmtMonth } from '../lib/math';

export default function Hud() {
  const {
    active,
    scene,
    t,
    playing,
    tour,
    curve,
    go,
    next,
    prev,
    setT,
    togglePlay,
    toggleTour,
    setCurve,
  } = useApp();
  const meta = SCENE_META[scene];

  // keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') next();
      else if (e.key === 'ArrowLeft') prev();
      else if (e.code === 'Space') {
        e.preventDefault();
        togglePlay();
      } else if (e.key.toLowerCase() === 't') toggleTour();
      else if (/^[1-4]$/.test(e.key)) go(Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, togglePlay, toggleTour, go]);

  // guided tour: cycle scenes
  useEffect(() => {
    if (!tour) return;
    const id = setInterval(() => useApp.getState().next(), 15000);
    return () => clearInterval(id);
  }, [tour]);

  const dateIdx = Math.round(t * (dates.length - 1));

  return (
    <div className="hud">
      <div className="topbar">
        <div className="brand">
          <div className="mark">
            HELVETICA <b>CAPITAL</b>
          </div>
          <div className="sub">
            SNB · FRED — real data, as of {manifest.asOf}
          </div>
        </div>
        <div className="nav">
          {SCENE_ORDER.map((id, i) => (
            <button
              key={id}
              className={`clickable ${i === active ? 'on' : ''}`}
              onClick={() => go(i)}
            >
              <span className="label">{SCENE_META[id].title}</span>
              <span className="no">{SCENE_META[id].no}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="caption enter" key={scene}>
        <div className="no">{meta.no} —</div>
        <h1>{meta.title}</h1>
        <div className="stitle">{meta.subtitle}</div>
        <p>{meta.blurb}</p>
      </div>

      <div className="dock">
        <div className="hint">
          <kbd>drag</kbd> orbit · <kbd>scroll</kbd> zoom ·{' '}
          <kbd>← →</kbd> scenes · <kbd>space</kbd> play · <kbd>T</kbd> tour
          <br />
          {scene === 'yield'
            ? yieldData.curves[curve].source
            : scene === 'galaxy' || scene === 'mountain' || scene === 'city'
              ? marketData.source
              : ''}
        </div>

        <div className="controls">
          <button
            className={`iconbtn clickable ${tour ? 'live' : ''}`}
            onClick={toggleTour}
            title="Guided tour (T)"
            style={{ width: 'auto', borderRadius: 999, padding: '0 16px' }}
          >
            {tour ? '■ touring' : '▶ guided tour'}
          </button>

          {scene === 'yield' && (
            <div className="seg">
              {(['CH', 'US'] as const).map((k) => (
                <button
                  key={k}
                  className={`clickable ${curve === k ? 'on' : ''}`}
                  onClick={() => setCurve(k)}
                >
                  {k === 'CH' ? 'Switzerland' : 'United States'}
                </button>
              ))}
            </div>
          )}

          {meta.timeline && (
            <div className="timeline">
              <button
                className="iconbtn clickable"
                onClick={togglePlay}
                title="Play / pause (space)"
              >
                {playing ? '❚❚' : '▶'}
              </button>
              <input
                className="scrub clickable"
                type="range"
                min={0}
                max={1}
                step={0.001}
                value={t}
                onChange={(e) => setT(Number(e.target.value))}
              />
              <div className="tval">{fmtMonth(dates[dateIdx])}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
