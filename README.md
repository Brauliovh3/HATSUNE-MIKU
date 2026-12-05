<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=12,20,24&height=200&section=header&text=HATSUNE%20MIKU%20BOT&fontSize=48&fontColor=ffffff&animation=fadeIn&fontAlignY=38&desc=Proyecto%20reactivado%20%E2%80%A2%20Seguimos%20adelante&descAlignY=60&descSize=18" width="100%"/>

<img src="https://i.pinimg.com/736x/0c/1e/f8/0c1ef8e804983e634fbf13df1044a41f.jpg" width="260"/>

<br/><br/>

![](https://img.shields.io/badge/ESTADO-REACTIVADO-%2300e5ff?style=for-the-badge&labelColor=0d0d0d)
![](https://img.shields.io/badge/%C3%9ALTIMA_VERSI%C3%93N-3.0-%2300e5ff?style=for-the-badge&labelColor=0d0d0d)
![](https://img.shields.io/badge/MANTENIMIENTO-REACTIVADO-%23bf00ff?style=for-the-badge&labelColor=0d0d0d)

[![GitHub Stars](https://img.shields.io/github/stars/Brauliovh3/HATSUNE-MIKU?style=flat-square&labelColor=0d0d0d&color=ff007f&logo=github&logoColor=white)](https://github.com/Brauliovh3/HATSUNE-MIKU/stargazers)
[![GitHub Forks](https://img.shields.io/github/forks/Brauliovh3/HATSUNE-MIKU?style=flat-square&labelColor=0d0d0d&color=00e5ff&logo=github&logoColor=white)](https://github.com/Brauliovh3/HATSUNE-MIKU/network/members)
[![GitHub Issues](https://img.shields.io/github/issues/Brauliovh3/HATSUNE-MIKU?style=flat-square&labelColor=0d0d0d&color=bf00ff&logo=github&logoColor=white)](https://github.com/Brauliovh3/HATSUNE-MIKU/issues)

<br/>

<img src="https://readme-typing-svg.demolab.com?font=Fira+Code&weight=600&size=20&pause=1800&color=FF007F&center=true&vCenter=true&width=620&lines=Gracias+por+ser+parte+de+esto+%F0%9F%8E%B5;Un+bot+nacido+para+traer+la+magia+de+Miku;El+concierto+contin%C3%BAa%2C+la+m%C3%BAsica+queda" alt="Typing SVG"/>

</div>

---

<div align="center">

### 〔 AVISO IMPORTANTE 〕

</div>

> [!IMPORTANT]
> **Este proyecto ha sido reactivado y vuelve a recibir mantenimiento y actualizaciones.**
> El código permanece público para la comunidad. Algunas funciones pueden requerir ajustes mientras WhatsApp y sus librerías cambian con frecuencia.

---

<div align="center">

### 〔 QUÉ ES HATSUNE MIKU BOT 〕

</div>

**Hatsune Miku Bot** es una herramienta de automatización para WhatsApp que lleva el encanto de Miku a los chats. Construido sobre el núcleo de **Baileys**, funciona en tiempo real con módulos de IA, protección de grupos y entretenimiento.

Empezó como un proyecto personal y terminó convirtiéndose en una pequeña comunidad. Cada comando, cada sticker y cada bienvenida personalizada tuvo detrás horas de trabajo, pruebas y mucha curiosidad.

---

<div align="center">

### 〔 FUNCIONES DEL PROYECTO 〕

</div>

| Módulo | Qué ofrece |
|:--|:--|
| 🎙️ **Voz & Texto** | Respuestas multimedia en tiempo real |
| 🛡️ **Gestión de Grupos** | Administración, permisos y configuración |
| 🚫 **Anti-Spam** | Anti-links, anti-flood y anti-delete |
| 👋 **Bienvenidas** | Mensajes dinámicos con imagen personalizada |
| 🤖 **IA Conversacional** | SimSimi + módulo propio |
| 🖼️ **Motor de Stickers** | Desde imágenes, videos, GIFs y URLs |
| 🎮 **RPG & Juegos** | Minijuegos, economía y ranking |
| 🎧 **Descargas de YouTube** | Música y video en alta calidad |
| 🔒 **Módulos Secretos** | Quedaron en el tintero... tal vez algún día |

---

<div align="center">

### 〔 LÍNEA DE TIEMPO 〕

</div>

```text
 ┌─ 🌱 INICIO ─────────  Primer comando funcionando. Todo parecía imposible.
 │
 ├─ 🚀 CRECIMIENTO ────  Llegan los primeros grupos, los primeros usuarios
 │                       y las primeras estrellas en GitHub.
 │
 ├─ ⚡ VERSIÓN 3.0 ────  IA, RPG, stickers, descargas y protección de grupos.
 │                       El punto más alto del proyecto.
 │
 └─ 💙 REACTIVACIÓN ───  El proyecto vuelve a la vida. Seguimos adelante.
```

> *Puedes reemplazar los textos de cada etapa con fechas y anécdotas reales de tu proyecto.*

---

<div align="center">

### 〔 RECUERDOS 〕

</div>

- 🎵 La emoción de ver al bot responder por primera vez.
- 🐛 Las noches depurando errores que al final eran una coma.
- 👥 Los grupos que lo usaron y las personas que lo disfrutaron.
- 💬 Los mensajes de ayuda, las ideas nuevas y las sugerencias de la comunidad.
- ⭐ Cada estrella, fork y reporte: gracias, de verdad.

<div align="center">

*«Todo gran concierto termina, pero la música sigue sonando en quien la vivió.»*

</div>

---

<div align="center">

### 〔 ¿QUIERES REVIVIRLO? 〕

</div>

El código sigue disponible. Si quieres probarlo o crear tu propia versión, estos son los pasos que se usaban en **Termux**.

### Variables de entorno

Para desarrollo local, copia `.env.example` como `.env` y completa `ALYACORE_API_KEY`. `npm start` carga ese archivo automáticamente. En el servidor también puedes definir `ALYACORE_API_KEY` en el panel de variables de entorno; esa configuración tiene prioridad sobre `.env`. El archivo `.env` está excluido de Git, así que nunca subas la clave real ni la escribas en `.env.example`.

La clave se envía a AlyaCore como parámetro `key` por HTTPS, tal como requiere su API. Los errores que se muestran o registran en los comandos filtran ese parámetro y el valor de la clave.

<details>
<summary><b>📦 Ver guía de instalación (legado)</b></summary>

<br/>

**1 —** Actualiza los paquetes base
```sh
pkg update && pkg upgrade
```

**2 —** Instala Git y Node.js
```sh
pkg install git nodejs
```

**3 —** Clona el repositorio
```sh
git clone https://github.com/Brauliovh3/HATSUNE-MIKU.git
```

**4 —** Entra al directorio
```sh
cd HATSUNE-MIKU
```

**5 —** Instala las dependencias
```sh
npm install
```

**6 —** Inicia el bot
```sh
npm start
```

> ⚡ **Termux recomendado →** [Descargar APK](https://files.catbox.moe/b6z9ml.apk)
> ⚡ Al iniciar, se generará un código de vinculación para WhatsApp Web.

> [!WARNING]
> El proyecto está reactivado. Si algo falla, reporta el problema para revisar dependencias y adaptar el código.

</details>

---

<div align="center">

### 〔 HOSTING QUE ACOMPAÑÓ AL PROYECTO 〕

<br/>

<img src="https://files.catbox.moe/jp01uz.jpeg" width="440"/>

<br/><br/>

Si quieres montar tu propio bot 24/7, este fue el hosting recomendado en su momento.

[![AKIRAX HOST](https://img.shields.io/badge/%F0%9F%8C%90_AKIRAX_HOST-Visitar-%23ff007f?style=for-the-badge&labelColor=000000)](https://home.akirax.net)

</div>

---

<div align="center">

### 〔 CONTACTO 〕

El proyecto está reactivado y la comunidad sigue aquí.

<br/>

[![SOPORTE](https://img.shields.io/badge/%F0%9F%92%AC_Contacto-WhatsApp-25D366?style=for-the-badge&labelColor=000000)]()
[![COMUNIDAD](https://img.shields.io/badge/%F0%9F%91%A5_Grupo_Comunidad-%C3%9Anete-25D366?style=for-the-badge&labelColor=000000)](https://chat.whatsapp.com/JrikzVgD7LOLKsfCPVESgk)

</div>

---

<div align="center">

### 〔 ESTADÍSTICAS 〕

[![Stats](https://github-readme-stats.vercel.app/api?username=Brauliovh3&show_icons=true&count_private=true&theme=radical&bg_color=0d0d0d&border_color=ff007f&title_color=00e5ff&icon_color=ff007f&text_color=ffffff)](https://github.com/Brauliovh3)

[![GitHub Streak](https://streak-stats.demolab.com?user=Brauliovh3&theme=radical&background=0d0d0d&border=ff007f&ring=00e5ff&fire=ff007f&currStreakLabel=00e5ff)](https://github.com/Brauliovh3)

[![Activity Graph](https://github-readme-activity-graph.vercel.app/graph?username=Brauliovh3&bg_color=0d0d0d&color=00e5ff&line=ff007f&point=bf00ff&area=true&hide_border=false&border_color=ff007f)](https://github.com/Brauliovh3)

</div>

---

<div align="center">

### 〔 DESARROLLADOR 〕

<img src="https://github.com/Brauliovh3.png" width="110"/>

**( ㅎㅊ D E P O O L ㅊㅎ )**

*Creador & Mantenedor*

[![GITHUB](https://img.shields.io/badge/GitHub-Brauliovh3-%23bf00ff?style=flat-square&labelColor=000000&logo=github)](https://github.com/Brauliovh3)

<br/>

### 💙 Gracias por todo

A quienes lo usaron, lo probaron, lo reportaron y lo compartieron:
**este proyecto sigue creciendo gracias a ustedes.**

<br/>

*🎵 Trayendo la magia de Miku a WhatsApp, mientras duró · © [BVH3 INDUSTRIES](https://bvh3-industries.vercel.app)*

<br/>

[![BVH3 INDUSTRIES](https://img.shields.io/badge/%C2%AE_BVH3_INDUSTRIES-bvh3--industries.vercel.app-%2300e5ff?style=for-the-badge&labelColor=0d0d0d)](https://bvh3-industries.vercel.app)

![](https://img.shields.io/badge/Hecho_con-%F0%9F%92%99-0d0d0d?style=flat-square)

<img src="https://capsule-render.vercel.app/api?type=waving&color=gradient&customColorList=12,20,24&height=120&section=footer" width="100%"/>

</div>
