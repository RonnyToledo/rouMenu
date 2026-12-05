import assert from "node:assert/strict";
import test from "node:test";
import { canIncreaseProductQuantity } from "./availability.ts";

test("prevents increasing quantity for a product unavailable for purchase", () => {
  assert.equal(canIncreaseProductQuantity(false, 2, 1), false);
  assert.equal(canIncreaseProductQuantity(false, 1, 1), true);
  assert.equal(canIncreaseProductQuantity(false, 0, 1), true);
});
