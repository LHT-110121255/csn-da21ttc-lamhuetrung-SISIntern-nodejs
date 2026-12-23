import { useQuery } from '@tanstack/react-query';
import { Building2, CheckCircle2, Globe, MapPin } from 'lucide-react';
import { api } from '@/lib/api';
import type { ApiResponse, Company } from '@/types';
import { Card, CardContent } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState, LoadingState, PageHeader } from '@/components/ui/States';

export function AdminCompaniesPage() {
  const { data: companies, isLoading } = useQuery({
    queryKey: ['companies'],
    queryFn: async () => {
      const res = await api.get<ApiResponse<Company[]>>('/companies');
      return res.data.data;
    },
  });

  return (
    <div>
      <PageHeader
        title="Doanh nghiệp Đối tác"
        description="Danh sách mạng lưới doanh nghiệp CNTT tiếp nhận sinh viên thực tập."
      />

      {isLoading ? (
        <LoadingState />
      ) : !companies?.length ? (
        <EmptyState title="Chưa có doanh nghiệp nào" />
      ) : (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-[#DBEAFE] text-left text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Doanh nghiệp</th>
                  <th className="px-4 py-3">Tỉnh / TP</th>
                  <th className="px-4 py-3">Tọa độ GIS</th>
                  <th className="px-4 py-3">Xác thực</th>
                  <th className="px-4 py-3">Website</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {companies.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#1E3A8A] flex items-center gap-1.5">
                        <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        {c.name}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{c.address}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 text-xs text-slate-700">
                        <MapPin className="h-3 w-3 text-[#3B82F6]" />
                        {c.province}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500">
                      {c.latitude.toFixed(4)}, {c.longitude.toFixed(4)}
                    </td>
                    <td className="px-4 py-3">
                      {c.isVerified ? (
                        <Badge variant="success" className="gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Đã xác thực
                        </Badge>
                      ) : (
                        <Badge variant="warning">Chờ duyệt</Badge>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {c.website ? (
                        <a
                          href={c.website}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[#1E40AF] hover:underline"
                        >
                          <Globe className="h-3 w-3" /> Website
                        </a>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
