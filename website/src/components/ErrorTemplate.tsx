"use client";

import Link from "next/link";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { LINKS } from "@/lib/content";

interface ErrorTemplateProps {
  code: string;
  title: string;
  description: string;
  onRetry?: () => void;
}

export default function ErrorTemplate({ code, title, description, onRetry }: ErrorTemplateProps) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#2C2D32] px-6 py-16 text-white">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-white/[0.08] bg-[#232428] shadow-[0_24px_70px_-20px_rgba(0,0,0,0.55)] md:flex md:max-w-2xl md:items-stretch">
        <div className="flex flex-col items-center justify-center border-b border-white/[0.08] bg-[#1e1f22]/60 px-8 py-8 text-center md:w-56 md:shrink-0 md:border-r md:border-b-0 md:py-10">
          <Link
            href="/"
            className="text-sm font-extrabold tracking-[-0.03em] text-[#ff4655] transition-opacity hover:opacity-85"
          >
            <p className="font-mono text-xl font-extrabold tracking-tight text-[#ff4655] md:text-7xl">
              {code}
            </p>
          </Link>
        </div>

        <div className="flex flex-1 flex-col justify-between p-8 text-center md:p-9 md:text-left">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">{title}</h1>
            <p className="mt-2.5 text-sm leading-relaxed text-[#b5bac1]">{description}</p>
          </div>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 md:justify-start">
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="btn-shimmer cursor-pointer inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-6px_rgba(255,70,85,0.45)] active:scale-[0.97]"
              >
                <RefreshCw className="h-4 w-4" />
                Try Again
              </button>
            )}

            <Link
              href="/"
              className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.97] ${
                onRetry
                  ? "border border-white/[0.12] bg-[#1e1f22] text-white hover:border-[#ff4655]/50"
                  : "btn-shimmer bg-white text-black hover:shadow-[0_10px_28px_-6px_rgba(255,70,85,0.45)]"
              }`}
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
          </div>

          <p className="mt-6 border-t border-white/[0.08] pt-4 text-xs text-[#949ba4]">
            Need help?{" "}
            <a
              href={LINKS.supportServer}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#ff7b86] underline decoration-[#ff7b86]/40 underline-offset-4 transition-opacity hover:opacity-80"
            >
              Join Support Server
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
