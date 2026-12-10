const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

const products = [
  {
    name: "D7 Visa Guide",
    slug: "d7-visa-guide",
    description:
      "The full document checklist and step-by-step walkthrough for Portugal's D7 visa application.",
    price: 15000,
    monogram: "D7",
    fileUrl: "https://example.com/replace-with-your-file-link/d7-visa-guide.pdf",
    sortOrder: 1,
  },
  {
    name: "Mobile Notary Starter Guide",
    slug: "mobile-notary-starter-guide",
    description:
      "Licensing, tools and your first-client playbook for launching a mobile notary side hustle.",
    price: 10000,
    monogram: "MN",
    fileUrl: "https://example.com/replace-with-your-file-link/notary-guide.pdf",
    sortOrder: 2,
  },
  {
    name: "Budget Tracker Spreadsheet",
    slug: "budget-tracker-spreadsheet",
    description:
      "A no-fuss spreadsheet for tracking income, expenses and savings goals - no formulas to fix.",
    price: 5000,
    monogram: "BT",
    fileUrl: "https://example.com/replace-with-your-file-link/budget-tracker.xlsx",
    sortOrder: 3,
  },
];

async function main() {
  for (const p of products) {
    await prisma.product.upsert({
      where: { slug: p.slug },
      update: {},
      create: { ...p, currency: "NGN", active: true },
    });
  }
  console.log(`Seeded ${products.length} products. Edit prices/files any time from /admin.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
