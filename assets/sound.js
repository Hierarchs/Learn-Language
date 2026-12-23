"use strict";

// Short, original sounds rendered locally. Each note describes its start,
// frequency, decay length, volume and optional final frequency.
const effects = (() => {
  const cues = {
    coin:    [[0, 1568, .1, .085], [.028, 2093, .13, .07]],
    till:    [[0, 1175, .13, .1], [.06, 1568, .17, .1], [.13, 2093, .34, .09], [.13, 2637, .3, .04]],
    stamp:   [[0, 190, .17, .34, 62], [0, 980, .035, .07, 300]],
    step:    [[0, 587, .095, .105], [.012, 880, .06, .035]],
    depart:  [[0, 659, .24, .105, 740], [.05, 988, .20, .05], [.26, 880, .41, .09, 831], [.26, 1318, .32, .04]],
    chord:   [[0, 440, .65, .092], [0, 1320, .15, .04], [.11, 659, .58, .075], [.23, 880, .53, .075], [.34, 1109, .48, .06]],
    equip:   [[0, 392, .11, .12], [.04, 784, .15, .09], [.085, 1568, .28, .075]],
    bond:    [[0, 523, .24, .10], [.095, 659, .21, .10], [.19, 784, .32, .11], [.29, 1046, .48, .085]],
    correct: [[0, 740, .17, .135], [.075, 1109, .21, .11]],
    retry:   [[0, 392, .14, .11], [.082, 330, .17, .09]],
    hit:     [[0, 1280, .085, .08, 480], [.035, 330, .18, .2, 96]],
    block:   [[0, 880, .25, .115], [0, 1321, .19, .077], [.045, 1760, .15, .04]],
    hurt:    [[0, 245, .21, .17, 112], [.065, 165, .22, .13, 84]],
    magic:   [[0, 528, .16, .09], [.065, 792, .19, .1], [.135, 1056, .27, .11]],
    ultimate:[[0, 220, .4, .17, 110], [.03, 660, .25, .13], [.08, 990, .3, .12], [.13, 1320, .4, .115]],
    retreat: [[0, 440, .26, .13], [.14, 370, .26, .12], [.28, 294, .36, .12]],
    win:     [[0, 587, .26, .125], [.09, 740, .26, .12], [.18, 880, .36, .12]],
    level:   [[0, 440, .22, .12], [.075, 587, .26, .12], [.15, 740, .28, .12],
              [.225, 880, .28, .11], [.34, 1175, .46, .11], [.34, 587, .46, .075]]
  };
  let context, active, paused = false;
  const clips = new Map();

  function synth(name) {
    if (clips.has(name)) return clips.get(name);
    const notes = cues[name], rate = context.sampleRate;
    const seconds = Math.max(...notes.map(([start, , length]) => start + length));
    const clip = context.createBuffer(1, Math.ceil(rate * seconds), rate);
    const pcm = clip.getChannelData(0);
    for (const [start, hz, length, volume, end = hz] of notes) {
      const offset = Math.floor(start * rate);
      for (let j = 0; j < Math.floor(length * rate); j++) {
        const t = j / rate, p = t / length;
        // A soft attack, a bright plucked overtone and a fast decay.
        const envelope = Math.min(1, t / .004) * Math.exp(-4.6 * p) * (1 - p);
        const phase = 2 * Math.PI * t * (hz + .5 * (end - hz) * p);
        pcm[offset + j] += volume * envelope *
          (Math.sin(phase) + .25 * Math.sin(2.01 * phase) * Math.exp(-12 * p));
      }
    }
    clips.set(name, clip);
    return clip;
  }

  function stop() {
    if (active) {
      active.stop();
      active.disconnect();
      active = null;
    }
  }

  function play(name) {
    if (paused || !S.effects || ear || document.hidden || !window.AudioContext) return;
    try {
      if (!context) context = new AudioContext();
      stop();
      const source = context.createBufferSource();
      source.buffer = synth(name);
      source.connect(context.destination);
      source.onended = () => { if (active === source) active = null; };
      source.start();
      active = source;
      if (context.state === "suspended") context.resume().catch(() => { if (active === source) stop(); });
    } catch (_) {
      // A device without an available audio output must still accept answers.
      stop();
    }
  }

  window.gameAudioPaused = value => {
    paused = value;
    if (paused) stop();
  };
  document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); });
  window.addEventListener("pagehide", stop);
  return {play, stop};
})();
