import { logger } from "@/lib/logs";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    logger.error({
      message: "Something went wrong",
      importance: "medium",
      service: "testing",
    });

    await logger.flush();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { success: false, error: "Failed to emit test log" },
      { status: 500 },
    );
  }
}
