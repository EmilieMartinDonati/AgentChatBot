import { z } from "zod";
import { db } from "./db";

export const orderStatusSchema = z.enum([
  "pending", "confirmed", "packed", "shipped", "delivered", "cancelled",
]);

export type OrderStatus = z.infer<typeof orderStatusSchema>;

export const orderStatusLabels: Record<OrderStatus, string> = {
  "pending": "en cours de confirmation",
  "confirmed": "Confirmée",
  "packed": "préparée",
  "shipped": "remise au distributeur",
  "delivered": "livré",
  "cancelled": "annulé"
}

export const itemsSchema = z.object({
  sku: z.string(),
  name: z.string(),
  quantity: z.number()
})

// Same shape as the documents inserted by scripts/seed-orders.ts
export const orderSchema = z.object({
  orderId: z.string(),
  orgId: z.string(),
  customerName: z.string(),
  customerEmail: z.string(),
  items: z.array(itemsSchema),
  status: orderStatusSchema,
  shippingDate: z.date(),
  rescheduleCount: z.number(),
  createdAt: z.date(),
});

export type Order = z.infer<typeof orderSchema>

export type OrderItem = z.infer<typeof itemsSchema>

export const ordersCollection = () => db.collection<Order>("orders");

/** "2026-11-06" -> [start of that day, start of the next day[, to match a stored Date on that day */
export function dayRange(isoDate: string): { $gte: Date; $lt: Date } {
  const start = new Date(`${isoDate}T00:00:00`);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { $gte: start, $lt: end };
}

export const getOrder = async ({ orderId, shippingDate, customerEmail, orgId }: {
  orderId?: string,
  shippingDate?: string,
  customerEmail?: string,
  orgId: string
}) => {

  if (!orgId) {
    throw new Error("Missing organization id in getOrder")
  }

  // Either the order number, or the email AND the shipping date together
  if (!orderId && !(shippingDate && customerEmail)) {
    throw new Error("Missing parameters in getOrder")
  }

  const query: Record<string, unknown> = { orgId }
  if (orderId) {
    query.orderId = orderId
  }
  else {
    query.customerEmail = customerEmail!.trim().toLowerCase()
    query.shippingDate = dayRange(shippingDate!)
  }

  const order = await ordersCollection().findOne(query)

  return order
}

export const updateOrderDeliveryDate = async ({ orgId, orderId, requestedDate }: { orgId: string, orderId: string, requestedDate: string }) => {
  if (!orgId || !orderId || !requestedDate) {
    throw new Error("Missing parameters in updateOrderDeliveryDate")
  }

  const result = await ordersCollection().updateOne(
    { orgId, orderId },
    {
      $set: { shippingDate: new Date(`${requestedDate}T12:00:00`) }, // stored as a Date, like in the seed
      $inc: { rescheduleCount: 1 },
    },
  )

  if (result.matchedCount === 0) {
    throw new Error(`Order ${orderId} not found for organization ${orgId}`)
  }

  return result;
}



// ------- for vitest tests ----- //

function daysFromNow(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(12, 0, 0, 0);
  return d;
}

