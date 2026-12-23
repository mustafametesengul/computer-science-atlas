function fadePageContent() {
  for (const element of document.querySelectorAll('header,main,footer')) {
    element.animate([{opacity:.55},{opacity:1}],{duration:150,easing:'ease-out'});
  }
}

window.addEventListener('onpagereveal' in window ? 'pagereveal' : 'pageshow',event=>{
  if (event.viewTransition || !matchMedia('(prefers-reduced-motion: no-preference)').matches) return;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded',fadePageContent,{once:true});
  } else {
    fadePageContent();
  }
});
