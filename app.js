const estadoTest = {
  ruta: null,
  genero: null,
  referente: null,
  rasgo: null,
};

function inicializarIndex() {
  const banner = document.getElementById("banner");
  const botonInicio = document.getElementById("boton-inicio");
  const opcionesTest = document.getElementById("opciones-test");

  botonInicio.addEventListener("click", function () {
    banner.style.display = "none";
    botonInicio.style.display = "none";

    mostrarPantalla("inicio", opcionesTest);
  });

  opcionesTest.addEventListener("click", function (evento) {
    manejarSeleccionIndex(evento, opcionesTest);
  });
}

function mostrarPantalla(pantalla, contenedor) {
  switch (pantalla) {
    case "inicio":
      contenedor.innerHTML = `
        <h2 class="subtitulo-opciones">
          Tu próxima aventura te espera
        </h2>

        <button
          type="button"
          class="boton-test boton-ruta"
          data-pantalla="gustos"
        >
          Descubre nuevas aventuras en base a tus gustos
        </button>

        <button
          type="button"
          class="boton-test boton-ruta"
          data-pantalla="personalidad"
        >
          Avanza a nuevas aventuras acorde a tu personalidad
        </button>
      `;
      break;

    case "gustos":
      contenedor.innerHTML = `
        <h2 class="subtitulo-opciones">
          Basado en tus preferencias
        </h2>

        <button
          type="button"
          class="boton-test"
          data-pantalla="accion"
        >
          Acción
        </button>

        <button
          type="button"
          class="boton-test"
          data-pantalla="terror"
        >
          Terror
        </button>

        <button type="button" class="boton-test">
          Aventura
        </button>

        <button type="button" class="boton-test">
          Simulación
        </button>
      `;
      break;

    case "terror":
      contenedor.innerHTML = `
        <h2 class="subtitulo-opciones">
          Escoge tu referente de terror
        </h2>

        <div class="lista-referentes">
          <button
            type="button"
            class="tarjeta-referente"
            data-referente="resident-evil"
          >
            <img
              class="imagen-referente"
              src="estilo/assets/Resident Evil.jpg"
              alt="Portada de Resident Evil"
            />

            <span class="nombre-referente">
              Resident Evil
            </span>
          </button>

          <button
            type="button"
            class="tarjeta-referente"
            data-referente="silent-hill"
          >
            <img
              class="imagen-referente"
              src="estilo/assets/Silent hill.jpg"
              alt="Portada de Silent Hill"
            />

            <span class="nombre-referente">
              Silent Hill
            </span>
          </button>
        </div>
      `;
      break;

    case "accion":
      contenedor.innerHTML = `
        <h2 class="subtitulo-opciones">
          Escoge tu referente de acción
        </h2>

        <div class="lista-referentes">
          <button
            type="button"
            class="tarjeta-referente"
            data-referente="devil-may-cry"
          >
            <img
              class="imagen-referente"
              src="https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/601150/library_600x900_2x.jpg"
              alt="Portada de Devil May Cry"
            />

            <span class="nombre-referente">
              Devil May Cry
            </span>
          </button>

          <button
            type="button"
            class="tarjeta-referente"
            data-referente="god-of-war"
          >
            <img
              class="imagen-referente"
              src="https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1593500/library_600x900_2x.jpg"
              alt="Portada de God of War"
            />

            <span class="nombre-referente">
              God of War
            </span>
          </button>
        </div>
      `;
      break;

    case "personalidad":
      contenedor.innerHTML = `
        <h2 class="subtitulo-opciones">
          Basado en tu forma de ser
        </h2>

        <button type="button" class="boton-test" data-rasgo="retos">
          Amante de los retos
        </button>

        <button type="button" class="boton-test" data-rasgo="curioso">
          Curioso
        </button>

        <button type="button" class="boton-test" data-rasgo="adrenalina">
          Amante de la adrenalina
        </button>

        <button type="button" class="boton-test" data-rasgo="historias">
          Apasionado de grandes historias
        </button>
      `;
      break;

    default:
      contenedor.innerHTML = "";
  }
}

function manejarSeleccionIndex(evento, contenedor) {
  const boton = evento.target.closest("button");
  if (!boton) return;

  const { pantalla, referente, rasgo } = boton.dataset;

  if (pantalla) {
    switch (pantalla) {
      case "gustos":
      case "personalidad":
        estadoTest.ruta = pantalla;
        estadoTest.genero = null;
        estadoTest.referente = null;
        estadoTest.rasgo = null;
        break;

      case "terror":
      case "accion":
        estadoTest.genero = pantalla;
        break;

      default:
        return;
    }

    mostrarPantalla(pantalla, contenedor);
    return;
  }

  if (referente) {
    estadoTest.referente = referente;
  } else if (rasgo) {
    estadoTest.rasgo = rasgo;
  } else {
    return;
  }

  guardarSeleccionInicial();
}

function guardarSeleccionInicial() {
  sessionStorage.setItem("estadoTest", JSON.stringify(estadoTest));

  window.location.href = "cuestionario.html";
}

inicializarIndex();
