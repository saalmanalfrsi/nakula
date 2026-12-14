"use client";

import Link from "next/link";
import { forwardRef } from "react";
import { LoaderCircle } from "lucide-react";
import { playSound, type SoundName } from "@/lib/sound";
import { haptic } from "@/lib/settings";
import { useGate } from "@/components/transitions/Gate";

export type GlassVariant = "primary" | "secondary" | "ghost" | "danger" | "red" | "blue";
export type GlassSize = "sm" | "md" | "lg" | "icon";

interface CommonProps {
  variant?: GlassVariant;
  size?: GlassSize;
  icon?: React.ReactNode;
  iconRight?: React.ReactNode;
  loading?: boolean;
  sound?: SoundName | false;
  className?: string;
  children?: React.ReactNode;
}

type ButtonProps = CommonProps &
  Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children" | "className"> & { href?: undefined };

type LinkProps = CommonProps & {
  href: string;
  onClick?: React.MouseEventHandler<HTMLAnchorElement>;
  "aria-label"?: string;
  prefetch?: boolean;
  target?: string;
  rel?: string;
  /** Navigate with the shoji gate transition. */
  gate?: boolean;
};

export type GlassButtonProps = ButtonProps | LinkProps;

function classes(variant: GlassVariant, size: GlassSize, className?: string) {
  return `glass-btn glass-btn--${variant} glass-btn--${size} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blush/80 focus-visible:ring-offset-2 focus-visible:ring-offset-midnight ${className ?? ""}`;
}

/**
 * NAKULA's glass button. Works as a button or a link, plays a soft sound and a
 * light haptic tap, and supports loading and disabled states.
 */
export const GlassButton = forwardRef<HTMLButtonElement | HTMLAnchorElement, GlassButtonProps>(function GlassButton(
  props,
  ref,
) {
  const { variant = "secondary", size = "md", icon, iconRight, loading, sound = "tap", className, children } = props;
  const gateTo = useGate();
  const content = (
    <>
      {loading ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden /> : icon}
      {children != null && <span className="relative">{children}</span>}
      {!loading && iconRight}
    </>
  );

  const feedback = () => {
    if (sound) playSound(sound);
    haptic(8);
  };

  if (props.href !== undefined) {
    const { href, onClick, prefetch, target, rel, gate } = props as LinkProps;
    return (
      <Link
        ref={ref as React.Ref<HTMLAnchorElement>}
        href={href}
        prefetch={prefetch}
        target={target}
        rel={rel}
        aria-label={props["aria-label"]}
        className={classes(variant, size, className)}
        onClick={(e) => {
          if (gate && !e.metaKey && !e.ctrlKey && !e.shiftKey && e.button === 0) {
            e.preventDefault();
            if (sound) playSound(sound);
            haptic(8);
            onClick?.(e);
            gateTo(href);
            return;
          }
          feedback();
          onClick?.(e);
        }}
      >
        {content}
      </Link>
    );
  }

  const {
    variant: _v,
    size: _s,
    icon: _i,
    iconRight: _ir,
    loading: _l,
    sound: _snd,
    className: _c,
    children: _ch,
    onClick,
    disabled,
    type,
    ...rest
  } = props as ButtonProps;
  void _v;
  void _s;
  void _i;
  void _ir;
  void _l;
  void _snd;
  void _c;
  void _ch;
  return (
    <button
      ref={ref as React.Ref<HTMLButtonElement>}
      type={type ?? "button"}
      disabled={disabled || loading}
      data-loading={loading ? "true" : undefined}
      aria-busy={loading || undefined}
      className={classes(variant, size, className)}
      onClick={(e) => {
        feedback();
        onClick?.(e);
      }}
      {...rest}
    >
      {content}
    </button>
  );
});
