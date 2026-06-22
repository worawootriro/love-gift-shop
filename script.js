const productLinks = document.querySelectorAll(".product-link");

productLinks.forEach((button) => {
  button.addEventListener("click", () => {
    const product = document.querySelector(`#${button.dataset.target}`);

    if (!product) return;

    document
      .querySelectorAll(".product-card.is-highlighted")
      .forEach((card) => card.classList.remove("is-highlighted"));

    product.classList.add("is-highlighted");
    product.scrollIntoView({ behavior: "smooth", block: "center" });

    window.setTimeout(() => {
      product.classList.remove("is-highlighted");
    }, 2400);
  });
});
