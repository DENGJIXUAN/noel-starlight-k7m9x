// Optional on-device recognition. No script, model or camera is touched until start().
(() => {
  'use strict';
  let current;

  // A classic worker lets MediaPipe load its WASM glue with importScripts.
  // Keep at most one frame in flight so slow inference never delays the scene.
  function handWorker() {
    let recognizer;
    self.onmessage = async ({ data: { base, model, frame, time } }) => {
      try {
        if (base) {
          const { FilesetResolver, GestureRecognizer } = await import(base + 'vision_bundle.mjs');
          const wasm = await FilesetResolver.forVisionTasks(base + 'wasm');
          recognizer = await GestureRecognizer.createFromOptions(wasm, {
            baseOptions: { modelAssetPath: model, delegate: 'CPU' },
            runningMode: 'VIDEO', numHands: 1
          });
          self.postMessage({ ready: true });
          return;
        }
        const result = recognizer.recognizeForVideo(frame, time);
        const hand = result.landmarks[0], best = result.gestures[0]?.[0];
        const palm = hand && [0, 5, 9, 13, 17].reduce(
          (p, i) => ({ x: p.x - hand[i].x / 5, y: p.y + hand[i].y / 5 }),
          { x: 1, y: 0 }
        );
        let pose = best?.score >= 0.53 && ({
          Open_Palm: 'open', Closed_Fist: 'fist', Victory: 'victory'
        })[best.categoryName];
        // The classifier sometimes labels an outstretched hand viewed from
        // behind as "None". Check all four fingertips against their knuckles.
        if (hand && (!best || best.categoryName === 'None')) {
          const distance = i => Math.hypot(hand[i].x - hand[0].x,
            hand[i].y - hand[0].y, hand[i].z - hand[0].z);
          if ([8, 12, 16, 20].every(i => distance(i) > distance(i - 2) * 1.2)) pose = 'open';
        }
        self.postMessage({ palm, pose: pose || '', time });
      } catch (error) {
        self.postMessage({ error: String(error) });
      } finally {
        frame?.close();
      }
    };
  }

  function tracker(onPose, onMotion, status) {
    let candidate = '', latched = '', since = 0, count = 0, previous;
    return ({ palm, pose, time }) => {
      if (candidate !== pose) {
        candidate = pose;
        since = time;
        count = 0;
      }
      // Hold a pose for three frames. A single miss should not draw a second photo.
      if (++count >= 3 && time - since >= (pose ? 120 : 300)) {
        if (pose !== latched) {
          latched = pose;
          if (pose) onPose(pose);
        }
        status(({ open: '已张掌', fist: '已握拳', victory: '剪刀手' })[pose]
          || (palm ? '已看到手' : '请举起一只手'));
      }
      if (!palm || pose !== 'open' || latched !== 'open') {
        previous = null;
        return;
      }
      if (previous && time - previous.time < 250) {
        const dx = palm.x - previous.x, dy = palm.y - previous.y;
        if (Math.hypot(dx, dy) < 0.16) {
          // Low-pass small movements and damp jitter at rest.
          palm.x -= dx * 0.4;
          palm.y -= dy * 0.4;
          if (Math.hypot(dx, dy) > 0.003) onMotion(dx * 0.6, dy * 0.6);
        }
      }
      previous = { ...palm, time };
    };
  }

  function stop() {
    current?.end(new DOMException('已取消', 'AbortError'));
  }

  function start(video, onPose, onMotion, onStatus) {
    stop();
    return new Promise((resolve, reject) => {
      let worker, stream, timeout, raf, url, lastStatus, ready = false, busy = false;
      let lastTime = -1, sent = -100;
      const session = current = { end };
      const base = new URL('assets/hand/', document.baseURI).href;
      const model = base + 'gesture_recognizer.task';
      const status = text => {
        if (current !== session || lastStatus === text) return;
        lastStatus = text;
        onStatus(text);
      };
      const track = tracker(onPose, onMotion, status);

      function end(error) {
        if (current !== session) return;
        current = null;
        clearTimeout(timeout);
        cancelAnimationFrame(raf);
        worker?.terminate();
        if (url) URL.revokeObjectURL(url);
        stream?.getTracks().forEach(t => t.stop());
        if (stream && video.srcObject === stream) video.srcObject = null;
        if (!ready) reject(error);
        else if (error.name !== 'AbortError') onStatus(error.message, 'stopped');
      }

      function failed() {
        end(new Error(ready ? '手势识别已中断' : '手势加载失败，请检查网络或换用新版 Chrome 或 Edge'));
      }

      async function tick(now) {
        if (current !== session) return;
        raf = requestAnimationFrame(tick);
        if (busy || now - sent < 55 || video.readyState < 2 || video.currentTime === lastTime) return;
        sent = now;
        lastTime = video.currentTime;
        busy = true;
        try {
          const frame = await createImageBitmap(video);
          if (current !== session) return frame.close();
          worker.postMessage({ frame, time: now }, [frame]);
        } catch { failed(); }
      }

      async function init() {
        if (!navigator.mediaDevices?.getUserMedia) {
          end(new Error('请用本机地址或 HTTPS 打开，才能使用摄像头'));
          return;
        }
        if (!window.Worker || !window.OffscreenCanvas || !window.createImageBitmap) {
          end(new Error('请用新版 Chrome 或 Edge 开启手势'));
          return;
        }
        status('请允许使用摄像头');
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: false,
            video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24 } }
          });
          // The camera permission dialog can outlive an explicit cancellation.
          if (current !== session) return stream.getTracks().forEach(t => t.stop());
          stream.getVideoTracks()[0].onended = () => end(new Error('摄像头已断开'));
          video.muted = true;
          video.playsInline = true;
          video.srcObject = stream;
          timeout = setTimeout(() => end(new Error('摄像头启动超时')), 10000);
          await video.play();
        } catch (error) {
          end(new Error(({
            NotAllowedError: '未获摄像头权限，仍可用鼠标操作',
            NotFoundError: '没有找到摄像头',
            NotReadableError: '摄像头可能正被其他应用占用'
          })[error.name] || '摄像头暂不可用'));
          return;
        }
        if (current !== session) return;
        clearTimeout(timeout);
        status('正在加载手势识别');
        url = URL.createObjectURL(new Blob(['(', handWorker.toString(), ')()'], { type: 'text/javascript' }));
        worker = new Worker(url);
        worker.onerror = failed;
        worker.onmessageerror = failed;
        timeout = setTimeout(failed, 60000);
        worker.onmessage = ({ data }) => {
          if (current !== session) return;
          if (data.error) return failed();
          if (data.ready) {
            clearTimeout(timeout);
            ready = true;
            status('请举起一只手');
            raf = requestAnimationFrame(tick);
            resolve();
          } else {
            busy = false;
            track(data);
          }
        };
        worker.postMessage({ base, model });
      }
      init().catch(failed);
    });
  }

  window.NoelHand = { start, stop };
  window.addEventListener('pagehide', stop);
})();
