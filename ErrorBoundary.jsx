import { Component } from 'react';
import { AlertTriangle } from 'lucide-react';

export class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error('Unhandled UI error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-surface-muted px-4 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-card bg-danger/10 text-danger">
            <AlertTriangle size={22} />
          </div>
          <h1 className="font-display text-lg font-semibold text-ink-900">Something went wrong</h1>
          <p className="max-w-sm text-sm text-ink-500">
            An unexpected error occurred. Try reloading the page.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="rounded-control bg-navy-500 px-4 py-2 text-sm font-medium text-white hover:bg-navy-600"
          >
            Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}
