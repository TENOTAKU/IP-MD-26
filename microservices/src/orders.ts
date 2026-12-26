import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import type { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import * as schema from "./db/schema";

export type AppDatabase = BunSQLiteDatabase<typeof schema>;

export type CreateOrderInput = {
  productId: string;
  quantity: number;
};

export type CreateOrderResult =
  | {
      status: "created";
      order: typeof schema.orders.$inferSelect;
      item: typeof schema.orderItems.$inferSelect;
    }
  | { status: "invalid_input" }
  | { status: "product_not_found" };

export type CancelOrderResult =
  | {
      status: "cancelled";
      order: typeof schema.orders.$inferSelect;
    }
  | { status: "order_not_found" }
  | { status: "invalid_transition" };

export function createOrder(
  db: AppDatabase,
  actorId: string,
  input: CreateOrderInput,
): CreateOrderResult {
  if (!actorId || typeof actorId !== "string") {
    return { status: "invalid_input" };
  }

  if (
    typeof input.productId !== "string" ||
    input.productId.trim() === "" ||
    !Number.isInteger(input.quantity) ||
    input.quantity < 1 ||
    input.quantity > 5
  ) {
    return { status: "invalid_input" };
  }

  return db.transaction((tx) => {
    const product = tx
      .select()
      .from(schema.products)
      .where(eq(schema.products.id, input.productId))
      .get();

    if (!product) {
      return { status: "product_not_found" };
    }

    const orderId = randomUUID();
    const order = tx
      .insert(schema.orders)
      .values({
        id: orderId,
        ownerId: actorId,
        status: "pending",
        createdAt: new Date(),
      })
      .returning()
      .get();

    const item = tx
      .insert(schema.orderItems)
      .values({
        id: randomUUID(),
        orderId,
        productId: product.id,
        productNameSnapshot: product.name,
        unitPriceCents: product.priceSatang,
        quantity: input.quantity,
      })
      .returning()
      .get();

    return {
      status: "created",
      order,
      item,
    };
  });
}

export function cancelOrder(
  db: AppDatabase,
  actorId: string,
  orderId: string,
): CancelOrderResult {
  if (!actorId || !orderId) {
    return { status: "order_not_found" };
  }

  const existing = db
    .select()
    .from(schema.orders)
    .where(and(eq(schema.orders.id, orderId), eq(schema.orders.ownerId, actorId)))
    .get();

  if (!existing) {
    return { status: "order_not_found" };
  }

  if (existing.status !== "pending") {
    return { status: "invalid_transition" };
  }

  const updated = db
    .update(schema.orders)
    .set({ status: "cancelled" })
    .where(and(eq(schema.orders.id, orderId), eq(schema.orders.ownerId, actorId)))
    .returning()
    .get();

  return {
    status: "cancelled",
    order: updated,
  };
}