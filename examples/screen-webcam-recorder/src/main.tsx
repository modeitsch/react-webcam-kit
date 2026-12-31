import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ScreenWebcamRecorder } from './ScreenWebcamRecorder';
import '../../camera-recorder/src/styles.css';

const root = document.getElementById('root');
if (!root) throw new Error('Missing root element.');
createRoot(root).render(
  <StrictMode>
    <ScreenWebcamRecorder />
  </StrictMode>,
);
