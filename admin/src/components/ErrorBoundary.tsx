import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button, Card } from './ui';

export interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Unexpected rendering error.',
    };
  }

  componentDidCatch(_error: Error, _errorInfo: ErrorInfo) {
    // Error details are rendered in the fallback recovery card below.
  }

  private handleReload = () => {
    try {
      window.location.reload();
    } catch {
      this.setState({ hasError: false, errorMessage: '' });
    }
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[var(--ui-bg)] p-4 text-[var(--ui-text)]">
          <Card className="flex w-full max-w-md flex-col gap-3 p-4">
            <h1 className="text-sm font-medium text-[var(--ui-danger)]">
              Admin Control Center Error
            </h1>
            <p className="text-xs text-[var(--ui-text-muted)]">{this.state.errorMessage}</p>
            <div className="flex items-center justify-end gap-2 pt-1">
              <Button variant="primary" size="sm" onClick={this.handleReload}>
                Reload Control Center
              </Button>
            </div>
          </Card>
        </div>
      );
    }

    return this.props.children;
  }
}
