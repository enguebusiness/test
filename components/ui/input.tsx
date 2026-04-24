import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  /** Utiliser sur fond clair (pages auth, client) */
  light?: boolean;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, style, light = false, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s/g, "-");
    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className={cn(
              "block text-[10px] font-medium uppercase tracking-widest mb-1.5",
              light ? "text-gray-500" : "text-white/35"
            )}
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "w-full rounded-lg px-3 py-2.5 text-sm outline-none transition-colors",
            light
              ? "bg-white border border-gray-200 text-gray-900 placeholder:text-gray-400 focus:border-gray-400"
              : "placeholder:text-white/20",
            error && "ring-1 ring-red-500/50",
            className
          )}
          style={
            light
              ? style
              : {
                  background: "rgba(255,255,255,0.04)",
                  border: "0.5px solid rgba(229,229,229,0.13)",
                  color: "rgba(229,229,229,0.8)",
                  ...style,
                }
          }
          {...props}
        />
        {error && (
          <p className={cn("mt-1 text-xs", light ? "text-red-500" : "text-red-400/80")}>
            {error}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
