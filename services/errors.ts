import { NextResponse } from "next/server";

import { handlePrismaError } from "@/services/errorHandler";

export class AppError extends Error {
  constructor(
    message: string,
    readonly status = 400,
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function apiErrorResponse(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: error.status },
    );
  }
  return handlePrismaError(error);
}
