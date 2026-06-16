function ProgressBar({ progress }) {
  if (!progress.visible) return null

  return (
    <div className="progress-wrap">
      <div className="progress-top">
        <span className="progress-label">{progress.label}</span>
        <span className="progress-pct">{progress.pct}%</span>
      </div>
      <div className="progress-track">
        <div
          className="progress-fill"
          style={{ width: progress.pct + '%' }}
        ></div>
      </div>

      {progress.errors.length > 0 && (
        <div className="progress-errors">
          {progress.errors.map((err, i) => (
            <div key={i} className="progress-error-item">
              ❌ <span className="err-file">{err.file}</span> — {err.reason}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default ProgressBar