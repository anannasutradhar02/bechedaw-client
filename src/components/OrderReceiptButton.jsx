"use client";

import { useState } from "react";

function sanitizePdfText(value) {
    return String(value ?? "")
        .replace(/৳/g, "BDT ")
        .replace(/[^\x20-\x7E]/g, " ")
        .replace(/\\/g, "\\\\")
        .replace(/\(/g, "\\(")
        .replace(/\)/g, "\\)")
        .trim();
}

function buildReceiptPdfBlob(order) {
    const orderId = sanitizePdfText(order._id || order.id || "N/A");
    const shortId = sanitizePdfText(String(order._id || order.id || "order").slice(-8));
    const txId = sanitizePdfText(order.transactionId || order.paymentIntentId || "PAID");
    const amount = sanitizePdfText(
        Number(order.totalPrice ?? order.amount ?? 0).toLocaleString()
    );
    const itemTitle = sanitizePdfText(order.listingTitle || order.title || "Marketplace Item");
    const buyer = sanitizePdfText(order.buyerEmail || order.buyerName || "Buyer");
    const seller = sanitizePdfText(order.sellerEmail || order.sellerName || "Bechedaw Seller");
    const quantity = sanitizePdfText(order.quantity ?? 1);
    const status = sanitizePdfText(order.status || "Confirmed");
    const dateStr = sanitizePdfText(
        order.paidAt
            ? new Date(order.paidAt).toLocaleString()
            : new Date().toLocaleString()
    );

    const lines = [
        { y: 760, size: 18, text: "Bechedaw.com - Payment Receipt" },
        { y: 736, size: 10, text: `Receipt: #${shortId}   |   Status: PAID   |   Date: ${dateStr}` },
        { y: 700, size: 12, text: `Item:           ${itemTitle}` },
        { y: 676, size: 12, text: `Quantity:       ${quantity}` },
        { y: 652, size: 12, text: `Order ID:       ${orderId}` },
        { y: 628, size: 12, text: `Buyer:          ${buyer}` },
        { y: 604, size: 12, text: `Seller:         ${seller}` },
        { y: 580, size: 12, text: `Order Status:   ${status}` },
        { y: 556, size: 12, text: `Transaction ID: ${txId}` },
        { y: 516, size: 15, text: `Total Paid:     BDT ${amount}` },
        { y: 470, size: 9, text: "Banani, Dhaka, Bangladesh - Verified Recommerce Marketplace" },
    ];

    const streamCommands = [
        "0.95 0.96 0.98 rg",
        "40 495 515 48 re f",
        "0.06 0.09 0.16 rg",
        ...lines.map(
            (l) => `BT /F1 ${l.size} Tf 50 ${l.y} Td (${l.text}) Tj ET`
        ),
    ].join("\n");

    const objects = [
        "1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n",
        "2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n",
        "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>\nendobj\n",
        "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
        `5 0 obj\n<< /Length ${Buffer ? 0 : streamCommands.length} >>\nstream\n${streamCommands}\nendstream\nendobj\n`,
    ];

    const encoder = new TextEncoder();
    const contentByteLength = encoder.encode(streamCommands).length;
    objects[4] = `5 0 obj\n<< /Length ${contentByteLength} >>\nstream\n${streamCommands}\nendstream\nendobj\n`;

    let pdf = "%PDF-1.4\n";
    const offsets = [0];

    for (const obj of objects) {
        offsets.push(encoder.encode(pdf).length);
        pdf += obj;
    }

    const xrefStart = encoder.encode(pdf).length;
    pdf += `xref\n0 ${objects.length + 1}\n`;
    pdf += "0000000000 65535 f \n";
    for (let i = 1; i <= objects.length; i += 1) {
        pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
    }
    pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

    return new Blob([encoder.encode(pdf)], { type: "application/pdf" });
}

export default function OrderReceiptButton({ order, onBlockedPopup = null }) {
    const [downloading, setDownloading] = useState(false);

    if (!order || order.paymentStatus !== "paid") return null;

    const handleDownloadReceipt = () => {
        try {
            setDownloading(true);
            const blob = buildReceiptPdfBlob(order);
            const url = URL.createObjectURL(blob);
            const shortId = String(order._id || order.id || "order").slice(-8);

            const link = document.createElement("a");
            link.href = url;
            link.download = `bechedaw-receipt-${shortId}.pdf`;
            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(() => URL.revokeObjectURL(url), 1500);
        } catch {
            if (typeof onBlockedPopup === "function") {
                onBlockedPopup("Could not generate the PDF receipt.");
            }
        } finally {
            setDownloading(false);
        }
    };

    return (
        <button
            type="button"
            disabled={downloading}
            onClick={handleDownloadReceipt}
            className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
        >
            {downloading ? "Downloading..." : "Download PDF Receipt"}
        </button>
    );
}