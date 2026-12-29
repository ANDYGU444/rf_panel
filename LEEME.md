# RF Panel

Clientes, cobros, tareas, calendario y chat de RF Creative Studio, para Andy y Jordi.

**Probarla ya:** abre `rf-panel/index.html` con doble clic. Andy entra con `1234` y Jordi con `5678`. En Inicio puedes cargar datos de ejemplo. Así todo queda solo en ese navegador.

## Ponerla en línea

Se usan dos repositorios: uno público con la app (sin datos) y otro privado con los datos.

### 1. La app
1. En GitHub crea un repositorio **público** llamado `rf-panel`, solo para el panel.
2. Sube **el contenido** de la carpeta `rf-panel` (que `index.html` quede en la raíz). No subas este LEEME: trae las claves de prueba.
3. Settings > Pages > Deploy from a branch > `main` y `/ (root)` > Save.
4. En uno o dos minutos la app queda en `https://andygu444.github.io/rf-panel/`.

### 2. Los datos
Crea otro repositorio, **privado**, llamado `rf-panel-datos`. Puede quedar vacío: la app crea los archivos. Si por error es público, la app se niega a conectarse.

### 3. Las llaves
Desde la cuenta de Andy se crean **dos**, una por persona. Jordi no necesita cuenta de GitHub.

1. Foto de perfil > Settings > Developer settings > Personal access tokens > **Fine-grained tokens** > Generate new token.
2. Nombre: `RF Panel Andy` (y luego otra: `RF Panel Jordi`). Elige el vencimiento y anótalo.
3. Repository access: **Only select repositories** > `rf-panel-datos`.
4. Permissions > Repository permissions > **Contents: Read and write**. Nada más.
5. Copia la llave (`github_pat_...`): GitHub la muestra una sola vez.

Quien tenga la llave puede leer y cambiar los datos. No la subas a ningún repositorio ni la dejes en un chat; lo mejor es pegarla en persona en el dispositivo de Jordi. Si se pierde un celular, borra solo esa llave en GitHub.

### 4. Conectar cada dispositivo
1. Entra a la app > Ajustes > Datos compartidos.
2. Escribe `ANDYGU444/rf-panel-datos`, pega la llave y toca **Conectar**.
3. Cambia la contraseña de prueba en Ajustes.
4. Instálala:
   - **iPhone:** ábrela en Safari > Compartir > **Agregar a pantalla de inicio**.
   - **Android:** en Chrome, botón **Instalar** en Inicio o en Ajustes.
   - **Computadora:** en Chrome o Edge, botón **Instalar** o el ícono en la barra de direcciones.

   En iPhone, instálala primero y conecta GitHub ya dentro de la app instalada: guarda sus datos aparte de Safari.

Conecta primero el dispositivo de Andy y después el de Jordi. Si cargaste el ejemplo, bórralo en Ajustes > Respaldo.

## Opcional: app de Android con widgets y avisos

Solo si quieren widgets, o avisos con la app cerrada. Para lo demás basta la versión instalada desde el navegador. Usen una de las dos en cada celular, para no confundirse.

1. Pasa `RF_Panel.apk` al celular y ábrelo. Android pide permitir la instalación desde esa app (Archivos, WhatsApp, Chrome); acéptalo solo para instalar. Puede salir un aviso de Play Protect porque la app no viene de la tienda.
2. Entra con tu usuario y **permite las notificaciones**.
3. Conecta GitHub en Ajustes, igual que en el paso 4 de arriba. El APK guarda sus datos aparte de la página, así que hay que conectarlo aunque ya usaras la web en ese celular.
4. Pon los widgets que quieras: Ajustes > **Widgets**. O mantén presionada la pantalla de inicio > Widgets > RF Panel.

- **Recordatorios:** `+` agrega, el círculo marca como hecho (o suma una unidad si es por cantidad) y tocar el texto abre la app.
- **Calendario:** el mes con una barra por tipo (violeta fechas, azul tareas, naranja entregas, verde cobros). Las flechas cambian de mes y tocar un día lo abre.
- **Chat:** los últimos mensajes. «Escribe un mensaje» responde sin abrir la app y la flecha circular busca mensajes nuevos. Con la app cerrada, también avisa cuando el otro escribe.

Si ya tenías una versión anterior, instala la nueva encima: conserva la sesión y los datos.

**Si los avisos llegan tarde** (pasa en Xiaomi, Samsung, Huawei, Oppo): Ajustes del celular > Aplicaciones > RF Panel > Batería > **Sin restricciones**.

## Cómo funciona

- **Avance de hoy:** promedio de las tareas que vencen hoy más las atrasadas sin terminar. Una tarea de 4 imágenes con 3 hechas vale 75 %. Cada uno marca lo suyo; las tareas de «Los dos» las marca cualquiera.
- **Recordatorios:** es la misma lista de trabajos. Lo que agregas en el widget o en Recordatorios queda en Tareas, y las tareas, entregas, inicios de proyecto, fechas y cobros con fecha aparecen solos en Recordatorios y en el widget.
- **Avisos** (cada uno pone sus horas en Ajustes): a las 6:00 p. m. lo de mañana, a las 8:00 a. m. lo de hoy, a las 4:00 p. m. lo que falta para terminar la jornada, y a la hora exacta los que tengan hora.
- **Avance de un proyecto:** promedio de sus tareas.
- **Cobro mensual:** al marcarlo pagado se crea el del mes siguiente.
- **Si los dos editan a la vez,** la app junta los cambios. Si tocaron exactamente el mismo dato, queda el último en guardarse.
- **Sin internet** se puede seguir trabajando; los cambios se envían al volver.
- **Los cambios del otro** llegan en unos 3 a 5 segundos con el chat abierto y unos 20 en las demás pantallas.
- **Historial:** cada guardado queda en el repositorio privado, así que se puede recuperar una versión anterior.

## Límites que conviene saber

- La contraseña evita que alguien entre a la app en tu dispositivo, pero los datos guardados en él no están cifrados. Lo que protege los datos en internet es el repositorio privado y la llave.
- En Android con el APK, los avisos llegan aunque la app esté cerrada. En la página web (iPhone o computadora) llegan solo con la app abierta o en segundo plano.
- Lo que cambia o escribe el otro llega a los widgets cuando Android lo permite: cada 15 minutos o más, justo antes de cada aviso, al abrir la app o al tocar la flecha de actualizar.
- Los widgets son solo para Android. En iPhone haría falta una app de la App Store.
- WhatsApp y correo abren el mensaje ya escrito; ustedes tocan enviar.

## Si cambias el código
Sube el número de `VERSION` en `sw.js` para que los dispositivos reciban la versión nueva.

Hecho por [RF](https://rfcreativestudio.com/)
