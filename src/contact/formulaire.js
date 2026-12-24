// Le contact : copier l'adresse, et envoyer le message par la messagerie du visiteur.
import { $ } from '../coeur/outils.js';
import { gsap } from '../coeur/page.js';

export function monterFormulaire() {
  const adresse = $('[data-copy]'), etat = $('[data-copy-state]'), form = $('[data-form]');
  adresse.addEventListener('click', () => {
    navigator.clipboard?.writeText(adresse.dataset.copy); adresse.classList.add('copied'); etat.textContent = 'Copié ✓';
    gsap.fromTo(etat, { scale: 0.8 }, { scale: 1, duration: 0.6, ease: 'expo.out' }); setTimeout(() => { adresse.classList.remove('copied'); etat.textContent = 'Copier'; }, 1800);
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault(); const f = new FormData(form), sujet = `${f.get('sujet') || 'Contact'} — depuis le portfolio`, corps = `${f.get('message')}\n\n— ${f.get('nom')} (${f.get('email')})`;
    location.href = `mailto:${adresse.dataset.copy}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`;
  });
  gsap.from('.reach__info > *, .cform', { y: 30, opacity: 0, duration: 1, ease: 'expo.out', stagger: 0.1, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.reach', start: 'top 88%' } });
  gsap.from('.cfield', { y: 20, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08, delay: 0.25, clearProps: 'transform,opacity', scrollTrigger: { trigger: '.cform', start: 'top 88%' } });
}
