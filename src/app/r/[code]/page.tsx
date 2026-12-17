import type { Metadata } from "next";
import { Suspense } from "react";
import { RoomPage } from "@/components/room/RoomPage";

export const metadata: Metadata = { robots: { index: false } };

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-[100svh] bg-midnight" />}>
      <RoomPage />
    </Suspense>
  );
}
