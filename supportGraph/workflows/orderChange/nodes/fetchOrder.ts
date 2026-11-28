import { getModel } from "@/lib/llm";
import {
    GraphNode,
    Command,
    END
} from "@langchain/langgraph";
import * as z from "zod";
import { SystemMessage } from "@langchain/core/messages";
import { OrderStatus, dayRange, orderStatusLabels, ordersCollection } from "@/lib/orders";
import { OrderFlowSchema } from "..";

import { OrderIntent } from "..";

const forbiddenStatuses: Array<OrderStatus> = ["cancelled", "delivered"];

const forbiddenStatusesByOrderIntent: Record<OrderIntent, Array<OrderStatus>> = {
    "cancellation": forbiddenStatuses,
    "shippingDateChange": [...forbiddenStatuses, "shipped"],
    "itemsChange": [...forbiddenStatuses, "packed", "shipped"]
}

export const fetchOrder: GraphNode<OrderFlowSchema> = async (state, config) => {

    const orderIntent = state.orderIntent;

    const forbiddenStatuses = forbiddenStatusesByOrderIntent[orderIntent]

    const context = config.context;
    if (!context) {
        throw new Error("Missing graph context");
    }
    const orgId = context.orgId;

    const customerEmail = state.request?.customerEmail
    const shippingDate = state.request?.shippingDate
    const orderId = state.request?.orderId

    const query: Record<string, any> = {
        orgId: orgId,
        status: { $nin: forbiddenStatuses }
    }
    if (orderId) {
        query.orderId = orderId
    }
    else if (customerEmail && shippingDate) {
        query.customerEmail = customerEmail.trim().toLowerCase();
        query.shippingDate = dayRange(shippingDate);
    }

    let order = await ordersCollection().findOne(query);

    if (!order) {
        const checkQuery = { ...query }
        delete checkQuery.status;
        checkQuery.status = { $in: forbiddenStatuses };

        order = await ordersCollection().findOne(query)
    }

    if (order && forbiddenStatuses.includes(order.status)) {
        return {
            response: `Votre commande ne peut malheureusement pas être modifiée. Elle est déjà ${orderStatusLabels[order.status]}`
        }
    }

    let userAnswer = "", nextNode = "";
    if (!order) {
        userAnswer = "Êtes-vous sûr que ces informations sont correctes ?. Nous ne trouvons pas votre commande.";
        nextNode = "inquireAboutOrder";
    }
    else if (order) {
        return new Command({
            goto: "checkPolicy"
        })
    }
}
