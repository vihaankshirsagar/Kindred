import type { ReactNode } from "react";
import { BlurFade } from "@/components/fx";

export default function AppTemplate({ children }: { children: ReactNode }) {
  return (
    <BlurFade inView={false} y={10} blur={6} duration={0.45}>
      {children}
    </BlurFade>
  );
}
