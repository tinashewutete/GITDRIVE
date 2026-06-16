import { useState } from 'react'
import ConfigSection from './components/ConfigSection'
import FolderPicker from './components/FolderPicker'
import UploadButton from './components/UploadButton'
import ProgressBar from './components/ProgressBar'

const GITHUB_TOKEN = import.meta.env.VITE_GITHUB_TOKEN
const GITHUB_USERNAME = import.meta.env.VITE_GITHUB_USERNAME

import './App.css'

const BASE = 'https://api.github.com'

function encodeFilePath(path) {
  return path.split('/').map(encodeURIComponent).join('/')
}

async function repoExists(token, owner, repo) {
  const res = await fetch(`${BASE}/repos/${owner}/${repo}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' }
  })
  return res.status === 200
}

async function createRepo(token, repo) {
  const res = await fetch(`${BASE}/user/repos`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ name: repo, private: true, auto_init: true })
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || 'Failed to create repo')
  }
  return res.json()
}

async function getFileSHA(token, owner, repo, branch, path) {
  const res = await fetch(
    `${BASE}/repos/${owner}/${repo}/contents/${encodeFilePath(path)}?ref=${branch}`,
    { headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' } }
  )
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`GET failed (${res.status})`)
  const data = await res.json()
  return data.sha || null
}

async function putFile(token, owner, repo, branch, path, base64Content, sha, commitMsg) {
  const res = await fetch(
    `${BASE}/repos/${owner}/${repo}/contents/${encodeFilePath(path)}`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        message: commitMsg,
        content: base64Content,
        branch,
        ...(sha ? { sha } : {})
      })
    }
  )
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || `PUT failed (${res.status})`)
  }
  return res.json()
}

function readFileAsBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result.split(',')[1])
    reader.onerror = () => reject(new Error(`Cannot read ${file.name}`))
    reader.readAsDataURL(file)
  })
}

function buildFilePath(file, targetPath) {
  const rel = file.webkitRelativePath
    ? file.webkitRelativePath.split('/').slice(1).join('/')
    : file.name
  if (targetPath) return targetPath.replace(/^\/+|\/+$/g, '') + '/' + rel
  return rel
}

const delay = ms => new Promise(r => setTimeout(r, ms))

function App() {
  const [config, setConfig] = useState({
    repo: '',
    branch: 'main',
    targetPath: '',
    commitMessage: '',
  })
  const [files, setFiles] = useState([])
  const [checkedIndexes, setCheckedIndexes] = useState(new Set())
  const [isRunning, setIsRunning] = useState(false)
  const [status, setStatus] = useState({ type: '', message: '' })
  const [fileStatuses, setFileStatuses] = useState({})
  const [progress, setProgress] = useState({
    visible: false,
    label: '',
    pct: 0,
    errors: [],
  })

  function handleConfigChange(field, value) {
    setConfig(prev => ({ ...prev, [field]: value }))
  }

  function handleFilesSelected(selected) {
    setFiles(selected)
    setCheckedIndexes(new Set())
    setFileStatuses({})
    setStatus({ type: '', message: '' })
    setProgress({ visible: false, label: '', pct: 0, errors: [] })
  }

  function handleToggle(index, checked) {
    setCheckedIndexes(prev => {
      const next = new Set(prev)
      if (checked) next.add(index)
      else next.delete(index)
      return next
    })
  }

  function handleClear() {
    setFiles([])
    setCheckedIndexes(new Set())
    setFileStatuses({})
    setStatus({ type: '', message: '' })
    setProgress({ visible: false, label: '', pct: 0, errors: [] })
  }

  function setFileSt(index, state) {
    setFileStatuses(prev => ({ ...prev, [index]: state }))
  }

  const selectedFiles = files.filter((_, i) => checkedIndexes.has(i))
  const canUpload = !isRunning && config.repo.trim() && selectedFiles.length > 0

  async function handleUpload() {
    if (!canUpload) return
    setIsRunning(true)
    setStatus({ type: 'loading', message: '⏳ Checking repository…' })

    const { repo, branch, targetPath, commitMessage } = config
    const finalMessage = commitMessage.trim() || `Upload via Nashe's GitDrive — ${new Date().toISOString().slice(0, 10)}`
    const token = GITHUB_TOKEN
    const owner = GITHUB_USERNAME

    try {
      const exists = await repoExists(token, owner, repo)

      if (!exists) {
        const confirm = window.confirm(
          `Repository "${repo}" doesn't exist.\n\nCreate it as a private repo?`
        )
        if (!confirm) {
          setStatus({ type: '', message: '' })
          setIsRunning(false)
          return
        }
        setStatus({ type: 'loading', message: '🛠 Creating repository…' })
        await createRepo(token, repo)
        await delay(2000)
      }

      let uploaded = 0, updated = 0, failed = 0
      const total = selectedFiles.length

      setProgress({ visible: true, label: `Uploading 1 of ${total}…`, pct: 0, errors: [] })

      for (let j = 0; j < total; j++) {
        const file = selectedFiles[j]
        const originalIndex = files.indexOf(file)
        setFileSt(originalIndex, 'reading')
        setProgress(prev => ({
          ...prev,
          label: `Uploading ${j + 1} of ${total}…`,
          pct: Math.round((j / total) * 100),
        }))

        try {
          const base64 = await readFileAsBase64(file)
          const apiPath = buildFilePath(file, targetPath)
          const sha = await getFileSHA(token, owner, repo, branch, apiPath)
          await putFile(token, owner, repo, branch, apiPath, base64, sha, finalMessage)

          setFileSt(originalIndex, 'done')
          if (sha) updated++; else uploaded++
        } catch (e) {
          setFileSt(originalIndex, 'error')
          failed++
          setProgress(prev => ({
            ...prev,
            errors: [...prev.errors, { file: file.name, reason: e.message }]
          }))
          console.error(file.name, e.message)
        }

        if (j < total - 1) await delay(200)
      }

      setProgress(prev => ({
        ...prev,
        label: `Done — ${uploaded + updated} uploaded · ${failed} failed`,
        pct: 100,
      }))

      const repoUrl = `https://github.com/${owner}/${repo}`
      if (failed === 0) {
        setStatus({
          type: 'success',
          message: `✅ ${uploaded} created · ${updated} updated — pushed to ${repoUrl}`
        })
      } else {
        setStatus({
          type: 'error',
          message: `⚠️ ${uploaded + updated} uploaded · ${failed} failed — check errors above`
        })
      }

    } catch (e) {
      setStatus({ type: 'error', message: `❌ ${e.message}` })
    }

    setIsRunning(false)
  }

  return (
    <div className="app-wrapper">
      <div className="header">
        <h1>Nashe's GitDrive</h1>
        <p className="subtitle">Select any local folder and push it straight to a repository</p>
      </div>

      <div className="card">
        <ConfigSection config={config} onChange={handleConfigChange} />
        <FolderPicker
          files={files}
          checkedIndexes={checkedIndexes}
          fileStatuses={fileStatuses}
          onFilesSelected={handleFilesSelected}
          onToggle={handleToggle}
          onClear={handleClear}
        />
        <ProgressBar progress={progress} />
        <UploadButton
          onClick={handleUpload}
          disabled={!canUpload}
          status={status}
        />
      </div>
    </div>
  )
}

export default App