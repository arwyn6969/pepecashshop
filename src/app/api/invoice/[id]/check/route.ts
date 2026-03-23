import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { COUNTERPARTY_API, PEPECASH_ASSET } from "@/lib/constants";

/**
 * POST /api/invoice/[id]/check
 * Polls the Counterparty API for a PEPECASH SEND to the invoice deposit address.
 * On detection: updates invoice status and creates a Purchase record.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const invoice = await prisma.invoice.findUnique({ where: { id } });

  if (!invoice) {
    return NextResponse.json(
      { error: "Invoice not found" },
      { status: 404 }
    );
  }

  // Already completed
  if (invoice.status === "paid" || invoice.status === "confirmed") {
    return NextResponse.json({ status: invoice.status, txHash: invoice.txHash });
  }

  // Expired
  if (new Date(invoice.expiresAt) < new Date() && invoice.status === "pending") {
    await prisma.invoice.update({
      where: { id },
      data: { status: "expired" },
    });
    return NextResponse.json({ status: "expired" });
  }

  // Poll Counterparty API for sends to the deposit address
  try {
    // Strategy 1: Check Counterparty API v2 for sends
    const sendsRes = await fetch(
      `${COUNTERPARTY_API}/addresses/${invoice.depositAddress}/sends?asset=${PEPECASH_ASSET}&limit=10`
    );

    if (sendsRes.ok) {
      const sendsData = await sendsRes.json();
      const sends = sendsData.result || sendsData.data || [];

      // Look for a SEND matching or exceeding the invoice amount
      for (const send of sends) {
        const sendAmount = parseFloat(send.quantity_normalized || "0") ||
          (send.quantity ? send.quantity / 1e8 : 0);

        if (sendAmount >= invoice.amountPepecash) {
          // Payment found!
          const txHash = send.tx_hash || send.txid || null;

          // Update invoice
          await prisma.invoice.update({
            where: { id },
            data: {
              status: "detected",
              txHash,
            },
          });

          // Create purchase record
          await prisma.purchase.upsert({
            where: { invoiceId: id },
            update: {},
            create: {
              invoiceId: id,
              address: invoice.buyerAddress,
              trackIds: invoice.trackIds,
            },
          });

          return NextResponse.json({
            status: "detected",
            txHash,
          });
        }
      }
    }

    // Strategy 2: Fallback — check xchain.io
    try {
      const xchainRes = await fetch(
        `https://xchain.io/api/sends/${invoice.depositAddress}`
      );
      if (xchainRes.ok) {
        const xchainData = await xchainRes.json();
        const sends = xchainData.data || [];

        for (const send of sends) {
          if (send.asset !== PEPECASH_ASSET) continue;
          const sendAmount = parseFloat(send.quantity_normalized || "0");
          if (sendAmount >= invoice.amountPepecash) {
            const txHash = send.tx_hash || null;

            await prisma.invoice.update({
              where: { id },
              data: { status: "detected", txHash },
            });

            await prisma.purchase.upsert({
              where: { invoiceId: id },
              update: {},
              create: {
                invoiceId: id,
                address: invoice.buyerAddress,
                trackIds: invoice.trackIds,
              },
            });

            return NextResponse.json({ status: "detected", txHash });
          }
        }
      }
    } catch {
      // xchain fallback failed, continue with "pending"
    }

    // No payment found yet
    return NextResponse.json({ status: "pending" });
  } catch (err) {
    console.error("Payment check error:", err);
    return NextResponse.json({ status: "pending", error: "Check failed" });
  }
}
