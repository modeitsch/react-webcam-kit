# Record Your Screen And Webcam In React

A screen recording is often easier to follow when the presenter is visible too. In this tutorial,
we will combine a screen share, a small webcam overlay, microphone audio, and optional shared-tab
audio into one downloadable video.

Disclosure: I maintain [react-webcam-kit](https://www.npmjs.com/package/react-webcam-kit), the
package used here. It wraps native browser media APIs with React hooks; it does not add a separate
video encoding engine.

The complete [runnable example](https://github.com/modeitsch/react-webcam-kit/tree/master/examples/screen-webcam-recorder)
includes permission errors, recording state, playback, download, a 60-second limit, and cleanup.
You can also try the [live package demo](https://modeitsch.com/react-webcam-kit/#demo).
The repository example imports local source for development. When copying its component into your
own app, replace the `../../../src` import with `react-webcam-kit`.

## 1. Install The Package

In an existing React 18 or React 19 TypeScript app:

```bash
npm install react-webcam-kit@^0.9.0
```

Run on localhost or HTTPS. Screen sharing requires a user action and the browser asks the user
which screen, window, or tab to share. You cannot silently select a screen or permanently bypass
that prompt. See [MDN's getDisplayMedia reference](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia).

For a Next.js App Router project, put the recorder in a client component with `'use client'`.
Feature-detect the APIs before enabling recording; desktop support does not imply mobile support.

## 2. Request Camera And Screen Separately

```tsx
const camera = useWebcam({ audio: true, startOnMount: false });
const screen = useDisplayMedia({ audio: true });
```

Use one button to call `camera.start()` and another to call `screen.start()`. Call screen sharing
directly from its click handler. Awaiting another permission dialog first can lose the user
activation required by the browser.

```tsx
<video {...camera.getVideoProps({ muted: true })} />
<button type="button" onClick={() => void camera.start()}>
  Enable camera and microphone
</button>
<button type="button" onClick={() => void screen.start()}>
  Choose screen
</button>
```

The preview is muted to avoid playing your microphone through your speakers. This does not remove
the microphone track from the recording.

## 3. Compose The Screen And Camera

```tsx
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
```

Layers are drawn in order, so the camera appears on top of the screen. `contain` preserves the full
screen; `cover` crops the camera to fill its rectangle. The camera box leaves a 20-pixel margin
from the right and bottom edges of the 1280-by-720 canvas.

Mount the canvas before starting the composition:

```tsx
<canvas ref={composite.canvasRef} />
```

The canvas becomes a video stream through
[`canvas.captureStream()`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/captureStream).
Audio from opted-in layers is mixed separately. You do not need a server to compose the video.

## 4. Record The Composed Stream

```tsx
const recorder = useMediaRecorder({
  stream: composite.stream,
  quality: 'hd',
  maxDuration: 60_000,
});

function startRecording() {
  const stream = composite.start();
  if (stream && !recorder.start(stream)) composite.stop();
}
```

Pass the stream returned by `composite.start()` directly to `recorder.start(stream)`. React state
does not update synchronously, so reading `composite.stream` immediately after starting it can
still return null.

Only enable Record when both sources exist and the required APIs report support. Disable source
replacement during recording. Call `recorder.stop()` to finalize the recording; its final Blob is
available after the recorder's stop event, not immediately after the stop call.

In the complete example, `onStop` releases the composite, screen, and camera. Ending sharing from
the browser UI also requests a recording stop. Unmounting the hooks releases their resources, but
you should finalize a recording before navigating away if you want to preserve its output.

## 5. Preview And Download

```tsx
const playbackUrl = useObjectUrl(recorder.blob);

return playbackUrl ? <video src={playbackUrl} controls /> : null;
```

`useObjectUrl()` revokes old URLs when the Blob changes or the component unmounts. For download:

```tsx
if (recorder.blob) {
  const extension = recorder.blob.type.includes('mp4') ? 'mp4' : 'webm';
  downloadBlob(recorder.blob, `screen-and-webcam.${extension}`);
}
```

Let the recorder choose a supported MIME type. Renaming a WebM file to `.mp4` does not convert it.

## Run The Complete Example

```bash
git clone https://github.com/modeitsch/react-webcam-kit.git
cd react-webcam-kit
npm ci
npx vite examples/screen-webcam-recorder --config examples/camera-recorder/vite.config.ts
```

Open the localhost URL printed by Vite. Share a different tab or window to avoid the recursive
mirror effect of recording the recorder itself.

## Before Shipping

- Shared audio is optional: a browser may provide video without tab or system audio even when
  `audio: true` is requested. Check for audio tracks and test the target browser/OS combination.
- Avoid recording the same audio twice through both the microphone and shared tab; headphones help.
- The example retains chunks and creates a final Blob. Keep limits for this download flow. For
  longer sessions, see the [chunk upload guide](https://github.com/modeitsch/react-webcam-kit/blob/master/docs/REACT-CHUNK-UPLOAD.md).
- Canvas composition depends on rendering scheduling. Test background tabs and minimized windows;
  do not assume a constant capture frame rate under throttling.
- Capture stays in the browser in this example. Adding uploads requires your own server and an
  explicit user-facing upload flow.

Start with the [complete component](https://github.com/modeitsch/react-webcam-kit/blob/master/examples/screen-webcam-recorder/src/ScreenWebcamRecorder.tsx),
adapt the layer layout, then add the controls your users need.
