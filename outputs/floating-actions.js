(() => {
  const backToTop = document.querySelector(".floating-top-button");
  if (!backToTop) return;

  const updateBackToTop = () => {
    backToTop.classList.toggle("is-visible", window.scrollY >= window.innerHeight);
  };

  updateBackToTop();
  window.addEventListener("scroll", updateBackToTop, { passive: true });
  window.addEventListener("resize", updateBackToTop, { passive: true });
})();
