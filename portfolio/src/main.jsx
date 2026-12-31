import { Fragment, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const RootWrapper = import.meta.env.DEV ? Fragment : StrictMode

// Dev-only pages that scripts/capture-sprites.mjs and build-stock.mjs photograph.
const captureMode = new URLSearchParams(location.search).get('capture');

const CAPTURE_PAGES = import.meta.env.DEV ? {
  1: () => import('./SpriteCaptureApp.jsx'),
  shelf: () => import('./ShelfCaptureApp.jsx'),
  rack: () => import('./RackCaptureApp.jsx'),
} : {};

if (CAPTURE_PAGES[captureMode]) {
  CAPTURE_PAGES[captureMode]().then(({ default: CaptureApp }) => {
    createRoot(document.getElementById('root')).render(<CaptureApp />);
  });
} else {
  createRoot(document.getElementById('root')).render(
    <RootWrapper>
      <App />
    </RootWrapper>,
  );
}
