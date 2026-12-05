(() => {
  const pointerMode = matchMedia('(hover: hover) and (pointer: fine)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const heading = document.getElementById('apresentacao');
  if (!heading || !pointerMode.matches) return;

  const root = document.documentElement;
  const cursor = document.createElement('div');
  cursor.className = 'dragon-pointer';
  cursor.setAttribute('aria-hidden', 'true');

  let selected = 1;
  const dragons = ['picmix.com_521327.gif', 'graphics-dragons-950722.gif'].map((file, index) => {
    const dragon = new Image();
    dragon.alt = '';
    dragon.src = new URL(file, document.currentScript.src).href;
    dragon.hidden = index !== selected;
    if (index === 1) dragon.className = 'dragon-flying';
    cursor.append(dragon);
    return dragon;
  });
  document.body.append(cursor);

  let clicks = 0;
  let frame = 0;
  let point = null;

  function render() {
    frame = 0;
    const show = point && pointerMode.matches && !reducedMotion.matches
      && dragons[selected].complete && dragons[selected].naturalWidth > 0;
    if (show) cursor.style.transform = `translate3d(${point.x}px, ${point.y}px, 0)`;
    root.classList.toggle('dragon-pointer-active', Boolean(show));
  }

  function requestRender() {
    if (!frame) frame = requestAnimationFrame(render);
  }

  function hide() {
    point = null;
    root.classList.remove('dragon-pointer-active');
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
  }

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'dragon-switch';
  trigger.textContent = heading.textContent;
  trigger.setAttribute('aria-label', `${trigger.textContent} — trocar o dragão com três ativações`);
  heading.replaceChildren(trigger);

  trigger.addEventListener('click', () => {
    if (!pointerMode.matches || reducedMotion.matches) return;
    clicks++;
    if (clicks !== 3) return;
    clicks = 0;
    dragons[selected].hidden = true;
    selected = 1 - selected;
    dragons[selected].hidden = false;
    requestRender();
  });

  document.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse' || reducedMotion.matches) {
      hide();
      return;
    }
    point = { x: event.clientX, y: event.clientY };
    requestRender();
  }, { passive: true });

  root.addEventListener('pointerleave', hide);
  window.addEventListener('blur', hide);
  pointerMode.addEventListener('change', hide);
  reducedMotion.addEventListener('change', hide);
  for (const dragon of dragons) dragon.addEventListener('load', requestRender);
})();
