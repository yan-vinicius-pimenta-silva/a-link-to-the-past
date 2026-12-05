(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const layers = [
    { seed: 91, color: [116, 158, 204], edge: .06, density: .39, duration: 69000, direction: 'reverse' },
    { seed: 157, color: [156, 187, 218], edge: .23, density: .43, duration: 49000, direction: 'normal' },
    { seed: 239, color: [188, 208, 225], edge: .45, density: .36, duration: 37000, direction: 'reverse' },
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
    const shape = noiseField(5, 12, random);
    const billows = noiseField(12, 23, random);
    const wisps = noiseField(28, 49, random);
    const pixels = context.createImageData(canvas.width, canvas.height);
    const [red, green, blue] = color;

    for (let row = 0; row < canvas.height; row++) {
      const y = row / (canvas.height - 1);

      for (let column = 0; column < canvas.width; column++) {
        const x = column / canvas.width;
        const crest = shape(x, .35) - .5;
        const warpedY = clamp(y + crest * .32);
        const moisture = .55 * shape(x, warpedY)
          + .32 * billows(x, warpedY)
          + .13 * wisps(x, warpedY);
        const clouds = smooth(clamp((moisture - .24) / .52));
        const envelope = smooth(clamp((y - edge + crest * .28) / .58));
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

    animations = layers.map(({ duration, direction }, index) => {
      const layer = document.createElement('div');
      layer.className = 'fog-layer';
      layer.style.backgroundImage = `url("${textures[index]}")`;
      fog.append(layer);

      return layer.animate([
        { transform: 'translate(0, 0)', opacity: .83 },
        { transform: 'translate(-12.5%, -3%)', opacity: 1 },
        { transform: 'translate(-25%, 0)', opacity: .9 },
        { transform: 'translate(-37.5%, 2%)', opacity: .73 },
        { transform: 'translate(-50%, 0)', opacity: .83 },
      ], { duration, direction, iterations: Infinity, delay: -duration * index / 4 });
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
