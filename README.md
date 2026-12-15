# ✨ Design X — AI Visual Design & Code Studio

<p align="center">
  <img src="public/icon.svg" alt="Design X logo" width="96" />
</p>

<h3 align="center">🎨 Design ideas into interactive experiences — with AI.</h3>

<p align="center">
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" />
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-5%2B-3178C6?logo=typescript&logoColor=white" />
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white" />
  <img alt="Google Gemini" src="https://img.shields.io/badge/AI-Google%20Gemini-8E75B2?logo=googlegemini&logoColor=white" />
  <img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss&logoColor=white" />
  <img alt="License" src="https://img.shields.io/badge/License-Not%20specified-lightgrey" />
</p>

**Design X** is an AI-assisted visual design and prototyping workspace. It brings a visual canvas, interactive prototypes, a voice-driven design assistant, live preview tools, and code-generation utilities into one application.

> 🚀 Describe what you want to build, shape it on the canvas, preview it, and continue refining the result.

## 🖼️ Screenshots

### Design X — AI Prototyping Workspace
![Design X AI Prototyping Workspace](public/assets/aistudio/DesignX_AI_Prototyping_Workspace_91147fa4.png)

### Neon Design Studio Interface
![Design X Neon Design Studio](public/assets/aistudio/DesignX_Neon_Design_Studio_Interface_09d5af71.png)

## 🌟 Main Features

- 🎨 **Visual design canvas** — create and arrange interface elements in a visual workspace.
- 🧩 **Reusable UI elements** — work with components such as headings, text, buttons, cards, and other interface blocks.
- 🤖 **AI design assistance** — use Gemini-powered assistance for design and build workflows.
- 🎙️ **Voice design assistant (Jarvis)** — send spoken design instructions in supported languages; the server converts the transcript into structured design actions.
- 📱 **Multi-device layouts** — work with mobile, tablet, laptop, and desktop frame sizes.
- 👀 **Live prototype preview** — preview your design and interactive prototype.
- 💻 **Code Studio** — inspect and work with generated project code.
- 🐞 **Bug Finder** — review code or project issues with the available analysis workflow.
- 🔗 **Live sharing** — share a prototype with a generated QR/link workflow.
- 🗂️ **Project and file tools** — browse project files and manage design work.
- 🧰 **Developer utilities** — includes terminal, find/replace, URL reverse-engineering, and MCP-related interface tools.
- 📲 **PWA support** — installable app support is configured in the project.

## 🧱 Tech Stack

| Area | Technology |
|---|---|
| Frontend | React 19, TypeScript |
| Build tooling | Vite 8 |
| Styling | Tailwind CSS 4 |
| Icons and motion | Lucide React, Motion |
| AI integration | Google GenAI SDK (Gemini) |
| Backend | Node.js, Express, TypeScript |
| Realtime communication | WebSocket |
| Database integration | PostgreSQL, Drizzle ORM |
| Authentication / cloud services | Firebase |
| Utilities | QRCode, JSZip, DOMPurify |

## ⚙️ Getting Started

### 1. Prerequisites

- Node.js (use a current LTS release)
- npm
- A Google Gemini API key for AI-powered features

### 2. Clone the repository

```bash
git clone https://github.com/kaviyarasusanmuga1234-collab/DesignX-AI-.git
cd DesignX-AI-
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a local `.env` file in the project root. Start from `.env.example`:

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:3000
```

The server also reads `GOOGLE_API_KEY` as a fallback for Gemini. Configure database and Firebase settings only when using the related integrations. Do not commit your real `.env` file or API keys.

### 5. Run the development server

```bash
npm run dev
```

Open the local URL printed in your terminal.

### 6. Build for production

```bash
npm run build
npm run preview
```

### 7. Type-check

```bash
npm run lint
```

## 🔐 Environment & Security

- Keep API keys in environment variables or your hosting provider's secret manager.
- Never put private API keys in frontend source code.
- The example environment file is a template; replace placeholder values locally.
- If Gemini is not configured, AI-powered server actions may return a configuration message or fallback response.
- PostgreSQL-backed functionality requires the appropriate database environment variables and a reachable database.

## 🗂️ Project Structure

```text
.
├── api/
│   └── voice-command.ts       # Gemini-powered voice command endpoint
├── public/
│   ├── assets/                 # App images and screenshots
│   └── icon.svg                # Application icon
├── src/
│   ├── components/             # Design studio UI components
│   ├── data/                   # Templates and presets
│   ├── db/                     # Drizzle/PostgreSQL setup and queries
│   ├── middleware/             # Server middleware
│   ├── server/                 # Preview and server helpers
│   ├── App.tsx                 # Main application
│   └── main.tsx                # React entry point
├── server.ts                   # Express and WebSocket server
├── package.json
└── vite.config.ts
```

## 🧪 Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the TypeScript development server |
| `npm start` | Start the application server |
| `npm run build` | Build the frontend for production |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run TypeScript type-checking |

## 🛣️ Roadmap

- [ ] Add more ready-to-use design templates.
- [ ] Improve accessibility checks and responsive testing.
- [ ] Expand export options for generated projects.
- [ ] Add automated end-to-end tests for key workflows.
- [ ] Document deployment-specific environment settings.

## 🤝 Contributing

Contributions, bug reports, and feature suggestions are welcome. Please open an issue to discuss a significant change before submitting a pull request.

## 📄 License

No license file is currently included in this repository. Until a license is added, reuse and redistribution permissions are not explicitly granted.

---

<p align="center">
  Made with ❤️ and ☕ using React, TypeScript, and AI.
  <br />
  <strong>Design X — Imagine • Design • Build</strong> ✨
</p>
