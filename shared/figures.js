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
const courseChapters = {
  hardware:['The three parts','Memory and storage','Processor cores','Input and output'],
  os:['Programs and processes','Sharing the CPU','Threads and locks','Files and file systems','What happens when you write a file?'],
  database:['Introduction and overview','B-Trees and indexes','Transactions and recovery','LSM Trees'],
  distributed:['Saving game coins','Durability and replication','Availability and CAP','Splitting the data']
};
function courseMap(course,current) {
  const chapters = courseChapters[course];
  const top = 40+(334-(chapters.length*68-12))/2;
  return text(270,top-24,'This course') + chapters.map((title,i)=>{
    const y = top+i*68;
    const here = i+1===current;
    const color = here ? 'var(--blue)' : 'var(--line)';
    return box(40,y,460,56,color,here ? tint(color) : '#171f30') +
      text(76,y+36,i+1,'value',here ? 'var(--blue)' : 'var(--muted)') +
      text(290,y+34,title,'flow',here ? 'var(--ink)' : 'var(--muted)');
  }).join('');
}
