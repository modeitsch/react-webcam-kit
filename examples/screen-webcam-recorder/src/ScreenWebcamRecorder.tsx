import {
  downloadBlob,
  formatDuration,
  useCompositeStream,
  useDisplayMedia,
  useMediaRecorder,
  useObjectUrl,
  useWebcam,
} from '../../../src';

export function ScreenWebcamRecorder() {
  const camera = useWebcam({ audio: true, startOnMount: false });
  const screen = useDisplayMedia({
    audio: true,
    onStop: () => {
      recorder.stop();
    },
  });
  const composite = useCompositeStream({
    width: 1280,
    height: 720,
    layers: [
      { stream: screen.stream, fit: 'contain', audio: true },
      {
        stream: camera.stream,
        fit: 'cover',
        audio: true,
        width: 320,
        height: 180,
        x: 940,
        y: 520,
        mirrored: true,
      },
    ],
  });
  const recorder = useMediaRecorder({
    stream: composite.stream,
    maxDuration: 60_000,
    quality: 'hd',
    onStop: () => {
      composite.stop();
      camera.stop();
      screen.stop();
    },
  });
  const playbackUrl = useObjectUrl(recorder.blob);
  const busy = ['recording', 'paused', 'stopping'].includes(recorder.status);
  const error =
    recorder.error?.message ??
    composite.error?.message ??
    screen.error?.message ??
    camera.error?.message;

  function startRecording() {
    const stream = composite.start();
    if (!stream) return;
    if (!recorder.start(stream)) composite.stop();
  }

  function releaseSources() {
    composite.stop();
    screen.stop();
    camera.stop();
  }

  return (
    <main className="page">
      <h1>Screen and webcam recorder</h1>
      <video {...camera.getVideoProps({ className: 'previewVideo', muted: true })} />
      <canvas
        ref={composite.canvasRef}
        aria-label="Recording composition"
        style={{ width: '100%', aspectRatio: '16 / 9', background: '#111' }}
      />
      <div className="controls">
        <button
          type="button"
          disabled={busy || camera.status === 'requesting' || camera.status === 'ready'}
          onClick={() => void camera.start()}
        >
          Enable camera and microphone
        </button>
        <button
          type="button"
          disabled={busy || !screen.isSupported || screen.status === 'requesting'}
          onClick={() => void screen.start()}
        >
          Choose screen
        </button>
        <button
          type="button"
          disabled={
            busy ||
            !camera.stream ||
            !screen.stream ||
            !composite.isSupported ||
            !recorder.isSupported
          }
          onClick={startRecording}
        >
          Record
        </button>
        <button
          type="button"
          disabled={!busy || recorder.status === 'stopping'}
          onClick={recorder.stop}
        >
          Stop recording
        </button>
        <button type="button" disabled={busy} onClick={releaseSources}>
          Release camera and screen
        </button>
        <button
          type="button"
          disabled={!recorder.blob}
          onClick={() => {
            if (!recorder.blob) return;
            const extension = recorder.blob.type.includes('mp4') ? 'mp4' : 'webm';
            downloadBlob(recorder.blob, `screen-and-webcam.${extension}`);
          }}
        >
          Download
        </button>
      </div>
      <p aria-live="polite">
        {recorder.status} · {formatDuration(recorder.duration)}
      </p>
      {!screen.isSupported || !composite.isSupported || !recorder.isSupported ? (
        <p role="status">This browser does not support the required recording APIs.</p>
      ) : null}
      {error ? <p role="alert">{error}</p> : null}
      {playbackUrl ? <video src={playbackUrl} controls className="playbackVideo" /> : null}
    </main>
  );
}