export const createOrderData = (isForTest = false) => {

  const orders: Order[] = [
    // ---------------- Acme Outdoor ----------------
    {
      orderId: "ACM-1001", orgId: "acme-outdoor", customerName: "Lucie Martin", customerEmail: "lucie.martin@example.com",
      items: [{ sku: "ACM-TNT-402", name: "Basecamp 4 Tent", quantity: 1 }],
      status: "confirmed", shippingDate: daysFromNow(3), rescheduleCount: 0, createdAt: daysFromNow(-2),
    },
    {
      orderId: "ACM-1002", orgId: "acme-outdoor", customerName: "Karim Benali", customerEmail: "karim.benali@example.com",
      items: [{ sku: "ACM-PAK-045", name: "Trailhead 45L Backpack", quantity: 1 }, { sku: "ACM-SHO-310", name: "Granite Mid GTX Boots", quantity: 1 }],
      status: "packed", shippingDate: daysFromNow(1), rescheduleCount: 0, createdAt: daysFromNow(-4),
    },
    {
      orderId: "ACM-1003", orgId: "acme-outdoor", customerName: "Sophie Durand", customerEmail: "sophie.durand@example.com",
      items: [{ sku: "ACM-BAG-015", name: "Nordwand -15 Sleeping Bag", quantity: 2 }],
      status: "shipped", shippingDate: daysFromNow(-1), rescheduleCount: 0, createdAt: daysFromNow(-6),
    },
    {
      orderId: "ACM-1004", orgId: "acme-outdoor", customerName: "Thomas Leroy", customerEmail: "thomas.leroy@example.com",
      items: [{ sku: "ACM-TNT-201", name: "Summit 2 Tent", quantity: 1 }],
      status: "pending", shippingDate: daysFromNow(5), rescheduleCount: 2, createdAt: daysFromNow(-1), // already rescheduled twice
    },

    // ---------------- Bloom & Co ----------------
    {
      orderId: "BLM-2001", orgId: "bloom-cosmetics", customerName: "Emma Petit", customerEmail: "emma.petit@example.com",
      items: [{ sku: "BLM-SER-01", name: "Glow Vitamin C Serum", quantity: 1 }],
      status: "pending", shippingDate: daysFromNow(1), rescheduleCount: 0, createdAt: daysFromNow(0),
    },
    {
      orderId: "BLM-2002", orgId: "bloom-cosmetics", customerName: "Chloé Bernard", customerEmail: "chloe.bernard@example.com",
      items: [{ sku: "BLM-CRM-02", name: "Cloud Night Cream", quantity: 1 }, { sku: "BLM-LIP-04", name: "Honey Lip Mask", quantity: 2 }],
      status: "confirmed", shippingDate: daysFromNow(1), rescheduleCount: 0, createdAt: daysFromNow(-1),
    },
    {
      orderId: "BLM-2003", orgId: "bloom-cosmetics", customerName: "Léa Moreau", customerEmail: "lea.moreau@example.com",
      items: [{ sku: "BLM-SPF-05", name: "Daily Shield SPF 50", quantity: 3 }],
      status: "delivered", shippingDate: daysFromNow(-5), rescheduleCount: 0, createdAt: daysFromNow(-8),
    },

    // ---------------- Fjord Home ----------------
    {
      orderId: "FJH-3001", orgId: "fjord-home", customerName: "Julien Roux", customerEmail: "julien.roux@example.com",
      items: [{ sku: "FJH-SOF-12", name: "Oslo 3-seat Sofa", quantity: 1 }],
      status: "confirmed", shippingDate: daysFromNow(10), rescheduleCount: 0, createdAt: daysFromNow(-7), // > 72h away: free change
    },
    {
      orderId: "FJH-3002", orgId: "fjord-home", customerName: "Camille Fournier", customerEmail: "camille.fournier@example.com",
      items: [{ sku: "FJH-BED-20", name: "Bergen Double Bed", quantity: 1 }, { sku: "FJH-WAR-07", name: "Tromso Wardrobe", quantity: 1 }],
      status: "confirmed", shippingDate: daysFromNow(2), rescheduleCount: 0, createdAt: daysFromNow(-12), // 24-72h away: €25 fee
    },
    {
      orderId: "FJH-3003", orgId: "fjord-home", customerName: "Antoine Girard", customerEmail: "antoine.girard@example.com",
      items: [{ sku: "FJH-TAB-03", name: "Aalborg Dining Table", quantity: 1 }],
      status: "shipped", shippingDate: daysFromNow(0), rescheduleCount: 0, createdAt: daysFromNow(-14), // too late to change
    },
  ];
  return isForTest ? orders.map((o) => ({ ...o, orderId: o.orderId + "-VITEST" })) : orders
}

export const createBatchOrders = async (data: Array<Order>) => {
  await ordersCollection().insertMany(data)
  return data.map((order) => order.orderId)
}

export const deleteBatchOrders = async (orderIds: Array<string>) => {
  try {
    const { deletedCount, acknowledged } = await ordersCollection().deleteMany({
      orderId: { $in: orderIds }
    })
    if (!acknowledged) {
      throw new Error("Deleted of orders in batch failed")
    }
    if (deletedCount < orderIds.length) {
      console.warn("Some order were not deleted")
    }
    return acknowledged

  }
  catch (e) {
    if (e instanceof Error) {
      console.log("Error deleting batch orders", JSON.stringify(orderIds), e.message)
      throw e
    }
  }
}

export const getTestOrders = async (orgId: string) => {
  try {
    const orders = await ordersCollection().find({
      orgId: orgId,
      orderId: {
        $regex: "-VITEST$"
      }
    }).toArray()
    return orders
  }
  catch (e) {
    if (e instanceof Error) {
      console.log("Error getting test orders", e.message, e.stack)
      throw e
    }
  }
}