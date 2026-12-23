const tint = color => `color-mix(in srgb, ${color} 22%, #171f30)`;
const box = (x,y,width,height,color='var(--line)',fill='#171f30') =>
  `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="9" fill="${fill}" stroke="${color}" stroke-width="2"/>`;
const text = (x,y,content,style='',color='var(--ink)') =>
  `<text x="${x}" y="${y}" class="${style}" style="fill:${color}">${content}</text>`;
const reveal = (step,content) => `<g data-step="${step}">${content}</g>`;
function pointer(points,color='var(--muted)') {
  const [[fromX,fromY],[x,y]] = points.slice(-2);
  const angle = Math.atan2(y-fromY,x-fromX)*180/Math.PI;
  return `<path d="M${points.map(point=>point.join(' ')).join('L')}" fill="none" stroke="${color}" stroke-width="2.5"/>
    <path d="M-8-5L0 0L-8 5Z" transform="translate(${x} ${y}) rotate(${angle})" fill="${color}"/>`;
}
const card = (x,y,width,height,title,detail,color) =>
  box(x,y,width,height,color) + text(x+width/2,y+height/2-6,title) +
  text(x+width/2,y+height/2+18,detail,'cell','var(--muted)');
