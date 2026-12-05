(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const layers = [
    { seed: 91, color: [139, 162, 178], edge: .09, density: .17, duration: 139000 },
    { seed: 157, color: [160, 179, 192], edge: .22, density: .24, duration: 101000 },
    { seed: 239, color: [177, 192, 198], edge: .4, density: .26, duration: 76000 },
  ];

  let fog;
  let animations = [];

  const clamp = (value) => Math.max(0, Math.min(1, value));
  const smooth = (value) => value * value * (3 - 2 * value);
  const mix = (start, end, weight) => start + (end - start) * weight;

  function noiseField(columns, rows, random) {
    const values = Float32Array.from({ length: columns * rows }, random);

    // Wrap the horizontal lattice so adjoining copies have no seam.
    return (x, y) => {
      const column = x * columns;
      const row = y * (rows - 2);
      const left = Math.floor(column);
      const right = (left + 1) % columns;
      const top = Math.floor(row);
      const xWeight = smooth(column - left);
      const yWeight = smooth(row - top);
      const topLeft = top * columns;
      const bottomLeft = (top + 1) * columns;
      return mix(
        mix(values[topLeft + left], values[topLeft + right], xWeight),
        mix(values[bottomLeft + left], values[bottomLeft + right], xWeight),
        yWeight,
      );
    };
  }

  function fogTexture({ seed, color, edge, density }) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const context = canvas.getContext('2d');
    if (!context) return null;

    const random = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    const wind = noiseField(7, 6, random);
    const shape = noiseField(11, 6, random);
    const billows = noiseField(23, 10, random);
    const wisps = noiseField(47, 19, random);
    const pixels = context.createImageData(canvas.width, canvas.height);
    const [red, green, blue] = color;

    for (let row = 0; row < canvas.height; row++) {
      const y = row / (canvas.height - 1);

      for (let column = 0; column < canvas.width; column++) {
        const x = column / canvas.width;
        const crest = wind(x, y * .75 + .1) - .5;
        const drift = wind(x, y * .7 + .25) - .5;
        const warpedX = (x + drift * .12 + 1) % 1;
        const warpedY = clamp(y + crest * .33);
        const moisture = .57 * shape(warpedX, warpedY)
          + .31 * billows(warpedX, warpedY)
          + .12 * wisps(warpedX, warpedY);
        const clouds = smooth(clamp((moisture - .28) / .53));
        const envelope = smooth(clamp((y - edge + crest * .33) / .59));
        const index = (row * canvas.width + column) * 4;
        pixels.data[index] = red;
        pixels.data[index + 1] = green;
        pixels.data[index + 2] = blue;
        pixels.data[index + 3] = Math.round(255 * density * clouds * envelope);
      }
    }

    context.putImageData(pixels, 0, 0);
    return canvas.toDataURL();
  }

  function createFog() {
    const textures = layers.map(fogTexture);
    if (textures.some((texture) => !texture)) return;

    fog = document.createElement('div');
    fog.className = 'scroll-fog';
    fog.setAttribute('aria-hidden', 'true');
    document.body.append(fog);

    animations = layers.map(({ duration }, index) => {
      const layer = document.createElement('div');
      layer.className = 'fog-layer';
      layer.style.backgroundImage = `url("${textures[index]}")`;
      fog.append(layer);

      return layer.animate([
        { transform: 'translate(0, 0)', opacity: .9 },
        { transform: 'translate(-12.5%, -1.5%)', opacity: .98 },
        { transform: 'translate(-25%, -2.5%)', opacity: 1 },
        { transform: 'translate(-37.5%, -1%)', opacity: .94 },
        { transform: 'translate(-50%, 0)', opacity: .9 },
      ], { duration, direction: 'reverse', iterations: Infinity, delay: -duration * index / 4 });
    });
  }

  function updateFog() {
    if (!fog && !motion.matches && !document.hidden) createFog();
    if (!fog) return;

    fog.hidden = motion.matches;
    document.body.classList.toggle('fog-animated', !fog.hidden);
    for (const animation of animations) {
      if (fog.hidden || document.hidden) animation.pause();
      else animation.play();
    }
  }

  if (typeof Element.prototype.animate === 'function') {
    motion.addEventListener('change', updateFog);
    document.addEventListener('visibilitychange', updateFog);
    updateFog();
  }
})();
