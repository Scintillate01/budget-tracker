import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props { children: ReactNode; fallback?: ReactNode }
interface State { hasError: boolean; error?: Error }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  reset = () => this.setState({ hasError: false, error: undefined });

  render() {
    if (this.state.hasError) {
      const fallback = this.props.fallback ?? (
        <div className="card" style={{ padding: 32, textAlign: 'center', margin: '40px 16px' }}>
          <h2 style={{ fontSize: 20, fontWeight: 700, margin: '0 0 8px', color: '#c94a4a' }}>Something went wrong</h2>
          <p style={{ color: 'var(--muted)', marginBottom: 16 }}>{this.state.error?.message}</p>
          <button className="btn btn-primary" onClick={this.reset}>Refresh page</button>
        </div>
      );
      return <div>{fallback}</div>;
    }
    return this.props.children;
  }
}
