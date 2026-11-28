// import { beforeEach, describe, expect, test, beforeAll, afterAll } from "vitest";
// import { createOrderData } from "@/lib/orders";
// import { createBatchOrders, deleteBatchOrders, getTestOrders } from "@/lib/orders";

// import acmeOutdoorPolicy from "@/policies/acme-outdoor.json"
// import bloomCosmeticsPolicy from "@/policies/bloom-cosmetics.json"
// import fjordHomePolicy from "@/policies/fjord-home.json"


// describe("policy compliance for org id", () => {
//     let orderIds: Array<string>

//     beforeAll(async () => {
//         const orderData = createOrderData(true)
//         orderIds = await createBatchOrders(orderData)
//     })
//     afterAll(async () => {
//         await deleteBatchOrders(orderIds)
//         // await client.close()
//     })

//     test("comply with acme-outdoor policy", async () => {
//         const orgId = "acme-outdoor";
//         const orders = (await getTestOrders(orgId)) || [];
//         for (const order of orders) {

//         }

//     })

//     test("comply with bloom-cosmetics policy", async () => {
//         const orgId = "bloom-cosmetics";
//         const orders = (await getTestOrders(orgId)) || [];

//     })
//     test("comply with fjord-home policy", async () => {
//         const orgId = "fjord-home";
//         const orders =  (await getTestOrders(orgId)) || [];

//     })
// })