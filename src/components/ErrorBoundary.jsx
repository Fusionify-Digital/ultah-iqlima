import { Component } from 'react'

// Last resort: a friendly message instead of a blank page.
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="app">
        <div className="gate">
          <h1 className="display display--md">Yah, halamannya gagal dimuat</h1>
          <p className="lede">Coba muat ulang, ya. Kadonya masih aman di sini.</p>
          <button type="button" className="btn" onClick={() => location.reload()}>
            Muat ulang
          </button>
        </div>
      </main>
    )
  }
}
