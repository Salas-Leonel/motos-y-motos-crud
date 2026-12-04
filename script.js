/* =========================================================
   MOTOS Y MOTOS - AVANCE 3 TPW
   Comportamiento de la aplicación: catálogo + CRUD.
   Se usan const/let, camelCase y creación segura de nodos DOM.
   ========================================================= */

const nombresCategorias = {
    "full-chamba": "Full chamba",
    callejero: "Callejero",
    ejecutivo: "Ejecutivo",
    aventurero: "Aventurero",
    deluxe: "Deluxe",
    deportivo: "Deportivo",
    "servicio-tecnico": "Servicio técnico",
    accesorios: "Accesorios",
    repuestos: "Repuestos"
};

/* =========================================================
   INICIO DE SESIÓN Y REGISTRO (DEMOSTRACIÓN ACADÉMICA)
   - Las contraseñas se guardan en texto simple en localStorage.
   - Las cuentas registradas son de clientes; solo la cuenta "admin" ve el panel.
   - Todo ocurre en el navegador: en un sitio real esta validación va en un servidor.
   ========================================================= */
const cuentaAdministrador = {
    usuario: "admin",
    nombre: "Administrador",
    correo: "",
    rol: "administrador",
    contrasena: "admin123"
};
const claveSesion = "motosymotos_sesion";
const claveUsuarios = "motosymotos_usuarios";
const paginaAdministracion = "administracion.html";

/** Lista de usuarios registrados en este navegador. */
function obtenerUsuarios() {
    try {
        const usuarios = JSON.parse(localStorage.getItem(claveUsuarios));
        return Array.isArray(usuarios) ? usuarios : [];
    } catch (error) {
        return [];
    }
}

/** Devuelve la sesión guardada o null si no hay sesión. */
function obtenerSesion() {
    try {
        const sesion = JSON.parse(sessionStorage.getItem(claveSesion));
        return sesion && sesion.usuario ? sesion : null;
    } catch (error) {
        return null;
    }
}

function guardarSesion(cuenta) {
    sessionStorage.setItem(claveSesion, JSON.stringify({
        usuario: cuenta.usuario,
        nombre: cuenta.nombre,
        rol: cuenta.rol
    }));
}

/** Indica si el usuario actual inició sesión como administrador. */
function esAdministrador() {
    const sesion = obtenerSesion();
    return Boolean(sesion && sesion.rol === "administrador");
}

/** Busca la cuenta por usuario o correo y compara la contraseña. */
function iniciarSesion(identificador, contrasena) {
    const id = identificador.trim().toLowerCase();
    const cuentas = [cuentaAdministrador, ...obtenerUsuarios()];
    const cuenta = cuentas.find((c) => c.usuario === id || (c.correo && c.correo === id));
    if (!cuenta || cuenta.contrasena !== contrasena) return null;

    guardarSesion(cuenta);
    return cuenta;
}

