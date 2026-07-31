/// <reference types="node" />
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // ─── System Roles (no tenant = system-wide) ─────────────────────────────
  const systemRoles = [
    { name: 'Super Admin', slug: 'super-admin', description: 'Platform-wide super administrator', isSystem: true, permissions: JSON.stringify(['*']) },
    { name: 'Company Owner', slug: 'company-owner', description: 'Organization owner with full access', isSystem: true, permissions: JSON.stringify(['*']) },
    { name: 'Company Admin', slug: 'company-admin', description: 'Organization administrator', isSystem: true, permissions: JSON.stringify(['crm:*', 'sales:*', 'projects:*', 'hr:*', 'finance:*', 'inventory:*', 'procurement:*', 'site-ops:*', 'planning:*', 'documents:*', 'admin:read', 'admin:create', 'admin:update', 'admin:manage-users', 'admin:settings', 'admin:view-audit']) },
    { name: 'Project Manager', slug: 'project-manager', description: 'Manages projects and teams', isSystem: true, permissions: JSON.stringify(['crm:read', 'crm:create', 'crm:update', 'sales:read', 'sales:create', 'projects:*', 'procurement:read', 'procurement:create', 'procurement:update', 'site-ops:*', 'planning:*', 'documents:read', 'documents:create', 'documents:update', 'inventory:read', 'finance:read', 'hr:read']) },
    { name: 'HR Manager', slug: 'hr-manager', description: 'Manages human resources', isSystem: true, permissions: JSON.stringify(['hr:*', 'finance:read', 'documents:read', 'documents:create']) },
    { name: 'Finance Admin', slug: 'finance-admin', description: 'Manages financial operations', isSystem: true, permissions: JSON.stringify(['finance:*', 'procurement:read', 'sales:read', 'documents:read', 'hr:read']) },
    { name: 'Site Engineer', slug: 'site-engineer', description: 'On-site field engineer', isSystem: true, permissions: JSON.stringify(['projects:read', 'site-ops:read', 'site-ops:create', 'site-ops:update', 'planning:read', 'documents:read', 'documents:create', 'inventory:read', 'procurement:read', 'procurement:create']) },
    { name: 'CRM Agent', slug: 'crm-agent', description: 'Sales and CRM operations', isSystem: true, permissions: JSON.stringify(['crm:read', 'crm:create', 'crm:update', 'sales:read', 'sales:create', 'sales:update', 'documents:read']) },
    { name: 'Procurement Officer', slug: 'procurement-officer', description: 'Manages procurement and vendors', isSystem: true, permissions: JSON.stringify(['procurement:*', 'inventory:read', 'inventory:create', 'inventory:update', 'documents:read', 'documents:create']) },
    { name: 'Employee', slug: 'employee', description: 'Standard employee access', isSystem: true, permissions: JSON.stringify(['projects:read', 'hr:read', 'documents:read', 'planning:read', 'site-ops:read']) },
  ];

  for (const role of systemRoles) {
    const existingRole = await prisma.role.findFirst({
      where: { tenantId: null, slug: role.slug },
    });
    if (!existingRole) {
      await prisma.role.create({
        data: { ...role, tenantId: null },
      });
    }
  }
  console.log('✅ System roles created');

  // ─── Super Admin User ─────────────────────────────────────────────────────
  const superAdminPassword = await argon2.hash('SuperAdmin@123', { type: argon2.argon2id });
  const superAdmin = await prisma.user.upsert({
    where: { email: 'admin@buildflow.io' },
    update: {
      isSuperAdmin: true,
      status: 'active',
      isEmailVerified: true,
      emailVerified: true,
    },
    create: {
      email: 'admin@buildflow.io',
      passwordHash: superAdminPassword,
      firstName: 'Super',
      lastName: 'Admin',
      isEmailVerified: true,
      emailVerified: true,
      isSuperAdmin: true,
      status: 'active',
    },
  });
  console.log('✅ Super admin user created');

  // ─── Demo Tenant: BuildFlow Infra ─────────────────────────────────────────
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'buildflow-infra' },
    update: {},
    create: {
      name: 'BuildFlow Infra Pvt Ltd',
      slug: 'buildflow-infra',
      subscriptionTier: 'enterprise',
      isActive: true,
      settings: JSON.stringify({
        currency: 'INR',
        dateFormat: 'DD/MM/YYYY',
        timezone: 'Asia/Kolkata',
      }),
      branding: JSON.stringify({
        primaryColor: '#2563EB',
        logo: null,
      }),
    },
  });
  console.log('✅ Demo tenant created');

  // ─── Tenant Roles ─────────────────────────────────────────────────────────
  const ownerRole = await prisma.role.upsert({
    where: { tenantId_slug: { tenantId: tenant.id, slug: 'company-owner' } },
    update: {},
    create: {
      tenantId: tenant.id,
      name: 'Company Owner',
      slug: 'company-owner',
      description: 'Full organization access',
      isSystem: true,
      permissions: JSON.stringify(['*']),
    },
  });

  const pmRole = await prisma.role.upsert({
    where: { tenantId_slug: { tenantId: tenant.id, slug: 'project-manager' } },
    update: {},
    create: {
      tenantId: tenant.id,
      name: 'Project Manager',
      slug: 'project-manager',
      description: 'Manages projects',
      isSystem: true,
      permissions: JSON.stringify(['crm:read', 'crm:create', 'crm:update', 'sales:read', 'projects:*', 'procurement:read', 'procurement:create', 'site-ops:*', 'planning:*', 'documents:read', 'documents:create', 'inventory:read', 'finance:read', 'hr:read']),
    },
  });

  const engineerRole = await prisma.role.upsert({
    where: { tenantId_slug: { tenantId: tenant.id, slug: 'site-engineer' } },
    update: {},
    create: {
      tenantId: tenant.id,
      name: 'Site Engineer',
      slug: 'site-engineer',
      description: 'On-site engineer',
      isSystem: true,
      permissions: JSON.stringify(['projects:read', 'site-ops:read', 'site-ops:create', 'planning:read', 'documents:read', 'inventory:read', 'procurement:read']),
    },
  });

  const employeeRole = await prisma.role.upsert({
    where: { tenantId_slug: { tenantId: tenant.id, slug: 'employee' } },
    update: {},
    create: {
      tenantId: tenant.id,
      name: 'Employee',
      slug: 'employee',
      description: 'Basic access',
      isSystem: true,
      permissions: JSON.stringify(['projects:read', 'hr:read', 'documents:read']),
    },
  });

  // ─── Demo Users ───────────────────────────────────────────────────────────
  const demoPassword = await argon2.hash('Demo@123', { type: argon2.argon2id });

  const ownerUser = await prisma.user.upsert({
    where: { email: 'owner@buildflow-infra.com' },
    update: {},
    create: {
      email: 'owner@buildflow-infra.com',
      passwordHash: demoPassword,
      firstName: 'Rajesh',
      lastName: 'Kumar',
      phone: '+91-9876543210',
      isEmailVerified: true,
      status: 'active',
    },
  });

  const pmUser = await prisma.user.upsert({
    where: { email: 'pm@buildflow-infra.com' },
    update: {},
    create: {
      email: 'pm@buildflow-infra.com',
      passwordHash: demoPassword,
      firstName: 'Anika',
      lastName: 'Sharma',
      phone: '+91-9876543211',
      isEmailVerified: true,
      status: 'active',
    },
  });

  const engUser = await prisma.user.upsert({
    where: { email: 'engineer@buildflow-infra.com' },
    update: {},
    create: {
      email: 'engineer@buildflow-infra.com',
      passwordHash: demoPassword,
      firstName: 'Vikram',
      lastName: 'Patel',
      phone: '+91-9876543212',
      isEmailVerified: true,
      status: 'active',
    },
  });

  // ─── Tenant Memberships ───────────────────────────────────────────────────
  await prisma.tenantUser.upsert({
    where: { tenantId_userId: { tenantId: tenant.id, userId: ownerUser.id } },
    update: {},
    create: { tenantId: tenant.id, userId: ownerUser.id, roleId: ownerRole.id, status: 'active', joinedAt: new Date() },
  });

  await prisma.tenantUser.upsert({
    where: { tenantId_userId: { tenantId: tenant.id, userId: pmUser.id } },
    update: {},
    create: { tenantId: tenant.id, userId: pmUser.id, roleId: pmRole.id, status: 'active', joinedAt: new Date() },
  });

  await prisma.tenantUser.upsert({
    where: { tenantId_userId: { tenantId: tenant.id, userId: engUser.id } },
    update: {},
    create: { tenantId: tenant.id, userId: engUser.id, roleId: engineerRole.id, status: 'active', joinedAt: new Date() },
  });

  console.log('✅ Demo users and memberships created');

  // ─── Departments ──────────────────────────────────────────────────────────
  const engineering = await prisma.department.create({ data: { tenantId: tenant.id, name: 'Engineering', code: 'ENG' } });
  const hrDept = await prisma.department.create({ data: { tenantId: tenant.id, name: 'Human Resources', code: 'HR' } });
  const financeDept = await prisma.department.create({ data: { tenantId: tenant.id, name: 'Finance', code: 'FIN' } });
  const salesDept = await prisma.department.create({ data: { tenantId: tenant.id, name: 'Sales', code: 'SALES' } });
  const procurementDept = await prisma.department.create({ data: { tenantId: tenant.id, name: 'Procurement', code: 'PROC' } });
  console.log('✅ Departments created');

  // ─── Designations ─────────────────────────────────────────────────────────
  await prisma.designation.createMany({
    data: [
      { tenantId: tenant.id, title: 'Chief Engineer', departmentId: engineering.id, level: 5 },
      { tenantId: tenant.id, title: 'Senior Engineer', departmentId: engineering.id, level: 4 },
      { tenantId: tenant.id, title: 'Site Engineer', departmentId: engineering.id, level: 3 },
      { tenantId: tenant.id, title: 'Junior Engineer', departmentId: engineering.id, level: 2 },
      { tenantId: tenant.id, title: 'HR Manager', departmentId: hrDept.id, level: 4 },
      { tenantId: tenant.id, title: 'Finance Manager', departmentId: financeDept.id, level: 4 },
      { tenantId: tenant.id, title: 'Sales Executive', departmentId: salesDept.id, level: 3 },
      { tenantId: tenant.id, title: 'Procurement Officer', departmentId: procurementDept.id, level: 3 },
    ],
  });
  console.log('✅ Designations created');

  // ─── Employees ────────────────────────────────────────────────────────────
  await prisma.employee.createMany({
    data: [
      { tenantId: tenant.id, userId: ownerUser.id, employeeCode: 'EMP-001', name: 'Rajesh Kumar', email: 'owner@buildflow-infra.com', phone: '+91-9876543210', departmentId: engineering.id, salary: 150000, joiningDate: new Date('2022-01-15'), status: 'ACTIVE' },
      { tenantId: tenant.id, userId: pmUser.id, employeeCode: 'EMP-002', name: 'Anika Sharma', email: 'pm@buildflow-infra.com', phone: '+91-9876543211', departmentId: engineering.id, salary: 120000, joiningDate: new Date('2022-03-01'), status: 'ACTIVE' },
      { tenantId: tenant.id, userId: engUser.id, employeeCode: 'EMP-003', name: 'Vikram Patel', email: 'engineer@buildflow-infra.com', phone: '+91-9876543212', departmentId: engineering.id, salary: 80000, joiningDate: new Date('2023-06-01'), status: 'ACTIVE' },
    ],
  });
  console.log('✅ Employees created');

  // ─── Demo Customer ────────────────────────────────────────────────────────
  const customer1 = await prisma.crmCustomer.create({
    data: {
      tenantId: tenant.id,
      name: 'Metro City Development Authority',
      code: 'CUST-001',
      email: 'info@metrocity.gov.in',
      phone: '+91-11-23456789',
      address: '1st Floor, Civil Lines',
      city: 'New Delhi',
      state: 'Delhi',
      country: 'India',
      taxId: 'GSTIN07AABCU9603R1ZM',
    },
  });

  const customer2 = await prisma.crmCustomer.create({
    data: {
      tenantId: tenant.id,
      name: 'Sunrise Realty Group',
      code: 'CUST-002',
      email: 'projects@sunriserealty.com',
      phone: '+91-22-98765432',
      address: 'Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
    },
  });
  console.log('✅ Customers created');

  // ─── CRM Leads ────────────────────────────────────────────────────────────
  await prisma.crmLead.createMany({
    data: [
      { tenantId: tenant.id, companyName: 'GreenField Developers', contactPerson: 'Amit Joshi', email: 'amit@greenfield.in', phone: '+91-9811111111', stage: 'NEW', source: 'Website', priority: 'HIGH', estimatedValue: 5000000, ownerId: ownerUser.id },
      { tenantId: tenant.id, companyName: 'Urban Heights Pvt Ltd', contactPerson: 'Priya Singh', email: 'priya@urbanheights.com', phone: '+91-9822222222', stage: 'CONTACTED', source: 'Referral', priority: 'MEDIUM', estimatedValue: 3500000, ownerId: pmUser.id },
      { tenantId: tenant.id, companyName: 'Skyline Constructions', contactPerson: 'Rahul Verma', email: 'rahul@skyline.in', phone: '+91-9833333333', stage: 'QUALIFIED', source: 'Events', priority: 'HIGH', estimatedValue: 8000000, ownerId: ownerUser.id },
      { tenantId: tenant.id, companyName: 'Paradise Homes', contactPerson: 'Neha Gupta', email: 'neha@paradise.com', phone: '+91-9844444444', stage: 'PROPOSAL', source: 'Direct', priority: 'LOW', estimatedValue: 2000000, ownerId: pmUser.id },
      { tenantId: tenant.id, companyName: 'Royal Estates', contactPerson: 'Sanjay Kapoor', email: 'sanjay@royal.com', phone: '+91-9855555555', stage: 'NEW', source: 'Ads', priority: 'MEDIUM', estimatedValue: 6000000, ownerId: ownerUser.id },
    ],
  });
  console.log('✅ CRM leads created');

  // ─── Projects ─────────────────────────────────────────────────────────────
  const project1 = await prisma.project.create({
    data: {
      tenantId: tenant.id,
      customerId: customer1.id,
      code: 'PRJ-001',
      name: 'Metro Tower Construction',
      description: 'A 25-storey commercial tower in central business district',
      clientName: 'Metro City Development Authority',
      location: 'New Delhi, India',
      budget: 250000000,
      estimatedCost: 220000000,
      actualCost: 85000000,
      managerId: pmUser.id,
      status: 'RUNNING',
      progress: 35,
      priority: 'HIGH',
      risk: 'MEDIUM',
      startDate: new Date('2024-01-15'),
      endDate: new Date('2026-06-30'),
    },
  });

  const project2 = await prisma.project.create({
    data: {
      tenantId: tenant.id,
      customerId: customer2.id,
      code: 'PRJ-002',
      name: 'Sunrise Residential Complex',
      description: 'Luxury residential complex with 200 units',
      clientName: 'Sunrise Realty Group',
      location: 'Mumbai, India',
      budget: 180000000,
      estimatedCost: 160000000,
      actualCost: 25000000,
      managerId: pmUser.id,
      status: 'PLANNING',
      progress: 10,
      priority: 'MEDIUM',
      risk: 'LOW',
      startDate: new Date('2024-06-01'),
      endDate: new Date('2027-12-31'),
    },
  });

  const project3 = await prisma.project.create({
    data: {
      tenantId: tenant.id,
      code: 'PRJ-003',
      name: 'Highway Bridge Renovation',
      description: 'Renovation and strengthening of existing highway bridge',
      clientName: 'National Highways Authority',
      location: 'Pune, India',
      budget: 50000000,
      estimatedCost: 45000000,
      actualCost: 42000000,
      managerId: pmUser.id,
      status: 'COMPLETED',
      progress: 100,
      priority: 'HIGH',
      risk: 'LOW',
      startDate: new Date('2023-03-01'),
      endDate: new Date('2024-09-30'),
    },
  });
  console.log('✅ Projects created');

  // ─── Project Milestones ───────────────────────────────────────────────────
  await prisma.projectMilestone.createMany({
    data: [
      { tenantId: tenant.id, projectId: project1.id, title: 'Foundation Complete', dueDate: new Date('2024-06-30'), status: 'COMPLETED', completedAt: new Date('2024-06-25') },
      { tenantId: tenant.id, projectId: project1.id, title: 'Structural Framework - Floor 1-10', dueDate: new Date('2025-01-15'), status: 'COMPLETED', completedAt: new Date('2025-01-20') },
      { tenantId: tenant.id, projectId: project1.id, title: 'Structural Framework - Floor 11-20', dueDate: new Date('2025-08-30'), status: 'IN_PROGRESS' },
      { tenantId: tenant.id, projectId: project1.id, title: 'MEP Rough-In', dueDate: new Date('2025-12-30'), status: 'PENDING' },
      { tenantId: tenant.id, projectId: project1.id, title: 'Finishing & Handover', dueDate: new Date('2026-06-30'), status: 'PENDING' },
      { tenantId: tenant.id, projectId: project2.id, title: 'Site Preparation', dueDate: new Date('2024-09-30'), status: 'COMPLETED', completedAt: new Date('2024-09-28') },
      { tenantId: tenant.id, projectId: project2.id, title: 'Foundation Phase', dueDate: new Date('2025-03-30'), status: 'IN_PROGRESS' },
    ],
  });
  console.log('✅ Project milestones created');

  // ─── BOQ Items ────────────────────────────────────────────────────────────
  await prisma.boqItem.createMany({
    data: [
      { tenantId: tenant.id, projectId: project1.id, code: 'BOQ-001', description: 'RCC Foundation Work', unit: 'CUM', quantity: 500, rate: 8500, materialCost: 2500000, laborCost: 1200000, equipmentCost: 550000, subcontractCost: 0, taxes: 425000, total: 4675000, version: 1, status: 'APPROVED' },
      { tenantId: tenant.id, projectId: project1.id, code: 'BOQ-002', description: 'Structural Steel Framework', unit: 'MT', quantity: 200, rate: 65000, materialCost: 8000000, laborCost: 3000000, equipmentCost: 2000000, subcontractCost: 0, taxes: 1300000, total: 14300000, version: 1, status: 'APPROVED' },
      { tenantId: tenant.id, projectId: project1.id, code: 'BOQ-003', description: 'External Cladding - Glass', unit: 'SQM', quantity: 3000, rate: 4500, materialCost: 9000000, laborCost: 2500000, equipmentCost: 1000000, subcontractCost: 1000000, taxes: 1350000, total: 14850000, version: 1, status: 'PENDING' },
      { tenantId: tenant.id, projectId: project1.id, code: 'BOQ-004', description: 'Electrical Wiring & Fixtures', unit: 'LOT', quantity: 1, rate: 15000000, materialCost: 10000000, laborCost: 3000000, equipmentCost: 500000, subcontractCost: 1500000, taxes: 1500000, total: 16500000, version: 1, status: 'PENDING' },
    ],
  });
  console.log('✅ BOQ items created');

  // ─── Vendors ──────────────────────────────────────────────────────────────
  await prisma.vendor.createMany({
    data: [
      { tenantId: tenant.id, name: 'Tata Steel Distributors', code: 'VND-001', contactPerson: 'Manoj Tiwari', email: 'manoj@tatadist.com', phone: '+91-9000000001', category: 'Steel', rating: 5, isActive: true },
      { tenantId: tenant.id, name: 'ACC Cement Supplies', code: 'VND-002', contactPerson: 'Suresh Nair', email: 'suresh@accsupply.com', phone: '+91-9000000002', category: 'Cement', rating: 4, isActive: true },
      { tenantId: tenant.id, name: 'Havells Electricals', code: 'VND-003', contactPerson: 'Deepak Menon', email: 'deepak@havells.com', phone: '+91-9000000003', category: 'Electrical', rating: 4, isActive: true },
      { tenantId: tenant.id, name: 'Asian Paints Corp', code: 'VND-004', contactPerson: 'Ritu Agarwal', email: 'ritu@asianpaints.com', phone: '+91-9000000004', category: 'Paints', rating: 5, isActive: true },
    ],
  });
  console.log('✅ Vendors created');

  // ─── Warehouse & Inventory ────────────────────────────────────────────────
  const warehouse = await prisma.warehouse.create({
    data: { tenantId: tenant.id, code: 'WH-001', name: 'Main Warehouse', location: 'Industrial Area, Delhi', isActive: true },
  });

  const siteStore = await prisma.warehouse.create({
    data: { tenantId: tenant.id, code: 'WH-002', name: 'Metro Tower Site Store', location: 'Project Site, CBD Delhi', isActive: true },
  });

  await prisma.inventoryItem.createMany({
    data: [
      { tenantId: tenant.id, sku: 'STL-TMT-12', itemName: 'TMT Steel Bars 12mm', category: 'Steel', stockLevel: 5000, unit: 'KG', minStock: 1000, unitPrice: 65, warehouseId: warehouse.id },
      { tenantId: tenant.id, sku: 'CMT-OPC-53', itemName: 'OPC 53 Grade Cement', category: 'Cement', stockLevel: 800, unit: 'BAG', minStock: 200, unitPrice: 380, warehouseId: warehouse.id },
      { tenantId: tenant.id, sku: 'BRK-RED-STD', itemName: 'Red Clay Bricks', category: 'Masonry', stockLevel: 25000, unit: 'PCS', minStock: 5000, unitPrice: 8, warehouseId: siteStore.id },
      { tenantId: tenant.id, sku: 'SND-RVR-CRS', itemName: 'River Sand (Coarse)', category: 'Aggregates', stockLevel: 150, unit: 'CUM', minStock: 50, unitPrice: 2200, warehouseId: siteStore.id },
      { tenantId: tenant.id, sku: 'PNT-EXT-WHT', itemName: 'Exterior Emulsion Paint', category: 'Paints', stockLevel: 200, unit: 'LTR', minStock: 50, unitPrice: 320, warehouseId: warehouse.id },
      { tenantId: tenant.id, sku: 'ELC-WRE-2.5', itemName: 'Copper Wire 2.5mm', category: 'Electrical', stockLevel: 3000, unit: 'MTR', minStock: 500, unitPrice: 45, warehouseId: warehouse.id },
    ],
  });
  console.log('✅ Warehouses and inventory created');

  // ─── Invoices ─────────────────────────────────────────────────────────────
  await prisma.invoice.createMany({
    data: [
      { tenantId: tenant.id, projectId: project1.id, customerId: customer1.id, invoiceNumber: 'INV-20240615-001', title: 'Foundation Phase Billing', amount: 15000000, tax: 2700000, discount: 0, totalAmount: 17700000, paidAmount: 17700000, status: 'PAID', issueDate: new Date('2024-06-15'), dueDate: new Date('2024-07-15') },
      { tenantId: tenant.id, projectId: project1.id, customerId: customer1.id, invoiceNumber: 'INV-20250115-001', title: 'Floor 1-10 Structure Billing', amount: 35000000, tax: 6300000, discount: 500000, totalAmount: 40800000, paidAmount: 25000000, status: 'PARTIALLY_PAID', issueDate: new Date('2025-01-15'), dueDate: new Date('2025-02-15') },
      { tenantId: tenant.id, projectId: project1.id, customerId: customer1.id, invoiceNumber: 'INV-20250601-001', title: 'Floor 11-15 Progress Billing', amount: 20000000, tax: 3600000, discount: 0, totalAmount: 23600000, paidAmount: 0, status: 'PENDING', issueDate: new Date('2025-06-01'), dueDate: new Date('2025-07-01') },
      { tenantId: tenant.id, projectId: project2.id, customerId: customer2.id, invoiceNumber: 'INV-20241001-001', title: 'Site Preparation Billing', amount: 8000000, tax: 1440000, discount: 0, totalAmount: 9440000, paidAmount: 9440000, status: 'PAID', issueDate: new Date('2024-10-01'), dueDate: new Date('2024-11-01') },
    ],
  });
  console.log('✅ Invoices created');

  // ─── Expenses ─────────────────────────────────────────────────────────────
  await prisma.expense.createMany({
    data: [
      { tenantId: tenant.id, projectId: project1.id, category: 'Materials', amount: 2500000, description: 'Steel purchase for foundation', date: new Date('2024-03-15'), status: 'PAID', createdBy: ownerUser.id },
      { tenantId: tenant.id, projectId: project1.id, category: 'Labor', amount: 800000, description: 'Monthly labor wages - March', date: new Date('2024-03-31'), status: 'PAID', createdBy: pmUser.id },
      { tenantId: tenant.id, projectId: project1.id, category: 'Equipment', amount: 350000, description: 'Crane rental for Q2', date: new Date('2024-04-01'), status: 'PAID', createdBy: pmUser.id },
      { tenantId: tenant.id, projectId: project1.id, category: 'Safety', amount: 150000, description: 'Safety equipment and PPE', date: new Date('2024-05-15'), status: 'APPROVED', createdBy: engUser.id },
      { tenantId: tenant.id, projectId: project2.id, category: 'Materials', amount: 1800000, description: 'Initial material procurement', date: new Date('2024-07-10'), status: 'PAID', createdBy: pmUser.id },
    ],
  });
  console.log('✅ Expenses created');

  // ─── Site Logs ────────────────────────────────────────────────────────────
  await prisma.siteLog.createMany({
    data: [
      { tenantId: tenant.id, projectId: project1.id, date: new Date('2025-07-20'), weather: 'Sunny', progressDescription: 'Floor 13 RCC casting completed. Column reinforcement started for Floor 14.', laborCount: 85, status: 'NORMAL', safetyScore: 95, machineryStatus: 'All cranes operational', issuesCount: 0 },
      { tenantId: tenant.id, projectId: project1.id, date: new Date('2025-07-19'), weather: 'Overcast', progressDescription: 'Formwork for Floor 13 completed. Electrical rough-in progressing on Floor 10-11.', laborCount: 78, status: 'NORMAL', safetyScore: 92, machineryStatus: 'Tower crane 2 under maintenance', issuesCount: 1 },
      { tenantId: tenant.id, projectId: project1.id, date: new Date('2025-07-18'), weather: 'Rainy', progressDescription: 'Work delayed due to heavy rain. Only indoor activities progressed.', laborCount: 40, status: 'DELAYED', safetyScore: 88, machineryStatus: 'Equipment covered and secured', issuesCount: 2 },
    ],
  });
  console.log('✅ Site logs created');

  // ─── Issue Tickets ────────────────────────────────────────────────────────
  await prisma.issueTicket.createMany({
    data: [
      { tenantId: tenant.id, projectId: project1.id, title: 'Concrete mix quality deviation', description: 'Slump test results showed 15% deviation from specification on Floor 12 pour', severity: 'CRITICAL', status: 'OPEN', loggedById: engUser.id },
      { tenantId: tenant.id, projectId: project1.id, title: 'Missing safety barriers on Floor 14', description: 'Edge protection barriers not installed on east side of Floor 14', severity: 'CRITICAL', status: 'RESOLVED', loggedById: engUser.id, resolvedAt: new Date('2025-07-19'), resolution: 'Barriers installed and inspected' },
      { tenantId: tenant.id, projectId: project1.id, title: 'Material storage arrangement', description: 'Steel bars stored improperly at ground level, risk of rusting', severity: 'MEDIUM', status: 'OPEN', loggedById: engUser.id },
    ],
  });
  console.log('✅ Issue tickets created');

  // ─── Documents ────────────────────────────────────────────────────────────
  await prisma.document.createMany({
    data: [
      { tenantId: tenant.id, projectId: project1.id, name: 'Metro Tower - Architectural Drawing Rev 3', type: 'DRAWING', version: '3.0', uploadedById: pmUser.id, status: 'APPROVED', category: 'Architecture' },
      { tenantId: tenant.id, projectId: project1.id, name: 'Structural Design Report', type: 'DOCUMENT', version: '2.1', uploadedById: engUser.id, status: 'APPROVED', category: 'Structure' },
      { tenantId: tenant.id, projectId: project1.id, name: 'Construction Contract - Metro City Dev', type: 'CONTRACT', version: '1.0', uploadedById: ownerUser.id, status: 'APPROVED', category: 'Legal' },
      { tenantId: tenant.id, projectId: project1.id, name: 'Site Progress Photo - July 2025', type: 'PHOTO', version: '1.0', uploadedById: engUser.id, status: 'PENDING', category: 'Progress' },
      { tenantId: tenant.id, projectId: project2.id, name: 'Sunrise Complex - Master Plan', type: 'BLUEPRINT', version: '1.0', uploadedById: pmUser.id, status: 'APPROVED', category: 'Planning' },
    ],
  });
  console.log('✅ Documents created');

  // ─── Accounts ─────────────────────────────────────────────────────────────
  await prisma.account.createMany({
    data: [
      { tenantId: tenant.id, code: 'ACC-1000', name: 'Cash & Bank', type: 'ASSET', balance: 15000000 },
      { tenantId: tenant.id, code: 'ACC-2000', name: 'Accounts Receivable', type: 'ASSET', balance: 39400000 },
      { tenantId: tenant.id, code: 'ACC-3000', name: 'Accounts Payable', type: 'LIABILITY', balance: 8500000 },
      { tenantId: tenant.id, code: 'ACC-4000', name: 'Revenue', type: 'REVENUE', balance: 91540000 },
      { tenantId: tenant.id, code: 'ACC-5000', name: 'Operating Expenses', type: 'EXPENSE', balance: 5600000 },
    ],
  });
  console.log('✅ Accounts created');

  // ─── Taxes ────────────────────────────────────────────────────────────────
  await prisma.tax.createMany({
    data: [
      { tenantId: tenant.id, name: 'GST 18%', code: 'GST18', rate: 18.00 },
      { tenantId: tenant.id, name: 'GST 12%', code: 'GST12', rate: 12.00 },
      { tenantId: tenant.id, name: 'GST 5%', code: 'GST5', rate: 5.00 },
      { tenantId: tenant.id, name: 'Service Tax', code: 'ST', rate: 15.00 },
    ],
  });
  console.log('✅ Tax rates created');

  // ─── Notifications ────────────────────────────────────────────────────────
  await prisma.notification.createMany({
    data: [
      { tenantId: tenant.id, userId: ownerUser.id, title: 'Invoice Overdue', message: 'Invoice INV-20250601-001 is overdue. Please follow up with the client.', type: 'WARNING', channel: 'IN_APP', read: false },
      { tenantId: tenant.id, userId: pmUser.id, title: 'Task Assigned', message: 'You have been assigned as project manager for Metro Tower Construction.', type: 'INFO', channel: 'IN_APP', read: true, readAt: new Date() },
      { tenantId: tenant.id, userId: engUser.id, title: 'Safety Alert', message: 'Critical safety issue reported at Metro Tower site. Immediate attention required.', type: 'ERROR', channel: 'IN_APP', read: false },
      { tenantId: tenant.id, userId: ownerUser.id, title: 'New Lead', message: 'New high-priority lead from GreenField Developers.', type: 'SUCCESS', channel: 'IN_APP', read: false },
      { tenantId: tenant.id, userId: pmUser.id, title: 'Milestone Completed', message: 'Foundation phase milestone has been marked as completed.', type: 'SUCCESS', channel: 'IN_APP', read: true, readAt: new Date() },
    ],
  });
  console.log('✅ Notifications created');

  // ─── Second Tenant (for isolation testing) ────────────────────────────────
  const tenant2 = await prisma.tenant.upsert({
    where: { slug: 'acme-builders' },
    update: {},
    create: {
      name: 'ACME Builders Inc',
      slug: 'acme-builders',
      subscriptionTier: 'professional',
      isActive: true,
    },
  });

  const tenant2OwnerRole = await prisma.role.upsert({
    where: { tenantId_slug: { tenantId: tenant2.id, slug: 'company-owner' } },
    update: {},
    create: { tenantId: tenant2.id, name: 'Company Owner', slug: 'company-owner', isSystem: true, permissions: JSON.stringify(['*']) },
  });

  const tenant2User = await prisma.user.upsert({
    where: { email: 'owner@acme-builders.com' },
    update: {},
    create: {
      email: 'owner@acme-builders.com',
      passwordHash: demoPassword,
      firstName: 'John',
      lastName: 'Smith',
      isEmailVerified: true,
      status: 'active',
    },
  });

  await prisma.tenantUser.upsert({
    where: { tenantId_userId: { tenantId: tenant2.id, userId: tenant2User.id } },
    update: {},
    create: { tenantId: tenant2.id, userId: tenant2User.id, roleId: tenant2OwnerRole.id, status: 'active', joinedAt: new Date() },
  });

  // Add some data for tenant2 to verify isolation
  await prisma.crmLead.create({
    data: { tenantId: tenant2.id, companyName: 'ACME Internal Lead', contactPerson: 'Jane Doe', email: 'jane@example.com', stage: 'NEW', source: 'Direct', priority: 'HIGH', estimatedValue: 1000000 },
  });

  await prisma.project.create({
    data: { tenantId: tenant2.id, code: 'ACM-001', name: 'ACME Office Building', clientName: 'ACME Corp', location: 'San Francisco', budget: 50000000, startDate: new Date('2025-01-01'), status: 'PLANNING', priority: 'HIGH', risk: 'LOW' },
  });

  console.log('✅ Second tenant (ACME Builders) created for isolation testing');

  console.log('\n🎉 Database seeding completed successfully!');
  console.log('\n📋 Demo Credentials:');
  console.log('   Super Admin:     admin@buildflow.io / SuperAdmin@123');
  console.log('   Company Owner:   owner@buildflow-infra.com / Demo@123');
  console.log('   Project Manager: pm@buildflow-infra.com / Demo@123');
  console.log('   Site Engineer:   engineer@buildflow-infra.com / Demo@123');
  console.log('   Tenant 2 Owner:  owner@acme-builders.com / Demo@123');
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
