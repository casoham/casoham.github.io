'use strict';

const reducir = matchMedia('(prefers-reduced-motion: reduce)');
const conPuntero = matchMedia('(hover: hover) and (pointer: fine)');
const EASE = 'cubic-bezier(.23, 1, .32, 1)';
const ruta = (nombre) => `img/proyectos/${nombre.includes('.') ? nombre : nombre + '.jpg'}`;

/* ---------- Barra: fondo translúcido al dejar la portada ---------- */
const barra = document.getElementById('barra');
const portada = document.querySelector('.portada');
const fotoPortada = document.querySelector('.portada__foto');
const textoPortada = document.querySelector('.portada__texto');

function alDesplazar() {
  const y = scrollY;
  barra.classList.toggle('con-fondo', y > innerHeight * 0.6);
  if (reducir.matches || y > innerHeight) return;
  // Parallax: la foto baja más lento y el título se aleja
  const p = y / innerHeight;
  fotoPortada.style.transform = `translate3d(0, ${y * 0.25}px, 0) scale(${1 + p * 0.06})`;
  textoPortada.style.transform = `translate3d(0, ${y * -0.15}px, 0)`;
  textoPortada.style.opacity = String(1 - p * 1.2);
}
addEventListener('scroll', () => requestAnimationFrame(alDesplazar), { passive: true });
alDesplazar();

/* ---------- Aparición escalonada al hacer scroll ---------- */
const obsAparece = new IntersectionObserver((entradas) => {
  for (const e of entradas) {
    if (!e.isIntersecting) continue;
    e.target.classList.add('visible');
    obsAparece.unobserve(e.target);
  }
}, { rootMargin: '0px 0px -10% 0px' });
document.querySelectorAll('.aparece').forEach((el) => {
  const hermanos = [...el.parentElement.children].filter((h) => h.classList.contains('aparece'));
  el.style.transitionDelay = (Math.min(hermanos.indexOf(el), 3) * 80) + 'ms';
  obsAparece.observe(el);
});

/* ---------- Galería en movimiento: dos filas con todas las imágenes ---------- */
const todas = ['eco-1', 'chukulat-1.webp', 'depanas-1', 'ktest-1', 'grua-1', 'lessa-soham', 'eco-3', 'perlitas-1', 'depanas-3', 'eco-2', 'ktest-2', 'depanas-2', 'chukulat-3.webp', 'eco-4', 'chukulat-5.webp'];
document.querySelectorAll('.galeria-movil__fila').forEach((fila, i) => {
  const lista = i ? [...todas].reverse() : todas;
  const html = lista.map((n) => `<img src="${ruta(n)}" alt="" loading="lazy" onerror="this.remove()">`).join('');
  fila.innerHTML = html + html; // duplicado para que el bucle no tenga corte
});

/* ---------- Cursor "Ver" sobre las piezas ---------- */
const cursor = document.getElementById('cursor-ver');
if (conPuntero.matches) {
  document.querySelectorAll('.pieza__marco').forEach((m) => {
    m.addEventListener('pointerenter', () => cursor.classList.add('visible'));
    m.addEventListener('pointerleave', () => cursor.classList.remove('visible'));
  });
  addEventListener('pointermove', (e) => {
    cursor.style.setProperty('--x', e.clientX + 'px');
    cursor.style.setProperty('--y', e.clientY + 'px');
  }, { passive: true });
}

/* ---------- Hoja de detalle: nace de la pieza y vuelve a ella ---------- */
const hoja = document.getElementById('hoja');
const contenido = document.getElementById('hoja-contenido');
let origen = null;
let animacion = null;
const esMovil = () => matchMedia('(max-width: 600px)').matches;

function desdePieza() {
  if (esMovil()) return 'translateY(100%)';
  const t = origen.querySelector('.pieza__marco').getBoundingClientRect();
  const h = hoja.getBoundingClientRect();
  const dx = (t.left + t.width / 2) - (h.left + h.width / 2);
  const dy = (t.top + t.height / 2) - (h.top + h.height / 2);
  return `translate(${dx}px, ${dy}px) scale(${Math.max(t.width / h.width, .3)})`;
}