/** Valida los datos, crea la cuenta (rol cliente) y deja la sesión iniciada. */
function registrarUsuario(datos) {
    const nombre = datos.nombre.trim();
    const usuario = datos.usuario.trim().toLowerCase();
    const correo = datos.correo.trim().toLowerCase();
    const usuarios = obtenerUsuarios();

    if (nombre.length < 3) throw new Error("Escribe tu nombre completo.");
    if (!/^[a-z0-9._]{4,20}$/.test(usuario)) {
        throw new Error("El usuario debe tener de 4 a 20 caracteres: letras, números, punto o guion bajo.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) throw new Error("Escribe un correo electrónico válido.");
    if (usuario === cuentaAdministrador.usuario || usuarios.some((u) => u.usuario === usuario)) {
        throw new Error("Ese nombre de usuario ya está en uso.");
    }
    if (usuarios.some((u) => u.correo === correo)) throw new Error("Ya existe una cuenta con ese correo.");
    if (datos.contrasena.length < 8 || !/[a-zA-Z]/.test(datos.contrasena) || !/\d/.test(datos.contrasena)) {
        throw new Error("La contraseña debe tener al menos 8 caracteres, con letras y números.");
    }
    if (datos.contrasena !== datos.confirmacion) throw new Error("Las contraseñas no coinciden.");

    const cuenta = {
        usuario,
        nombre,
        correo,
        rol: "cliente",
        contrasena: datos.contrasena,
        fechaRegistro: new Date().toISOString()
    };
    usuarios.push(cuenta);
    localStorage.setItem(claveUsuarios, JSON.stringify(usuarios));
    guardarSesion(cuenta);
    return cuenta;
}

/** Cierra la sesión y vuelve al inicio. */
async function cerrarSesion() {
    try { await fetch("/api/admin/logout", { method: "POST" }); } catch (error) { console.warn("No se pudo cerrar la sesión remota.", error); }
    sessionStorage.removeItem(claveSesion);
    window.location.href = "index.html";
}

/**
 * Ajusta la interfaz según la sesión:
 * - Protege administracion.html (sin sesión → login; cliente → inicio).
 * - Coloca "Administración" al final del menú y solo la muestra al administrador.
 * - Cambia el botón "Iniciar sesión" por "Cerrar sesión".
 */
function configurarSesion() {
    const sesion = obtenerSesion();
    const admin = esAdministrador();

    if (document.body.classList.contains("page-admin") && !admin) {
        window.location.replace(sesion ? "index.html" : "login.html");
        return;
    }

    // La clase en <html> permite que el CSS muestre u oculte los enlaces de administración.
    document.documentElement.classList.toggle("es-admin", admin);

    const menu = document.getElementById("menu-principal");
    const enlaceAdmin = menu ? menu.querySelector(`a[href="${paginaAdministracion}"]`) : null;
    if (enlaceAdmin) {
        menu.append(enlaceAdmin);
        enlaceAdmin.hidden = !admin;
    }

    const botonSesion = document.getElementById("boton-sesion");
    if (botonSesion && sesion) {
        botonSesion.textContent = "Cerrar sesión";
        botonSesion.href = "index.html";
        botonSesion.title = `Sesión iniciada como ${sesion.nombre}`;
        botonSesion.setAttribute("aria-label", `Cerrar sesión de ${sesion.nombre}`);
        botonSesion.addEventListener("click", (evento) => {
            evento.preventDefault();
            cerrarSesion();
        });
    }
}

/** Muestra un mensaje de error o de éxito en un párrafo de estado. */
function mostrarMensaje(elemento, texto, esError) {
    elemento.textContent = texto;
    elemento.classList.toggle("error", esError);
}

/** Página login.html: pestañas, formulario de ingreso y formulario de registro. */
function configurarLogin() {
    const formularioLogin = document.getElementById("formulario-login");
    const formularioRegistro = document.getElementById("formulario-registro");
    const panelSesionActiva = document.getElementById("sesion-activa");
    const pestanas = document.getElementById("pestanas-acceso");
    const intro = document.getElementById("login-intro");
    if (!formularioLogin || !formularioRegistro) return;

    // Si ya hay sesión, se muestra un aviso en lugar de los formularios.
    const sesion = obtenerSesion();
    if (sesion) {
        pestanas.hidden = true;
        formularioLogin.hidden = true;
        formularioRegistro.hidden = true;
        panelSesionActiva.hidden = false;
        document.getElementById("sesion-activa-nombre").textContent = sesion.nombre;
        const enlacePanel = document.getElementById("sesion-activa-enlace");
        if (sesion.rol === "administrador") {
            enlacePanel.href = paginaAdministracion;
            enlacePanel.textContent = "IR AL PANEL DE ADMINISTRACIÓN →";
        }
        document.getElementById("cerrar-sesion-login").addEventListener("click", cerrarSesion);
        return;
    }

    const textosIntro = {
        login: "Ingresa con tu usuario o correo para continuar.",
        registro: "Crea tu cuenta para guardar tus datos y agilizar tus consultas."
    };

    /** Cambia entre la pestaña de ingreso y la de registro. */
    const mostrarPestana = (nombre) => {
        const esRegistro = nombre === "registro";
        formularioLogin.hidden = esRegistro;
        formularioRegistro.hidden = !esRegistro;
        intro.textContent = textosIntro[nombre];
        pestanas.querySelectorAll("[role='tab']").forEach((tab) => {
            const activa = tab.dataset.pestana === nombre;
            tab.classList.toggle("activo", activa);
            tab.setAttribute("aria-selected", String(activa));
            tab.tabIndex = activa ? 0 : -1;
        });
        (esRegistro ? formularioRegistro : formularioLogin).querySelector("input").focus();
    };

    pestanas.addEventListener("click", (evento) => {
        const tab = evento.target.closest("[role='tab']");
        if (tab) mostrarPestana(tab.dataset.pestana);
    });
    document.querySelectorAll("[data-ir-a]").forEach((enlace) => {
        enlace.addEventListener("click", (evento) => {
            evento.preventDefault();
            mostrarPestana(enlace.dataset.irA);
        });
    });
    // login.html#registro abre directamente la pestaña de registro.
    if (window.location.hash === "#registro") mostrarPestana("registro");

    // Casillas "Mostrar contraseña": cada una controla los campos indicados en data-campos.
    document.querySelectorAll("[data-campos]").forEach((casilla) => {
        casilla.addEventListener("change", () => {
            casilla.dataset.campos.split(" ").forEach((id) => {
                document.getElementById(id).type = casilla.checked ? "text" : "password";
            });
        });
    });

    formularioLogin.addEventListener("submit", async (evento) => {
        evento.preventDefault();
        const mensaje = document.getElementById("mensaje-login");
        const campoUsuario = document.getElementById("login-usuario");
        const campoContrasena = document.getElementById("login-contrasena");

        if (!campoUsuario.value.trim() || !campoContrasena.value) {
            mostrarMensaje(mensaje, "Ingresa tu usuario y contraseña.", true);
            return;
        }
        let cuenta;
        if (campoUsuario.value.trim().toLowerCase() === "admin") {
            try {
                const respuesta = await fetch("/api/admin/login", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ usuario: "admin", contrasena: campoContrasena.value })
                });
                const resultado = await respuesta.json().catch(() => ({}));
                if (!respuesta.ok) throw new Error(resultado.error || "No se pudo iniciar sesión.");
                cuenta = resultado;
                guardarSesion(cuenta);
            } catch (error) {
                mostrarMensaje(mensaje, error.message, true);
                campoContrasena.value = "";
                campoContrasena.focus();
                return;
            }
        } else {
            cuenta = iniciarSesion(campoUsuario.value, campoContrasena.value);
        }
        if (!cuenta) {
            mostrarMensaje(mensaje, "Usuario o contraseña incorrectos.", true);
            campoContrasena.value = "";
            campoContrasena.focus();
            return;
        }
        mostrarMensaje(mensaje, `¡Hola, ${cuenta.nombre}! Redirigiendo...`, false);
        window.location.href = cuenta.rol === "administrador" ? paginaAdministracion : "index.html";
    });

    formularioRegistro.addEventListener("submit", (evento) => {
        evento.preventDefault();
        const mensaje = document.getElementById("mensaje-registro");
        const leer = (id) => document.getElementById(id).value;
        try {
            const cuenta = registrarUsuario({
                nombre: leer("registro-nombre"),
                usuario: leer("registro-usuario"),
                correo: leer("registro-correo"),
                contrasena: leer("registro-contrasena"),
                confirmacion: leer("registro-confirmacion")
            });
            mostrarMensaje(mensaje, `¡Cuenta creada! Bienvenido(a), ${cuenta.nombre}.`, false);
            setTimeout(() => { window.location.href = "index.html"; }, 900);
        } catch (error) {
            mostrarMensaje(mensaje, error.message, true);
        }
    });
}

