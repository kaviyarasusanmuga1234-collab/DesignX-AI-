import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
  details: string;
}

export class StudioErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
    details: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Unexpected rendering error occurred.',
      details: error?.stack?.split('\n').slice(0, 6).join('\n') || '',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('StudioErrorBoundary caught:', error, info);
  }

  private handleReset = (): void => {
    this.setState({ hasError: false, message: '', details: '' });
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }
    return (
      <div className="min-h-screen bg-[#070A12] text-slate-100 flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-2xl bg-[#0D1326] border border-rose-500/35 p-6 shadow-2xl space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-400/30 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5 text-rose-300" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Studio recovered from an error</h2>
              <p className="text-xs text-slate-400">Your project data is safe in local storage.</p>
            </div>
          </div>
          <div className="text-xs text-rose-200 bg-rose-950/40 border border-rose-500/25 rounded-xl p-3 font-mono break-words">
            {this.state.message}
          </div>
          {this.state.details && (
            <details className="text-[11px] text-slate-400">
              <summary className="cursor-pointer hover:text-slate-200">Technical details</summary>
              <pre className="mt-2 p-2.5 rounded-lg bg-black/40 overflow-x-auto text-[10px] leading-relaxed">
                {this.state.details}
              </pre>
            </details>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={this.handleReset}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-cyan-500 text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Resume Studio
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-white/8 hover:bg-white/15 border border-white/15 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              Reload App
            </button>
          </div>
        </div>
      </div>
    );
  }
}
