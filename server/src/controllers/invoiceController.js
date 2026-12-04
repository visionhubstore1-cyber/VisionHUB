import PDFDocument from "pdfkit";
import mongoose from "mongoose";
import Order from "../models/order.js";

export const downloadInvoice = async (req, res, next) => {
    try {
        const { id } = req.params;
        const userId = req.user._id;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid order ID"
            });
        }

        const order = await Order.findOne({
            _id: id,
            userId
        });

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found"
            });
        }

        const doc = new PDFDocument({
            size: "A4",
            margin: 45
        });

        res.setHeader("Content-Type", "application/pdf");
        res.setHeader(
            "Content-Disposition",
            `attachment; filename=VisionHUB-Invoice-${order._id}.pdf`
        );

        doc.pipe(res);

        doc.fontSize(24).font("Helvetica-Bold")
            .text("VisionHUB", { align: "center" });

        doc.fontSize(10).font("Helvetica")
            .text("INVOICE", { align: "center" });

        doc.moveDown(2);

        doc.fontSize(11).font("Helvetica-Bold")
            .text(`Invoice / Order ID: ${order._id}`);

        doc.font("Helvetica")
            .text(`Order Date: ${new Date(order.createdAt).toLocaleDateString("en-IN")}`);

        doc.text(`Payment Method: ${order.paymentMethod}`);
        doc.text(`Payment Status: ${order.paymentStatus}`);

        doc.moveDown();

        doc.font("Helvetica-Bold").text("Billing / Shipping Address");

        const address = order.shippingAddress;

        doc.font("Helvetica")
            .text(address.recipientName)
            .text(address.phone)
            .text(address.addressLine)
            .text(`${address.city}, ${address.state} - ${address.postalCode}`)
            .text(address.country);

        doc.moveDown(2);

        doc.font("Helvetica-Bold")
            .text("Product Details");

        doc.moveDown(0.5);

        const tableTop = doc.y;

        doc.fontSize(9)
            .text("Product", 45, tableTop, { width: 180 })
            .text("Qty", 230, tableTop, { width: 35 })
            .text("Price", 280, tableTop, { width: 75 })
            .text("Total", 380, tableTop, { width: 100 });

        let currentY = tableTop + 25;

        order.items.forEach(item => {
            if (currentY > 700) {
                doc.addPage();
                currentY = 50;
            }

            doc.font("Helvetica")
                .fontSize(9)
                .text(item.productName, 45, currentY, { width: 180 })
                .text(String(item.quantity), 230, currentY, { width: 35 })
                .text(`Rs. ${item.finalPrice.toFixed(2)}`, 280, currentY, { width: 75 })
                .text(`Rs. ${item.total.toFixed(2)}`, 380, currentY, { width: 100 });

            currentY += 30;
        });

        doc.y = currentY + 15;

        doc.fontSize(10)
            .text(`Original Subtotal: Rs. ${order.originalSubtotal.toFixed(2)}`, {
                align: "right"
            })
            .text(`Offer Discount: Rs. ${order.offerDiscount.toFixed(2)}`, {
                align: "right"
            })
            .text(`Coupon Discount: Rs. ${order.discount.toFixed(2)}`, {
                align: "right"
            })
            .text(`Delivery Charge: Rs. ${order.deliveryCharge.toFixed(2)}`, {
                align: "right"
            });

        doc.moveDown();

        doc.font("Helvetica-Bold")
            .fontSize(14)
            .text(`Grand Total: Rs. ${order.totalAmount.toFixed(2)}`, {
                align: "right"
            });

        doc.moveDown(3);

        doc.fontSize(10)
            .font("Helvetica")
            .text("Thank you for shopping with VisionHUB!", {
                align: "center"
            });

        doc.end();

    } catch (error) {
        next(error);
    }
};
