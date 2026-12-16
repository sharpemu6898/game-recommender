// ===== Referencias al DOM =====
const elementos = {
  estado: document.getElementById("estado-cuestionario"),
  cuestionario: document.getElementById("cuestionario"),
  progreso: document.getElementById("progreso"),
  pregunta: document.getElementById("pregunta"),
  opciones: document.getElementById("opciones-respuesta"),
  botonAtras: document.getElementById("boton-atras"),
  resultado: document.getElementById("resultado"),
  tituloResultado: document.getElementById("titulo-resultado"),
  detalleResultado: document.getElementById("detalle-resultado"),
};

// ===== Estado del cuestionario =====
const cuestionario = {
  estadoTest: null, // lo elegido en el index (ruta, genero, referente, rasgo)
  preguntas: [],
  puntosIniciales: {},
  juegos: [],
  indice: 0, // pregunta actual
  respuestas: [], // respuestas[i] = índice de la opción elegida en la pregunta i
};

const CANTIDAD_RECOMENDADOS = 1;

// ===== Inicio =====
async function iniciarCuestionario() {
  const estadoTest = leerEstadoTest();

  // Si entran directo a cuestionario.html sin pasar por el index
  if (!estadoTest) {
    window.location.href = "index.html";
    return;
  }

  cuestionario.estadoTest = estadoTest;

  try {
    elementos.estado.textContent = "Cargando preguntas...";

    // Carga los dos JSON a la vez
    const [datosPreguntas, juegos] = await Promise.all([
      cargarConReintentos("datos/preguntas.json"),
      cargarConReintentos("datos/juegos.json"),
    ]);

    const seccion = obtenerSeccion(datosPreguntas, estadoTest);

    if (!seccion) {
      mostrarError("Todavía no hay preguntas para esta opción.");
      return;
    }

    cuestionario.preguntas = seccion.preguntas;
    cuestionario.puntosIniciales = seccion.puntosIniciales;
    cuestionario.juegos = juegos;

    elementos.estado.hidden = true;
    elementos.cuestionario.hidden = false;
    mostrarPregunta();
  } catch (error) {
    console.error(error);
    mostrarError("No pudimos cargar el cuestionario. Recarga la página.");
  }
}

function leerEstadoTest() {
  const guardado = sessionStorage.getItem("estadoTest");
  if (!guardado) return null;

  try {
    return JSON.parse(guardado);
  } catch {
    return null;
  }
}

// Reintenta la carga si falla (no sabemos cuántos intentos harán falta → while)
async function cargarConReintentos(url, maxIntentos = 3) {
  let intento = 0;

  while (intento < maxIntentos) {
    try {
      const respuesta = await fetch(url);
      if (respuesta.ok) return respuesta.json();
      console.warn(
        `Intento ${intento + 1}: error ${respuesta.status} en ${url}`,
      );
    } catch (error) {
      console.warn(`Intento ${intento + 1} fallido en ${url}`, error);
    }
    intento++;
  }

  throw new Error(`No se pudo cargar ${url}`);
}

// Elige las preguntas y puntos iniciales según lo elegido en el index
function obtenerSeccion(datos, estadoTest) {
  switch (estadoTest.ruta) {
    case "gustos": {
      const genero = datos.gustos[estadoTest.genero];
      if (!genero) return null;

      const pesoInicial = genero.pesoPuntosIniciales ?? 1;
      const puntosReferente = genero.puntosIniciales[estadoTest.referente] ?? {};

      return {
        preguntas: genero.preguntas,
        puntosIniciales: Object.fromEntries(
          Object.entries(puntosReferente).map(([etiqueta, puntos]) => [
            etiqueta,
            puntos * pesoInicial,
          ]),
        ),
      };
    }

    case "personalidad":
      return {
        preguntas: datos.personalidad.preguntas,
        puntosIniciales:
          datos.personalidad.puntosIniciales[estadoTest.rasgo] ?? {},
      };

    default:
      return null;
  }
}

// ===== Preguntas =====
function mostrarPregunta() {
  const { preguntas, indice, respuestas } = cuestionario;
  const pregunta = preguntas[indice];

  elementos.progreso.textContent = `Pregunta ${indice + 1} de ${preguntas.length}`;
  elementos.pregunta.textContent = pregunta.texto;
  elementos.opciones.replaceChildren();

  pregunta.opciones.forEach((opcion, i) => {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "boton-test boton-respuesta";
    boton.dataset.opcion = i;
    boton.textContent = opcion.texto;

    // Si vuelve atrás, marcar la que ya había elegido
    if (respuestas[indice] === i) {
      boton.classList.add("seleccionada");
    }

    elementos.opciones.append(boton);
  });

  elementos.botonAtras.hidden = indice === 0;
  elementos.pregunta.focus();
}

function responder(indiceOpcion) {
  cuestionario.respuestas[cuestionario.indice] = indiceOpcion;
  siguientePregunta();
}

