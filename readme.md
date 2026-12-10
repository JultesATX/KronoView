# KronoView

KronoView es una interfaz web responsiva inspirada en pantallas de reloj y sistemas operativos móviles. Reproduce una carátula principal, una pantalla de inicio tipo widgets, apps integradas y controles rápidos con una estética **Crystal/Liquid Glass**.

El proyecto no requiere compilación ni dependencias de npm: se ejecuta directamente con los archivos estáticos de este repositorio.

## Funciones implementadas

- **Carátulas de reloj:** estilos fluido, digital, analógico y clima.
- **Personalización:** selección y reordenamiento de carátulas, fondos incluidos o fotos propias, acentos de color y ajustes de brillo.
- **Pantalla de inicio:** cuadrícula reorganizable mediante arrastre tras una pulsación prolongada, con orden persistente y opción de restaurar el diseño.
- **Reloj completo:** alarma, posponer, cronómetro, temporizadores y reloj mundial.
- **Calendario:** vista mensual y agenda vinculada a las tareas con fecha guardadas en la app de recordatorios.
- **Recordatorios:** tareas locales o sincronización opcional con Todoist, listas, prioridades y fechas límite.
- **Clima:** ubicación actual por navegador/IP, ubicaciones guardadas, unidades Celsius/Fahrenheit y pronóstico horario y diario.
- **Escenas meteorológicas animadas:** cielo dinámico para lluvia, nieve, tormenta, día, atardecer y noche en canvas.
- **Modo sueño:** horario de activación, detección de reposo, atenuación y mantenimiento opcional de la pantalla.
- **Centro de Control:** brillo, tema, luz nocturna, pantalla completa, pantalla siempre activa, modos de concentración y acceso rápido.
- **Ajustes locales:** nombre y foto de perfil, tema claro/oscuro/automático, formato 12/24 horas, Crystal Glass y restablecimiento.

## Arquitectura

```text
index.html                 Estructura HTML, vistas, modales y carga de scripts
styles.css                 Punto de entrada de las hojas de estilo
css/
  tokens.css               Variables visuales
  shell-and-glass.css      Marco global y superficies
  watch-face.css           Carátulas del reloj
  homeview.css             Pantalla de inicio
  app-*.css                Estilos de cada aplicación
js/
  core/
    store.js               Preferencias, alarmas y almacenamiento local
    system.js              Arranque, eventos, navegación y controles de sistema
    liquid-glass.js        Efectos visuales Crystal/Liquid Glass
  apps/
    clock-faces.js         Gestión y personalización de carátulas
    watch-faces-order.js   Orden persistente de carátulas
    alarms-timer.js        Alarmas, cronómetro, temporizador y hora mundial
    reminders.js           Recordatorios locales y API de Todoist
    calendar.js            Calendario basado en tareas programadas
    weather.js             Datos y opciones de clima
    sky-canvas.js          Animación meteorológica en canvas
    sleep-mode.js          Temporización y estados de reposo
    homeview-grid.js       Interacciones de la pantalla de inicio
manifest.json              Metadatos del manifiesto web
images/walpaper_0.png      Fondo predeterminado
weather.js                 Archivo meteorológico auxiliar; no es cargado por index.html
```

Los módulos se cargan directamente desde [index.html](index.html) en orden mediante etiquetas `<script>`. No existe un proceso de compilación ni se generan módulos de paquetes.

## Ejecución local

Usa siempre un servidor HTTP. Abrir `index.html` mediante `file://` puede bloquear `fetch`, geolocalización y algunas funciones del navegador.

### VS Code

1. Abre la carpeta del proyecto.
2. Usa una extensión de Live Server o inicia un servidor estático.
3. Accede a la URL local que indique el servidor.

### Node.js

Con Node.js instalado:

```bash
npx serve .
```

### Python

```bash
python -m http.server 8080
```

Después abre `http://localhost:8080`.

La geolocalización funciona en `localhost` o en sitios HTTPS. En HTTP no seguro, el navegador puede denegar el acceso e utilizar un dato aproximado según el IP.

## Servicios externos

### Open-Meteo

El clima se consulta a [Open-Meteo](https://open-meteo.com/) mediante HTTPS. Las respuestas se cachean localmente durante 10 minutos para reducir solicitudes y conservar datos disponibles cuando no hay conexión.

### ipapi

Para la ubicación aproximada por IP se usa `https://ipapi.co/json/` como alternativa. También se permite consultar la ubicación mediante Geolocation API del navegador.

### Todoist

La app puede funcionar sin cuenta. Cuando se proporciona un API token, las tareas y listas se sincronizan con la API REST v1 de Todoist.

- Sin token: modo local y caché existente.
- Con token: lectura y modificación de proyectos y tareas en Todoist.
- El token se guarda en `localStorage` dentro del navegador.
- No utilices un token compartido ni lo publiques en el repositorio.

La interfaz no incluye actualmente OAuth ni un backend seguro para el token.

## Almacenamiento y privacidad

La mayoría de datos se almacenan en `localStorage` del navegador: preferencias, carátulas, orden, alarmas, caché de tareas, caché meteorológica y perfil. La foto de perfil se optimiza y conserva localmente.

Estos datos no se envían a un servidor propio porque el proyecto no incluye backend. Sin embargo, las solicitudes externas descritas pueden recibir la ubicación necesaria para devolver el clima o verificar y sincronizar la cuenta de Todoist.

KronoView está pensado para el equipo actual; cambiar de navegador, perfil o dispositivo no comparte automáticamente su estado local.

## Manifiesto y despliegue

`manifest.json` contiene nombre, orientación y metadatos visuales de la aplicación. Actualmente [index.html](index.html) no enlaza el manifiesto y el repositorio no incluye un `service-worker.js`; por ello no conviene presentar esta versión como PWA instalable/offline completa hasta añadir ambos elementos.

Sí puede desplegarse como sitio estático en GitHub Pages, Netlify, Vercel u otro hosting equivalente. GitHub Pages sirve los archivos desde una subruta, así que todas las referencias actuales deben mantener rutas relativas.

## Navegadores compatibles

Se recomienda un navegador moderno basado en Chromium, Firefox o Safari. Algunas funciones son progresivas y pueden no estar disponibles:

- Pantalla siempre activa: Web Screen Wake Lock.
- Geolocalización: permisos y HTTPS/localhost.
- Pantalla completa: puede requerir una acción directa del usuario.
- Canvas y animaciones: compatibilidad general con navegadores modernos.

## Estructura de desarrollo

No hay empaquetador ni proceso de construcción. Los cambios deben hacerse directamente en HTML, CSS o JavaScript y probarse en un servidor local.

Para contribuir:

1. Crea una rama a partir de la rama principal.
2. Mantén rutas relativas y no dependas de variables globales fuera de los módulos existentes.
3. Prueba navegación, modales, almacenamiento, clima y sincronización sin token antes de abrir un cambio.
4. Verifica la vista en tamaño móvil y escritorio, especialmente las aplicaciones con canvas y el Centro de Control.

## Autor

Desarrollado por **Atomix** (`JultesATX`).
