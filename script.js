// Cambia este número por tu WhatsApp (código de país + número, sin + ni espacios)
const WHATSAPP = "50660066422";

// Año automático en el pie de página
document.getElementById("year").textContent = new Date().getFullYear();

// Botón flotante de WhatsApp
const waFloat = document.getElementById("wa-float");
waFloat.href = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent("Hola, vi tu página y quiero más información.")}`;

// Menú en celular
const menuBtn = document.querySelector(".menu-btn");
const nav = document.getElementById("nav");

menuBtn.addEventListener("click", () => {
  const abierto = nav.classList.toggle("open");
  menuBtn.setAttribute("aria-expanded", abierto);
});

nav.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    nav.classList.remove("open");
    menuBtn.setAttribute("aria-expanded", "false");
  });
});

// Los botones de precios eligen el servicio en el formulario
document.querySelectorAll("[data-servicio]").forEach((boton) => {
  boton.addEventListener("click", () => {
    document.getElementById("servicio").value = boton.dataset.servicio;
  });
});

// Formulario: arma el mensaje con nombre y teléfono, y abre WhatsApp
document.getElementById("contact-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const datos = new FormData(e.target);
  const texto =
    `Hola, soy ${datos.get("nombre")}. ` +
    `Necesito: ${datos.get("servicio")}. ` +
    `${datos.get("mensaje")} ` +
    `Mi teléfono para contactarme: ${datos.get("telefono")}.`;
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`, "_blank");
});

// Si una imagen de "Trabajos" no existe todavía, se muestra un recuadro en su lugar
document.querySelectorAll(".frame img").forEach((img) => {
  const marcar = () => img.closest(".frame").classList.add("sin-imagen");
  img.addEventListener("error", marcar);
});

