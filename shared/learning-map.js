{
  const root = document.documentElement;
  const opener = document.getElementById('learning-map');
  const dialog = document.getElementById('map-dialog');
  const viewport = dialog.querySelector('#course-graph');
  const board = viewport.querySelector('.map-world');
  const wires = board.querySelector('.map-wires');
  const nodes = [...board.querySelectorAll('.map-node')];
  let initialized = false;
  let openCount = 0;
  let zoom = 1;
  let drag;
  let suppressClick = false;

  for (const note of board.querySelectorAll('.map-course:not(.map-start) span')) {
    note.classList.add('visually-hidden');
  }

  function drawWires() {
    const layout = getComputedStyle(board);
    const laneWidth = parseFloat(layout.gridTemplateColumns);
    const rankHeight = parseFloat(layout.gridTemplateRows);
    const padding = parseFloat(layout.paddingLeft);
    const origin = board.getBoundingClientRect();
    const positions = new Map(nodes.map(node => {
      const box = node.getBoundingClientRect();
      return [node.id, { top: box.top - origin.top, bottom: box.bottom - origin.top,
        x: box.left + box.width / 2 - origin.left, height: box.height,
        turn: Number(getComputedStyle(node).getPropertyValue('--wire-turn')) }];
    }));
    for (const node of nodes) {
      if (!node.dataset.after) continue;
      const to = positions.get(node.id);
      for (const dependency of node.dataset.after.split(' ')) {
        // A lane suffix routes a long edge through open space between intervening nodes.
        const [source, lane] = dependency.split('@');
        const from = positions.get(source);
        if (!from || from.bottom >= to.top) throw new Error(`Invalid course edge: ${source} → ${node.id}`);
        const gap = rankHeight - from.height;
        const start = from.bottom + 3;
        const end = to.top - 4;
        const bend = from.bottom + gap * from.turn;
        const middle = lane ? padding + (Number(lane) - .5) * laneWidth : to.x;
        const merge = lane ? to.top - (rankHeight - to.height) / 2 : bend;
        const path = document.createElementNS(wires.namespaceURI, 'path');
        path.dataset.from = source;
        path.dataset.to = node.id;
        path.setAttribute('d', `M${from.x} ${start}V${bend}H${middle}V${merge}H${to.x}V${end}`);
        wires.append(path);
      }
    }
    return positions;
  }

  function openMap(target = 'map-computing') {
    opener.focus({ preventScroll: true });
    openCount++;
    if (!root.classList.contains('map-modal-active')) {
      // Keep the page in place without clipping the modal at the scrollbar gutter.
      const gutter = window.innerWidth - root.getBoundingClientRect().width;
      root.style.setProperty('--map-page-gutter', `${gutter}px`);
      root.classList.add('map-modal-active');
    }
    dialog.showModal();
    if (initialized) return;
    const position = drawWires().get(target);
    viewport.scrollTo(position.x - viewport.clientWidth / 2,
      (position.top + position.bottom - viewport.clientHeight) / 2);
    initialized = true;
  }

  dialog.addEventListener('close', async () => {
    const closedCount = openCount;
    await Promise.allSettled(dialog.getAnimations().map(animation => animation.finished));
    if (dialog.open || closedCount !== openCount) return;
    root.classList.remove('map-modal-active');
    root.style.removeProperty('--map-page-gutter');
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    event.preventDefault();
    dialog.close();
  });
  opener.addEventListener('click', () => openMap());
  opener.hidden = false;
  const linkedCourse = nodes.find(node => `#${node.id}` === location.hash);
  if (linkedCourse) openMap(linkedCourse.id);

  function updateDragState() {
    viewport.classList.toggle('can-drag',
      viewport.scrollWidth > viewport.clientWidth || viewport.scrollHeight > viewport.clientHeight);
  }

  new ResizeObserver(updateDragState).observe(viewport);

  function zoomAt(next, x, y) {
    next = Math.max(.3, Math.min(1.8, next));
    if (next === zoom || drag) return;
    const before = board.getBoundingClientRect();
    const ratio = next / zoom;
    board.style.zoom = next;
    zoom = next;
    const after = board.getBoundingClientRect();
    viewport.scrollBy(after.left + (x - before.left) * ratio - x,
      after.top + (y - before.top) * ratio - y);
    updateDragState();
  }

  viewport.addEventListener('wheel', event => {
    if (!event.deltaY || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
      : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? viewport.clientHeight : 1;
    zoomAt(zoom * Math.exp(-event.deltaY * unit / 600), event.clientX, event.clientY);
  }, { passive: false });

  viewport.addEventListener('keydown', event => {
    if (event.target !== viewport || event.ctrlKey || event.metaKey) return;
    const factor = event.key === '-' ? 1 / 1.2 : event.key === '+' || event.key === '=' ? 1.2 : 1;
    if (factor === 1) return;
    event.preventDefault();
    const box = viewport.getBoundingClientRect();
    zoomAt(zoom * factor, box.left + box.width / 2, box.top + box.height / 2);
  });

  viewport.addEventListener('pointerdown', event => {
    suppressClick = false;
    if (event.pointerType !== 'mouse' || event.button !== 0 || !viewport.classList.contains('can-drag')) return;
    drag = {
      id: event.pointerId, x: event.clientX, y: event.clientY,
      left: viewport.scrollLeft, top: viewport.scrollTop, moved: false,
    };
  });

  window.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 6) return;
      drag.moved = true;
      viewport.setPointerCapture(event.pointerId);
      viewport.classList.add('is-dragging');
      window.getSelection()?.removeAllRanges();
    }
    event.preventDefault();
    viewport.scrollTo(drag.left - dx, drag.top - dy);
  });

  function finishDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    suppressClick = drag.moved;
    drag = undefined;
    viewport.classList.remove('is-dragging');
  }

  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);
  viewport.addEventListener('lostpointercapture', finishDrag);
  viewport.addEventListener('dragstart', event => {
    if (drag) event.preventDefault();
  });
  viewport.addEventListener('click', event => {
    if (suppressClick && event.detail !== 0) {
      event.preventDefault();
      suppressClick = false;
    }
  }, true);
}
