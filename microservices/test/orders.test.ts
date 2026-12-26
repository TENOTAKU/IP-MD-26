import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/bun-sqlite";
import * as schema from "../src/db/schema";
import { cancelOrder, createOrder, type AppDatabase } from "../src/orders";

let sqlite: Database;
let db: AppDatabase;

const setupTables = (conn: Database) => {
  conn.run("PRAGMA foreign_keys = ON;");
  conn.run(`
    CREATE TABLE products (
      id TEXT PRIMARY KEY NOT NULL,
      sku TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      price_satang INTEGER NOT NULL,
      created_at INTEGER NOT NULL
    );
  `);
  conn.run(`
    CREATE TABLE orders (
      id TEXT PRIMARY KEY NOT NULL,
      owner_id TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pending', 'confirmed', 'cancelled')),
      created_at INTEGER NOT NULL
    );
  `);
  conn.run(`
    CREATE TABLE order_items (
      id TEXT PRIMARY KEY NOT NULL,
      order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
      product_id TEXT NOT NULL REFERENCES products(id),
      product_name_snapshot TEXT NOT NULL,
      unit_price_cents INTEGER NOT NULL,
      quantity INTEGER NOT NULL CHECK (quantity BETWEEN 1 AND 5)
    );
  `);
};

beforeEach(() => {
  sqlite = new Database(":memory:");
  setupTables(sqlite);
  db = drizzle(sqlite, { schema });

  db.insert(schema.products)
    .values({
      id: "pen-01",
      sku: "SKU-PEN-01",
      name: "Blue Gel Pen",
      priceSatang: 12900,
      createdAt: new Date("2026-01-01T00:00:00Z"),
    })
    .run();
});

afterEach(() => {
  sqlite.close();
});

describe("createOrder", () => {
  test("creates order and item for valid quantity boundaries (1 and 5)", () => {
    const res1 = createOrder(db, "buyer-a", { productId: "pen-01", quantity: 1 });
    expect(res1.status).toBe("created");
    if (res1.status === "created") {
      expect(res1.order.ownerId).toBe("buyer-a");
      expect(res1.order.status).toBe("pending");
      expect(res1.item.productNameSnapshot).toBe("Blue Gel Pen");
      expect(res1.item.unitPriceCents).toBe(12900);
      expect(res1.item.quantity).toBe(1);
    }

    const res5 = createOrder(db, "buyer-a", { productId: "pen-01", quantity: 5 });
    expect(res5.status).toBe("created");
    if (res5.status === "created") {
      expect(res5.item.quantity).toBe(5);
    }

    expect(db.select().from(schema.orders).all()).toHaveLength(2);
    expect(db.select().from(schema.orderItems).all()).toHaveLength(2);
  });

  test("rejects invalid quantities (0, 6, -1, 1.5) without saving anything", () => {
    for (const qty of [0, 6, -1, 1.5]) {
      const res = createOrder(db, "buyer-a", { productId: "pen-01", quantity: qty });
      expect(res.status).toBe("invalid_input");
    }

    expect(db.select().from(schema.orders).all()).toHaveLength(0);
    expect(db.select().from(schema.orderItems).all()).toHaveLength(0);
  });

  test("returns product_not_found and leaves no order when product does not exist", () => {
    const res = createOrder(db, "buyer-a", { productId: "missing-item", quantity: 2 });
    expect(res.status).toBe("product_not_found");
    expect(db.select().from(schema.orders).all()).toHaveLength(0);
    expect(db.select().from(schema.orderItems).all()).toHaveLength(0);
  });

  test("preserves price and name snapshot after product catalog changes", () => {
    const created = createOrder(db, "buyer-a", { productId: "pen-01", quantity: 2 });
    expect(created.status).toBe("created");
    if (created.status !== "created") return;

    // Update product price and name after order was placed
    db.update(schema.products)
      .set({ name: "Blue Gel Pen v2", priceSatang: 14900 })
      .where(eq(schema.products.id, "pen-01"))
      .run();

    const savedItem = db
      .select()
      .from(schema.orderItems)
      .where(eq(schema.orderItems.orderId, created.order.id))
      .get();

    expect(savedItem?.productNameSnapshot).toBe("Blue Gel Pen");
    expect(savedItem?.unitPriceCents).toBe(12900);
  });

  test("ignores spoofed priceCents or ownerId in input", () => {
    const spoofedInput = {
      productId: "pen-01",
      quantity: 2,
      priceCents: 1,
      ownerId: "victim-b",
    };

    const res = createOrder(db, "buyer-a", spoofedInput);
    expect(res.status).toBe("created");
    if (res.status === "created") {
      expect(res.order.ownerId).toBe("buyer-a");
      expect(res.item.unitPriceCents).toBe(12900);
    }
  });

  test("rolls back order insert when order_items insert fails", () => {
    // Force order_items insert to fail using a SQLite trigger
    sqlite.run(`
      CREATE TRIGGER fail_order_item_insert
      BEFORE INSERT ON order_items
      BEGIN
        SELECT RAISE(ABORT, 'simulated item insert failure');
      END;
    `);

    expect(() =>
      createOrder(db, "buyer-a", { productId: "pen-01", quantity: 2 }),
    ).toThrow("simulated item insert failure");

    expect(db.select().from(schema.orders).all()).toHaveLength(0);
    expect(db.select().from(schema.orderItems).all()).toHaveLength(0);
  });
});

describe("cancelOrder", () => {
  test("allows owner to cancel a pending order", () => {
    const created = createOrder(db, "buyer-a", { productId: "pen-01", quantity: 1 });
    expect(created.status).toBe("created");
    if (created.status !== "created") return;

    const cancelled = cancelOrder(db, "buyer-a", created.order.id);
    expect(cancelled.status).toBe("cancelled");

    const orderInDb = db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.id, created.order.id))
      .get();
    expect(orderInDb?.status).toBe("cancelled");
  });

  test("denies cancellation by another actor without changing status", () => {
    const created = createOrder(db, "buyer-a", { productId: "pen-01", quantity: 1 });
    expect(created.status).toBe("created");
    if (created.status !== "created") return;

    const denied = cancelOrder(db, "buyer-b", created.order.id);
    expect(denied.status).toBe("order_not_found");

    const orderInDb = db
      .select()
      .from(schema.orders)
      .where(eq(schema.orders.id, created.order.id))
      .get();
    expect(orderInDb?.status).toBe("pending");
  });

  test("rejects cancelling confirmed or already cancelled orders", () => {
    const confirmedOrder = createOrder(db, "buyer-a", { productId: "pen-01", quantity: 1 });
    if (confirmedOrder.status !== "created") return;

    db.update(schema.orders)
      .set({ status: "confirmed" })
      .where(eq(schema.orders.id, confirmedOrder.order.id))
      .run();

    expect(cancelOrder(db, "buyer-a", confirmedOrder.order.id).status).toBe(
      "invalid_transition",
    );

    const pendingOrder = createOrder(db, "buyer-a", { productId: "pen-01", quantity: 1 });
    if (pendingOrder.status !== "created") return;

    expect(cancelOrder(db, "buyer-a", pendingOrder.order.id).status).toBe("cancelled");
    expect(cancelOrder(db, "buyer-a", pendingOrder.order.id).status).toBe(
      "invalid_transition",
    );
  });
});