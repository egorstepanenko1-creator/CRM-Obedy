"use client";

import { Component, type ReactNode } from "react";

type Props = { children: ReactNode };
type State = { hasError: boolean };

export class ClientErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  handleRetry = () => {
    if (typeof window !== "undefined") window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
          <h2 className="text-sm font-semibold text-red-800">Что-то пошло не так</h2>
          <p className="mt-1 text-sm text-red-700">
            Приложение временно недоступно. Попробуйте снова или перейдите на главную.
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={this.handleRetry}
              className="rounded-xl bg-brand-deep px-4 py-2 text-sm font-medium text-white hover:bg-brand-accent"
            >
              Повторить
            </button>
            <a
              href="/"
              className="rounded-xl border border-brand-soft bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-brand-surface"
            >
              На главную
            </a>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
