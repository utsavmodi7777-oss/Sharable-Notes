import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { startFaviconAnimation } from "./lib/faviconAnimator";

// Start animated favicon using the intro video. This will attempt to play
// `/intro.mp4` and update the tab icon from the video's frames.
try {
	startFaviconAnimation('/intro.mp4', 8);
} catch (e) {
	// Ignore errors in environments where document/window aren't available
}

createRoot(document.getElementById("root")!).render(<App />);
