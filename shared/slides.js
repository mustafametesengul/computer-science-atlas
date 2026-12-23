const $ = id => document.getElementById(id);
function databaseIcon(color='var(--up)') {
  return `<g color="${color}" stroke="currentColor" stroke-width="2.5" fill="color-mix(in srgb, currentColor 13%, #111827)">
    <path d="M-51 -31V31a51 15 0 0 0 102 0V-31"/>
    <path d="M-51 -10a51 15 0 0 0 102 0M-51 11a51 15 0 0 0 102 0" fill="none"/>
    <ellipse cy="-31" rx="51" ry="15"/>
  </g>`;
}
function database(x,label,value,state='up') {
  const color = state==='failing' ? 'color-mix(in srgb, var(--up), var(--down) var(--failure))' :
    state==='backup' ? 'var(--muted)' : `var(--${state})`;
  return `<g transform="translate(${x} 151)">
    <ellipse cy="62" rx="59" ry="14" fill="var(--paper)"/>
    ${databaseIcon(color)}
    ${label==='Primary' ? '<rect x="-52" y="83" width="104" height="28" rx="14" fill="var(--blue)"/>' : ''}
    <text y="102" style="fill:${label==='Primary'?'var(--paper)':'var(--ink)'}">${label}</text>
    <text y="135" class="value" id="balance-${x}" style="fill:${color}">${value}</text>
  </g>`;
}
function pair(balance,{balanceA=balance,split=false,send=true,label='Replica'}={}) {
  return database(270,'Primary',balance) +
    `<g class="replica">${link(270,88,split,send)}${database(88,label,balanceA)}</g>`;
}
function cluster(balance,{balanceB=balance,split=false,send=true,sendA=send}={}) {
  return pair(balance,{send:sendA,label:'Replica A'}) +
    `<g class="replica">${link(270,452,split,send)}${database(452,'Replica B',balanceB)}</g>`;
}
let frame;
const arrowDuration = 1000;
const failureDuration = 1200;
const floodImpact = 450;
const floodDuration = floodImpact + failureDuration + 450;
const transferStart = 3250;
const restoreTime = transferStart + 1500;
const readAfterRestore = restoreTime + 800;
const figureStepDuration = 500;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
function updateText(element,value) {
  if (element.textContent===String(value)) return;
  const initial = !element.textContent;
  element.textContent = value;
  if (!initial && !reducedMotion.matches) element.animate([{opacity:.25},{opacity:1}],{duration:260,easing:'ease-out'});
}
function arrow(path,x,y,turnX,turnY,endX=turnX,endY=turnY) {
  const first = Math.hypot(turnX-x,turnY-y);
  const length = first+Math.hypot(endX-turnX,endY-turnY);
  return {
    draw(progress) {
      const distance = progress*length;
      const turning = distance>first;
      const fraction = turning ? (distance-first)/(length-first) : distance/first;
      const tipX = turning ? turnX+(endX-turnX)*fraction : x+(turnX-x)*fraction;
      const tipY = turning ? turnY+(endY-turnY)*fraction : y+(turnY-y)*fraction;
      path.style.opacity = Math.min(1,progress*5);
      path.setAttribute('d',`M${x} ${y}${turning ? `L${turnX} ${turnY}` : ''}L${tipX} ${tipY}`);
    }
  };
}
function animateDiskFailure(elapsed,restore) {
  const old = $('old-database');
  const progress = (start,duration)=>{
    const t = Math.max(0,Math.min(1,(elapsed-start)/duration));
    return t*t*(3-2*t);
  };
  const failure = progress(0,failureDuration);
  const failed = failure>=0.5;
  const restored = elapsed>=restoreTime;
  if (failed && !old.dataset.failed) {
    const balance = old.querySelector('.value');
    balance.previousElementSibling.textContent = 'Lost disk';
    balance.textContent = restore ? 'Down' : 'Unknown';
    old.dataset.failed = 'true';
  }
  old.style.setProperty('--failure',`${failure*100}%`);
  for (const label of old.querySelectorAll('text')) label.style.opacity = Math.abs(1-2*failure);
  if (!restore) return;
  old.setAttribute('transform',`translate(${-182*(1-progress(1700,750))} 0)`);
  $('replacement').style.opacity = progress(2450,800);
  $('transfer').style.opacity = progress(transferStart,200)*(1-progress(restoreTime-150,150));
  $('snapshot').setAttribute('cx',139+80*progress(transferStart,restoreTime-transferStart));
  updateText($('balance-270'),restored ? '100' : '—');
  $('operation').style.display = elapsed>=readAfterRestore ? '' : 'none';
}
function drawFlood(flood,elapsed) {
  const rise = Math.min(1,elapsed/failureDuration);
  const wave = `M0 ${228-114*rise}q30 -10 60 0${'t60 0'.repeat(8)}`;
  flood.firstElementChild.setAttribute('d',`${wave}V228H0Z`);
  flood.lastElementChild.setAttribute('d',wave);
  flood.setAttribute('opacity',Math.max(0,Math.min(1,elapsed/250,(floodDuration-elapsed)/450)));
}
function labelPlayButton(playing) {
  $('play').textContent = playing ? 'Replay animation' : 'Play animation';
  $('play').classList.toggle('replay',playing);
}
function drawFigure({label,figure},playing) {
  $('scene').innerHTML = `<svg viewBox="0 0 540 374" role="img" aria-label="${label}">${figure()}</svg>`;
  const parts = $('scene').querySelectorAll('[data-step]');
  $('play').hidden = !parts.length;
  labelPlayButton(playing);
  if (!playing) return;
  for (const part of parts) {
    part.animate([{opacity:.1},{opacity:1}],{duration:300,delay:part.dataset.step*figureStepDuration,fill:'backwards'});
  }
}
function draw(lesson,playing=false) {
  cancelAnimationFrame(frame);
  const textOnly = !lesson.figure && !lesson.diagram;
  document.querySelector('.chapter-deck').classList.toggle('text-only',textOnly);
  if (textOnly) {
    $('scene').innerHTML = '';
    $('play').hidden = true;
    return;
  }
  if (lesson.figure) {
    drawFigure(lesson,playing);
    return;
  }
  let {status,detail,diagram,operation,reply,before,after,restore,setup,backup,timeout,disaster} = lesson;
  const writing = operation === 'Write';
  if (writing && after!==undefined) {
    detail = `${before} → ${after}`;
    reply = `${after} coins`;
  }
  const color = writing ? 'var(--write)' : operation ? 'var(--read)' : 'var(--muted)';
  const blocked = operation==='Read' && !reply;
  const description = `Mia’s game balance. ${operation ? operation+' request. ' : ''}${status}. ${detail}. ${reply || ''}`;
  $('scene').innerHTML = `<svg viewBox="0 0 540 374" role="img" aria-label="${description}">
    <defs>
      ${[['arrow',color],['copy','var(--write)'],['ack','var(--up)'],['error','var(--down)']].map(([id,fill])=>`
        <marker id="${id}" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
          <path d="M0 0L6 3L0 6Z" fill="${fill}"/>
        </marker>`).join('')}
      <clipPath id="mia-portrait"><circle r="34"/></clipPath>
    </defs>
    <g id="mia" transform="translate(57 55)">
      <circle r="34" fill="#ffdeb1"/>
      <path d="M-23 22Q-25-27 0-26Q25-27 23 22Z" fill="#422e43"/>
      <path d="M-32 31Q0-8 32 31V36H-32Z" fill="#284fdd" clip-path="url(#mia-portrait)"/>
      <circle cy="-1" r="17" fill="#ecac79"/>
      <path d="M-18-2Q-19-24 0-22Q19-22 18-3L5-14Q0-6-18-2" fill="#422e43"/>
      <circle cx="-6" r="2"/><circle cx="6" r="2"/>
      <path class="mouth" d="M-4 6Q0 10 4 6" fill="none" stroke="#422e43" stroke-width="2" stroke-linecap="round"/>
      <g class="worry">
        <path d="M-10-4L-4-7M4-7L10-4" stroke="#422e43" stroke-width="2" stroke-linecap="round"/>
        <path d="M10 2Q5 9 10 10Q15 9 10 2" fill="var(--read)"/>
      </g>
      <text y="56">Mia</text>
    </g>
    ${operation ? `<g id="operation"><g stroke="${color}" stroke-width="2.5" fill="none" marker-end="url(#arrow)">
      <path id="route"/>
      ${reply ? `<path class="reply" ${timeout ? 'stroke="var(--down)" marker-end="url(#error)"' : ''}/>` : ''}
    </g>
    ${blocked ? '<path d="M271 120l22 22m0-22-22 22" stroke="var(--down)" stroke-width="5"/>' : ''}
    <text id="request-label" x="183" y="36" style="fill:${color}">${operation}</text>
    ${reply ? `<text x="183" y="93" class="flow reply" style="fill:${timeout?'var(--down)':'var(--ink)'}">${reply}</text>` : ''}
    </g>` : ''}
    <g transform="translate(0 67)">${diagram(before)}</g></svg>`;

  const request = operation && arrow($('route'),100,46,282,46,282,blocked ? 111 : 171);
  const snapshot = backup && arrow($('backup-arrow'),216,151,142,151);
  const flood = disaster && $('flood');
  const pairs = $('scene').querySelectorAll('#majorities path');
  const copies = [...$('scene').querySelectorAll('[data-copy]')].map(group=>{
    const target = Number(group.dataset.copy);
    const direction = Math.sign(target-270);
    const from = 270+direction*54;
    const to = target-direction*54;
    return {
      replica:group.closest('.replica'),
      balance:$(`balance-${target}`),
      send:arrow(group.querySelector('.send'),from,139,to,139),
      ack:arrow(group.querySelector('.ack'),to,163,from,163)
    };
  });
  const response = reply && arrow($('scene').querySelector('path.reply'),258,171,258,69,100,69);
  const replyLabel = $('scene').querySelector('text.reply');
  const diskStatus = $('disk-status');
  const primaryTime = request ? arrowDuration : 0;
  const primarySavedAt = primaryTime + (diskStatus ? 625 : 0);
  const copyStart = setup ? 1500 : primarySavedAt + (operation==='Read' ? arrowDuration + 500 : 0);
  const legTime = 625;
  const savedAt = copyStart + legTime;
  const confirmedAt = copies.length ? savedAt + legTime : 0;
  const replyStart = timeout ? primaryTime + 800 : writing && copies.length ? confirmedAt : primarySavedAt;
  let finish = Math.max(confirmedAt,replyStart + (reply ? arrowDuration : 0));
  if (pairs.length) finish = 2*arrowDuration;
  if (backup) finish = 800 + arrowDuration;
  if (disaster) finish = floodDuration;
  $('play').hidden = !finish;
  labelPlayButton(playing);
  const start = performance.now();
  const delay = restore ? readAfterRestore : 0;
  function tick(now) {
    const elapsed = now-start-delay;
    if (restore) animateDiskFailure(now-start,true);
    if (flood) {
      drawFlood(flood,elapsed);
      animateDiskFailure(elapsed-floodImpact,false);
    }
    if (playing && elapsed<finish) frame = requestAnimationFrame(tick);
    if (elapsed<0) return;
    if (pairs.length) {
      pairs.forEach((pair,i)=>{
        const progress = Math.max(0,Math.min(1,elapsed/arrowDuration-i));
        pair.style.strokeDashoffset = 1-progress;
      });
      return;
    }
    if (backup) {
      $('backup').style.opacity = Math.min(1,elapsed/800);
      snapshot.draw(Math.max(0,Math.min(1,(elapsed-800)/arrowDuration)));
      if (elapsed>=finish) updateText($('balance-88'),$('balance-270').textContent);
      return;
    }
    const arrived = elapsed>=primaryTime;
    if (request) {
      request.draw(Math.min(1,elapsed/primaryTime));
      $('request-label').style.opacity = Math.min(1,elapsed/300);
    }
    if (writing && after!==undefined) {
      const saved = elapsed>=primarySavedAt;
      updateText($('balance-270'),saved ? after : before);
      if (diskStatus) updateText(diskStatus,saved ? 'Saved to disk' : arrived ? 'Saving to disk' : '');
    }
    for (const [i,copy] of copies.entries()) {
      if (setup) {
        const progress = Math.max(0,Math.min(1,(elapsed-i*500)/800));
        copy.replica.style.opacity = progress;
        copy.replica.setAttribute('transform',`translate(0 ${12*(1-progress)})`);
      }
      copy.send.draw(Math.max(0,Math.min(1,(elapsed-copyStart)/legTime)));
      copy.ack.draw(Math.max(0,Math.min(1,(elapsed-savedAt)/legTime)));
      if (elapsed>=savedAt) updateText(copy.balance,$('balance-270').textContent);
    }
    if (response) {
      const progress = Math.max(0,Math.min(1,(elapsed-replyStart)/arrowDuration));
      response.draw(progress);
      replyLabel.style.opacity = Math.max(0,4*progress-3);
    }
    if (elapsed>=finish && (restore || disaster || timeout)) {
      const reason = timeout ? 'the timeout' : 'the missing coins';
      $('mia').classList.add('upset');
      $('mia').ownerSVGElement.setAttribute('aria-label',`${description} Mia is upset about ${reason}.`);
    }
  }
  tick(playing && disaster && reducedMotion.matches ? start+finish : start);
}
function link(from,to,broken=false,send=true) {
  const middle = (from+to)/2;
  const edge = Math.sign(to-from)*52;
  return `<path d="M${from+edge} 150H${to-edge}" stroke="${broken?'var(--down)':'var(--muted)'}" stroke-width="2" stroke-dasharray="5 5" opacity="${broken?1:.35}"/>` +
    (broken ? `<circle cx="${middle}" cy="150" r="14" fill="var(--down)"/><path d="M${middle-6} 144l12 12m0-12-12 12" stroke="var(--paper)" stroke-width="3"/>` :
    send ? `<g data-copy="${to}" fill="none" stroke-width="2.5">
      <path class="send" stroke="var(--write)" marker-end="url(#copy)"/>
      <path class="ack" stroke="var(--up)" marker-end="url(#ack)"/>
    </g>` : '');
}
function startChapter(lessons) {
  let step = 0;
  let storyFade;
  const story = $('story');
  const nav = document.querySelector('nav');
  const back = $('back');
  const previousChapter = $('previous-chapter');
  const next = $('next');
  const nextChapter = $('next-chapter');
  lessons.forEach(({topic},i)=>{
    const button = document.createElement('button');
    button.setAttribute('aria-label',`${i+1}. ${topic}`);
    button.title = topic;
    button.onclick = ()=>show(i);
    nav.append(button);
  });
  function show(index,focus=true) {
    const changed = index !== step;
    step = index;
    const lesson = lessons[step];
    $('progress').textContent = `${step+1} / ${lessons.length}`;
    $('lesson').setAttribute('aria-label',lesson.topic);
    story.innerHTML = lesson.story;
    draw(lesson);
    if (focus && changed) {
      storyFade?.cancel();
      storyFade = reducedMotion.matches ? undefined :
        story.animate([{opacity:.65},{opacity:1}],{duration:140,easing:'ease-out'});
    }
    [...nav.children].forEach((button,i)=>{
      button.classList.toggle('done',i<step);
      if (i===step) button.setAttribute('aria-current','step');
      else button.removeAttribute('aria-current');
    });
    back.hidden = step === 0;
    previousChapter.hidden = !back.hidden;
    next.hidden = step === lessons.length-1;
    nextChapter.hidden = !next.hidden;
    if (focus) {
      story.focus({preventScroll:true});
      window.scrollTo(0,0);
    }
  }
  $('play').onclick = ()=>{
    draw(lessons[step],true);
    $('scene').scrollIntoView({block:'nearest',behavior:reducedMotion.matches?'auto':'smooth'});
  };
  back.onclick = ()=>show(step-1);
  next.onclick = ()=>show(step+1);
  document.addEventListener('keydown',event=>{
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key==='ArrowRight' && step<lessons.length-1) show(step+1);
    if (event.key==='ArrowLeft' && step>0) show(step-1);
  });
  show(location.hash === '#last-slide' ? lessons.length-1 : 0,false);
  document.querySelector('.chapter-deck').hidden = false;
  nav.closest('footer').hidden = false;
}
