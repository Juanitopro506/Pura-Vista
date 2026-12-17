import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://plhyellohcfsnzuaffsl.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_781uyff2V8XbQbVX-3SN_Q_0pMB6KFY";
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const container = document.getElementById("business-ads");

function safeWhatsAppLink(value) {
  const digits = String(value || "").replace(/\D/g, "");
  return digits.length >= 8 ? `https://wa.me/${digits}` : "";
}

function renderAd(ad) {
  const article = document.createElement("article");
  article.className = "business-ad-card";

  if (ad.imagen_url) {
    const img = document.createElement("img");
    img.className = "business-ad-image";
    img.src = ad.imagen_url;
    img.alt = `Imagen de ${ad.nombre || "negocio"}`;
    img.loading = "lazy";
    img.onerror = () => img.remove();
    article.appendChild(img);
  }

  const body = document.createElement("div");
  body.className = "business-ad-body";

  if (ad.categoria) {
    const category = document.createElement("span");
    category.className = "business-ad-category";
    category.textContent = ad.categoria;
    body.appendChild(category);
  }

  const title = document.createElement("h4");
  title.textContent = ad.nombre || "Negocio";
  body.appendChild(title);

  if (ad.descripcion) {
    const description = document.createElement("p");
    description.textContent = ad.descripcion;
    body.appendChild(description);
  }

  const whatsapp = safeWhatsAppLink(ad.whatsapp);
  if (whatsapp) {
    const link = document.createElement("a");
    link.className = "btn business-ad-button";
    link.href = whatsapp;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = "Contactar por WhatsApp";
    body.appendChild(link);
  }

  article.appendChild(body);
  return article;
}

async function loadAds() {
  if (!container) return;

  const { data, error } = await supabase
    .from("anuncios")
    .select("id,nombre,descripcion,imagen_url,whatsapp,categoria")
    .eq("publicado", true)
    .order("created_at", { ascending: false });

  container.replaceChildren();

  if (error) {
    const message = document.createElement("p");
    message.className = "ads-loading";
    message.textContent = "En este momento no se pudieron cargar los anuncios.";
    container.appendChild(message);
    console.error("No se pudieron cargar los anuncios:", error.message);
    return;
  }

  if (!data || data.length === 0) {
    const message = document.createElement("p");
    message.className = "ads-loading";
    message.textContent = "Próximamente encontrarás aquí negocios que anuncian con Pura Vista.";
    container.appendChild(message);
    return;
  }

  data.forEach((ad) => container.appendChild(renderAd(ad)));
}

loadAds();
