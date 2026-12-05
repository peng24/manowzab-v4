import { ref, shallowRef, onMounted, onBeforeUnmount, watch, nextTick, getCurrentInstance } from "vue";
import Lenis from "lenis";

/**
 * useSmoothScroll
 * Composable to attach Lenis smooth inertial scrolling to any container element or component.
 * 
 * @param {import('vue').Ref<HTMLElement | null>} containerRef - Ref to the scroll container element.
 * @param {Object} options - Lenis configuration options.
 * @returns {{
 *   lenis: import('vue').ShallowRef<Lenis | null>,
 *   scrollTo: (target: any, scrollOptions?: any) => void,
 *   resize: () => void,
 *   start: () => void,
 *   stop: () => void,
 *   destroy: () => void
 * }}
 */
function prefersReducedMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function isLenisAnimating(instance) {
  return Boolean(
    instance &&
      !instance.isStopped &&
      (instance.animate?.isRunning || instance.isScrolling === "smooth")
  );
}

/**
 * On-demand rAF driver for Lenis (`autoRaf: false`).
 * Runs `requestAnimationFrame` ONLY while wheel/touch inertia or `scrollTo()`
 * is actively animating, then pauses completely at 0 FPS when idle so high-refresh
 * displays (e.g. 144/165Hz) do not wake the main thread/GPU every frame.
 */
function attachOnDemandRaf(instance) {
  let rafId = null;
  let isFreshWake = true;
  let detached = false;

  const cancel = () => {
    if (rafId !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(rafId);
    }
    rafId = null;
    isFreshWake = true;
  };

  const tick = (now) => {
    rafId = null;
    if (detached || !instance || instance.isStopped) {
      isFreshWake = true;
      return;
    }
    if (isFreshWake) {
      // Reset stale timestamp so resuming after idle never produces a giant deltaTime jump
      if ("time" in instance) {
        instance.time = 0;
      }
      isFreshWake = false;
    }
    if (typeof instance.raf === "function") {
      instance.raf(now);
    }
    if (!detached && isLenisAnimating(instance) && typeof requestAnimationFrame === "function") {
      rafId = requestAnimationFrame(tick);
    } else {
      isFreshWake = true;
    }
  };

  const wake = () => {
    if (detached || rafId !== null || typeof requestAnimationFrame !== "function") return;
    isFreshWake = true;
    rafId = requestAnimationFrame(tick);
  };

  const offVirtualScroll =
    typeof instance?.on === "function" ? instance.on("virtual-scroll", wake) : null;

  const detach = () => {
    detached = true;
    cancel();
    if (typeof offVirtualScroll === "function") {
      offVirtualScroll();
    } else if (typeof instance?.off === "function") {
      instance.off("virtual-scroll", wake);
    }
  };

  return { wake, cancel, detach };
}

export function useSmoothScroll(containerRef, options = {}) {
  const lenis = shallowRef(null);
  let rafController = null;
  let resizeObserver = null;
  let mutationObserver = null;

  function initLenis(el) {
    if (!el || typeof window === "undefined") return;
    destroy();
    if (prefersReducedMotion()) return;

    const mergedOptions = {
      wrapper: el,
      content: el,
      eventsTarget: el,
      autoRaf: false,
      smoothWheel: true,
      syncTouch: false, // Keep native touch gestures snappy & responsive on mobile
      duration: 1.0,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      ...options
    };

    try {
      const instance = new Lenis(mergedOptions);
      lenis.value = instance;
      if (!mergedOptions.autoRaf) {
        rafController = attachOnDemandRaf(instance);
      }

      // Monitor dimension changes on the container
      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(() => {
          instance.resize();
        });
        resizeObserver.observe(el);
      }

      // Monitor child mutations (e.g. items added/removed/filtered in stock grid)
      if (typeof MutationObserver !== "undefined") {
        mutationObserver = new MutationObserver(() => {
          instance.resize();
        });
        mutationObserver.observe(el, { childList: true, subtree: false });
      }

      // Initial dimension calculation after DOM render
      nextTick(() => {
        instance.resize();
      });
    } catch (err) {
      console.warn("[useSmoothScroll] Failed to initialize Lenis:", err);
    }
  }

  function destroy() {
    if (resizeObserver) {
      resizeObserver.disconnect();
      resizeObserver = null;
    }
    if (mutationObserver) {
      mutationObserver.disconnect();
      mutationObserver = null;
    }
    if (rafController) {
      rafController.detach();
      rafController = null;
    }
    if (lenis.value) {
      lenis.value.destroy();
      lenis.value = null;
    }
  }

  function resize() {
    lenis.value?.resize();
  }

  function start() {
    lenis.value?.start();
  }

  function stop() {
    rafController?.cancel();
    lenis.value?.stop();
  }

  function scrollTo(target, scrollOptions = {}) {
    if (lenis.value) {
      lenis.value.scrollTo(target, scrollOptions);
      rafController?.wake();
    } else if (containerRef && containerRef.value) {
      const el = containerRef.value;
      if (typeof target === "number") {
        el.scrollTo({ top: target, behavior: "smooth", ...scrollOptions });
      } else if (target instanceof HTMLElement) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  }

  if (containerRef) {
    watch(
      () => containerRef.value,
      (newEl) => {
        if (newEl) {
          initLenis(newEl);
        } else {
          destroy();
        }
      },
      { immediate: true }
    );
  }

  const currentInstance = getCurrentInstance();
  if (currentInstance) {
    onMounted(() => {
      if (containerRef && containerRef.value && !lenis.value) {
        initLenis(containerRef.value);
      }
    });

    onBeforeUnmount(() => {
      destroy();
    });
  }

  return {
    lenis,
    scrollTo,
    resize,
    start,
    stop,
    destroy
  };
}

/**
 * Custom Vue directive `v-smooth-scroll`
 * Usage: <div class="my-scroll-list" v-smooth-scroll>
 */
export const vSmoothScroll = {
  mounted(el, binding) {
    if (typeof window === "undefined" || !el || prefersReducedMotion()) return;
    const userOpts = binding.value || {};
    try {
      const mergedOptions = {
        wrapper: el,
        content: el,
        eventsTarget: el,
        autoRaf: false,
        smoothWheel: true,
        syncTouch: false,
        duration: 1.0,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        ...userOpts
      };
      const lenis = new Lenis(mergedOptions);
      el.__lenis__ = lenis;
      if (!mergedOptions.autoRaf) {
        el.__lenis_raf__ = attachOnDemandRaf(lenis);
      }

      if (typeof ResizeObserver !== "undefined") {
        const ro = new ResizeObserver(() => lenis.resize());
        ro.observe(el);
        el.__lenis_ro__ = ro;
      }
    } catch (e) {
      console.warn("[vSmoothScroll] Failed to bind Lenis:", e);
    }
  },
  unmounted(el) {
    if (el.__lenis_ro__) {
      el.__lenis_ro__.disconnect();
      delete el.__lenis_ro__;
    }
    if (el.__lenis_raf__) {
      el.__lenis_raf__.detach();
      delete el.__lenis_raf__;
    }
    if (el.__lenis__) {
      el.__lenis__.destroy();
      delete el.__lenis__;
    }
  }
};