function animarHoja(abrir) {
  // Interrumpible: arranca desde lo que se ve en pantalla
  const actualT = animacion ? getComputedStyle(hoja).transform : null;
  const actualO = animacion ? getComputedStyle(hoja).opacity : null;
  animacion?.cancel();
  let cuadros;
  if (reducir.matches) {
    cuadros = [{ opacity: actualO ?? (abrir ? 0 : 1) }, { opacity: abrir ? 1 : 0 }];
  } else {
    const fuera = desdePieza();
    const movil = esMovil();
    cuadros = [
      { transform: actualT && actualT !== 'none' ? actualT : (abrir ? fuera : 'none'), opacity: actualO ?? (abrir && !movil ? 0 : 1) },
      { transform: abrir ? 'none' : fuera, opacity: abrir || movil ? 1 : 0 },
    ];
  }
  const dur = reducir.matches ? 200 : (abrir ? 560 : 400);
  animacion = hoja.animate(cuadros, { duration: dur, easing: EASE, fill: 'forwards' });
  const esta = animacion;
  // Si el navegador no pinta (pestaña oculta), se termina igual
  setTimeout(() => { if (animacion === esta && esta.playState === 'running') esta.finish(); }, dur + 150);
  return esta.finished.then(() => { if (animacion === esta) { esta.cancel(); animacion = null; } return true; }, () => false);
}

function abrirHoja(pieza) {
  origen = pieza;
  const fotos = pieza.dataset.fotos.split('|');
  const alts = (pieza.dataset.alts || '').split('|');
  const titulo = pieza.querySelector('.pieza__titulo').textContent;
  const frase = pieza.querySelector('.pieza__frase').textContent;
  const dato = pieza.querySelector('.pieza__dato').textContent;
  contenido.innerHTML = `
    <div class="galeria">
      <div class="galeria__pista" tabindex="0" aria-label="Imágenes de ${titulo}">
        ${fotos.map((f, i) => `<img src="${ruta(f)}" alt="${alts[i] || titulo}" onerror="this.remove()">`).join('')}
      </div>
    </div>
    <div class="hoja__texto">
      <h2 id="hoja-titulo">${titulo}</h2>
      <p>${frase}</p>
      <span class="dato">${dato}</span>
    </div>`;
  const plantilla = pieza.querySelector('template');
  if (plantilla) contenido.querySelector('.hoja__texto').append(plantilla.content.cloneNode(true));
  prepararGaleria(contenido.querySelector('.galeria'));
  contenido.scrollTop = 0;
  cursor.classList.remove('visible');
  document.documentElement.style.overflow = 'hidden';
  hoja.showModal();
  hoja.classList.add('abierta');
  animarHoja(true);
}

async function cerrarHoja() {
  if (!hoja.open || !hoja.classList.contains('abierta')) return;
  hoja.classList.remove('abierta');
  const ok = await animarHoja(false);
  if (!ok || hoja.classList.contains('abierta')) return;
  hoja.close();
  document.documentElement.style.overflow = '';
  origen?.querySelector('.pieza__abrir').focus({ preventScroll: true });
}

document.querySelectorAll('.pieza').forEach((p) => p.querySelector('.pieza__abrir').addEventListener('click', () => abrirHoja(p)));
document.getElementById('hoja-cerrar').addEventListener('click', cerrarHoja);
hoja.addEventListener('cancel', (e) => { e.preventDefault(); cerrarHoja(); });
hoja.addEventListener('click', (e) => { if (e.target === hoja) cerrarHoja(); });

function prepararGaleria(galeria) {
  const pista = galeria.querySelector('.galeria__pista');
  const n = () => pista.querySelectorAll('img').length;
  // Las imágenes que fallan se quitan solas; espera un momento antes de contar
  setTimeout(() => {
    if (n() < 2) return;
    const flecha = (clase, etiqueta, d) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'galeria__flecha ' + clase; b.setAttribute('aria-label', etiqueta);
      b.innerHTML = `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${d}"/></svg>`;
      return b;
    };
    const prev = flecha('galeria__flecha--prev', 'Imagen anterior', 'M15 6l-6 6 6 6');
    const sig = flecha('galeria__flecha--sig', 'Imagen siguiente', 'M9 6l6 6-6 6');
    const puntos = document.createElement('div');
    puntos.className = 'galeria__puntos'; puntos.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < n(); i++) puntos.append(document.createElement('span'));
    galeria.append(prev, sig, puntos);
    const indice = () => pista.clientWidth ? Math.round(pista.scrollLeft / pista.clientWidth) : 0;
    const ir = (i) => pista.scrollTo({ left: i * pista.clientWidth, behavior: reducir.matches ? 'auto' : 'smooth' });
    const pintar = () => {
      const i = indice();
      prev.disabled = i === 0; sig.disabled = i === n() - 1;
      [...puntos.children].forEach((p, k) => p.classList.toggle('activo', k === i));
    };
    prev.addEventListener('click', () => ir(indice() - 1));
    sig.addEventListener('click', () => ir(indice() + 1));
    pista.addEventListener('scroll', () => requestAnimationFrame(pintar), { passive: true });
    pista.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); ir(indice() + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); ir(indice() - 1); }
    });
    pintar();
  }, 300);
}
