import { Fragment, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const RootWrapper = import.meta.env.DEV ? Fragment : StrictMode

// Dev-only pages that scripts/capture-sprites.mjs photographs.
const captureMode = new URLSearchParams(location.search).get('capture');

if (import.meta.env.DEV && (captureMode === '1' || captureMode === 'shelf')) {
  const page = captureMode === 'shelf'
    ? import('./ShelfCaptureApp.jsx')
    : import('./SpriteCaptureApp.jsx');
  page.then(({ default: CaptureApp }) => {
    createRoot(document.getElementById('root')).render(<CaptureApp />);
  });
} else {
  createRoot(document.getElementById('root')).render(
    <RootWrapper>
      <App />
    </RootWrapper>,
  );
}
