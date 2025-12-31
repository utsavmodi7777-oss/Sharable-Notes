# 📝 Shareable Notes - AI-Powered Note Taking App

[![Live Demo](https://img.shields.io/badge/demo-live-brightgreen)](https://utsavshareablenotes.netlify.app/)
[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6.2-3178C6?logo=typescript)](https://www.typescriptlang.org/)

🚀 **[Live Demo](https://utsavshareablenotes.netlify.app/)** | 📖 [Documentation](#features)

A modern, feature-rich note-taking application powered by AI that helps you write, organize, and enhance your notes with intelligent features like translation, grammar checking, summarization, and more.

## ✨ Features

### 🤖 AI-Powered Tools
- **Smart Summaries** - Generate summaries in multiple formats (1-line, short, detailed, bullet-point)
- **Multi-Language Translation** - Translate notes to 17+ languages instantly
- **Grammar & Spell Check** - Professional editing with LanguageTool integration
- **Tone Changer** - Rewrite notes in different tones (Professional, Friendly, Academic, Social Media)
- **Keyword Extraction** - Auto-generate keywords, hashtags, and SEO tags
- **Plagiarism Detection** - Analyze text for similarity and common phrases
- **Q&A Generator** - Create questions and answers from your notes
- **Text Expansion/Shortening** - Expand or condense content intelligently
- **Language Detection** - Automatically detect the language of your notes
- **AI Chat** - Ask questions about your notes and get instant answers

### 📝 Core Features
- **Rich Text Editor** - Full-featured editor with formatting options
- **Smart Title Generation** - Auto-generate meaningful titles from content
- **Tag Management** - Organize notes with tags and auto-suggestions
- **Text-to-Speech** - Listen to your notes with voice synthesis
- **Encryption** - Password-protect sensitive notes with AES encryption
- **Export to PDF** - Download notes as PDF documents
- **Search & Filter** - Quick search and filter by tags
- **Dark Mode** - Eye-friendly dark theme
- **Responsive Design** - Works seamlessly on desktop and mobile

### 🔒 Privacy & Security
- **Client-Side Encryption** - Notes encrypted locally using AES-256
- **IndexedDB Storage** - All data stored locally in your browser
- **No Server Storage** - Your notes never leave your device
- **Open Source** - Full transparency and security auditing

## 🎯 Supported Languages

Translate your notes to any of these languages:
🇪🇸 Spanish • 🇫🇷 French • 🇩🇪 German • 🇮🇹 Italian • 🇵🇹 Portuguese • 🇨🇳 Chinese • 🇯🇵 Japanese • 🇰🇷 Korean • 🇸🇦 Arabic • 🇮🇳 Hindi • 🇹🇷 Turkish • 🇷🇺 Russian • 🇵🇱 Polish • 🇳🇱 Dutch • 🇸🇪 Swedish • 🇻🇳 Vietnamese • 🇹🇭 Thai

## 🚀 Getting Started

### Prerequisites
- Node.js 16+ and npm installed
- Modern web browser (Chrome, Firefox, Safari, Edge)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/utsavmodi7777-oss/Sharable-Notes.git
   cd Sharable-Notes
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development servers**
   ```bash
   npm run start
   ```
   This will start:
   - Translation Server on `http://127.0.0.1:3001`
   - Vite Dev Server on `http://127.0.0.1:5173`

4. **Open your browser**
   Navigate to `http://127.0.0.1:5173`

### Alternative: Start Servers Separately

**Backend (Translation Server):**
```bash
npm run server
```

**Frontend (Vite Dev Server):**
```bash
npm run dev
```

## 🏗️ Tech Stack

### Frontend
- **React 18** - Modern UI framework
- **TypeScript** - Type-safe development
- **Vite** - Lightning-fast build tool
- **Tailwind CSS** - Utility-first styling
- **Shadcn/ui** - Beautiful component library
- **Radix UI** - Accessible components
- **TanStack Query** - Data fetching and caching
- **Dexie.js** - IndexedDB wrapper
- **Crypto-JS** - Encryption library

### Backend
- **Node.js + Express** - Translation API server
- **LibreTranslate** - Open-source translation
- **Argos Translate** - Fallback translation
- **MyMemory** - Additional translation source
- **LanguageTool** - Grammar checking

### AI Integration
- **Multiple AI Providers** - DeepInfra, Together AI
- **Gemini API** - Google's AI model (optional)
- **OpenAI API** - GPT models (optional)

## 📁 Project Structure

```
├── src/
│   ├── components/         # React components
│   │   ├── NoteEditor.tsx  # Main note editor
│   │   ├── NotesList.tsx   # Notes list view
│   │   ├── RichTextEditor.tsx # Rich text editor
│   │   └── ui/             # UI components (Shadcn)
│   ├── lib/
│   │   ├── aiClient.ts     # AI API client
│   │   ├── db.ts           # IndexedDB database
│   │   ├── encryption.ts   # Encryption utilities
│   │   └── utils.ts        # Helper functions
│   ├── pages/
│   │   └── Index.tsx       # Main app page
│   └── hooks/              # Custom React hooks
├── server.js               # Translation API server
├── start-servers.ps1       # PowerShell startup script
└── public/                 # Static assets
```

## 🛠️ Available Scripts

- `npm run dev` - Start Vite dev server (frontend only)
- `npm run server` - Start translation server (backend only)
- `npm run start` - Start both servers (PowerShell script)
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## 🌐 Deployment

### Netlify (Frontend)
1. Build the app: `npm run build`
2. Deploy the `dist` folder to Netlify
3. Configure environment variables (optional):
   - `VITE_GEMINI_API_KEY`
   - `VITE_OPENAI_API_KEY`

### Backend Server
Deploy the `server.js` to any Node.js hosting platform:
- Heroku
- Railway
- Render
- DigitalOcean

Update the frontend API endpoint in `vite.config.ts` proxy settings.

## 🔑 Environment Variables (Optional)

Create a `.env` file for AI API keys (optional):

```env
VITE_GEMINI_API_KEY=your_gemini_api_key
VITE_OPENAI_API_KEY=your_openai_api_key
```

**Note:** The app works without API keys using free AI endpoints.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License.

## 👤 Author

**Utsav Modi**

- GitHub: [@utsavmodi7777-oss](https://github.com/utsavmodi7777-oss)
- Live Demo: [Shareable Notes](https://utsavshareablenotes.netlify.app/)

## 🙏 Acknowledgments

- [LibreTranslate](https://libretranslate.com/) - Open-source translation
- [LanguageTool](https://languagetool.org/) - Grammar checking
- [Shadcn/ui](https://ui.shadcn.com/) - UI components
- [Lovable](https://lovable.dev/) - Development platform

## 📞 Support

If you like this project, please give it a ⭐️!

For issues and feature requests, please [create an issue](https://github.com/utsavmodi7777-oss/Sharable-Notes/issues).

---

Made with ❤️ by Utsav Modi
