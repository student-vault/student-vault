require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');
const { encryptCredential } = require('../src/utils/encryption');

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding database...');

  const adminPasswordHash = await bcrypt.hash('ChangeMe!Admin123', 12);
  const staffPasswordHash = await bcrypt.hash('ChangeMe!Staff123', 12);

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      passwordHash: adminPasswordHash,
      fullName: 'System Administrator',
      role: 'ADMIN',
      canDelete: true,
    },
  });

  const staff = await prisma.user.upsert({
    where: { username: 'staff' },
    update: {},
    create: {
      username: 'staff',
      passwordHash: staffPasswordHash,
      fullName: 'Front Office Staff',
      role: 'STAFF',
      canDelete: false,
    },
  });

  await prisma.setting.upsert({
    where: { id: 'singleton' },
    update: {},
    create: { id: 'singleton', companyName: 'StudentVault Demo Office' },
  });

  const sampleStudents = [
    {
      firstName: 'Ava',
      surname: 'Thompson',
      email: 'ava.thompson@example.edu',
      phone: '555-0101',
      dob: new Date('2011-03-14'),
      address: '12 Maple St',
      notes: 'Allergic to peanuts.',
      password: 'TempPass!2024a',
    },
    {
      firstName: 'Liam',
      surname: 'Garcia',
      email: 'liam.garcia@example.edu',
      phone: '555-0102',
      dob: new Date('2010-07-22'),
      address: '48 Oak Ave',
      notes: '',
      password: 'TempPass!2024b',
    },
    {
      firstName: 'Sophia',
      surname: 'Nguyen',
      email: 'sophia.nguyen@example.edu',
      phone: '555-0103',
      dob: new Date('2012-11-02'),
      address: '9 Birch Ln',
      notes: 'Transferred from Lincoln Elementary.',
      password: 'TempPass!2024c',
    },
  ];

  for (const s of sampleStudents) {
    const { password, ...rest } = s;
    const credentialFields = encryptCredential(password);
    await prisma.student.upsert({
      where: { email: s.email },
      update: {},
      create: {
        ...rest,
        ...credentialFields,
        createdById: admin.id,
        updatedById: admin.id,
      },
    });
  }

  console.log('Seed complete.');
  console.log('Sample accounts:');
  console.log('  admin / ChangeMe!Admin123');
  console.log('  staff / ChangeMe!Staff123');
  console.log('IMPORTANT: change these passwords immediately in a real deployment.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
