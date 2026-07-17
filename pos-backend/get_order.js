import prisma from './src/config/prisma.js';

async function main() {
  let order = await prisma.order.findFirst({
    where: { status: 'PENDING' }
  });

  if (!order) {
    // create a dummy order
    order = await prisma.order.create({
      data: {
        orderCode: 'TEST-ORD-001',
        total: 50000,
        status: 'PENDING'
      }
    });
    console.log("Created dummy order:", order.id);
  } else {
    console.log("Found pending order:", order.id);
  }
  process.exit(0);
}
main();
