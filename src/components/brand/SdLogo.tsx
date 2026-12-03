import Image from "next/image";

type SdLogoProps = {
  size?: number;
  className?: string;
};

export function SdLogo({ size = 96, className = "" }: SdLogoProps) {
  return (
    <Image
      src="/brand/sd-logo-gold.png"
      alt="Shwe Dunn"
      width={size}
      height={size}
      className={`object-contain drop-shadow-[0_4px_14px_rgba(196,154,42,0.4)] ${className}`}
      priority
    />
  );
}
