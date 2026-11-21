import React from "react";

interface AuroraLogoProps {
  className?: string;
  size?: number;
}

const AuroraLogo = ({ className, size = 35 }: AuroraLogoProps) => {
  return (
    <img
      src="/img/brand/aurora-logo.svg"
      alt="AURORA"
      className={className}
      style={{ width: "auto", height: `${size}px`, display: "block" }}
    />
  );
};

export default AuroraLogo;
