import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/modules/auth/password";
import { PERMISSIONS, ROLE_DEFINITIONS } from "../src/modules/rbac/permissions";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding VetanOS HRMS database...");

  // 1. Seed canonical Permissions
  const permissionMap = new Map<string, string>();
  for (const code of Object.values(PERMISSIONS)) {
    const [moduleName, action] = code.split(":");
    const perm = await prisma.permission.upsert({
      where: { code },
      update: {},
      create: {
        code,
        module: moduleName ?? "general",
        action: action ?? "read",
        description: `Allows ${action} on ${moduleName}`,
      },
    });
    permissionMap.set(code, perm.id);
  }

  // 2. Seed Tenant 1: Meridian Cloud Systems (Primary Demo Tenant)
  const t1 = await prisma.tenant.upsert({
    where: { slug: "meridian-cloud" },
    update: {},
    create: {
      name: "Meridian Cloud Systems",
      slug: "meridian-cloud",
      industry: "IT & Technology",
      status: "ACTIVE",
      plan: "ENTERPRISE",
    },
  });

  // Seed Tenant 2: Apex FinTech (Isolation Verification Tenant)
  const t2 = await prisma.tenant.upsert({
    where: { slug: "apex-fintech" },
    update: {},
    create: {
      name: "Apex FinTech Solutions",
      slug: "apex-fintech",
      industry: "FinTech & SaaS",
      status: "ACTIVE",
      plan: "GROWTH",
    },
  });

  // 3. Seed Roles for both tenants
  async function seedRolesForTenant(tenantId: string) {
    const map = new Map<string, string>();
    for (const def of ROLE_DEFINITIONS) {
      const role = await prisma.role.upsert({
        where: { tenantId_code: { tenantId, code: def.code } },
        update: { name: def.name, description: def.description },
        create: {
          tenantId,
          code: def.code,
          name: def.name,
          description: def.description,
          isSystem: true,
        },
      });
      map.set(def.code, role.id);

      // Sync permissions
      for (const permCode of def.permissions) {
        const permId = permissionMap.get(permCode);
        if (!permId) continue;
        await prisma.rolePermission.upsert({
          where: { roleId_permissionId: { roleId: role.id, permissionId: permId } },
          update: {},
          create: { roleId: role.id, permissionId: permId },
        });
      }
    }
    return map;
  }

  const t1Roles = await seedRolesForTenant(t1.id);
  const t2Roles = await seedRolesForTenant(t2.id);

  // 4. Organization & Legal Entities for Meridian Cloud
  const org1 = await prisma.organization.upsert({
    where: { tenantId_code: { tenantId: t1.id, code: "MCS-GROUP" } },
    update: {},
    create: {
      tenantId: t1.id,
      name: "Meridian Cloud Group",
      code: "MCS-GROUP",
      timezone: "Asia/Kolkata",
      currency: "INR",
      locale: "en-IN",
    },
  });

  const leBlr = await prisma.legalEntity.upsert({
    where: { tenantId_code: { tenantId: t1.id, code: "MCS-BLR" } },
    update: {},
    create: {
      tenantId: t1.id,
      organizationId: org1.id,
      name: "Meridian Cloud Systems Pvt. Ltd.",
      code: "MCS-BLR",
      cin: "U72900KA2021PTC148920",
      pan: "AABCM4821K",
      tan: "BLRM12940E",
      pfCode: "BGBNG0048291000",
      ptState: "Karnataka",
      registeredAddr: "Outer Ring Road, Bellandur, Bengaluru, Karnataka 560103",
    },
  });

  const leHyd = await prisma.legalEntity.upsert({
    where: { tenantId_code: { tenantId: t1.id, code: "MDL-HYD" } },
    update: {},
    create: {
      tenantId: t1.id,
      organizationId: org1.id,
      name: "Meridian Digital Labs India Pvt. Ltd.",
      code: "MDL-HYD",
      cin: "U72200TG2023PTC172410",
      pan: "AADCM9012L",
      tan: "HYDM08412C",
      pfCode: "APHYD0091823000",
      ptState: "Telangana",
      registeredAddr: "HITEC City, Madhapur, Hyderabad, Telangana 500081",
    },
  });

  // Business Units, Departments, Locations for Tenant 1
  const buEng = await prisma.businessUnit.upsert({
    where: { tenantId_code: { tenantId: t1.id, code: "BU-TECH" } },
    update: {},
    create: { tenantId: t1.id, name: "Technology & Product", code: "BU-TECH" },
  });
  const buOps = await prisma.businessUnit.upsert({
    where: { tenantId_code: { tenantId: t1.id, code: "BU-CORP" } },
    update: {},
    create: { tenantId: t1.id, name: "Corporate & Operations", code: "BU-CORP" },
  });

  const deptEng = await prisma.department.upsert({
    where: { tenantId_code: { tenantId: t1.id, code: "ENG" } },
    update: {},
    create: { tenantId: t1.id, businessUnitId: buEng.id, name: "Platform Engineering", code: "ENG" },
  });
  const deptProduct = await prisma.department.upsert({
    where: { tenantId_code: { tenantId: t1.id, code: "PROD" } },
    update: {},
    create: { tenantId: t1.id, businessUnitId: buEng.id, name: "Product & Design", code: "PROD" },
  });
  const deptPeople = await prisma.department.upsert({
    where: { tenantId_code: { tenantId: t1.id, code: "PEOPLE" } },
    update: {},
    create: { tenantId: t1.id, businessUnitId: buOps.id, name: "People & Culture", code: "PEOPLE" },
  });
  const deptFinance = await prisma.department.upsert({
    where: { tenantId_code: { tenantId: t1.id, code: "FIN" } },
    update: {},
    create: { tenantId: t1.id, businessUnitId: buOps.id, name: "Finance & Payroll", code: "FIN" },
  });

  const locBlr = await prisma.location.upsert({
    where: { tenantId_code: { tenantId: t1.id, code: "BLR-HQ" } },
    update: {},
    create: {
      tenantId: t1.id,
      name: "Bengaluru HQ",
      code: "BLR-HQ",
      city: "Bengaluru",
      state: "Karnataka",
    },
  });
  const locHyd = await prisma.location.upsert({
    where: { tenantId_code: { tenantId: t1.id, code: "HYD-DC" } },
    update: {},
    create: {
      tenantId: t1.id,
      name: "Hyderabad Delivery Center",
      code: "HYD-DC",
      city: "Hyderabad",
      state: "Telangana",
    },
  });

  const defaultPassHash = hashPassword("VetanOS@2026");

  // Helper to create user + role + employee
  async function upsertEmployeeUser(params: {
    tenantId: string;
    email: string;
    name: string;
    roleCode: string;
    roleMap: Map<string, string>;
    isPlatformUser?: boolean;
    legalEntityId: string;
    departmentId: string;
    locationId: string;
    businessUnitId: string;
    employeeCode: string;
    designation: string;
    grade: string;
    annualCtcInr: number;
    panNumber: string;
    aadhaarLast4: string;
    bankAccountNo: string;
    ifscCode: string;
    managerId?: string | null;
    status?: string;
    dateOfJoining?: Date;
  }) {
    const user = await prisma.user.upsert({
      where: { email: params.email },
      update: { name: params.name, isPlatformUser: Boolean(params.isPlatformUser) },
      create: {
        tenantId: params.tenantId,
        email: params.email,
        name: params.name,
        passwordHash: defaultPassHash,
        isPlatformUser: Boolean(params.isPlatformUser),
        mfaEnabled: params.roleCode === "PLATFORM_SUPER_ADMIN" || params.roleCode === "PAYROLL_ADMIN",
      },
    });

    const roleId = params.roleMap.get(params.roleCode);
    if (roleId) {
      const existingUr = await prisma.userRole.findFirst({
        where: { userId: user.id, roleId },
      });
      if (!existingUr) {
        await prisma.userRole.create({
          data: { userId: user.id, roleId },
        });
      }
    }

    const [firstName, ...rest] = params.name.split(" ");
    const lastName = rest.join(" ") || "Kumar";

    const emp = await prisma.employee.upsert({
      where: { tenantId_employeeCode: { tenantId: params.tenantId, employeeCode: params.employeeCode } },
      update: {
        userId: user.id,
        managerId: params.managerId ?? null,
        designation: params.designation,
        annualCtcInr: params.annualCtcInr,
      },
      create: {
        tenantId: params.tenantId,
        userId: user.id,
        legalEntityId: params.legalEntityId,
        businessUnitId: params.businessUnitId,
        departmentId: params.departmentId,
        locationId: params.locationId,
        managerId: params.managerId ?? null,
        employeeCode: params.employeeCode,
        firstName: firstName ?? params.name,
        lastName,
        workEmail: params.email,
        phone: "+91 98450 12345",
        designation: params.designation,
        grade: params.grade,
        status: params.status ?? "ACTIVE",
        dateOfJoining: params.dateOfJoining ?? new Date("2023-04-10T00:00:00.000Z"),
        panNumber: params.panNumber,
        aadhaarLast4: params.aadhaarLast4,
        uanNumber: "101482910482",
        bankName: "HDFC Bank",
        bankAccountNo: params.bankAccountNo,
        ifscCode: params.ifscCode,
        annualCtcInr: params.annualCtcInr,
      },
    });

    return { user, emp };
  }

  // Platform Super Admin
  await upsertEmployeeUser({
    tenantId: t1.id,
    email: "superadmin@vetanos.in",
    name: "Siddharth Menon",
    roleCode: "PLATFORM_SUPER_ADMIN",
    roleMap: t1Roles,
    isPlatformUser: true,
    legalEntityId: leBlr.id,
    departmentId: deptPeople.id,
    locationId: locBlr.id,
    businessUnitId: buOps.id,
    employeeCode: "MCS-0001",
    designation: "Platform Principal Architect",
    grade: "L8",
    annualCtcInr: 4800000,
    panNumber: "ABCPM9182K",
    aadhaarLast4: "4821",
    bankAccountNo: "50100293847102",
    ifscCode: "HDFC0000075",
  });

  // Tenant Admin
  const { emp: tenantAdminEmp } = await upsertEmployeeUser({
    tenantId: t1.id,
    email: "admin@meridiancloud.in",
    name: "Rajeshwari Iyer",
    roleCode: "TENANT_ADMIN",
    roleMap: t1Roles,
    legalEntityId: leBlr.id,
    departmentId: deptPeople.id,
    locationId: locBlr.id,
    businessUnitId: buOps.id,
    employeeCode: "MCS-0002",
    designation: "VP People & Operations",
    grade: "L7",
    annualCtcInr: 4200000,
    panNumber: "AAAPI4812M",
    aadhaarLast4: "9102",
    bankAccountNo: "50100491028371",
    ifscCode: "HDFC0000075",
  });

  // HR Admin
  await upsertEmployeeUser({
    tenantId: t1.id,
    email: "hr@meridiancloud.in",
    name: "Ananya Deshmukh",
    roleCode: "HR_ADMIN",
    roleMap: t1Roles,
    legalEntityId: leBlr.id,
    departmentId: deptPeople.id,
    locationId: locBlr.id,
    businessUnitId: buOps.id,
    employeeCode: "MCS-0003",
    designation: "Head of Human Resources",
    grade: "L6",
    annualCtcInr: 2800000,
    panNumber: "ADEPD7291F",
    aadhaarLast4: "3319",
    bankAccountNo: "50100849201934",
    ifscCode: "HDFC0000075",
    managerId: tenantAdminEmp.id,
  });

  // Payroll Admin
  const { user: payrollAdminUser } = await upsertEmployeeUser({
    tenantId: t1.id,
    email: "payroll@meridiancloud.in",
    name: "Karthik Subramanian",
    roleCode: "PAYROLL_ADMIN",
    roleMap: t1Roles,
    legalEntityId: leBlr.id,
    departmentId: deptFinance.id,
    locationId: locBlr.id,
    businessUnitId: buOps.id,
    employeeCode: "MCS-0004",
    designation: "Lead Payroll & Compliance",
    grade: "L5",
    annualCtcInr: 2200000,
    panNumber: "AFJPS8192D",
    aadhaarLast4: "7741",
    bankAccountNo: "50100738291045",
    ifscCode: "HDFC0000075",
    managerId: tenantAdminEmp.id,
  });

  // Payroll Reviewer
  await upsertEmployeeUser({
    tenantId: t1.id,
    email: "reviewer@meridiancloud.in",
    name: "Vikramaditya Rao",
    roleCode: "PAYROLL_REVIEWER",
    roleMap: t1Roles,
    legalEntityId: leBlr.id,
    departmentId: deptFinance.id,
    locationId: locBlr.id,
    businessUnitId: buOps.id,
    employeeCode: "MCS-0005",
    designation: "Finance Controller",
    grade: "L6",
    annualCtcInr: 3200000,
    panNumber: "AGFPR2810L",
    aadhaarLast4: "6620",
    bankAccountNo: "50100192837465",
    ifscCode: "HDFC0000075",
    managerId: tenantAdminEmp.id,
  });

  // Engineering Manager
  const { emp: managerEmp } = await upsertEmployeeUser({
    tenantId: t1.id,
    email: "manager@meridiancloud.in",
    name: "Arjun Menon",
    roleCode: "MANAGER",
    roleMap: t1Roles,
    legalEntityId: leBlr.id,
    departmentId: deptEng.id,
    locationId: locBlr.id,
    businessUnitId: buEng.id,
    employeeCode: "MCS-0010",
    designation: "Engineering Manager",
    grade: "L6",
    annualCtcInr: 3600000,
    panNumber: "AEVPM5129Q",
    aadhaarLast4: "1124",
    bankAccountNo: "50100998877665",
    ifscCode: "HDFC0000075",
    managerId: tenantAdminEmp.id,
  });

  // Employee (Direct report to Arjun Menon)
  const { emp: priyaEmp } = await upsertEmployeeUser({
    tenantId: t1.id,
    email: "employee@meridiancloud.in",
    name: "Priya Sharma",
    roleCode: "EMPLOYEE",
    roleMap: t1Roles,
    legalEntityId: leBlr.id,
    departmentId: deptEng.id,
    locationId: locBlr.id,
    businessUnitId: buEng.id,
    employeeCode: "MCS-0021",
    designation: "Senior Software Engineer",
    grade: "L4",
    annualCtcInr: 2100000,
    panNumber: "BKIPS4129R",
    aadhaarLast4: "8832",
    bankAccountNo: "50100341298741",
    ifscCode: "HDFC0000075",
    managerId: managerEmp.id,
  });

  // Additional team members for realistic directory & payroll
  const { emp: rohanEmp } = await upsertEmployeeUser({
    tenantId: t1.id,
    email: "rohan.kulkarni@meridiancloud.in",
    name: "Rohan Kulkarni",
    roleCode: "EMPLOYEE",
    roleMap: t1Roles,
    legalEntityId: leBlr.id,
    departmentId: deptEng.id,
    locationId: locBlr.id,
    businessUnitId: buEng.id,
    employeeCode: "MCS-0022",
    designation: "Staff Backend Engineer",
    grade: "L5",
    annualCtcInr: 2900000,
    panNumber: "BGLPK9201H",
    aadhaarLast4: "5510",
    bankAccountNo: "50100654321987",
    ifscCode: "HDFC0000075",
    managerId: managerEmp.id,
  });

  await upsertEmployeeUser({
    tenantId: t1.id,
    email: "sneha.nair@meridiancloud.in",
    name: "Sneha Nair",
    roleCode: "EMPLOYEE",
    roleMap: t1Roles,
    legalEntityId: leHyd.id,
    departmentId: deptProduct.id,
    locationId: locHyd.id,
    businessUnitId: buEng.id,
    employeeCode: "MDL-0008",
    designation: "Lead Product Designer",
    grade: "L5",
    annualCtcInr: 2400000,
    panNumber: "CHFPN3810P",
    aadhaarLast4: "2049",
    bankAccountNo: "50100112233445",
    ifscCode: "HDFC0000120",
    managerId: managerEmp.id,
    status: "PROBATION",
    dateOfJoining: new Date("2026-09-01T00:00:00.000Z"),
  });

  // 5. Tenant 2 setup (Apex FinTech — strict isolation test target)
  const org2 = await prisma.organization.upsert({
    where: { tenantId_code: { tenantId: t2.id, code: "APEX-GRP" } },
    update: {},
    create: { tenantId: t2.id, name: "Apex FinTech Group", code: "APEX-GRP" },
  });
  const leMum = await prisma.legalEntity.upsert({
    where: { tenantId_code: { tenantId: t2.id, code: "APEX-MUM" } },
    update: {},
    create: {
      tenantId: t2.id,
      organizationId: org2.id,
      name: "Apex FinTech Solutions Pvt. Ltd.",
      code: "APEX-MUM",
      ptState: "Maharashtra",
    },
  });
  const deptApexEng = await prisma.department.upsert({
    where: { tenantId_code: { tenantId: t2.id, code: "ENG" } },
    update: {},
    create: { tenantId: t2.id, name: "Core Payments", code: "ENG" },
  });
  const locMum = await prisma.location.upsert({
    where: { tenantId_code: { tenantId: t2.id, code: "MUM-BKC" } },
    update: {},
    create: {
      tenantId: t2.id,
      name: "Mumbai BKC",
      code: "MUM-BKC",
      city: "Mumbai",
      state: "Maharashtra",
    },
  });
  const buApex = await prisma.businessUnit.upsert({
    where: { tenantId_code: { tenantId: t2.id, code: "BU-PAY" } },
    update: {},
    create: { tenantId: t2.id, name: "Payments", code: "BU-PAY" },
  });

  await upsertEmployeeUser({
    tenantId: t2.id,
    email: "hr@apexfintech.in",
    name: "Neha Kapoor",
    roleCode: "HR_ADMIN",
    roleMap: t2Roles,
    legalEntityId: leMum.id,
    departmentId: deptApexEng.id,
    locationId: locMum.id,
    businessUnitId: buApex.id,
    employeeCode: "APEX-0001",
    designation: "HR Director",
    grade: "L6",
    annualCtcInr: 3000000,
    panNumber: "AAAPK9912A",
    aadhaarLast4: "9981",
    bankAccountNo: "50200991122334",
    ifscCode: "HDFC0000240",
  });

  // 6. Seed Shifts, Leave Types, Leave Balances, Leave Requests, Attendance, Payroll Period
  await prisma.shift.upsert({
    where: { tenantId_code: { tenantId: t1.id, code: "GEN-IST" } },
    update: {},
    create: {
      tenantId: t1.id,
      name: "General Day Shift (IST)",
      code: "GEN-IST",
      startTime: "09:30",
      endTime: "18:30",
      graceMinutes: 15,
    },
  });

  const ltCl = await prisma.leaveType.upsert({
    where: { tenantId_code: { tenantId: t1.id, code: "CL" } },
    update: {},
    create: { tenantId: t1.id, code: "CL", name: "Casual Leave", annualQuota: 12 },
  });
  const ltSl = await prisma.leaveType.upsert({
    where: { tenantId_code: { tenantId: t1.id, code: "SL" } },
    update: {},
    create: { tenantId: t1.id, code: "SL", name: "Sick Leave", annualQuota: 12 },
  });
  const ltEl = await prisma.leaveType.upsert({
    where: { tenantId_code: { tenantId: t1.id, code: "EL" } },
    update: {},
    create: {
      tenantId: t1.id,
      code: "EL",
      name: "Earned / Privilege Leave",
      annualQuota: 18,
      carryForwardMax: 30,
      encashable: true,
    },
  });

  for (const emp of [priyaEmp, rohanEmp, managerEmp]) {
    for (const [lt, used] of [
      [ltCl, 3],
      [ltSl, 1],
      [ltEl, 4],
    ] as const) {
      await prisma.leaveBalance.upsert({
        where: {
          employeeId_leaveTypeId_year: {
            employeeId: emp.id,
            leaveTypeId: lt.id,
            year: 2026,
          },
        },
        update: {},
        create: {
          tenantId: t1.id,
          employeeId: emp.id,
          leaveTypeId: lt.id,
          year: 2026,
          allocated: lt.annualQuota,
          used,
          pending: emp.id === priyaEmp.id && lt.code === "CL" ? 2 : 0,
        },
      });
    }
  }

  const existingLeaveReq = await prisma.leaveRequest.findFirst({
    where: { tenantId: t1.id, employeeId: priyaEmp.id },
  });
  if (!existingLeaveReq) {
    await prisma.leaveRequest.create({
      data: {
        tenantId: t1.id,
        employeeId: priyaEmp.id,
        leaveTypeId: ltCl.id,
        startDate: new Date("2026-12-21T00:00:00.000Z"),
        endDate: new Date("2026-12-22T00:00:00.000Z"),
        days: 2,
        reason: "Family travel to Mysuru",
        status: "PENDING",
      },
    });
  }

  await prisma.salaryStructure.upsert({
    where: { tenantId_code_version: { tenantId: t1.id, code: "IT-STD-IN", version: 1 } },
    update: {},
    create: {
      tenantId: t1.id,
      name: "India IT Standard CTC Structure (Demo)",
      code: "IT-STD-IN",
      basicPct: 50,
      hraPct: 40,
      pfApplicable: true,
      ptApplicable: true,
      effectiveFrom: new Date("2026-04-01T00:00:00.000Z"),
      version: 1,
      isDemoDefaults: true,
    },
  });

  const periodDec = await prisma.payrollPeriod.upsert({
    where: { tenantId_year_month: { tenantId: t1.id, year: 2026, month: 12 } },
    update: {},
    create: {
      tenantId: t1.id,
      label: "Dec 2026",
      year: 2026,
      month: 12,
      startDate: new Date("2026-12-01T00:00:00.000Z"),
      endDate: new Date("2026-12-31T00:00:00.000Z"),
      status: "OPEN",
    },
  });

  const existingRun = await prisma.payrollRun.findFirst({
    where: { tenantId: t1.id, periodId: periodDec.id },
  });
  if (!existingRun) {
    await prisma.payrollRun.create({
      data: {
        tenantId: t1.id,
        legalEntityId: leBlr.id,
        periodId: periodDec.id,
        status: "PENDING_APPROVAL",
        totalGrossInr: 1850000,
        totalDedInr: 214000,
        totalNetInr: 1636000,
        employeeCount: 8,
        createdById: payrollAdminUser.id,
      },
    });
  }

  // Notifications for Priya & Arjun
  const existingNotif = await prisma.notification.findFirst({
    where: { tenantId: t1.id, userId: managerEmp.userId! },
  });
  if (!existingNotif && managerEmp.userId) {
    await prisma.notification.create({
      data: {
        tenantId: t1.id,
        userId: managerEmp.userId,
        title: "Leave approval pending",
        body: "Priya Sharma requested 2 days of Casual Leave (21–22 Dec 2026).",
        category: "APPROVAL",
        actionUrl: "/leave",
      },
    });
  }

  console.log("Seed complete. Demo password for all accounts: VetanOS@2026");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
