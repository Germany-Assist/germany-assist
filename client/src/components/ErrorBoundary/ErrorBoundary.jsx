import React from "react";
import FallbackUI from "./FallbackUI";

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
    };
  }

  static getDerivedStateFromError() {
    return {
      hasError: true,
    };
  }

  componentDidCatch(error, info) {
    //TODO IMPORTANT in production i will replace with Sentry
    console.error("ErrorBoundary caught:", error);
    console.error("Component stack:", info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      // No reset/retry: re-rendering the crashed tree throws again. The
      // fallback offers a way back home; a fresh page load starts clean.
      return <FallbackUI />;
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
