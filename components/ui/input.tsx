import { forwardRef, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, style, ...props }, ref) => {
    const inputId = id ?? label?.toLowerCase().replace(/\s/g, "-");
    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="block text-[10px] font-medium uppercase tracking-widest text-white/35 mb-1.5"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            "w-full rounded-lg px-3 py-2.5 text-sm outline-none transition-colors placeholder:text-white/20",
            error && "ring-1 ring-red-500/50",
            className
          )}
          style={{
            background: "rgba(255,255,255,0.04)",
            border: "0.5px solid rgba(229,229,229,0.13)",
            color: "rgba(229,229,229,0.8)",
            ...style,
          }}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-red-400/80">{error}</p>}
      </div>
    );
  }
);

Input.displayName = "Input";
