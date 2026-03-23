"use client";

interface SkeletonProps {
  className?: string;
  style?: React.CSSProperties;
}

export default function Skeleton({ className = "", style = {} }: SkeletonProps) {
  return (
    <div
      className={`animate-pulse rounded-md ${className}`}
      style={{
        background: "rgba(255, 255, 255, 0.05)",
        ...style,
      }}
    />
  );
}
