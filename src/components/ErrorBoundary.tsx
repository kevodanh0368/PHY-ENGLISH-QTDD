import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Đã xảy ra sự cố không mong muốn.' };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('PHY-ENGLISH ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F1F5F9] p-6 dark:bg-[#0B1120]">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#111827]">
            <div className="flex items-center gap-3 text-red-600 dark:text-red-400">
              <AlertTriangle className="h-6 w-6" />
              <h1 className="text-lg font-semibold">Ứng dụng tạm thời gián đoạn</h1>
            </div>
            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">
              Hệ thống ghi nhận lỗi khi xử lí dữ liệu. Thầy/cô có thể tải lại trang để tiếp tục buổi luyện tập.
            </p>
            <p className="mt-2 rounded-lg bg-slate-100 p-3 font-mono-tabular text-xs text-slate-700 dark:bg-slate-900 dark:text-slate-400">
              {this.state.message.slice(0, 260)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-5 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#164E78] px-4 py-2 text-sm font-medium text-white hover:bg-[#123f61]"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Tải lại PHY-ENGLISH</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
