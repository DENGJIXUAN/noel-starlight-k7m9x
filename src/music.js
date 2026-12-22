// 平安夜 · 八音盒。D 大调，6/8 拍，前 12 小节取自《平安夜》。
(() => {
  'use strict';
  // 每行是一小节。左边是低音和三颗分解和弦音，右边是旋律的音高和时值。
  // 用 MIDI 音高记谱，每小节 12 个十六分音符。空出的拍子留给余音。
  const score = [
    [[50,57,62,66], [69,3,71,1,69,2,66,6]],
    [[49,57,62,64], [69,3,71,1,69,2,66,6]],
    [[45,52,59,61], [76,4,76,2,73,6]],
    [[54,57,62,66], [74,4,74,2,69,6]],
    [[43,50,59,66], [71,4,71,2,74,3,73,1,71,2]],
    [[50,57,62,64], [69,3,71,1,69,2,66,6]],
    [[40,47,55,62], [71,4,71,2,74,3,73,1,71,2]],
    [[47,54,62,66], [69,3,71,1,69,2,66,6]],
    [[45,52,59,61], [76,4,76,2,79,3,76,1,73,2]],
    [[47,54,57,62], [74,6,78,6]],
    [[45,52,57,61], [74,2,69,2,66,2,69,3,67,1,64,2]],
    [[50,57,62,66], [62,12]],

    [[43,50,59,66], [74,3,73,1,69,2,71,4,66,2]],
    [[45,52,59,64], [64,3,66,1,69,2,74,4,73,2]],
    [[50,57,62,66], [74,7,66,1,69,2,76,2]],
    [[49,54,57,64], [73,6,69,3,71,1,73,2]],

    [[47,54,62,66], [74,4,78,2,76,3,74,1,71,2]],
    [[43,50,59,66], [69,4,66,2,67,6]],
    [[50,57,62,66], [66,3,69,1,74,2,76,3,74,1,69,2]],
    [[49,57,61,64], [73,8,69,2,71,2]],
    [[43,50,59,62], [74,3,76,1,78,2,81,4,78,2]],
    [[42,49,57,64], [76,3,74,1,73,2,69,6]],
    [[40,47,55,62], [71,2,74,2,78,2,76,3,74,1,71,2]],
    [[45,52,57,61], [69,6,73,4,76,2]],

    [[47,54,62,66], [78,3,76,1,74,2,69,4,66,2]],
    [[42,49,57,64], [64,4,69,2,73,6]],
    [[43,50,59,66], [71,3,73,1,74,2,69,4,67,2]],
    [[54,57,62,66], [66,6,74,4,73,2]],
    [[40,47,55,62], [71,4,69,2,67,3,66,1,64,2]],
    [[45,52,57,61], [69,4,71,2,73,4,76,2]],
    [[50,57,62,66], [74,12]],
    [[45,52,59,64], [76,3,73,1,69,2,64,6]]
  ];
  let ctx, master, voices, next = 0, bar = 0, timer, fade, active = false, last = -1;

  function setup() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    // 合成一个很轻的立体声房间混响，让琴音在左右两边慢慢消失。
    const room = ctx.createConvolver();
    const impulse = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 2.4), ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const data = impulse.getChannelData(c);
      for (let i = Math.floor(.025 * ctx.sampleRate); i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 4;
      }
    }
    room.buffer = impulse;
    const wet = ctx.createGain();
    wet.gain.value = .24;
    room.connect(wet).connect(master);
    voices = [.08, 0, -.25, .32].map(pan => {
      const bus = ctx.createStereoPanner();
      bus.pan.value = pan;
      bus.connect(master);
      bus.connect(room);
      return bus;
    });
  }

  // 琴片的高频泛音先消退，留住柔和的基音。伴奏使用较慢的起音。
  function note(at, pitch, volume, length, part) {
    const hz = 440 * 2 ** ((pitch - 69) / 12);
    const bell = part === 0 || part === 3;
    function partial(ratio, strength, duration, attack) {
      const oscillator = ctx.createOscillator(), env = ctx.createGain();
      const amplitude = volume * strength;
      oscillator.frequency.value = hz * ratio;
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(amplitude, at + attack);
      env.gain.exponentialRampToValueAtTime(amplitude * .001, at + duration);
      env.gain.linearRampToValueAtTime(0, at + duration + .025);
      oscillator.connect(env).connect(voices[part]);
      oscillator.start(at);
      oscillator.stop(at + duration + .03);
    }
    partial(1, 1, length, bell ? .012 : .039);
    partial(2.003, bell ? .17 : .26, length * .62, .013);
    if (bell) {
      partial(1.0027, .21, length * .84, .025);
      partial(4.06, .072, .39, .006);
      if (hz < 820) partial(6.18, .039, .24, .004);
    }
  }

  function schedule() {
    if (!active) return;
    // 浏览器从后台回来时跳过错过的时间，避免许多音符在同一瞬间响起。
    const now = ctx.currentTime;
    if (next < now) next = now + .055;
    while (next < now + 2.6) {
      const [[bass, low, mid, high], melody] = score[bar];
      const beat = .202 * ([11, 23, 30, 31].includes(bar) ? 1.075 : 1);
      const t = tick => next + tick * beat;
      note(next, bass, .109, 3.7, 1);
      note(t(2) + .015, low, .056, 2.3, 2);
      note(t(4), mid, .05, 2.1, 2);
      note(t(6) + .022, high, .053, 2.5, 2);
      if (bar % 4 !== 3) note(t(8), mid, .043, 2.1, 2);
      if (melody.length <= 8 && bar !== 31) {
        note(t(9), mid + 12, .033, 2.3, 3);
        note(t(10.5), high + 12, .027, 2.2, 3);
      } else if (!(bar % 2)) note(t(10), low, .041, 2, 2);
      for (let i = 0, tick = 0; i < melody.length; i += 2) {
        const pitch = melody[i], duration = melody[i + 1];
        const accent = tick % 6 === 0 ? 1 : duration === 1 ? .62 : .81;
        note(t(tick) + .012, pitch, .139 * accent * Math.min(1, 2 ** ((72 - pitch) / 16)),
          1.24 + .29 * Math.min(8, duration), 0);
        tick += duration;
      }
      next = t(12);
      bar = (bar + 1) % score.length;
    }
  }

  window.NoelMusic = {
    async play() {
      if (!ctx) setup();
      clearTimeout(fade);
      active = true;
      try { await ctx.resume(); }
      catch (error) { this.pause(); throw error; }
      if (!active) return;
      master.gain.setTargetAtTime(.78, ctx.currentTime, .037);
      schedule();
      clearInterval(timer);
      timer = setInterval(schedule, 350);
    },
    pause() {
      if (!active) return;
      active = false;
      clearInterval(timer);
      master.gain.setTargetAtTime(0, ctx.currentTime, .032);
      fade = setTimeout(() => { if (!active) ctx.suspend().catch(() => {}); }, 230);
    },
    chime() {
      if (!active || ctx.state !== 'running' || ctx.currentTime - last < .53) return;
      last = ctx.currentTime;
      [81, 86, 90].forEach((pitch, i) => note(last + .012 + i * .077, pitch, .046 - i * .009, 1.7, 3));
    }
  };
})();
