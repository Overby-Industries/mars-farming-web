'use client';

import { Component } from 'react';
import type { ReactNode } from 'react';

// If the 3D scene cannot start (no WebGL, a file that fails to load), say so instead of waiting on the loading screen for ever.
export class SceneBoundary extends Component<{ children: ReactNode; onError: (message: string) => void }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    const text = error instanceof Error ? error.message : String(error);
    this.props.onError(/webgl/i.test(text) ? 'the browser cannot draw 3D graphics (WebGL is off or not supported)' : text);
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}
