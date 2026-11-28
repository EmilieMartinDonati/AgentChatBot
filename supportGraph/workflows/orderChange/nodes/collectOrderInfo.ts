import { getModel } from "@/lib/llm";
import {
    GraphNode,
    Command,
    END
} from "@langchain/langgraph";
import * as z from "zod";
import { SystemMessage } from "@langchain/core/messages";

import { OrderFlowSchema } from "..";

const orderRequestSchema = z.object({
    orderId: z.string().optional().describe("It's a simplified ID that would look like so : ACM-1001"),
    customerEmail: z.string().optional(),
    shippingDate: z.string().optional().describe("The original shipping date of the order")
})

const orderShippingDateChangeSchema = orderRequestSchema.extend({
    newShippingDate: z.string().describe("The new shipping date the user would like to select"),
    reason: z.string().optional().describe("A motive for changing the shipping date of the order, if provided by the user"),
})

const orderItemsChangeSchema = orderRequestSchema.extend({
    formerItem: z.string().describe("The name of a product like 'backpack'."),
    newItem: z.string().describe("The name of a product like 'backpack'.")
})

const orderCancellationSchema = orderRequestSchema.extend({
    reason: z.string().describe("The reason why the user wants to cancel their order, if provided by user.")
})

export const collectOrderInfo: GraphNode<OrderFlowSchema> = async (state) => {

    const messages = state.messages;
    const orderIntent = state.orderIntent

    const llm = getModel("extraction")

    let schema = orderRequestSchema;

    switch (orderIntent) {
        case "cancellation":
            schema = orderCancellationSchema;
            break;
        case "itemsChange":
            schema = orderItemsChangeSchema;
            break;
        case "shippingDateChange":
            schema = orderShippingDateChangeSchema;
            break;
        default:
            const x: never = orderIntent;
            break;
    }

    const structuredLlm = llm.withStructuredOutput(schema)

    const instructions = `You are tasked with inferring from the user messages the relevant info about the order they want to modify.
    You are being given a costumer intent ${orderIntent} telling you what they want to do with the order, whether they want to :
    - cancel it.
    - change an item in their order.
    - change the shipping date of their order.
    - change the shipping address of their order.

    For each field in your schema, you are asked to fill them with the information from the user messages.
    Do not invent any data you do not have. If you cannot find the relevant information, leave the field empty.
    `

    const orderDataExtraction = await structuredLlm.invoke(
        [new SystemMessage(instructions), ...messages]
    )

    const { orderId, customerEmail, shippingDate } = orderDataExtraction

    let canFetchOrder = false;
    if (orderId || (customerEmail && shippingDate)) {
        canFetchOrder = true;
    }

    return new Command({
        goto: END
    })
}