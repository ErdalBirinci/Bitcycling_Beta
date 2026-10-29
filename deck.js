/* Bitcycling investor deck — slide navigation (externalized so the page can ship a strict, inline-free CSP) */
const slides = [...document.querySelectorAll('.slide')];
let i = 0;
const bar = document.getElementById('bar');
const counter = document.getElementById('counter');
function show(n){
  i = Math.max(0, Math.min(slides.length - 1, n));
  slides.forEach((s, k) => s.classList.toggle('on', k === i));
  bar.style.width = ((i + 1) / slides.length * 100) + '%';
  counter.textContent = (i + 1) + ' / ' + slides.length;
}
document.addEventListener('keydown', e => {
  if (['ArrowRight','PageDown',' '].includes(e.key)) { e.preventDefault(); show(i + 1); }
  else if (['ArrowLeft','PageUp'].includes(e.key)) { e.preventDefault(); show(i - 1); }
  else if (e.key === 'Home') show(0);
  else if (e.key === 'End') show(slides.length - 1);
  else if ((e.key === 'p' || e.key === 'P') && !e.metaKey && !e.ctrlKey) window.print();
});
document.addEventListener('click', e => {
  if (e.target.closest('a')) return;
  show(i + (e.clientX > window.innerWidth * 0.28 ? 1 : -1));
});
let sx = 0;
document.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, {passive:true});
document.addEventListener('touchend', e => {
  const d = e.changedTouches[0].clientX - sx;
  if (Math.abs(d) > 50) show(i + (d < 0 ? 1 : -1));
}, {passive:true});
// missing screenshots should not leave broken-image icons
document.querySelectorAll('.shot img').forEach(img => {
  img.addEventListener('error', () => { img.style.visibility = 'hidden'; });
});
show(0);
