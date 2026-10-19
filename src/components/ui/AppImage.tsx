"use client";

import React, { useState, useCallback, useMemo, memo } from "react";
import Image from "next/image";
import { logoApp } from "@/lib/core/image";

interface AppImageProps {
  src: string | string[];
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  priority?: boolean;
  quality?: number;
  placeholder?: "blur" | "empty";
  blurDataURL?: string;
  fill?: boolean;
  sizes?: string;
  onClick?: () => void;
  onLoad?: React.ComponentProps<typeof Image>["onLoad"];
  onError?: React.ComponentProps<typeof Image>["onError"];
  fallbackSrc?: string | string[];
  loading?: "lazy" | "eager";
  unoptimized?: boolean;
  style?: React.CSSProperties;
  [key: string]: unknown;
}

const AppImage = memo(function AppImage({
  src,
  alt,
  width,
  height,
  className = "",
  priority = false,
  quality = 85,
  placeholder = "empty",
  blurDataURL,
  fill = false,
  sizes,
  onClick,
  fallbackSrc = logoApp,
  loading = "lazy",
  unoptimized = false,
  style,
  onLoad,
  onError,
  ...props
}: AppImageProps) {
  const sources = useMemo(
    () =>
      [
        ...(Array.isArray(src) ? src : [src]),
        ...(Array.isArray(fallbackSrc) ? fallbackSrc : [fallbackSrc]),
      ].filter(Boolean),
    [src, fallbackSrc],
  );
  const sourceKey = sources.join("\u0000");
  const [imageState, setImageState] = useState({ key: sourceKey, index: 0 });

  if (imageState.key !== sourceKey) {
    setImageState({ key: sourceKey, index: 0 });
  }

  const imageSrc = sources[imageState.index];
  const [isLoading, setIsLoading] = useState(true);

  const isExternalUrl = useMemo(
    () => typeof imageSrc === "string" && imageSrc.startsWith("http"),
    [imageSrc],
  );
  const resolvedUnoptimized = unoptimized || isExternalUrl;

  const handleError = useCallback(
    (event: React.SyntheticEvent<HTMLImageElement>) => {
      if (imageState.index < sources.length - 1) {
        setImageState((current) => ({
          ...current,
          index: current.index + 1,
        }));
      }
      setIsLoading(false);
      onError?.(event);
    },
    [imageState.index, onError, sources.length],
  );

  const handleLoad = useCallback(
    (event: React.SyntheticEvent<HTMLImageElement>) => {
      setIsLoading(false);
      onLoad?.(event);
    },
    [onLoad],
  );

  const imageClassName = useMemo(() => {
    const classes = [className];
    if (isLoading) classes.push("bg-gray-200");
    if (onClick)
      classes.push(
        "cursor-pointer hover:opacity-90 transition-opacity duration-200",
      );
    return classes.filter(Boolean).join(" ");
  }, [className, isLoading, onClick]);

  const imageProps = useMemo(() => {
    const baseProps: React.ComponentProps<typeof Image> = {
      src: imageSrc,
      alt,
      className: imageClassName,
      quality,
      placeholder,
      unoptimized: resolvedUnoptimized,
      onError: handleError,
      onLoad: handleLoad,
      onClick,
      style,
    };

    if (priority) {
      baseProps.priority = true;
    } else {
      baseProps.loading = loading;
    }

    if (blurDataURL && placeholder === "blur") {
      baseProps.blurDataURL = blurDataURL;
    }

    return baseProps;
  }, [
    imageSrc,
    alt,
    imageClassName,
    quality,
    placeholder,
    blurDataURL,
    resolvedUnoptimized,
    priority,
    loading,
    handleError,
    handleLoad,
    onClick,
    style,
  ]);

  if (fill) {
    return (
      <div className="relative" style={{ width: "100%", height: "100%" }}>
        <Image
          {...imageProps}
          fill
          sizes={
            sizes || "(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
          }
          style={{ objectFit: "cover", ...style }}
          {...props}
          alt={alt}
        />
      </div>
    );
  }

  return (
    <Image
      {...imageProps}
      width={width || 400}
      height={height || 300}
      sizes={sizes}
      {...props}
      alt={alt}
    />
  );
});

AppImage.displayName = "AppImage";

export default AppImage;
