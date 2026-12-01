const SESSION_STORAGE_KEY = "urbanStyleSession";

const PRODUCT_IMAGES = {
  "playera basica": "/src/assets/images/playera_basica_negra_1795624466247.jpg",
  "pantalon de mezclilla": "/src/assets/images/pantalon_mezclilla_azul_1795624465884.jpg",
  sudadera: "/src/assets/images/sudadera_gris_urbana_1795624467587.jpg",
  "vestido casual": "/src/assets/images/vestido_casual_rojo_1795624467027.jpg",
};

const state = {
  session: null,
  activeView: "catalogo",
  productos: [],
  reporte: { ventas: 0, prendas_vendidas: 0, ingresos: 0, ganancias: 0 },
  archivos: [],
  activeFileName: "Catalogo.txt",
  activeFileContent: "",
  catalogSearch: "",
  catalogFilter: "todos",
  selectedProduct: null,
};

function formatCurrency(value) {
  const num = Number(value) || 0;
  return `$${num.toLocaleString("es-MX", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getTodayFormatted() {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, "0");
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const yyyy = now.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

function showToast(message, type = "success") {
  const container = document.getElementById("toast-container");
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;

  const text = document.createElement("span");
  text.textContent = message;

  const closeBtn = document.createElement("button");
  closeBtn.type = "button";
  closeBtn.className = "toast-close";
  closeBtn.setAttribute("aria-label", "Cerrar notificación");
  closeBtn.textContent = "×";
  closeBtn.addEventListener("click", () => toast.remove());

  toast.append(text, closeBtn);
  container.appendChild(toast);

  window.setTimeout(() => {
    if (toast.isConnected) {
      toast.remove();
    }
  }, 4200);
}

const LOCAL_STORE_KEY = "urbanStyleLocalStore_v1";

function createInitialLocalStore() {
  const initialProductos = [
    "Playera basica",
    "Pantalon de mezclilla",
    "Sudadera",
    "Vestido casual",
  ];
  const initialPrecios = [180, 450, 380, 520];
  const initialCostos = [90, 250, 210, 300];
  const initialTallas = ["M", "28", "L", "M"];
  const initialColores = ["Negro", "Azul", "Gris", "Rojo"];
  const initialStock = [10, 5, 8, 4];

  let inventarioTxt = "";
  for (let i = 0; i < initialProductos.length; i++) {
    inventarioTxt += `${initialProductos[i]} - Talla: ${initialTallas[i]} - Color: ${initialColores[i]} - Precio: $${initialPrecios[i]} - Stock: ${initialStock[i]}\n`;
  }

  return {
    productos: initialProductos,
    precios: initialPrecios,
    costos: initialCostos,
    tallas: initialTallas,
    colores: initialColores,
    stock: initialStock,
    ventas: 0,
    ingresos: 0,
    ganancias: 0,
    prendas_vendidas: 0,
    archivos: ["Catalogo.txt", "Inventario.txt", "Ventas.txt", "Reporte.txt"],
    contenidos: {
      "Catalogo.txt": "Archivo de Urban Style\n",
      "Inventario.txt": inventarioTxt,
      "Ventas.txt": "Archivo de Urban Style\n",
      "Reporte.txt": "Archivo de Urban Style\n",
    },
  };
}

function getLocalStore() {
  try {
    const raw = localStorage.getItem(LOCAL_STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.productos) && parsed.contenidos) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted local storage and recreate
  }
  const fresh = createInitialLocalStore();
  saveLocalStore(fresh);
  return fresh;
}

function saveLocalStore(store) {
  try {
    localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

function parseFechaDDMMYYYY(fechaStr) {
  if (typeof fechaStr !== "string") return null;
  const partes = fechaStr.trim().split("/");
  if (partes.length !== 3) return null;
  if (!/^\d+$/.test(partes[0]) || !/^\d+$/.test(partes[1]) || !/^\d+$/.test(partes[2])) {
    return null;
  }
  const dia = Number(partes[0]);
  const mes = Number(partes[1]);
  const anio = Number(partes[2]);
  if (dia < 1 || dia > 31 || mes < 1 || mes > 12 || anio <= 0) return null;
  const dateObj = new Date(anio, mes - 1, dia);
  if (
    dateObj.getFullYear() !== anio ||
    dateObj.getMonth() !== mes - 1 ||
    dateObj.getDate() !== dia
  ) {
    return null;
  }
  return [dia, mes, anio];
}

function formatTuple(tupla) {
  return `(${tupla[0]}, ${tupla[1]}, ${tupla[2]})`;
}

function roundTwo(val) {
  return Math.round(val * 100) / 100;
}

function serializeLocalProduct(store, i) {
  const qty = store.stock[i];
  return {
    id: i + 1,
    nombre: store.productos[i],
    talla: store.tallas[i],
    color: store.colores[i],
    precio: store.precios[i],
    costo: store.costos[i],
    stock: qty,
    estado: qty <= 3 ? "Pocas existencias" : "Disponible",
  };
}

function updateLocalInventarioTxt(store) {
  let texto = "";
  for (let i = 0; i < store.productos.length; i++) {
    texto += `${store.productos[i]} - Talla: ${store.tallas[i]} - Color: ${store.colores[i]} - Precio: $${store.precios[i]} - Stock: ${store.stock[i]}\n`;
  }
  store.contenidos["Inventario.txt"] = texto;
}

function updateLocalReporteTxt(store, tupla) {
  store.contenidos["Reporte.txt"] =
    `REPORTE DE URBAN STYLE\n` +
    `Fecha: ${formatTuple(tupla)}\n` +
    `Ventas realizadas: ${store.ventas}\n` +
    `Prendas vendidas: ${store.prendas_vendidas}\n` +
    `Ingresos: $${store.ingresos}\n` +
    `Ganancias: $${store.ganancias}\n`;
}

function normalizeLocalFilename(rawName) {
  if (typeof rawName !== "string") return null;
  let clean = rawName.trim();
  if (!clean || clean.includes("/") || clean.includes("\\") || clean.includes("..")) {
    return null;
  }
  if (!clean.toLowerCase().endsWith(".txt")) {
    clean += ".txt";
  }
  if (!/^[A-Za-z0-9 _.-]+\.txt$/.test(clean)) return null;
  return clean;
}

function localBackendRequest(url, options = {}) {
  const method = (options.method || "GET").toUpperCase();
  const body = options.body ? JSON.parse(options.body) : {};
  const store = getLocalStore();

  if (url === "/api/sesion" && method === "POST") {
    const usuario = String(body.usuario || "").trim();
    const fechaStr = String(body.fecha || "").trim();
    if (!usuario) {
      throw new Error("Ingresa tu nombre o apodo.");
    }
    const tupla = parseFechaDDMMYYYY(fechaStr);
    if (!tupla) {
      throw new Error("La fecha no es válida. Usa el formato DD/MM/AAAA.");
    }
    const [d, m, a] = tupla;
    return {
      ok: true,
      usuario,
      fecha: `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${String(a).padStart(4, "0")}`,
      fecha_tupla: tupla,
      mensaje: `Bienvenida ${usuario} al sistema de Urban Style`,
    };
  }

  if (url === "/api/productos" && method === "GET") {
    return {
      ok: true,
      productos: store.productos.map((_, i) => serializeLocalProduct(store, i)),
    };
  }

  if (url === "/api/productos" && method === "POST") {
    const nombre = String(body.nombre || "").trim();
    const talla = String(body.talla || "").trim();
    const color = String(body.color || "").trim();
    const precio = Number(body.precio);
    const costo = Number(body.costo);
    const cantidad = Number(body.cantidad);

    if (!nombre || !talla || !color) {
      throw new Error("Nombre, talla y color son obligatorios.");
    }
    if (
      !Number.isFinite(precio) ||
      precio <= 0 ||
      !Number.isFinite(costo) ||
      costo < 0 ||
      !Number.isInteger(cantidad) ||
      cantidad < 0
    ) {
      throw new Error(
        "Los datos numéricos son incorrectos (precio > 0, costo >= 0, existencias >= 0)."
      );
    }

    store.productos.push(nombre);
    store.tallas.push(talla);
    store.colores.push(color);
    store.precios.push(roundTwo(precio));
    store.costos.push(roundTwo(costo));
    store.stock.push(cantidad);
    updateLocalInventarioTxt(store);
    saveLocalStore(store);

    return {
      ok: true,
      mensaje: "Producto agregado correctamente.",
      producto: serializeLocalProduct(store, store.productos.length - 1),
    };
  }

  const entradaMatch = url.match(/^\/api\/productos\/(\d+)\/entrada$/);
  if (entradaMatch && method === "POST") {
    const idProd = Number(entradaMatch[1]);
    if (idProd < 1 || idProd > store.productos.length) {
      throw new Error("ID de producto incorrecto.");
    }
    const cantidad = Number(body.cantidad);
    if (!Number.isInteger(cantidad) || cantidad <= 0) {
      throw new Error("La cantidad recibida debe ser mayor a 0.");
    }
    const pos = idProd - 1;
    store.stock[pos] += cantidad;
    updateLocalInventarioTxt(store);
    saveLocalStore(store);

    return {
      ok: true,
      mensaje: `Mercancía registrada. Nuevo stock: ${store.stock[pos]}.`,
      producto: serializeLocalProduct(store, pos),
    };
  }

  if (url === "/api/ventas" && method === "POST") {
    const idProd = Number(body.id_producto);
    const cantidad = Number(body.cantidad);
    if (!Number.isInteger(idProd) || idProd < 1 || idProd > store.productos.length) {
      throw new Error("ID incorrecto.");
    }
    const pos = idProd - 1;
    if (!Number.isInteger(cantidad) || cantidad <= 0 || cantidad > store.stock[pos]) {
      throw new Error("Cantidad no disponible en stock.");
    }
    const tupla =
      parseFechaDDMMYYYY(String(body.fecha || "")) ||
      parseFechaDDMMYYYY(getTodayFormatted());
    if (!tupla) {
      throw new Error("La fecha de sesión no es válida (DD/MM/AAAA).");
    }

    const subtotal = roundTwo(store.precios[pos] * cantidad);
    const descuento = subtotal >= 800 ? roundTwo(subtotal * 0.1) : 0;
    const total = roundTwo(subtotal - descuento);
    const ganancia = roundTwo(total - store.costos[pos] * cantidad);

    store.stock[pos] -= cantidad;
    store.ventas += 1;
    store.ingresos = roundTwo(store.ingresos + total);
    store.ganancias = roundTwo(store.ganancias + ganancia);
    store.prendas_vendidas += cantidad;

    store.contenidos["Ventas.txt"] =
      (store.contenidos["Ventas.txt"] || "Archivo de Urban Style\n") +
      `\nFecha: ${formatTuple(tupla)}\nProducto: ${store.productos[pos]}\nCantidad: ${cantidad}\nTotal: $${total}\n`;

    updateLocalInventarioTxt(store);
    updateLocalReporteTxt(store, tupla);
    saveLocalStore(store);

    return {
      ok: true,
      mensaje: "Venta registrada correctamente.",
      venta: {
        id_producto: idProd,
        producto: store.productos[pos],
        cantidad,
        precio_unitario: store.precios[pos],
        subtotal,
        descuento,
        descuento_aplicado: subtotal >= 800,
        total,
        ganancia,
        fecha_tupla: tupla,
      },
      producto: serializeLocalProduct(store, pos),
      reporte: {
        ventas: store.ventas,
        prendas_vendidas: store.prendas_vendidas,
        ingresos: store.ingresos,
        ganancias: store.ganancias,
      },
    };
  }

  if (url === "/api/reporte" && method === "GET") {
    return {
      ok: true,
      ventas: store.ventas,
      prendas_vendidas: store.prendas_vendidas,
      ingresos: store.ingresos,
      ganancias: store.ganancias,
    };
  }

  if (url === "/api/archivos" && method === "GET") {
    return { ok: true, archivos: store.archivos };
  }

  if (url === "/api/archivos" && method === "POST") {
    const limpio = normalizeLocalFilename(body.nombre);
    if (!limpio) {
      throw new Error("Nombre de archivo inválido.");
    }
    const informacion = String(body.informacion || "").trim();
    if (!informacion) {
      throw new Error("Escribe la información inicial del archivo.");
    }
    if (store.archivos.includes(limpio)) {
      throw new Error("Ese archivo ya existe, intenta con otro nombre.");
    }
    const tupla =
      parseFechaDDMMYYYY(String(body.fecha || "")) ||
      parseFechaDDMMYYYY(getTodayFormatted());
    const usuario = String(body.usuario || "").trim();

    let contenido = "Archivo creado en Urban Style\n";
    if (usuario) {
      contenido += `Usuario: ${usuario}\n`;
    }
    contenido += `Fecha: ${formatTuple(tupla)}\n${informacion}`;

    store.archivos.push(limpio);
    store.contenidos[limpio] = contenido;
    saveLocalStore(store);

    return {
      ok: true,
      mensaje: "Archivo creado correctamente.",
      nombre: limpio,
      contenido,
    };
  }

  const archivoMatch = url.match(/^\/api\/archivos\/(.+)$/);
  if (archivoMatch) {
    const rawName = decodeURIComponent(archivoMatch[1]);
    const limpio = normalizeLocalFilename(rawName);
    if (!limpio) {
      throw new Error("Nombre de archivo inválido.");
    }
    if (!Object.prototype.hasOwnProperty.call(store.contenidos, limpio)) {
      throw new Error("No se encontró el archivo. Revisa que el nombre esté bien escrito.");
    }
    if (method === "GET") {
      return {
        ok: true,
        nombre: limpio,
        contenido: store.contenidos[limpio],
      };
    }
    if (method === "PUT") {
      const informacion = String(body.informacion || "").trim();
      if (!informacion) {
        throw new Error("Escribe la información que deseas agregar.");
      }
      const tupla =
        parseFechaDDMMYYYY(String(body.fecha || "")) ||
        parseFechaDDMMYYYY(getTodayFormatted());
      store.contenidos[limpio] += `\nFecha: ${formatTuple(tupla)}\n${informacion}\n`;
      saveLocalStore(store);
      return {
        ok: true,
        mensaje: "Información guardada correctamente.",
        nombre: limpio,
        contenido: store.contenidos[limpio],
      };
    }
  }

  throw new Error("Operación no soportada.");
}

async function apiRequest(url, options = {}) {
  const config = {
    headers: { "Content-Type": "application/json" },
    ...options,
  };

  let response;
  try {
    response = await fetch(url, config);
  } catch {
    return localBackendRequest(url, options);
  }

  const contentType = (response.headers.get("content-type") || "").toLowerCase();
  if (!contentType.includes("application/json")) {
    return localBackendRequest(url, options);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    return localBackendRequest(url, options);
  }

  if (!data || typeof data.ok !== "boolean") {
    return localBackendRequest(url, options);
  }

  if (!response.ok || data.ok === false) {
    throw new Error(data.error || "No se pudo completar la operación.");
  }
  return data;
}

function loadSavedSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && parsed.usuario && parsed.fecha) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

function saveSession(sessionData) {
  state.session = sessionData;
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(sessionData));
  } catch {
    // ignore storage restriction
  }
}

function clearSession() {
  state.session = null;
  try {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore storage restriction
  }
}

function updateAuthUI() {
  const loginScreen = document.getElementById("login-screen");
  const appShell = document.getElementById("app-shell");
  const summary = document.getElementById("session-summary");

  if (state.session) {
    loginScreen.hidden = true;
    appShell.hidden = false;
    summary.textContent = `${state.session.usuario} · ${state.session.fecha}`;
  } else {
    appShell.hidden = true;
    loginScreen.hidden = false;
    const fechaInput = document.getElementById("login-fecha");
    if (!fechaInput.value) {
      fechaInput.value = getTodayFormatted();
    }
  }
}

function switchView(viewName) {
  state.activeView = viewName;

  document.querySelectorAll(".nav-link").forEach((btn) => {
    btn.classList.toggle("is-active", btn.dataset.view === viewName);
  });

  document.querySelectorAll(".spa-view").forEach((section) => {
    section.hidden = section.id !== `view-${viewName}`;
  });

  if (viewName === "reporte") {
    refreshReportView();
  } else if (viewName === "archivos") {
    refreshFilesList(state.activeFileName);
  }
}

function createProductFallback(nombre) {
  const fallback = document.createElement("div");
  fallback.className = "product-media-fallback";

  const svgNS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(svgNS, "svg");
  svg.setAttribute("width", "36");
  svg.setAttribute("height", "36");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.75");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");

  const path = document.createElementNS(svgNS, "path");
  path.setAttribute(
    "d",
    "M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"
  );
  svg.appendChild(path);

  const label = document.createElement("span");
  label.textContent = nombre;

  fallback.append(svg, label);
  return fallback;
}

function renderCatalog() {
  const grid = document.getElementById("catalog-grid");
  grid.replaceChildren();

  const query = state.catalogSearch.trim().toLowerCase();
  const filtered = state.productos.filter((prod) => {
    const matchesSearch =
      !query ||
      prod.nombre.toLowerCase().includes(query) ||
      prod.color.toLowerCase().includes(query) ||
      prod.talla.toLowerCase().includes(query);

    if (!matchesSearch) return false;
    if (state.catalogFilter === "disponible") return prod.stock > 3;
    if (state.catalogFilter === "pocas") return prod.stock <= 3;
    return true;
  });

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.textContent = "No hay prendas que coincidan con el filtro seleccionado.";
    grid.appendChild(empty);
    return;
  }

  filtered.forEach((prod) => {
    const card = document.createElement("article");
    card.className = "product-card";

    const media = document.createElement("div");
    media.className = "product-media";

    const imageKey = prod.nombre.trim().toLowerCase();
    const imgSrc = PRODUCT_IMAGES[imageKey];
    if (imgSrc) {
      const img = document.createElement("img");
      img.className = "product-img";
      img.src = imgSrc;
      img.alt = `${prod.nombre} color ${prod.color}`;
      img.referrerPolicy = "no-referrer";
      img.addEventListener("error", () => {
        media.replaceChildren(createProductFallback(prod.nombre));
      });
      media.appendChild(img);
    } else {
      media.appendChild(createProductFallback(prod.nombre));
    }

    const body = document.createElement("div");
    body.className = "product-body";

    const top = document.createElement("div");
    top.className = "product-top";

    const title = document.createElement("h2");
    title.className = "product-title";
    title.textContent = prod.nombre;

    const price = document.createElement("span");
    price.className = "product-price tabular-val";
    price.textContent = formatCurrency(prod.precio);

    top.append(title, price);

    const meta = document.createElement("div");
    meta.className = "product-meta";
    meta.textContent = `ID #${prod.id} · Talla ${prod.talla} · Color ${prod.color}`;

    const footer = document.createElement("div");
    footer.className = "product-footer";

    const stockWrap = document.createElement("div");
    const stockLabel = document.createElement("span");
    stockLabel.className = "stock-text tabular-val";
    stockLabel.textContent = `${prod.stock} disp.`;
    stockWrap.appendChild(stockLabel);

    if (prod.stock === 0) {
      const outBadge = document.createElement("span");
      outBadge.className = "badge-out-stock";
      outBadge.textContent = "Sin stock";
      stockWrap.appendChild(outBadge);
    } else if (prod.stock <= 3) {
      const lowBadge = document.createElement("span");
      lowBadge.className = "badge-low-stock";
      lowBadge.textContent = "Pocas existencias";
      stockWrap.appendChild(lowBadge);
    }

    const sellBtn = document.createElement("button");
    sellBtn.type = "button";
    sellBtn.className = "btn btn-accent btn-compact";
    sellBtn.textContent = "Registrar Venta";
    sellBtn.disabled = prod.stock <= 0;
    sellBtn.addEventListener("click", () => openSaleModal(prod));

    footer.append(stockWrap, sellBtn);
    body.append(top, meta, footer);
    card.append(media, body);
    grid.appendChild(card);
  });
}