// Referencias a elementos del documento.
const elementos = {
    menuToggle: document.getElementById("menu-toggle"),
    menuPrincipal: document.getElementById("menu-principal"),
    buscador: document.getElementById("buscador"),
    filtroTipo: document.getElementById("filtro-tipo"),
    filtroCategoria: document.getElementById("filtro-categoria"),
    catalogo: document.getElementById("catalogo-productos"),
    contadorCatalogo: document.getElementById("contador-catalogo"),
    estadoDatos: document.getElementById("estado-datos"),
    catalogoVacio: document.getElementById("catalogo-vacio"),
    formulario: document.getElementById("formulario-admin"),
    tabla: document.getElementById("tabla-registros"),
    tablaVacia: document.getElementById("tabla-vacia"),
    contadorTabla: document.getElementById("contador-tabla"),
    registroId: document.getElementById("registro-id"),
    tipo: document.getElementById("tipo"),
    categoria: document.getElementById("categoria"),
    nombre: document.getElementById("nombre"),
    descripcion: document.getElementById("descripcion"),
    imagenArchivo: document.getElementById("imagen-producto"),
    imagenPreview: document.getElementById("imagen-preview"),
    imagenPreviewImg: document.getElementById("imagen-preview-img"),
    imagenPreviewText: document.getElementById("imagen-preview-text"),
    quitarImagen: document.getElementById("quitar-imagen"),
    precio: document.getElementById("precio"),
    motor: document.getElementById("motor"),
    frenos: document.getElementById("frenos"),
    suspension: document.getElementById("suspension"),
    rendimiento: document.getElementById("rendimiento"),
    transmision: document.getElementById("transmision"),
    potencia: document.getElementById("potencia"),
    enfriamiento: document.getElementById("enfriamiento"),
    llantas: document.getElementById("llantas"),
    tanque: document.getElementById("tanque"),
    consumo: document.getElementById("consumo"),
    velocidadMaxima: document.getElementById("velocidadMaxima"),
    encendido: document.getElementById("encendido"),
    tablero: document.getElementById("tablero"),
    formTitle: document.getElementById("form-title"),
    formMode: document.getElementById("form-mode"),
    formMessage: document.getElementById("mensaje-formulario"),
    saveButton: document.getElementById("guardar-registro"),
    cancelButton: document.getElementById("cancelar-edicion"),
    totalRegistros: document.getElementById("total-registros"),
    totalProductos: document.getElementById("total-productos"),
    totalServicios: document.getElementById("total-servicios"),
    modal: document.getElementById("modal-detalle")
};

let registros = [];
let fuenteDatos = "";
// Imagen actual del formulario; se envía al servidor y se conserva en el archivo JSON.
let imagenActual = "";

// Campos técnicos del formulario. Los nombres coinciden con los id del HTML
// y con las propiedades de cada registro, así se recorren con un bucle.
const camposTecnicosObligatorios = ["motor", "frenos", "suspension", "rendimiento", "transmision"];
const camposTecnicosOpcionales = ["potencia", "enfriamiento", "llantas", "tanque", "consumo", "velocidadMaxima", "encendido", "tablero"];
const textoSinDato = "No especificado";
// Relación entre cada propiedad del registro y su casilla en el modal de detalle.
const camposModal = {
    motor: "modal-motor", frenos: "modal-frenos", suspension: "modal-suspension",
    rendimiento: "modal-rendimiento", transmision: "modal-transmision", potencia: "modal-potencia",
    enfriamiento: "modal-enfriamiento", llantas: "modal-llantas", tanque: "modal-tanque",
    consumo: "modal-consumo", velocidadMaxima: "modal-velocidad", encendido: "modal-encendido",
    tablero: "modal-tablero"
};

