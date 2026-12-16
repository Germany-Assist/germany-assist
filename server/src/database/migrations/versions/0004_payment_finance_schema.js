import { applyPaymentFinanceMigrations } from "../paymentFinanceMigrations.js";

export default {
  id: "0004_payment_finance_schema",
  name: "dispute, withdrawal and order finance schema additions",
  async up() {
    await applyPaymentFinanceMigrations();
  },
};
