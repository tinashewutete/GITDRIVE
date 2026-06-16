
import { useState } from 'react'

function buildTree(files) {
  const tree = {}
  files.forEach((file, index) => {
    const parts = file.webkitRelativePath
      ? file.webkitRelativePath.split('/')
      : [file.name]
    let node = tree
    parts.forEach((part, i) => {
      if (i === parts.length - 1) {
        if (!node.__files) node.__files = []
        node.__files.push({ file, index })
      } else {
        if (!node[part]) node[part] = {}
        node = node[part]
      }
    })
  })
  return tree
}

function FolderNode({ name, node, checkedIndexes, fileStatuses, onToggle, depth = 0 }) {
  const [open, setOpen] = useState(true)

  const allIndexes = collectIndexes(node)
  const checkedCount = allIndexes.filter(i => checkedIndexes.has(i)).length
  const allChecked = checkedCount === allIndexes.length
  const someChecked = checkedCount > 0 && !allChecked

  function handleFolderCheck() {
    if (allChecked) {
      allIndexes.forEach(i => onToggle(i, false))
    } else {
      allIndexes.forEach(i => onToggle(i, true))
    }
  }

  const subFolders = Object.keys(node).filter(k => k !== '__files')
  const files = node.__files || []

  return (
    <div className="tree-folder" style={{ paddingLeft: depth * 16 + 'px' }}>
      <div className="tree-folder-row">
        <input
          type="checkbox"
          checked={allChecked}
          ref={el => { if (el) el.indeterminate = someChecked }}
          onChange={handleFolderCheck}
        />
        <span className="tree-chevron" onClick={() => setOpen(o => !o)}>
          {open ? '▾' : '▸'}
        </span>
        <span className="tree-folder-name" onClick={() => setOpen(o => !o)}>
          📁 {name}
        </span>
        <span className="tree-count">{checkedCount}/{allIndexes.length}</span>
      </div>

      {open && (
        <div className="tree-children">
          {subFolders.map(folder => (
            <FolderNode
              key={folder}
              name={folder}
              node={node[folder]}
              checkedIndexes={checkedIndexes}
              fileStatuses={fileStatuses}
              onToggle={onToggle}
              depth={depth + 1}
            />
          ))}
          {files.map(({ file, index }) => (
            <div
              key={index}
              className="tree-file-row"
              style={{ paddingLeft: (depth + 1) * 16 + 'px' }}
            >
              <input
                type="checkbox"
                checked={checkedIndexes.has(index)}
                onChange={e => onToggle(index, e.target.checked)}
              />
              <span className="tree-file-name">{file.name}</span>
              <span className="tree-file-size">{formatSize(file.size)}</span>
              <span className={`file-status ${fileStatuses[index] || 'pending'}`}></span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

function collectIndexes(node) {
  let indexes = []
  if (node.__files) indexes = node.__files.map(f => f.index)
  Object.keys(node)
    .filter(k => k !== '__files')
    .forEach(k => { indexes = indexes.concat(collectIndexes(node[k])) })
  return indexes
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}

function FolderPicker({ files, checkedIndexes, fileStatuses, onFilesSelected, onToggle, onClear }) {
  const [dragging, setDragging] = useState(false)
  const [mode, setMode] = useState('folder')

  function handleChange(e) {
    const selected = Array.from(e.target.files).map(file => {
      if (!file.webkitRelativePath) {
        Object.defineProperty(file, 'webkitRelativePath', {
          value: 'Files/' + file.name,
          writable: false,
        })
      }
      return file
    })
    if (selected.length) onFilesSelected(selected)
  }

  function handleDragOver(e) {
    e.preventDefault()
    setDragging(true)
  }

  function handleDragLeave() {
    setDragging(false)
  }

  async function handleDrop(e) {
    e.preventDefault()
    setDragging(false)

    const items = Array.from(e.dataTransfer.items)
    const allFiles = []

    async function readEntry(entry, path = '') {
      if (entry.isFile) {
        await new Promise(resolve => {
          entry.file(file => {
            Object.defineProperty(file, 'webkitRelativePath', {
              value: path + file.name,
              writable: false,
            })
            allFiles.push(file)
            resolve()
          })
        })
      } else if (entry.isDirectory) {
        const reader = entry.createReader()
        await new Promise(resolve => {
          reader.readEntries(async entries => {
            for (const child of entries) {
              await readEntry(child, path + entry.name + '/')
            }
            resolve()
          })
        })
      }
    }

    for (const item of items) {
      const entry = item.webkitGetAsEntry()
      if (entry) await readEntry(entry)
    }

    if (allFiles.length) onFilesSelected(allFiles)
  }

  const tree = buildTree(files)
  const rootKeys = Object.keys(tree).filter(k => k !== '__files')

  return (
    <div className="card-section">
      <div className="section-label">Files</div>

      <div className="mode-toggle">
        <button
          className={`mode-btn ${mode === 'folder' ? 'active' : ''}`}
          onClick={() => setMode('folder')}
        >
          📁 Folder
        </button>
        <button
          className={`mode-btn ${mode === 'files' ? 'active' : ''}`}
          onClick={() => setMode('files')}
        >
          📄 Files
        </button>
      </div>

      <div
        className={`folder-drop ${dragging ? 'drag-over' : ''}`}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {mode === 'folder' ? (
          <input
            type="file"
            webkitdirectory=""
            multiple
            onChange={handleChange}
          />
        ) : (
          <input
            type="file"
            multiple
            onChange={handleChange}
          />
        )}
        <div className="folder-icon">{mode === 'folder' ? '📁' : '📄'}</div>
        <div className="drop-title">
          {mode === 'folder' ? 'Click to select a folder or drag & drop' : 'Click to select files or drag & drop'}
        </div>
        <div className="drop-sub">
          {mode === 'folder' ? 'All files inside will be listed' : 'Pick individual files to upload'}
        </div>
      </div>

      {files.length > 0 && (
        <div className="file-list-wrap">
          <div className="file-list-header">
            <span className="file-count">
              <span className="file-count-badge">{checkedIndexes.size}</span>
              of {files.length} selected
            </span>
            <button className="clear-btn" onClick={onClear}>✕ Clear</button>
          </div>
          <div className="file-tree">
            {rootKeys.map(key => (
              <FolderNode
                key={key}
                name={key}
                node={tree[key]}
                checkedIndexes={checkedIndexes}
                fileStatuses={fileStatuses}
                onToggle={onToggle}
                depth={0}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default FolderPicker