/** Formatea un valor numérico como moneda peruana. */
function formatearPrecio(precio) {
    return new Intl.NumberFormat("es-PE", {
        style: "currency",
        currency: "PEN",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(precio);
}

/** Convierte el código de categoría a un nombre legible. */
function obtenerNombreCategoria(categoria) {
    return nombresCategorias[categoria] || categoria;
}

/** Convierte un nombre en nombre de archivo: "Yamaha R3" -> "yamaha-r3". */
function crearSlug(texto) {
    return String(texto).normalize("NFD").replace(/[\u0300-\u036f]/g, "")
        .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/** Crea un elemento HTML y establece su texto sin interpretar HTML. */
function crearElemento(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
}

/** Envía los cambios al servidor Node.js mediante la API REST. */
async function guardarEnServidor(url, metodo, datos) {
    const respuesta = await fetch(url, {
        method: metodo,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(datos)
    });
    const resultado = await respuesta.json().catch(() => ({}));
    if (!respuesta.ok) throw new Error(resultado.error || `Error del servidor (${respuesta.status}).`);
    return resultado;
}

/** READ: obtiene los productos desde la API REST del servidor. */
async function cargarDatos() {
    try {
        const respuesta = await fetch("/api/productos", { cache: "no-store" });
        if (!respuesta.ok) throw new Error(`El servidor respondió con estado ${respuesta.status}`);
        const datosJson = await respuesta.json();
        if (!Array.isArray(datosJson)) throw new Error("La API no devolvió una lista JSON válida.");
        registros = datosJson;
        fuenteDatos = "API REST de Node.js + data/productos.json";
        console.log(`Catálogo cargado desde el servidor: ${registros.length} registros.`);
    } catch (error) {
        registros = [];
        fuenteDatos = "servidor no disponible";
        console.error("No se pudo consultar la API. Inicia Node.js con npm start.", error);
        if (elementos.estadoDatos) elementos.estadoDatos.textContent = "No se pudo conectar con el servidor. Inicia Node.js.";
    }
    if (elementos.estadoDatos && registros.length >= 0 && fuenteDatos !== "servidor no disponible") {
        elementos.estadoDatos.textContent = `Fuente: ${fuenteDatos}`;
    }
    renderizarCatalogo();
    renderizarTabla();
    actualizarEstadisticas();
}

/** Devuelve los registros que cumplen el buscador y los dos filtros. */
function obtenerRegistrosFiltrados() {
    const texto = elementos.buscador.value.trim().toLocaleLowerCase("es");
    const tipo = elementos.filtroTipo.value;
    const categoria = elementos.filtroCategoria.value;

    return registros.filter((registro) => {
        const coincideTexto = `${registro.nombre} ${registro.descripcion}`
            .toLocaleLowerCase("es")
            .includes(texto);
        const coincideTipo = tipo === "todos" || registro.tipo === tipo;
        const coincideCategoria = categoria === "todas" || registro.categoria === categoria;
        return coincideTexto && coincideTipo && coincideCategoria;
    });
}

/** Pinta el catálogo creando cada tarjeta con nodos DOM. */
function renderizarCatalogo() {
    if (!elementos.catalogo || !elementos.buscador || !elementos.filtroTipo || !elementos.filtroCategoria) return;
    const registrosFiltrados = obtenerRegistrosFiltrados();
    elementos.catalogo.replaceChildren();

    registrosFiltrados.forEach((registro) => {
        const esServicio = registro.tipo === "servicio";
        const tarjeta = crearElemento("article", esServicio ? "product-card service-card" : "product-card");
        const visual = crearElemento("div", "product-visual");
        const etiqueta = crearElemento("span", "type-label", esServicio ? "Servicio" : "Producto");
        const simbolo = crearElemento("span", "visual-symbol", esServicio ? "+" : "M");
        // Adjunta la fotografía al recuadro (si el archivo falla, vuelve al símbolo).
        const adjuntarFoto = (ruta) => {
            const fotografia = document.createElement("img");
            fotografia.className = "product-photo";
            fotografia.src = ruta;
            if (/imagenes\/(moto-\d|foto-)/.test(ruta)) fotografia.classList.add("photo-fill");
            fotografia.alt = `Fotografía de ${registro.nombre}`;
            fotografia.loading = "lazy";
            fotografia.addEventListener("error", () => {
                fotografia.remove();
                visual.classList.remove("has-photo");
                simbolo.hidden = false;
            }, { once: true });
            visual.classList.add("has-photo");
            simbolo.hidden = true;
            visual.append(fotografia);
        };
        if (registro.imagen) {
            adjuntarFoto(registro.imagen);
        } else {
            // Sin foto registrada: solo se muestra si existe imagenes/<nombre-del-modelo>.jpg
            const rutaPorNombre = `imagenes/${crearSlug(registro.nombre)}.jpg`;
            const sonda = new Image();
            sonda.onload = () => adjuntarFoto(rutaPorNombre);
            sonda.src = rutaPorNombre;
        }
        const cuerpo = crearElemento("div", "product-body");
        const categoria = crearElemento("span", "product-category", obtenerNombreCategoria(registro.categoria));
        const titulo = crearElemento("h3", "", registro.nombre);
        const descripcion = crearElemento("p", "product-description", registro.descripcion);
        const pie = crearElemento("div", "product-footer");
        const bloquePrecio = crearElemento("div", "");
        const etiquetaPrecio = crearElemento("span", "price-label", "Precio referencial");
        const precio = crearElemento("strong", "product-price", formatearPrecio(Number(registro.precio)));
        const botonDetalle = crearElemento("button", "detail-button", "Ver detalle →");

        botonDetalle.type = "button";
        botonDetalle.dataset.id = String(registro.id);
        botonDetalle.dataset.nombre = registro.nombre;
        botonDetalle.dataset.tipo = registro.tipo;
        botonDetalle.setAttribute("aria-label", `Ver detalle de ${registro.nombre}`);

        visual.append(etiqueta, simbolo);
        bloquePrecio.append(etiquetaPrecio, precio);
        pie.append(bloquePrecio, botonDetalle);
        cuerpo.append(categoria, titulo, descripcion, pie);
        tarjeta.append(visual, cuerpo);
        elementos.catalogo.append(tarjeta);
    });

    elementos.contadorCatalogo.textContent = `${registrosFiltrados.length} de ${registros.length} registros mostrados`;
    elementos.catalogoVacio.hidden = registrosFiltrados.length !== 0;
}

/** Pinta la tabla de administración (READ). */
function renderizarTabla() {
    if (!elementos.tabla) return;
    elementos.tabla.replaceChildren();

    registros.forEach((registro) => {
        const fila = document.createElement("tr");
        const celdaNombre = crearElemento("td", "", registro.nombre);
        const celdaTipo = document.createElement("td");
        const etiquetaTipo = crearElemento("span", "table-type", registro.tipo === "servicio" ? "Servicio" : "Producto");
        const celdaCategoria = crearElemento("td", "", obtenerNombreCategoria(registro.categoria));
        const celdaPrecio = crearElemento("td", "", formatearPrecio(Number(registro.precio)));
        const celdaAcciones = document.createElement("td");
        const acciones = crearElemento("div", "table-actions");
        const botonEditar = crearElemento("button", "row-action edit-action", "Editar");
        const botonEliminar = crearElemento("button", "row-action delete-action", "Eliminar");

        botonEditar.type = "button";
        botonEditar.dataset.accion = "editar";
        botonEditar.dataset.id = String(registro.id);
        botonEliminar.type = "button";
        botonEliminar.dataset.accion = "eliminar";
        botonEliminar.dataset.id = String(registro.id);
        botonEditar.setAttribute("aria-label", `Editar ${registro.nombre}`);
        botonEliminar.setAttribute("aria-label", `Eliminar ${registro.nombre}`);

        celdaTipo.append(etiquetaTipo);
        acciones.append(botonEditar, botonEliminar);
        celdaAcciones.append(acciones);
        fila.append(celdaNombre, celdaTipo, celdaCategoria, celdaPrecio, celdaAcciones);
        elementos.tabla.append(fila);
    });

    if (elementos.tablaVacia) elementos.tablaVacia.hidden = registros.length !== 0;
    if (elementos.contadorTabla) elementos.contadorTabla.textContent = `${registros.length} ítems`;
}

/** Actualiza las tarjetas resumen del panel. */
function actualizarEstadisticas() {
    const cantidadProductos = registros.filter((registro) => registro.tipo === "producto").length;
    const cantidadServicios = registros.filter((registro) => registro.tipo === "servicio").length;
    if (elementos.totalRegistros) elementos.totalRegistros.textContent = String(registros.length);
    if (elementos.totalProductos) elementos.totalProductos.textContent = String(cantidadProductos);
    if (elementos.totalServicios) elementos.totalServicios.textContent = String(cantidadServicios);
}

/** Lee y valida los campos del formulario antes de CREATE o UPDATE. */
function obtenerDatosFormulario() {
    const leer = (campo) => elementos[campo].value.trim();

    const obligatorios = ["tipo", "categoria", "nombre", "descripcion", "precio", ...camposTecnicosObligatorios];
    if (obligatorios.some((campo) => leer(campo) === "")) {
        throw new Error("Completa todos los campos del formulario antes de guardar.");
    }

    const precio = Number(leer("precio"));
    if (!Number.isFinite(precio) || precio < 0) {
        throw new Error("El precio debe ser un número válido mayor o igual a cero.");
    }

    if (!["producto", "servicio"].includes(leer("tipo"))) {
        throw new Error("Selecciona un tipo de registro válido.");
    }

    const datos = {
        tipo: leer("tipo"),
        categoria: leer("categoria"),
        nombre: leer("nombre"),
        descripcion: leer("descripcion"),
        imagen: imagenActual,
        precio
    };
    camposTecnicosObligatorios.forEach((campo) => { datos[campo] = leer(campo); });
    camposTecnicosOpcionales.forEach((campo) => { datos[campo] = leer(campo) || textoSinDato; });
    return datos;
}

/** Actualiza el recuadro de vista previa de la imagen del formulario. */
function actualizarVistaPreviaImagen() {
    if (!elementos.imagenPreview || !elementos.imagenPreviewImg) return;
    const hayImagen = Boolean(imagenActual);
    elementos.imagenPreview.hidden = !hayImagen;
    elementos.quitarImagen.hidden = !hayImagen;
    if (hayImagen) {
        elementos.imagenPreviewImg.src = imagenActual;
        elementos.imagenPreviewText.textContent = "Fotografía lista para guardar";
    } else {
        elementos.imagenPreviewImg.removeAttribute("src");
        elementos.imagenPreviewText.textContent = "No hay fotografía seleccionada";
    }
}

/** Redimensiona la foto para reducir el tamaño que se envía al servidor JSON. */
function comprimirImagen(archivo) {
    return new Promise((resolve, reject) => {
        if (!archivo || !archivo.type.startsWith("image/")) {
            reject(new Error("Selecciona un archivo de imagen válido."));
            return;
        }
        if (archivo.size > 10 * 1024 * 1024) {
            reject(new Error("La imagen supera los 10 MB. Selecciona una foto más liviana."));
            return;
        }

        const lector = new FileReader();
        lector.onerror = () => reject(new Error("No se pudo leer la imagen seleccionada."));
        lector.onload = () => {
            const foto = new Image();
            foto.onerror = () => reject(new Error("El archivo seleccionado no se pudo abrir como imagen."));
            foto.onload = () => {
                const limiteAncho = 900;
                const limiteAlto = 650;
                const escala = Math.min(1, limiteAncho / foto.width, limiteAlto / foto.height);
                const ancho = Math.max(1, Math.round(foto.width * escala));
                const alto = Math.max(1, Math.round(foto.height * escala));
                const lienzo = document.createElement("canvas");
                lienzo.width = ancho;
                lienzo.height = alto;
                const contexto = lienzo.getContext("2d");
                if (!contexto) {
                    reject(new Error("El navegador no pudo procesar la imagen."));
                    return;
                }
                // Fondo blanco para conservar correctamente imágenes PNG transparentes.
                contexto.fillStyle = "#ffffff";
                contexto.fillRect(0, 0, ancho, alto);
                contexto.drawImage(foto, 0, 0, ancho, alto);
                resolve(lienzo.toDataURL("image/jpeg", 0.76));
            };
            foto.src = lector.result;
        };
        lector.readAsDataURL(archivo);
    });
}

/** Lee una foto elegida desde el equipo y muestra su vista previa. */
async function manejarSeleccionImagen(evento) {
    const archivo = evento.target.files?.[0];
    if (!archivo) return;
    try {
        imagenActual = await comprimirImagen(archivo);
        actualizarVistaPreviaImagen();
        elementos.formMessage.classList.remove("error");
        elementos.formMessage.textContent = "Fotografía cargada. Guarda el registro para conservarla.";
    } catch (error) {
        elementos.imagenArchivo.value = "";
        elementos.formMessage.textContent = error.message;
        elementos.formMessage.classList.add("error");
    }
}

/** Restablece el formulario al modo CREATE. */
function restablecerFormulario() {
    elementos.formulario.reset();
    imagenActual = "";
    actualizarVistaPreviaImagen();
    elementos.registroId.value = "";
    elementos.tipo.value = "producto";
    elementos.categoria.value = "full-chamba";
    elementos.formTitle.textContent = "Registrar nuevo ítem";
    elementos.formMode.textContent = "CREATE";
    elementos.saveButton.textContent = "Registrar ítem";
    elementos.cancelButton.hidden = true;
    elementos.formMessage.textContent = "";
    elementos.formMessage.classList.remove("error");
}

/** CREATE y UPDATE: usa POST o PUT en la API REST y actualiza la interfaz. */
async function guardarRegistro(evento) {
    evento.preventDefault();
    elementos.formMessage.classList.remove("error");
    elementos.saveButton.disabled = true;
    try {
        const datosFormulario = obtenerDatosFormulario();
        const idEdicion = elementos.registroId.value;
        if (idEdicion) {
            const actualizado = await guardarEnServidor(`/api/productos/${encodeURIComponent(idEdicion)}`, "PUT", datosFormulario);
            const indice = registros.findIndex((registro) => String(registro.id) === idEdicion);
            if (indice !== -1) registros[indice] = actualizado;
            elementos.formMessage.textContent = "Registro actualizado correctamente en el servidor.";
            console.log(`UPDATE mediante PUT. ID: ${idEdicion}`);
        } else {
            const creado = await guardarEnServidor("/api/productos", "POST", datosFormulario);
            registros.push(creado);
            elementos.formMessage.textContent = "Registro creado correctamente en el servidor.";
            console.log(`CREATE mediante POST. ID: ${creado.id}`);
        }
        renderizarCatalogo();
        renderizarTabla();
        actualizarEstadisticas();
        const mensaje = elementos.formMessage.textContent;
        restablecerFormulario();
        elementos.formMessage.textContent = mensaje;
        if (elementos.estadoDatos) elementos.estadoDatos.textContent = `Fuente: API REST de Node.js + data/productos.json`;
    } catch (error) {
        elementos.formMessage.textContent = error.message;
        elementos.formMessage.classList.add("error");
        console.error("No se pudo guardar el registro:", error);
    } finally {
        elementos.saveButton.disabled = false;
    }
}

/** UPDATE: carga los datos de una fila en el formulario. */
function editarRegistro(id) {
    const registro = registros.find((item) => String(item.id) === id);
    if (!registro) return;

    elementos.registroId.value = String(registro.id);
    ["tipo", "categoria", "nombre", "descripcion"].forEach((campo) => {
        elementos[campo].value = registro[campo];
    });
    elementos.precio.value = String(registro.precio);
    [...camposTecnicosObligatorios, ...camposTecnicosOpcionales].forEach((campo) => {
        const valor = registro[campo] || "";
        elementos[campo].value = valor === textoSinDato ? "" : valor;
    });
    imagenActual = registro.imagen || "";
    elementos.imagenArchivo.value = "";
    actualizarVistaPreviaImagen();

    elementos.formTitle.textContent = "Editar registro";
    elementos.formMode.textContent = "UPDATE";
    elementos.saveButton.textContent = "Guardar cambios";
    elementos.cancelButton.hidden = false;
    elementos.formMessage.classList.remove("error");
    elementos.formMessage.textContent = `Editando: ${registro.nombre}`;
    document.getElementById("administracion").scrollIntoView({ behavior: "smooth" });
    elementos.nombre.focus({ preventScroll: true });
    console.log(`Registro cargado para edición. ID: ${id}`);
}

/** DELETE: solicita confirmación y elimina mediante DELETE en la API REST. */
async function eliminarRegistro(id) {
    const registro = registros.find((item) => String(item.id) === id);
    if (!registro) return;
    const confirmar = window.confirm(`¿Estás seguro de eliminar "${registro.nombre}"? Esta acción no se puede deshacer.`);
    if (!confirmar) return;
    try {
        await guardarEnServidor(`/api/productos/${encodeURIComponent(id)}`, "DELETE", {});
        registros = registros.filter((item) => String(item.id) !== id);
        renderizarCatalogo();
        renderizarTabla();
        actualizarEstadisticas();
        if (elementos.registroId.value === id) restablecerFormulario();
        if (elementos.estadoDatos) elementos.estadoDatos.textContent = "Producto eliminado en el servidor JSON.";
        console.log(`DELETE mediante API REST. ID: ${id}`);
    } catch (error) {
        window.alert(`No se pudo eliminar el registro: ${error.message}`);
        console.error(error);
    }
}

/** Abre el modal nativo y carga los datos desde el ID en data-*. */
function abrirModalDesdeBoton(boton) {
    const id = boton.dataset.id;
    const registro = registros.find((item) => String(item.id) === id);
    if (!registro) return;

    document.getElementById("modal-titulo").textContent = boton.dataset.nombre || registro.nombre;
    document.getElementById("modal-etiqueta").textContent = registro.tipo === "servicio" ? "— DETALLE DEL SERVICIO" : "— FICHA TÉCNICA";
    document.getElementById("modal-categoria").textContent = obtenerNombreCategoria(registro.categoria);
    document.getElementById("modal-descripcion").textContent = registro.descripcion;
    Object.entries(camposModal).forEach(([campo, idCasilla]) => {
        document.getElementById(idCasilla).textContent = registro[campo] || textoSinDato;
    });
    // Si no hay dato de consumo, se muestra el rendimiento.
    if (!registro.consumo) {
        document.getElementById("modal-consumo").textContent = registro.rendimiento || textoSinDato;
    }
    const enlaceComprar = document.getElementById("modal-comprar");
    enlaceComprar.href = `contacto.html?producto=${encodeURIComponent(registro.nombre)}`;
    document.getElementById("modal-precio").textContent = formatearPrecio(Number(registro.precio));

    elementos.modal.showModal();
}

/** Inicializa navegación móvil y sincroniza aria-expanded. */
function configurarMenuMovil() {
    // El encabezado es compartido, pero se comprueba para facilitar el mantenimiento.
    if (!elementos.menuToggle || !elementos.menuPrincipal) return;

    elementos.menuToggle.addEventListener("click", () => {
        const menuAbierto = elementos.menuPrincipal.classList.toggle("abierto");
        elementos.menuToggle.setAttribute("aria-expanded", String(menuAbierto));
        elementos.menuToggle.setAttribute("aria-label", menuAbierto ? "Cerrar menú de navegación" : "Abrir menú de navegación");
    });

    elementos.menuPrincipal.querySelectorAll("a").forEach((enlace) => {
        enlace.addEventListener("click", () => {
            elementos.menuPrincipal.classList.remove("abierto");
            elementos.menuToggle.setAttribute("aria-expanded", "false");
            elementos.menuToggle.setAttribute("aria-label", "Abrir menú de navegación");
        });
    });
}

/** Configura únicamente los formularios y controles presentes en la página actual. */
function configurarEventos() {
    const parametros = new URLSearchParams(window.location.search);
    const categoriaInicial = parametros.get("categoria");
    const productoInicial = parametros.get("producto");
    const busquedaInicial = parametros.get("q");

    // Catálogo: búsqueda, filtros y parámetros recibidos desde enlaces externos.
    if (elementos.buscador) {
        if (busquedaInicial) elementos.buscador.value = busquedaInicial;
        elementos.buscador.addEventListener("input", renderizarCatalogo);
    }
    if (elementos.filtroCategoria && categoriaInicial && elementos.filtroCategoria.querySelector(`option[value="${categoriaInicial}"]`)) {
        elementos.filtroCategoria.value = categoriaInicial;
    }
    if (elementos.filtroTipo) elementos.filtroTipo.addEventListener("change", renderizarCatalogo);
    if (elementos.filtroCategoria) elementos.filtroCategoria.addEventListener("change", renderizarCatalogo);
    if (productoInicial && document.getElementById("contacto-producto")) {
        document.getElementById("contacto-producto").value = `Estoy interesado(a) en: ${productoInicial}`;
    }

    // Buscador principal de Inicio.
    const formularioBusquedaInicio = document.getElementById("form-busqueda-inicio");
    if (formularioBusquedaInicio) {
        formularioBusquedaInicio.addEventListener("submit", (evento) => {
            evento.preventDefault();
            const termino = document.getElementById("busqueda-inicio").value.trim();
            window.location.href = `catalogo.html?q=${encodeURIComponent(termino)}`;
        });
    }

    // Búsqueda adicional de marca/modelo desde Inicio.
    const formularioBusquedaMarca = document.getElementById("form-busqueda-marca");
    if (formularioBusquedaMarca) {
        formularioBusquedaMarca.addEventListener("submit", (evento) => {
            evento.preventDefault();
            const campoMarca = document.getElementById("busqueda-marca");
            const marca = campoMarca.value.trim();
            if (!marca) {
                campoMarca.focus();
                return;
            }
            window.location.href = `catalogo.html?q=${encodeURIComponent(marca)}`;
        });
    }

    // Solicitud demostrativa de financiamiento: solo existe en Inicio.
    const formularioFinanciamiento = document.getElementById("formulario-financiamiento");
    if (formularioFinanciamiento) {
        const sliderInicial = document.getElementById("fin-inicial");
        const sliderIngreso = document.getElementById("fin-ingreso");
        const salidaInicial = document.getElementById("fin-inicial-valor");
        const salidaIngreso = document.getElementById("fin-ingreso-valor");
        const formatoSoles = (valor) => `S/ ${Number(valor).toLocaleString("es-PE")}`;
        const actualizarInicial = () => { salidaInicial.textContent = formatoSoles(sliderInicial.value); };
        const actualizarIngreso = () => { salidaIngreso.textContent = formatoSoles(sliderIngreso.value); };
        sliderInicial.addEventListener("input", actualizarInicial);
        sliderIngreso.addEventListener("input", actualizarIngreso);
        actualizarInicial();
        actualizarIngreso();

        formularioFinanciamiento.addEventListener("submit", (evento) => {
            evento.preventDefault();
            if (!formularioFinanciamiento.checkValidity()) {
                formularioFinanciamiento.reportValidity();
                return;
            }
            const leer = (id) => document.getElementById(id).value.trim();
            const datosSolicitud = {
                nombres: leer("fin-nombres"),
                correo: leer("fin-correo"),
                tipoDocumento: leer("fin-tipo-documento"),
                fechaNacimiento: leer("fin-fecha") || "No indicada",
                whatsapp: leer("fin-whatsapp"),
                numeroDocumento: leer("fin-num-documento"),
                asesor: leer("fin-asesor") || "Sin asesor asignado",
                situacionLaboral: leer("fin-situacion"),
                ciudad: leer("fin-ciudad") || "No indicada",
                inicial: formatoSoles(sliderInicial.value),
                moto: leer("fin-moto") || "No especificada",
                ingresoMensual: formatoSoles(sliderIngreso.value)
            };
            const resumen = [
                "SOLICITUD DE FINANCIAMIENTO RECIBIDA (DEMO)",
                `Nombre: ${datosSolicitud.nombres}`,
                `Correo: ${datosSolicitud.correo}`,
                `Documento: ${datosSolicitud.tipoDocumento} — ${datosSolicitud.numeroDocumento}`,
                `Nacimiento: ${datosSolicitud.fechaNacimiento}`,
                `WhatsApp: ${datosSolicitud.whatsapp}`,
                `Situación laboral: ${datosSolicitud.situacionLaboral}`,
                `Asesor: ${datosSolicitud.asesor}`,
                `Ciudad / distrito: ${datosSolicitud.ciudad}`,
                `Inicial: ${datosSolicitud.inicial}`,
                `Moto: ${datosSolicitud.moto}`,
                `Ingreso mensual: ${datosSolicitud.ingresoMensual}`
            ].join("\n");
            const feedback = document.getElementById("financiamiento-feedback");
            if (feedback) feedback.textContent = "¡Solicitud registrada en esta demostración! Revisa el resumen que se muestra.";
            window.alert(resumen);
            console.log("Solicitud de financiamiento (demo):", datosSolicitud);
        });
    }

    // Administración: operaciones CRUD y selección de fotografías.
    if (elementos.formulario) elementos.formulario.addEventListener("submit", guardarRegistro);
    if (elementos.cancelButton) elementos.cancelButton.addEventListener("click", restablecerFormulario);
    if (elementos.imagenArchivo) elementos.imagenArchivo.addEventListener("change", manejarSeleccionImagen);
    if (elementos.quitarImagen) {
        elementos.quitarImagen.addEventListener("click", () => {
            imagenActual = "";
            elementos.imagenArchivo.value = "";
            actualizarVistaPreviaImagen();
            if (elementos.formMessage) elementos.formMessage.textContent = "La fotografía se quitará al guardar los cambios.";
        });
    }

    // Delegación de eventos de las tarjetas del catálogo.
    if (elementos.catalogo) {
        elementos.catalogo.addEventListener("click", (evento) => {
            const botonDetalle = evento.target.closest("button[data-id]");
            if (botonDetalle) abrirModalDesdeBoton(botonDetalle);
        });
    }

    // Delegación de acciones de la tabla administrativa.
    if (elementos.tabla) {
        elementos.tabla.addEventListener("click", (evento) => {
            const botonAccion = evento.target.closest("button[data-accion]");
            if (!botonAccion) return;
            const id = botonAccion.dataset.id;
            if (botonAccion.dataset.accion === "editar") editarRegistro(id);
            if (botonAccion.dataset.accion === "eliminar") eliminarRegistro(id);
        });
    }

    // Formulario de contacto: abre WhatsApp con el mensaje preparado.
    const formularioContacto = document.getElementById("formulario-contacto");
    if (formularioContacto) {
        formularioContacto.addEventListener("submit", (evento) => {
            evento.preventDefault();
            const nombre = document.getElementById("contacto-nombre").value.trim();
            const telefono = document.getElementById("contacto-telefono").value.trim();
            const consulta = document.getElementById("contacto-producto").value.trim();
            if (!nombre || !telefono) {
                window.alert("Completa tu nombre y teléfono para continuar.");
                return;
            }
            const mensaje = `Hola, soy ${nombre}. Mi teléfono es ${telefono}. Consulta: ${consulta || "Deseo información sobre sus productos y servicios."}`;
            window.open(`https://wa.me/51910234567?text=${encodeURIComponent(mensaje)}`, "_blank", "noopener");
        });
    }

    // Ficha técnica modal: solo está presente en catalogo.html.
    const botonCerrarModal = document.getElementById("cerrar-modal");
    const botonCerrarModalSecundario = document.getElementById("cerrar-modal-secundario");
    if (elementos.modal) {
        if (botonCerrarModal) botonCerrarModal.addEventListener("click", () => elementos.modal.close());
        if (botonCerrarModalSecundario) botonCerrarModalSecundario.addEventListener("click", () => elementos.modal.close());
        elementos.modal.addEventListener("click", (evento) => {
            if (evento.target === elementos.modal) elementos.modal.close();
        });
    }
}

// Punto de entrada: el atributo defer garantiza que el DOM ya existe.
configurarSesion();
configurarMenuMovil();
const elementoAnio = document.getElementById("anio-actual");
if (elementoAnio) elementoAnio.textContent = String(new Date().getFullYear());

if (document.body.classList.contains("page-login")) {
    // login.html no tiene catálogo ni panel; solo se activa el formulario de acceso.
    configurarLogin();
} else {
    configurarEventos();
    // datos.json solo se necesita en las páginas que muestran catálogo o CRUD.
    if (elementos.catalogo || elementos.formulario) cargarDatos();
}
