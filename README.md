# HANDPIX — Two-Hand Gesture Controlled Photo Filter Studio

A browser-based, touchless photo filter studio built with **React + Vite**, **MediaPipe Hands (`@mediapipe/tasks-vision`)**, **HTML Canvas API**, and **WebRTC `getUserMedia`**. Designed for a PU College Technology Exhibition where visitors control the entire studio with both hands—no mouse or keyboard required.

## Features

- **Two-Hand Independent Tracking**: Simultaneous left (Cyan) and right (Purple) hand cursors with independent gesture state machines.
- **Pinch-and-Release Clicks**: Touch index fingertip & thumb together to click filter cards, layer controls, and action buttons; separate fingers to release. Built-in hysteresis & cooldowns prevent duplicate clicks.
- **Open-Hand Window Resizing**: Spread all fingers open and move your palm to smoothly resize the selected filter window in real time.
- **4 Curated Filters**:
  1. **Neon** — Glowing purple & electric blue cyber aesthetic
  2. **Vintage** — Warm retro film tone & subtle vignette
  3. **Monochrome** — High-contrast black & white
  4. **Cartoon** — Comic-style color quantization & bold ink edges
- **Multi-Layer Stack**: Stack multiple independent filter windows, enable/disable layers, reorder layers, toggle Windowed vs. Full-Frame, remove individual layers, or reset all.
- **Live Mirrored Camera & Capture**: Mirrored webcam feed with graceful permission handling and one-pinch PNG photo capture & download.

## Local Setup & Run

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default `http://localhost:5173`) in Chrome/Edge/Firefox and grant webcam permission after clicking **START EXPERIENCE**.

> All MediaPipe WASM files (`public/wasm/`) and the hand landmark model (`public/models/hand_landmarker.task`) are bundled locally so the app runs reliably without external CDN dependencies.
