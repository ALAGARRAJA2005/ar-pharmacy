require('dotenv').config();
const { connectDB } = require('../config/db');
const Product = require('../models/Product');
const { ensureAdminUser } = require('../utils/seedAdmin');

const SAMPLE_PRODUCTS = [
  {
    name: 'Paracetamol 500mg Extra Relief',
    description:
      'Fast-acting analgesic and antipyretic tablets for relief from fever, headaches, muscle aches, and mild joint pain. Strip of 15 tablets.',
    price: 45,
    category: 'Medicines',
    brand: 'AR Care',
    dosageForm: '15 Tablets',
    requiresPrescription: false,
    imageUrl:
      'https://images.unsplash.com/photo-1584308666744-24d5c474f2ae?auto=format&fit=crop&w=800&q=80',
    stock: 120,
    isAvailable: true,
  },
  {
    name: 'Vitamin D3 + K2 Immunity Softgels',
    description:
      'High-potency daily Vitamin D3 (2000 IU) paired with Vitamin K2 (MK-7) to support bone density, calcium absorption, and immune resilience.',
    price: 399,
    category: 'Vitamins & Supplements',
    brand: 'VitalLeaf',
    dosageForm: '60 Softgels',
    requiresPrescription: false,
    imageUrl:
      'https://images.unsplash.com/photo-1550572017-edd951b55104?auto=format&fit=crop&w=800&q=80',
    stock: 75,
    isAvailable: true,
  },
  {
    name: 'Digital Infrared Forehead Thermometer',
    description:
      'Non-contact clinical-grade infrared thermometer with 1-second reading, fever color alert backlight, and 32-reading memory recall.',
    price: 1299,
    category: 'Medical Devices',
    brand: 'MediPulse',
    dosageForm: '1 Device',
    requiresPrescription: false,
    imageUrl:
      'https://images.unsplash.com/photo-1584017911766-d451b3d0e843?auto=format&fit=crop&w=800&q=80',
    stock: 28,
    isAvailable: true,
  },
  {
    name: 'Complete Sterile First Aid Kit (85-Piece)',
    description:
      'Compact travel and home emergency kit with sterile gauze pads, antiseptic wipes, waterproof bandages, medical tape, and trauma shears.',
    price: 499,
    category: 'First Aid',
    brand: 'SafeCross',
    dosageForm: '85-Piece Kit',
    requiresPrescription: false,
    imageUrl:
      'https://images.unsplash.com/photo-1603398938378-e54eab446dde?auto=format&fit=crop&w=800&q=80',
    stock: 42,
    isAvailable: true,
  },
  {
    name: 'Hydrating Ceramide Barrier Cream',
    description:
      'Fragrance-free dermatologist-tested moisturizing lotion enriched with ceramides and hyaluronic acid for sensitive and dry skin.',
    price: 349,
    category: 'Personal Care',
    brand: 'DermaPure',
    dosageForm: '200ml Tube',
    requiresPrescription: false,
    imageUrl:
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?auto=format&fit=crop&w=800&q=80',
    stock: 60,
    isAvailable: true,
  },
  {
    name: 'Gentle Baby Electrolyte Oral Solution',
    description:
      'Pediatrician-recommended oral rehydration solution with balanced zinc and electrolytes to quickly restore hydration in infants and children.',
    price: 120,
    category: 'Baby & Mom',
    brand: 'LittleShield',
    dosageForm: '500ml Bottle',
    requiresPrescription: false,
    imageUrl:
      'https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?auto=format&fit=crop&w=800&q=80',
    stock: 35,
    isAvailable: true,
  },
  {
    name: 'Omega-3 Triple Strength Fish Oil',
    description:
      'Molecularly distilled marine Omega-3 (EPA 600mg / DHA 400mg) supporting cardiovascular, cognitive, and joint wellness with zero fishy aftertaste.',
    price: 599,
    category: 'Vitamins & Supplements',
    brand: 'VitalLeaf',
    dosageForm: '90 Capsules',
    requiresPrescription: false,
    imageUrl:
      'https://images.unsplash.com/photo-1577401239170-897942555fb3?auto=format&fit=crop&w=800&q=80',
    stock: 50,
    isAvailable: true,
  },
  {
    name: 'Automatic Upper Arm BP Monitor',
    description:
      'Clinically validated oscillometric blood pressure monitor with irregular heartbeat detector, wide-range cuff, and dual-user memory.',
    price: 1899,
    category: 'Medical Devices',
    brand: 'MediPulse',
    dosageForm: '1 Unit + Cuff',
    requiresPrescription: false,
    imageUrl:
      'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=800&q=80',
    stock: 16,
    isAvailable: true,
  },
];

async function runSeed() {
  await connectDB();
  const admin = await ensureAdminUser();
  console.log(`Admin ensured: ${admin.email} (role: ${admin.role})`);

  const existingCount = await Product.countDocuments();
  if (existingCount === 0) {
    await Product.insertMany(SAMPLE_PRODUCTS);
    console.log(`Seeded ${SAMPLE_PRODUCTS.length} sample products.`);
  } else {
    console.log(`Skipped product seed: ${existingCount} products already exist.`);
  }

  process.exit(0);
}

runSeed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