function renderInventoryTable() {
  const tbody = document.getElementById("inventory-table-body");
  const countEl = document.getElementById("inventory-count");
  tbody.replaceChildren();
  countEl.textContent = `${state.productos.length} prendas registradas`;

  state.productos.forEach((prod) => {
    const tr = document.createElement("tr");

    const tdId = document.createElement("td");
    tdId.className = "mono-input";
    tdId.textContent = `#${prod.id}`;

    const tdNombre = document.createElement("td");
    tdNombre.textContent = prod.nombre;

    const tdTalla = document.createElement("td");
    tdTalla.textContent = prod.talla;

    const tdColor = document.createElement("td");
    tdColor.textContent = prod.color;

    const tdCosto = document.createElement("td");
    tdCosto.className = "num-col";
    tdCosto.textContent = formatCurrency(prod.costo);

    const tdPrecio = document.createElement("td");
    tdPrecio.className = "num-col";
    tdPrecio.textContent = formatCurrency(prod.precio);

    const tdStock = document.createElement("td");
    tdStock.className = "num-col";
    tdStock.textContent = String(prod.stock);

    const tdEstado = document.createElement("td");
    if (prod.stock === 0) {
      const span = document.createElement("span");
      span.className = "badge-out-stock";
      span.textContent = "Sin stock";
      tdEstado.appendChild(span);
    } else if (prod.stock <= 3) {
      const span = document.createElement("span");
      span.className = "badge-low-stock";
      span.textContent = "Pocas existencias";
      tdEstado.appendChild(span);
    } else {
      const span = document.createElement("span");
      span.className = "status-ok";
      span.textContent = "Disponible";
      tdEstado.appendChild(span);
    }

    const tdAction = document.createElement("td");
    const form = document.createElement("form");
    form.className = "inline-entry-form";

    const qtyInput = document.createElement("input");
    qtyInput.type = "number";
    qtyInput.min = "1";
    qtyInput.step = "1";
    qtyInput.placeholder = "+ Cant.";
    qtyInput.className = "entry-qty-input mono-input";
    qtyInput.setAttribute("aria-label", `Cantidad de entrada para ${prod.nombre}`);

    const addBtn = document.createElement("button");
    addBtn.type = "submit";
    addBtn.className = "btn btn-outline-lila btn-compact";
    addBtn.textContent = "Entrada";

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const cantidad = Number(qtyInput.value);
      if (!Number.isInteger(cantidad) || cantidad <= 0) {
        showToast("Ingresa una cantidad entera mayor a 0.", "error");
        return;
      }
      try {
        addBtn.disabled = true;
        const res = await apiRequest(`/api/productos/${prod.id}/entrada`, {
          method: "POST",
          body: JSON.stringify({ cantidad }),
        });
        qtyInput.value = "";
        await refreshProducts();
        showToast(res.mensaje, "success");
      } catch (err) {
        showToast(err.message, "error");
      } finally {
        addBtn.disabled = false;
      }
    });

    form.append(qtyInput, addBtn);
    tdAction.appendChild(form);
    tr.append(tdId, tdNombre, tdTalla, tdColor, tdCosto, tdPrecio, tdStock, tdEstado, tdAction);
    tbody.appendChild(tr);
  });
}

