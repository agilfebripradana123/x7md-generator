import { PrismaClient } from '@prisma/client';
import { randomBytes, scryptSync } from 'node:crypto';

const prisma = new PrismaClient();

function hashPassword(password) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

async function main() {
  const adminName = process.env.SEED_ADMIN_NAME || 'Admin';
  const adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@x7md.local';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'changeme123';

  const admin = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { name: adminName, role: 'ADMIN' },
    create: {
      name: adminName,
      email: adminEmail,
      passwordHash: hashPassword(adminPassword),
      role: 'ADMIN',
    },
  });

  const presets = [
    {
      name: 'Next.js + Prisma + MySQL',
      description: 'Full-stack TypeScript web app dengan App Router, Prisma ORM, dan MySQL.',
      config: {
        frontend: 'Next.js (App Router, TypeScript, Tailwind CSS)',
        backend: 'Next.js Route Handlers & Server Actions',
        database: 'MySQL + Prisma ORM',
        auth: 'NextAuth.js (JWT)',
      },
    },
    {
      name: 'Laravel + Blade/API',
      description: 'Monolith atau API-first PHP dengan Laravel, Eloquent, dan MySQL.',
      config: {
        frontend: 'Blade / Inertia.js + Tailwind CSS',
        backend: 'Laravel 11 (PHP 8.3)',
        database: 'MySQL + Eloquent ORM',
        auth: 'Laravel Sanctum / Breeze',
      },
    },
    {
      name: 'Flutter + REST API',
      description: 'Aplikasi mobile cross-platform Flutter terhubung ke REST API.',
      config: {
        frontend: 'Flutter (Dart, Riverpod/Bloc)',
        backend: 'REST API (JSON)',
        database: 'MySQL / PostgreSQL',
        auth: 'JWT Bearer Token',
      },
    },
  ];

  for (const preset of presets) {
    await prisma.techStackPreset.upsert({
      where: { name: preset.name },
      update: { description: preset.description, config: preset.config, isActive: true },
      create: {
        ...preset,
        isActive: true,
        createdById: admin.id,
      },
    });
  }

  const llmProvider = process.env.LLM_PROVIDER || 'OPENAI_COMPATIBLE';
  const llmModel = process.env.NINEROUTER_DEFAULT_MODEL || process.env.LLM_MODEL || 'bansossss';
  const llmBaseUrl = process.env.NINEROUTER_BASE_URL || process.env.LLM_BASE_URL || 'http://127.0.0.1:20128/v1';

  await prisma.llmConfig.upsert({
    where: { name: 'Default Active LLM' },
    update: {
      provider: llmProvider,
      model: llmModel,
      params: {
        baseUrl: llmBaseUrl,
        apiKeyEnvName: 'NINEROUTER_API_KEY',
        temperature: 0.3,
      },
      isActive: true,
    },
    create: {
      name: 'Default Active LLM',
      provider: llmProvider,
      model: llmModel,
      params: {
        baseUrl: llmBaseUrl,
        apiKeyEnvName: 'NINEROUTER_API_KEY',
        temperature: 0.3,
      },
      isActive: true,
    },
  });

  console.log('Seed completed:', { admin: admin.email, presets: presets.length, llm: `${llmProvider}/${llmModel}` });
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
