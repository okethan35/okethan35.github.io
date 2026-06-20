import { Fragment, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

const RootWrapper = import.meta.env.DEV ? Fragment : StrictMode

const isCaptureMode =
  import.meta.env.DEV &&
  new URLSearchParams(location.search).get('capture') === '1';

if (isCaptureMode) {
  import('./SpriteCaptureApp.jsx').then(({ default: SpriteCaptureApp }) => {
    createRoot(document.getElementById('root')).render(<SpriteCaptureApp />);
  });
} else {
  createRoot(document.getElementById('root')).render(
    <RootWrapper>
      <App />
    </RootWrapper>,
  );
}
