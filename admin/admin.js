import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://plhyellohcfsnzuaffsl.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_781uyff2V8XbQbVX-3SN_Q_0pMB6KFY";
const ADMIN_UID = "b1ef6d9d-2e36-4f80-a0f0-102aaed78c8a";
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const $ = (id) => document.getElementById(id);
const loginPanel = $("login-panel");
const appPanel = $("app-panel");
const loginMessage = $("login-message");
const formMessage = $("form-message");
let currentUser = null;

function message(element, text, type = "") {
  element.textContent = text;
  element.className = `status ${type}`.trim();
}

function setBusy(button, busy, busyText = "Guardando...") {
  if (!button.dataset.originalText) button.dataset.originalText = button.textContent;
  button.disabled = busy;
  button.textContent = busy ? busyText : button.dataset.originalText;
}

function showApp(user) {
  currentUser = user;
  const isAdmin = user && user.id === ADMIN_UID;
  loginPanel.classList.toggle("hidden", Boolean(isAdmin));
  appPanel.classList.toggle("hidden", !isAdmin);
  $("logout-btn").classList.toggle("hidden", !isAdmin);
  if (!isAdmin && user) {
    message(loginMessage, "Este usuario no tiene permiso para administrar anuncios.", "error");
  }
  if (isAdmin) loadAds();
}

async function checkSession() {
  const { data: { session } } = await supabase.auth.getSession();
  showApp(session?.user || null);
}

$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = event.submitter;
  setBusy(button, true, "Entrando...");
  message(loginMessage, "");
  const email = $("email").value.trim();
  const password = $("password").value;
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  setBusy(button, false);
  if (error) {
    message(loginMessage, "No se pudo iniciar sesión. Revisa el correo y la contraseña.", "error");
    return;
  }
  showApp(data.user);
});

$("logout-btn").addEventListener("click", async () => {
  await supabase.auth.signOut();
  showApp(null);
});

function resetForm() {
  $("ad-form").reset();
  $("ad-id").value = "";
  $("ad-published").checked = true;
  $("form-title").textContent = "Agregar un anuncio";
  $("save-btn").textContent = "Guardar anuncio";
  $("cancel-edit").classList.add("hidden");
  message(formMessage, "");
}

$("cancel-edit").addEventListener("click", resetForm);
$("refresh-btn").addEventListener("click", loadAds);

async function uploadImage(file) {
  if (!file) return null;
  const allowed = ["image/jpeg", "image/png", "image/webp"];
  if (!allowed.includes(file.type)) throw new Error("La imagen debe ser JPG, PNG o WebP.");
  if (file.size > 5 * 1024 * 1024) throw new Error("La imagen supera el límite de 5 MB.");
  const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
  const path = `${Date.now()}-${crypto.randomUUID()}.${extension}`;
  const { error } = await supabase.storage.from("anuncios").upload(path, file, {
    upsert: false,
    contentType: file.type,
    cacheControl: "3600"
  });
  if (error) throw error;
  const { data } = supabase.storage.from("anuncios").getPublicUrl(path);
  return data.publicUrl;
}

$("ad-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  if (!currentUser || currentUser.id !== ADMIN_UID) return;
  const button = $("save-btn");
  setBusy(button, true);
  message(formMessage, "");
  try {
    const id = $("ad-id").value;
    const file = $("ad-image").files[0];
    const uploadedUrl = await uploadImage(file);
    const record = {
      nombre: $("ad-name").value.trim(),
      descripcion: $("ad-description").value.trim() || null,
      categoria: $("ad-category").value.trim() || null,
      whatsapp: $("ad-whatsapp").value.trim().replace(/\D/g, "") || null,
      publicado: $("ad-published").checked,
      updated_at: new Date().toISOString()
    };
    if (uploadedUrl) record.imagen_url = uploadedUrl;

    let result;
    if (id) {
      result = await supabase.from("anuncios").update(record).eq("id", id);
    } else {
      result = await supabase.from("anuncios").insert(record);
    }
    if (result.error) throw result.error;
    resetForm();
    message(formMessage, "Anuncio guardado correctamente.", "success");
    await loadAds();
  } catch (error) {
    message(formMessage, error.message || "No se pudo guardar el anuncio.", "error");
  } finally {
    setBusy(button, false);
  }
});

function makeButton(text, handler, secondary = true) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = `button ${secondary ? "secondary" : ""}`.trim();
  button.textContent = text;
  button.addEventListener("click", handler);
  return button;
}

async function loadAds() {
  const list = $("ads-list");
  list.textContent = "Cargando anuncios...";
  const { data, error } = await supabase.from("anuncios")
    .select("*").order("created_at", { ascending: false });
  list.replaceChildren();
  if (error) {
    list.textContent = `No se pudieron cargar los anuncios: ${error.message}`;
    return;
  }
  if (!data?.length) {
    list.textContent = "Todavía no has agregado anuncios.";
    return;
  }

  for (const ad of data) {
    const row = document.createElement("article");
    row.className = "ad-row";
    if (ad.imagen_url) {
      const img = document.createElement("img");
      img.src = ad.imagen_url;
      img.alt = "";
      row.appendChild(img);
    } else {
      const placeholder = document.createElement("div");
      placeholder.textContent = "Sin foto";
      row.appendChild(placeholder);
    }

    const info = document.createElement("div");
    const title = document.createElement("h3");
    title.textContent = ad.nombre;
    const description = document.createElement("p");
    description.textContent = ad.descripcion || ad.categoria || "Sin descripción";
    const status = document.createElement("p");
    status.className = ad.publicado ? "published" : "unpublished";
    status.textContent = ad.publicado ? "Publicado" : "Oculto";
    info.append(title, description, status);
    row.appendChild(info);

    const actions = document.createElement("div");
    actions.className = "ad-actions";
    actions.appendChild(makeButton("Editar", () => editAd(ad)));
    actions.appendChild(makeButton(ad.publicado ? "Ocultar" : "Publicar", () => togglePublished(ad)));
    actions.appendChild(makeButton("Eliminar", () => deleteAd(ad), true));
    row.appendChild(actions);
    list.appendChild(row);
  }
}

function editAd(ad) {
  $("ad-id").value = ad.id;
  $("ad-name").value = ad.nombre || "";
  $("ad-description").value = ad.descripcion || "";
  $("ad-category").value = ad.categoria || "";
  $("ad-whatsapp").value = ad.whatsapp || "";
  $("ad-published").checked = Boolean(ad.publicado);
  $("ad-image").value = "";
  $("form-title").textContent = `Editar: ${ad.nombre}`;
  $("save-btn").textContent = "Guardar cambios";
  $("cancel-edit").classList.remove("hidden");
  message(formMessage, "Si no eliges una foto nueva, se conservará la actual.");
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function togglePublished(ad) {
  const { error } = await supabase.from("anuncios")
    .update({ publicado: !ad.publicado, updated_at: new Date().toISOString() })
    .eq("id", ad.id);
  if (error) alert(`No se pudo cambiar la publicación: ${error.message}`);
  else loadAds();
}

async function deleteAd(ad) {
  if (!confirm(`¿Seguro que quieres eliminar el anuncio de "${ad.nombre}"? Esta acción no se puede deshacer.`)) return;
  const { error } = await supabase.from("anuncios").delete().eq("id", ad.id);
  if (error) {
    alert(`No se pudo eliminar el anuncio: ${error.message}`);
    return;
  }
  loadAds();
}

supabase.auth.onAuthStateChange((_event, session) => {
  showApp(session?.user || null);
});

checkSession();
