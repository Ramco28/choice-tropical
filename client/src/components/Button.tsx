import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "outline" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  fullWidth?: boolean;
}

export default function Button({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
  children,
  ...props
}: ButtonProps) {
  const base =
    "font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2";

  const variants: Record<string, string> = {
    primary: "bg-primary text-white active:bg-primary-dark",
    secondary: "bg-secondary text-white active:bg-secondary-dark",
    outline: "border-2 border-primary text-primary active:bg-primary/10",
    danger: "bg-red-600 text-white active:bg-red-700",
    ghost: "text-gray-600 active:bg-gray-100",
  };

  const sizes: Record<string, string> = {
    sm: "py-2 px-3 text-sm",
    md: "py-3 px-6 text-base",
    lg: "py-4 px-8 text-lg",
  };

  return (
    <button
      className={`${base} ${variants[variant]} ${sizes[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
