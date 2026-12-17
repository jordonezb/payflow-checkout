import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const SEED_PRODUCTS = [
  {
    id: '11111111-1111-4111-8111-111111111101',
    name: 'Studio ANC Wireless Headphones',
    description:
      'Active noise cancelling over-ear headphones with 40-hour battery life, USB-C fast charging, and crystal-clear call quality.',
    priceInCents: 18900000, // 189.000 COP
    currency: 'COP',
    stock: 12,
    imageUrl: '/images/headphones.svg',
  },
  {
    id: '11111111-1111-4111-8111-111111111102',
    name: 'Compact Mechanical Keyboard 75%',
    description:
      'Hot-swappable mechanical keyboard with tactile switches, aluminum frame, and dual wireless/USB-C connectivity.',
    priceInCents: 24900000, // 249.000 COP
    currency: 'COP',
    stock: 8,
    imageUrl: '/images/keyboard.svg',
  },
  {
    id: '11111111-1111-4111-8111-111111111103',
    name: 'Pulse Sport Smartwatch',
    description:
      'AMOLED fitness tracker with heart rate monitoring, GPS, 5ATM water resistance, and 10-day battery autonomy.',
    priceInCents: 31500000, // 315.000 COP
    currency: 'COP',
    stock: 5,
    imageUrl: '/images/watch.svg',
  },
  {
    id: '11111111-1111-4111-8111-111111111104',
    name: 'Precision Ergonomic Mouse',
    description:
      'Lightweight wireless mouse with 8000 DPI optical sensor, silent clicks, and ergonomic thumb rest for long workdays.',
    priceInCents: 12900000, // 129.000 COP
    currency: 'COP',
    stock: 15,
    imageUrl: '/images/mouse.svg',
  },
];

async function main(): Promise<void> {
  for (const product of SEED_PRODUCTS) {
    await prisma.product.upsert({
      where: { id: product.id },
      update: {
        name: product.name,
        description: product.description,
        priceInCents: product.priceInCents,
        currency: product.currency,
        imageUrl: product.imageUrl,
      },
      create: product,
    });
  }
}

main()
  .catch((error: unknown) => {
    console.error('Error ejecutando seed de productos:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
