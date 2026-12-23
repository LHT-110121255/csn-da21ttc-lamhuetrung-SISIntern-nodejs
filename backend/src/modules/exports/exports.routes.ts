import { NextFunction, Request, Response, Router } from 'express';
import { ApplicationStatus, Role } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { authenticate, authorize } from '../../middlewares/auth';

function csvEscape(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

const router = Router();

router.get(
  '/applications',
  authenticate,
  authorize(Role.ADMIN, Role.LECTURER),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const periodId = req.query.periodId as string | undefined;
      const status = req.query.status as ApplicationStatus | undefined;

      const applications = await prisma.application.findMany({
        where: {
          ...(periodId ? { periodId } : {}),
          ...(status ? { status } : {}),
        },
        orderBy: { createdAt: 'desc' },
        include: {
          student: { include: { user: { select: { fullName: true, email: true, phone: true } } } },
          position: { include: { company: { select: { name: true, province: true } } } },
          period: { select: { code: true, name: true } },
          lecturer: { include: { user: { select: { fullName: true } } } },
          evaluation: true,
        },
      });

      const headers = [
        'MSSV',
        'Họ tên',
        'Lớp',
        'Email',
        'Đợt thực tập',
        'Doanh nghiệp',
        'Tỉnh/TP',
        'Vị trí',
        'GVHD',
        'Trạng thái',
        'Điểm DN',
        'Điểm GV',
        'Điểm tổng kết',
        'Xếp loại',
      ];

      const rows = applications.map((a) => [
        a.student.studentCode,
        a.student.user.fullName,
        a.student.className,
        a.student.user.email,
        a.period.code,
        a.position.company.name,
        a.position.company.province,
        a.position.title,
        a.lecturer?.user.fullName ?? '',
        a.status,
        a.evaluation?.companyScore ?? '',
        a.evaluation?.lecturerScore ?? '',
        a.evaluation?.finalScore ?? '',
        a.evaluation?.grade ?? '',
      ]);

      const csvBody = [
        headers.map(csvEscape).join(','),
        ...rows.map((r) => r.map(csvEscape).join(',')),
      ].join('\r\n');

      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="sisintern-applications-${Date.now()}.csv"`
      );
      return res.send(`\uFEFF${csvBody}`);
    } catch (err) {
      return next(err);
    }
  }
);

export default router;
