import { useEffect, useState } from "react";

interface FlyingHeart {
  id: number;
  left: string;
  animationDuration: string;
  opacity: number;
}

export default function FlyingHearts() {
  const [hearts, setHearts] = useState<FlyingHeart[]>([]);

  useEffect(() => {
    const timeouts = new Set<ReturnType<typeof setTimeout>>();
    const interval = setInterval(() => {
      setHearts(previousHearts => [
        ...previousHearts,
        {
          id: Date.now(),
          left: `${Math.random() * 100}vw`,
          animationDuration: `${Math.random() * 5 + 10}s`,
          opacity: Math.random() * 0.5 + 0.5,
        },
      ]);

      const timeout = setTimeout(() => {
        setHearts(previousHearts => previousHearts.slice(1));
        timeouts.delete(timeout);
      }, 5000);
      timeouts.add(timeout);
    }, 600);

    return () => {
      clearInterval(interval);
      timeouts.forEach(timeout => clearTimeout(timeout));
    };
  }, []);

  return (
    <div
      className="flying-hearts-container"
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        pointerEvents: "none",
        overflow: "hidden",
        zIndex: 0,
      }}
    >
      {hearts.map(heart => (
        <span
          key={heart.id}
          style={{
            position: "absolute",
            left: heart.left,
            top: "100%",
            fontSize: "2em",
            color: "#ff6b81",
            opacity: heart.opacity,
            animation: `fly ${heart.animationDuration} linear forwards`,
            transform: "translateY(0)",
          }}
        >
          ❤️
        </span>
      ))}
    </div>
  );
}
