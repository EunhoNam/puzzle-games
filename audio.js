// 공통 게임 오디오 — WebAudio로 효과음·배경음악 합성 (오디오 파일 불필요)
// 사용: GameAudio.play("ok") / GameAudio.setBgm("puzzle" | "tetris")
"use strict";
const GameAudio = (() => {
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };

  let ctx = null;
  let sfxOn = store.get("snd-sfx") !== "0";
  let bgmOn = store.get("snd-bgm") !== "0";
  let bgmName = null;
  let bgmTimer = null;
  let bgmGain = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  // 단일 톤 (주파수 램프 지원)
  function tone(freq, dur, { type = "square", gain = 0.12, when = 0, to = null } = {}) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // 효과음 프리셋
  const SFX = {
    tap:    () => tone(600, 0.06, { gain: 0.07 }),
    move:   () => tone(260, 0.05, { gain: 0.06 }),
    ok:     () => { tone(523, 0.09); tone(659, 0.12, { when: 0.08 }); },
    bad:    () => tone(170, 0.22, { type: "sawtooth", gain: 0.09 }),
    match:  () => { tone(660, 0.08); tone(880, 0.12, { when: 0.07 }); },
    win:    () => [523, 659, 784, 1047].forEach((f, i) =>
                    tone(f, 0.16, { when: i * 0.12, gain: 0.11 })),
    clear:  () => tone(380, 0.24, { to: 900, gain: 0.11 }),
    merge:  () => tone(500, 0.07, { gain: 0.09 }),
    bounce: () => tone(320, 0.04, { gain: 0.07 }),
    brick:  () => tone(750, 0.05, { gain: 0.08 }),
    jump:   () => tone(330, 0.07, { to: 520, gain: 0.07 }),
    drop:   () => tone(140, 0.09, { gain: 0.1 }),
    rotate: () => tone(440, 0.05, { gain: 0.06 }),
    die:    () => tone(420, 0.4, { to: 120, type: "sawtooth", gain: 0.1 }),
  };

  function play(name) {
    if (!sfxOn || !SFX[name]) return;
    try { SFX[name](); } catch (e) {}
  }

  // ---------- 배경음악 (음표 시퀀서) ----------
  const N = (name) => {
    // "E5" 같은 음이름 → 주파수
    const m = /^([A-G])(#?)(\d)$/.exec(name);
    const base = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[m[1]];
    const midi = 12 * (+m[3] + 1) + base + (m[2] ? 1 : 0);
    return 440 * Math.pow(2, (midi - 69) / 12);
  };

  // [음이름 또는 null(쉼표), 박자] — 테트리스: 코로베이니키(민요)
  const MELODIES = {
    tetris: {
      tempo: 150, type: "square", gain: 0.045,
      notes: [
        ["E5",1],["B4",.5],["C5",.5],["D5",1],["C5",.5],["B4",.5],
        ["A4",1],["A4",.5],["C5",.5],["E5",1],["D5",.5],["C5",.5],
        ["B4",1.5],["C5",.5],["D5",1],["E5",1],
        ["C5",1],["A4",1],["A4",1],[null,1],
        [null,.5],["D5",1],["F5",.5],["A5",1],["G5",.5],["F5",.5],
        ["E5",1.5],["C5",.5],["E5",1],["D5",.5],["C5",.5],
        ["B4",1],["B4",.5],["C5",.5],["D5",1],["E5",1],
        ["C5",1],["A4",1],["A4",1],[null,1],
      ],
    },
    puzzle: {
      tempo: 96, type: "triangle", gain: 0.05,
      notes: [
        ["A4",1],["C5",1],["E5",1],["C5",1],
        ["F4",1],["A4",1],["C5",1],["A4",1],
        ["C4",1],["E4",1],["G4",1],["E4",1],
        ["G4",1],["B4",1],["D5",1],["B4",1],
      ],
    },
  };

  function scheduleLoop() {
    const c = ensure();
    if (!c || !bgmOn || !bgmName) return;
    const mel = MELODIES[bgmName];
    const beat = 60 / mel.tempo;
    let t = c.currentTime + 0.05;
    for (const [note, len] of mel.notes) {
      if (note) {
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = mel.type;
        osc.frequency.value = N(note);
        g.gain.setValueAtTime(mel.gain, t);
        g.gain.setValueAtTime(mel.gain, t + len * beat * 0.7);
        g.gain.linearRampToValueAtTime(0.001, t + len * beat * 0.95);
        osc.connect(g).connect(bgmGain || c.destination);
        osc.start(t);
        osc.stop(t + len * beat);
      }
      t += len * beat;
    }
    const loopMs = (t - c.currentTime) * 1000;
    bgmTimer = setTimeout(scheduleLoop, loopMs - 80);
  }

  function startBgm() {
    if (bgmTimer || !bgmOn || !bgmName) return;
    if (!ensure()) return;
    scheduleLoop();
  }

  function stopBgm() {
    if (bgmTimer) { clearTimeout(bgmTimer); bgmTimer = null; }
    // 예약된 음은 짧아서 자연 소멸
  }

  function setBgm(name) {
    bgmName = name;
    // iOS는 사용자 입력 후에만 소리 시작 가능 → 첫 터치에서 시작
    const kick = () => { startBgm(); };
    document.addEventListener("pointerdown", kick, { once: true });
    document.addEventListener("keydown", kick, { once: true });
  }

  // ---------- 토글 버튼 (헤더에 자동 추가) ----------
  function makeButtons() {
    const header = document.querySelector("header");
    if (!header) return;
    const mk = (label, on, handler) => {
      const b = document.createElement("button");
      b.textContent = label;
      b.style.cssText =
        "border:none;border-radius:8px;background:#3a3a3a;color:#e0e0e0;" +
        "font-size:16px;padding:7px 10px;opacity:" + (on ? 1 : 0.4);
      b.addEventListener("click", () => {
        const nowOn = handler();
        b.style.opacity = nowOn ? 1 : 0.4;
      });
      header.appendChild(b);
      return b;
    };
    mk("🔊", sfxOn, () => {
      sfxOn = !sfxOn;
      store.set("snd-sfx", sfxOn ? "1" : "0");
      if (sfxOn) play("tap");
      return sfxOn;
    });
    mk("🎵", bgmOn, () => {
      bgmOn = !bgmOn;
      store.set("snd-bgm", bgmOn ? "1" : "0");
      if (bgmOn) startBgm();
      else stopBgm();
      return bgmOn;
    });
  }
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", makeButtons);
  else makeButtons();

  return { play, setBgm };
})();
