import { nextTick, ref } from 'vue';
import { onIonViewDidEnter, onIonViewWillLeave } from '@ionic/vue';

export function useTabEntrance() {
  const pageLayout = ref<{ $el: HTMLElement }>();
  let animation: Animation | undefined;

  async function animateEntrance() {
    await nextTick();
    animation?.cancel();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const content = pageLayout.value?.$el.querySelector<HTMLElement>('[data-page-content]');
    animation = content?.animate([
      { opacity: 0.01, transform: 'translateY(40px)' },
      { opacity: 1, transform: 'translateY(0)' },
    ], { duration: 280, easing: 'cubic-bezier(0.36,0.66,0.04,1)' });
  }

  onIonViewDidEnter(animateEntrance);
  onIonViewWillLeave(() => animation?.cancel());
  return { pageLayout, animateEntrance };
}
