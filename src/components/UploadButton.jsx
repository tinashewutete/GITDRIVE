function UploadButton({ onClick, disabled, status }) {
  return (
    <div className="upload-section">
      <button
        className="upload-btn"
        onClick={onClick}
        disabled={disabled}
      >
        ⬆ Upload to GitHub
      </button>

      {status.message && (
        <div className={`upload-summary ${status.type}`}>
          {status.message}
        </div>
      )}
    </div>
  )
}

export default UploadButton