// ===== Navegación =====
function siguientePregunta() {
  const esUltima = cuestionario.indice === cuestionario.preguntas.length - 1;

  if (esUltima) {
    finalizarCuestionario();
  } else {
    cuestionario.indice++;
    mostrarPregunta();
  }
}

function preguntaAnterior() {
  if (cuestionario.indice === 0) return;

  cuestionario.indice--;
  mostrarPregunta();
}

// ===== Puntaje del usuario =====
// Se recalcula desde las respuestas, así "Atrás" no deja puntos duplicados
function calcularPerfil() {
  const perfil = { ...cuestionario.puntosIniciales };

  cuestionario.respuestas.forEach((indiceOpcion, indicePregunta) => {
    const opcion =
      cuestionario.preguntas[indicePregunta].opciones[indiceOpcion];
    sumarPuntos(perfil, opcion.puntos);
  });

  return perfil;
}

function sumarPuntos(perfil, puntos) {
  for (const [etiqueta, valor] of Object.entries(puntos)) {
    perfil[etiqueta] = (perfil[etiqueta] ?? 0) + valor;
  }
}

// ===== Recomendación =====
// Gustos: solo juegos del género elegido y sin la saga del referente.
// Personalidad: todos los juegos.
function filtrarJuegos(juegos, estadoTest) {
  if (estadoTest.ruta !== "gustos") return juegos;

  return juegos.filter(
    (juego) =>
      juego.generos.includes(estadoTest.genero) &&
      juego.saga !== estadoTest.referente,
  );
}

// Similitud coseno entre el perfil del usuario y las etiquetas del juego
function puntuarJuego(perfil, juego) {
  const coincidencia = Object.entries(perfil).reduce(
    (total, [etiqueta, puntos]) =>
      total + puntos * (juego.etiquetas[etiqueta] ?? 0),
    0,
  );

  const magnitudUsuario = Math.hypot(...Object.values(perfil));
  const magnitudJuego = Math.hypot(...Object.values(juego.etiquetas));

  if (magnitudUsuario === 0 || magnitudJuego === 0) return 0;

  return coincidencia / (magnitudUsuario * magnitudJuego);
}

// Toma los mejores sin repetir saga (no sabemos cuántos revisaremos → while)
function elegirRecomendados(juegosOrdenados, cantidad) {
  const recomendados = [];
  const sagasUsadas = new Set();
  let i = 0;

  while (recomendados.length < cantidad && i < juegosOrdenados.length) {
    const juego = juegosOrdenados[i];

    if (!sagasUsadas.has(juego.saga)) {
      recomendados.push(juego);
      sagasUsadas.add(juego.saga);
    }

    i++;
  }

  return recomendados;
}

function recomendarJuegos(perfil) {
  const candidatos = filtrarJuegos(
    cuestionario.juegos,
    cuestionario.estadoTest,
  );

  const ordenados = candidatos
    .map((juego) => ({ ...juego, puntaje: puntuarJuego(perfil, juego) }))
    .sort((a, b) => b.puntaje - a.puntaje);

  return elegirRecomendados(ordenados, CANTIDAD_RECOMENDADOS);
}

// ===== Final =====
function finalizarCuestionario() {
  const perfil = calcularPerfil();
  const recomendados = recomendarJuegos(perfil);

  sessionStorage.setItem("perfil", JSON.stringify(perfil));

  elementos.cuestionario.hidden = true;
  elementos.resultado.hidden = false;
  mostrarRecomendaciones(recomendados);

  elementos.tituloResultado.focus();
}

function mostrarRecomendaciones(juegos) {
  elementos.detalleResultado.replaceChildren();

  if (juegos.length === 0) {
    elementos.detalleResultado.textContent =
      "No encontramos juegos para recomendarte todavía.";
    return;
  }

  juegos.forEach((juego) => {
    elementos.detalleResultado.append(crearTarjetaJuego(juego));
  });
}

function crearTarjetaJuego(juego) {
  const tarjeta = document.createElement("article");
  tarjeta.className = "tarjeta-juego";

  // Algunos juegos aún no tienen imagen (imagen: null)
  if (juego.imagen) {
    const imagen = document.createElement("img");
    imagen.className = "imagen-juego";
    imagen.src = juego.imagen;
    imagen.alt = `Portada de ${juego.titulo}`;
    tarjeta.append(imagen);
  }

  const titulo = document.createElement("h3");
  titulo.className = "titulo-juego";
  titulo.textContent = juego.titulo;

  const descripcion = document.createElement("p");
  descripcion.className = "descripcion-juego";
  descripcion.textContent = juego.descripcion;

  tarjeta.append(titulo, descripcion);
  return tarjeta;
}

function mostrarError(mensaje) {
  elementos.estado.hidden = false;
  elementos.estado.textContent = mensaje;
  elementos.cuestionario.hidden = true;
}

// ===== Eventos =====
elementos.opciones.addEventListener("click", (evento) => {
  const boton = evento.target.closest("button[data-opcion]");
  if (!boton) return;

  responder(Number(boton.dataset.opcion));
});

elementos.botonAtras.addEventListener("click", preguntaAnterior);

iniciarCuestionario();
