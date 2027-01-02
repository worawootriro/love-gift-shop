(() => {
  const carousel = document.getElementById("hero-carousel");
  const image = document.getElementById("hero-carousel-image");
  if (!carousel || !image) return;

  const slides = [
    { src: "assets/images/hero-gallery/02-red-rose-bouquet.webp", alt: "ช่อกุหลาบแดงห่อกระดาษชมพู ราคา 450 บาท" },
    { src: "assets/images/hero-gallery/03-student-sunflower-bouquet.webp", alt: "ช่อทานตะวันและเดซี่สีเหลือง ราคานักศึกษา" },
    { src: "assets/images/hero-gallery/04-sunflower-gift.webp", alt: "ช่อทานตะวันและเดซี่ห่อกระดาษสีขาว" },
    { src: "assets/images/hero-gallery/05-pink-yellow-bouquets.webp", alt: "ตัวอย่างช่อดอกไม้หลายสีจาก LoVe Gift" },
    { src: "assets/images/hero-gallery/06-heart-flower-gift.webp", alt: "ช่อดอกไม้เดี่ยวโทนชมพู ผูกโบว์ประดับหัวใจ" },
    { src: "assets/images/hero-gallery/07-sunflower-wrap.webp", alt: "ช่อเยอบีร่าสีส้มในกระดาษห่อสีแดง" },
    { src: "assets/images/hero-gallery/08-lavender-bouquet.webp", alt: "ช่อลาเวนเดอร์โทนเหลืองและม่วง" },
    { src: "assets/images/hero-gallery/09-shop-bouquet-display.webp", alt: "ตัวอย่างช่อดอกไม้ที่จัดแสดงในร้าน" },
    { src: "assets/images/hero-gallery/10-lighted-bouquet.webp", alt: "ช่อดอกไม้ตกแต่งด้วยไฟ LED" },
    { src: "assets/images/hero-gallery/11-gift-wrap-detail.webp", alt: "รายละเอียดการห่อและจัดช่อของขวัญ" }
  ];

  const dots = [...carousel.querySelectorAll("[data-carousel-index]")];
  const count = document.getElementById("hero-carousel-count");
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const intervalMs = 5000;
  const slideDurationMs = 460;
  let currentIndex = Number(carousel.dataset.initialIndex) || 0;
  let timerId = 0;
  let transitionId = 0;
  let pendingLoad = null;
  let activeCleanup = null;
  let mouseInside = false;
  let focusInside = false;
  let swipeStartX = null;

  const wrapIndex = (index) => (index + slides.length) % slides.length;
  const padIndex = (index) => String(index + 1).padStart(2, "0");

  function updateControls() {
    dots.forEach((dot, index) => {
      const active = index === currentIndex;
      dot.classList.toggle("is-active", active);
      dot.setAttribute("aria-pressed", String(active));
    });
    if (count) count.textContent = `${padIndex(currentIndex)} / ${String(slides.length).padStart(2, "0")}`;
    carousel.setAttribute("aria-label", `ภาพสินค้าจากร้าน LoVe Gift ภาพที่ ${currentIndex + 1} จาก ${slides.length}`);
  }

  function stopAutoplay() {
    if (timerId) window.clearTimeout(timerId);
    timerId = 0;
  }

  function canAutoplay() {
    return !motionQuery.matches && !mouseInside && !focusInside && !document.hidden;
  }

  function scheduleAutoplay() {
    stopAutoplay();
    if (!canAutoplay()) return;
    timerId = window.setTimeout(() => {
      timerId = 0;
      showSlide(currentIndex + 1, 1);
    }, intervalMs);
  }

  function preload(index) {
    const targetIndex = wrapIndex(index);
    if (pendingLoad?.index === targetIndex) return pendingLoad.promise;

    const probe = new Image();
    probe.decoding = "async";
    const promise = new Promise((resolve, reject) => {
      probe.onload = () => {
        if (typeof probe.decode === "function") {
          probe.decode().catch(() => {}).then(() => resolve(probe));
        } else {
          resolve(probe);
        }
      };
      probe.onerror = () => reject(new Error(`โหลดภาพ carousel ไม่สำเร็จ: ${slides[targetIndex].src}`));
    });
    pendingLoad = { index: targetIndex, promise };
    probe.src = slides[targetIndex].src;
    return promise;
  }

  function finishActiveSlide() {
    if (activeCleanup) {
      const cleanup = activeCleanup;
      activeCleanup = null;
      cleanup();
    }
    const frame = image.parentNode;
    if (frame) {
      frame.querySelectorAll(".hero-image-outgoing").forEach((node) => node.remove());
    }
    image.classList.remove("is-sliding", "is-preparing");
    image.style.transform = "";
  }

  async function showSlide(index, directionHint = 0) {
    const targetIndex = wrapIndex(index);
    if (targetIndex === currentIndex) {
      scheduleAutoplay();
      return;
    }

    const direction = directionHint !== 0
      ? (directionHint > 0 ? 1 : -1)
      : (targetIndex > currentIndex ? 1 : -1);
    const previousIndex = currentIndex;
    const previousSrc = image.currentSrc || image.src;
    currentIndex = targetIndex;
    updateControls();
    carousel.setAttribute("aria-busy", "true");
    const requestId = ++transitionId;

    try {
      await preload(targetIndex);
      if (requestId !== transitionId) return;

      finishActiveSlide();

      if (motionQuery.matches || !image.parentNode) {
        image.src = slides[targetIndex].src;
        image.alt = slides[targetIndex].alt;
        image.dataset.currentIndex = String(targetIndex);
        carousel.setAttribute("aria-busy", "false");
        pendingLoad = null;
        preload(targetIndex + 1).catch(() => {});
        scheduleAutoplay();
        return;
      }

      const outgoing = document.createElement("img");
      outgoing.className = "hero-image hero-image-outgoing is-preparing";
      outgoing.alt = "";
      outgoing.src = previousSrc;
      outgoing.setAttribute("aria-hidden", "true");
      outgoing.dataset.slideDirection = direction > 0 ? "next" : "prev";
      outgoing.style.transform = "translate3d(0, 0, 0)";

      image.classList.add("is-preparing");
      image.style.transform = direction > 0 ? "translate3d(100%, 0, 0)" : "translate3d(-100%, 0, 0)";
      image.src = slides[targetIndex].src;
      image.alt = slides[targetIndex].alt;
      image.dataset.currentIndex = String(targetIndex);
      image.parentNode.insertBefore(outgoing, image);

      void image.offsetWidth;

      outgoing.classList.remove("is-preparing");
      image.classList.remove("is-preparing");
      outgoing.classList.add("is-sliding");
      image.classList.add("is-sliding");
      outgoing.style.transform = direction > 0 ? "translate3d(-100%, 0, 0)" : "translate3d(100%, 0, 0)";
      image.style.transform = "translate3d(0, 0, 0)";

      let settled = false;
      let fallbackTimer = 0;

      const onTransitionEnd = (event) => {
        if (event.target === image && event.propertyName === "transform") {
          done(true);
        }
      };

      const done = (fromCompletion) => {
        if (settled) return;
        settled = true;
        image.removeEventListener("transitionend", onTransitionEnd);
        if (fallbackTimer) {
          window.clearTimeout(fallbackTimer);
          fallbackTimer = 0;
        }
        if (activeCleanup === cancel) activeCleanup = null;
        outgoing.remove();
        image.classList.remove("is-sliding", "is-preparing");
        image.style.transform = "";
        if (fromCompletion && requestId === transitionId) {
          carousel.setAttribute("aria-busy", "false");
          pendingLoad = null;
          preload(targetIndex + 1).catch(() => {});
          scheduleAutoplay();
        }
      };

      const cancel = () => done(false);
      activeCleanup = cancel;
      image.addEventListener("transitionend", onTransitionEnd);
      fallbackTimer = window.setTimeout(() => done(true), slideDurationMs + 100);
    } catch (error) {
      if (requestId !== transitionId) return;
      finishActiveSlide();
      currentIndex = previousIndex;
      updateControls();
      carousel.setAttribute("aria-busy", "false");
      console.warn("[LoVe Gift] Hero carousel image could not be loaded.", error);
      scheduleAutoplay();
    }
  }

  carousel.querySelector("[data-carousel-prev]")?.addEventListener("click", () => showSlide(currentIndex - 1, -1));
  carousel.querySelector("[data-carousel-next]")?.addEventListener("click", () => showSlide(currentIndex + 1, 1));
  dots.forEach((dot) => {
    dot.addEventListener("click", () => showSlide(Number(dot.dataset.carouselIndex), 0));
  });

  carousel.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showSlide(currentIndex - 1, -1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showSlide(currentIndex + 1, 1);
    }
  });

  carousel.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse") return;
    mouseInside = true;
    stopAutoplay();
  });
  carousel.addEventListener("pointerleave", (event) => {
    if (event.pointerType !== "mouse") return;
    mouseInside = false;
    scheduleAutoplay();
  });
  carousel.addEventListener("focusin", () => {
    focusInside = true;
    stopAutoplay();
  });
  carousel.addEventListener("focusout", (event) => {
    if (carousel.contains(event.relatedTarget)) return;
    focusInside = false;
    scheduleAutoplay();
  });

  carousel.addEventListener("pointerdown", (event) => {
    if (event.pointerType === "touch") swipeStartX = event.clientX;
  });
  carousel.addEventListener("pointerup", (event) => {
    if (swipeStartX === null) return;
    const delta = event.clientX - swipeStartX;
    swipeStartX = null;
    if (Math.abs(delta) < 48) return;
    showSlide(currentIndex + (delta < 0 ? 1 : -1), delta < 0 ? 1 : -1);
  });
  carousel.addEventListener("pointercancel", () => { swipeStartX = null; });

  document.addEventListener("visibilitychange", scheduleAutoplay);
  motionQuery.addEventListener?.("change", scheduleAutoplay);

  currentIndex = wrapIndex(currentIndex);
  updateControls();
  carousel.setAttribute("aria-busy", "false");
  preload(currentIndex + 1).catch(() => {});
  scheduleAutoplay();
})();
