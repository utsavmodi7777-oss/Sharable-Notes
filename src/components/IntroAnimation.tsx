import { useEffect, useRef, useState } from "react";
import { FileText, Sparkles } from "lucide-react";

interface IntroAnimationProps {
  onComplete: () => void;
}

export const IntroAnimation = ({ onComplete }: IntroAnimationProps) => {
  const [stage, setStage] = useState<"logo" | "text" | "fade">("logo");
  const [videoAvailable, setVideoAvailable] = useState(true);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    // If a video is available, prefer advancing stages based on the video's end event.
    if (videoAvailable && videoRef.current) {
      const v = videoRef.current;
      const onEnded = () => {
        setStage("text");
        const textTimer = setTimeout(() => setStage("fade"), 900);
        const completeTimer = setTimeout(onComplete, 1600);
        // cleanup when video ends
        return () => {
          clearTimeout(textTimer);
          clearTimeout(completeTimer);
        };
      };

      v.addEventListener("ended", onEnded);
      return () => v.removeEventListener("ended", onEnded);
    }

    // Fallback timing when no video is available or still loading: mimic original timings
    const logoTimer = setTimeout(() => setStage("text"), 1200);
    const textTimer = setTimeout(() => setStage("fade"), 2400);
    const completeTimer = setTimeout(onComplete, 3200);

    return () => {
      clearTimeout(logoTimer);
      clearTimeout(textTimer);
      clearTimeout(completeTimer);
    };
  }, [onComplete, videoAvailable]);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-gradient-to-br from-background via-primary/5 to-accent/5 transition-opacity duration-700 ${
        stage === "fade" ? "opacity-0" : "opacity-100"
      }`}
    >
      {/* Animated particles background */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-primary/20 rounded-full animate-float"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 2}s`,
              animationDuration: `${3 + Math.random() * 2}s`,
            }}
          />
        ))}
      </div>

      {/* Main content */}
      <div className="relative flex flex-col items-center gap-6">
        {/* Logo area: show intro video if available, otherwise fallback to icon */}
        <div
          className={`relative transition-all duration-1000 ${
            stage === "logo"
              ? "scale-0 rotate-180 opacity-0"
              : "scale-100 rotate-0 opacity-100"
          }`}
        >
          <div className="absolute inset-0 bg-primary/20 rounded-full blur-3xl animate-pulse" />

          {videoAvailable ? (
            <div className="relative rounded-3xl shadow-2xl overflow-hidden bg-black">
              <video
                ref={videoRef}
                src="/intro.mp4"
                className="w-40 h-40 object-cover block"
                autoPlay
                muted
                playsInline
                onError={() => setVideoAvailable(false)}
              />
            </div>
          ) : (
            <div className="relative bg-gradient-to-br from-primary to-accent p-8 rounded-3xl shadow-2xl">
              <FileText className="w-20 h-20 text-white" strokeWidth={1.5} />
              <Sparkles className="absolute -top-2 -right-2 w-8 h-8 text-accent animate-pulse" />
            </div>
          )}
        </div>

        {/* Text animation */}
        <div
          className={`flex flex-col items-center gap-2 transition-all duration-1000 delay-300 ${
            stage === "logo"
              ? "opacity-0 translate-y-8"
              : stage === "text"
              ? "opacity-100 translate-y-0"
              : "opacity-0 -translate-y-8"
          }`}
        >
          <h1 className="text-5xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent animate-gradient">
            Shareable Notes
          </h1>
          <p className="text-muted-foreground text-lg tracking-wider">
            Your ideas, beautifully organized
          </p>
        </div>

        {/* Loading indicator */}
        <div
          className={`w-32 h-1 bg-border rounded-full overflow-hidden transition-opacity duration-500 ${
            stage === "fade" ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className="h-full bg-gradient-to-r from-primary to-accent animate-slide-right" />
        </div>
      </div>
    </div>
  );
};
