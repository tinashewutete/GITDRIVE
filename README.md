# 🚀 Nashe's GitDrive

A modern, minimalist web app to upload local folders and files directly to GitHub — no terminal, no Git commands, just click and push.

![React](https://img.shields.io/badge/React-18-blue?style=flat-square&logo=react)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite)
![GitHub API](https://img.shields.io/badge/GitHub-REST%20API-181717?style=flat-square&logo=github)

---

## ✨ Features

- 📁 **Folder upload** — select an entire folder and it reads all files inside
- 📄 **File upload** — pick individual files without selecting a whole folder
- ☑️ **Selective upload** — collapsible folder tree with checkboxes to choose exactly which files to push
- 🖱️ **Drag & drop** — drag a folder or files straight onto the drop zone
- 🏗️ **Auto repo creation** — creates a private GitHub repo if it doesn't exist yet
- 📝 **Custom commit messages** — write your own or use the auto-generated one
- 📊 **Live progress bar** — tracks upload progress file by file with live error reporting
- 🔒 **Private repos** — all created repos are private by default
- 📱 **Mobile responsive** — works on phones and tablets

---

## 🛠️ Tech Stack

- **React 18** + **Vite** — frontend framework and build tool
- **GitHub Contents REST API** — file creation and update
- **FileReader API** — reads local files and encodes them to base64
- **localStorage** — persists upload history across sessions
- No backend required — runs entirely in the browser

---

## ⚙️ Setup

### 1. Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/nashes-gitdrive.git
cd nashes-gitdrive
```

### 2. Install dependencies

```bash
npm install
```

### 3. Add your credentials

Create the file `src/components/config.js` — this file is gitignored and never uploaded:

```js
export const GITHUB_TOKEN = 'your_personal_access_token_here'
export const GITHUB_USERNAME = 'your_github_username_here'
```

To get a Personal Access Token:
- Go to github.com → Settings → Developer settings → Personal access tokens → Tokens (classic)
- Generate a new token with `repo` scope

### 4. Run the app

```bash
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 🚀 Deployment

### Deploy to Vercel

1. Push the repo to GitHub
2. Go to [vercel.com](https://vercel.com) and import the repo
3. Vercel auto-detects Vite — no config needed
4. Click Deploy

> ⚠️ **Note:** `src/components/config.js` is gitignored so your token is never pushed. On a deployed version, credentials are baked into the build at compile time. Do not share your deployed URL publicly if your token has write access to your repos.

---

## 📁 Project Structure

```
src/
├── components/
│   ├── config.js          ← your token + username (gitignored)
│   ├── ConfigSection.jsx  ← repo name, branch, target path, commit message
│   ├── FolderPicker.jsx   ← folder tree, checkboxes, drag & drop
│   ├── ProgressBar.jsx    ← live upload progress + error list
│   └── UploadButton.jsx   ← upload trigger + status banner
├── App.jsx                ← main state, GitHub API logic
├── App.css                ← all styles
├── index.css              ← global styles + CSS variables
└── main.jsx               ← entry point
```

---

## 🔑 How It Works

1. User selects a folder or files
2. App reads each file using the **FileReader API** and encodes it to **base64**
3. For each file, app calls `GET /repos/{owner}/{repo}/contents/{path}` to check if it exists and get its SHA
4. App calls `PUT /repos/{owner}/{repo}/contents/{path}` to create or update the file
5. A 200ms delay between requests keeps the app under GitHub's rate limit of 5000 requests/hour

---

## ⚠️ Limitations

- GitHub's API has a **file size limit of 100MB** per file
- Rate limit: **5000 requests/hour** with a Personal Access Token
- Drag and drop folders works on **Chrome and Edge** only (browser limitation)
- Binary files (images, PDFs) are supported via base64 encoding

---

## 👨‍💻 Author

**Tinashe Wutete (Nashe)**
EEE Student · KPRIET · Zimbabwe 🇿🇼

---

## 📄 License

MIT — do whatever you want with it.
