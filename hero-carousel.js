(() => {
  const carousel = document.getElementById("hero-carousel");
  const image = document.getElementById("hero-carousel-image");
  if (!carousel || !image) return;

  const slides = [
    { src: "assets/images/hero-gallery/01-flower-arrangement.jpg", alt: "ภาพใกล้ช่อดอกไม้แดงและชมพูจาก LoVe Gift" },
    { src: "assets/images/hero-gallery/02-red-rose-bouquet.jpg", alt: "ช่อกุหลาบแดงห่อกระดาษชมพู ราคา 450 บาท" },
    { src: "assets/images/hero-gallery/03-student-sunflower-bouquet.jpg", alt: "ช่อทานตะวันและเดซี่สีเหลือง ราคานักศึกษา" },
    { src: "assets/images/hero-gallery/04-sunflower-gift.jpg", alt: "ช่อทานตะวันและเดซี่ห่อกระดาษสีขาว" },
    { src: "assets/images/hero-gallery/05-pink-yellow-bouquets.jpg", alt: "ตัวอย่างช่อดอกไม้หลายสีจาก LoVe Gift" },
    { src: "assets/images/hero-gallery/06-heart-flower-gift.jpg", alt: "ช่อดอกไม้เดี่ยวโทนชมพู ผูกโบว์ประดับหัวใจ" },
    { src: "assets/images/hero-gallery/07-sunflower-wrap.jpg", alt: "ช่อเยอบีร่าสีส้มในกระดาษห่อสีแดง" },
    { src: "assets/images/hero-gallery/08-lavender-bouquet.jpg", alt: "ช่อลาเวนเดอร์โทนเหลืองและม่วง" },
    { src: "assets/images/hero-gallery/09-shop-bouquet-display.jpg", alt: "ตัวอย่างช่อดอกไม้ที่จัดแสดงในร้าน" },
    { src: "assets/images/hero-gallery/10-lighted-bouquet.jpg", alt: "ช่อดอกไม้ตกแต่งด้วยไฟ LED" },
    { src: "assets/images/hero-gallery/11-gift-wrap-detail.jpg", alt: "รายละเอียดการห่อและจัดช่อของขวัญ" }
  ];

  const dots = [...carousel.querySelectorAll("[data-carousel-index]")];
  const count = document.getElementById("hero-carousel-count");
  const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  const intervalMs = 5000;
  let currentIndex = Number(carousel.dataset.initialIndex) || 0;
  let timerId = 0;
  let transitionId = 0;
  let pendingLoad = null;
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
      showSlide(currentIndex + 1);
    }, intervalMs);
  }

  function preload(index) {
    const targetIndex = wrapIndex(index);
    if (pendingLoad?.index === targetIndex) return pendingLoad.promise;

    const probe = new Image();
    probe.decoding = "async";
    const promise = new Promise((resolve, reject) => {
      probe.onload = () => resolve(probe);
      probe.onerror = () => reject(new Error(`โหลดภาพ carousel ไม่สำเร็จ: ${slides[targetIndex].src}`));
    });
    pendingLoad = { index: targetIndex, promise };
    probe.src = slides[targetIndex].src;
    return promise;
  }

  async function showSlide(index) {
    const targetIndex = wrapIndex(index);
    if (targetIndex === currentIndex) {
      scheduleAutoplay();
      return;
    }

    const previousIndex = currentIndex;
    currentIndex = targetIndex;
    updateControls();
    carousel.setAttribute("aria-busy", "true");
    const requestId = ++transitionId;

    try {
      await preload(targetIndex);
      if (requestId !== transitionId) return;

      image.classList.add("is-fading");
      window.setTimeout(() => {
        if (requestId !== transitionId) return;
        image.src = slides[targetIndex].src;
        image.alt = slides[targetIndex].alt;
        image.dataset.currentIndex = String(targetIndex);
        window.requestAnimationFrame(() => image.classList.remove("is-fading"));
        carousel.setAttribute("aria-busy", "false");
        pendingLoad = null;
        preload(targetIndex + 1).catch(() => {});
        scheduleAutoplay();
      }, 120);
    } catch (error) {
      if (requestId !== transitionId) return;
      currentIndex = previousIndex;
      updateControls();
      carousel.setAttribute("aria-busy", "false");
      console.warn("[LoVe Gift] Hero carousel image could not be loaded.", error);
      scheduleAutoplay();
    }
  }

  carousel.querySelector("[data-carousel-prev]")?.addEventListener("click", () => showSlide(currentIndex - 1));
  carousel.querySelector("[data-carousel-next]")?.addEventListener("click", () => showSlide(currentIndex + 1));
  dots.forEach((dot) => {
    dot.addEventListener("click", () => showSlide(Number(dot.dataset.carouselIndex)));
  });

  carousel.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      showSlide(currentIndex - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      showSlide(currentIndex + 1);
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
    showSlide(currentIndex + (delta < 0 ? 1 : -1));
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
