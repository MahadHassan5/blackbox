import { NextResponse } from "next/server";
import {
  createCustomChaosState,
  createScenarioState,
  SCENARIO_LIST,
} from "@/lib/simulation/scenarios";
import type { CustomChaosConfig } from "@/lib/types";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ scenarios: SCENARIO_LIST });
  }
  const state = createScenarioState(id);
  return NextResponse.json({ state });
}

export async function POST(req: Request) {
  const config = (await req.json()) as CustomChaosConfig;
  const state = createCustomChaosState(config);
  return NextResponse.json({ state });
}
