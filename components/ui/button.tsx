import * as React from "react";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  tone?: "dark" | "primary" | "warning" | "secondary" | "danger";
};

const tones = {
  dark: "bg-slate-900",
  primary: "bg-blue-600",
  warning: "bg-amber-500",
  secondary: "bg-indigo-600",
  danger: "bg-rose-600"
};

export function Button({ className = "", tone = "dark", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={`button text-white ${tones[tone]} ${className}`} {...props} />;
}
