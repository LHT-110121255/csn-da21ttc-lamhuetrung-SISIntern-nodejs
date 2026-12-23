import bcrypt from 'bcryptjs';
import {
  AnnouncementTargetRole,
  ApplicationStatus,
  PeriodStatus,
  PrismaClient,
  Role,
  WeeklyReportStatus,
  WorkMode,
} from '@prisma/client';

const prisma = new PrismaClient();

async function runInBatches<T, R>(
  items: T[],
  batchSize: number,
  fn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = await Promise.all(batch.map((item, idx) => fn(item, i + idx)));
    results.push(...batchResults);
  }
  return results;
}

const COMPANIES_DATA = [
  // Trà Vinh (6)
  {
    code: 'CTY-TVU01',
    email: 'hr.vnpttv@company.vn',
    name: 'VNPT Trà Vinh - Trung tâm CNTT',
    address: 'Số 10 Lê Lợi, Phường 1, TP. Trà Vinh',
    province: 'Trà Vinh',
    district: 'TP. Trà Vinh',
    lat: 9.9347,
    lng: 106.3453,
    website: 'https://travinh.vnpt.vn',
    skills: ['Java', 'PostgreSQL', 'React', 'Networking'],
  },
  {
    code: 'CTY-TVU02',
    email: 'hr.vietteltv@company.vn',
    name: 'Viettel Trà Vinh - Giải pháp Doanh nghiệp',
    address: 'Số 120 Nguyễn Đáng, Phường 7, TP. Trà Vinh',
    province: 'Trà Vinh',
    district: 'TP. Trà Vinh',
    lat: 9.9278,
    lng: 106.3382,
    website: 'https://viettel.vn',
    skills: ['Python', 'Docker', 'PostgreSQL', 'Cybersecurity'],
  },
  {
    code: 'CTY-TVU03',
    email: 'hr.tvusoft@company.vn',
    name: 'Trung tâm Phát triển Phần mềm TVU-Soft',
    address: '126 Nguyễn Thiện Thành, Phường 5, TP. Trà Vinh',
    province: 'Trà Vinh',
    district: 'TP. Trà Vinh',
    lat: 9.9235,
    lng: 106.3465,
    website: 'https://tvu.edu.vn',
    skills: ['TypeScript', 'React', 'Node.js', 'OpenLayers'],
  },
  {
    code: 'CTY-TVU04',
    email: 'hr.mekonggis@company.vn',
    name: 'Công ty TNHH Giải pháp GIS Mekong Trà Vinh',
    address: '45 Đồng Khởi, Phường 6, TP. Trà Vinh',
    province: 'Trà Vinh',
    district: 'TP. Trà Vinh',
    lat: 9.9312,
    lng: 106.3511,
    website: 'https://mekonggis.vn',
    skills: ['OpenLayers', 'PostGIS', 'TypeScript', 'Python'],
  },
  {
    code: 'CTY-TVU05',
    email: 'hr.mobifonetv@company.vn',
    name: 'MobiFone Tỉnh Trà Vinh',
    address: '88 Phạm Ngũ Lão, Phường 1, TP. Trà Vinh',
    province: 'Trà Vinh',
    district: 'TP. Trà Vinh',
    lat: 9.9365,
    lng: 106.3418,
    website: 'https://mobifone.vn',
    skills: ['Node.js', 'Vue.js', 'PostgreSQL', 'DevOps'],
  },
  {
    code: 'CTY-TVU06',
    email: 'hr.cuulongtech@company.vn',
    name: 'Công ty CP Công nghệ Cửu Long Digital',
    address: '215 Trần Phú, Phường 2, TP. Trà Vinh',
    province: 'Trà Vinh',
    district: 'TP. Trà Vinh',
    lat: 9.9401,
    lng: 106.3489,
    website: 'https://cuulongdigital.vn',
    skills: ['Laravel', 'Vue.js', 'MySQL', 'Docker'],
  },

  // Cần Thơ (8)
  {
    code: 'CTY-CT01',
    email: 'hr.fpt@company.vn',
    name: 'FPT Software Cần Thơ',
    address: 'Khu Công nghệ cao, Đường Nguyễn Văn Cừ nối dài, Ninh Kiều, Cần Thơ',
    province: 'Cần Thơ',
    district: 'Ninh Kiều',
    lat: 10.0125,
    lng: 105.7324,
    website: 'https://fptsoftware.com',
    skills: ['React', 'TypeScript', 'Java', 'AWS', 'Node.js'],
  },
  {
    code: 'CTY-CT02',
    email: 'hr.tma.ct@company.vn',
    name: 'TMA Solutions - Chi nhánh Cần Thơ',
    address: 'Số 10 Lý Tự Trọng, An Phú, Ninh Kiều, Cần Thơ',
    province: 'Cần Thơ',
    district: 'Ninh Kiều',
    lat: 10.0342,
    lng: 105.7834,
    website: 'https://tmasolutions.com',
    skills: ['Java', 'Python', 'React', 'Docker'],
  },
  {
    code: 'CTY-CT03',
    email: 'hr.cusc@company.vn',
    name: 'Trung tâm Công nghệ Phần mềm Đại học Cần Thơ (CUSC)',
    address: 'Số 01 Lý Tự Trọng, An Phú, Ninh Kiều, Cần Thơ',
    province: 'Cần Thơ',
    district: 'Ninh Kiều',
    lat: 10.0335,
    lng: 105.7868,
    website: 'https://cusc.ctu.edu.vn',
    skills: ['Node.js', 'PostgreSQL', 'OpenLayers', 'React'],
  },
  {
    code: 'CTY-CT04',
    email: 'hr.vnptct@company.vn',
    name: 'VNPT IT Khu vực 4 - Cần Thơ',
    address: 'Số 2 Nguyễn Trãi, Tân An, Ninh Kiều, Cần Thơ',
    province: 'Cần Thơ',
    district: 'Ninh Kiều',
    lat: 10.0361,
    lng: 105.7885,
    website: 'https://vnptit.vn',
    skills: ['Java', 'Spring Boot', 'Vue.js', 'PostgreSQL'],
  },
  {
    code: 'CTY-CT05',
    email: 'hr.iviettech@company.vn',
    name: 'Công ty TNHH Phần mềm Tây Đô Tech',
    address: '95 Đường 3/2, Hưng Lợi, Ninh Kiều, Cần Thơ',
    province: 'Cần Thơ',
    district: 'Ninh Kiều',
    lat: 10.0218,
    lng: 105.7689,
    website: 'https://taydotech.vn',
    skills: ['Flutter', 'Node.js', 'TypeScript', 'Firebase'],
  },
  {
    code: 'CTY-CT06',
    email: 'hr.mekongai@company.vn',
    name: 'Mekong AI & Data Analytics Lab',
    address: '188 Mậu Thân, An Hòa, Ninh Kiều, Cần Thơ',
    province: 'Cần Thơ',
    district: 'Ninh Kiều',
    lat: 10.0445,
    lng: 105.7742,
    website: 'https://mekongai.vn',
    skills: ['Python', 'Machine Learning', 'PostgreSQL', 'Docker'],
  },
  {
    code: 'CTY-CT07',
    email: 'hr.ninhtech@company.vn',
    name: 'Công ty CP Giải pháp Số Ninh Kiều',
    address: '62 Võ Văn Kiệt, Bình Thủy, Cần Thơ',
    province: 'Cần Thơ',
    district: 'Bình Thủy',
    lat: 10.0563,
    lng: 105.7512,
    website: 'https://ninhkieudigital.vn',
    skills: ['.NET', 'React', 'SQL Server', 'Azure'],
  },
  {
    code: 'CTY-CT08',
    email: 'hr.canthogis@company.vn',
    name: 'Trung tâm Ứng dụng GIS Cần Thơ',
    address: '40 Cách Mạng Tháng 8, Cái Khế, Ninh Kiều, Cần Thơ',
    province: 'Cần Thơ',
    district: 'Ninh Kiều',
    lat: 10.0489,
    lng: 105.7815,
    website: 'https://canthogis.vn',
    skills: ['OpenLayers', 'QGIS', 'PostGIS', 'Vue.js'],
  },

  // TP.HCM (8)
  {
    code: 'CTY-HCM01',
    email: 'hr.vng@company.vn',
    name: 'VNG Corporation - VNG Campus',
    address: 'Lô Z06, Đường số 13, KCX Tân Thuận, Quận 7, TP.HCM',
    province: 'TP.HCM',
    district: 'Quận 7',
    lat: 10.7541,
    lng: 106.7429,
    website: 'https://vng.com.vn',
    skills: ['Go', 'TypeScript', 'React', 'Kubernetes', 'Docker'],
  },
  {
    code: 'CTY-HCM02',
    email: 'hr.kms@company.vn',
    name: 'KMS Technology Vietnam',
    address: '123 Cộng Hòa, Phường 12, Tân Bình, TP.HCM',
    province: 'TP.HCM',
    district: 'Tân Bình',
    lat: 10.8017,
    lng: 106.6525,
    website: 'https://kms-technology.com',
    skills: ['React', 'Node.js', 'AWS', 'Java', 'TypeScript'],
  },
  {
    code: 'CTY-HCM03',
    email: 'hr.nashtech@company.vn',
    name: 'NashTech Vietnam',
    address: '364 Cộng Hòa, Phường 13, Tân Bình, TP.HCM',
    province: 'TP.HCM',
    district: 'Tân Bình',
    lat: 10.8024,
    lng: 106.6412,
    website: 'https://nashtechglobal.com',
    skills: ['.NET', 'React', 'TypeScript', 'Azure'],
  },
  {
    code: 'CTY-HCM04',
    email: 'hr.momo@company.vn',
    name: 'MoMo (M_Service) Fintech',
    address: 'Tòa nhà Phú Mỹ Hưng, 8 Hoàng Văn Thái, Quận 7, TP.HCM',
    province: 'TP.HCM',
    district: 'Quận 7',
    lat: 10.7289,
    lng: 106.7218,
    website: 'https://momo.vn',
    skills: ['Java', 'Node.js', 'Flutter', 'PostgreSQL', 'Kafka'],
  },
  {
    code: 'CTY-HCM05',
    email: 'hr.bosch@company.vn',
    name: 'Bosch Global Software Technologies Vietnam',
    address: '364 Cộng Hòa, Etown 2, Tân Bình, TP.HCM',
    province: 'TP.HCM',
    district: 'Tân Bình',
    lat: 10.8012,
    lng: 106.6406,
    website: 'https://bosch-softwaretechnologies.com',
    skills: ['Python', 'C++', 'Java', 'Docker', 'AWS'],
  },
  {
    code: 'CTY-HCM06',
    email: 'hr.axon@company.vn',
    name: 'Axon Active Vietnam',
    address: '39B Trường Sơn, Phường 4, Tân Bình, TP.HCM',
    province: 'TP.HCM',
    district: 'Tân Bình',
    lat: 10.8095,
    lng: 106.6648,
    website: 'https://axonactive.com',
    skills: ['TypeScript', 'React', 'Java', 'Scrum'],
  },
  {
    code: 'CTY-HCM07',
    email: 'hr.fpt.hcm@company.vn',
    name: 'FPT Software F-Town 3',
    address: 'Khu Công nghệ cao, TP. Thủ Đức, TP.HCM',
    province: 'TP.HCM',
    district: 'TP. Thủ Đức',
    lat: 10.8551,
    lng: 106.7982,
    website: 'https://fptsoftware.com',
    skills: ['React', 'Node.js', 'Python', 'AWS', 'Docker'],
  },
  {
    code: 'CTY-HCM08',
    email: 'hr.haravan@company.vn',
    name: 'Công ty CP Công nghệ Haravan',
    address: '182 Lê Đại Hành, Phường 15, Quận 11, TP.HCM',
    province: 'TP.HCM',
    district: 'Quận 11',
    lat: 10.7642,
    lng: 106.6561,
    website: 'https://haravan.com',
    skills: ['Node.js', 'React', '.NET', 'PostgreSQL'],
  },
];

