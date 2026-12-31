# Screen And Webcam Recorder

From the repository root:

```bash
npm ci
npx vite examples/screen-webcam-recorder --config examples/camera-recorder/vite.config.ts
```

Enable the camera, choose a screen, then record. Recording stops after 60 seconds. Stop finalizes
the recording and releases camera and screen sources. Download remains available afterward.
Tab/system audio depends on the browser, selected surface, and share-audio checkbox.

The example imports local source. When copying the component into your app, replace its
`../../../src` import with `react-webcam-kit` and install `react-webcam-kit@^0.9.0`.

Read the [tutorial](../../docs/TUTORIAL-SCREEN-WEBCAM.md).
