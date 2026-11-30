(() => {
  "use strict";

  const palette = [
    0x100924, 0x241052, 0x491587, 0x7744eb, 0x3855ff, 0x26a5ff,
    0x4de8ff, 0x12a493, 0x9eed35, 0xfff16b, 0xffa533, 0xff5774,
    0xf020a9, 0xa2157e, 0x55134f, 0x250d37
  ];

  function pixelField(canvas) {
    const context = canvas.getContext("2d", { alpha: false });
    let image;
    let distance;
    let angle;
    let rows;

    return (phase, bass, mids, highs) => {
      const height = Math.min(256, Math.max(1, Math.round(canvas.width * canvas.clientHeight / Math.max(canvas.clientWidth, 1))));
      if (!image || canvas.height !== height) {
        canvas.height = height;
        image = context.createImageData(canvas.width, height);
        distance = new Float32Array(canvas.width * height);
        angle = new Float32Array(distance.length);
        rows = new Float32Array(height);
        for (let y = 0, pixel = 0; y < height; y += 1) {
          const py = (y - height / 2) / canvas.width;
          rows[y] = py;
          for (let x = 0; x < canvas.width; x += 1, pixel += 1) {
            const px = (x - canvas.width / 2) / canvas.width;
            distance[pixel] = Math.hypot(px, py);
            angle[pixel] = Math.atan2(py, px);
          }
        }
      }
      const bands = 15 + bass * 10;
      for (let y = 0, pixel = 0; y < canvas.height; y += 1) {
        const ripple = Math.sin(rows[y] * 31 + phase * 1.2);
        for (let x = 0; x < canvas.width; x += 1, pixel += 1) {
          const radius = distance[pixel];
          const swirl = angle[pixel] * 2 + radius * (7 + mids * 6) - phase;
          const wave = Math.sin(swirl + ripple * .7) * 4
            + Math.sin(radius * bands - phase * 1.8) * 3
            + Math.cos(x * .075 + phase + ripple * 2) * 2;
          const index = (Math.floor(wave + phase * 2 + 16) + ((x ^ y) & 1)) & 15;
          const rgb = palette[index];
          const glow = Math.min(1, .81 + highs * .45 + bass * .12 - radius * .13);
          const offset = pixel * 4;
          image.data[offset] = (rgb >> 16) * glow;
          image.data[offset + 1] = ((rgb >> 8) & 255) * glow;
          image.data[offset + 2] = (rgb & 255) * glow;
          image.data[offset + 3] = 255;
        }
      }
      context.putImageData(image, 0, 0);
    };
  }

  window.createFlurbVisualizer = ({ audio, canvas, loadAudio, unavailable }) => {
    const draw = pixelField(canvas);
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    // A separate silent analysis stream leaves the main player on its existing audio path.
    const monitor = new Audio();
    monitor.crossOrigin = "anonymous";
    let context;
    let analyser;
    let samples;
    let active = false;
    let source;
    let fallback;
    let localUrl;
    let frame;
    let lastDraw = 0;
    let phase = 0;
    const levels = [0, 0, 0];

    function stopMonitor() {
      fallback?.abort();
      fallback = null;
      monitor.pause();
      monitor.removeAttribute("src");
      monitor.load();
      if (localUrl) URL.revokeObjectURL(localUrl);
      localUrl = null;
      source = null;
    }

    function followPlayer() {
      if (!active || document.hidden || !analyser) return;
      const next = audio.currentSrc || audio.src;
      if (audio.paused || audio.ended || !next) {
        monitor.pause();
        return;
      }
      if (next !== source) {
        stopMonitor();
        source = next;
        unavailable(false);
        monitor.src = source;
      }
      if (!monitor.src || monitor.error) return;
      if (monitor.readyState >= 1 && Math.abs(monitor.currentTime - audio.currentTime) > .2) {
        monitor.currentTime = audio.currentTime;
      }
      if (monitor.paused) monitor.play().catch(error => {
        if (active && source === next && error.name === "NotAllowedError") unavailable(true);
      });
    }

    monitor.addEventListener("loadedmetadata", followPlayer);
    monitor.addEventListener("error", async () => {
      if (!active || !source || fallback || localUrl || monitor.getAttribute("src") !== source) {
        if (active && localUrl) unavailable(true);
        return;
      }
      const controller = new AbortController();
      fallback = controller;
      try {
        const blob = await loadAudio(controller.signal);
        if (!blob || controller.signal.aborted) return;
        localUrl = URL.createObjectURL(blob);
        monitor.src = localUrl;
        followPlayer();
      } catch (_) {
        if (!controller.signal.aborted) unavailable(true);
      }
    });

    function band(start, end) {
      let energy = 0;
      for (let bin = start; bin < end; bin += 1) energy += samples[bin];
      return energy / ((end - start) * 255);
    }

    function paint(now) {
      frame = 0;
      if (!active || document.hidden) return;
      const spacing = reducedMotion.matches ? 160 : 33;
      if (now - lastDraw >= spacing) {
        const previous = lastDraw;
        lastDraw = now;
        const hasAudio = analyser && !audio.paused && !monitor.paused;
        if (hasAudio) analyser.getByteFrequencyData(samples);
        const incoming = hasAudio ? [band(1, 9), band(9, 65), band(65, 180)] : [0, 0, 0];
        for (let i = 0; i < levels.length; i += 1) levels[i] += (incoming[i] - levels[i]) * .24;
        if (!audio.paused) phase += Math.min(now - previous, 60) * (.0005 + levels[0] * .002);
        draw(reducedMotion.matches ? 0 : phase, ...levels);
      }
      frame = requestAnimationFrame(paint);
    }

    for (const event of ["playing", "pause", "seeked", "ended", "emptied", "timeupdate"]) {
      audio.addEventListener(event, followPlayer);
    }
    document.addEventListener("visibilitychange", () => {
      if (!active) return;
      if (document.hidden) {
        stopMonitor();
        cancelAnimationFrame(frame);
        frame = 0;
      } else {
        followPlayer();
        if (!frame) frame = requestAnimationFrame(paint);
      }
    });

    return enabled => {
      active = enabled;
      if (!active) {
        stopMonitor();
        cancelAnimationFrame(frame);
        frame = 0;
        context?.suspend().catch(() => {});
        return;
      }
      try {
        if (!context) {
          const AudioEngine = window.AudioContext || window.webkitAudioContext;
          context = new AudioEngine();
          analyser = context.createAnalyser();
          analyser.fftSize = 1024;
          samples = new Uint8Array(analyser.frequencyBinCount);
          const silent = context.createGain();
          silent.gain.value = 0;
          context.createMediaElementSource(monitor).connect(analyser).connect(silent).connect(context.destination);
        }
        context.resume().catch(() => unavailable(true));
      } catch (_) {
        analyser = null;
        unavailable(true);
      }
      followPlayer();
      draw(phase, ...levels);
      frame = requestAnimationFrame(paint);
    };
  };
})();
