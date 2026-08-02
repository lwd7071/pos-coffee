import React from 'react';
import { Button } from '../ui/button.jsx';

export default class RouteErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  render() {
    if (!this.state.error) {
      return this.props.children;
    }

    return (
      <main
        role="alert"
        className="mx-auto flex min-h-[50vh] max-w-xl flex-col items-center justify-center gap-4 p-6 text-center"
      >
        <h1 className="text-xl font-bold text-coffee">Không thể tải trang này</h1>
        <p className="text-sm text-coffee-light">
          Tệp giao diện có thể đã được cập nhật. Hãy tải lại để dùng phiên bản mới nhất.
        </p>
        <Button type="button" onClick={() => window.location.reload()} className="bg-rust text-white">
          Tải lại trang
        </Button>
      </main>
    );
  }
}
