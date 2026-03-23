import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

/**
 * GET /api/invoice/[id]
 * Returns the current status of an invoice.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const invoice = await prisma.invoice.findUnique({
    where: { id },
    include: { purchase: true },
  });

  if (!invoice) {
    return NextResponse.json(
      { error: "Invoice not found" },
      { status: 404 }
    );
  }

  // Check if expired
  if (
    invoice.status === "pending" &&
    new Date(invoice.expiresAt) < new Date()
  ) {
    await prisma.invoice.update({
      where: { id },
      data: { status: "expired" },
    });
    return NextResponse.json({ ...formatInvoice(invoice), status: "expired" });
  }

  return NextResponse.json(formatInvoice(invoice));
}

function formatInvoice(invoice: {
  id: string;
  type: string;
  trackIds: string;
  amountUsd: number;
  amountPepecash: number;
  depositAddress: string;
  buyerAddress: string;
  status: string;
  createdAt: Date;
  expiresAt: Date;
  txHash: string | null;
  purchase: { id: string; completedAt: Date } | null;
}) {
  return {
    id: invoice.id,
    type: invoice.type,
    trackIds: JSON.parse(invoice.trackIds),
    amountUsd: invoice.amountUsd,
    amountPepecash: invoice.amountPepecash,
    depositAddress: invoice.depositAddress,
    status: invoice.status,
    createdAt: invoice.createdAt.toISOString(),
    expiresAt: invoice.expiresAt.toISOString(),
    txHash: invoice.txHash,
    hasPurchase: !!invoice.purchase,
  };
}
