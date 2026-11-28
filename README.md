<p align="center">
  <img src="docs/brand/logo.png" alt="Nocteca" width="88" />
</p>

<h1 align="center">Nocteca</h1>

<p align="center">
  <strong>Biblioteca personal de videojuegos, libros y cine</strong><br />
  Reseñas propias, notas honestas y capturas reales — sin ruido social.
</p>

<p align="center">
  <a href="https://duario.alwaysdata.net/nocteca/"><img src="https://img.shields.io/badge/demo-en%20vivo-e85a2a?style=flat-square" alt="Demo" /></a>
  <img src="https://img.shields.io/badge/stack-React%2019%20%2B%20TypeScript-111111?style=flat-square" alt="Stack" />
  <img src="https://img.shields.io/badge/platforms-Web%20%7C%20Android%20%7C%20Desktop-111111?style=flat-square" alt="Platforms" />
  <img src="https://img.shields.io/badge/license-MIT-111111?style=flat-square" alt="MIT" />
</p>

---

<p align="center">
  <img src="docs/screenshots/01-gate.png" alt="Nocteca — portada" width="560" />
</p>

<p align="center">
  <img src="docs/screenshots/02-library.png" alt="Nocteca — biblioteca" width="100%" />
</p>

<p align="center">
  <img src="docs/screenshots/03-detail.png" alt="Nocteca — ficha" width="100%" />
</p>

## ¿Para qué es?

Nocteca es mi **archivo personal de partidas, lecturas y cine**: una web (y app) donde guardo lo que he jugado o consumido, con **nota propia**, **reseña escrita por mí** y **capturas reales**.

No es una red social ni un clon de Letterboxd/Backloggd. Es un sitio sobrio, local-first en espíritu, pensado para **consultar y cuidar una colección** — no para publicar likes.

La demo pública vive en  
**[duario.alwaysdata.net/nocteca](https://duario.alwaysdata.net/nocteca/)**.

## Qué puedes hacer

- **Tres secciones** — Videojuegos, Libros y Cine, con la misma UX
- **Portada (gate)** — entrada con marca, perfil y acceso directo a cada sección
- **Cuadrícula de portadas** — densidad configurable, búsqueda, filtro por plataforma y ordenación
- **Ficha detallada** — carátula, nota, reseña en markdown y galería de capturas
- **Sincronización** — el propietario edita y los cambios suben a un snapshot en servidor
- **Visitantes en solo lectura** — la web pública no expone herramientas de edición
- **Android** — APK WebView con la misma interfaz y datos remotos
- **Desktop (opcional)** — shell Tauri para trabajar contra una carpeta local

## Cómo está hecha

| Capa | Tecnología |
|------|------------|
| UI | React 19 + TypeScript |
| Routing | React Router |
| Build web | Vite 8 |
| Estilos | CSS propio (tokens, tipografía Exo 2 / Manrope) |
| Sync / API | PHP ligero en Alwaysdata (`nocteca-sync`) |
| Datos públicos | Snapshot JSON + medios en `/snapshot` |
| Desktop | Tauri 2 |
| Android | Web2Android (WebView empaquetado) |

Arquitectura breve:

1. El **owner** autentica y muta la biblioteca (localStorage + push al servidor).
2. El servidor materializa un **`library.json` / `profile.json`** y media.
3. Visitantes y la APK **leen el snapshot** (CORS habilitado para el WebView).

## Uso rápido

### Requisitos

- Node.js 20+
- (Opcional) Rust + Tauri si quieres el cliente desktop

### Desarrollo

```bash
cp .env.example .env   # define NOCTECA_ADMIN_SECRET si vas a editar
npm install
npm run dev            # http://localhost:1420
```

En local, `VITE_BASE=/` basta. En producción en Alwaysdata se usa `VITE_BASE=/nocteca/`.

### Build web

```bash
npm run build
```

### Desktop

```bash
npm run tauri dev
npm run tauri:build
```

### Admin

1. Copia `.env.example` → `.env` y define `NOCTECA_ADMIN_SECRET`
2. Entra en `/admin/login`
3. Visitantes: solo lectura

> El secreto **nunca** se sube al repo ni se embebe en el bundle público.

## Estructura del repo

```
src/                 App React (gate, biblioteca, ficha, perfil, sync)
public/              Assets estáticos, covers, snapshot
server/              Endpoint PHP de sincronización
android-wrapper/     Configuración del wrapper Android
src-tauri/           Shell desktop Tauri
docs/                Marca y capturas para este README
```

## Privacidad y criterio de producto

- Las reseñas y notas son **personales**; no hay feed ni comentarios.
- La edición queda detrás de autenticación de propietario.
- Medios y textos viven en tu hosting; la APK solo los consume.

## Autor

**Miguel Soto Blanco** ([@xMiguelSBx](https://x.com/xMiguelSBx))  
Portfolio: [miguelsb-dev.github.io](https://miguelsb-dev.github.io/)

---

<p align="center">
  <sub>Hecho con cuidado, sin plantillas genéricas.</sub>
</p>
