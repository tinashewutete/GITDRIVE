function ConfigSection({ config, onChange }) {
  return (
    <div className="card-section">
      <div className="section-label">Repository</div>

      <div className="field">
        <label>Repository Name</label>
        <input
          type="text"
          placeholder="e.g. my-project"
          value={config.repo}
          onChange={e => onChange('repo', e.target.value)}
        />
      </div>

      <div className="row">
        <div className="field">
          <label>Branch</label>
          <input
            type="text"
            placeholder="main"
            value={config.branch}
            onChange={e => onChange('branch', e.target.value)}
          />
        </div>
        <div className="field">
          <label>Target Path <span className="label-hint">— optional</span></label>
          <input
            type="text"
            placeholder="e.g. src/components"
            value={config.targetPath}
            onChange={e => onChange('targetPath', e.target.value)}
          />
        </div>
      </div>
      <div className="field">
        <label>Commit Message</label>
        <input
          type="text"
          placeholder="e.g. Add project files"
          value={config.commitMessage}
          onChange={e => onChange('commitMessage', e.target.value)}
        />
      </div>
    </div>
  )
}

export default ConfigSection