function renderReportKPIs() {
  document.getElementById("kpi-ventas").textContent = String(state.reporte.ventas);
  document.getElementById("kpi-prendas").textContent = String(state.reporte.prendas_vendidas);
  document.getElementById("kpi-ingresos").textContent = formatCurrency(state.reporte.ingresos);
  document.getElementById("kpi-ganancias").textContent = formatCurrency(state.reporte.ganancias);
}

async function refreshProducts() {
  const data = await apiRequest("/api/productos");
  state.productos = data.productos;
  renderCatalog();
  renderInventoryTable();
}

async function refreshReportView() {
  try {
    const [reportData, reporteTxt, ventasTxt] = await Promise.all([
      apiRequest("/api/reporte"),
      apiRequest("/api/archivos/Reporte.txt"),
      apiRequest("/api/archivos/Ventas.txt"),
    ]);
    state.reporte = reportData;
    renderReportKPIs();
    document.getElementById("reporte-txt-preview").textContent = reporteTxt.contenido;
    document.getElementById("ventas-txt-preview").textContent = ventasTxt.contenido;
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function refreshFilesList(selectName) {
  try {
    const data = await apiRequest("/api/archivos");
    state.archivos = data.archivos;
    const listEl = document.getElementById("files-list");
    listEl.replaceChildren();

    const targetName =
      selectName && state.archivos.includes(selectName)
        ? selectName
        : state.archivos[0] || "";

    state.archivos.forEach((nombre) => {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `file-item-btn ${nombre === targetName ? "is-active" : ""}`;
      btn.textContent = nombre;
      btn.addEventListener("click", () => loadFileContent(nombre));
      li.appendChild(btn);
      listEl.appendChild(li);
    });

    if (targetName) {
      await loadFileContent(targetName);
    }
  } catch (err) {
    showToast(err.message, "error");
  }
}

async function loadFileContent(nombre) {
  try {
    const data = await apiRequest(`/api/archivos/${encodeURIComponent(nombre)}`);
    state.activeFileName = data.nombre;
    state.activeFileContent = data.contenido;

    document.getElementById("active-file-name").textContent = data.nombre;
    document.getElementById("file-content-viewer").textContent = data.contenido;

    document.querySelectorAll(".file-item-btn").forEach((btn) => {
      btn.classList.toggle("is-active", btn.textContent === data.nombre);
    });
  } catch (err) {
    showToast(err.message, "error");
  }
}

function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function updateSaleBreakdown() {
  const prod = state.selectedProduct;
  if (!prod) return;

  const qtyInput = document.getElementById("sale-cantidad");
  const errorEl = document.getElementById("sale-error");
  const confirmBtn = document.getElementById("btn-confirm-sale");
  const banner = document.getElementById("sale-discount-banner");

  const cantidad = Number(qtyInput.value);
  const isValid = Number.isInteger(cantidad) && cantidad >= 1 && cantidad <= prod.stock;

  if (!isValid) {
    errorEl.textContent = `Ingresa una cantidad entera entre 1 y ${prod.stock}.`;
    errorEl.hidden = false;
    confirmBtn.disabled = true;
    document.getElementById("sale-subtotal").textContent = formatCurrency(0);
    document.getElementById("sale-descuento").textContent = formatCurrency(0);
    document.getElementById("sale-total").textContent = formatCurrency(0);
    banner.className = "discount-status";
    banner.textContent = "Descuento del 10% disponible en compras desde $800.00";
    return;
  }

  errorEl.hidden = true;
  confirmBtn.disabled = false;

  const subtotal = prod.precio * cantidad;
  const descuento = subtotal >= 800 ? subtotal * 0.1 : 0;
  const total = subtotal - descuento;

  document.getElementById("sale-subtotal").textContent = formatCurrency(subtotal);
  document.getElementById("sale-descuento").textContent = `-${formatCurrency(descuento)}`;
  document.getElementById("sale-total").textContent = formatCurrency(total);

  if (subtotal >= 800) {
    banner.className = "discount-status is-applied";
    banner.textContent = "Descuento del 10% aplicado automáticamente";
  } else {
    const restante = 800 - subtotal;
    banner.className = "discount-status";
    banner.textContent = `Faltan ${formatCurrency(restante)} para obtener 10% de descuento`;
  }
}

function openSaleModal(prod) {
  state.selectedProduct = prod;
  const modal = document.getElementById("sale-modal");
  const qtyInput = document.getElementById("sale-cantidad");

  document.getElementById("sale-modal-title").textContent = `Vender: ${prod.nombre}`;
  document.getElementById("sale-product-meta").textContent =
    `ID #${prod.id} · Talla ${prod.talla} · Color ${prod.color}`;
  document.getElementById("sale-unit-price").textContent = formatCurrency(prod.precio);
  document.getElementById("sale-stock-available").textContent = `${prod.stock} disponibles`;

  qtyInput.max = String(prod.stock);
  qtyInput.value = "1";
  modal.hidden = false;
  updateSaleBreakdown();
  qtyInput.focus();
}

function closeSaleModal() {
  state.selectedProduct = null;
  document.getElementById("sale-modal").hidden = true;
}

async function initializeDashboardData() {
  try {
    await Promise.all([refreshProducts(), refreshReportView(), refreshFilesList("Catalogo.txt")]);
  } catch (err) {
    showToast(err.message, "error");
  }
}

function bindEvents() {
  const loginForm = document.getElementById("login-form");
  const loginError = document.getElementById("login-error");

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginError.hidden = true;

    const usuario = document.getElementById("login-usuario").value.trim();
    const fecha = document.getElementById("login-fecha").value.trim();

    if (!usuario) {
      loginError.textContent = "Ingresa tu nombre o apodo.";
      loginError.hidden = false;
      return;
    }

    try {
      const data = await apiRequest("/api/sesion", {
        method: "POST",
        body: JSON.stringify({ usuario, fecha }),
      });
      saveSession({
        usuario: data.usuario,
        fecha: data.fecha,
        fecha_tupla: data.fecha_tupla,
      });
      updateAuthUI();
      showToast(data.mensaje, "success");
      await initializeDashboardData();
    } catch (err) {
      loginError.textContent = err.message;
      loginError.hidden = false;
    }
  });

  document.getElementById("btn-change-user").addEventListener("click", () => {
    clearSession();
    document.getElementById("login-usuario").value = "";
    document.getElementById("login-fecha").value = getTodayFormatted();
    document.getElementById("login-error").hidden = true;
    updateAuthUI();
    showToast("Sesión cerrada. Ingresa un nuevo usuario.", "warning");
  });

  document.querySelectorAll(".nav-link").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.view));
  });

  document.querySelector("[data-nav-home]").addEventListener("click", (event) => {
    event.preventDefault();
    switchView("catalogo");
  });

  document.getElementById("catalog-search").addEventListener("input", (event) => {
    state.catalogSearch = event.target.value;
    renderCatalog();
  });

  document.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.catalogFilter = btn.dataset.filter;
      document.querySelectorAll(".filter-btn").forEach((b) => {
        b.classList.toggle("is-active", b === btn);
      });
      renderCatalog();
    });
  });

  document.getElementById("form-add-product").addEventListener("submit", async (event) => {
    event.preventDefault();
    const nombre = document.getElementById("prod-nombre").value.trim();
    const talla = document.getElementById("prod-talla").value.trim();
    const color = document.getElementById("prod-color").value.trim();
    const precio = Number(document.getElementById("prod-precio").value);
    const costo = Number(document.getElementById("prod-costo").value);
    const cantidad = Number(document.getElementById("prod-cantidad").value);

    if (!nombre || !talla || !color) {
      showToast("Completa nombre, talla y color.", "error");
      return;
    }
    if (!Number.isFinite(precio) || precio <= 0 || !Number.isFinite(costo) || costo < 0) {
      showToast("Precio debe ser mayor a 0 y costo mayor o igual a 0.", "error");
      return;
    }
    if (!Number.isInteger(cantidad) || cantidad < 0) {
      showToast("Las existencias iniciales deben ser un entero >= 0.", "error");
      return;
    }

    try {
      const data = await apiRequest("/api/productos", {
        method: "POST",
        body: JSON.stringify({ nombre, talla, color, precio, costo, cantidad }),
      });
      event.target.reset();
      await refreshProducts();
      showToast(data.mensaje, "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  document.getElementById("qty-minus").addEventListener("click", () => {
    const input = document.getElementById("sale-cantidad");
    const current = Number(input.value) || 1;
    if (current > 1) {
      input.value = String(current - 1);
      updateSaleBreakdown();
    }
  });

  document.getElementById("qty-plus").addEventListener("click", () => {
    const input = document.getElementById("sale-cantidad");
    const max = state.selectedProduct ? state.selectedProduct.stock : 1;
    const current = Number(input.value) || 1;
    if (current < max) {
      input.value = String(current + 1);
      updateSaleBreakdown();
    }
  });

  document.getElementById("sale-cantidad").addEventListener("input", updateSaleBreakdown);
  document.getElementById("btn-close-modal").addEventListener("click", closeSaleModal);
  document.getElementById("btn-cancel-sale").addEventListener("click", closeSaleModal);

  document.getElementById("sale-modal").addEventListener("click", (event) => {
    if (event.target.id === "sale-modal") {
      closeSaleModal();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !document.getElementById("sale-modal").hidden) {
      closeSaleModal();
    }
  });

  document.getElementById("sale-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const prod = state.selectedProduct;
    if (!prod) return;

    const cantidad = Number(document.getElementById("sale-cantidad").value);
    if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > prod.stock) {
      updateSaleBreakdown();
      return;
    }

    const confirmBtn = document.getElementById("btn-confirm-sale");
    try {
      confirmBtn.disabled = true;
      const data = await apiRequest("/api/ventas", {
        method: "POST",
        body: JSON.stringify({
          id_producto: prod.id,
          cantidad,
          fecha: state.session ? state.session.fecha : getTodayFormatted(),
        }),
      });
      state.reporte = data.reporte;
      renderReportKPIs();
      await refreshProducts();
      closeSaleModal();
      const descText = data.venta.descuento_aplicado ? " (10% desc. aplicado)" : "";
      showToast(
        `${data.mensaje} Total: ${formatCurrency(data.venta.total)}${descText}`,
        "success"
      );
    } catch (err) {
      document.getElementById("sale-error").textContent = err.message;
      document.getElementById("sale-error").hidden = false;
    } finally {
      confirmBtn.disabled = false;
    }
  });

  document.getElementById("btn-open-reporte-txt").addEventListener("click", () => {
    state.activeFileName = "Reporte.txt";
    switchView("archivos");
  });

  document.getElementById("btn-download-reporte").addEventListener("click", async () => {
    try {
      const data = await apiRequest("/api/archivos/Reporte.txt");
      downloadTextFile("Reporte.txt", data.contenido);
      showToast("Reporte.txt descargado.", "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  document.getElementById("btn-download-file").addEventListener("click", () => {
    if (!state.activeFileName) return;
    downloadTextFile(state.activeFileName, state.activeFileContent);
    showToast(`${state.activeFileName} descargado.`, "success");
  });

  document.getElementById("form-create-file").addEventListener("submit", async (event) => {
    event.preventDefault();
    const nombre = document.getElementById("new-file-name").value.trim();
    const informacion = document.getElementById("new-file-info").value.trim();

    if (!nombre || !informacion) {
      showToast("Escribe el nombre y el contenido inicial del archivo.", "error");
      return;
    }

    try {
      const data = await apiRequest("/api/archivos", {
        method: "POST",
        body: JSON.stringify({
          nombre,
          informacion,
          usuario: state.session ? state.session.usuario : "",
          fecha: state.session ? state.session.fecha : getTodayFormatted(),
        }),
      });
      event.target.reset();
      await refreshFilesList(data.nombre);
      showToast(data.mensaje, "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  document.getElementById("form-append-file").addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!state.activeFileName) {
      showToast("Selecciona primero un archivo .txt.", "warning");
      return;
    }
    const input = document.getElementById("append-file-info");
    const informacion = input.value.trim();
    if (!informacion) {
      showToast("Escribe la información que deseas agregar.", "error");
      return;
    }

    try {
      const data = await apiRequest(`/api/archivos/${encodeURIComponent(state.activeFileName)}`, {
        method: "PUT",
        body: JSON.stringify({
          informacion,
          fecha: state.session ? state.session.fecha : getTodayFormatted(),
        }),
      });
      input.value = "";
      state.activeFileContent = data.contenido;
      document.getElementById("file-content-viewer").textContent = data.contenido;
      showToast(data.mensaje, "success");
    } catch (err) {
      showToast(err.message, "error");
    }
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  bindEvents();
  const saved = loadSavedSession();
  if (saved) {
    state.session = saved;
    updateAuthUI();
    await initializeDashboardData();
  } else {
    document.getElementById("login-fecha").value = getTodayFormatted();
    updateAuthUI();
  }
});
