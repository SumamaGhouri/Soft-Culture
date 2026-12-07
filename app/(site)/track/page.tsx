import type { Metadata } from "next";
import TrackClient from "@/components/TrackClient";

export const metadata: Metadata = { title: "Track your order" };
export default function TrackPage() { return <TrackClient />; }
