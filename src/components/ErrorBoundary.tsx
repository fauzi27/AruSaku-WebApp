import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Terjadi gangguan pada aplikasi.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#f2f2f7] p-6 dark:bg-black">
          <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-6 text-center shadow-sm dark:border-white/10 dark:bg-[#1c1c1e]">
            <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Ada Gangguan Sementara
            </h1>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Maaf, AruSaku mengalami kendala saat memproses data. Silakan muat ulang halaman.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