const FIRST_NAMES = [
  'Nguyễn', 'Trần', 'Lê', 'Phạm', 'Huỳnh', 'Võ', 'Phan', 'Trương', 'Bùi', 'Đặng',
  'Đỗ', 'Ngô', 'Dương', 'Lý', 'Lâm',
];
const MIDDLE_NAMES = ['Văn', 'Thị', 'Hoàng', 'Minh', 'Quốc', 'Thanh', 'Ngọc', 'Hữu', 'Huệ', 'Gia'];
const LAST_NAMES = [
  'Trung', 'An', 'Bình', 'Cường', 'Dũng', 'Huy', 'Khang', 'Khánh', 'Linh', 'Long',
  'Mai', 'Nam', 'Ngân', 'Nhi', 'Phúc', 'Quân', 'Tài', 'Thảo', 'Trang', 'Vy',
];
const CLASSES = ['DA21TTA', 'DA21TTB', 'DA21TTC', 'DA21TTD'];
const SKILL_POOL = [
  'TypeScript', 'React', 'Node.js', 'PostgreSQL', 'Python', 'Java',
  'Vue.js', 'Docker', 'OpenLayers', 'Flutter', 'AWS', '.NET',
];

async function main() {
  console.log('[Seed] Starting database seed...');
  const passwordHash = await bcrypt.hash('Password123!', 10);

  // 1. Admin demo account
  const admin = await prisma.user.upsert({
    where: { email: 'admin@tvu.edu.vn' },
    update: {},
    create: {
      email: 'admin@tvu.edu.vn',
      passwordHash,
      fullName: 'Quản trị Khoa CNTT - TVU',
      phone: '02943855246',
      role: Role.ADMIN,
    },
  });

  // 2. Lecturers (5, including demo gv.nguyen@tvu.edu.vn)
  const lecturerSpecs = [
    { email: 'gv.nguyen@tvu.edu.vn', name: 'TS. Nguyễn Minh Trí', code: 'GV001', dept: 'Công nghệ phần mềm', title: 'Tiến sĩ' },
    { email: 'gv.tran@tvu.edu.vn', name: 'ThS. Trần Thị Kim Loan', code: 'GV002', dept: 'Hệ thống thông tin', title: 'Thạc sĩ' },
    { email: 'gv.le@tvu.edu.vn', name: 'ThS. Lê Hoàng Phúc', code: 'GV003', dept: 'Khoa học máy tính', title: 'Thạc sĩ' },
    { email: 'gv.pham@tvu.edu.vn', name: 'TS. Phạm Quốc Bảo', code: 'GV004', dept: 'Mạng & An toàn thông tin', title: 'Tiến sĩ' },
    { email: 'gv.vo@tvu.edu.vn', name: 'ThS. Võ Thanh Tùng', code: 'GV005', dept: 'Hệ thống thông tin GIS', title: 'Thạc sĩ' },
  ];

  const lecturers = [];
  for (const l of lecturerSpecs) {
    const user = await prisma.user.upsert({
      where: { email: l.email },
      update: {},
      create: {
        email: l.email,
        passwordHash,
        fullName: l.name,
        phone: '0918000' + l.code.slice(-3),
        role: Role.LECTURER,
        lecturerProfile: {
          create: {
            lecturerCode: l.code,
            department: l.dept,
            title: l.title,
          },
        },
      },
      include: { lecturerProfile: true },
    });
    if (user.lecturerProfile) lecturers.push(user.lecturerProfile);
  }

  // 3. Internship Periods (2)
  const periodPrev = await prisma.internshipPeriod.upsert({
    where: { code: 'HK1-2025' },
    update: {},
    create: {
      code: 'HK1-2025',
      name: 'Thực tập Chuyên ngành HK1 Năm học 2024-2025',
      startDate: new Date('2025-01-15'),
      endDate: new Date('2025-04-30'),
      registrationDeadline: new Date('2025-01-05'),
      status: PeriodStatus.CLOSED,
    },
  });

  const periodCurrent = await prisma.internshipPeriod.upsert({
    where: { code: 'HK2-2025' },
    update: {},
    create: {
      code: 'HK2-2025',
      name: 'Thực tập Tốt nghiệp HK2 Năm học 2024-2025',
      startDate: new Date('2025-05-15'),
      endDate: new Date('2025-08-30'),
      registrationDeadline: new Date('2025-05-05'),
      status: PeriodStatus.IN_PROGRESS,
    },
  });

  // 4. Companies (22) + Mentors + Positions
  console.log('[Seed] Seeding 22 companies, mentors & positions...');
  const companyResults = await runInBatches(COMPANIES_DATA, 6, async (c, i) => {
    const user = await prisma.user.upsert({
      where: { email: c.email },
      update: {},
      create: {
        email: c.email,
        passwordHash,
        fullName: `HR ${c.name}`,
        phone: `0283900${String(100 + i)}`,
        role: Role.COMPANY,
        company: {
          create: {
            companyCode: c.code,
            name: c.name,
            taxCode: `2100${String(100000 + i)}`,
            address: c.address,
            province: c.province,
            district: c.district,
            latitude: c.lat,
            longitude: c.lng,
            website: c.website,
            description: `Doanh nghiệp đối tác thực tập CNTT tại ${c.province}, chuyên về ${c.skills.join(', ')}.`,
            isVerified: true,
            mentors: {
              create: [
                {
                  fullName: `Anh/Chị Mentor ${i + 1}`,
                  title: 'Senior Tech Lead',
                  email: `mentor${i + 1}@${c.code.toLowerCase()}.vn`,
                  phone: `0909123${String(100 + i)}`,
                },
              ],
            },
          },
        },
      },
      include: { company: { include: { mentors: true } } },
    });

    const createdPositions = [];
    if (user.company) {
      const pos1 = await prisma.internshipPosition.create({
        data: {
          companyId: user.company.id,
          periodId: periodCurrent.id,
          title: `Thực tập sinh Fullstack (${c.skills[0]}/${c.skills[1] || 'Node.js'})`,
          description: `Tham gia phát triển dự án thực tế cùng đội ngũ kỹ sư tại ${c.name}. Có mentor hướng dẫn 1-1 và cơ hội trở thành nhân viên chính thức.`,
          requiredSkills: c.skills,
          quota: 4 + (i % 4),
          filledCount: 0,
          allowance: c.province === 'TP.HCM' ? 5000000 : c.province === 'Cần Thơ' ? 3500000 : 2500000,
          workMode: i % 3 === 0 ? WorkMode.HYBRID : i % 5 === 0 ? WorkMode.REMOTE : WorkMode.ONSITE,
          isActive: true,
        },
      });
      createdPositions.push(pos1);

      if (i % 2 === 0) {
        const pos2 = await prisma.internshipPosition.create({
          data: {
            companyId: user.company.id,
            periodId: periodPrev.id,
            title: `Thực tập sinh Backend / Data (${c.skills[0]})`,
            description: `Xây dựng API, tối ưu cơ sở dữ liệu và triển khai hệ thống tại ${c.name}.`,
            requiredSkills: c.skills.slice(0, 3),
            quota: 3,
            filledCount: 0,
            allowance: 3000000,
            workMode: WorkMode.ONSITE,
            isActive: false,
          },
        });
        createdPositions.push(pos2);
      }
    }
    return { company: user.company, positions: createdPositions };
  });

  const companies = companyResults.flatMap((r) => (r.company ? [r.company] : []));
  const positions = companyResults.flatMap((r) => r.positions);

  // 5. Students (52, including demo sv.110121255@st.tvu.edu.vn)
  console.log('[Seed] Seeding 52 students...');
  const students = [];
  const demoStudentUser = await prisma.user.upsert({
    where: { email: 'sv.110121255@st.tvu.edu.vn' },
    update: {},
    create: {
      email: 'sv.110121255@st.tvu.edu.vn',
      passwordHash,
      fullName: 'Lâm Huệ Trung',
      phone: '0945121255',
      role: Role.STUDENT,
      studentProfile: {
        create: {
          studentCode: '110121255',
          className: 'DA21TTC',
          major: 'Công nghệ thông tin',
          gpa: 3.62,
          skills: ['TypeScript', 'React', 'Node.js', 'PostgreSQL', 'OpenLayers'],
          bio: 'Sinh viên năm cuối ngành CNTT - ĐH Trà Vinh, định hướng Fullstack & WebGIS.',
        },
      },
    },
    include: { studentProfile: true },
  });
  if (demoStudentUser.studentProfile) students.push(demoStudentUser.studentProfile);

  const studentIndices = Array.from({ length: 51 }, (_, idx) => idx + 1);
  const batchStudents = await runInBatches(studentIndices, 8, async (i) => {
    const code = `110121${String(100 + i)}`;
    const fullName = `${FIRST_NAMES[i % FIRST_NAMES.length]} ${MIDDLE_NAMES[i % MIDDLE_NAMES.length]} ${LAST_NAMES[i % LAST_NAMES.length]}`;
    const skills = [
      SKILL_POOL[i % SKILL_POOL.length],
      SKILL_POOL[(i + 2) % SKILL_POOL.length],
      SKILL_POOL[(i + 5) % SKILL_POOL.length],
    ];
    const user = await prisma.user.upsert({
      where: { email: `sv.${code}@st.tvu.edu.vn` },
      update: {},
      create: {
        email: `sv.${code}@st.tvu.edu.vn`,
        passwordHash,
        fullName,
        phone: `0939${String(100000 + i)}`,
        role: Role.STUDENT,
        studentProfile: {
          create: {
            studentCode: code,
            className: CLASSES[i % CLASSES.length],
            major: 'Công nghệ thông tin',
            gpa: Number((2.5 + ((i * 7) % 15) * 0.1).toFixed(2)),
            skills,
            bio: `Sinh viên lớp ${CLASSES[i % CLASSES.length]} - Khoa CNTT ĐH Trà Vinh.`,
          },
        },
      },
      include: { studentProfile: true },
    });
    return user.studentProfile;
  });
  for (const sp of batchStudents) {
    if (sp) students.push(sp);
  }

  // 6. Applications, Weekly Reports, Final Reports, Evaluations
  console.log('[Seed] Seeding applications, weekly/final reports & evaluations...');
  const currentPositions = positions.filter((p) => p.periodId === periodCurrent.id);
  const statuses: ApplicationStatus[] = [
    ApplicationStatus.IN_PROGRESS,
    ApplicationStatus.IN_PROGRESS,
    ApplicationStatus.COMPLETED,
    ApplicationStatus.CONFIRMED,
    ApplicationStatus.COMPANY_APPROVED,
    ApplicationStatus.PENDING,
  ];

  const appIndices = Array.from({ length: Math.min(44, students.length) }, (_, idx) => idx);
  await runInBatches(appIndices, 6, async (i) => {
    const student = students[i];
    const position = currentPositions[i % currentPositions.length];
    const company = companies.find((c) => c.id === position.companyId);
    const lecturer = lecturers[i % lecturers.length];
    const status = i === 0 ? ApplicationStatus.IN_PROGRESS : statuses[i % statuses.length];

    const app = await prisma.application.upsert({
      where: {
        studentId_positionId: {
          studentId: student.id,
          positionId: position.id,
        },
      },
      update: {},
      create: {
        studentId: student.id,
        positionId: position.id,
        periodId: periodCurrent.id,
        lecturerId:
          status === ApplicationStatus.PENDING ? null : lecturer.id,
        mentorId: company?.mentors[0]?.id ?? null,
        coverLetter: 'Em mong muốn được thực tập và đóng góp vào các dự án phần mềm của quý công ty.',
        status,
        companyNote:
          status === ApplicationStatus.PENDING ? null : 'Hồ sơ đạt yêu cầu chuyên môn.',
        facultyNote:
          status === ApplicationStatus.PENDING || status === ApplicationStatus.COMPANY_APPROVED
            ? null
            : 'Khoa CNTT xác nhận phân công GVHD.',
      },
    });

    if (
      status === ApplicationStatus.IN_PROGRESS ||
      status === ApplicationStatus.COMPLETED
    ) {
      const weeksCount = status === ApplicationStatus.COMPLETED ? 6 : 4;
      await Promise.all(
        Array.from({ length: weeksCount }, (_, idx) => idx + 1).map((w) =>
          prisma.weeklyReport.upsert({
            where: { applicationId_weekNumber: { applicationId: app.id, weekNumber: w } },
            update: {},
            create: {
              applicationId: app.id,
              weekNumber: w,
              title: `Báo cáo tiến độ tuần ${w}`,
              content: `Hoàn thành tìm hiểu kiến trúc hệ thống, triển khai module tuần ${w} và viết unit test theo hướng dẫn của mentor.`,
              status:
                w < weeksCount
                  ? WeeklyReportStatus.REVIEWED
                  : i % 4 === 0
                    ? WeeklyReportStatus.REVISION_REQUIRED
                    : WeeklyReportStatus.SUBMITTED,
              lecturerFeedback: w < weeksCount ? 'Tiến độ tốt, trình bày rõ ràng.' : null,
              mentorFeedback: w < weeksCount ? 'Hoàn thành đúng deadline sprint.' : null,
            },
          })
        )
      );
    }

    if (status === ApplicationStatus.COMPLETED) {
      await prisma.finalReport.upsert({
        where: { applicationId: app.id },
        update: {},
        create: {
          applicationId: app.id,
          title: `Báo cáo tổng kết thực tập - ${student.studentCode}`,
          summary: 'Tổng kết quá trình thực tập 12 tuần, kết quả đạt được và bài học kinh nghiệm.',
          externalLink: 'https://github.com/tvu-sisintern/final-report-sample',
        },
      });

      const companyScore = Number((7.5 + (i % 5) * 0.5).toFixed(1));
      const lecturerScore = Number((7.2 + ((i + 1) % 5) * 0.5).toFixed(1));
      const finalScore = Number((companyScore * 0.5 + lecturerScore * 0.5).toFixed(2));
      const grade =
        finalScore >= 9.0
          ? 'A+'
          : finalScore >= 8.5
            ? 'A'
            : finalScore >= 8.0
              ? 'B+'
              : finalScore >= 7.0
                ? 'B'
                : 'C+';

      await prisma.evaluation.upsert({
        where: { applicationId: app.id },
        update: {},
        create: {
          applicationId: app.id,
          companyScore,
          companyComment: 'Sinh viên chủ động học hỏi, kỹ năng lập trình tốt.',
          lecturerScore,
          lecturerComment: 'Báo cáo đầy đủ, đáp ứng chuẩn đầu ra học phần thực tập.',
          finalScore,
          grade,
        },
      });
    }
  });

  // Sync filledCount for all positions
  console.log('[Seed] Syncing position filledCount...');
  await runInBatches(currentPositions, 8, async (pos) => {
    const count = await prisma.application.count({
      where: {
        positionId: pos.id,
        status: {
          in: [
            ApplicationStatus.CONFIRMED,
            ApplicationStatus.IN_PROGRESS,
            ApplicationStatus.COMPLETED,
          ],
        },
      },
    });
    await prisma.internshipPosition.update({
      where: { id: pos.id },
      data: { filledCount: count },
    });
  });

  // 7. Announcements
  await prisma.announcement.createMany({
    data: [
      {
        authorId: admin.id,
        title: 'Thông báo mở đăng ký Thực tập Tốt nghiệp HK2 2024-2025',
        content:
          'Sinh viên khóa 2021 ngành CNTT vui lòng cập nhật CV, tra cứu doanh nghiệp trên bản đồ GIS và nộp đơn ứng tuyển trước ngày 05/05/2025.',
        targetRole: AnnouncementTargetRole.STUDENT,
        isPinned: true,
      },
      {
        authorId: admin.id,
        title: 'Hướng dẫn nộp báo cáo tuần và đánh giá thực tập trực tuyến',
        content:
          'Sinh viên nộp báo cáo tiến độ vào Chủ nhật hàng tuần. Giảng viên hướng dẫn và Mentor doanh nghiệp phản hồi trực tiếp trên hệ thống SISIntern.',
        targetRole: AnnouncementTargetRole.ALL,
        isPinned: true,
      },
      {
        authorId: admin.id,
        title: 'Lịch chấm điểm và tổng kết học phần Thực tập',
        content:
          'Quý doanh nghiệp và Giảng viên hướng dẫn hoàn tất nhập điểm đánh giá trên hệ thống trước ngày 05/09/2025.',
        targetRole: AnnouncementTargetRole.COMPANY,
        isPinned: false,
      },
    ],
  });

  // 8. Default Permissions & RolePermission Matrix (Dynamic RBAC)
  const DEFAULT_PERMISSIONS = [
    { module: 'dashboard', action: 'view', code: 'dashboard:view', name: 'Xem tổng quan & thống kê' },
    { module: 'gis', action: 'view', code: 'gis:view', name: 'Xem bản đồ GIS doanh nghiệp' },
    { module: 'periods', action: 'view', code: 'periods:view', name: 'Xem đợt thực tập' },
    { module: 'periods', action: 'manage', code: 'periods:manage', name: 'Quản lý đợt thực tập' },
    { module: 'companies', action: 'view', code: 'companies:view', name: 'Xem danh sách doanh nghiệp' },
    { module: 'companies', action: 'create', code: 'companies:create', name: 'Thêm doanh nghiệp' },
    { module: 'companies', action: 'update', code: 'companies:update', name: 'Cập nhật doanh nghiệp' },
    { module: 'positions', action: 'view', code: 'positions:view', name: 'Xem vị trí tuyển dụng' },
    { module: 'positions', action: 'create', code: 'positions:create', name: 'Đăng vị trí tuyển dụng' },
    { module: 'positions', action: 'update', code: 'positions:update', name: 'Cập nhật vị trí tuyển dụng' },
    { module: 'positions', action: 'delete', code: 'positions:delete', name: 'Xóa vị trí tuyển dụng' },
    { module: 'applications', action: 'view', code: 'applications:view', name: 'Xem đơn ứng tuyển' },
    { module: 'applications', action: 'create', code: 'applications:create', name: 'Nộp đơn ứng tuyển' },
    { module: 'applications', action: 'approve', code: 'applications:approve', name: 'Duyệt / xác nhận đơn ứng tuyển' },
    { module: 'reports', action: 'view', code: 'reports:view', name: 'Xem báo cáo tuần & tổng kết' },
    { module: 'reports', action: 'create', code: 'reports:create', name: 'Nộp báo cáo thực tập' },
    { module: 'reports', action: 'approve', code: 'reports:approve', name: 'Nhận xét / duyệt báo cáo tuần' },
    { module: 'evaluations', action: 'view', code: 'evaluations:view', name: 'Xem điểm đánh giá' },
    { module: 'evaluations', action: 'update', code: 'evaluations:update', name: 'Chấm điểm đánh giá thực tập' },
    { module: 'announcements', action: 'view', code: 'announcements:view', name: 'Xem thông báo' },
    { module: 'announcements', action: 'create', code: 'announcements:create', name: 'Đăng thông báo' },
    { module: 'announcements', action: 'delete', code: 'announcements:delete', name: 'Xóa thông báo' },
    { module: 'users', action: 'view', code: 'users:view', name: 'Xem danh sách người dùng' },
    { module: 'users', action: 'create', code: 'users:create', name: 'Tạo tài khoản người dùng' },
    { module: 'users', action: 'update', code: 'users:update', name: 'Cập nhật người dùng & mật khẩu' },
    { module: 'users', action: 'delete', code: 'users:delete', name: 'Xóa người dùng' },
    { module: 'rbac', action: 'view', code: 'rbac:view', name: 'Xem ma trận phân quyền' },
    { module: 'rbac', action: 'manage', code: 'rbac:manage', name: 'Quản lý Module/Action & phân quyền' },
  ];

  const permissionMap = new Map<string, string>();
  for (const p of DEFAULT_PERMISSIONS) {
    const record = await prisma.permission.upsert({
      where: { code: p.code },
      update: { module: p.module, action: p.action, name: p.name },
      create: p,
    });
    permissionMap.set(p.code, record.id);
  }

  const ROLE_DEFAULTS: Record<Role, string[]> = {
    ADMIN: DEFAULT_PERMISSIONS.map((p) => p.code),
    LECTURER: [
      'dashboard:view', 'gis:view', 'periods:view', 'companies:view', 'positions:view',
      'applications:view', 'applications:approve', 'reports:view', 'reports:approve',
      'evaluations:view', 'evaluations:update', 'announcements:view', 'announcements:create',
    ],
    COMPANY: [
      'dashboard:view', 'gis:view', 'periods:view', 'companies:view', 'companies:update',
      'positions:view', 'positions:create', 'positions:update', 'positions:delete',
      'applications:view', 'applications:approve', 'reports:view', 'reports:approve',
      'evaluations:view', 'evaluations:update', 'announcements:view',
    ],
    STUDENT: [
      'dashboard:view', 'gis:view', 'periods:view', 'companies:view', 'positions:view',
      'applications:view', 'applications:create', 'reports:view', 'reports:create',
      'evaluations:view', 'announcements:view',
    ],
  };

  for (const role of Object.keys(ROLE_DEFAULTS) as Role[]) {
    const ids = ROLE_DEFAULTS[role]
      .map((code) => permissionMap.get(code))
      .filter((id): id is string => Boolean(id));
    await prisma.rolePermission.createMany({
      data: ids.map((permissionId) => ({ role, permissionId })),
      skipDuplicates: true,
    });
  }

  console.log(
    `[Seed] Completed: ${companies.length} companies, ${students.length} students, ${lecturers.length} lecturers, ${positions.length} positions, ${DEFAULT_PERMISSIONS.length} permissions.`
  );
}

main()
  .catch((err) => {
    console.error('[Seed] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
