import { Component, ErrorInfo, ReactNode } from 'react';

export interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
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
    // Error state is surfaced gracefully in the fallback UI below.
  }

  private handleReload = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-fb-bg flex items-center justify-center p-6 font-sans text-gray-900">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 max-w-md w-full text-center flex flex-col gap-3">
            <h1 className="text-lg font-bold text-gray-900">
              Something went wrong
            </h1>
            <p className="text-sm text-gray-600">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={this.handleReload}
              className="mt-2 px-4 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold cursor-pointer transition-colors self-center"
            >
              Reload view
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
