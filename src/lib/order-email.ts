import "server-only";

import { connectDB } from "./db";
import { User } from "@/models/User";
import type { IOrder } from "@/models/Order";
import { emailLayout, escapeHtml, sendEmail } from "./email";
import { getSiteSettings } from "./queries";
import { formatPrice } from "./utils";
import { optional } from "./env";

/**
 * Order confirmation email. Failing to send must never fail the order — the
 * customer has already paid, so problems here are logged and swallowed.
 */
export async function sendOrderConfirmation(order: IOrder): Promise<void> {
  try {
    await connectDB();

    const [settings, customer] = await Promise.all([
      getSiteSettings(),
      User.findById(order.userId).select("name email").lean(),
    ]);

    if (!customer?.email) return;

    const siteUrl = optional("NEXT_PUBLIC_SITE_URL", "http://localhost:3000");
    const orderUrl = `${siteUrl}/order/${order.orderNumber}`;

    const itemLines = order.items
      .map(
        (item) =>
          `  ${item.name} (${item.variantLabel}) × ${item.qty} — ${formatPrice(item.price * item.qty)}`,
      )
      .join("\n");

    const address = order.shippingAddress;
    const addressText = [
      address.name,
      address.line1,
      address.line2,
      `${address.city}, ${address.state} ${address.pincode}`,
      address.phone,
    ]
      .filter(Boolean)
      .join("\n");

    const itemRows = order.items
      .map(
        (item) => `
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #1f2942">
            <span style="color:#f5f1e8">${escapeHtml(item.name)}</span><br>
            <span style="font-size:13px;color:#8b92a5">${escapeHtml(item.variantLabel)} × ${item.qty}</span>
          </td>
          <td style="padding:10px 0;border-bottom:1px solid #1f2942;text-align:right;color:#c9a227;white-space:nowrap">
            ${formatPrice(item.price * item.qty)}
          </td>
        </tr>`,
      )
      .join("");

    await sendEmail({
      to: customer.email,
      subject: `Order ${order.orderNumber} confirmed — ${settings.businessName}`,
      text:
        `Thank you for your order.\n\n` +
        `Order ${order.orderNumber}\n\n${itemLines}\n\n` +
        `Subtotal: ${formatPrice(order.subtotal)}\n` +
        `Delivery: ${order.shipping === 0 ? "Free" : formatPrice(order.shipping)}\n` +
        `Total paid: ${formatPrice(order.total)}\n\n` +
        `Delivering to:\n${addressText}\n\n` +
        `Track it here: ${orderUrl}\n`,
      html: emailLayout({
        businessName: settings.businessName,
        heading: "Thank you for your order",
        bodyHtml: `
          <p style="margin:0 0 6px">Order <strong style="color:#f5f1e8">${order.orderNumber}</strong> is confirmed and paid.</p>
          <p style="margin:0 0 24px;font-size:13px;color:#8b92a5">We usually dispatch within two working days.</p>

          <table role="presentation" width="100%" style="border-collapse:collapse;margin-bottom:20px">
            ${itemRows}
            <tr>
              <td style="padding:12px 0 0;color:#8b92a5">Subtotal</td>
              <td style="padding:12px 0 0;text-align:right;color:#c9c6bd">${formatPrice(order.subtotal)}</td>
            </tr>
            <tr>
              <td style="padding:4px 0;color:#8b92a5">Delivery</td>
              <td style="padding:4px 0;text-align:right;color:#c9c6bd">${order.shipping === 0 ? "Free" : formatPrice(order.shipping)}</td>
            </tr>
            <tr>
              <td style="padding:12px 0 0;border-top:1px solid #1f2942;color:#f5f1e8"><strong>Total paid</strong></td>
              <td style="padding:12px 0 0;border-top:1px solid #1f2942;text-align:right;color:#c9a227"><strong>${formatPrice(order.total)}</strong></td>
            </tr>
          </table>

          <p style="margin:0 0 6px;font-size:11px;letter-spacing:2px;text-transform:uppercase;color:#8b92a5">Delivering to</p>
          <p style="margin:0 0 26px;font-size:14px;line-height:1.6;color:#c9c6bd">
            ${escapeHtml(addressText).replace(/\n/g, "<br>")}
          </p>

          <p style="margin:0"><a href="${escapeHtml(orderUrl)}" style="display:inline-block;padding:14px 28px;background:#c9a227;color:#0a0e1a;text-decoration:none;font-size:12px;letter-spacing:2px;text-transform:uppercase">View your order</a></p>
        `,
      }),
    });
  } catch (error) {
    console.error("[sendOrderConfirmation] failed", error);
  }
}

/**
 * Tells the customer their money is on its way back. As with the confirmation,
 * a failure here is logged and swallowed — the refund itself has already gone
 * through and must not be undone by an email problem.
 */
export async function sendRefundConfirmation(order: IOrder): Promise<void> {
  try {
    await connectDB();

    const [settings, customer] = await Promise.all([
      getSiteSettings(),
      User.findById(order.userId).select("name email").lean(),
    ]);

    if (!customer?.email) return;

    await sendEmail({
      to: customer.email,
      subject: `Refund sent for order ${order.orderNumber} — ${settings.businessName}`,
      text:
        `We've refunded ${formatPrice(order.total)} for order ${order.orderNumber}.\n\n` +
        `It goes back to however you paid, and usually takes 5–7 working days to appear.\n\n` +
        `If it hasn't arrived after that, ring us on ${settings.contact.phone || "the shop number"}.\n`,
      html: emailLayout({
        businessName: settings.businessName,
        heading: "Your refund is on its way",
        bodyHtml:
          `<p style="margin:0 0 20px">We've refunded <strong style="color:#c9a227">${formatPrice(order.total)}</strong> for order <strong style="color:#f5f1e8">${escapeHtml(order.orderNumber)}</strong>.</p>` +
          `<p style="margin:0 0 20px">It goes back to however you paid, and usually takes 5–7 working days to appear on your statement.</p>` +
          `<p style="margin:0;font-size:13px;color:#8b92a5">If it hasn't arrived after that, please ring us${settings.contact.phone ? ` on ${escapeHtml(settings.contact.phone)}` : ""} and we'll chase it.</p>`,
      }),
    });
  } catch (error) {
    console.error("[sendRefundConfirmation] failed", error);
  }
}
