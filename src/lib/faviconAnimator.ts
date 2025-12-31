// Draw frames from a muted looping video to a small canvas and set the
// page favicon to the canvas data URL repeatedly. This simulates an
// animated favicon using the `/intro.mp4` video.
export function startFaviconAnimation(videoSrc = '/intro.mp4', fps = 8) {
  if (typeof document === 'undefined' || typeof window === 'undefined') return () => {};

  const head = document.head || document.getElementsByTagName('head')[0];

  // Prefer existing icon link if present
  let link: HTMLLinkElement | null = head.querySelector("link[rel~='icon']");
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    head.appendChild(link);
  }

  const video = document.createElement('video');
  video.src = videoSrc;
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  video.crossOrigin = 'anonymous';
  video.style.display = 'none';

  // Small square canvas for favicon; browsers show favicons at small sizes.
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  document.body.appendChild(video);

  let intervalId: number | null = null;

  const drawFrame = () => {
    if (!ctx) return;
    try {
      // Fill background transparent then draw centered video frame
      ctx.clearRect(0, 0, size, size);
      // drawImage may throw if video not ready or cross-origin restricted
      ctx.drawImage(video, 0, 0, size, size);
      const data = canvas.toDataURL('image/png');
      link!.href = data;
    } catch (e) {
      // ignore drawing errors (video not ready or CORS)
    }
  };

  const start = async () => {
    try {
      await video.play();
    } catch (e) {
      // autoplay might be blocked; try to still draw when canplay
    }
    if (intervalId == null) intervalId = window.setInterval(drawFrame, 1000 / fps);
  };

  const onCanPlay = () => start();
  video.addEventListener('canplay', onCanPlay);

  // Try to start immediately in case canplay already fired
  if (video.readyState >= 3) start();

  // Return a cleanup function
  return () => {
    if (intervalId != null) window.clearInterval(intervalId);
    video.removeEventListener('canplay', onCanPlay);
    try { video.pause(); } catch {}
    if (video.parentNode) video.parentNode.removeChild(video);
    if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
  };
}
