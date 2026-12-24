import { Component } from "react";
import { hideSplash } from "../native";

export class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error(error, info.componentStack);
    hideSplash();
  }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center">
        <h1 className="title text-2xl">Something broke on this screen</h1>
        <p className="mt-2 max-w-sm text-muted">Your workouts are safe. Reload to carry on, and any session in progress will still be there.</p>
        <button className="btn-primary mt-6" onClick={() => window.location.assign("/")}>Reload</button>
      </div>
    );
  }
}
