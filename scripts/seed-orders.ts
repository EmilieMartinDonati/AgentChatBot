
import { client, db } from "../lib/db";

import { createOrderData } from "@/lib/orders";

export type OrderStatus = "pending" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled";

type Order = {
    orderId: string;
    orgId: string;
    customerName: string;
    customerEmail: string;
    items: { sku: string; name: string; quantity: number }[];
    status: OrderStatus;
    shippingDate: Date;
    rescheduleCount: number;
    createdAt: Date;
};


async function main() {
    const collection = db.collection<Order>("orders");
    try {
        await collection.deleteMany({});

        const orders = createOrderData()

        await collection.insertMany(orders);
        // A normal (non-vector) index: getOrder will always query by orgId + orderId
        await collection.createIndex({ orgId: 1, orderId: 1 }, { unique: true });

        console.log(`\n✅ Inserted ${orders.length} orders.`);
    } finally {
        await client.close();
    }
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});